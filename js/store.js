// Storage: Firebase Firestore (shared, works offline and syncs) when configured, otherwise this phone only.
const clone = o => JSON.parse(JSON.stringify(o));
const LKEY = 'dg.data.v2';
function lsGet(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }
function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
// Firestore cannot hold arrays inside arrays, so shape points are stored as {x, y} objects there.
const enc = c => { c = clone(c); (c.features || []).forEach(f => { if (Array.isArray(f.pts)) { f.ptsXY = f.pts.map(p => ({ x: p[0], y: p[1] })); delete f.pts; } }); return c; };
const dec = c => { c = clone(c); (c.features || []).forEach(f => { if (Array.isArray(f.ptsXY)) { f.pts = f.ptsXY.map(p => [p.x, p.y]); delete f.ptsXY; } }); return c; };

// Photos are compressed JPEG data URLs. On the shared course each one is its own Firestore document
// (Cloud Storage would need a paid Firebase plan). On this phone only, they live in IndexedDB.
const idb = (() => {
  let p = null;
  const open = () => p || (p = new Promise((res, rej) => { const r = indexedDB.open('dg-photos', 1); r.onupgradeneeded = () => r.result.createObjectStore('p'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }));
  const tx = async (mode, fn) => { const db = await open(); return new Promise((res, rej) => { const t = db.transaction('p', mode); const rq = fn(t.objectStore('p')); t.oncomplete = () => res(rq ? rq.result : undefined); t.onerror = () => rej(t.error); }); };
  return { get: k => tx('readonly', st => st.get(k)), put: (k, v) => tx('readwrite', st => st.put(v, k)), del: k => tx('readwrite', st => st.delete(k)) };
})();
const pcache = new Map();

export const Store = {
  mode: 'pending', status: 'pending', courseId: null,
  h: { course() {}, players() {}, rounds() {}, comments() {}, status() {}, missing() {} },
  _fb: null, _db: null, _inflight: 0,
  on(handlers) { Object.assign(this.h, handlers); },
  setStatus(s) { this.status = s; this.h.status(s); },
  async init(cfg, defaultCourse) {
    this.defaultCourse = defaultCourse;
    const fbCfg = cfg && cfg.firebase && cfg.firebase.apiKey ? cfg.firebase : null;
    this.courseId = (cfg && cfg.courseId) || 'backyard';
    if (!fbCfg) return this.useLocal();
    try { await this.useCloud(fbCfg); }
    catch (e) { console.error(e); this.useLocal('cloud-failed'); }
  },
  /* ---------- this phone only ---------- */
  useLocal(why) {
    this.mode = 'local'; this.setStatus(why === 'cloud-failed' ? 'error' : 'local');
    const b = lsGet(LKEY, null) || { course: null, players: {}, rounds: {}, comments: {} }; b.comments = b.comments || {};
    if (!b.course && this.defaultCourse) b.course = clone(this.defaultCourse);
    this._local = b; this._emitLocal();
  },
  _emitLocal() {
    const b = this._local;
    if (b.course) this.h.course(clone(b.course)); else this.h.missing();
    this.h.players(Object.values(b.players).map(clone));
    this.h.rounds(Object.values(b.rounds).map(clone).sort((x, y) => y.startedAt - x.startedAt));
    this.h.comments(Object.values(b.comments || {}).map(clone).sort((x, y) => y.at - x.at));
  },
  /* ---------- shared (Firebase) ---------- */
  async useCloud(fbCfg) {
    this.mode = 'cloud'; this.setStatus(navigator.onLine ? 'syncing' : 'offline');
    let gotCourse = false;
    // if the shared course can't be reached at first launch, show this phone's copy so the app still works
    const fallback = setTimeout(() => { if (!gotCourse) { const b = lsGet(LKEY, null); const c = (b && b.course) || this.defaultCourse; if (c) this.h.course(clone(c)); } }, 8000);
    const fb = await import('./firebase.bundle.js'); this._fb = fb;
    const app = fb.initializeApp(fbCfg);
    let db;
    try { db = fb.initializeFirestore(app, { localCache: fb.persistentLocalCache({ tabManager: fb.persistentMultipleTabManager() }) }); }
    catch (e) { db = fb.initializeFirestore(app, {}); }
    this._db = db;
    const auth = fb.getAuth(app);
    await new Promise(res => {
      let done = false; const fin = () => { if (!done) { done = true; res(); } };
      fb.onAuthStateChanged(auth, u => { if (u) fin(); });
      fb.signInAnonymously(auth).catch(() => {});
      setTimeout(fin, 5000);
    });
    const id = this.courseId;
    fb.onSnapshot(fb.doc(db, 'courses', id), { includeMetadataChanges: true }, snap => {
      this._fromCache = snap.metadata.fromCache;
      if (snap.exists()) { gotCourse = true; clearTimeout(fallback); this.h.course(dec(snap.data())); }
      else if (!snap.metadata.fromCache) { gotCourse = true; clearTimeout(fallback); this.h.missing(); }
      this._syncState();
    }, err => { console.error(err); clearTimeout(fallback); this.useLocal('cloud-failed'); });
    fb.onSnapshot(fb.collection(db, 'courses', id, 'players'), qs => {
      this.h.players(qs.docs.map(d => Object.assign({ id: d.id }, d.data())));
    }, () => this.setStatus('error'));
    fb.onSnapshot(fb.query(fb.collection(db, 'courses', id, 'rounds'), fb.orderBy('startedAt', 'desc'), fb.limit(1000)), qs => {
      this.h.rounds(qs.docs.map(d => Object.assign({ id: d.id }, d.data())));
    }, () => this.setStatus('error'));
    // Board posts and round comments
    fb.onSnapshot(fb.query(fb.collection(db, 'courses', id, 'comments'), fb.orderBy('at', 'desc'), fb.limit(500)), qs => {
      this.h.comments(qs.docs.map(d => Object.assign({ id: d.id }, d.data())));
    }, e => console.error(e));
    addEventListener('online', () => this._syncState());
    addEventListener('offline', () => this._syncState());
  },
  _syncState() {
    if (this.mode !== 'cloud' || this.status === 'error') return;
    if (!navigator.onLine) this.setStatus('offline');
    else if (this._inflight || this._fromCache !== false) this.setStatus('syncing');
    else this.setStatus('synced');
  },
  _ref(kind, id) {
    const fb = this._fb, db = this._db, c = this.courseId;
    return kind === 'course' ? fb.doc(db, 'courses', c) : fb.doc(db, 'courses', c, kind, id);
  },
  write(kind, id, data) {
    data = clone(data); delete data.id; delete data._saved;
    if (kind === 'course' && Array.isArray(data.layouts)) { delete data.holes; delete data.baskets; delete data._lay; } // holes and baskets live inside each layout
    if (this.mode === 'local') {
      const b = this._local;
      if (kind === 'course') b.course = data; else (b[kind] = b[kind] || {})[id] = Object.assign({ id }, data);
      if (!lsSet(LKEY, b)) this.setStatus('error');
      this._emitLocal(); return;
    }
    if (this.mode !== 'cloud') return;
    const body = kind === 'course' ? enc(data) : data;
    this._inflight++; this._syncState();
    this._fb.setDoc(this._ref(kind, id), body)
      .then(() => { this._inflight--; this._syncState(); })
      .catch(e => { this._inflight--; console.error(e); this.setStatus('error'); });
  },
  // Merge a few fields into a document instead of replacing it (nested objects merge one level deep, like Firestore's merge).
  patch(kind, id, data) {
    data = clone(data);
    if (this.mode === 'local') {
      const b = this._local; const cur = (b[kind] = b[kind] || {})[id]; if (!cur) return;
      for (const [k, v] of Object.entries(data)) cur[k] = v && typeof v === 'object' && !Array.isArray(v) && cur[k] && typeof cur[k] === 'object' ? Object.assign({}, cur[k], v) : v;
      if (!lsSet(LKEY, b)) this.setStatus('error');
      this._emitLocal(); return;
    }
    if (this.mode !== 'cloud') return;
    this._inflight++; this._syncState();
    this._fb.setDoc(this._ref(kind, id), data, { merge: true })
      .then(() => { this._inflight--; this._syncState(); })
      .catch(e => { this._inflight--; console.error(e); this.setStatus('error'); });
  },
  remove(kind, id) {
    if (this.mode === 'local') { const b = this._local; if (b[kind]) delete b[kind][id]; lsSet(LKEY, b); this._emitLocal(); return; }
    if (this.mode !== 'cloud') return;
    this._inflight++; this._syncState();
    this._fb.deleteDoc(this._ref(kind, id)).then(() => { this._inflight--; this._syncState(); }).catch(() => { this._inflight--; this.setStatus('error'); });
  },
  localSnapshot() { return lsGet(LKEY, null); },
  /* ---------- photos ---------- */
  async putPhoto(id, data) {
    pcache.set(id, data);
    try { await idb.put(id, data); } catch (e) { /* private mode: memory only */ }
    if (this.mode !== 'cloud') return;
    this._inflight++; this._syncState();
    // not awaited: with no signal in the yard the write waits in Firestore's offline queue and goes up later
    this._fb.setDoc(this._ref('photos', id), { data, at: Date.now() })
      .then(() => { this._inflight--; this._syncState(); })
      .catch(e => { this._inflight--; console.error(e); this.setStatus('error'); });
  },
  async getPhoto(id) {
    if (pcache.has(id)) return pcache.get(id);
    let v = null; try { v = await idb.get(id); } catch (e) { /* ignore */ }
    if (!v && this.mode === 'cloud') {
      v = await new Promise(res => {
        let un = null, done = false; const fin = x => { if (done) return; done = true; res(x); setTimeout(() => un && un(), 0); };
        un = this._fb.onSnapshot(this._ref('photos', id), snap => { if (snap.exists()) fin(snap.data().data); else if (!snap.metadata.fromCache) fin(null); }, () => fin(null));
        setTimeout(() => fin(null), 20000);
      });
      if (v) { try { await idb.put(id, v); } catch (e) { /* ignore */ } }
    }
    if (v) pcache.set(id, v); return v;
  },
  removePhoto(id) { pcache.delete(id); idb.del(id).catch(() => {}); if (this.mode === 'cloud') this._fb.deleteDoc(this._ref('photos', id)).catch(() => {}); }
};
