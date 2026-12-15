import { FT, makeProj } from './geo.js';
import { MapView, IMAGERY, up, ptsD } from './map.js';
import { illMarkup, illDefs, LINE_W, lookLabel, looksFor } from './illus.js';
import { Store } from './store.js';

/* ================= helpers ================= */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const clone = o => JSON.parse(JSON.stringify(o));
const r2 = n => Math.round(n * 100) / 100;
const sum = a => a.reduce((x, y) => x + y, 0);
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
const relTxt = n => n === 0 ? 'E' : (n > 0 ? '+' + n : '−' + Math.abs(n));
const relDec = n => { const v = Math.round(n * 10) / 10; return v === 0 ? 'E' : (v > 0 ? '+' + v.toFixed(1) : '−' + Math.abs(v).toFixed(1)); };
const fmtDate = t => new Date(t).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
const fmtDateY = t => new Date(t).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
const fmtDateS = t => new Date(t).toLocaleDateString(undefined, new Date(t).getFullYear() === new Date().getFullYear() ? { month: 'short', day: 'numeric' } : { month: 'short', day: 'numeric', year: 'numeric' });
const fmtTime = t => new Date(t).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
const ls = { get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* ignore */ } } };
const haptic = (ms = 8) => { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) { /* ignore */ } };
const ic = (d, extra = '') => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${extra}>${d}</svg>`;
const IC = {
  x: ic('<path d="M6 6l12 12M18 6L6 18"/>'), down: ic('<path d="M6 9l6 6 6-6"/>'), left: ic('<path d="M15 5l-7 7 7 7"/>'), right: ic('<path d="M9 5l7 7-7 7"/>'),
  menu: ic('<path d="M4 7h16M4 12h16M4 17h16"/>'), fit: ic('<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>'),
  locate: ic('<circle cx="12" cy="12" r="3.5"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/><circle cx="12" cy="12" r="7.5"/>'),
  nav: ic('<path d="M12 3l7 18-7-4-7 4z" fill="currentColor"/>'), layers: ic('<path d="M12 3l9 5-9 5-9-5z"/><path d="M3 13l9 5 9-5"/>'),
  undo: ic('<path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 010 12h-3"/>'), share: ic('<path d="M12 3v12M7 8l5-5 5 5"/><path d="M5 13v6a2 2 0 002 2h10a2 2 0 002-2v-6"/>'),
  flag: ic('<path d="M6 21V4"/><path d="M6 4h11l-2.5 4L17 12H6"/>'), list: ic('<rect x="4" y="3" width="16" height="18" rx="3"/><path d="M8 8h8M8 12h8M8 16h5"/>'),
  chart: ic('<path d="M4 20h16"/><path d="M6 16l4-5 3 3 5-7"/>'), edit: ic('<path d="M4 20l4-1 11-11-3-3L5 16l-1 4z"/><path d="M14 6l3 3"/>'),
  move: ic('<path d="M12 3v18M3 12h18M12 3l-3 3M12 3l3 3M12 21l-3-3M12 21l3-3M3 12l3-3M3 12l3 3M21 12l-3-3M21 12l-3 3"/>'),
  play: ic('<path d="M7 4l13 8-13 8z" fill="currentColor"/>'), cloud: ic('<path d="M7 18h10a4 4 0 00.5-8A6 6 0 006 9.5 4.3 4.3 0 007 18z"/>'),
  expand: ic('<path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/>'),
  plus: ic('<path d="M12 5v14M5 12h14"/>'), pin: ic('<path d="M12 21s-7-6.2-7-11.5A7 7 0 0119 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>'),
  tape: ic('<rect x="3" y="7" width="13" height="13" rx="6.5"/><circle cx="9.5" cy="13.5" r="2"/><path d="M16 17h5v-3"/>'), bend: ic('<circle cx="5" cy="19" r="2"/><circle cx="19" cy="5" r="2"/><path d="M6.5 17.5C9 13 8 9 12 9s5-1.5 5.5-2.5"/>'),
  trash: ic('<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>'), walk: ic('<circle cx="13" cy="4" r="2"/><path d="M9 21l2-6 3 3v3M11 15l1-6-3 2-2 3M12 9l3 3 3 1"/>'),
  map: ic('<path d="M9 4L3 6v14l6-2 6 2 6-2V4l-6 2z"/><path d="M9 4v14M15 6v14"/>'), users: ic('<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0113 0"/><path d="M16 4.5a3.5 3.5 0 010 7M18 14a6 6 0 013.5 6"/>'),
  help: ic('<circle cx="12" cy="12" r="9.5"/><path d="M9.4 9.3a2.7 2.7 0 015.2 1c0 1.8-2.6 2.3-2.6 4"/><path d="M12 17.6v.1"/>'), chat: ic('<path d="M4 5h16v11H9l-5 4z"/>'), trophy: ic('<path d="M8 4h8v6a4 4 0 01-8 0z"/><path d="M8 6H4a4 4 0 004 4M16 6h4a4 4 0 01-4 4M12 14v4M8 21h8"/>'), send: ic('<path d="M4 12l16-8-6 17-3-7z"/>'), lock: ic('<rect x="5" y="11" width="14" height="10" rx="2.5"/><path d="M8 11V8a4 4 0 018 0v3"/>'), crown: ic('<path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5z" fill="currentColor"/>'), camera: ic('<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>')
};

/* ================= state ================= */
const S = {
  course: null, courseMissing: false, defaultCourse: null, players: [], rounds: [], active: null,
  view: 'home', holeIdx: 0, sumId: null, statsPid: null, previewIdx: 0, lastTab: 'home',
  edit: null, mapCfg: Object.assign({ source: 'illus', contours: true, winter: false }, (({ source, winter }) => ({ source: source || 'illus', winter: !!winter }))(ls.get('dg.map2', {})), ls.get('dg.map3', {})), roundMap: ls.get('dg.roundMap', true),
  loaded: { course: false, rounds: false, players: false }, comments: [], me: ls.get('dg.me', null), feedN: 20, pend: {}, drafts: {}
};
const T = { g: null };
let proj = null;
const ctx = { terrain: null, proj: null, cfg: S.mapCfg, onImageryError: src => imageryFailed(src) };

/* ================= terrain ================= */
async function loadTerrain() {
  try {
    const j = await (await fetch('data/terrain.json')).json();
    const bin = atob(j.z); const u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
    j.arr = new Int16Array(u8.buffer); delete j.z; T.g = j; ctx.terrain = j;
  } catch (e) { T.g = null; }
}
function elev(x, y) {
  const g = T.g; if (!g) return null; const c = (x - g.x0) - 0.5, r = (g.y0 - y) - 0.5;
  if (c < 0 || r < 0 || c > g.w - 1 || r > g.h - 1) return null;
  const c0 = Math.floor(c), r0 = Math.floor(r), c1 = Math.min(c0 + 1, g.w - 1), r1 = Math.min(r0 + 1, g.h - 1), fx = c - c0, fy = r - r0;
  const z = (rr, cc) => g.arr[rr * g.w + cc] / 100;
  return z(r0, c0) * (1 - fx) * (1 - fy) + z(r0, c1) * fx * (1 - fy) + z(r1, c0) * (1 - fx) * fy + z(r1, c1) * fx * fy;
}

/* ================= course helpers ================= */
const curCourse = () => (S.view === 'edit' && S.edit) ? S.edit.work : S.course;
const unit = () => { const c = curCourse(); return (c && c.units === 'm') ? 'm' : 'ft'; };
const dval = m => unit() === 'm' ? Math.round(m) : Math.round(m * FT);
const fd = m => m == null ? '–' : `${dval(m).toLocaleString()} ${unit()}`;
function fz(dz) {
  if (dz == null) return { txt: '–', word: 'Elevation', cls: '', short: '' };
  const v = unit() === 'm' ? dz : dz * FT; const n = Math.round(Math.abs(v));
  if (Math.abs(v) < (unit() === 'm' ? 0.5 : 1.5)) return { txt: 'Flat', word: 'Level', cls: '', short: 'Flat' };
  return { txt: (v > 0 ? '▲ ' : '▼ ') + n + ' ' + unit(), word: v > 0 ? 'Uphill' : 'Downhill', cls: v > 0 ? 'up' : 'down', short: `${v > 0 ? '↑' : '↓'}${n} ${unit()}` };
}
const dist = (a, b) => Math.hypot(b.x - a.x, b.y - a.y);
// "Plays like" distance, from the PDGA effective-length rule: add 3 ft for every foot the basket is above you, take off 3 ft for every foot below.
// On very short, steep drops it is kept to at least a third of the real distance.
const PLAYS_K = 3;
const playsLike = (d, dz) => (d == null || dz == null) ? null : Math.max(d / 3, d + PLAYS_K * dz);
const isFlat = dz => dz == null || Math.abs(dz) < 0.45;
// One line for a shot: "133 ft · ▲ 31 ft · plays like 226 ft"
function shotLine(d, dz) { const z = fz(dz); if (d == null) return ''; return `<b>${fd(d)}</b>${isFlat(dz) ? ' · flat' : ` · <span class="${z.cls}">${esc(z.txt)}</span> · plays like <b>${fd(playsLike(d, dz))}</b>`}`; }
const bShort = b => ((b.name || b.id || '').replace(/^Basket\s*/i, '') || b.id || '').slice(0, 2);
const basketOf = (c, h) => c.baskets.find(b => b.id === h.basket) || c.baskets[0] || null;
function holeData(c, i) {
  const h = c.holes[i]; if (!h) return null; const b = basketOf(c, h); const t = h.tee;
  if (!b) return { h, b: null, t, d: null, dz: null, par: h.par };
  const zt = elev(t.x, t.y), zb = elev(b.x, b.y); const L = [t, ...(h.path || []), b];
  let d = 0; for (let j = 1; j < L.length; j++) d += dist(L[j - 1], L[j]);
  const dz = (zt == null || zb == null) ? null : zb - zt;
  return { h, b, t, d, bent: L.length > 2, dz, pl: playsLike(d, dz), par: h.par };
}
function courseTotals(c) { let par = 0, d = 0; c.holes.forEach((h, i) => { par += h.par; const hd = holeData(c, i); if (hd && hd.d) d += hd.d; }); return { par, d, n: c.holes.length }; }
const fingerprint = holes => holes.map(h => `${h.basket}|${Math.round(h.dist * FT / 10)}|${h.par}`).join(',');
/* ---------- layouts ----------
   A layout is one set of tees, baskets and pars (for example Summer and Winter) with its own leaderboard. The drawn map is shared.
   Rounds remember their layout and its version. Moving a basket a little keeps the same version, so scores stay together;
   "Start a fresh leaderboard" bumps the version after a big redesign. In memory, c.holes and c.baskets point at the layout being viewed. */
const layoutOf = (c, id) => (c.layouts || []).find(l => l.id === id) || (c.layouts || []).find(l => l.id === c.currentLayout) || (c.layouts || [])[0];
function relink(c, id) { const L = layoutOf(c, id || c._lay); if (!L) return c; c.holes = L.holes; c.baskets = L.baskets; c._lay = L.id; return c; }
const curLayout = (c = S.course) => layoutOf(c, c._lay);
const rkey = r => `${r.layout || 'main'}:${r.rev || 1}`;
const curKey = (c = S.course) => { const L = c && curLayout(c); return L ? `${L.id}:${L.rev || 1}` : 'main:1'; };
const multiLayout = (c = S.course) => !!(c && c.layouts && c.layouts.length > 1);
function pickLayout(c) {
  if (S.active && S.active.layout && c.layouts.some(l => l.id === S.active.layout)) return S.active.layout;
  const p = ls.get('dg.layout', null);
  if (p && c.layouts.some(l => l.id === p.id) && (p.cur || null) === (c.currentLayout || null)) return p.id; // the manager hasn't changed the current layout since this phone picked
  return (c.layouts.some(l => l.id === c.currentLayout) && c.currentLayout) || c.layouts[0].id;
}
function setLayout(id, persist = true) { if (!S.course) return; if (persist) ls.set('dg.layout', { id, cur: S.course.currentLayout || null }); relink(S.course, id); }
function migrate(c) {
  c = clone(c); c.features = c.features || [];
  if (!Array.isArray(c.layouts) || !c.layouts.length) c.layouts = [{ id: 'main', name: 'Main', rev: 1, holes: c.holes || [], baskets: c.baskets || [] }];
  delete c.holes; delete c.baskets;
  c.layouts.forEach(L => {
    L.holes = L.holes || []; L.baskets = L.baskets || []; L.rev = L.rev || 1; L.name = L.name || 'Layout';
    L.holes.forEach(h => { h.mandos = h.mandos || []; h.par = h.par || 2; h.note = h.note || ''; if (h.path && !Array.isArray(h.path)) delete h.path; });
  });
  c.features = c.features.map(migrateFeature);
  c.units = c.units === 'm' ? 'm' : 'ft'; c.name = !c.name || c.name === 'Backyard Course' ? 'The Bach9' : c.name;
  if (!c.origin && S.defaultCourse) c.origin = S.defaultCourse.origin;
  return relink(c, S.course ? pickLayout(c) : null);
}
const boundaryOf = c => c.features.find(f => f.type === 'boundary');
const pname = (pid, r) => { const p = S.players.find(x => x.id === pid); return (p && p.name) || (r && r.names && r.names[pid]) || 'Player'; };
const initials = n => (n || '?').trim().split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase();
const hue = s => { let h = 0; for (const ch of String(s)) h = (h * 31 + ch.charCodeAt(0)) % 360; return h; };
const avatar = (pid, r, cls = '') => `<span class="av ${cls}" style="--h:${hue(pid)}">${esc(initials(pname(pid, r)))}</span>`;

/* ================= rounds & ratings ================= */
function totals(r) {
  return r.players.map(pid => {
    const sc = (r.scores && r.scores[pid]) || []; let tot = 0, par = 0, thru = 0;
    r.holes.forEach((h, i) => { const s = sc[i]; if (s != null) { tot += s; par += h.par; thru++; } });
    return { pid, tot, par, rel: tot - par, thru, complete: thru === r.holes.length && r.holes.length > 0 };
  });
}
function poolFor(key) { const out = []; for (const r of S.rounds) { if (r.status !== 'done' || rkey(r) !== key) continue; for (const t of totals(r)) if (t.complete) out.push(t.tot); } return out; }
function ratingOf(r, pid) {
  const H = r.holes.length; if (!H) return null; const t = totals(r).find(x => x.pid === pid); if (!t || !t.complete) return null;
  const pool = poolFor(rkey(r)); const par = sum(r.holes.map(h => h.par)); const prov = pool.length < 3; const base = prov ? par : sum(pool) / pool.length;
  return { rating: Math.round(1000 + (base - t.tot) * (180 / H)), prov, n: pool.length };
}
const SCORE_NAMES = { '-3': 'Albatross', '-2': 'Eagle', '-1': 'Birdie', '0': 'Par', '1': 'Bogey', '2': 'Double bogey', '3': 'Triple bogey' };
function scoreName(s, par) { if (s === 1) return 'Ace'; const d = s - par; return SCORE_NAMES[d] || (d > 0 ? `+${d}` : `${d}`); }
function scoreClass(s, par) { if (s == null) return ''; if (s === 1) return 'ace'; const d = s - par; return d <= -2 ? 'eagle' : d === -1 ? 'birdie' : d === 0 ? 'par' : d === 1 ? 'bogey' : 'double'; }
const doneRounds = () => S.rounds.filter(r => r.status === 'done');
function mixOf(r, pid) { const m = { aces: 0, under: 0, par: 0, over: 0 }; r.holes.forEach((h, i) => { const s = (r.scores[pid] || [])[i]; if (s == null) return; if (s === 1) m.aces++; if (s < h.par) m.under++; else if (s === h.par) m.par++; else m.over++; }); return m; }

/* ================= location & compass ================= */
const Loc = {
  on: false, pos: null, acc: null, heading: null, err: '', watch: null, lastT: 0,
  async start() {
    if (this.on) return;
    if (!('geolocation' in navigator)) { toast('This phone or browser has no location access.'); return; }
    try { // iOS asks for compass permission; it must be asked straight from the tap
      if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') {
        const r = await DeviceOrientationEvent.requestPermission(); if (r !== 'granted') toast('Compass is off, so only your position shows.');
      }
    } catch (e) { /* not available */ }
    this.on = true; ls.set('dg.loc', true);
    addEventListener('deviceorientationabsolute', onOri, true); addEventListener('deviceorientation', onOri, true);
    this.watch = navigator.geolocation.watchPosition(p => {
      if (!proj) return; const l = proj.toLocal(p.coords.latitude, p.coords.longitude);
      this.pos = l; this.acc = p.coords.accuracy; this.err = '';
      if (this.heading == null && p.coords.heading != null && !isNaN(p.coords.heading) && p.coords.speed > 0.6) this.gpsHeading = p.coords.heading;
      locChanged();
    }, e => { this.err = e.code === 1 ? 'Location permission is off for this site.' : 'Can\'t get a GPS fix yet.'; if (e.code === 1) { this.stop(); toast('Location is blocked. Allow it in your browser settings for this site.'); } locChanged(); },
    { enableHighAccuracy: true, maximumAge: 1500, timeout: 25000 });
    locChanged();
  },
  stop() { if (this.watch != null) navigator.geolocation.clearWatch(this.watch); this.watch = null; this.on = false; this.pos = null; this.heading = null; ls.set('dg.loc', false); removeEventListener('deviceorientationabsolute', onOri, true); removeEventListener('deviceorientation', onOri, true); locChanged(); },
  toggle() { if (this.on) this.stop(); else this.start(); }
};
function onOri(e) {
  let h = null;
  if (typeof e.webkitCompassHeading === 'number' && !isNaN(e.webkitCompassHeading)) h = e.webkitCompassHeading;
  else if ((e.absolute || e.type === 'deviceorientationabsolute') && e.alpha != null) h = 360 - e.alpha;
  if (h == null) return;
  const so = (screen.orientation && screen.orientation.angle) || (typeof window.orientation === 'number' ? window.orientation : 0) || 0;
  h = (h + so + 360) % 360;
  if (Loc.heading == null) Loc.heading = h; else { const d = ((h - Loc.heading + 540) % 360) - 180; Loc.heading = (Loc.heading + d * 0.25 + 360) % 360; }
  const now = performance.now(); if (now - Loc.lastT > 60) { Loc.lastT = now; maps.forEach(m => m.drawMe()); }
}
function locChanged() {
  maps.forEach(m => m.drawMe());
  $$('[data-act="locate"]').forEach(b => { b.classList.toggle('on', Loc.on); b.setAttribute('aria-pressed', Loc.on); const t = b.querySelector('span'); if (t) t.textContent = Loc.on ? 'Showing me' : 'Find me'; });
  updateMeChips();
}
function meTarget() {
  if (S.view === 'round' && S.active) {
    const c = S.course, r = S.active, i = S.holeIdx, rh = r.holes[i]; if (!c || !rh) return null;
    const h = c.holes.find(x => x.id === rh.hid); if (!h) return null; const b = basketOf(c, h);
    const started = r.players.some(p => (r.scores[p] || [])[i] != null);
    if (!started && Loc.pos && dist(Loc.pos, h.tee) > 12) return { p: h.tee, label: 'tee' };
    return b ? { p: b, label: 'basket' } : null;
  }
  if (S.view === 'hole' && S.course) { const d = holeData(S.course, S.previewIdx); return d && d.b ? { p: d.b, label: 'basket' } : null; }
  if ((S.view === 'home' || S.view === 'map') && S.course && S.course.holes.length) { const act = activeRound(); let i = 0; if (act) { const j = act.holes.findIndex((h, k) => act.players.some(p => (act.scores[p] || [])[k] == null)); i = j < 0 ? 0 : j; const hid = act.holes[i] && act.holes[i].hid; const ci = S.course.holes.findIndex(h => h.id === hid); i = ci < 0 ? 0 : ci; } return { p: S.course.holes[i].tee, label: `hole ${i + 1} tee` }; }
  return null;
}
function updateMeChips() {
  $$('.me-chip').forEach(el => {
    if (!Loc.on) { el.hidden = true; return; }
    el.hidden = false;
    if (!Loc.pos) { el.innerHTML = `<i class="dot pulse"></i>${esc(Loc.err || 'Finding you…')}`; return; }
    const t = meTarget(); const acc = Loc.acc || 0;
    const far = !T.g || Math.abs(Loc.pos.x) > 400 || Math.abs(Loc.pos.y) > 400;
    if (far) { el.innerHTML = `<i class="dot"></i>You're away from the course`; return; }
    let pl = ''; if (t && t.label === 'basket') { const za = elev(Loc.pos.x, Loc.pos.y), zb = elev(t.p.x, t.p.y); if (za != null && zb != null && !isFlat(zb - za)) pl = ` · plays ${fd(playsLike(dist(Loc.pos, t.p), zb - za))}`; }
    el.innerHTML = t ? `<i class="dot"></i><b>${fd(dist(Loc.pos, t.p))}</b>&nbsp;to ${esc(t.label)}${pl}${acc > 6 ? `<span class="acc">±${fd(acc)}</span>` : ''}` : `<i class="dot"></i>GPS ±${fd(acc)}`;
  });
}
function meLayer(mv) {
  if (!Loc.on || !Loc.pos) return '';
  const k = mv.k(), p = Loc.pos, X = r2(p.x), Y = r2(-p.y); let s = '';
  const t = meTarget();
  if (t && dist(p, t.p) > 3) {
    s += `<line class="me-line" x1="${X}" y1="${Y}" x2="${r2(t.p.x)}" y2="${r2(-t.p.y)}" style="stroke-width:${2.5 * k};stroke-dasharray:${2 * k} ${6 * k}"/>`;
  }
  if (Loc.acc && Loc.acc > 1) s += `<circle class="me-acc" cx="${X}" cy="${Y}" r="${r2(Math.min(Loc.acc, 60))}" style="stroke-width:${1 * k}"/>`;
  const hd = Loc.heading != null ? Loc.heading : Loc.gpsHeading;
  if (hd != null) {
    const L = 46 * k, half = 26 * Math.PI / 180;
    const a1 = (hd * Math.PI / 180) - half, a2 = (hd * Math.PI / 180) + half; // bearing from north, clockwise
    const P = a => `${r2(p.x + Math.sin(a) * L)} ${r2(-(p.y + Math.cos(a) * L))}`;
    s += `<path class="me-cone" d="M${X} ${Y}L${P(a1)}A${L} ${L} 0 0 1 ${P(a2)}Z"/>`;
  }
  s += `<g transform="translate(${X} ${Y})"><circle class="me-pulse" r="${9 * k}"/><circle class="me-ring" r="${9.5 * k}"/><circle class="me-dot" r="${6.5 * k}"/></g>`;
  return s;
}

/* ================= toast & sheet ================= */
let toastT = 0;
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 3000); }
let sheetClose = null, sheetMap = null, sheetRefresh = null;
function openSheet(html, onMount, onClose, cls = '') {
  const host = $('#sheetHost');
  host.innerHTML = `<div class="scrim" data-scrim><div class="sheet ${cls}" role="dialog" aria-modal="true"><div class="grab"></div>${html}</div></div>`;
  sheetClose = onClose || null;
  const scrim = host.firstElementChild; requestAnimationFrame(() => scrim.classList.add('in'));
  scrim.addEventListener('click', e => { if (e.target === scrim) closeSheet(); });
  if (onMount) onMount(host.querySelector('.sheet'));
}
function closeSheet() {
  const host = $('#sheetHost'); const scrim = host.firstElementChild; if (!scrim) return;
  if (sheetMap) { sheetMap.destroy(); const i = maps.indexOf(sheetMap); if (i >= 0) maps.splice(i, 1); sheetMap = null; }
  sheetRefresh = null; const c = sheetClose; sheetClose = null;
  scrim.classList.remove('in'); scrim.classList.add('out'); setTimeout(() => { if (host.firstElementChild === scrim) host.innerHTML = ''; }, 220);
  if (c) c();
}
function ask(title, text, buttons) {
  return new Promise(res => {
    openSheet(`<h2>${esc(title)}</h2>${text ? `<p class="muted">${esc(text)}</p>` : ''}<div class="stack">${buttons.map((b, i) => `<button class="btn ${b.cls || ''}" data-ans="${i}">${esc(b.label)}</button>`).join('')}</div>`,
      el => el.addEventListener('click', e => { const b = e.target.closest('[data-ans]'); if (b) { sheetClose = null; closeSheet(); res(buttons[+b.dataset.ans].v); } }), () => res(null));
  });
}

/* ================= scene drawing ================= */
// Feature kinds: boundary (course area), area (a surface: grass, mulch...), line (fence, wall, path, hedge),
// building, tree. Areas, lines and buildings can be marked out of bounds with ob: true.
function migrateFeature(f) {
  f = Object.assign({}, f); const nm = f.name || '';
  if (f.type === 'ob') { f.type = 'area'; f.look = f.look || (/garden|bed|flower|veg/i.test(nm) ? 'garden' : 'grass'); f.ob = true; }
  else if (f.type === 'obstacle') { f.type = 'area'; f.look = f.look || 'bushes'; f.ob = !!f.ob; }
  else if (f.type === 'fence') { f.type = 'line'; f.look = f.look || 'fence'; f.ob = !!f.ob; }
  else if (f.type === 'building') { f.look = f.look || (/house|home/i.test(nm) ? 'house' : 'shed'); f.ob = !!f.ob; }
  else if (f.type === 'tree') f.look = f.look || 'leafy';
  else if (f.type === 'area') { f.look = f.look || 'grass'; f.ob = !!f.ob; }
  else if (f.type === 'line') { f.look = f.look || 'fence'; f.ob = !!f.ob; }
  else if (f.type === 'boundary') f.look = f.look || 'grass';
  return f;
}
const KIND = { boundary: 'Course area', area: 'Area', line: 'Line', building: 'Building', tree: 'Tree' };
const featKind = f => f.type === 'boundary' ? 'Course area' : (lookLabel(f) || KIND[f.type] || 'Shape');
// When the drawn map that ships with the app is redrawn, saved courses pick up the new shapes once. Tees and baskets stay put.
function upgradeShapes(c) {
  const d = S.defaultCourse; const dv = (d && d.mapVersion) || 1;
  if (!d || (c.mapVersion || 1) >= dv) return false;
  if (c.shapesEdited && (c.mapVersion || 1) < 6 && dv >= 6) { // v5/v6: the made-up front yard is gone (forest now) and the house stays, even on maps edited by hand
    if (!c.features.some(f => f.id === 'house')) { const hs = d.features.find(f => f.id === 'house'); const at = c.features.findIndex(f => f.id === 'playhouse'); if (hs) c.features.splice(at < 0 ? c.features.length : at, 0, clone(hs)); }
    c.features = c.features.map(f => ['walk-a', 'walk-b', 'bushes-south'].includes(f.id) ? clone(d.features.find(x => x.id === f.id) || f) : f);
    c.mapVersion = 6; if (dv === 6) return true;
  }
  if (c.shapesEdited) { // someone changed the shapes on a phone: don't overwrite their work, just say there's a newer drawing
    if (ls.get('dg.mapNotice', 0) < dv) { ls.set('dg.mapNotice', dv); setTimeout(() => toast('A newer drawn map came with this update. Edit > Settings > Reset shapes to use it. Tees and baskets stay.'), 900); }
    return false;
  }
  c.features = clone(d.features); c.mapVersion = dv; return true;
}
// One-time switch of saved courses to the par set that ships with the app (every hole par 2). Par can still be changed in Edit afterwards.
function upgradePar(c) { const d = S.defaultCourse; const dv = (d && d.parVersion) || 0; if (!d || (c.parVersion || 0) >= dv) return false; c.layouts.forEach(L => L.holes.forEach(h => { const m = d.layouts[0].holes.find(x => x.id === h.id); h.par = m ? m.par : 2; })); c.parVersion = dv; return true; }
const swCls = f => f.type === 'boundary' ? 'sw-boundary' : `sw-l-${f.look || 'grass'}`;
function centroid(pts) { let x = 0, y = 0; pts.forEach(p => { x += p[0]; y += p[1]; }); return { x: x / pts.length, y: y / pts.length }; }
function polyArea(pts) { let a = 0; for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length]; a += p[0] * q[1] - q[0] * p[1]; } return Math.abs(a / 2); }
function pointIn(p, poly) { let inside = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const xi = poly[i][0], yi = poly[i][1], xj = poly[j][0], yj = poly[j][1]; if (((yi > p[1]) !== (yj > p[1])) && (p[0] < (xj - xi) * (p[1] - yi) / (yj - yi) + xi)) inside = !inside; } return inside; }
function lbl(mv, x, y, text, size, cls = '') { return `<g transform="${up(mv, x, y)}"><text class="lbl ${cls}" font-size="${size}" style="stroke-width:${size * 0.34}" text-anchor="middle" dominant-baseline="central">${esc(text)}</text></g>`; }
function pill(mv, x, y, text, k, cls = '') {
  const fs = 12 * k, w = (String(text).length * 0.62 + 1.4) * fs, h = fs * 1.75;
  return `<g class="pill ${cls}" transform="${up(mv, x, y)}"><rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="${h / 2}"/><text font-size="${fs}" text-anchor="middle" dominant-baseline="central">${esc(text)}</text></g>`;
}
function mandoSVG(t, b, m, k, sel) {
  const L = Math.hypot(b.x - t.x, b.y - t.y) || 1, dx = (b.x - t.x) / L, dy = (b.y - t.y) / L;
  const sx = m.side === 'right' ? dy : -dy, sy = m.side === 'right' ? -dx : dx;
  const off = 14 * k, len = 36 * k, hw = 6 * k;
  const ax = m.x + sx * off - dx * len / 2, ay = m.y + sy * off - dy * len / 2, bx = m.x + sx * off + dx * len / 2, by = m.y + sy * off + dy * len / 2;
  const h1x = bx - dx * hw * 1.6 + sx * hw, h1y = by - dy * hw * 1.6 + sy * hw, h2x = bx - dx * hw * 1.6 - sx * hw, h2y = by - dy * hw * 1.6 - sy * hw;
  return `<g class="mando${sel ? ' sel' : ''}"><line x1="${r2(ax)}" y1="${r2(-ay)}" x2="${r2(bx)}" y2="${r2(-by)}" style="stroke-width:${3.5 * k}"/><path d="M${r2(bx)} ${r2(-by)}L${r2(h1x)} ${r2(-h1y)}L${r2(h2x)} ${r2(-h2y)}Z"/><circle cx="${r2(m.x)}" cy="${r2(-m.y)}" r="${5.5 * k}" style="stroke-width:${2 * k}"/></g>`;
}
// Tee pad: a rounded pad lying along the line of play, number(s) kept upright. Holes sharing a tee share one pad.
function teeSVG(mv, t, aim, idxs, cls, k, small) {
  const ang = aim ? Math.atan2(-(aim.y - t.y), aim.x - t.x) * 180 / Math.PI : -90;
  const label = idxs.map(i => i + 1).join('·'); const sc = small ? 0.86 : 1;
  const L = Math.max(26, 15 + label.length * 8) * k * sc, W = 17 * k * sc, R = 4.5 * k * sc;
  const pad = `x="${r2(-L / 2)}" y="${r2(-W / 2)}" width="${r2(L)}" height="${r2(W)}" rx="${r2(R)}"`;
  const rot = idxs.length > 1 ? r2(-mv.rot) : r2(ang); // a shared pad stays level so both numbers read
  return `<g class="tee${cls}" data-tap="hole:${idxs[0]}" transform="translate(${r2(t.x)} ${r2(-t.y)})"><rect class="tp-sh" ${pad} transform="rotate(${r2(-mv.rot)}) translate(${r2(1.2 * k)} ${r2(2 * k)}) rotate(${r2(mv.rot + (idxs.length > 1 ? -mv.rot : ang))})"/><rect class="tp" ${pad} transform="rotate(${rot})" style="stroke-width:${r2(1.8 * k)}"/><text transform="rotate(${r2(-mv.rot)})" font-size="${r2(13.5 * k * sc)}" text-anchor="middle" dominant-baseline="central">${label}</text></g>`;
}
// Basket seen from above: yellow rim, tray, chains, pole.
function basketSVG(mv, b, on, k, extra = '', small) {
  const R = (on ? 12.5 : small ? 9 : 10.5) * k;
  return `<g class="bsk${on ? ' on' : ''}" transform="${up(mv, b.x, b.y)}"${extra}>${on ? `<circle class="bsk-pulse" r="${r2(R)}"/>` : ''}<circle class="b-sh" cx="${r2(1.2 * k)}" cy="${r2(2 * k)}" r="${r2(R)}"/><circle class="b-rim" r="${r2(R)}" style="stroke-width:${r2(1.1 * k)}"/><circle class="b-tray" r="${r2(R * 0.74)}"/><circle class="b-ch" r="${r2(R * 0.5)}" style="stroke-width:${r2(R * 0.22)};stroke-dasharray:${r2(R * 0.1)} ${r2(R * 0.085)}"/><circle class="b-pole" r="${r2(R * 0.2)}"/></g>`;
}
// Tee groups: holes linked to one tee (teeGroup), or tees that sit within a metre of each other.
function teeGroups(c, only) {
  const groups = [];
  c.holes.forEach((h, i) => {
    if (only != null && i !== only) return;
    const g = groups.find(G => (h.teeGroup && G.key === h.teeGroup) || dist(G.t, h.tee) < 0.75);
    if (g) g.idxs.push(i); else groups.push({ key: h.teeGroup || 'h' + i, t: h.tee, idxs: [i] });
  });
  return groups;
}
// The segment of a polyline closest to point p, plus the distance and where along it (0..1) p falls.
function nearSeg(L, p) {
  let best = [L[0], L[1] || L[0]], bd = Infinity, bi = 0, bt = 0;
  for (let j = 1; j < L.length; j++) { const a = L[j - 1], b = L[j]; const vx = b.x - a.x, vy = b.y - a.y; const l2 = vx * vx + vy * vy || 1; const t = Math.max(0, Math.min(1, ((p.x - a.x) * vx + (p.y - a.y) * vy) / l2)); const d = Math.hypot(a.x + vx * t - p.x, a.y + vy * t - p.y); if (d < bd) { bd = d; best = [a, b]; bi = j - 1; bt = t; } }
  best.d = bd; best.i = bi; best.t = bt; return best;
}
const holeLine = (c, h) => { const b = basketOf(c, h); return b ? [h.tee, ...(h.path || []), b] : [h.tee]; };
// The course overlay: tee pads, baskets and thick see-through lines that follow any bends. Out of bounds edges in red.
// o.edit adds outlines and tap targets for every shape. No written labels apart from tee numbers.
function drawScene(mv, c, o) {
  const k = mv.k(); let s = ''; const g = T.g; const bnd = boundaryOf(c); const src = S.mapCfg.source;
  if (bnd && g && !o.noFade) s += `<path class="fade ${src}" fill-rule="evenodd" d="M${g.x0 - 600} ${-g.y0 - 600}h${g.w + 1200}v${g.h + 1200}h${-g.w - 1200}Z ${ptsD(bnd.pts, true)}"/>`;
  if (o.edit) {
    const rank = f => f.type === 'boundary' ? -1 : f.type === 'area' ? 0 : f.type === 'building' ? 1 : f.type === 'line' ? 2 : 3;
    const feats = c.features.slice().sort((a, b) => (rank(a) - rank(b)) || (a.type === 'area' && b.type === 'area' ? polyArea(b.pts) - polyArea(a.pts) : 0));
    // Only the course edge, out-of-bounds edges and the selected shape are outlined. Everything else gets an invisible tap target.
    for (const f of feats) {
      const sel = o.selFeat === f.id, ob = f.ob ? ' ob' : ''; const tap = o.tapFeat ? ` data-tap="feat:${esc(f.id)}"` : '';
      if (f.type === 'boundary') { s += `<path class="ed-bnd${sel ? ' sel' : ''}" d="${ptsD(f.pts, true)}" style="stroke-width:${1.6 * k};stroke-dasharray:${7 * k} ${5 * k}"${sel ? tap : ''}/>`; continue; }
      if (f.shape === 'circle') s += sel ? `<circle class="ed-out sel" cx="${r2(f.cx)}" cy="${r2(-f.cy)}" r="${r2(f.r)}" style="stroke-width:${2.6 * k}"${tap}/>` : (o.tapFeat ? `<circle class="hitp" cx="${r2(f.cx)}" cy="${r2(-f.cy)}" r="${r2(Math.max(f.r, 10 * k))}"${tap}/>` : '');
      else if (f.shape === 'line') s += (sel ? `<path class="ed-line sel" d="${ptsD(f.pts, false)}" style="stroke-width:${3 * k}"/>` : '') + (o.tapFeat ? `<path class="hit" d="${ptsD(f.pts, false)}" style="stroke-width:${18 * k}"${tap}/>` : '');
      else s += sel ? `<path class="ed-out sel" d="${ptsD(f.pts, true)}" style="stroke-width:${2.6 * k}"${tap}/>` : (o.tapFeat ? `<path class="hitp" d="${ptsD(f.pts, true)}"${tap}/>` : '');
      if (f.ob && f.pts && !sel) s += `<path class="ob-edge" d="${ptsD(f.pts, f.shape !== 'line')}" style="stroke-width:${2.2 * k};stroke-dasharray:${6 * k} ${4 * k}"/>`;
    }
  } else {
    for (const f of c.features) {
      if (!f.ob || !f.pts) continue;
      s += `<path class="ob-edge" d="${ptsD(f.pts, f.shape !== 'line')}" style="stroke-width:${2.2 * k};stroke-dasharray:${6 * k} ${4 * k}"/>`;
    }
  }
  const focus = o.hole; const overview = focus == null && !o.edit; const lines = [], mandos = [];
  c.holes.forEach((h, i) => {
    const b = basketOf(c, h); const isF = focus === i, dim = focus != null && !isF;
    if (dim && o.hideOthers) return;
    if (b) { const L = holeLine(c, h); lines.push(`<polyline class="hl${isF ? ' on' : ''}${dim ? ' dim' : ''}${overview ? ' ov' : ''}" points="${L.map(p => `${r2(p.x)},${r2(-p.y)}`).join(' ')}" style="stroke-width:${r2((isF ? 10 : overview ? 6 : 8) * k)}"/>`); }
    if (b && ((o.showMandos === 'all' && focus == null) || isF)) (h.mandos || []).forEach((m, j) => { const sg = nearSeg(holeLine(c, h), m); mandos.push(mandoSVG(sg[0], sg[1], m, k, o.selMando && o.selMando.i === i && o.selMando.j === j)); });
  });
  s += lines.join('') + mandos.join('');
  const focusB = focus != null && c.holes[focus] ? c.holes[focus].basket : null;
  for (const b of c.baskets) {
    const on = focusB === b.id || o.selBasket === b.id, dim = focus != null && !on; const used = c.holes.some(h => h.basket === b.id);
    if (!used && !o.allBaskets) continue; if (dim && o.hideOthers) continue;
    s += basketSVG(mv, b, on, k, ` data-tap="basket:${esc(b.id)}"${dim ? ' opacity=".45"' : ''}`, overview);
  }
  for (const G of teeGroups(c, o.hideOthers ? focus : null)) {
    const i0 = G.idxs.includes(focus) ? focus : G.idxs[0]; const h = c.holes[i0]; const isF = G.idxs.includes(focus); const dim = focus != null && !isF;
    const aim = (h.path && h.path[0]) || basketOf(c, h);
    s += teeSVG(mv, h.tee, aim, o.hideOthers ? [focus] : G.idxs, `${isF ? ' on' : ''}${dim ? ' dim' : ''}`, k, overview);
  }
  if (o.extra) s += o.extra(mv, k);
  return s;
}
const holeRotation = (t, b) => { const vx = b.x - t.x, vy = -(b.y - t.y); return -90 - Math.atan2(vy, vx) * 180 / Math.PI; }; // tee at the bottom, basket at the top
function coursePts(c) { const bnd = boundaryOf(c); const pts = bnd ? bnd.pts.map(p => ({ x: p[0], y: p[1] })) : []; c.holes.forEach(h => { pts.push(h.tee); (h.path || []).forEach(p => pts.push(p)); }); c.baskets.forEach(b => pts.push(b)); return pts; }
const failedSrc = new Set();
function imageryFailed(src) {
  if (failedSrc.has(src)) return; failedSrc.add(src);
  if (src !== S.mapCfg.source) return;
  const next = ['va', 'esri'].find(k => !failedSrc.has(k)) || 'illus';
  S.mapCfg.source = next;
  toast(`${IMAGERY[src].label} didn't load, so the map switched to ${IMAGERY[next].label.toLowerCase()}.`);
  maps.forEach(m => { m.renderBase(); m.draw(); });
}

/* ================= profile ================= */
let profRO = null;
function drawProfile(el, t, b, path) {
  if (profRO) { profRO.disconnect(); profRO = null; }
  if (!el || !t || !b || !T.g) { if (el) el.innerHTML = ''; return; }
  const L = [t, ...(path || []), b]; const seg = []; let tot = 0; for (let j = 1; j < L.length; j++) { const d = dist(L[j - 1], L[j]); seg.push(d); tot += d; }
  const at = s => { let j = 0; while (j < seg.length - 1 && s > seg[j]) { s -= seg[j]; j++; } const f = seg[j] ? Math.min(1, s / seg[j]) : 0; return { x: L[j].x + (L[j + 1].x - L[j].x) * f, y: L[j].y + (L[j + 1].y - L[j].y) * f }; };
  const N = 40, zs = []; for (let i = 0; i <= N; i++) { const p = at(tot * i / N); const z = elev(p.x, p.y); if (z == null) { el.innerHTML = ''; return; } zs.push(z); }
  const paint = () => {
    const W = el.clientWidth, H = el.clientHeight; if (!W || !H) return;
    let lo = Math.min(...zs), hi = Math.max(...zs); const span = Math.max(hi - lo, 2.5), mid = (lo + hi) / 2; lo = mid - span / 2; hi = mid + span / 2;
    const x = i => 4 + (W - 8) * i / N, y = z => 4 + (H - 8) * (1 - (z - lo) / (hi - lo));
    const line = zs.map((z, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(z).toFixed(1)}`).join('');
    el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" aria-hidden="true"><path class="pf" d="${line}L${x(N)} ${H}L${x(0)} ${H}Z"/><path class="pl" d="${line}"/><circle class="pt" cx="${x(0)}" cy="${y(zs[0])}" r="3"/><circle class="pb" cx="${x(N)}" cy="${y(zs[N])}" r="3.5"/></svg>`;
  };
  paint(); profRO = new ResizeObserver(paint); profRO.observe(el);
}

/* ================= views ================= */
const app = () => $('#app');
let maps = [];
function unmountMaps(keepSheet) { maps.filter(m => !(keepSheet && m === sheetMap)).forEach(m => m.destroy()); maps = keepSheet && sheetMap ? [sheetMap] : []; if (profRO) { profRO.disconnect(); profRO = null; } if (statRO) { statRO.disconnect(); statRO = null; } }
const illFor = c => mv => illMarkup(mv.id, c(), { winter: !!S.mapCfg.winter, contours: S.mapCfg.contours && T.g && T.g.contours ? { lines: T.g.contours, major: T.g.contourMajor || 5 } : null });
function mount(host, o) { const m = new MapView(host, Object.assign({ ctx, me: meLayer, ill: illFor(curCourse) }, o)); maps.push(m); return m; }
function setChrome() {
  const full = ['round', 'summary', 'map', 'hole'].includes(S.view);
  document.body.classList.toggle('full', full);
  const tab = { home: 'home', club: 'club', players: 'players', edit: 'edit' }[S.view];
  $$('.tab').forEach(a => a.setAttribute('aria-current', a.dataset.tab === tab ? 'page' : 'false'));
}
const typing = () => { const a = document.activeElement; return !!(a && a.closest && a.closest('#app') && /^(TEXTAREA|INPUT)$/.test(a.tagName) && a.value); };
function refresh(kind) {
  if (S.view !== 'round' && S.view !== 'edit' && typing()) { S.dirtyRender = true; return; }
  if (S.view === 'round') { if (S.active) updateRound(); else go('home'); return; }
  if (S.view === 'edit' && S.edit) { if (!S.edit.dirty && editMap) { S.edit.work = relink(clone(S.course), S.edit.work._lay); editMap.draw(); paintPanel(); paintSavebar(); } return; }
  if (S.view === 'map' || S.view === 'hole') { maps.forEach(m => m.draw()); return; }
  if (sheetRefresh) sheetRefresh();
  render();
}
function render() {
  unmountMaps(true); setChrome();
  const v = S.view;
  if (v === 'round') return viewRound();
  if (v === 'summary') return viewSummary();
  if (v === 'map') return viewFullMap();
  if (v === 'hole') return viewPreview();
  if (v === 'club') return viewClub();
  if (v === 'players') return viewPlayers();
  if (v === 'edit') return viewEdit();
  return viewHome();
}
function go(v, opts = {}) { const from = S.view; S.view = v; if (!opts.keepScroll) window.scrollTo(0, 0); render(); if (from !== v) { const f = app().firstElementChild; if (f) f.classList.add('enter'); } maybeAskName(); }
const syncLabel = () => ({ pending: 'Connecting…', local: 'Saved on this phone', syncing: 'Syncing…', synced: 'Synced', offline: 'Offline · saved on phone', error: 'Sync problem' }[Store.status] || '');
const syncHTML = () => `<span class="sync" id="sync" data-s="${Store.status}"><i></i>${syncLabel()}</span>`;
function paintSync() { const el = $('#sync'); if (el) { el.dataset.s = Store.status; el.innerHTML = `<i></i>${syncLabel()}`; } }
// Map buttons carry a word as well as an icon, so nobody has to guess what they do.
const fab = (act, icon, label, cls = '', text = '') => `<button class="fab${text ? ' lb' : ''}${cls ? ' ' + cls : ''}" data-act="${act}" aria-label="${label}">${icon}${text ? `<span>${text}</span>` : ''}</button>`;
const locFab = () => `<button class="fab lb loc${Loc.on ? ' on' : ''}" data-act="locate" aria-label="Show where I am on the map" aria-pressed="${Loc.on}">${IC.nav}<span>${Loc.on ? 'Showing me' : 'Find me'}</span></button>`;
const resetFab = () => fab('map-reset', IC.fit, 'Put the map back how it was', 'reset', 'Recenter');

/* ---------- home ---------- */
function viewHome() {
  const c = S.course;
  if (!c) {
    app().innerHTML = S.courseMissing ? (ls.get('dg.owner', null) === Store.courseId || !S.cloud
      ? `<div class="page"><header class="ph"><h1>The Bach9</h1>${syncHTML()}</header><div class="card pad"><h3>Set up the shared course</h3><p class="muted">Nothing is saved in the shared course yet. Once it's set up, everyone you invite sees the same course, scores and posts.</p>${Store.localSnapshot() ? `<button class="cta" data-act="seed">Start from this phone's course and rounds</button><button class="btn wide" data-act="seed-fresh" style="margin-top:10px">Start fresh from the yard map</button><p class="fine">This phone already has a course and rounds saved from testing. Start fresh to leave them behind.</p>` : '<button class="cta" data-act="seed-fresh">Set up the course</button>'}</div></div>`
      : `<div class="page"><header class="ph"><h1>The Bach9</h1>${syncHTML()}</header><div class="card pad"><h3>No course on this invite yet</h3><p class="muted">The link opened, but there's no course behind it. Check you have the latest link from whoever runs the course.</p><button class="cta" data-act="lock-other">Use a different invite</button><button class="link" data-act="seed-fresh" style="margin-top:8px">I'm setting up this course myself</button></div></div>`)
      : `<div class="page"><header class="ph"><h1>The Bach9</h1>${syncHTML()}</header><div class="skel"></div><div class="skel s2"></div></div>`;
    return;
  }
  const tt = courseTotals(c); const act = activeRound(); const recent = doneRounds().slice(0, 3);
  let h = `<section class="hero"><div class="mapbox hero-map" id="homeMap"></div>
<div class="hero-top"><div class="glass hero-card"><div class="hc-title"><button class="logo-btn" data-act="logo" aria-label="Show the course logo"><img src="icons/logo-192.jpg" alt=""></button><h1>${esc(c.name)}</h1><button class="help-pill" data-act="help" aria-label="How to use the app">${IC.help}<span>Help</span></button></div><div class="chips-row"><span class="chip-s">${plural(tt.n, 'hole')}</span><span class="chip-s">Par ${tt.par}</span><span class="chip-s">${fd(tt.d)}</span><span class="grow"></span>${syncHTML()}</div></div></div>
<div class="fabs">${resetFab()}${locFab()}${fab('fullmap', IC.expand, 'Open the full map', '', 'Full map')}</div>
<div class="me-chip glass" hidden></div><div class="map-hint" id="mapHint">Drag, pinch or twist with two fingers</div>
<div class="hero-bottom">${act ? `<button class="cta glow" data-act="resume" data-id="${esc(act.id)}">${IC.play}Resume round · Hole ${resumeIdx(act) + 1}</button>` : `<button class="cta glow" data-act="start">${IC.play}Start a round</button>`}</div></section>
<div class="page below">`;
  if (showGuide()) h += guideCard();
  h += installCard();
  if (c.draft && (!S.cloud || ls.get('dg.owner', null) === Store.courseId)) h += `<div class="note-card"><b>Placeholder spots.</b> Move the tees and baskets to where they really are in Edit.<div class="row gap"><a class="btn sm pri" href="#edit">Edit course</a><button class="btn sm" data-act="undraft">They're right</button></div></div>`;
  if (!act) liveRounds().slice(0, 2).forEach(r => { h += `<div class="card pad live other"><div class="row"><span class="live-dot"></span><b>Live now</b><span class="grow"></span><span class="muted small">Hole ${resumeIdx(r) + 1}</span></div><p class="live-who">${esc(namesOf(r))}</p><div class="row gap"><button class="btn sm" data-act="resume" data-id="${esc(r.id)}">Follow</button><button class="btn sm pri" data-act="join" data-id="${esc(r.id)}">Join the card</button></div></div>`; });
  staleRounds().slice(0, 2).forEach(r => { const t2 = totals(r); const thru = Math.max(0, ...t2.map(t => t.thru)); h += `<div class="note-card soft stale"><b>Unfinished round from ${fmtDate(r.startedAt)}</b><span class="muted"> · ${esc(namesOf(r))}${thru ? ` · thru ${thru}` : ''}</span><div class="row gap"><button class="btn sm" data-act="resume" data-id="${esc(r.id)}">Resume</button>${thru ? `<button class="btn sm" data-act="stale-finish" data-id="${esc(r.id)}">Finish it</button>` : ''}<button class="btn sm ghost danger" data-act="stale-discard" data-id="${esc(r.id)}">Discard</button></div></div>`; });
  if (act) { const t2 = totals(act); h += `<div class="card pad live"><div class="row"><span class="live-dot"></span><b>Round in progress</b><span class="grow"></span><span class="muted small">${fmtTime(act.startedAt)}</span></div><div class="av-row">${act.players.map(p => { const t = t2.find(x => x.pid === p); return `<span class="av-item">${avatar(p, act, 'sm')}<span>${esc(pname(p, act))}</span><b class="${t.rel > 0 ? 'over' : t.rel < 0 ? 'under' : ''}">${t.thru ? relTxt(t.rel) : '–'}</b></span>`; }).join('')}</div></div>`; }
  h += `<h2 class="sh">Holes<span class="sh-sub">${multiLayout() ? esc(curLayout().name) + ' · ' : ''}Par ${tt.par} · ${fd(tt.d)}</span></h2>${layoutChips()}`;
  h += c.holes.length ? `<div class="hgrid">${c.holes.map((x, i) => holeCard(c, i)).join('')}</div>${holeArt(c)}` : '<div class="card"><p class="empty">No holes yet. Add some in Edit.</p></div>';
  h += `<h2 class="sh">Recent rounds${recent.length ? '<a class="link" href="#club">Clubhouse</a>' : ''}</h2><div class="card list">${recent.length ? recent.map(roundRow).join('') : '<p class="empty">No rounds yet. Your finished rounds land here.</p>'}</div>`;
  h += `<div class="wed-foot">${polaroid('')}</div>`;
  h += '</div>';
  app().innerHTML = h;
  const m = mount($('#homeMap'), { label: 'Course map, drag to move around', draw: mv => drawScene(mv, S.course, { showMandos: 'all' }), onTap: key => { if (key && key.startsWith('hole:')) { S.previewIdx = +key.split(':')[1]; go('hole'); } } });
  requestAnimationFrame(() => m.fit(0, coursePts(c), { t: 120, r: 24, b: 96, l: 24 }));
  const mh = $('#mapHint'); const seen = ls.get('dg.mapHint', 0); if (mh) { if (seen >= 3) mh.remove(); else if (!S.hintCounted) { S.hintCounted = true; ls.set('dg.mapHint', seen + 1); } }
  updateMeChips();
}
/* ---------- help ---------- */
// A short "how it works" card for people new to the app. Goes away after their first finished round, or when they tap Got it.
const showGuide = () => !ls.get('dg.guideHide', false);
const guideCard = () => `<div class="card pad guide"><h3>Quick start</h3><ol class="steps"><li><b>1</b><span><strong>Start a round</strong> and pick the card.</span></li><li><b>2</b><span>Score each hole with <strong>+</strong> and <strong>−</strong>, or tap the score to pick a number.</span></li><li><b>3</b><span><strong>Finish round</strong> on the last hole. Results land in the Clubhouse.</span></li></ol><div class="row gap"><button class="btn sm" data-act="help">Help</button><button class="btn sm pri" data-act="guide-hide">Got it</button></div></div>`;
const HELP = [
  ['Scoring', 'Start each hole at –. The first <strong>+</strong> sets par and the first <strong>−</strong> sets one under, then they count up and down. Tap the score itself to pick any number.'],
  ['Moving around', 'Swipe, tap a hole number along the top, or use <strong>Next hole</strong>. <strong>Course</strong> (top left) leaves the round saved; <strong>Resume round</strong> picks it back up.'],
  ['Fixing a round', 'Open a finished round and tap <strong>Edit scores</strong>.'],
  ['Plays like', 'Distance adjusted for elevation: about 3 ft per foot of drop or climb.'],
  ['The map', '<strong>Find me</strong> shows your spot and distance to the basket. <strong>Recenter</strong> appears once you move the map.'],
  ['Who sees it', 'Everyone with the invite link shares the course, scores and Clubhouse.']
];
function openHelp() {
  openSheet(`<h2>Help</h2><div class="help">${HELP.map(([t, d]) => `<section><h3>${t}</h3><p>${d}</p></section>`).join('')}</div><button class="btn wide" data-act="install" style="margin-top:6px">Add to home screen</button><button class="cta" data-close style="margin-top:10px">Done</button>`, el => el.addEventListener('click', e => { if (e.target.closest('[data-close]')) closeSheet(); }));
}
// The wedding photo. Lives at the bottom of Home, and pops up on the finish screen for an ace, a personal best, or a phone's first round.
const WED_ALT = 'Wedding day photo, with a Champion Roadrunner where the bride\'s face should be';
const polaroid = cls => `<button class="pola${cls ? ' ' + cls : ''}" data-act="wedding" aria-label="Open the wedding photo"><span class="pola-tape"></span><img src="img/wedding-360.jpg" alt="${WED_ALT}"><span class="pola-cap">Till death do us par.</span></button>`;
function wedMoment(r, tt) {
  for (const t of tt) { const i = (r.scores[t.pid] || []).findIndex(v => v === 1); if (i >= 0) return `${pname(t.pid, r)} aced hole ${i + 1}`; }
  for (const t of tt) if (compareLine(r, t).startsWith('New personal best')) return `New personal best for ${pname(t.pid, r)}`;
  return ls.get('dg.wedSeen', false) ? null : 'First round in the books';
}
// Where the group is: the hole after the furthest one anyone has scored, in playing order (rounds can start on any hole).
function resumeIdx(r) { const n = r.holes.length, st = r.startHole || 0; let last = -1; for (let k = 0; k < n; k++) { const j = (st + k) % n; if (r.players.some(p => (r.scores[p] || [])[j] != null)) last = k; } return (st + Math.min(last + 1, n - 1)) % n; }
// Hole cards: a small drawing of each hole, tee at the bottom, basket at the top. The yard drawing is made once (holeArt) and reused by every card.
function holeCard(c, i) {
  const d = holeData(c, i); const z = fz(d.dz); const h = d.h;
  let svg = '';
  if (d.b) {
    const L = holeLine(c, h); const rot = holeRotation(d.t, d.b); const a = rot * Math.PI / 180, cs = Math.cos(a), sn = Math.sin(a);
    const R = p => ({ x: p.x * cs - (-p.y) * sn, y: p.x * sn + (-p.y) * cs });
    const rp = L.map(R); let x0 = Math.min(...rp.map(p => p.x)), x1 = Math.max(...rp.map(p => p.x)), y0 = Math.min(...rp.map(p => p.y)), y1 = Math.max(...rp.map(p => p.y));
    const H = Math.max(y1 - y0, 12) * 1.5 + 8, W = H * 0.86; const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    const k = H / 190; const pts = L.map(p => `${r2(p.x)},${r2(-p.y)}`).join(' ');
    const ang = Math.atan2(-((L[1] || d.b).y - d.t.y), (L[1] || d.b).x - d.t.x) * 180 / Math.PI;
    svg = `<svg class="hc-map" viewBox="${r2(cx - W / 2)} ${r2(cy - H / 2)} ${r2(W)} ${r2(H)}" aria-hidden="true"><g transform="rotate(${r2(rot)})"><use href="#hcArt"/>
<polyline class="hc-line" points="${pts}" style="stroke-width:${r2(7 * k)}"/>
<g transform="translate(${r2(d.t.x)} ${r2(-d.t.y)}) rotate(${r2(ang)})"><rect class="hc-tee" x="${r2(-11 * k)}" y="${r2(-7 * k)}" width="${r2(22 * k)}" height="${r2(14 * k)}" rx="${r2(3.5 * k)}" style="stroke-width:${r2(1.6 * k)}"/></g>
<circle class="hc-bsk" cx="${r2(d.b.x)}" cy="${r2(-d.b.y)}" r="${r2(8 * k)}" style="stroke-width:${r2(2.6 * k)}"/><circle class="hc-bsk-c" cx="${r2(d.b.x)}" cy="${r2(-d.b.y)}" r="${r2(2.6 * k)}"/></g></svg>`;
  }
  return `<button class="hc" data-act="preview" data-i="${i}" aria-label="Hole ${i + 1}, ${fd(d.d)}, par ${d.par}">${svg || '<span class="hc-map none"></span>'}<span class="hc-num">${i + 1}</span><span class="hc-par">Par ${d.par}</span>${h.teePhoto ? `<span class="hc-cam">${IC.camera}</span>` : ''}
<span class="hc-body"><span class="hc-d"><b>${fd(d.d)}</b>${isFlat(d.dz) ? '<em class="flat">flat</em>' : `<em class="${z.cls}">${esc(z.txt)}</em>`}</span><span class="hc-pl">${isFlat(d.dz) ? (h.mandos.length ? 'Has a mando' : (d.b ? esc(d.b.name) : '')) : `Plays like <b>${fd(d.pl)}</b>`}</span></span></button>`;
}
function holeArt(c) {
  const g = T.g; const ld = g && g.land; const win = !!S.mapCfg.winter; const ill = illMarkup('hc', c, { winter: win, contours: S.mapCfg.contours && g && g.contours ? { lines: g.contours, major: g.contourMajor || 5 } : null });
  const land = ld ? `<rect class="i-out${win ? ' win' : ''}" x="${ld.x0 - 300}" y="${-ld.y0 - 300}" width="${ld.w + 600}" height="${ld.h + 600}"/><image href="data/${win ? ld.winter : ld.summer}" x="${ld.x0}" y="${-ld.y0}" width="${ld.w}" height="${ld.h}" preserveAspectRatio="none"/>` : '';
  return `<svg class="art-lib" width="0" height="0" aria-hidden="true"><defs>${illDefs('hc')}<g id="hcArt">${land}${ill.ground}${ill.top}</g></defs></svg>`;
}
function holeRow(c, i) {
  const d = holeData(c, i); const z = fz(d.dz);
  return `<button class="li" data-act="preview" data-i="${i}"><span class="num">${i + 1}</span><span class="grow"><span class="t">Par ${d.par} · ${esc(d.b ? d.b.name : 'No basket')}</span><span class="m"><span class="${z.cls}">${esc(z.word)}${z.txt !== 'Flat' ? ' ' + esc(z.txt.replace(/^[▲▼] /, '')) : ''}</span>${!isFlat(d.dz) ? ` · plays like ${fd(d.pl)}` : ''}${d.h.mandos.length ? ' · mando' : ''}</span></span><span class="r">${fd(d.d)}</span>${IC.right}</button>`;
}
function roundRow(r) {
  const tt = totals(r).slice().sort((a, b) => a.tot - b.tot);
  return `<button class="li" data-act="openround" data-id="${esc(r.id)}"><span class="avs">${tt.slice(0, 3).map(t => avatar(t.pid, r, 'xs')).join('')}</span><span class="grow"><span class="t">${fmtDate(r.startedAt)}${r.status === 'active' ? ' <em class="tag">Live</em>' : ''}</span><span class="m">${tt.map(t => `${esc(pname(t.pid, r))} ${t.thru ? relTxt(t.rel) : '–'}`).join(' · ')}</span></span>${IC.right}</button>`;
}
// A round in progress belongs to this phone if you're on the card or you started it here. Other people's live rounds
// show as a "Live now" card you can follow or join. A round nobody has touched for 12 hours counts as abandoned.
const STALE_MS = 12 * 3600e3;
const isStale = r => Date.now() - (r.updatedAt || r.startedAt || 0) > STALE_MS;
const onCard = r => { const me = meId(); return !!(me && (r.players.includes(me) || r.by === me)) || ls.get('dg.started', []).includes(r.id); };
function activeRound() { if (S.active && S.active.status === 'active') return S.active; return S.rounds.find(r => r.status === 'active' && onCard(r) && !isStale(r)) || null; }
const liveRounds = () => S.rounds.filter(r => r.status === 'active' && !onCard(r) && !isStale(r) && !(S.active && S.active.id === r.id));
const staleRounds = () => S.rounds.filter(r => r.status === 'active' && onCard(r) && isStale(r) && !(S.active && S.active.id === r.id));
const namesOf = r => { const n = r.players.map(p => pname(p, r)); return n.length <= 2 ? n.join(' & ') : `${n.slice(0, -1).join(', ')} & ${n[n.length - 1]}`; };
/* ---------- full map ---------- */
function viewFullMap() {
  const c = S.course; if (!c) return go('home');
  app().innerHTML = `<div class="mapbox full-map" id="fullMap"><div class="map-top"><button class="fab lb" data-act="back" aria-label="Back to the course">${IC.left}<span>Back</span></button><div class="glass title-pill">${esc(c.name)}</div><span class="fab ghost"></span></div>
<div class="fabs">${resetFab()}${locFab()}${fab('layers', IC.layers, 'Change how the map looks', '', 'Map style')}</div><div class="me-chip glass" hidden></div><div class="credit">${esc(IMAGERY[S.mapCfg.source].credit)}</div></div>`;
  const m = mount($('#fullMap'), { label: 'Full course map', draw: mv => drawScene(mv, S.course, { showMandos: 'all' }), onTap: key => { if (key && key.startsWith('hole:')) { S.previewIdx = +key.split(':')[1]; go('hole'); } } });
  requestAnimationFrame(() => m.fit(0, coursePts(c), { t: 80, r: 24, b: 60, l: 24 }));
  updateMeChips();
}

/* ---------- hole preview ---------- */
let pvMap = null;
function viewPreview() {
  const c = S.course; if (!c || !c.holes.length) return go('home');
  const i = Math.min(Math.max(S.previewIdx, 0), c.holes.length - 1); S.previewIdx = i;
  app().innerHTML = `<div class="round preview"><header class="rbar"><button class="hbtn" data-act="back" aria-label="Back to the course">${IC.left}<span>Back</span></button><div class="rbar-t" id="pvTitle"></div><span class="hbtn ghost" aria-hidden="true"></span></header>
<div class="rmap-wrap"><div class="mapbox rmap tall" id="holeMap"><div class="map-chips"><button class="chip-g" id="zChip" data-act="playsinfo" aria-label="How plays like is worked out"></button></div><div class="fabs">${locFab()}${resetFab()}</div><div class="me-chip glass" hidden></div><div class="prof" id="prof"></div></div></div>
<div id="pvNote"></div><div class="rfoot"><div class="row gap"><button class="btn big" data-act="pv" data-d="-1" id="pvPrev">${IC.left}Previous</button><button class="btn big" data-act="pv" data-d="1" id="pvNext">Next${IC.right}</button></div><button class="cta" data-act="start">${IC.play}Play from here</button></div></div>`;
  pvMap = mount($('#holeMap'), { minK: 0.1, label: 'Hole map', draw: mv => drawScene(mv, S.course, { hole: S.previewIdx, hideOthers: true }) });
  paintPreview(false);
}
function paintPreview(animate) {
  const c = S.course, i = S.previewIdx, d = holeData(c, i); const z = fz(d.dz);
  $('#pvTitle').innerHTML = `<b>Hole ${i + 1}</b><span>Par ${d.par} · ${fd(d.d)}</span>`;
  $('#zChip').innerHTML = shotLine(d.d, d.dz);
  $('#pvPrev').disabled = i === 0; $('#pvNext').disabled = i === c.holes.length - 1;
  $('#pvNote').innerHTML = teePhotoHTML(d.h, false) + noteHTML(d.h);
  if (d.b) { const pts = [d.t, d.b, ...(d.h.path || []), ...(d.h.mandos || [])]; requestAnimationFrame(() => pvMap.fit(holeRotation(d.t, d.b), pts, { t: 64, r: 74, b: 70, l: 30 }, animate)); }
  drawProfile($('#prof'), d.t, d.b, d.h.path); updateMeChips();
}
function noteHTML(h) { return h && h.note ? `<div class="hole-note"><b>About this hole</b>${esc(h.note)}</div>` : ''; }

/* ---------- start round ---------- */
function openStart() {
  if (!S.course || !S.course.holes.length) { toast('Add holes in Edit first.'); return; }
  let sel = ls.get('dg.lastPlayers', []).filter(id => S.players.some(p => p.id === id)); const me = meId(); if (!sel.length && me) sel = [me];
  const chips = () => S.players.length ? S.players.map(p => { const n = sel.indexOf(p.id); return `<button class="pchip" data-pp="${esc(p.id)}" aria-pressed="${n >= 0}">${avatar(p.id, null, 'sm')}<span>${esc(p.name)}</span>${n >= 0 ? `<b class="ord">${n + 1}</b>` : ''}</button>`; }).join('') : '<p class="muted small">No players yet. Add the first one below.</p>';
  const paint = el => { el.querySelector('#pchips').innerHTML = chips(); const go2 = el.querySelector('#go'); go2.disabled = !sel.length; go2.innerHTML = sel.length ? `${IC.play}Tee off · ${plural(sel.length, 'player')}` : 'Pick at least one player'; };
  let layChanged = false;
  const layHTML = () => multiLayout() ? `<label class="f" style="margin-top:4px">Layout</label><div class="lay-switch in-sheet">${S.course.layouts.map(L => `<button type="button" data-ly="${esc(L.id)}" aria-selected="${L.id === S.course._lay}">${esc(L.name)}</button>`).join('')}</div>` : '';
  const holeOpts = () => S.course.holes.map((h, i) => `<option value="${i}"${S.view === 'hole' && i === S.previewIdx ? ' selected' : ''}>Hole ${i + 1}</option>`).join('');
  openSheet(`<h2>Who's playing?</h2><div id="layPick">${layHTML()}</div><p class="muted small">Tap players in the order they'll throw.</p><div class="pchips" id="pchips"></div>
<form class="row gap addrow" id="addp"><input type="text" id="newp" placeholder="Add a player" maxlength="24" autocomplete="off" aria-label="New player name"><button class="btn" type="submit">Add</button></form>
<label class="f" for="sh">Start on</label><select id="sh">${holeOpts()}</select>
<button class="cta" id="go" style="margin-top:16px"></button>`, el => {
    paint(el);
    sheetRefresh = () => { sel = sel.filter(id => S.players.some(p => p.id === id)); paint(el); };
    el.addEventListener('click', e => {
      const ly = e.target.closest('[data-ly]'); if (ly) { setLayout(ly.dataset.ly); layChanged = true; el.querySelector('#layPick').innerHTML = layHTML(); el.querySelector('#sh').innerHTML = holeOpts(); return; }
      const b = e.target.closest('[data-pp]'); if (b) { haptic(); const id = b.dataset.pp; const n = sel.indexOf(id); if (n >= 0) sel.splice(n, 1); else sel.push(id); paint(el); return; }
      if (e.target.closest('#go') && sel.length) { ls.set('dg.lastPlayers', sel); const sh = +el.querySelector('#sh').value; sheetClose = null; closeSheet(); startRound(sel.slice(), sh); }
    });
    el.querySelector('#addp').addEventListener('submit', e => {
      e.preventDefault(); const inp = el.querySelector('#newp'); const name = inp.value.trim().slice(0, 24); if (!name) return;
      const ex = S.players.find(p => p.name.toLowerCase() === name.toLowerCase());
      if (ex) { if (!sel.includes(ex.id)) sel.push(ex.id); inp.value = ''; paint(el); return; }
      const id = uid(); const p = { name, createdAt: Date.now() }; S.players.push(Object.assign({ id }, p)); sel.push(id); Store.write('players', id, p); inp.value = ''; paint(el);
    });
  }, () => { if (layChanged && S.view !== 'round') render(); });
}
function startRound(pids, startIdx) {
  const c = S.course;
  const holes = c.holes.map((h, i) => { const d = holeData(c, i); return { n: i + 1, hid: h.id, par: h.par, basket: h.basket, dist: r2(d.d || 0), dz: d.dz == null ? null : r2(d.dz) }; });
  const now = Date.now();
  const LY = curLayout(c); const r = { status: 'active', startedAt: now, updatedAt: now, course: c.name, layout: LY.id, layoutName: LY.name, rev: LY.rev || 1, players: pids, names: Object.fromEntries(pids.map(p => [p, pname(p)])), holes, fp: fingerprint(holes), scores: Object.fromEntries(pids.map(p => [p, holes.map(() => null)])), startHole: startIdx || 0, by: meId() || null };
  const id = uid(); ls.set('dg.started', [id, ...ls.get('dg.started', [])].slice(0, 30)); S.active = Object.assign({ id }, r); S.rounds.unshift(clone(S.active));
  Store.write('rounds', id, r); S.holeIdx = startIdx || 0; haptic(15); go('round');
}
let saveT = 0;
// Score taps only send the changed players' scores, so two phones keeping score on the same card don't overwrite each other.
// Anything structural (finishing, adding a player) writes the whole round.
const dirty = new Set(); let saveFull = false, saveId = null;
function saveActive(now, pid) {
  const a = S.active; if (!a) return; a.updatedAt = Date.now();
  if (pid) dirty.add(pid); else saveFull = true; saveId = a.id;
  const i = S.rounds.findIndex(r => r.id === a.id); if (i >= 0) S.rounds[i] = clone(a);
  clearTimeout(saveT); if (now) writeActive(); else saveT = setTimeout(writeActive, 450);
}
function writeActive() {
  clearTimeout(saveT); const a = S.active && S.active.id === saveId ? S.active : S.rounds.find(r => r.id === saveId); if (!a) { dirty.clear(); saveFull = false; return; }
  if (saveFull) Store.write('rounds', a.id, a);
  else if (dirty.size) Store.patch('rounds', a.id, { scores: Object.fromEntries([...dirty].filter(p => a.scores[p]).map(p => [p, a.scores[p]])), updatedAt: a.updatedAt });
  dirty.clear(); saveFull = false;
}
const flushActive = () => { if (dirty.size || saveFull) writeActive(); };

/* ---------- round ---------- */
let roundMap = null;
function viewRound() {
  const r = S.active; if (!r) return go('home');
  app().innerHTML = `<div class="round" id="roundEl"><header class="rbar"><button class="hbtn" data-act="round-close" aria-label="Back to the course. The round stays saved">${IC.left}<span>Course</span></button><div class="rbar-t" id="rTitle"></div><button class="hbtn" data-act="round-menu" aria-label="Round menu"><span>Menu</span></button></header>
<nav class="pager" id="pager" aria-label="Holes"></nav>
<div class="rmap-wrap${S.roundMap ? '' : ' closed'}" id="rmapWrap"><div class="mapbox rmap" id="holeMap"><div class="map-chips"><button class="chip-g" id="zChip" data-act="playsinfo" aria-label="How plays like is worked out"></button></div><div class="fabs">${locFab()}${resetFab()}</div><div class="me-chip glass" hidden></div><div class="prof" id="prof"></div></div></div>
<div class="swipe" id="swipe"><div id="rNote"></div><div class="cards" id="cards"></div></div>
<div class="rfoot"><div class="next-info" id="nextInfo"></div><button class="cta" id="nextBtn" data-act="hole" data-d="1"></button></div></div>`;
  roundMap = mount($('#holeMap'), { minK: 0.1, label: 'Hole map', draw: mv => drawScene(mv, S.course, { hole: roundCi(), hideOthers: true }) });
  $('#roundEl').dataset.n = Math.min(r.players.length, 3); wake(true);
  bindSwipe($('#swipe'), d => changeHole(d)); bindSwipe($('#rTitle'), d => changeHole(d));
  paintHole(false); updateRound();
}
function roundCi() { const r = S.active, c = S.course; if (!r || !c) return null; const rh = r.holes[S.holeIdx]; const ci = rh ? c.holes.findIndex(h => h.id === rh.hid) : -1; return ci < 0 ? null : ci; }
function paintHole(animate, dir) {
  const r = S.active; const i = S.holeIdx; const rh = r.holes[i]; const c = S.course; const ci = roundCi();
  const live = ci != null ? holeData(c, ci) : null; const dz = live ? live.dz : rh.dz; const z = fz(dz);
  const dd = live ? live.d : rh.dist;
  $('#rTitle').innerHTML = `<b>Hole ${i + 1}</b><span>Par ${rh.par} · ${fd(dd)}${isFlat(dz) || S.roundMap ? '' : ` · plays ${fd(playsLike(dd, dz))}`}</span>`;
  $('#zChip').innerHTML = shotLine(dd, dz);
  $('#rNote').innerHTML = teePhotoHTML(live && live.h, false) + noteHTML(live && live.h);
  if (roundMap && live && live.b) { const pts = [live.t, live.b, ...(live.h.path || []), ...(live.h.mandos || [])]; requestAnimationFrame(() => roundMap.fit(holeRotation(live.t, live.b), pts, { t: 58, r: 74, b: 60, l: 30 }, animate)); }
  if (live) drawProfile($('#prof'), live.t, live.b, live.h.path);
  if (animate && dir) { const el = $('#cards'); el.classList.remove('in-l', 'in-r'); void el.offsetWidth; el.classList.add(dir > 0 ? 'in-r' : 'in-l'); }
}
function updateRound() {
  const r = S.active; if (!r) return; const i = S.holeIdx; const n = r.holes.length; const rh = r.holes[i]; const tt = totals(r);
  const el = $('#cards'); if (!el) return; const re = $('#roundEl'); if (re && re.dataset.n !== String(Math.min(r.players.length, 3))) { re.dataset.n = Math.min(r.players.length, 3); if (roundMap) setTimeout(() => paintHole(false), 50); }
  const lead = leaderOf(tt);
  el.innerHTML = r.players.map(pid => {
    const s = (r.scores[pid] || [])[i]; const t = tt.find(x => x.pid === pid); const cls = scoreClass(s, rh.par);
    const ctl = `<button class="sb" data-act="sc" data-p="${esc(pid)}" data-d="-1" aria-label="One less">−</button><button class="sn ${s == null ? 'empty' : cls}" data-act="pick" data-p="${esc(pid)}" aria-label="${s == null ? 'No score yet' : `${s} strokes, ${scoreName(s, rh.par)}`}. Tap to pick a number">${s == null ? '<i class="dash"></i>' : s}</button><button class="sb" data-act="sc" data-p="${esc(pid)}" data-d="1" aria-label="One more">+</button>`;
    return `<div class="pc" data-pid="${esc(pid)}">${avatar(pid, r)}<div class="pc-n"><b>${esc(pname(pid, r))}${lead === pid ? `<span class="pc-crown" title="In the lead">${IC.crown}</span>` : ''}</b><span>${t.thru ? `<em class="${t.rel > 0 ? 'over' : t.rel < 0 ? 'under' : 'even'}">${relTxt(t.rel)}</em> · ${t.tot} thru ${t.thru}` : 'Not started'}${s != null ? ` · <i class="sname ${cls}">${scoreName(s, rh.par)}</i>` : ''}</span></div><div class="sc">${ctl}</div></div>`;
  }).join('');
  const allSet = r.players.every(p => (r.scores[p] || [])[i] != null);
  $('#pager').innerHTML = r.holes.map((h, j) => { const done = r.players.every(p => (r.scores[p] || [])[j] != null); const first = (r.scores[r.players[0]] || [])[j]; return `<button class="pg${j === i ? ' cur' : ''}${done ? ' done' : ''}" data-act="goto" data-i="${j}" aria-label="Hole ${j + 1}${done ? ', scored' : ''}"><b>${j + 1}</b><i class="${done ? scoreClass(first, h.par) : ''}"></i></button>`; }).join('');
  const cur = $('#pager .cur'); if (cur) cur.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
  const last = i === n - 1; const nb = $('#nextBtn');
  nb.innerHTML = last ? 'Finish round' : `Next hole${IC.right}`; nb.dataset.d = last ? 'finish' : '1'; nb.classList.toggle('ready', allSet);
  const c = S.course; let nt = '';
  if (!last && c && allSet) { const a = c.holes.find(h => h.id === rh.hid), b2 = c.holes.find(h => h.id === r.holes[i + 1].hid); const bk = a && basketOf(c, a); if (bk && b2) nt = `Hole ${i + 2} tee is ${fd(dist(bk, b2.tee))} from this basket`; }
  $('#nextInfo').textContent = nt; updateMeChips();
}
function changeHole(d) {
  const r = S.active; if (!r) return; const n = r.holes.length; const j = Math.min(Math.max(S.holeIdx + d, 0), n - 1); if (j === S.holeIdx) return;
  S.holeIdx = j; haptic(6); paintHole(true, d); updateRound(); maps.forEach(m => m.drawMe());
}
function bindSwipe(el, cb) {
  if (!el) return; let sx = 0, sy = 0, on = false;
  el.addEventListener('touchstart', e => { const t = e.touches[0]; sx = t.clientX; sy = t.clientY; on = true; }, { passive: true });
  el.addEventListener('touchend', e => { if (!on) return; on = false; const t = e.changedTouches[0]; const dx = t.clientX - sx, dy = t.clientY - sy; if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) cb(dx < 0 ? 1 : -1); }, { passive: true });
}
// Who's ahead mid-round: lowest score against par among players who have started, if nobody shares it.
function leaderOf(tt) { const on = tt.filter(t => t.thru); if (tt.length < 2 || !on.length) return null; const best = Math.min(...on.map(t => t.rel)); const top = on.filter(t => t.rel === best); return top.length === 1 ? top[0].pid : null; }
function setScore(pid, v) {
  const r = S.active; if (!r) return; const i = S.holeIdx;
  const arr = r.scores[pid] || (r.scores[pid] = r.holes.map(() => null)); const was = arr[i]; arr[i] = v;
  haptic(v === 1 ? [30, 40, 60] : 10); saveActive(false, pid); updateRound();
  const b = $(`.pc[data-pid="${CSS.escape(pid)}"] .nb.on`); if (b) { b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); }
  if (v === 1 && was !== 1) aceBurst(pname(pid, r));
}
function aceBurst(name) {
  confetti(); const el = document.createElement('div'); el.className = 'ace-burst'; el.setAttribute('role', 'status');
  el.innerHTML = `<b>ACE!</b><span>${esc(name)} got a hole in one</span>`; document.body.appendChild(el); setTimeout(() => el.remove(), 2600);
}
// Keep the screen on during a round, so the phone doesn't lock between holes.
let wakeLock = null;
async function wake(on) {
  try {
    if (on && !wakeLock && 'wakeLock' in navigator && document.visibilityState === 'visible') { wakeLock = await navigator.wakeLock.request('screen'); wakeLock.addEventListener('release', () => { wakeLock = null; }); }
    else if (!on && wakeLock) { const w = wakeLock; wakeLock = null; await w.release(); }
  } catch (e) { wakeLock = null; }
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && S.view === 'round') wake(true); });
function scoreTap(pid, d) {
  const r = S.active; if (!r) return; const i = S.holeIdx; const par = r.holes[i].par;
  const arr = r.scores[pid] || (r.scores[pid] = r.holes.map(() => null)); const cur = arr[i];
  arr[i] = cur == null ? (d < 0 ? par - 1 : par) : Math.min(Math.max(cur + d, 1), 20);
  haptic(arr[i] === 1 ? [30, 40, 60] : 8); saveActive(false, pid); updateRound(); if (arr[i] === 1 && cur !== 1) aceBurst(pname(pid, r));
  const sn = $(`.pc[data-pid="${CSS.escape(pid)}"] .sn`); if (sn) { sn.classList.remove('pop'); void sn.offsetWidth; sn.classList.add('pop'); }
}
function openPicker(pid, rr, ii, after) {
  const r = rr || S.active; const i = ii ?? S.holeIdx; const par = r.holes[i].par; const cur = (r.scores[pid] || [])[i];
  const nums = Array.from({ length: 12 }, (_, k) => k + 1);
  openSheet(`<h2>${esc(pname(pid, r))} · Hole ${i + 1}</h2><p class="muted small">Par ${par}</p><div class="pick">${nums.map(v => `<button class="pk ${scoreClass(v, par)}${v === cur ? ' cur' : ''}" data-v="${v}"><b>${v}</b><span>${scoreName(v, par)}</span></button>`).join('')}</div>${cur != null && !after ? '<button class="btn ghost danger" data-clear style="width:100%;margin-top:10px">Clear score</button>' : ''}`, el => {
    el.addEventListener('click', e => { const b = e.target.closest('[data-v]'); const cl = e.target.closest('[data-clear]'); if (!b && !cl) return; const was = (r.scores[pid] || [])[i]; (r.scores[pid] = r.scores[pid] || r.holes.map(() => null))[i] = b ? +b.dataset.v : null; haptic(); closeSheet(); if (after) after(); else { saveActive(false, pid); updateRound(); if (b && +b.dataset.v === 1 && was !== 1) aceBurst(pname(pid, r)); } });
  }, null, 'compact');
}
async function finishRound() {
  const r = S.active; if (!r) return;
  const missing = r.players.filter(p => (r.scores[p] || []).some(v => v == null));
  if (missing.length) {
    if (r.players.every(p => (r.scores[p] || []).every(v => v == null))) { toast('Enter at least one score first.'); return; }
    const ans = await ask('Some holes are blank', `${missing.map(p => pname(p, r)).join(', ')} ${missing.length === 1 ? 'has' : 'have'} holes without a score. Fill those with par and finish?`, [{ label: 'Fill with par and finish', cls: 'pri', v: 'fill' }, { label: 'Keep playing', v: null }]);
    if (ans !== 'fill') return;
    r.players.forEach(p => { r.scores[p] = r.holes.map((h, j) => (r.scores[p] || [])[j] == null ? h.par : r.scores[p][j]); });
  }
  r.status = 'done'; r.finishedAt = Date.now(); saveActive(true); haptic(25);
  S.sumId = r.id; S.active = null; S.celebrate = true; ls.set('dg.guideHide', true); wake(false); go('summary');
}
async function roundMenu() {
  const r = S.active; if (!r) return;
  const ans = await ask('Round', '', [{ label: 'Scorecard', v: 'card' }, { label: S.roundMap ? 'Hide hole map' : 'Show hole map', v: 'map' }, { label: 'Add a player', v: 'add' }, { label: 'Help', v: 'help' }, { label: 'Finish round', cls: 'pri', v: 'finish' }, { label: 'Discard round', cls: 'danger', v: 'discard' }]);
  if (ans === 'card') { S.sumId = r.id; go('summary'); }
  else if (ans === 'map') { S.roundMap = !S.roundMap; ls.set('dg.roundMap', S.roundMap); $('#rmapWrap').classList.toggle('closed', !S.roundMap); if (S.roundMap) setTimeout(() => paintHole(false), 320); else paintHole(false); }
  else if (ans === 'help') openHelp();
  else if (ans === 'finish') finishRound();
  else if (ans === 'add') addToRound();
  else if (ans === 'discard') { const ok = await ask('Discard this round?', 'All of its scores will be deleted.', [{ label: 'Discard round', cls: 'danger', v: true }, { label: 'Keep it', v: false }]); if (ok) { Store.remove('rounds', r.id); S.rounds = S.rounds.filter(x => x.id !== r.id); S.active = null; wake(false); go('home'); toast('Round discarded.'); } }
}
function addToRound() {
  const r = S.active; const avail = S.players.filter(p => !r.players.includes(p.id));
  openSheet(`<h2>Add a player</h2><div class="pchips">${avail.map(p => `<button class="pchip" data-ap="${esc(p.id)}">${avatar(p.id, null, 'sm')}<span>${esc(p.name)}</span></button>`).join('') || '<p class="muted small">Everyone saved is already on the card.</p>'}</div>
<form class="row gap addrow" id="apf"><input type="text" id="apn" placeholder="New player name" maxlength="24" autocomplete="off" aria-label="New player name"><button class="btn" type="submit">Add</button></form>`, el => {
    const add = id => { r.players.push(id); r.names[id] = pname(id); r.scores[id] = r.holes.map(() => null); saveActive(true); closeSheet(); updateRound(); };
    el.addEventListener('click', e => { const b = e.target.closest('[data-ap]'); if (b) add(b.dataset.ap); });
    el.querySelector('#apf').addEventListener('submit', e => { e.preventDefault(); const name = el.querySelector('#apn').value.trim().slice(0, 24); if (!name) return; const id = uid(); const p = { name, createdAt: Date.now() }; S.players.push(Object.assign({ id }, p)); Store.write('players', id, p); add(id); });
  });
}

/* ---------- summary ---------- */
function viewSummary() {
  const r = S.rounds.find(x => x.id === S.sumId) || (S.active && S.active.id === S.sumId ? S.active : null); if (!r) return go('club');
  const tt = totals(r).slice().sort((a, b) => (b.thru - a.thru) || (a.rel - b.rel));
  const par = sum(r.holes.map(h => h.par)); const dd = sum(r.holes.map(h => h.dist || 0)); const isActive = r.status === 'active';
  const win = !isActive && tt.length > 1 && tt[0].complete && !(tt[1].complete && tt[1].tot === tt[0].tot) ? tt[0] : null;
  const celebrate = S.celebrate; S.celebrate = false; const editing = !isActive && S.rEdit === r.id;
  let h = `<div class="round summary"><header class="rbar"><button class="icon-btn" data-act="${isActive ? 'backround' : 'sum-close'}" aria-label="Close">${isActive ? IC.down : IC.x}</button><div class="rbar-t"><b>${isActive ? 'Scorecard' : editing ? 'Editing scores' : 'Round complete'}</b><span>${fmtDate(r.startedAt)} · ${fmtTime(r.startedAt)}</span></div>${!isActive ? `<button class="icon-btn" data-act="share-img" data-id="${esc(r.id)}" aria-label="Share the scorecard">${IC.share}</button>` : '<span class="icon-btn ghost"></span>'}</header><div class="page">`;
  if (win || (!isActive && tt.length === 1)) { const w = win || tt[0]; const rt = ratingOf(r, w.pid); h += `<div class="podium${celebrate ? ' cele' : ''}">${avatar(w.pid, r, 'xl')}<div class="pod-n">${tt.length > 1 ? 'Winner' : 'Final'}</div><div class="pod-name">${esc(pname(w.pid, r))}</div><div class="pod-score"><b>${w.tot}</b><span class="${w.rel > 0 ? 'over' : w.rel < 0 ? 'under' : ''}">${relTxt(w.rel)}</span></div>${rt ? `<div class="pod-rt">Rating <b>${rt.rating}</b>${rt.prov ? ' · early' : ''}</div>` : ''}</div>`; }
  const lyr = S.course && S.course.layouts.find(l => l.id === (r.layout || 'main')); const older = lyr && (r.rev || 1) < (lyr.rev || 1);
  h += `<div class="sub-line">${multiLayout() || older ? `${esc(r.layoutName || (lyr && lyr.name) || 'Main')}${older ? ' (earlier version)' : ''} · ` : ''}${plural(r.holes.length, 'hole')} · Par ${par} · ${fd(dd)}${r.editedAt ? ' · edited' : ''}</div>`;
  h += '<div class="card list">' + tt.map((t, idx) => { const rt = isActive ? null : ratingOf(r, t.pid); const mx = mixOf(r, t.pid); const cmp = isActive ? '' : compareLine(r, t); return `<div class="li static"><span class="rank">${idx + 1}</span>${avatar(t.pid, r)}<span class="grow"><span class="t">${esc(pname(t.pid, r))}</span><span class="m">${mx.aces ? `${mx.aces} ace · ` : ''}${mx.under} under · ${mx.par} par · ${mx.over} over${!t.complete ? ` · thru ${t.thru}` : ''}</span>${cmp ? `<span class="m em">${esc(cmp)}</span>` : ''}</span><span class="ptot"><b>${t.thru ? t.tot : '–'}</b><em class="${t.rel > 0 ? 'over' : t.rel < 0 ? 'under' : ''}">${t.thru ? relTxt(t.rel) : ''}</em>${rt ? `<small>${rt.rating}${rt.prov ? '*' : ''}</small>` : ''}</span></div>`; }).join('') + '</div>';
  const wed = celebrate && !isActive && !editing ? wedMoment(r, tt) : null;
  if (wed) { ls.set('dg.wedSeen', true); h += `<div class="card pad wed-card">${polaroid('sm')}<div class="wed-txt"><b>${esc(wed)}</b><span>Some commitments last forever.</span></div></div>`; }
  h += `<h2 class="sh">Scorecard${!isActive && !editing ? '<button class="link" data-act="r-edit">Edit scores</button>' : ''}</h2>${editing ? '<p class="fine edit-tip">Tap any score to change it. Changes save straight away and everyone sees them.</p>' : ''}<div class="card scroll${editing ? ' editing' : ''}">${scorecardHTML(r, editing)}</div>`;
  if (editing) h += '<button class="cta" data-act="r-editdone" style="margin-top:12px">Done editing</button>';
  if (!isActive && !editing) h += `<button class="btn wide share-btn" data-act="share-img" data-id="${esc(r.id)}">${IC.share}Share the scorecard</button>`;
  if (!isActive) h += `<p class="fine">Ratings: 1000 is an average round on this layout. Each stroke better adds ${Math.round(180 / r.holes.length)}, each stroke worse takes ${Math.round(180 / r.holes.length)} away. * means early: fewer than three rounds on this layout, so it compares with par.</p>`;
  if (!isActive) { const cms = S.comments.filter(c => c.round === r.id).sort((a, b) => a.at - b.at); h += `<h2 class="sh">Comments${cms.length ? `<span class="cnt">${cms.length}</span>` : ''}</h2><div class="card pad cm-card">${cms.length ? cms.map(cmHTML).join('') : `<p class="muted small cm-empty">${celebrate ? 'How did it go? Leave a note for the group.' : 'No comments yet. Say something about the round.'}</p>`}${composer(r.id, cms.length ? 'Reply' : 'Add a comment')}</div>`; }
  h += `<div class="stack" style="margin-top:16px">${isActive ? '<button class="cta" data-act="backround">Back to scoring</button>' : '<button class="cta" data-act="sum-close">Done</button>'}${!isActive ? `<button class="btn ghost danger" data-act="delround" data-id="${esc(r.id)}">Delete this round</button>` : ''}</div></div></div>`;
  app().innerHTML = h;
  if (celebrate) confetti();
  if (S.focusComment) { S.focusComment = false; const ta = $('.cm-card textarea'); if (ta) { ta.scrollIntoView({ block: 'center' }); setTimeout(() => ta.focus(), 300); } }
}
function confetti() {
  const host = document.createElement('div'); host.className = 'confetti'; const cols = ['#3ddc84', '#ffc531', '#0a84ff', '#ff5a5f', '#9b8cff'];
  host.innerHTML = Array.from({ length: 36 }, (_, i) => `<i style="left:${Math.random() * 100}%;background:${cols[i % 5]};animation-delay:${Math.random() * 0.4}s;transform:rotate(${Math.random() * 360}deg)"></i>`).join('');
  document.body.appendChild(host); setTimeout(() => host.remove(), 2600);
}
/* ---------- share a round as a picture ---------- */
const CV_FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif';
const loadSrc = src => new Promise(res => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = src; });
async function roundImage(r) {
  const W = 1080, P = 64; const tt = totals(r).filter(t => t.thru).sort((a, b) => a.tot - b.tot); const rows = tt.slice(0, 6); const n = r.holes.length;
  const H = 790 + rows.length * 96 + (rows.length + 2) * 64;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d');
  const bg = g.createLinearGradient(0, 0, W * 0.4, H); bg.addColorStop(0, '#14532f'); bg.addColorStop(1, '#06180e'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
  g.globalAlpha = 0.07; g.strokeStyle = '#fff'; g.lineWidth = 2; for (let k = 0; k < 7; k++) { g.beginPath(); g.arc(W - 40, 120, 120 + k * 70, 0, Math.PI * 2); g.stroke(); } g.globalAlpha = 1;
  const rr = (x, y, w, h, rad) => { g.beginPath(); g.moveTo(x + rad, y); g.arcTo(x + w, y, x + w, y + h, rad); g.arcTo(x + w, y + h, x, y + h, rad); g.arcTo(x, y + h, x, y, rad); g.arcTo(x, y, x + w, y, rad); g.closePath(); };
  const txt = (t, x, y, size, color, weight = 700, align = 'left') => { g.font = `${weight} ${size}px ${CV_FONT}`; g.fillStyle = color; g.textAlign = align; g.textBaseline = 'alphabetic'; g.fillText(t, x, y); };
  const logo = await loadSrc('icons/logo-192.jpg');
  if (logo) { g.save(); rr(P, P, 150, 150, 36); g.clip(); g.drawImage(logo, P, P, 150, 150); g.restore(); }
  txt(r.course || (S.course && S.course.name) || 'The Bach9', P + 180, P + 74, 64, '#ffffff', 800);
  txt(`${new Date(r.startedAt).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}`, P + 182, P + 120, 30, 'rgba(255,255,255,.72)', 500);
  const par = r.holes.reduce((a, h) => a + h.par, 0);
  txt(`${plural(n, 'hole')} · Par ${par}${r.layoutName && multiLayout() ? ' · ' + r.layoutName : ''}`, P + 182, P + 160, 30, 'rgba(255,255,255,.72)', 500);
  let y = P + 230;
  const w = rows[0]; const tie = rows.length > 1 && rows[1].tot === w.tot;
  rr(P, y, W - 2 * P, 230, 40); const wg = g.createLinearGradient(P, y, W - P, y + 230); wg.addColorStop(0, 'rgba(255,214,90,.22)'); wg.addColorStop(1, 'rgba(255,255,255,.06)'); g.fillStyle = wg; g.fill();
  txt(tie ? 'TIED AT THE TOP' : rows.length > 1 ? 'WINNER' : 'ROUND', P + 44, y + 70, 26, '#ffd65a', 800);
  txt(tie ? rows.filter(t => t.tot === w.tot).map(t => pname(t.pid, r)).join(' & ') : pname(w.pid, r), P + 44, y + 150, 72, '#ffffff', 800);
  txt(String(w.tot), W - P - 44, y + 150, 110, '#ffffff', 800, 'right');
  txt(relTxt(w.rel), W - P - 44, y + 196, 34, w.rel > 0 ? '#ffb070' : w.rel < 0 ? '#6ee7a0' : 'rgba(255,255,255,.7)', 700, 'right');
  y += 290;
  rows.forEach((t, i) => {
    txt(String(i + 1), P + 20, y + 58, 34, 'rgba(255,255,255,.5)', 700);
    txt(pname(t.pid, r), P + 80, y + 58, 44, '#ffffff', 700);
    txt(String(t.tot), W - P - 150, y + 58, 44, '#ffffff', 800, 'right');
    txt(relTxt(t.rel), W - P - 20, y + 58, 38, t.rel > 0 ? '#ffb070' : t.rel < 0 ? '#6ee7a0' : 'rgba(255,255,255,.7)', 700, 'right');
    g.fillStyle = 'rgba(255,255,255,.1)'; g.fillRect(P, y + 88, W - 2 * P, 2); y += 96;
  });
  y += 40; const nameW = 210, totW = 100, hw = (W - 2 * P - nameW - totW) / n;
  rr(P - 16, y - 16, W - 2 * P + 32, (rows.length + 2) * 64 + 24, 30); g.fillStyle = 'rgba(0,0,0,.22)'; g.fill();
  const cellY = (k) => y + k * 64 + 44;
  txt('Hole', P + 10, cellY(0), 26, 'rgba(255,255,255,.55)', 700); txt('Par', P + 10, cellY(1), 26, 'rgba(255,255,255,.55)', 700);
  r.holes.forEach((h, j) => { const cx = P + nameW + hw * (j + 0.5); txt(String(j + 1), cx, cellY(0), 26, 'rgba(255,255,255,.55)', 700, 'center'); txt(String(h.par), cx, cellY(1), 26, 'rgba(255,255,255,.55)', 600, 'center'); });
  txt('Total', W - P - 10, cellY(0), 26, 'rgba(255,255,255,.55)', 700, 'right');
  const COL = { ace: '#f2b705', eagle: '#12a150', birdie: '#12a150', bogey: '#ee7d1a', double: '#e5484d' };
  rows.forEach((t, k) => {
    const yy = cellY(k + 2); let nm = pname(t.pid, r); g.font = `700 30px ${CV_FONT}`; while (g.measureText(nm).width > nameW - 20 && nm.length > 2) nm = nm.slice(0, -2) + '…';
    txt(nm, P + 10, yy, 30, '#ffffff', 700);
    r.holes.forEach((h, j) => { const v = (r.scores[t.pid] || [])[j]; if (v == null) return; const cx = P + nameW + hw * (j + 0.5); const c = scoreClass(v, h.par); const rad = Math.min(24, hw / 2 - 4);
      if (COL[c]) { g.fillStyle = COL[c]; if (c === 'bogey' || c === 'double') { rr(cx - rad, yy - rad - 10, rad * 2, rad * 2, 8); g.fill(); } else { g.beginPath(); g.arc(cx, yy - 10, rad, 0, Math.PI * 2); g.fill(); } }
      txt(String(v), cx, yy, 30, c === 'ace' ? '#2a1d00' : '#ffffff', 800, 'center'); });
    txt(String(t.tot), W - P - 10, yy, 32, '#ffffff', 800, 'right');
  });
  txt('Till death do us par.', W / 2, H - 56, 30, 'rgba(255,255,255,.55)', 600, 'center');
  return new Promise(res => cv.toBlob(b => res(b), 'image/png'));
}
async function shareRoundImage(id) {
  const r = S.rounds.find(x => x.id === id); if (!r) return;
  if (!totals(r).some(t => t.thru)) { toast('No scores to share yet.'); return; }
  const blob = await roundImage(r); if (!blob) { toast('Could not make the picture.'); return; }
  const name = `The Bach9 ${new Date(r.startedAt).toISOString().slice(0, 10)}.png`; const file = new File([blob], name, { type: 'image/png' });
  try { if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: 'The Bach9 scorecard' }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
  const url = URL.createObjectURL(blob); openLightbox(null, url, 'Scorecard picture. Press and hold to save it.');
  const a = document.createElement('a'); a.href = url; a.download = name; if (!/iPhone|iPad|Android/i.test(navigator.userAgent)) a.click();
}
function compareLine(r, t) {
  if (!t.complete) return '';
  const others = doneRounds().filter(x => x.id !== r.id && rkey(x) === rkey(r) && x.startedAt < r.startedAt).map(x => totals(x).find(y => y.pid === t.pid)).filter(y => y && y.complete).map(y => y.tot);
  if (!others.length) return 'First round on this layout';
  const best = Math.min(...others), avg = sum(others) / others.length;
  if (t.tot < best) return `New personal best, ${best - t.tot} better`;
  if (t.tot === best) return 'Tied personal best';
  const dv = avg - t.tot; return Math.abs(dv) < 0.05 ? 'Right on average' : `${Math.abs(dv).toFixed(1)} ${dv > 0 ? 'better' : 'worse'} than average`;
}
function scorecardHTML(r, edit) {
  const tt = totals(r);
  const head = `<tr><th class="nm">Hole</th>${r.holes.map((h, i) => `<th>${i + 1}</th>`).join('')}<th>Tot</th></tr><tr class="parrow"><th class="nm">Par</th>${r.holes.map(h => `<th>${h.par}</th>`).join('')}<th>${sum(r.holes.map(h => h.par))}</th></tr>`;
  const rows = r.players.map(pid => { const t = tt.find(x => x.pid === pid); return `<tr><td class="nm">${esc(pname(pid, r))}</td>${r.holes.map((h, i) => { const s = (r.scores[pid] || [])[i]; const inner = s == null ? '<span class="muted">·</span>' : `<span class="cell ${scoreClass(s, h.par)}">${s}</span>`; return `<td>${edit ? `<button class="cell-b" data-act="r-pick" data-p="${esc(pid)}" data-i="${i}" aria-label="${esc(pname(pid, r))}, hole ${i + 1}: ${s ?? 'no score'}. Change">${inner}</button>` : inner}</td>`; }).join('')}<td class="tot">${t.thru ? `${t.tot}<small>${relTxt(t.rel)}</small>` : '–'}</td></tr>`; }).join('');
  return `<table class="scard"><thead>${head}</thead><tbody>${rows}</tbody></table>`;
}

/* ---------- you, comments and the clubhouse ---------- */
const meId = () => (S.me && S.players.some(p => p.id === S.me)) ? S.me : null;
function ago(t) {
  const s = (Date.now() - t) / 1000; if (s < 60) return 'just now'; if (s < 3600) return `${Math.floor(s / 60)}m ago`; if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  if (s < 6 * 86400) return new Date(t).toLocaleDateString(undefined, { weekday: 'long' }); return fmtDateY(t);
}
const cmWho = c => ({ names: { [c.pid]: c.name } });
function cmHTML(c, noPh) {
  const mine = c.pid === meId();
  return `<div class="msg${mine ? ' me' : ''}">${mine ? '' : avatar(c.pid, cmWho(c), 'sm')}<div class="msg-col"><div class="msg-h">${mine ? '' : `<b>${esc(pname(c.pid, cmWho(c)))}</b>`}<span>${esc(ago(c.at))}</span>${mine ? `<button class="cm-del" data-act="cm-del" data-id="${esc(c.id)}" aria-label="Delete">${IC.x}</button>` : ''}</div>${c.text ? `<div class="bub">${esc(c.text)}</div>` : ''}${noPh ? '' : photoGrid(c.photos, 'in-msg')}</div></div>`;
}
function composer(roundId, ph) {
  const me = meId();
  if (!me) return `<button class="btn wide" data-act="whoami">Add your name to post</button>`;
  const pend = S.pend[roundId || 'board'] || []; const draft = S.drafts[roundId || 'board'] || '';
  return `<form class="composer${draft || pend.length ? ' has' : ''}" data-round="${esc(roundId || '')}">${pend.length ? `<div class="pend">${pend.map(p => `<span class="pend-i"><img src="${p.url}" alt="Photo to post"><button type="button" data-act="pend-del" data-k="${esc(roundId || 'board')}" data-id="${p.id}" aria-label="Remove photo">${IC.x}</button></span>`).join('')}</div>` : ''}<div class="cmp-row">${avatar(me, null, 'sm')}<label class="attach" aria-label="Add photos">${IC.camera}<input type="file" accept="image/*" multiple hidden></label><textarea rows="1" maxlength="500" enterkeyhint="send" placeholder="${esc(pend.length ? 'Add a caption (optional)' : ph)}" aria-label="${esc(ph)}">${esc(draft)}</textarea><button class="send" type="submit" aria-label="Post">${IC.send}</button></div></form>`;
}
function askName(force) {
  if (S.askedName && !force) return; S.askedName = true;
  const chips = () => S.players.length ? `<p class="muted small">Already played here? Tap your name.</p><div class="pchips">${S.players.map(p => `<button class="pchip" data-me="${esc(p.id)}" aria-pressed="${p.id === meId()}">${avatar(p.id, null, 'sm')}<span>${esc(p.name)}</span></button>`).join('')}</div><label class="f" for="meName">Or add yourself</label>` : '<label class="f" for="meName">Your name</label>';
  openSheet(`${force ? '' : '<button class="sheet-logo" data-act="logo" aria-label="Show the course logo"><img src="icons/logo-192.jpg" alt=""></button>'}<h2>${force ? 'Who\'s using this phone?' : 'Welcome to The Bach9'}</h2><p class="muted">Your rounds, best scores and comments are saved under your name. Everyone who opens the app sees the same board.</p><div id="meChips">${chips()}</div>
<form class="row gap addrow" id="meForm"><input type="text" id="meName" placeholder="First name" maxlength="24" autocomplete="given-name"><button class="btn pri" type="submit">Save</button></form>
<button class="btn ghost" data-skip style="width:100%;margin-top:8px">Not now</button>`, el => {
    const setMe = (id, name) => { S.me = id; ls.set('dg.me', id); sheetClose = null; closeSheet(); toast(`Hi ${name}. You're all set.`); render(); };
    sheetRefresh = () => { el.querySelector('#meChips').innerHTML = chips(); };
    el.addEventListener('click', e => { const b = e.target.closest('[data-me]'); if (b) { const p = S.players.find(x => x.id === b.dataset.me); if (p) setMe(p.id, p.name); return; } if (e.target.closest('[data-skip]')) { ls.set('dg.meSkip', true); closeSheet(); } });
    el.querySelector('#meForm').addEventListener('submit', e => {
      e.preventDefault(); const name = el.querySelector('#meName').value.trim().slice(0, 24); if (!name) return;
      const ex = S.players.find(p => p.name.toLowerCase() === name.toLowerCase()); if (ex) return setMe(ex.id, ex.name);
      const id = uid(); const p = { name, createdAt: Date.now() }; S.players.push(Object.assign({ id }, p)); Store.write('players', id, p); setMe(id, name);
    });
  });
}
function maybeAskName() { if (!S.course || !S.loaded.players || meId() || S.askedName || ls.get('dg.meSkip', false)) return; if (!['home', 'club', 'players'].includes(S.view)) return; setTimeout(() => { if (!meId() && !$('#sheetHost').firstElementChild) askName(); }, 700); }
// Best complete round for each player in one layout version.
function bestRounds(key, limit = 5) {
  const best = {};
  doneRounds().forEach(r => { if (rkey(r) !== key) return; totals(r).forEach(t => { if (!t.complete) return; const v = t.tot; if (!best[t.pid] || v < best[t.pid].v || (v === best[t.pid].v && r.startedAt < best[t.pid].r.startedAt)) best[t.pid] = { v, t, r }; }); });
  return Object.values(best).sort((a, b) => a.v - b.v || a.r.startedAt - b.r.startedAt).slice(0, limit);
}
// Layout switcher, shown only when the course has more than one layout. Switching changes what this phone looks at.
const layoutChips = (cls = '') => multiLayout() ? `<div class="lay-switch ${cls}" role="tablist">${S.course.layouts.map(L => `<button role="tab" data-act="layview" data-id="${esc(L.id)}" aria-selected="${L.id === S.course._lay}">${esc(L.name)}${L.id === S.course.currentLayout ? '<i class="cur-dot" title="Current layout"></i>' : ''}</button>`).join('')}</div>` : '';
const relCls = v => v > 0 ? 'over' : v < 0 ? 'under' : 'even';
function leaderboardHTML() {
  const L = curLayout(); const key = curKey(); const lb = bestRounds(key, 6);
  const head = `<div class="lb-head"><span class="lb-title">${IC.trophy}Leaderboard</span><span class="lb-sub">${esc(multiLayout() ? L.name : 'Best round each')}${(L.rev || 1) > 1 ? ` · since ${fmtDateS(L.revAt || Date.now())}` : ''}</span></div>`;
  if (!lb.length) return `<div class="lb">${head}<div class="lb-empty"><b>No course record yet</b><span>Finish all ${plural(S.course.holes.length, 'hole')} to set it.</span></div></div>`;
  const [w, ...rest] = lb;
  return `<div class="lb">${head}<button class="lb-top" data-act="openround" data-id="${esc(w.r.id)}"><span class="lb-crown">${IC.crown}</span>${avatar(w.t.pid, w.r, 'lg ring')}<span class="lb-who"><small>Course record</small><b>${esc(pname(w.t.pid, w.r))}</b><span>${fmtDateS(w.r.startedAt)}</span></span><span class="lb-score"><b>${w.t.tot}</b><em class="${relCls(w.t.rel)}">${relTxt(w.t.rel)}</em></span></button>
${rest.map((x, i) => `<button class="lb-row" data-act="openround" data-id="${esc(x.r.id)}"><span class="lb-rank r${i + 2}">${i + 2}</span>${avatar(x.t.pid, x.r, 'sm')}<span class="lb-name">${esc(pname(x.t.pid, x.r))}</span><span class="lb-date">${fmtDateS(x.r.startedAt)}</span><b>${x.t.tot}</b><em class="${relCls(x.t.rel)}">${relTxt(x.t.rel)}</em></button>`).join('')}</div>`;
}
function viewClub() {
  if (!S.course) { app().innerHTML = `<div class="page"><header class="ph"><h1>Clubhouse</h1>${syncHTML()}</header><div class="skel"></div></div>`; return; }
  let h = `<div class="page"><header class="ph"><h1>Clubhouse</h1>${S.cloud && Store.mode === 'cloud' ? `<button class="invite-pill" data-act="invite">${IC.users}Invite</button>` : syncHTML()}</header>`;
  h += layoutChips('top') + leaderboardHTML();
  h += `<div class="post-box">${composer(null, 'Post to the group')}</div>`;
  const posts = S.comments.filter(c => !c.round).map(c => ({ t: c.at, c }));
  const rounds = doneRounds().map(r => ({ t: r.finishedAt || r.startedAt, r }));
  const feed = posts.concat(rounds).sort((a, b) => b.t - a.t); const N = S.feedN || 20;
  let lastDay = '';
  const dayHead = t => { const d = new Date(t); const k = d.toDateString(); if (k === lastDay) return ''; lastDay = k; const today = new Date().toDateString(), yest = new Date(Date.now() - 864e5).toDateString(); return `<div class="day">${k === today ? 'Today' : k === yest ? 'Yesterday' : d.toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' })}</div>`; };
  h += feed.length ? `<div class="feed">${feed.slice(0, N).map(x => dayHead(x.t) + (x.r ? feedRound(x.r) : cmHTML(x.c))).join('')}</div>${feed.length > N ? '<button class="btn wide" data-act="feedmore" style="margin-top:12px">Show older</button>' : ''}`
    : `<div class="card pad center" style="margin-top:16px"><h3>Nothing here yet</h3><p class="muted">Finished rounds, photos and posts show up here for everyone.</p><button class="cta" data-act="start">${IC.play}Start a round</button></div>`;
  app().innerHTML = h + '</div>';
}
function feedRound(r) {
  const tt = totals(r).filter(t => t.thru).sort((a, b) => a.tot - b.tot); const cms = S.comments.filter(c => c.round === r.id).sort((a, b) => a.at - b.at);
  const names = r.players.map(p => pname(p, r).split(' ')[0]); const who = names.length > 2 ? `${names.slice(0, 2).join(', ')} +${names.length - 2}` : names.join(' & ');
  const win = tt.length > 1 && tt[0].tot < tt[1].tot ? tt[0].pid : null;
  const pbs = tt.filter(t => compareLine(r, t).startsWith('New personal best')).map(t => pname(t.pid, r).split(' ')[0]);
  const lay = multiLayout() && r.layoutName ? `${esc(r.layoutName)} · ` : '';
  return `<article class="rcard"><button class="rc-hd" data-act="openround" data-id="${esc(r.id)}"><span class="rc-ic">${IC.flag}</span><span class="grow"><b>${esc(who)} played</b><span>${lay}${plural(r.holes.length, 'hole')} · ${fmtTime(r.finishedAt || r.startedAt)}</span></span>${IC.right}</button>
<div class="rc-scores">${tt.map((t, i) => `<div class="rc-p${t.pid === win ? ' win' : ''}">${t.pid === win ? `<span class="rc-crown">${IC.crown}</span>` : ''}${avatar(t.pid, r, '')}<span class="rc-n">${esc(pname(t.pid, r).split(' ')[0])}</span><span class="rc-s"><b>${t.tot}</b><em class="${relCls(t.rel)}">${relTxt(t.rel)}</em></span></div>`).join('')}</div>
${pbs.length ? `<div class="rc-pb">${IC.trophy}Personal best for ${esc(pbs.join(' and '))}</div>` : ''}${rphotos(r.id)}
<button class="rc-foot" data-act="openround" data-id="${esc(r.id)}" data-focus="1">${IC.chat}${cms.length ? `<span class="rc-cnt">${plural(cms.length, 'comment')}</span>${cms[cms.length - 1].text ? `<span class="rc-last"><b>${esc(pname(cms[cms.length - 1].pid, cmWho(cms[cms.length - 1])).split(' ')[0])}:</b> ${esc(cms[cms.length - 1].text)}</span>` : ''}` : 'Say something'}</button></article>`;
}
const rphotos = rid => { const ids = S.comments.filter(c => c.round === rid && c.photos).sort((a, b) => a.at - b.at).flatMap(c => c.photos); return ids.length ? `<div class="rc-photos">${photoGrid(ids)}</div>` : ''; };
/* ---------- players ---------- */
let statRO = null;
function viewPlayers() {
  if (!S.course) { app().innerHTML = `<div class="page"><header class="ph"><h1>Players</h1>${syncHTML()}</header><div class="skel"></div></div>`; return; }
  const me = meId(); let h = `<div class="page"><header class="ph"><h1>Players</h1>${syncHTML()}</header>`;
  if (!S.players.length) { app().innerHTML = h + `<div class="card pad center"><h3>No players yet</h3><p class="muted">Add your name and your rounds, best scores and ratings get saved here.</p><button class="cta" data-act="whoami">Add your name</button></div></div>`; return; }
  const order = S.players.slice().sort((a, b) => (b.id === me) - (a.id === me));
  if (!S.players.some(p => p.id === S.statsPid)) S.statsPid = me || order[0].id; const pid = S.statsPid; const P = S.players.find(p => p.id === pid);
  h += `<div class="seg-scroll">${order.map(p => `<button class="pchip${p.id === pid ? '' : ' off'}" data-act="statp" data-id="${esc(p.id)}" aria-pressed="${p.id === pid}">${avatar(p.id, null, 'sm')}<span>${esc(p.name)}${p.id === me ? ' (you)' : ''}</span></button>`).join('')}</div>`;
  const mine = doneRounds().filter(r => r.players.includes(pid)).map(r => ({ r, t: totals(r).find(x => x.pid === pid) })).filter(x => x.t && x.t.complete).sort((a, b) => a.r.startedAt - b.r.startedAt);
  const key = curKey(); const cur = mine.filter(x => rkey(x.r) === key); const rel = mine.map(x => x.t.rel);
  const tagOf = r => rkey(r) === key ? '' : ` · ${esc(r.layoutName || 'Main')}${S.course.layouts.some(l => l.id === (r.layout || 'main') && (l.rev || 1) > (r.rev || 1)) ? ' (earlier)' : ''}`;
  const best = mine.length ? mine.reduce((a, b) => (b.t.rel < a.t.rel ? b : a)) : null;
  const ratings = mine.map(x => ({ x, rt: ratingOf(x.r, pid) })).filter(y => y.rt); const last5 = ratings.slice(-5);
  const aces = sum(mine.map(x => mixOf(x.r, pid).aces));
  h += `<div class="card pad prof-card"><div class="row gap">${avatar(pid, null, 'lg')}<div class="grow"><div class="prof-name">${esc(P.name)}${pid === me ? '<span class="tag">You</span>' : ''}</div><div class="muted small">${mine.length ? `${plural(mine.length, 'round')} since ${fmtDateY(mine[0].r.startedAt)}` : 'No finished rounds yet'}</div></div><button class="icon-btn" data-act="p-rename" data-id="${esc(pid)}" aria-label="Rename ${esc(P.name)}">${IC.edit}</button></div>${pid !== me ? `<button class="link" data-act="setme" data-id="${esc(pid)}">This is me</button>` : ''}</div>`;
  if (!mine.length) { h += `<div class="card pad center" style="margin-top:14px"><p class="muted" style="margin:0 0 14px">Finish a round and ${pid === me ? 'your' : esc(P.name) + '\'s'} averages, best rounds and rating trend show up here.</p><button class="cta" data-act="start">${IC.play}Start a round</button></div>`; app().innerHTML = h + playersFoot() + '</div>'; return; }
  h += `<div class="tiles"><div class="tile hi"><span>Latest rating</span><b>${ratings.length ? ratings[ratings.length - 1].rt.rating : '–'}</b><small>${last5.length ? `Avg ${Math.round(sum(last5.map(y => y.rt.rating)) / last5.length)} last ${last5.length}` : ''}</small></div><div class="tile"><span>Average</span><b>${relDec(sum(rel) / rel.length)}</b><small>${plural(mine.length, 'round')}</small></div><div class="tile"><span>Best</span><b>${best ? relTxt(best.t.rel) : '–'}</b><small>${best ? fmtDateY(best.r.startedAt) : ''}</small></div><div class="tile"><span>Aces</span><b>${aces}</b><small>hole-in-ones</small></div></div>`;
  const top = mine.slice().sort((a, b) => ((rkey(a.r) === key ? 0 : 1) - (rkey(b.r) === key ? 0 : 1)) || (a.t.tot - b.t.tot) || (a.r.startedAt - b.r.startedAt)).slice(0, 5);
  h += `<h2 class="sh">Best rounds</h2><div class="card list">${top.map((x, i) => { const rt = ratingOf(x.r, pid); return `<button class="li" data-act="openround" data-id="${esc(x.r.id)}"><span class="medal m${i + 1}">${i + 1}</span><span class="grow"><span class="t">${x.t.tot} strokes</span><span class="m">${fmtDateS(x.r.startedAt)}${rt ? ` · rating ${rt.rating}${rt.prov ? '*' : ''}` : ''}${tagOf(x.r)}</span></span><span class="r ${x.t.rel > 0 ? 'over' : x.t.rel < 0 ? 'under' : ''}">${relTxt(x.t.rel)}</span>${IC.right}</button>`; }).join('')}</div>`;
  h += `<h2 class="sh">Rating over time</h2><div class="card chart">${ratings.length > 1 ? '<div class="fig" id="rfig"></div>' : '<p class="empty">Play two or more rounds to see a trend.</p>'}</div>`;
  const mx = { b: 0, p: 0, bo: 0, db: 0 }; let holes = 0;
  mine.forEach(({ r }) => r.holes.forEach((hh, i) => { const s = (r.scores[pid] || [])[i]; if (s == null) return; holes++; const d = s - hh.par; if (d < 0) mx.b++; else if (d === 0) mx.p++; else if (d === 1) mx.bo++; else mx.db++; }));
  const pc = v => holes ? Math.round(v / holes * 100) : 0;
  h += `<h2 class="sh">Score mix</h2><div class="card pad"><div class="mixbar" role="img" aria-label="Birdie or better ${pc(mx.b)}%, par ${pc(mx.p)}%, bogey ${pc(mx.bo)}%, double or worse ${pc(mx.db)}%"><i class="birdie" style="flex:${mx.b || 0.0001}"></i><i class="par" style="flex:${mx.p || 0.0001}"></i><i class="bogey" style="flex:${mx.bo || 0.0001}"></i><i class="double" style="flex:${mx.db || 0.0001}"></i></div><div class="legend"><span><i class="birdie"></i>Birdie+ ${pc(mx.b)}%</span><span><i class="par"></i>Par ${pc(mx.p)}%</span><span><i class="bogey"></i>Bogey ${pc(mx.bo)}%</span><span><i class="double"></i>Double+ ${pc(mx.db)}%</span></div></div>`;
  h += `<h2 class="sh">Hole by hole</h2>${layoutChips()}`;
  if (cur.length && S.course) {
    const rows = []; for (let i = 0; i < S.course.holes.length; i++) { const vals = cur.map(x => (x.r.scores[pid] || [])[i]).filter(v => v != null); if (!vals.length) continue; const parI = cur[0].r.holes[i] ? cur[0].r.holes[i].par : 2; const avg = sum(vals) / vals.length; rows.push({ i, avg, rel: avg - parI }); }
    const maxAbs = Math.max(1, ...rows.map(x => Math.abs(x.rel))); const hard = rows.slice().sort((a, b) => b.rel - a.rel)[0];
    h += `<div class="card list">${rows.map(x => { const w = Math.abs(x.rel) / maxAbs * 50; return `<div class="hbar"><span class="num sm">${x.i + 1}</span><div class="trk"><i class="${x.rel >= 0 ? 'bogey' : 'birdie'}" style="${x.rel >= 0 ? `left:50%;width:${w}%` : `right:50%;width:${w}%`}"></i></div><span class="v">${x.avg.toFixed(1)}</span></div>`; }).join('')}</div><p class="fine">Average strokes per hole${multiLayout() ? ` on ${esc(curLayout().name)}` : ''}, ${plural(cur.length, 'round')}. Bars show over or under par.${hard && hard.rel > 0.05 ? ` Toughest: hole ${hard.i + 1}.` : ''}</p>`;
  } else h += `<div class="card"><p class="empty">No rounds on ${multiLayout() ? esc(curLayout().name) : 'this layout'} yet.</p></div>`;
  h += `<h2 class="sh">All rounds</h2><div class="card list">${mine.slice().reverse().map(({ r, t }) => { const rt = ratingOf(r, pid); return `<button class="li" data-act="openround" data-id="${esc(r.id)}"><span class="grow"><span class="t">${fmtDate(r.startedAt)}</span><span class="m">${t.tot} strokes${rt ? ` · rating ${rt.rating}${rt.prov ? '*' : ''}` : ''}${tagOf(r)}</span></span><span class="r ${t.rel > 0 ? 'over' : t.rel < 0 ? 'under' : ''}">${relTxt(t.rel)}</span>${IC.right}</button>`; }).join('')}</div>`;
  app().innerHTML = h + playersFoot() + '</div>';
  const fig = $('#rfig'); if (fig) { const paint = () => ratingChart(fig, ratings.map(y => ({ t: y.x.r.startedAt, v: y.rt.rating, prov: y.rt.prov }))); paint(); statRO = new ResizeObserver(paint); statRO.observe(fig); }
}
const playersFoot = () => `<div class="row gap wrap" style="margin-top:22px"><button class="btn sm" data-act="players">${IC.users}Manage players</button>${S.cloud && Store.mode === 'cloud' ? '<button class="btn sm" data-act="invite">Invite someone</button>' : ''}<button class="btn sm" data-act="whoami">${meId() ? 'Not you? Switch' : 'Add your name'}</button>${isStandalone() ? '' : `<button class="btn sm" data-act="install">${IC.plus}Add to home screen</button>`}</div>`;
function renamePlayer(pid) {
  const p = S.players.find(x => x.id === pid); if (!p) return;
  openSheet(`<h2>Change name</h2><form class="row gap addrow" id="rnF"><input type="text" id="rnI" value="${esc(p.name)}" maxlength="24"><button class="btn pri" type="submit">Save</button></form>`, el => {
    const i = el.querySelector('#rnI'); setTimeout(() => i.focus(), 250);
    el.querySelector('#rnF').addEventListener('submit', e => { e.preventDefault(); const v = i.value.trim().slice(0, 24); if (v && v !== p.name) { p.name = v; Store.write('players', p.id, { name: v, createdAt: p.createdAt || Date.now() }); } closeSheet(); render(); });
  });
}
/* ---------- photos ---------- */
// Shrinks a phone photo to a JPEG small enough to store as one Firestore document (under about 650 KB).
function loadImg(file) { return new Promise((res, rej) => { const u = URL.createObjectURL(file); const im = new Image(); im.onload = () => { res(im); setTimeout(() => URL.revokeObjectURL(u), 1000); }; im.onerror = () => { URL.revokeObjectURL(u); rej(new Error('img')); }; im.src = u; }); }
async function compressImage(file, maxSide = 1600, maxChars = 880000) {
  const im = await loadImg(file); let scale = Math.min(1, maxSide / Math.max(im.naturalWidth, im.naturalHeight)); let q = 0.82; let url = '';
  const cv = document.createElement('canvas'); const cx = cv.getContext('2d');
  for (let i = 0; i < 8; i++) {
    cv.width = Math.max(1, Math.round(im.naturalWidth * scale)); cv.height = Math.max(1, Math.round(im.naturalHeight * scale));
    cx.fillStyle = '#fff'; cx.fillRect(0, 0, cv.width, cv.height); cx.drawImage(im, 0, 0, cv.width, cv.height);
    url = cv.toDataURL('image/jpeg', q); if (url.length <= maxChars) return url;
    if (q > 0.6) q -= 0.1; else scale *= 0.8;
  }
  return url;
}
const photoImg = (id, alt, cls = '') => `<img class="ph ${cls}" data-photo="${esc(id)}" alt="${esc(alt)}" decoding="async">`;
// Fill in any photo on the page that hasn't loaded yet.
let hydrating = false;
function hydratePhotos() {
  if (hydrating) return; hydrating = true;
  requestAnimationFrame(() => {
    hydrating = false;
    $$('img[data-photo]:not([data-state])').forEach(im => {
      im.dataset.state = 'loading';
      Store.getPhoto(im.dataset.photo).then(v => { if (v) { im.src = v; im.dataset.state = 'ok'; } else im.dataset.state = 'missing'; }).catch(() => { im.dataset.state = 'missing'; });
    });
  });
}
new MutationObserver(() => hydratePhotos()).observe(document.body, { childList: true, subtree: true });
function openLightbox(id, src, alt = 'The course logo') {
  const el = document.createElement('div'); el.className = 'lightbox'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Photo');
  el.innerHTML = `${src ? `<img class="ph big" src="${esc(src)}" alt="${esc(alt)}" data-state="ok">` : photoImg(id, 'Photo', 'big')}<button class="lb-x" aria-label="Close">${IC.x}</button>`;
  const close = () => { el.classList.remove('in'); setTimeout(() => el.remove(), 200); removeEventListener('keydown', key); };
  const key = e => { if (e.key === 'Escape') close(); };
  el.addEventListener('click', close); addEventListener('keydown', key);
  document.body.appendChild(el); requestAnimationFrame(() => el.classList.add('in'));
}
function teePhotoHTML(h, big) {
  if (!h || !h.teePhoto) return '';
  return big ? `<button class="tee-view" data-act="lightbox" data-id="${esc(h.teePhoto)}">${photoImg(h.teePhoto, 'View from the tee')}<span class="tv-cap">${IC.camera}View from the tee</span></button>`
    : `<button class="tee-view sm" data-act="lightbox" data-id="${esc(h.teePhoto)}">${photoImg(h.teePhoto, 'View from the tee')}<span>View from the tee</span>${IC.right}</button>`;
}
// Photos picked in a comment box wait here until Post, keyed by the round (or 'board').
const pendKey = f => f.dataset.round || 'board';
async function addPending(form, files) {
  const key = pendKey(form); const list = S.pend[key] = S.pend[key] || []; const room = 4 - list.length;
  if (room <= 0) { toast('Up to 4 photos per post.'); return; }
  const pick = [...files].filter(f => /^image\//.test(f.type) || /\.(jpe?g|png|heic|heif|webp)$/i.test(f.name)).slice(0, room);
  if (files.length > room) toast('Up to 4 photos per post.');
  for (const f of pick) { try { const url = await compressImage(f); list.push({ id: 'p' + uid(), url }); } catch (e) { toast('That photo couldn\'t be read. Try a JPEG or PNG.'); } }
  render();
}
function photoGrid(ids, cls = '') { if (!ids || !ids.length) return ''; return `<div class="pgrid n${Math.min(ids.length, 4)} ${cls}">${ids.slice(0, 4).map(id => `<button data-act="lightbox" data-id="${esc(id)}" aria-label="Open photo">${photoImg(id, 'Photo')}</button>`).join('')}</div>`; }
function ratingChart(el, pts) {
  const W = el.clientWidth, H = el.clientHeight; if (!W || !H) return;
  const vs = pts.map(p => p.v); let lo = Math.min(...vs), hi = Math.max(...vs); if (hi - lo < 40) { const m = (hi + lo) / 2; lo = m - 20; hi = m + 20; }
  const L = 40, R = 14, top = 14, bot = 24; const x = i => L + (W - L - R) * (pts.length === 1 ? 0.5 : i / (pts.length - 1)), y = v => top + (H - top - bot) * (1 - (v - lo) / (hi - lo));
  const step = (hi - lo) > 120 ? 50 : (hi - lo) > 60 ? 20 : 10; const ticks = []; for (let t = Math.ceil(lo / step) * step; t <= hi; t += step) ticks.push(t);
  const line = pts.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(p.v).toFixed(1)}`).join('');
  const area = `${line}L${x(pts.length - 1)} ${H - bot}L${x(0)} ${H - bot}Z`;
  el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Rating trend from ${pts[0].v} to ${pts[pts.length - 1].v}"><defs><linearGradient id="rg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="rg0"/><stop offset="1" class="rg1"/></linearGradient></defs>${ticks.map(t => `<line class="gl" x1="${L}" x2="${W - R}" y1="${y(t)}" y2="${y(t)}"/><text class="ax" x="${L - 6}" y="${y(t)}" text-anchor="end" dominant-baseline="central">${t}</text>`).join('')}
${lo <= 1000 && hi >= 1000 ? `<line class="gl ref" x1="${L}" x2="${W - R}" y1="${y(1000)}" y2="${y(1000)}"/>` : ''}<path d="${area}" fill="url(#rg)"/><path class="rl" d="${line}"/>${pts.map((p, i) => `<circle class="rp${p.prov ? ' prov' : ''}" cx="${x(i)}" cy="${y(p.v)}" r="4.5"><title>${fmtDateY(p.t)}: ${p.v}</title></circle>`).join('')}
<text class="ax" x="${L}" y="${H - 6}">${fmtDateY(pts[0].t)}</text>${W > 360 ? `<text class="ax" x="${W - R}" y="${H - 6}" text-anchor="end">${fmtDateY(pts[pts.length - 1].t)}</text>` : ''}</svg>`;
}
function managePlayers() {
  const paint = el => { el.querySelector('#plist').innerHTML = S.players.length ? S.players.map(p => `<div class="row gap" style="margin-top:8px">${avatar(p.id, null, 'sm')}<input type="text" value="${esc(p.name)}" data-pn="${esc(p.id)}" maxlength="24" aria-label="Name"><button class="btn sm danger" data-pd="${esc(p.id)}">Remove</button></div>`).join('') : '<p class="muted">No players saved.</p>'; };
  openSheet(`<h2>Players</h2><p class="muted small">Edit a name to rename. Removing a player keeps their old rounds.</p><div id="plist"></div><button class="cta" data-done style="margin-top:16px">Done</button>`, el => {
    paint(el);
    el.addEventListener('change', e => { const i = e.target.closest('[data-pn]'); if (!i) return; const p = S.players.find(x => x.id === i.dataset.pn); const v = i.value.trim().slice(0, 24); if (p && v && v !== p.name) { p.name = v; Store.write('players', p.id, { name: v, createdAt: p.createdAt || Date.now() }); } });
    el.addEventListener('click', e => { if (e.target.closest('[data-done]')) { closeSheet(); return; } const d = e.target.closest('[data-pd]'); if (!d) return; const p = S.players.find(x => x.id === d.dataset.pd); if (!p) return; Store.remove('players', p.id); S.players = S.players.filter(x => x.id !== p.id); paint(el); toast(`${p.name} removed.`); });
  }, () => render());
}

/* ---------- map style sheet ---------- */
function openLayers() {
  const paint = el => {
    el.querySelector('#lyr').innerHTML = Object.entries(IMAGERY).map(([k, v]) => `<button class="opt${S.mapCfg.source === k ? ' on' : ''}" data-src="${k}"><span class="sw sw-${k}"></span><span class="grow"><b>${esc(v.label)}</b><span>${esc(v.sub)}</span></span>${S.mapCfg.source === k ? '<i class="check"></i>' : ''}</button>`).join('');
    el.querySelector('#ctTog').setAttribute('aria-checked', S.mapCfg.contours);
    const wt = el.querySelector('#wtTog'); wt.setAttribute('aria-checked', !!S.mapCfg.winter); wt.hidden = S.mapCfg.source !== 'illus';
    el.querySelector('#locTog').setAttribute('aria-checked', Loc.on);
  };
  openSheet(`<h2>Map style</h2><div class="opts" id="lyr"></div><button class="toggle" id="wtTog" role="switch" aria-checked="false" style="margin-top:12px"><span class="grow"><b>Winter trees</b><span>Bare trunks and branches, so you can see the ground under them</span></span><i></i></button><h3 class="sheet-sub">Show the slope</h3><button class="toggle" id="ctTog" role="switch" aria-checked="true"><span class="grow"><b>Contour lines</b><span>A fine line for every foot of height, a stronger one every 5 ft. Lines bunched close together mean steep ground.</span></span><i></i></button><h3 class="sheet-sub">You</h3><button class="toggle" id="locTog" role="switch" aria-checked="false"><span class="grow"><b>Show my location</b><span>Blue dot, the way you're facing, and distance to the basket</span></span><i></i></button>`, el => {
    paint(el);
    el.addEventListener('click', e => {
      if (e.target.closest('#locTog')) { Loc.toggle(); setTimeout(() => paint(el), 50); return; }
      const o = e.target.closest('[data-src]'), t = e.target.closest('#ctTog'), wt = e.target.closest('#wtTog'); if (!o && !t && !wt) return;
      if (o) { S.mapCfg.source = o.dataset.src; failedSrc.delete(o.dataset.src); } else if (t) S.mapCfg.contours = !S.mapCfg.contours; else if (wt) S.mapCfg.winter = !S.mapCfg.winter;
      ls.set('dg.map3', S.mapCfg); maps.forEach(m => { m.renderBase(); m.draw(); }); paint(el); const cr = $('.credit'); if (cr) cr.textContent = IMAGERY[S.mapCfg.source].credit;
    });
  }, null, 'compact');
}

/* ================= editor ================= */
const ED = () => S.edit;
function startEdit() { if (!S.edit) S.edit = { work: relink(clone(S.course), S.course._lay), sel: null, vtx: null, undo: [], dirty: false, tab: 'holes', remote: false, align: false, trace: null, selBend: null }; }
function snapshot() { const e = ED(); e.undo.push(JSON.stringify(e.work)); if (e.undo.length > 80) e.undo.shift(); }
function changed() { ED().dirty = true; paintSavebar(); }
function paintSavebar() { const e = ED(); if (!e) return; const u = $('#eUndo'), s = $('#eSave'); if (u) u.disabled = !e.undo.length; if (s) { s.disabled = !e.dirty; s.textContent = e.dirty ? 'Save' : 'Saved'; } }
let editMap = null;
const tapOnly = key => /^(mid|bmid):/.test(key);
const EDIT_TABS = [['holes', 'Holes'], ['map', 'Map'], ['settings', 'Settings']];
function viewEdit() {
  if (!S.course) { app().innerHTML = `<div class="page"><header class="ph"><h1>Edit course</h1></header><p class="muted">${S.courseMissing ? 'Set up the course on the Course tab first.' : 'Loading…'}</p></div>`; return; }
  startEdit(); const e = ED(); if (!EDIT_TABS.some(t => t[0] === e.tab)) e.tab = 'holes';
  app().innerHTML = `<div class="edit"><div class="mapbox edit-map" id="editMap"><div class="map-top"><div class="glass title-pill"><b>Edit course</b></div><span class="grow"></span><button class="fab" id="eUndo" data-act="e-undo" aria-label="Undo">${IC.undo}</button><button class="save-btn" id="eSave" data-act="e-save">Save</button></div>
<div class="fabs">${locFab()}${fab('layers', IC.layers, 'Map style')}${fab('map-reset', IC.fit, 'Fit map')}</div><div class="hint-chip glass" id="eHint"></div><button class="add-fab" id="eAdd" data-act="e-add">${IC.plus}<span>Add</span></button><div class="sel-bar glass" id="eSel" hidden></div></div>
<div class="page below"><div class="note-card" id="remoteNote" ${e.remote ? '' : 'hidden'}>Someone saved the course on another phone while you were editing. Saving now replaces their changes with yours.</div>
<div class="segbar three" role="tablist">${EDIT_TABS.map(([k, l]) => `<button role="tab" data-act="e-tab" data-t="${k}" aria-selected="${e.tab === k}">${l}</button>`).join('')}</div><div id="ePanel"></div></div></div>`;
  editMap = mount($('#editMap'), {
    label: 'Editable course map', draw: mv => drawEdit(mv),
    onDragStart: key => { if (!tapOnly(key)) snapshot(); },
    onDrag: (key, p) => dragTo(key, p),
    onDragEnd: key => { if (!tapOnly(key)) { changed(); paintPanel(); } },
    onTap: (key, isHandle) => editTap(key, isHandle)
  });
  setAlign(e.align);
  requestAnimationFrame(() => editMap.fit(0, coursePts(e.work), { t: 70, r: 60, b: 70, l: 20 }));
  paintSavebar(); paintPanel(); updateMeChips();
}
function setAlign(on) {
  const e = ED(); e.align = on; if (!editMap) return;
  editMap.o.onBgDrag = on ? (dx, dy) => { if (!e._alignSnap) { snapshot(); e._alignSnap = true; } shiftAll(dx, dy); changed(); } : null;
  editMap.o.onDragEnd = key => { e._alignSnap = false; if (!tapOnly(key)) { changed(); paintPanel(); } };
}
function shiftAll(dx, dy) {
  const c = ED().work; c.features.forEach(f => { if (f.pts) f.pts = f.pts.map(p => [r2(p[0] + dx), r2(p[1] + dy)]); if (f.shape === 'circle') { f.cx = r2(f.cx + dx); f.cy = r2(f.cy + dy); } });
  const mv = p => ({ x: r2(p.x + dx), y: r2(p.y + dy) });
  c.baskets.forEach(b => { b.x = r2(b.x + dx); b.y = r2(b.y + dy); }); c.holes.forEach(h => { h.tee = mv(h.tee); if (h.path) h.path = h.path.map(mv); (h.mandos || []).forEach(m => { m.x = r2(m.x + dx); m.y = r2(m.y + dy); }); });
}
function rotateAll(deg) {
  const c = ED().work; const bnd = boundaryOf(c); const cp = bnd ? centroid(bnd.pts) : { x: 0, y: 0 }; const a = -deg * Math.PI / 180, cs = Math.cos(a), sn = Math.sin(a);
  const R = (x, y) => [r2(cp.x + (x - cp.x) * cs - (y - cp.y) * sn), r2(cp.y + (x - cp.x) * sn + (y - cp.y) * cs)]; const RP = p => { const q = R(p.x, p.y); return { x: q[0], y: q[1] }; };
  c.features.forEach(f => { if (f.pts) f.pts = f.pts.map(p => R(p[0], p[1])); if (f.shape === 'circle') { const q = R(f.cx, f.cy); f.cx = q[0]; f.cy = q[1]; } });
  c.baskets.forEach(b => { const q = R(b.x, b.y); b.x = q[0]; b.y = q[1]; }); c.holes.forEach(h => { h.tee = RP(h.tee); if (h.path) h.path = h.path.map(RP); (h.mandos || []).forEach(m => { const z = R(m.x, m.y); m.x = z[0]; m.y = z[1]; }); });
}
function editHint() {
  const e = ED(); const s = e.sel;
  if (e.trace) return 'Walk to the next corner, then tap Add corner';
  if (e.align) return 'Drag anywhere to move everything together';
  if (!s) return { holes: 'Tap a tee pad to edit that hole', map: 'Tap a tree, bed, fence or building to change it' }[e.tab] || '';
  if (s.k === 'hole') return 'Drag the tee or basket. Tap + on the line to bend it.';
  if (s.k === 'basket') return 'Drag the basket ring';
  if (s.k === 'feat') { const f = e.work.features.find(x => x.id === s.id); if (f && f.shape === 'circle') return 'Drag the middle to move it, the edge dot to resize'; return 'Drag corners. Tap + to add one. Drag the cross to move it all.'; }
  return '';
}
function drawEdit(mv) {
  const e = ED(); const c = e.work; const s = e.sel;
  const o = { edit: true, tapFeat: !e.align && !e.trace, allBaskets: true, showMandos: 'all' };
  if (s && s.k === 'hole') { o.hole = s.i; o.selMando = e.selMando; }
  if (s && s.k === 'basket') o.selBasket = s.id; if (s && s.k === 'feat') o.selFeat = s.id;
  o.extra = (mv2, k) => {
    let h = ''; if (!s || e.align) return h;
    const hdl = (key, x, y, r, cls) => `<circle class="hd ${cls || ''}" data-h="${key}" cx="${r2(x)}" cy="${r2(-y)}" r="${r * k}" style="stroke-width:${2.5 * k}"/>`;
    const ring = (key, x, y, r) => `<circle class="hdring" data-h="${key}" cx="${r2(x)}" cy="${r2(-y)}" r="${r * k}" style="stroke-width:${2.5 * k};stroke-dasharray:${5 * k} ${4 * k}"/>`;
    const plus = (key, x, y, r = 9) => `<g data-h="${key}" transform="${up(mv2, x, y)}"><circle class="hdmid" r="${r * k}"/><path class="hdplus" d="M${-4 * k} 0H${4 * k}M0 ${-4 * k}V${4 * k}" style="stroke-width:${2 * k}"/></g>`;
    if (s.k === 'hole') {
      const hh = c.holes[s.i]; if (!hh) return h; const b = basketOf(c, hh);
      if (b) { const L = holeLine(c, hh); for (let j = 1; j < L.length; j++) { const p = L[j - 1], q = L[j]; if (dist(p, q) < 5) continue; h += plus(`bmid:${s.i}:${j - 1}`, (p.x + q.x) / 2, (p.y + q.y) / 2, 8); } }
      (hh.path || []).forEach((p, j) => { h += hdl(`bend:${s.i}:${j}`, p.x, p.y, e.selBend === j ? 11 : 9, 'hb' + (e.selBend === j ? ' hsel' : '')); });
      h += ring('tee:' + s.i, hh.tee.x, hh.tee.y, 24); if (b) h += ring('bsk:' + b.id, b.x, b.y, 24);
      hh.mandos.forEach((m, j) => { h += hdl(`mando:${s.i}:${j}`, m.x, m.y, 10, 'hm'); });
    }
    else if (s.k === 'basket') { const b = c.baskets.find(x => x.id === s.id); if (b) h += ring('bsk:' + b.id, b.x, b.y, 24); }
    else if (s.k === 'feat') {
      const f = c.features.find(x => x.id === s.id); if (!f) return h;
      if (f.shape === 'circle') { h += hdl('c:' + f.id, f.cx, f.cy, 11); h += hdl('r:' + f.id, f.cx + f.r, f.cy, 9, 'hm'); }
      else if (f.pts && f.pts.length) {
        const n = f.pts.length, closed = f.shape === 'polygon';
        if (!e.trace) for (let i = 0; i < n - (closed ? 0 : 1); i++) { const p = f.pts[i], q = f.pts[(i + 1) % n]; if (n > 1) h += plus(`mid:${f.id}:${i}`, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2); }
        f.pts.forEach((p, i) => { h += hdl(`v:${f.id}:${i}`, p[0], p[1], e.vtx === i ? 12 : 10, e.vtx === i ? 'hsel' : ''); });
        if (!e.trace && n > 1) { const cp = closed ? centroid(f.pts) : { x: (f.pts[0][0] + f.pts[n - 1][0]) / 2, y: (f.pts[0][1] + f.pts[n - 1][1]) / 2 }; h += `<g data-h="all:${f.id}" transform="${up(mv2, cp.x, cp.y)}"><circle class="hdall" r="${13 * k}" style="stroke-width:${2 * k}"/><path class="hdallp" d="M${-6 * k} 0H${6 * k}M0 ${-6 * k}V${6 * k}" style="stroke-width:${2 * k}"/></g>`; }
      }
    }
    return h;
  };
  return drawScene(mv, c, o);
}
function moveTee(c, i, p) { const g = c.holes[i].teeGroup; c.holes.forEach((h, j) => { if (j === i || (g && h.teeGroup === g)) h.tee = { x: p.x, y: p.y }; }); }
function dragTo(key, p) {
  const e = ED(); const c = e.work; const [k, a, b2] = key.split(':'); if (tapOnly(key)) return; const x = Math.round(p.x * 20) / 20, y = Math.round(p.y * 20) / 20;
  if (k === 'tee') moveTee(c, +a, { x, y });
  else if (k === 'bsk') { const b = c.baskets.find(z => z.id === a); if (b) { b.x = x; b.y = y; } }
  else if (k === 'bend') { const hh = c.holes[+a]; if (hh && hh.path && hh.path[+b2]) { hh.path[+b2] = { x, y }; e.selBend = +b2; } }
  else if (k === 'mando') { const m = c.holes[+a].mandos[+b2]; if (m) { m.x = x; m.y = y; } e.selMando = { i: +a, j: +b2 }; }
  else if (k === 'v') { const f = c.features.find(z => z.id === a); if (f) { f.pts[+b2] = [x, y]; e.vtx = +b2; } }
  else if (k === 'c') { const f = c.features.find(z => z.id === a); if (f) { f.cx = x; f.cy = y; } }
  else if (k === 'r') { const f = c.features.find(z => z.id === a); if (f) f.r = Math.max(0.3, Math.round(Math.hypot(p.x - f.cx, p.y - f.cy) * 10) / 10); }
  else if (k === 'all') { const f = c.features.find(z => z.id === a); if (f && f.pts) { const closed = f.shape === 'polygon'; const n = f.pts.length; const cp = closed ? centroid(f.pts) : { x: (f.pts[0][0] + f.pts[n - 1][0]) / 2, y: (f.pts[0][1] + f.pts[n - 1][1]) / 2 }; const dx = p.x - cp.x, dy = p.y - cp.y; f.pts = f.pts.map(q => [r2(q[0] + dx), r2(q[1] + dy)]); } }
  const lv = $('#liveD'); if (lv && e.sel && e.sel.k === 'hole') { const d = holeData(c, e.sel.i); lv.textContent = fd(d.d); const z = fz(d.dz); const lz = $('#liveZ'); if (lz) { lz.textContent = z.txt; lz.className = z.cls; } const lp = $('#livePL'); if (lp) lp.textContent = isFlat(d.dz) ? 'flat' : 'plays like ' + fd(d.pl); }
}
function editTap(key, isHandle) {
  const e = ED(); if (!key || e.align) return; const [k, a, b2] = key.split(':');
  if (k === 'mid') { snapshot(); const f = e.work.features.find(z => z.id === a); if (!f) return; const i = +b2, n = f.pts.length; const p = f.pts[i], q = f.pts[(i + 1) % n]; f.pts.splice(i + 1, 0, [r2((p[0] + q[0]) / 2), r2((p[1] + q[1]) / 2)]); e.vtx = i + 1; changed(); editMap.draw(); paintPanel(); haptic(); return; }
  if (k === 'bmid') { const hh = e.work.holes[+a]; if (!hh) return; snapshot(); const L = holeLine(e.work, hh); const j = +b2; const p = L[j], q = L[j + 1]; hh.path = hh.path || []; hh.path.splice(j, 0, { x: r2((p.x + q.x) / 2), y: r2((p.y + q.y) / 2) }); e.selBend = j; changed(); editMap.draw(); paintPanel(); haptic(); return; }
  if (k === 'bend') { e.selBend = +b2; editMap.draw(); paintPanel(); return; }
  if (k === 'v') { e.vtx = +b2; editMap.draw(); paintPanel(); return; }
  if (k === 'mando') { e.selMando = { i: +a, j: +b2 }; editMap.draw(); paintPanel(); return; }
  if (isHandle || e.trace) return;
  if (k === 'hole') return select({ k: 'hole', i: +a }, 'holes', true);
  if (k === 'basket') { if (e.sel && e.sel.k === 'hole') return; return select({ k: 'basket', id: a }, 'holes'); }
  if (k === 'feat') return select({ k: 'feat', id: a }, 'map');
}
function select(sel, tab, fit) {
  const e = ED(); e.sel = sel; e.vtx = null; e.selMando = null; e.selBend = null; if (tab) e.tab = tab; const mb = $('#editMap'); if (mb && mb.getBoundingClientRect().bottom < 160) window.scrollTo({ top: 0, behavior: 'smooth' }); $$('.segbar [data-t]').forEach(b => b.setAttribute('aria-selected', b.dataset.t === e.tab)); editMap.draw(); paintPanel();
  if (fit && sel && sel.k === 'hole') { const hh = e.work.holes[sel.i]; const b = hh && basketOf(e.work, hh); if (hh) editMap.fit(0, [hh.tee, ...(b ? [b] : []), ...(hh.path || []), ...(hh.mandos || [])], { t: 130, r: 76, b: 84, l: 36 }, true); }
}
function fitCourse() { if (editMap && ED()) editMap.fit(0, coursePts(ED().work), { t: 70, r: 60, b: 70, l: 20 }, true); }
const sect = (title, aside, body) => `<section class="sect"><div class="sect-h"><b>${title}</b>${aside ? `<span>${aside}</span>` : ''}</div>${body}</section>`;
const gpsBtn = (target, label) => `<button class="btn sm gps" data-act="e-here" data-t="${esc(target)}">${IC.pin}${label}</button>`;
// The bar over the map for whatever is selected: what it is, and one tap to move it to where you're standing.
function paintSelBar() {
  const e = ED(); const el = $('#eSel'); if (!el) return; const c = e.work; const s = e.sel;
  if (!s || e.trace || e.align) { el.hidden = true; return; }
  const pin = (t, label, pri) => `<button class="sb-btn${pri ? ' pri' : ''}" data-act="e-here" data-t="${esc(t)}">${IC.pin}${label}</button>`;
  let icon = '', name = '', btns = '';
  if (s.k === 'hole' && c.holes[s.i]) { const hh = c.holes[s.i]; icon = `<span class="num sm">${s.i + 1}</span>`; name = `Hole ${s.i + 1}`; btns = pin('tee:' + s.i, 'Tee here', true) + pin('bsk:' + hh.basket, 'Basket here'); }
  else if (s.k === 'basket') { const b = c.baskets.find(x => x.id === s.id); if (!b) { el.hidden = true; return; } icon = `<span class="bdot">${esc(bShort(b))}</span>`; name = b.name || 'Basket'; btns = pin('bsk:' + b.id, 'Move here', true); }
  else if (s.k === 'feat') {
    const f = c.features.find(x => x.id === s.id); if (!f) { el.hidden = true; return; }
    icon = `<i class="swatch ${swCls(f)}"></i>`; name = f.name || featKind(f);
    btns = f.shape === 'circle' ? pin('c:' + f.id, 'Move here', true) : (e.vtx != null ? pin(`v:${f.id}:${e.vtx}`, 'Corner here', true) : '') + pin('addv:' + f.id, e.vtx != null ? 'New corner' : 'Add corner here', e.vtx == null);
  }
  el.innerHTML = `<div class="sb-name">${icon}<b>${esc(name)}</b><button class="sb-x" data-act="e-desel" aria-label="Done">${IC.x}</button></div><div class="sb-acts">${btns}</div>`; el.hidden = false;
}
function layoutLen(c, L) { let d = 0; L.holes.forEach(h => { const b = L.baskets.find(x => x.id === h.basket) || L.baskets[0]; if (!b) return; const P = [h.tee, ...(h.path || []), b]; for (let j = 1; j < P.length; j++) d += dist(P[j - 1], P[j]); }); return d; }
function layoutCard(c) {
  const L = curLayout(c); const tt = courseTotals(c); const curId = c.currentLayout && c.layouts.some(l => l.id === c.currentLayout) ? c.currentLayout : c.layouts[0].id; const isCur = curId === L.id;
  return `<div class="card pad lay-card"><div class="lay-switch in-card" role="tablist">${c.layouts.map(x => `<button role="tab" data-act="e-lay" data-id="${esc(x.id)}" aria-selected="${x.id === L.id}">${esc(x.name)}${x.id === curId && c.layouts.length > 1 ? '<i class="cur-dot"></i>' : ''}</button>`).join('')}<button class="lay-new" data-act="e-laynew" aria-label="New layout">${IC.plus}</button></div>
<div class="lay-info"><div><b>${esc(L.name)} layout</b>${c.layouts.length > 1 ? (isCur ? '<span class="tag">Current</span>' : '') : ''}</div><span class="muted small">${plural(tt.n, 'hole')} · Par ${tt.par} · ${fd(tt.d)}${(L.rev || 1) > 1 ? ` · leaderboard reset ${fmtDateS(L.revAt || Date.now())}` : ''}</span></div>
${c.layouts.length === 1 ? '<p class="fine" style="margin:8px 0 0">Need winter tees or a different basket spot with its own scores? Tap + to make another layout.</p>' : ''}
<div class="row gap wrap lay-acts">${!isCur ? '<button class="btn sm pri" data-act="e-laycur">Make it current for everyone</button>' : ''}<button class="btn sm" data-act="e-layren">Rename</button><button class="btn sm" data-act="e-layfresh">Fresh leaderboard</button>${c.layouts.length > 1 ? `<button class="btn sm danger" data-act="e-laydel">${IC.trash}</button>` : ''}</div></div>`;
}
function holePanel(c, e, s) {
  const hh = c.holes[s.i]; const d = holeData(c, s.i); const z = fz(d.dz); const nb = (hh.path || []).length;
  const g = hh.teeGroup; const mates = g ? c.holes.map((x, j) => x.teeGroup === g && j !== s.i ? j : null).filter(v => v != null) : [];
  const others = c.holes.map((x, j) => j).filter(j => j !== s.i);
  return `<div class="card pad epanel"><div class="ph2"><span class="num">${s.i + 1}</span><div class="grow"><h3>Hole ${s.i + 1}${multiLayout(c) ? `<span class="lay-tag">${esc(curLayout(c).name)}</span>` : ''}</h3>${mates.length ? `<span class="muted small">Same tee as hole ${mates.map(j => j + 1).join(' and ')}</span>` : ''}</div><button class="btn sm" data-act="e-desel">Done</button></div>
<div class="statrow"><div><span>Distance</span><b id="liveD">${fd(d.d)}</b><small id="livePL">${isFlat(d.dz) ? 'flat' : 'plays like ' + fd(d.pl)}</small></div><div><span>Elevation</span><b id="liveZ" class="${z.cls}">${esc(z.txt)}</b></div><div><span>Par</span><div class="stepper sm"><button class="sb" data-act="e-par" data-d="-1" aria-label="Lower par">−</button><output>${hh.par}</output><button class="sb" data-act="e-par" data-d="1" aria-label="Raise par">+</button></div></div></div>
${sect('Tee', '', `${hh.teePhoto ? `<div class="tee-edit"><button class="tee-view" data-act="lightbox" data-id="${esc(hh.teePhoto)}">${photoImg(hh.teePhoto, 'View from the tee')}</button><div class="row gap wrap"><label class="btn sm" for="teePhotoIn">${IC.camera}Replace photo</label><button class="btn sm danger" data-act="e-teephoto-del">Remove photo</button></div></div>` : `<label class="tee-add" for="teePhotoIn">${IC.camera}<span><b>Add a photo from the tee</b><span>Stand on the pad facing the basket. Players see it before they throw.</span></span></label>`}<input type="file" id="teePhotoIn" accept="image/*" hidden>
<div class="row gap wrap" style="margin-top:12px">${gpsBtn('tee:' + s.i, 'Set it where I\'m standing')}<button class="btn sm" data-act="e-tape" data-t="tee:${s.i}">${IC.tape}Measure with a tape</button></div>
${others.length ? `<p class="fine" style="margin-top:12px">Same pad as another hole? Tap its number to link them. A linked pad moves for both holes.</p><div class="numpick" role="group" aria-label="Share this tee with">${others.map(j => `<button data-act="e-share" data-j="${j}" aria-pressed="${mates.includes(j)}" aria-label="Share tee with hole ${j + 1}">${j + 1}</button>`).join('')}</div>` : ''}`)}
${sect('Basket', '', `<div class="pchips tight">${c.baskets.map(b => `<button class="pchip sm" data-act="e-hb" data-id="${esc(b.id)}" aria-pressed="${hh.basket === b.id}"><span class="bdot">${esc(bShort(b))}</span>${esc(b.name || b.id)}</button>`).join('')}</div><div class="row gap wrap" style="margin-top:10px">${gpsBtn('bsk:' + hh.basket, 'Basket is where I\'m standing')}</div>`)}
${sect('Shot line', nb ? plural(nb, 'bend') : 'Straight', `<p class="fine" style="margin-top:0">Bend the line around a tree: tap the + on the line, then drag the white dot. The distance follows the bend.</p><div class="row gap wrap"><button class="btn sm" data-act="e-bend-add">${IC.bend}Add a bend</button>${e.selBend != null && hh.path && hh.path[e.selBend] ? `<button class="btn sm danger" data-act="e-bend-del">Remove this bend</button>` : ''}${nb ? '<button class="btn sm" data-act="e-bend-clear">Straighten</button>' : ''}</div>`)}
${sect('Mandos', hh.mandos.length ? String(hh.mandos.length) : '', `${hh.mandos.length ? hh.mandos.map((m, j) => `<div class="row gap mrow"><span class="grow${e.selMando && e.selMando.j === j ? ' strong' : ''}">Mando ${j + 1}</span><div class="seg"><button data-act="e-mside" data-j="${j}" data-v="left" aria-pressed="${m.side !== 'right'}">Pass left</button><button data-act="e-mside" data-j="${j}" data-v="right" aria-pressed="${m.side === 'right'}">Pass right</button></div><button class="icon-btn sm" data-act="e-mdel" data-j="${j}" aria-label="Remove mando ${j + 1}">${IC.trash}</button></div>`).join('') : '<p class="fine" style="margin-top:0">A tree or marker players must pass on one side, as seen from the tee.</p>'}<button class="btn sm" data-act="e-madd" style="margin-top:10px">${IC.plus}Add a mando</button>`)}
${sect('Hole description', '', `<textarea id="eNote" data-in="hnote" maxlength="500" rows="4" placeholder="What players should know: the line, the trouble, where to bail out.">${esc(hh.note)}</textarea><p class="fine">Shows on the hole page and during a round.</p>`)}
<div class="row gap wrap foot"><button class="btn sm" data-act="e-move" data-d="-1" ${s.i === 0 ? 'disabled' : ''}>Move earlier</button><button class="btn sm" data-act="e-move" data-d="1" ${s.i === c.holes.length - 1 ? 'disabled' : ''}>Move later</button><span class="grow"></span><button class="btn sm danger" data-act="e-delhole">${IC.trash}Delete hole</button></div></div>`;
}
function basketPanel(c, e, s) {
  const b = c.baskets.find(x => x.id === s.id); const used = c.holes.map((x, i) => x.basket === b.id ? i + 1 : null).filter(Boolean);
  return `<div class="card pad epanel"><div class="ph2"><span class="bdot big">${esc(bShort(b))}</span><div class="grow"><h3>${esc(b.name || b.id)}</h3><span class="muted small">${used.length ? `Used by hole${used.length > 1 ? 's' : ''} ${used.join(', ')}` : 'Not used by any hole yet'}</span></div><button class="btn sm" data-act="e-desel">Done</button></div>
<label class="f" for="bName">Name</label><input type="text" id="bName" data-in="bname" maxlength="24" value="${esc(b.name || '')}">
<div class="row gap wrap" style="margin-top:14px">${gpsBtn('bsk:' + b.id, 'It\'s where I\'m standing')}<button class="btn sm" data-act="e-tape" data-t="bsk:${esc(b.id)}">${IC.tape}Measure it</button></div>
<div class="row gap wrap foot"><span class="grow"></span><button class="btn sm danger" data-act="e-delbsk" ${used.length ? 'disabled' : ''}>${IC.trash}Delete basket</button></div>${used.length ? '<p class="fine">To delete it, switch those holes to another basket first.</p>' : ''}</div>`;
}
function tracePanel(c, e) {
  const f = c.features.find(x => x.id === e.trace.id); const n = f ? f.pts.length : 0; const need = e.trace.closed ? 3 : 2;
  return `<div class="card pad epanel trace"><div class="ph2"><span class="trace-dot"></span><div class="grow"><h3>Walking the outline</h3><span class="muted small">${esc(f ? (f.name || featKind(f)) : '')} · ${plural(n, 'corner')} so far</span></div></div>
<p class="fine" style="margin-top:4px">Walk to the next corner${e.trace.closed ? '' : ' or bend'} and stand on it. Tap Add corner and hold still for a moment. ${n < need ? `It needs at least ${need}.` : 'Tap Finish when you\'re back where you started.'}</p>
<button class="cta" data-act="e-tr-add" style="margin-top:12px">${IC.pin}Add corner here</button>
<div class="row gap" style="margin-top:10px"><button class="btn big" data-act="e-tr-undo" ${n < 2 ? 'disabled' : ''}>Undo last</button><button class="btn big pri" data-act="e-tr-done" ${n < need ? 'disabled' : ''}>Finish</button></div>
<button class="btn ghost danger" data-act="e-tr-cancel" style="width:100%;margin-top:6px">Cancel</button></div>`;
}
function featPanel(c, e, s) {
  const f = c.features.find(x => x.id === s.id); const isB = f.type === 'boundary'; const looks = looksFor(f);
  const canOB = ['area', 'line', 'building'].includes(f.type); const wEdit = f.type === 'line' && ['path', 'hedge', 'wall'].includes(f.look);
  const wv = w => unit() === 'm' ? Math.round(w * 10) / 10 : Math.round(w * FT); const circ = f.shape === 'circle';
  const gps = circ ? gpsBtn('c:' + f.id, 'Move it to where I\'m standing')
    : (e.vtx != null ? gpsBtn(`v:${f.id}:${e.vtx}`, 'Move this corner here') : '') + gpsBtn('addv:' + f.id, 'Add a corner where I\'m standing') + `<button class="btn sm" data-act="e-retrace">${IC.walk}Redraw by walking it</button>`;
  return `<div class="card pad epanel"><div class="ph2"><i class="swatch big ${swCls(f)}"></i><div class="grow"><h3>${esc(f.name || featKind(f))}</h3><span class="muted small">${esc(featKind(f))}${f.ob ? ' · out of bounds' : ''}</span></div><button class="btn sm" data-act="e-desel">Done</button></div>
${isB ? '<p class="fine">This outline is the playing area. Outside it the map fades. Tees and baskets can still go outside it.</p>' : ''}
${looks.length ? sect(isB ? 'Ground inside it' : 'What is it?', '', `<div class="looks">${looks.map(([k, l]) => `<button class="look" data-act="e-look" data-v="${k}" aria-pressed="${f.look === k}"><i class="swatch sw-l-${k}"></i><span>${esc(l)}</span></button>`).join('')}</div>`) : ''}
${sect('Position', '', `<div class="row gap wrap">${gps}</div>${!circ && e.vtx == null ? '<p class="fine">Tap a corner on the map to move just that one.</p>' : ''}`)}
${canOB ? `<button class="toggle" data-act="e-fob" role="switch" aria-checked="${!!f.ob}"><span class="grow"><b>Out of bounds</b><span>${f.ob ? 'Landing here is OB: one penalty stroke. It gets a red edge on the map.' : 'In play, no penalty.'}</span></span><i></i></button>` : ''}
${circ ? `<label class="f" for="fR">Width across (${unit()})</label><input type="number" id="fR" data-in="frad" min="1" max="200" step="1" value="${dval(f.r * 2)}">` : ''}
${wEdit ? `<label class="f" for="fW">Width (${unit()})</label><input type="number" id="fW" data-in="fw" min="0.5" max="60" step="0.5" value="${wv(f.w || LINE_W[f.look])}">` : ''}
${!isB ? `<label class="f" for="fName">Name (only shows here)</label><input type="text" id="fName" data-in="fname" maxlength="30" value="${esc(f.name || '')}">` : ''}
<div class="row gap wrap foot">${!circ ? `<button class="btn sm" data-act="e-vdel" ${e.vtx == null || f.pts.length <= (f.shape === 'polygon' ? 3 : 2) ? 'disabled' : ''}>Remove selected corner</button>` : ''}<span class="grow"></span>${!isB ? `<button class="btn sm danger" data-act="e-fdel">${IC.trash}Delete</button>` : ''}</div></div>`;
}
function holesTab(c) {
  const tt = courseTotals(c);
  const rows = c.holes.map((x, i) => { const d = holeData(c, i); const mates = x.teeGroup ? c.holes.map((y, j) => y.teeGroup === x.teeGroup && j !== i ? j + 1 : null).filter(Boolean) : []; const bits = [`Par ${x.par}`, d.b ? d.b.name : 'No basket']; if (mates.length) bits.push(`tee shared with ${mates.join(', ')}`); if (d.bent) bits.push('bends'); return `<button class="li" data-act="e-selhole" data-i="${i}"><span class="num">${i + 1}</span><span class="grow"><span class="t">${esc(bits.slice(0, 2).join(' · '))}</span><span class="m">${esc(bits.slice(2).join(' · ') || (x.note ? 'Has a description' : 'No description yet'))}</span></span><span class="r">${fd(d.d)}</span>${IC.right}</button>`; }).join('');
  const bks = c.baskets.map(b => { const used = c.holes.map((x, i) => x.basket === b.id ? i + 1 : null).filter(Boolean); return `<button class="li" data-act="e-selbsk" data-id="${esc(b.id)}"><span class="bdot big">${esc(bShort(b))}</span><span class="grow"><span class="t">${esc(b.name || b.id)}</span><span class="m">${used.length ? 'Holes ' + used.join(', ') : 'Not used yet'}</span></span>${IC.right}</button>`; }).join('');
  return `${layoutCard(c)}<div class="tab-head"><span>Holes</span><span>${fd(tt.d)}</span></div><div class="card list">${rows || '<p class="empty">No holes yet.</p>'}</div>
<button class="btn wide" data-act="e-addhole" style="margin-top:12px">${IC.plus}Add a hole</button>
<h2 class="sh">Baskets</h2><div class="card list">${bks || '<p class="empty">No baskets yet.</p>'}</div><button class="btn wide" data-act="e-addbsk" style="margin-top:12px">${IC.plus}Add a basket</button>`;
}
const FEAT_GROUPS = [['Trees and plants', f => f.type === 'tree'], ['Ground', f => f.type === 'area'], ['Fences, walls and paths', f => f.type === 'line'], ['Buildings', f => f.type === 'building'], ['Course edge', f => f.type === 'boundary']];
function mapTab(c, e) {
  let h = `<button class="btn wide" data-act="e-add">${IC.plus}Add something to the map</button>`;
  FEAT_GROUPS.forEach(([title, test]) => { const fs = c.features.filter(test); if (!fs.length) return; h += `<h2 class="sh">${title}<span class="cnt">${fs.length}</span></h2><div class="card list">${fs.map(f => `<button class="li" data-act="e-selfeat" data-id="${esc(f.id)}"><i class="swatch ${swCls(f)}"></i><span class="grow"><span class="t">${esc(f.name || featKind(f))}</span><span class="m">${esc(featKind(f))}${f.ob ? ' · Out of bounds' : ''}</span></span>${IC.right}</button>`).join('')}</div>`; });
  h += `<h2 class="sh">Line up with the photo</h2><div class="card pad tight"><button class="toggle" data-act="e-align" role="switch" aria-checked="${!!e.align}"><span class="grow"><b>Move everything together</b><span>If the whole drawing sits off the aerial photo, turn this on and drag the map. Tees and baskets move with it.</span></span><i></i></button>${e.align ? `<div class="row gap wrap" style="margin:0 12px 12px"><button class="btn sm" data-act="e-rot" data-d="-0.5">Rotate left ½°</button><button class="btn sm" data-act="e-rot" data-d="0.5">Rotate right ½°</button></div>` : ''}</div>`;
  return h;
}
function paintPanel() {
  const e = ED(); const c = e.work; const el = $('#ePanel'); if (!el) return; const s = e.sel;
  const hint = $('#eHint'); if (hint) { const t = editHint(); hint.textContent = t; hint.hidden = !t; }
  const add = $('#eAdd'); if (add) add.hidden = !!(e.trace || e.align || s);
  const mb = $('#editMap'); if (mb) mb.classList.toggle('quiet', !!(e.trace || (s && s.k === 'hole')));
  paintSelBar();
  let h = '';
  if (e.trace && c.features.find(f => f.id === e.trace.id)) h = tracePanel(c, e);
  else if (s && s.k === 'hole' && c.holes[s.i]) h = holePanel(c, e, s);
  else if (s && s.k === 'basket' && c.baskets.find(b => b.id === s.id)) h = basketPanel(c, e, s);
  else if (s && s.k === 'feat' && c.features.find(f => f.id === s.id)) h = featPanel(c, e, s);
  else if (e.tab === 'holes') h = holesTab(c);
  else if (e.tab === 'map') h = mapTab(c, e);
  else h = settingsHTML(c);
  el.innerHTML = h;
}
function settingsHTML(c) {
  const cloud = Store.mode === 'cloud'; const pars = [...new Set(c.holes.map(h => h.par))]; const pv = pars.length === 1 ? pars[0] : null;
  return `${inviteCard() ? inviteCard().replace('<h2 class="sh">Invite people</h2>', '<h2 class="sh" style="margin-top:4px">Invite people</h2>') : ''}${inviteCard() ? '<h2 class="sh">Course</h2>' : ''}<div class="card pad"><label class="f" for="cName" style="margin-top:0">Course name</label><input type="text" id="cName" data-in="cname" maxlength="40" value="${esc(c.name)}">
<label class="f">Par for every hole</label><div class="row gap"><div class="stepper"><button class="sb" data-act="e-parall" data-d="-1" aria-label="Lower par on every hole">−</button><output>${pv ?? 'Mixed'}</output><button class="sb" data-act="e-parall" data-d="1" aria-label="Raise par on every hole">+</button></div><span class="grow"></span><span class="muted small">Course par ${courseTotals(c).par}</span></div><p class="fine">Sets every hole at once. You can still give one hole a different par on its own page.</p>
<label class="f">Distances in</label><div class="seg"><button data-act="e-units" data-v="ft" aria-pressed="${c.units !== 'm'}">Feet</button><button data-act="e-units" data-v="m" aria-pressed="${c.units === 'm'}">Meters</button></div>
<label class="f">Placeholder note on the home screen</label><div class="seg"><button data-act="e-draft" data-v="1" aria-pressed="${!!c.draft}">Show</button><button data-act="e-draft" data-v="0" aria-pressed="${!c.draft}">Hide</button></div>
<label class="f">Start the map over</label><p class="fine" style="margin-top:0">Puts every shape back to the drawn map that came with the app. Tees and baskets stay.</p><button class="btn sm danger" data-act="e-resetmap">Reset shapes</button></div>
<h2 class="sh">Sync and backup</h2><div class="card pad"><div class="row gap">${IC.cloud}<b>${cloud ? 'Shared course' : 'Saved on this phone only'}</b><span class="grow"></span>${syncHTML()}</div><p class="fine">${cloud ? 'Every phone that opens this app sees the same course, players, rounds and comments. Rounds played offline sync when the phone is back online.' : 'Sync isn\'t set up yet, so everything stays on this phone. Once the Firebase settings are added to config.js, every phone shares the same course and rounds.'}</p>
<div class="row gap wrap" style="margin-top:12px"><button class="btn sm" data-act="backup">Download a backup</button><label class="btn sm" for="restoreIn">Restore a backup</label><input type="file" id="restoreIn" accept="application/json,.json" hidden></div></div>
<h2 class="sh">Start clean</h2><div class="card pad"><label class="f" style="margin-top:0">Clear test data</label><p class="fine" style="margin-top:0">Deletes rounds, scores, Clubhouse posts and comments for everyone, and can remove player names too. The map, holes, layouts, tee photos and invite link stay.</p><button class="btn sm danger" data-act="e-clear">Clear test data</button>
<label class="f">Reset this phone</label><p class="fine" style="margin-top:0">Forgets who's using this phone and brings back the tips and the home screen prompt. Nothing shared changes.</p><button class="btn sm" data-act="e-forgetme">Reset this phone</button></div>
<p class="fine">Terrain comes from the USGS 1 m lidar survey (2014). Heights are measured from the lowest point of the course.</p>`;
}

async function clearTestData() {
  const nR = S.rounds.length, nC = S.comments.length, nP = S.players.length;
  if (!nR && !nC && !nP) { toast('Nothing to clear yet.'); return; }
  const what = [nR && plural(nR, 'round'), nC && (nC === 1 ? '1 post or comment' : `${nC} posts and comments`)].filter(Boolean).join(' and ') || 'no rounds or posts';
  const ans = await ask('Clear test data?', `This deletes ${what} for everyone. It can't be undone, so download a backup first if you might want any of it.`, [{ label: 'Clear rounds and posts', cls: 'danger', v: 'rp' }, ...(nP ? [{ label: nP === 1 ? 'Also remove the player' : `Also remove all ${nP} players`, cls: 'danger', v: 'all' }] : []), { label: 'Keep everything', v: null }]);
  if (!ans) return;
  S.comments.forEach(c => (c.photos || []).forEach(id => Store.removePhoto(id)));
  const cs = S.comments.slice(), rs = S.rounds.slice(), ps = ans === 'all' ? S.players.slice() : [];
  S.comments = []; S.rounds = []; S.active = null; S.rEdit = null;
  cs.forEach(c => Store.remove('comments', c.id)); rs.forEach(r => Store.remove('rounds', r.id));
  if (ps.length) { S.players = []; ps.forEach(p => Store.remove('players', p.id)); S.me = null; try { localStorage.removeItem('dg.me'); localStorage.removeItem('dg.meSkip'); } catch (e) { /* ignore */ } S.askedName = false; }
  ls.set('dg.wedSeen', false); render(); toast(ps.length ? 'All cleared, players too.' : 'Rounds and posts cleared.');
}
function resetThisPhone() {
  ask('Reset this phone?', 'It forgets your name on this phone and shows the tips again. Rounds, posts and the course stay as they are.', [{ label: 'Reset this phone', cls: 'danger', v: true }, { label: 'Cancel', v: false }]).then(ok => {
    if (!ok) return; ['dg.me', 'dg.meSkip', 'dg.installHide', 'dg.mapHint', 'dg.wedSeen', 'dg.layout'].forEach(k => { try { localStorage.removeItem(k); } catch (e) { /* ignore */ } });
    location.reload();
  });
}
function layoutNameSheet(title, value, done, note) {
  const sugg = ['Summer', 'Winter', 'Short tees', 'Long tees', 'Doubles'];
  openSheet(`<h2>${esc(title)}</h2>${note ? `<p class="muted small">${esc(note)}</p>` : ''}<form class="row gap addrow" id="lyF"><input type="text" id="lyN" value="${esc(value)}" maxlength="20" placeholder="Winter"><button class="btn pri" type="submit">${value ? 'Save' : 'Create'}</button></form><div class="pchips tight" style="margin-top:12px">${sugg.map(x => `<button class="pchip sm" data-sg="${x}">${x}</button>`).join('')}</div>`, el => {
    const i = el.querySelector('#lyN'); setTimeout(() => i.focus(), 250);
    el.addEventListener('click', ev => { const b = ev.target.closest('[data-sg]'); if (b) { i.value = b.dataset.sg; i.focus(); } });
    el.querySelector('#lyF').addEventListener('submit', ev => { ev.preventDefault(); const v = i.value.trim().slice(0, 20); if (!v) return; closeSheet(); done(v); });
  });
}
/* ---------- adding things ---------- */
const sleep = ms => new Promise(r => setTimeout(r, ms));
const swatchIc = (bg, inner = '') => `<svg viewBox="0 0 32 32" aria-hidden="true"><rect x="2" y="2" width="28" height="28" rx="8" fill="${bg}"/>${inner}</svg>`;
const ADD_ICONS = {
  hole: `<svg viewBox="0 0 32 32" aria-hidden="true"><rect x="4" y="9" width="24" height="14" rx="4" fill="#1d2a24"/><text x="16" y="16.5" font-size="10" font-weight="800" fill="#fff" text-anchor="middle" dominant-baseline="central" font-family="system-ui">1</text></svg>`,
  basket: `<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="12" fill="#ffc531" stroke="#a37b00" stroke-width="1.5"/><circle cx="16" cy="16" r="8.5" fill="#d9dde0"/><circle cx="16" cy="16" r="5.5" fill="none" stroke="#7e868c" stroke-width="2" stroke-dasharray="1.6 1.3"/><circle cx="16" cy="16" r="2" fill="#4b5359"/></svg>`,
  tree: `<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="12" cy="17" r="8" fill="#2f6b2a"/><circle cx="20" cy="15" r="8" fill="#3c7f33"/><circle cx="16" cy="11" r="7" fill="#4d9440"/><circle cx="14" cy="10" r="2.5" fill="#79b860"/></svg>`,
  pine: `<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16 3l3 7 7-2-4 6 6 4-7 1 1 8-6-5-6 5 1-8-7-1 6-4-4-6 7 2z" fill="#245c3a"/><circle cx="16" cy="16" r="2" fill="#5b3a22"/></svg>`,
  shrub: `<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="13" cy="18" r="6" fill="#3d7a36"/><circle cx="19" cy="17" r="6" fill="#4a8a3e"/><circle cx="16" cy="13" r="5" fill="#5c9e4a"/></svg>`,
  stump: `<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="9" fill="#7a5233"/><circle cx="16" cy="16" r="6.5" fill="#c49a6c"/><circle cx="16" cy="16" r="4" fill="none" stroke="#8b6340" stroke-width="1"/><circle cx="16" cy="16" r="1.6" fill="#8b6340"/></svg>`,
  bushes: swatchIc('#2e5a2a', '<circle cx="11" cy="12" r="5" fill="#3f7a35"/><circle cx="21" cy="13" r="5" fill="#46853b"/><circle cx="12" cy="21" r="5" fill="#4a8a3e"/><circle cx="21" cy="21" r="5" fill="#3a7432"/>'),
  grass: swatchIc('#79b85a', '<path d="M6 26L26 6M2 18L18 2M14 30L30 14" stroke="#8cc56b" stroke-width="4"/>'),
  meadow: swatchIc('#9cb860', '<path d="M9 22v-5M13 24v-6M20 21v-5M24 24v-6" stroke="#6f8f3d" stroke-width="1.6" stroke-linecap="round"/>'),
  mulch: swatchIc('#7b4f32', '<circle cx="9" cy="10" r="1.4" fill="#a06d47"/><circle cx="20" cy="8" r="1.2" fill="#a06d47"/><circle cx="14" cy="17" r="1.4" fill="#5d3a23"/><circle cx="23" cy="20" r="1.4" fill="#a06d47"/><circle cx="9" cy="23" r="1.2" fill="#5d3a23"/>'),
  garden: swatchIc('#6d4a30', '<circle cx="10" cy="11" r="3" fill="#4d8a3e"/><circle cx="21" cy="12" r="3" fill="#4d8a3e"/><circle cx="15" cy="21" r="3" fill="#4d8a3e"/><circle cx="10" cy="11" r="1.2" fill="#f2c94c"/><circle cx="21" cy="12" r="1.2" fill="#eb5757"/><circle cx="15" cy="21" r="1.2" fill="#f2f2f2"/>'),
  concrete: swatchIc('#d4bd8e', '<path d="M2 12h28M2 21h28M12 2v10M20 12v9M12 21v9" stroke="#b9a172" stroke-width="1.2"/>'),
  patio: swatchIc('#a6a39b', '<path d="M2 11h28M2 21h28M11 2v28M21 2v28" stroke="#8b8880" stroke-width="1.4"/>'),
  deck: swatchIc('#a8794e', '<path d="M2 9h28M2 16h28M2 23h28" stroke="#8a5f3a" stroke-width="1.4"/>'),
  dirt: swatchIc('#a88a62', '<circle cx="10" cy="12" r="1.2" fill="#8d714d"/><circle cx="21" cy="19" r="1.4" fill="#8d714d"/>'),
  stone: swatchIc('#9aa0a2', '<circle cx="10" cy="11" r="3.2" fill="#b7bcbd"/><circle cx="20" cy="18" r="3.6" fill="#b2b7b8"/><circle cx="11" cy="22" r="2.6" fill="#878d8f"/>'),
  water: swatchIc('#5a9bc9', '<path d="M6 13q4-3 8 0t8 0M8 21q4-3 8 0t8 0" stroke="#a9d1ec" stroke-width="1.8" fill="none"/>'),
  fence: `<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M3 16h26" stroke="#c9a46b" stroke-width="3"/><rect x="5" y="11" width="3" height="10" rx="1" fill="#8a6234"/><rect x="14.5" y="11" width="3" height="10" rx="1" fill="#8a6234"/><rect x="24" y="11" width="3" height="10" rx="1" fill="#8a6234"/></svg>`,
  hedge: `<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M4 18C9 12 15 22 20 15s7 2 8 2" stroke="#2f6b2a" stroke-width="7" fill="none" stroke-linecap="round"/></svg>`,
  wall: `<svg viewBox="0 0 32 32" aria-hidden="true"><rect x="3" y="12" width="26" height="9" rx="2" fill="#9b9890"/><path d="M3 16.5h26M10 12v4.5M19 12v4.5M14 16.5V21M24 16.5V21" stroke="#7b7870" stroke-width="1.2"/></svg>`,
  path: `<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M4 24C10 22 12 10 18 9s8 2 10 0" stroke="#d4bd8e" stroke-width="6" fill="none" stroke-linecap="round"/></svg>`,
  shed: `<svg viewBox="0 0 32 32" aria-hidden="true"><rect x="6" y="7" width="20" height="18" rx="2" fill="#5b6470"/><path d="M6 16h20" stroke="#7c8692" stroke-width="1.5"/></svg>`,
  house: `<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M4 9h16v6h8v12H4z" fill="#3b4250"/><path d="M4 18h24M12 9v18" stroke="#565e6c" stroke-width="1.3"/></svg>`
};
const ADD_KINDS = [
  { g: 'Course', items: [['hole', 'Tee and hole'], ['basket', 'Basket']] },
  { g: 'Trees and plants', items: [['tree', 'Tree'], ['pine', 'Pine'], ['shrub', 'Shrub'], ['stump', 'Stump'], ['bushes', 'Bushes']] },
  { g: 'Ground', items: [['grass', 'Grass'], ['meadow', 'Tall grass'], ['mulch', 'Mulch'], ['garden', 'Garden bed'], ['concrete', 'Sidewalk'], ['patio', 'Patio'], ['deck', 'Deck'], ['dirt', 'Dirt'], ['stone', 'Gravel'], ['water', 'Water']] },
  { g: 'Edges and lines', items: [['fence', 'Fence'], ['hedge', 'Hedge'], ['wall', 'Wall'], ['path', 'Path']] },
  { g: 'Buildings', items: [['shed', 'Shed'], ['house', 'House']] }
];
const POINT_KINDS = { tree: ['leafy', 3], pine: ['pine', 2.5], shrub: ['shrub', 1.2], stump: ['stump', 0.45] };
const LINE_KINDS = ['fence', 'hedge', 'wall', 'path'];
const BUILD_KINDS = ['shed', 'house'];
const isOutline = k => !['hole', 'basket'].includes(k) && !POINT_KINDS[k];
function kindLabel(k) { for (const g of ADD_KINDS) for (const [kk, l] of g.items) if (kk === k) return l; return k; }
function newFeature(k, p) {
  const id = 'f' + uid(); const sq = n => [[r2(p.x - n), r2(p.y - n)], [r2(p.x + n), r2(p.y - n)], [r2(p.x + n), r2(p.y + n)], [r2(p.x - n), r2(p.y + n)]];
  if (POINT_KINDS[k]) { const [look, r] = POINT_KINDS[k]; const f = { id, type: 'tree', look, shape: 'circle', cx: p.x, cy: p.y, r }; f.name = lookLabel(f); return f; }
  let f;
  if (LINE_KINDS.includes(k)) f = { id, type: 'line', look: k, ob: false, shape: 'line', pts: [[r2(p.x - 5), p.y], [r2(p.x + 5), p.y]] };
  else if (BUILD_KINDS.includes(k)) f = { id, type: 'building', look: k, ob: false, shape: 'polygon', pts: sq(k === 'house' ? 5 : 1.5) };
  else f = { id, type: 'area', look: k, ob: false, shape: 'polygon', pts: sq(k === 'bushes' || k === 'garden' ? 2 : 3) };
  f.name = lookLabel(f); return f;
}
function openAdd(only) {
  const kinds = only ? ADD_KINDS.map(g => ({ g: g.g, items: g.items.filter(([k]) => k === only) })).filter(g => g.items.length) : ADD_KINDS;
  const grid = () => kinds.map(g => `<h3 class="sheet-sub">${g.g}</h3><div class="add-grid">${g.items.map(([k, l]) => `<button class="add-tile" data-k="${k}">${ADD_ICONS[k] || ''}<span>${esc(l)}</span></button>`).join('')}</div>`).join('');
  const where = k => { const out = isOutline(k); return `<button class="link back" data-back>${IC.left}All items</button><div class="add-pick"><span class="add-big">${ADD_ICONS[k] || ''}</span><h2>Add ${esc(kindLabel(k).toLowerCase())}</h2></div>
<div class="opts"><button class="opt" data-w="${out ? 'walk' : 'here'}"><span class="opt-ic">${out ? IC.walk : IC.pin}</span><span class="grow"><b>${out ? 'Walk around it' : 'Where I\'m standing'}</b><span>${out ? 'Stand on each corner in turn and tap Add corner. Best for beds, fences and paths.' : 'Stand on the spot. Your phone takes a few seconds to get a steady fix.'}</span></span></button>
<button class="opt" data-w="map"><span class="opt-ic">${IC.map}</span><span class="grow"><b>On the map</b><span>${out ? 'Drops a small shape in the middle of the map. Drag its corners to fit.' : 'Drops it in the middle of the map. Drag it into place.'}</span></span></button></div>`; };
  openSheet(`<div id="addBody"></div>`, el => {
    const body = el.querySelector('#addBody'); let kind = only || null;
    const showGrid = () => { kind = null; body.innerHTML = `<h2>Add to the course</h2>${grid()}`; };
    if (only) body.innerHTML = where(only); else showGrid();
    el.addEventListener('click', ev => {
      const t = ev.target.closest('.add-tile'); if (t) { kind = t.dataset.k; body.innerHTML = where(kind); return; }
      if (ev.target.closest('[data-back]')) { showGrid(); return; }
      const w = ev.target.closest('[data-w]'); if (w && kind) { const k = kind; closeSheet(); addThing(k, w.dataset.w); }
    });
  }, null, 'tall');
}
function nearestBasket(c, p) { let best = c.baskets[0], bd = Infinity; c.baskets.forEach(b => { const d = Math.abs(dist(b, p) - 25); if (d < bd) { bd = d; best = b; } }); return best; }
function commonPar(c) { const n = {}; c.holes.forEach(h => { n[h.par] = (n[h.par] || 0) + 1; }); const top = Object.entries(n).sort((a, b) => b[1] - a[1])[0]; return top ? +top[0] : 2; }
async function addThing(k, where) {
  const e = ED(); const c = e.work; if (!editMap) return;
  if (where === 'walk') return startTrace(k);
  let p;
  if (where === 'here') { p = await getFix(); if (!p) return; } else p = viewCenter();
  snapshot();
  if (k === 'hole') {
    if (!c.baskets.length) { toast('Add a basket first.'); e.undo.pop(); return; }
    const b = nearestBasket(c, p); c.holes.push({ id: 'h' + uid(), tee: { x: p.x, y: p.y }, basket: b.id, par: commonPar(c), mandos: [], note: '' }); changed(); select({ k: 'hole', i: c.holes.length - 1 }, 'holes');
  } else if (k === 'basket') {
    const used = new Set(c.baskets.map(b => b.id)); let n = 0, id; do { id = String.fromCharCode(65 + n); n++; } while (used.has(id) && n < 26); if (used.has(id)) id = 'b' + uid();
    c.baskets.push({ id, name: 'Basket ' + id, x: p.x, y: p.y }); changed(); select({ k: 'basket', id }, 'holes');
  } else { const f = newFeature(k, p); c.features.push(f); changed(); select({ k: 'feat', id: f.id }, 'map'); }
  haptic(15); toast(where === 'here' ? 'Added where you are standing. Save when you\'re done.' : 'Added. Drag it into place, then save.');
}
async function startTrace(k, existing) {
  const e = ED(); const c = e.work; const p = await getFix(2); if (!p) return;
  const before = JSON.stringify(c); snapshot(); let f = existing;
  if (!f) { f = newFeature(k, p); c.features.push(f); }
  f.pts = [[p.x, p.y]]; e.trace = { id: f.id, closed: f.shape === 'polygon', before };
  changed(); select({ k: 'feat', id: f.id }, 'map'); toast('First corner set. Walk to the next one.');
}
// A steady position: averages a few seconds of GPS, weighting the more accurate readings.
let fixBusy = false;
async function getFix(secs = 3) {
  if (fixBusy) return null; fixBusy = true; let ov = null;
  try {
    if (!Loc.on) await Loc.start();
    if (!Loc.on) return null;
    ov = fixOverlay(); const t0 = performance.now();
    while (!Loc.pos && Loc.on && performance.now() - t0 < 15000) await sleep(200);
    if (!Loc.pos) { toast(Loc.err || 'No GPS fix yet. Step out from under the trees and try again.'); return null; }
    const samples = []; const t1 = performance.now(), T1 = secs * 1000;
    while (performance.now() - t1 < T1) { const q = Loc.pos; if (q) samples.push({ x: q.x, y: q.y, a: Math.max(Loc.acc || 5, 1) }); ov.prog((performance.now() - t1) / T1); await sleep(200); }
    let W = 0, X = 0, Y = 0; samples.forEach(s => { const w = 1 / (s.a * s.a); W += w; X += s.x * w; Y += s.y * w; });
    const p = { x: r2(X / W), y: r2(Y / W) }; const acc = Math.min(...samples.map(s => s.a));
    if (Math.abs(p.x) > 400 || Math.abs(p.y) > 400) { toast('You look to be away from the course, so nothing was placed.'); return null; }
    if (acc > 8) setTimeout(() => toast(`GPS is about ±${fd(acc)} right now. Drag it if it's a little off.`), 1800);
    return p;
  } finally { fixBusy = false; if (ov) ov.done(); }
}
function fixOverlay() {
  const el = document.createElement('div'); el.className = 'fix-ov glass'; el.setAttribute('role', 'status');
  el.innerHTML = `<svg viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="18" r="15" class="fx-bg"/><circle cx="18" cy="18" r="15" class="fx-fg" pathLength="100" stroke-dasharray="0 100"/></svg><span><b>Hold still</b>Getting a steady GPS fix…</span>`;
  document.body.appendChild(el); requestAnimationFrame(() => el.classList.add('in'));
  const fg = el.querySelector('.fx-fg');
  return { prog: f => fg.setAttribute('stroke-dasharray', `${Math.round(Math.min(1, f) * 100)} 100`), done: () => { el.classList.remove('in'); setTimeout(() => el.remove(), 250); } };
}
function viewCenter() { const m = editMap; const cx = m.cam.x + m.cam.w / 2, cy = m.cam.y + m.cam.h / 2; const w = m.toWorldRoot({ x: cx, y: cy }); return { x: r2(w.x), y: r2(-w.y) }; }
async function editSave() {
  const e = ED(); if (!e.dirty) return;
  // A big change to a layout (holes added or removed, or much longer or shorter) can start a fresh leaderboard. Small tweaks never ask.
  for (const L of e.work.layouts) {
    const O = S.course.layouts.find(x => x.id === L.id); if (!O || (O.rev || 1) !== (L.rev || 1)) continue;
    const a = layoutLen(S.course, O), b = layoutLen(e.work, L);
    if (O.holes.length !== L.holes.length || (a > 0 && Math.abs(b - a) / a > 0.2)) {
      const ans = await ask(`Big change to ${L.name}`, `${O.holes.length !== L.holes.length ? `It went from ${plural(O.holes.length, 'hole')} to ${L.holes.length}.` : `It's now ${fd(b)} long, was ${fd(a)}.`} Keep comparing scores with earlier rounds, or start its leaderboard fresh? Old rounds stay in everyone's history either way.`,
        [{ label: 'Keep scores together', cls: 'pri', v: 'keep' }, { label: 'Start a fresh leaderboard', v: 'fresh' }, { label: 'Cancel', v: null }]);
      if (!ans) return; if (ans === 'fresh') { L.rev = (L.rev || 1) + 1; L.revAt = Date.now(); }
    }
  }
  const body = clone(e.work); body.updatedAt = Date.now();
  if (S.defaultCourse && JSON.stringify(body.features) !== JSON.stringify(S.defaultCourse.features)) body.shapesEdited = true; else delete body.shapesEdited;
  Store.write('course', 'main', body); S.course = migrate(body); e.dirty = false; e.undo = []; e.remote = false; const n = $('#remoteNote'); if (n) n.hidden = true; paintSavebar(); paintPanel(); haptic(15); toast('Course saved.');
}
async function leaveEdit() {
  const e = ED(); if (!e || !e.dirty) { S.edit = null; return true; }
  const ans = await ask('Save your course changes?', 'You have changes that aren\'t saved yet.', [{ label: 'Save changes', cls: 'pri', v: 'save' }, { label: 'Discard changes', cls: 'danger', v: 'drop' }, { label: 'Keep editing', v: null }]);
  if (ans === 'save') { await editSave(); if (S.edit && S.edit.dirty) return false; S.edit = null; return true; } if (ans === 'drop') { S.edit = null; return true; } return false;
}
async function setTeePhoto(file) {
  const e = ED(); if (!e || !e.sel || e.sel.k !== 'hole') return; const i = e.sel.i;
  let url; try { url = await compressImage(file); } catch (x) { toast('That photo couldn\'t be read. Try a JPEG or PNG.'); return; }
  const id = 'p' + uid(); await Store.putPhoto(id, url);
  const hh = e.work.holes[i]; if (!hh) return; snapshot(); hh.teePhoto = id; changed(); paintPanel(); toast('Tee photo added. Save when you\'re done.');
}
async function placeHere(target) {
  const e = ED(); const p = await getFix(); if (!p || !S.edit) return; const c = e.work; snapshot();
  const [k, a] = target.split(':');
  if (k === 'addv') { const f = c.features.find(z => z.id === a); if (!f || !f.pts) return; const closed = f.shape === 'polygon'; const L = f.pts.map(q => ({ x: q[0], y: q[1] })); if (closed) L.push(L[0]); const sg = nearSeg(L, p); let at = sg.i + 1; if (!closed && f.pts.length > 1) { if (sg.i === 0 && sg.t === 0) at = 0; else if (sg.i === L.length - 2 && sg.t === 1) at = f.pts.length; } f.pts.splice(at, 0, [p.x, p.y]); e.vtx = at; }
  else dragTo(target, p);
  changed(); editMap.draw(); paintPanel(); haptic(15); toast('Placed where you are standing. Save when you\'re done.');
}
function openTape(target) {
  const e = ED(); const c = e.work; const anchors = [];
  c.features.filter(f => f.type === 'building' || (f.type === 'line' && f.look !== 'path')).forEach(f => { let k2 = 0; (f.pts || []).forEach(p => { if (anchors.some(a => Math.hypot(a.x - p[0], a.y - p[1]) < 2.5)) return; k2++; anchors.push({ n: anchors.length + 1, x: p[0], y: p[1], name: `${f.name || 'Point'} corner ${k2}` }); }); });
  if (anchors.length < 2) { toast('Add a building or fence first to measure from.'); return; }
  const [k, a] = target.split(':'); const what = k === 'tee' ? `the tee for hole ${+a + 1}` : (c.baskets.find(b => b.id === a) || {}).name || 'the basket';
  let cands = []; const opts = anchors.map(p => `<option value="${p.n}">${p.n} · ${esc(p.name)}</option>`).join('');
  openSheet(`<h2>Measure ${esc(what)}</h2><p class="muted small">Pick two numbered corners, run a tape from each to the spot, and enter both distances. Measure along level ground if you can.</p><div class="mapbox tape-map" id="tapeMap"></div>
<div class="row gap" style="margin-top:10px"><select id="ta" aria-label="First corner">${opts}</select><input type="number" id="da" min="0" step="0.5" inputmode="decimal" placeholder="${unit()}" aria-label="Distance from first corner" class="num-in"></div>
<div class="row gap" style="margin-top:8px"><select id="tb" aria-label="Second corner">${opts}</select><input type="number" id="db" min="0" step="0.5" inputmode="decimal" placeholder="${unit()}" aria-label="Distance from second corner" class="num-in"></div>
<p class="fine" id="tmsg">Enter both distances to see where they meet.</p><div class="row gap" id="tuse"></div>`, el => {
    el.querySelector('#tb').value = String(Math.min(2, anchors.length));
    const m = new MapView(el.querySelector('#tapeMap'), { ctx, ill: illFor(() => c), label: 'Measuring corners', draw: mv => drawScene(mv, Object.assign({}, c, { holes: [] }), { edit: true, allBaskets: true, basketNames: true, featLabels: 'none', extra: (mv2, k2) => anchors.map(p => `<g transform="${up(mv2, p.x, p.y)}"><circle class="anc" r="${9 * k2}" style="stroke-width:${1.5 * k2}"/><text class="anct" font-size="${10 * k2}" text-anchor="middle" dominant-baseline="central">${p.n}</text></g>`).join('') + cands.map((p, i) => `<g transform="${up(mv2, p.x, p.y)}"><circle class="cand" r="${14 * k2}" style="stroke-width:${3 * k2}"/><text class="candt" font-size="${12 * k2}" text-anchor="middle" dominant-baseline="central">${String.fromCharCode(65 + i)}</text></g>`).join('') }) });
    sheetMap = m; maps.push(m); requestAnimationFrame(() => m.fit(0, coursePts(c), 16));
    const calc = () => {
      const A = anchors[+el.querySelector('#ta').value - 1], B = anchors[+el.querySelector('#tb').value - 1]; const toM = v => unit() === 'm' ? v : v / FT;
      const ra = toM(parseFloat(el.querySelector('#da').value)), rb = toM(parseFloat(el.querySelector('#db').value)); cands = []; const msg = el.querySelector('#tmsg'); const use = el.querySelector('#tuse');
      if (A && B && A !== B && ra > 0 && rb > 0) { const dd = Math.hypot(B.x - A.x, B.y - A.y); if (dd > ra + rb || dd < Math.abs(ra - rb) || dd === 0) msg.textContent = 'Those two distances can\'t meet. Check the numbers and the corners.'; else { const aa = (ra * ra - rb * rb + dd * dd) / (2 * dd), hh = Math.sqrt(Math.max(ra * ra - aa * aa, 0)); const mx = A.x + aa * (B.x - A.x) / dd, my = A.y + aa * (B.y - A.y) / dd; cands = [{ x: mx + hh * (B.y - A.y) / dd, y: my - hh * (B.x - A.x) / dd }, { x: mx - hh * (B.y - A.y) / dd, y: my + hh * (B.x - A.x) / dd }]; msg.textContent = 'They meet at two spots, A and B. Use the one that matches.'; } }
      else msg.textContent = A === B ? 'Pick two different corners.' : 'Enter both distances to see where they meet.';
      const html = cands.map((p, i) => `<button class="btn pri" data-use="${i}">Use spot ${String.fromCharCode(65 + i)}</button>`).join(''); if (use.dataset.h !== html) { use.innerHTML = html; use.dataset.h = html; } m.draw();
    };
    el.addEventListener('input', calc);
    el.addEventListener('click', ev => { const u = ev.target.closest('[data-use]'); if (!u) return; const p = cands[+u.dataset.use]; snapshot(); dragTo(target, p); changed(); closeSheet(); editMap.draw(); paintPanel(); toast('Placed. Save when you\'re done.'); });
  });
}
async function backup() {
  const ids = new Set(); (S.course ? S.course.holes : []).forEach(h => h.teePhoto && ids.add(h.teePhoto)); S.comments.forEach(c => (c.photos || []).forEach(id => ids.add(id)));
  const photos = {}; for (const id of ids) { const v = await Store.getPhoto(id).catch(() => null); if (v) photos[id] = v; }
  const data = { app: 'backyard-disc-golf', version: 4, exportedAt: new Date().toISOString(), course: S.course, players: S.players, rounds: S.rounds, comments: S.comments, photos };
  const url = URL.createObjectURL(new Blob([JSON.stringify(data)], { type: 'application/json' }));
  const a = document.createElement('a'); a.href = url; a.download = `disc-golf-backup-${new Date().toISOString().slice(0, 10)}.json`; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 2000);
}
async function restore(file) {
  try {
    const d = JSON.parse(await file.text()); if (!d || !d.course) throw new Error('bad');
    const ok = await ask('Restore this backup?', `It has ${plural((d.rounds || []).length, 'round')} and ${plural((d.players || []).length, 'player')}. The course is replaced, and players and rounds are added.`, [{ label: 'Restore', cls: 'pri', v: true }, { label: 'Cancel', v: false }]); if (!ok) return;
    Store.write('course', 'main', migrate(d.course)); (d.players || []).forEach(p => Store.write('players', p.id, p)); (d.rounds || []).forEach(r => Store.write('rounds', r.id, r)); (d.comments || []).forEach(c => Store.write('comments', c.id, c)); Object.entries(d.photos || {}).forEach(([id, v]) => Store.putPhoto(id, v));
    S.edit = null; toast('Backup restored.'); go('home');
  } catch (e) { toast('That file isn\'t a backup from this app.'); }
}

/* ================= actions ================= */
const ACT = {
  start: () => openStart(),
  resume: a => { const r = S.rounds.find(x => x.id === a.dataset.id) || S.active; if (r) { S.active = clone(r); if (r.layout && S.course && S.course.layouts.some(l => l.id === r.layout)) relink(S.course, r.layout); S.holeIdx = resumeIdx(r); go('round'); } },
  undraft: () => { if (!S.course) return; const c = clone(S.course); c.draft = false; c.updatedAt = Date.now(); Store.write('course', 'main', c); S.course.draft = false; render(); },
  'seed-fresh': () => { if (!S.defaultCourse) return; ls.set('dg.owner', Store.courseId); Store.write('course', 'main', Object.assign(clone(S.defaultCourse), { updatedAt: Date.now() })); toast('Shared course set up. Share the invite from Edit > Settings.'); },
  'lock-new': () => { const c = newCode(); ls.set('dg.owner', c); openWithCode(c); },
  'lock-other': () => { ls.set('dg.course', null); location.href = location.pathname + '#home'; },
  invite: () => shareInvite(), 'invite-copy': async () => { try { await navigator.clipboard.writeText(inviteLink()); toast('Invite link copied.'); } catch (e) { shareInvite(); } },
  seed: () => { const loc = Store.localSnapshot(); const c = (loc && loc.course) || S.defaultCourse; if (!c) return; Store.write('course', 'main', Object.assign(clone(c), { updatedAt: Date.now() })); if (loc) { Object.values(loc.players || {}).forEach(p => Store.write('players', p.id, p)); Object.values(loc.rounds || {}).forEach(r => Store.write('rounds', r.id, r)); Object.values(loc.comments || {}).forEach(c => Store.write('comments', c.id, c)); } toast('Shared course set up. Share the invite from Edit > Settings.'); },
  fullmap: () => go('map'), back: () => go(S.lastTab || 'home'),
  'map-reset': () => { const m = maps.filter(x => x !== sheetMap).pop(); if (m) m.reset(); },
  locate: () => { if (Loc.on && Loc.pos) { const m = maps.filter(x => x !== sheetMap).pop(); if (m && m.lastFit) { m.fit(m.lastFit.rot, [...m.lastFit.pts, Loc.pos], m.lastFit.pad, true); return; } } Loc.toggle(); },
  layers: () => openLayers(),
  preview: a => { S.previewIdx = +a.dataset.i; go('hole'); },
  pv: a => { S.previewIdx = Math.min(Math.max(S.previewIdx + (+a.dataset.d), 0), S.course.holes.length - 1); paintPreview(true); pvMap.draw(); },
  openround: a => { S.rEdit = null;  const r = S.rounds.find(x => x.id === a.dataset.id); if (!r) return; if (r.status === 'active') return ACT.resume(a); S.sumId = r.id; S.focusComment = a.dataset.focus === '1'; go('summary'); },
  install: () => openInstall(), 'install-hide': () => { ls.set('dg.installHide', true); render(); toast('You can still find this under Players.'); },
  'install-now': async () => { if (!installEvt) return; closeSheet(); installEvt.prompt(); try { await installEvt.userChoice; } catch (e) { /* ignore */ } installEvt = null; },
  'copy-link': async () => { try { await navigator.clipboard.writeText(S.cloud && Store.courseId ? inviteLink() : location.href); toast('Link copied. Paste it into Safari or Chrome.'); } catch (e) { toast('Press and hold the address to copy it.'); } },
  whoami: () => askName(true), lightbox: a => openLightbox(a.dataset.id), logo: () => openLightbox(null, 'icons/logo.jpg'), wedding: () => openLightbox(null, 'img/wedding.jpg', WED_ALT),
  playsinfo: () => toast('Plays like uses the PDGA rule: add 3 ft for every foot the basket sits above you, take off 3 ft for every foot below.'),
  'pend-del': a => { const l = S.pend[a.dataset.k] || []; S.pend[a.dataset.k] = l.filter(p => p.id !== a.dataset.id); render(); },
  'e-teephoto-del': () => { const e = ED(); const hh = e.work.holes[e.sel.i]; if (!hh || !hh.teePhoto) return; snapshot(); delete hh.teePhoto; changed(); paintPanel(); }, setme: a => { S.me = a.dataset.id; ls.set('dg.me', a.dataset.id); toast('Saved. This phone is yours now.'); render(); },
  'p-rename': a => renamePlayer(a.dataset.id), feedmore: () => { S.feedN = (S.feedN || 20) + 20; render(); },
  'cm-del': async a => { const ok = await ask('Delete this?', '', [{ label: 'Delete', cls: 'danger', v: true }, { label: 'Keep it', v: false }]); if (!ok) return; const cm = S.comments.find(c => c.id === a.dataset.id); (cm && cm.photos || []).forEach(id => Store.removePhoto(id)); Store.remove('comments', a.dataset.id); S.comments = S.comments.filter(c => c.id !== a.dataset.id); render(); },
  'round-close': () => { flushActive(); wake(false); go('home'); },
  setsc: a => setScore(a.dataset.p, +a.dataset.v),
  join: a => { const r = S.rounds.find(x => x.id === a.dataset.id); if (!r) return; const me = meId(); if (!me) { askName(true); return; }
    if (!r.players.includes(me)) { r.players.push(me); r.names = Object.assign({}, r.names, { [me]: pname(me) }); r.scores[me] = r.holes.map(() => null); r.updatedAt = Date.now(); Store.write('rounds', r.id, r); }
    ACT.resume(a); toast("You're on the card."); },
  'stale-discard': async a => { const r = S.rounds.find(x => x.id === a.dataset.id); if (!r) return; const ok = await ask('Discard this round?', `The unfinished round from ${fmtDate(r.startedAt)} and its scores will be deleted.`, [{ label: 'Discard round', cls: 'danger', v: true }, { label: 'Keep it', v: false }]); if (!ok) return; Store.remove('rounds', r.id); S.rounds = S.rounds.filter(x => x.id !== r.id); render(); toast('Round discarded.'); },
  'stale-finish': a => { const r = S.rounds.find(x => x.id === a.dataset.id); if (!r) return; r.status = 'done'; r.finishedAt = Date.now(); r.updatedAt = Date.now(); Store.write('rounds', r.id, r); S.sumId = r.id; go('summary'); }, 'share-img': a => shareRoundImage(a.dataset.id), help: () => openHelp(), 'guide-hide': () => { ls.set('dg.guideHide', true); const g = $('.guide'); if (g) { g.classList.add('bye'); setTimeout(render, 260); } else render(); },
  'round-menu': () => roundMenu(),
  hole: a => { if (a.dataset.d === 'finish') return finishRound(); changeHole(+a.dataset.d); },
  goto: a => { const j = +a.dataset.i; const d = j - S.holeIdx; if (d) { S.holeIdx = j; haptic(6); paintHole(true, d > 0 ? 1 : -1); updateRound(); maps.forEach(m => m.drawMe()); } },
  sc: a => scoreTap(a.dataset.p, +a.dataset.d), pick: a => openPicker(a.dataset.p),
  'sum-close': async () => { const f = $('form.composer'); if (composerHas(f) && await sendComposer(f, true)) toast('Comment posted.'); S.rEdit = null; go(S.lastTab || 'home'); },
  'r-edit': () => { const r = S.rounds.find(x => x.id === S.sumId); if (!r) return; S.rEdit = r.id; render(); const sc = $('.card.scroll.editing'); if (sc) sc.scrollIntoView({ block: 'center', behavior: 'smooth' }); },
  'r-editdone': () => { S.rEdit = null; render(); toast('Scores saved.'); },
  'r-pick': a => { const r = S.rounds.find(x => x.id === S.sumId); if (!r) return; openPicker(a.dataset.p, r, +a.dataset.i, () => { r.editedAt = Date.now(); Store.write('rounds', r.id, r); render(); }); },
  'e-clear': () => clearTestData(), 'e-forgetme': () => resetThisPhone(), backround: () => go('round'),
  share: a => { const r = S.rounds.find(x => x.id === a.dataset.id); if (!r || !navigator.share) return; const tt = totals(r).sort((x, y) => x.tot - y.tot); navigator.share({ title: r.course || 'Disc golf round', text: `${r.course || 'Disc golf'} · ${fmtDate(r.startedAt)}\n` + tt.map(t => `${pname(t.pid, r)}: ${t.tot} (${relTxt(t.rel)})`).join('\n') }).catch(() => {}); },
  delround: async a => { const ok = await ask('Delete this round?', 'Its scores will be gone for good, and ratings will update.', [{ label: 'Delete round', cls: 'danger', v: true }, { label: 'Keep it', v: false }]); if (ok) { Store.remove('rounds', a.dataset.id); S.rounds = S.rounds.filter(r => r.id !== a.dataset.id); go(S.lastTab || 'club'); toast('Round deleted.'); } },
  statp: a => { S.statsPid = a.dataset.id; render(); }, players: () => managePlayers(),
  backup: () => backup(),
  'e-tab': a => { const e = ED(); if (e.trace) return; e.tab = a.dataset.t; e.sel = null; e.vtx = null; e.selBend = null; $$('.segbar [data-t]').forEach(b => b.setAttribute('aria-selected', b.dataset.t === e.tab)); editMap.draw(); paintPanel(); },
  'e-desel': () => { const e = ED(); const wasHole = e.sel && e.sel.k === 'hole'; e.sel = null; e.vtx = null; e.selMando = null; e.selBend = null; editMap.draw(); paintPanel(); if (wasHole) fitCourse(); },
  'e-add': () => { if (ED().trace) return; openAdd(); },
  'e-lay': a => { const e = ED(); if (e.trace) return; relink(e.work, a.dataset.id); e.sel = null; e.vtx = null; editMap.draw(); paintPanel(); fitCourse(); },
  'e-laynew': () => layoutNameSheet('New layout', '', name => { const e = ED(); const L = curLayout(e.work); snapshot(); const nl = { id: 'l' + uid(), name, rev: 1, holes: clone(L.holes), baskets: clone(L.baskets) }; e.work.layouts.push(nl); relink(e.work, nl.id); changed(); editMap.draw(); paintPanel(); toast(`${name} starts as a copy of ${L.name}. Move tees, baskets or pars, then save.`); }, `Starts as a copy of ${curLayout(ED().work).name}. The drawn map is shared; tees, baskets, pars and the leaderboard are its own.`),
  'e-layren': () => { const L = curLayout(ED().work); layoutNameSheet('Rename layout', L.name, name => { snapshot(); L.name = name; changed(); paintPanel(); }); },
  'e-laycur': () => { const e = ED(); snapshot(); e.work.currentLayout = e.work._lay; changed(); paintPanel(); toast(`Once saved, everyone's app opens on ${curLayout(e.work).name}.`); },
  'e-layfresh': async () => { const e = ED(); const L = curLayout(e.work); const ok = await ask(`Fresh leaderboard for ${L.name}?`, 'Use this after a big redesign. Old rounds stay in history but stop counting toward this layout\'s leaderboard, ratings and averages. Small tweaks like nudging a basket don\'t need it.', [{ label: 'Start fresh when I save', cls: 'pri', v: true }, { label: 'Cancel', v: false }]); if (!ok) return; snapshot(); L.rev = (L.rev || 1) + 1; L.revAt = Date.now(); changed(); paintPanel(); },
  'e-laydel': async () => { const e = ED(); const L = curLayout(e.work); if (e.work.layouts.length < 2) return; const ok = await ask(`Delete the ${L.name} layout?`, 'Its tees, baskets and pars go. Rounds played on it stay in history.', [{ label: 'Delete layout', cls: 'danger', v: true }, { label: 'Keep it', v: false }]); if (!ok) return; snapshot(); e.work.layouts = e.work.layouts.filter(x => x.id !== L.id); if (e.work.currentLayout === L.id) e.work.currentLayout = e.work.layouts[0].id; relink(e.work, e.work.layouts[0].id); e.sel = null; changed(); editMap.draw(); paintPanel(); },
  layview: a => { setLayout(a.dataset.id); render(); },
  'e-share': a => {
    const e = ED(); const c = e.work; const i = e.sel.i, j = +a.dataset.j; const hi = c.holes[i], hj = c.holes[j]; if (!hi || !hj) return; snapshot();
    const tidy = g => { if (!g) return; const left = c.holes.filter(h => h.teeGroup === g); if (left.length < 2) left.forEach(h => delete h.teeGroup); };
    if (hi.teeGroup && hi.teeGroup === hj.teeGroup) { // unlink: give this hole its own pad a couple of metres to the side
      const g = hi.teeGroup; delete hi.teeGroup; const b = basketOf(c, hi); const L = b ? dist(hi.tee, b) || 1 : 1; const ux = b ? (b.x - hi.tee.x) / L : 1, uy = b ? (b.y - hi.tee.y) / L : 0;
      hi.tee = { x: r2(hi.tee.x - uy * 2), y: r2(hi.tee.y + ux * 2) }; tidy(g); toast(`Hole ${i + 1} has its own tee now. Drag it into place.`);
    } else { const old = hi.teeGroup; const g = hj.teeGroup || ('t' + uid()); hj.teeGroup = g; hi.teeGroup = g; hi.tee = { x: hj.tee.x, y: hj.tee.y }; tidy(old); toast(`Holes ${i + 1} and ${j + 1} now share a tee.`); }
    changed(); editMap.draw(); paintPanel();
  },
  'e-bend-add': () => { const e = ED(); const c = e.work; const hh = c.holes[e.sel.i]; const L = holeLine(c, hh); if (L.length < 2) return; let bi = 0, bl = -1; for (let j = 1; j < L.length; j++) { const d = dist(L[j - 1], L[j]); if (d > bl) { bl = d; bi = j - 1; } } const p = L[bi], q = L[bi + 1]; const ux = (q.x - p.x) / (bl || 1), uy = (q.y - p.y) / (bl || 1); const off = Math.min(4, bl * 0.18); snapshot(); hh.path = hh.path || []; hh.path.splice(bi, 0, { x: r2((p.x + q.x) / 2 - uy * off), y: r2((p.y + q.y) / 2 + ux * off) }); e.selBend = bi; changed(); editMap.draw(); paintPanel(); },
  'e-bend-del': () => { const e = ED(); const hh = e.work.holes[e.sel.i]; if (!hh.path || e.selBend == null) return; snapshot(); hh.path.splice(e.selBend, 1); if (!hh.path.length) delete hh.path; e.selBend = null; changed(); editMap.draw(); paintPanel(); },
  'e-bend-clear': () => { const e = ED(); const hh = e.work.holes[e.sel.i]; if (!hh.path) return; snapshot(); delete hh.path; e.selBend = null; changed(); editMap.draw(); paintPanel(); },
  'e-parall': a => { const e = ED(); const c = e.work; if (!c.holes.length) return; const pars = [...new Set(c.holes.map(h => h.par))]; const base = pars.length === 1 ? pars[0] : commonPar(c); const v = Math.min(Math.max(base + (+a.dataset.d), 2), 6); snapshot(); c.holes.forEach(h => { h.par = v; }); changed(); paintPanel(); },
  'e-tr-add': async () => { const e = ED(); if (!e.trace) return; const p = await getFix(2); if (!p || !e.trace) return; const f = e.work.features.find(x => x.id === e.trace.id); if (!f) return; snapshot(); f.pts.push([p.x, p.y]); changed(); editMap.draw(); paintPanel(); haptic(15); },
  'e-tr-undo': () => { const e = ED(); const f = e.trace && e.work.features.find(x => x.id === e.trace.id); if (!f || f.pts.length < 2) return; snapshot(); f.pts.pop(); changed(); editMap.draw(); paintPanel(); },
  'e-tr-done': () => { const e = ED(); const id = e.trace.id; e.trace = null; changed(); select({ k: 'feat', id }, 'map'); toast('Outline done. Drag any corner to tidy it up.'); },
  'e-tr-cancel': () => { const e = ED(); if (!e.trace) return; e.work = relink(JSON.parse(e.trace.before)); e.trace = null; e.sel = null; editMap.draw(); paintPanel(); },
  'e-retrace': () => { const e = ED(); const f = e.work.features.find(x => x.id === e.sel.id); if (f) startTrace(null, f); },
  'e-selhole': a => select({ k: 'hole', i: +a.dataset.i }, 'holes', true), 'e-selbsk': a => select({ k: 'basket', id: a.dataset.id }, 'holes'), 'e-selfeat': a => select({ k: 'feat', id: a.dataset.id }, 'map'),
  'e-undo': () => { const e = ED(); if (!e.undo.length) return; e.work = relink(JSON.parse(e.undo.pop())); e.dirty = true; if (e.sel && e.sel.k === 'hole' && !e.work.holes[e.sel.i]) e.sel = null; if (e.sel && e.sel.k === 'feat' && !e.work.features.find(f => f.id === e.sel.id)) e.sel = null; if (e.trace && !e.work.features.find(f => f.id === e.trace.id)) e.trace = null; e.vtx = null; e.selBend = null; editMap.draw(); paintPanel(); paintSavebar(); },
  'e-save': () => editSave(),
  'e-align': () => { const e = ED(); setAlign(!e.align); e.sel = null; editMap.draw(); paintPanel(); },
  'e-rot': a => { snapshot(); rotateAll(+a.dataset.d); changed(); editMap.draw(); },
  'e-here': a => placeHere(a.dataset.t),
  'e-par': a => { const e = ED(); snapshot(); const h = e.work.holes[e.sel.i]; h.par = Math.min(Math.max(h.par + (+a.dataset.d), 2), 6); changed(); paintPanel(); },
  'e-hb': a => { const e = ED(); snapshot(); e.work.holes[e.sel.i].basket = a.dataset.id; changed(); editMap.draw(); paintPanel(); },
  'e-madd': () => { const e = ED(); snapshot(); const h = e.work.holes[e.sel.i]; const b = basketOf(e.work, h); const m = b ? { x: r2((h.tee.x + b.x) / 2), y: r2((h.tee.y + b.y) / 2) } : { x: h.tee.x + 3, y: h.tee.y + 3 }; h.mandos.push(Object.assign(m, { side: 'left' })); e.selMando = { i: e.sel.i, j: h.mandos.length - 1 }; changed(); editMap.draw(); paintPanel(); },
  'e-mside': a => { const e = ED(); snapshot(); e.work.holes[e.sel.i].mandos[+a.dataset.j].side = a.dataset.v; changed(); editMap.draw(); paintPanel(); },
  'e-mdel': a => { const e = ED(); snapshot(); e.work.holes[e.sel.i].mandos.splice(+a.dataset.j, 1); e.selMando = null; changed(); editMap.draw(); paintPanel(); },
  'e-move': a => { const e = ED(); const i = e.sel.i, j = i + (+a.dataset.d); if (j < 0 || j >= e.work.holes.length) return; snapshot(); const hs = e.work.holes; [hs[i], hs[j]] = [hs[j], hs[i]]; e.sel.i = j; changed(); editMap.draw(); paintPanel(); },
  'e-delhole': async () => { const e = ED(); const i = e.sel.i; const ok = await ask(`Delete hole ${i + 1}?`, 'Holes after it move up one number. Old rounds keep their scores.', [{ label: 'Delete hole', cls: 'danger', v: true }, { label: 'Keep it', v: false }]); if (!ok) return; snapshot(); e.work.holes.splice(i, 1); e.sel = null; changed(); editMap.draw(); paintPanel(); },
  'e-addhole': () => openAdd('hole'),
  'e-addbsk': () => openAdd('basket'),
  'e-delbsk': () => { const e = ED(); snapshot(); { const i = e.work.baskets.findIndex(b => b.id === e.sel.id); if (i >= 0) e.work.baskets.splice(i, 1); } e.sel = null; changed(); editMap.draw(); paintPanel(); },
  'e-tape': a => openTape(a.dataset.t),
  'e-look': a => { const e = ED(); const f = e.work.features.find(x => x.id === e.sel.id); if (!f || f.look === a.dataset.v) return; snapshot(); const old = lookLabel(f); f.look = a.dataset.v; if (!f.name || f.name === old) f.name = lookLabel(f); if (f.type === 'line') delete f.w; changed(); editMap.draw(); paintPanel(); },
  'e-fob': () => { const e = ED(); const f = e.work.features.find(x => x.id === e.sel.id); if (!f) return; snapshot(); f.ob = !f.ob; changed(); editMap.draw(); paintPanel(); },
  'e-vdel': () => { const e = ED(); const f = e.work.features.find(x => x.id === e.sel.id); if (!f || e.vtx == null) return; snapshot(); f.pts.splice(e.vtx, 1); e.vtx = null; changed(); editMap.draw(); paintPanel(); },
  'e-fdel': async () => { const e = ED(); const f = e.work.features.find(x => x.id === e.sel.id); const ok = await ask(`Delete ${f.name || 'this shape'}?`, '', [{ label: 'Delete shape', cls: 'danger', v: true }, { label: 'Keep it', v: false }]); if (!ok) return; snapshot(); e.work.features = e.work.features.filter(x => x.id !== f.id); e.sel = null; changed(); editMap.draw(); paintPanel(); },
  'e-units': a => { const e = ED(); snapshot(); e.work.units = a.dataset.v; changed(); editMap.draw(); paintPanel(); },
  'e-draft': a => { const e = ED(); snapshot(); e.work.draft = a.dataset.v === '1'; changed(); paintPanel(); },
  'e-resetmap': async () => { const ok = await ask('Reset the shapes?', 'Shapes go back to the first tracing. Tees and baskets stay. You can undo before saving.', [{ label: 'Reset shapes', cls: 'danger', v: true }, { label: 'Cancel', v: false }]); if (!ok || !S.defaultCourse) return; const e = ED(); snapshot(); e.work.features = clone(S.defaultCourse.features); e.work.mapVersion = S.defaultCourse.mapVersion; delete e.work.shapesEdited; e.sel = null; changed(); editMap.draw(); paintPanel(); }
};
document.addEventListener('click', e => { const a = e.target.closest('[data-act]'); if (!a || a.disabled) return; const f = ACT[a.dataset.act]; if (f) { e.preventDefault(); f(a, e); } });
document.addEventListener('input', ev => {
  const t = ev.target.closest('[data-in]'); if (!t || !S.edit) return; const e = ED(); const c = e.work; const k = t.dataset.in;
  if (!e._typing) { snapshot(); e._typing = true; }
  if (k === 'hnote') c.holes[e.sel.i].note = t.value.slice(0, 500);
  else if (k === 'bname') { const b = c.baskets.find(x => x.id === e.sel.id); if (b) b.name = t.value.slice(0, 24); }
  else if (k === 'fname') { const f = c.features.find(x => x.id === e.sel.id); if (f) f.name = t.value.slice(0, 30); }
  else if (k === 'fnote') { const f = c.features.find(x => x.id === e.sel.id); if (f) f.note = t.value.slice(0, 200); }
  else if (k === 'fw') { const f = c.features.find(x => x.id === e.sel.id); const v = parseFloat(t.value); if (f && v > 0) f.w = Math.max(0.1, unit() === 'm' ? v : v / FT); }
  else if (k === 'frad') { const f = c.features.find(x => x.id === e.sel.id); const v = parseFloat(t.value); if (f && v > 0) f.r = Math.max(0.5, (unit() === 'm' ? v : v / FT) / 2); }
  else if (k === 'cname') c.name = t.value.slice(0, 40) || 'The Bach9';
  changed(); if (editMap) editMap.queue();
});
document.addEventListener('focusout', ev => { if (ev.target.closest && ev.target.closest('[data-in]') && S.edit) S.edit._typing = false; if (S.dirtyRender) setTimeout(() => { if (S.dirtyRender && !typing()) { S.dirtyRender = false; render(); } }, 200); });
document.addEventListener('submit', ev => { const f = ev.target.closest && ev.target.closest('form.composer'); if (!f) return; ev.preventDefault(); sendComposer(f); });
const composerHas = f => !!(f && (f.querySelector('textarea').value.trim() || (S.pend[pendKey(f)] || []).length));
async function sendComposer(f, quiet) {
  if (f.dataset.busy) return false;
  const ta = f.querySelector('textarea'); const text = ta.value.trim().slice(0, 500); const key = pendKey(f); const pend = S.pend[key] || [];
  if (!text && !pend.length) return false; const me = meId(); if (!me) { askName(true); return false; }
  f.dataset.busy = '1'; f.classList.add('busy');
  try { for (const p of pend) await Store.putPhoto(p.id, p.url); } catch (e) { delete f.dataset.busy; f.classList.remove('busy'); toast('A photo didn\'t upload. Check the connection and try again.'); return false; }
  const id = uid(); const c = { round: f.dataset.round || null, pid: me, name: pname(me), text, at: Date.now() }; if (pend.length) c.photos = pend.map(p => p.id);
  S.comments.unshift(Object.assign({ id }, c)); Store.write('comments', id, c); delete S.pend[key]; delete S.drafts[key]; ta.value = ''; ta.blur(); S.dirtyRender = false; haptic(12); if (!quiet) render();
  return true;
}
document.addEventListener('input', ev => { const t = ev.target; const f = t.closest && t.closest('form.composer'); if (t.tagName === 'TEXTAREA' && f) { t.style.height = 'auto'; t.style.height = Math.min(t.scrollHeight, 160) + 'px'; S.drafts[pendKey(f)] = t.value; f.classList.toggle('has', composerHas(f)); } });
// The keyboard's Send key (and Enter on a computer) posts. Shift+Enter still starts a new line.
document.addEventListener('keydown', ev => { const t = ev.target; if (ev.key === 'Enter' && !ev.shiftKey && !ev.isComposing && t.tagName === 'TEXTAREA' && t.closest('.composer')) { ev.preventDefault(); t.closest('form').requestSubmit(); } });
document.addEventListener('change', ev => {
  const t = ev.target; if (t.id === 'restoreIn' && t.files[0]) return restore(t.files[0]);
  if (t.id === 'teePhotoIn' && t.files[0]) return setTeePhoto(t.files[0]);
  const f = t.closest && t.closest('form.composer'); if (f && t.type === 'file' && t.files.length) addPending(f, t.files);
});

/* ================= routing ================= */
const TABS = ['home', 'club', 'players', 'edit']; const OLD_TABS = { rounds: 'club', stats: 'players' }; let routing = false;
async function route() {
  if (routing) return; routing = true;
  try {
    let tab = (location.hash || '#home').slice(1); tab = OLD_TABS[tab] || tab; if (!TABS.includes(tab)) tab = 'home';
    if (S.view === 'edit' && tab !== 'edit') { const ok = await leaveEdit(); if (!ok) { history.replaceState(null, '', '#edit'); return; } }
    if (S.view === 'round' && S.active) flushActive();
    S.lastTab = tab; closeSheet(); go(tab);
  } finally { routing = false; }
}
addEventListener('hashchange', route);
addEventListener('popstate', () => { if (!S.cloud) return; const q = new URLSearchParams(location.search).get('c'); if (q && CODE_RE.test(q) && q !== Store.courseId) location.reload(); });
addEventListener('pagehide', () => { if (S.active) flushActive(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && S.active) flushActive(); });

/* ---------- add to home screen ---------- */
// Steps for the phone and browser this is open in, plus the others under "Using something else?".
let installEvt = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; });
addEventListener('appinstalled', () => { installEvt = null; ls.set('dg.installHide', true); toast('The Bach9 is on your home screen.'); if (S.view === 'home') render(); });
const isStandalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
function platform() {
  const ua = navigator.userAgent; const iOS = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  if (/FBAN|FBAV|FB_IAB|Instagram|Line\/|Snapchat|Twitter|LinkedInApp|GSA\/|MicroMessenger|; wv\)/.test(ua)) return 'inapp';
  if (iOS) return /CriOS/.test(ua) ? 'ios-chrome' : /FxiOS|EdgiOS|OPiOS/.test(ua) ? 'ios-other' : 'ios-safari';
  if (/Android/.test(ua)) return /SamsungBrowser/.test(ua) ? 'samsung' : /Firefox/.test(ua) ? 'android-firefox' : 'android-chrome';
  if (/Macintosh/.test(ua) && /Safari/.test(ua) && !/Chrome|Chromium|Edg\//.test(ua)) return 'mac-safari';
  return /Firefox/.test(ua) ? 'desktop-firefox' : 'desktop-chrome';
}
const INSTALL = {
  'ios-safari': { t: 'iPhone or iPad (Safari)', s: ['Tap <b>⋯</b> next to the address bar, then <b>Share</b>. No ⋯? Tap the <b>Share</b> button (a square with an arrow).', 'Scroll down and tap <b>Add to Home Screen</b>.', 'Leave <b>Open as Web App</b> on, then tap <b>Add</b>.'], n: 'From then on, open The Bach9 from the home screen. It asks your name once more there: just tap it.' },
  'ios-chrome': { t: 'iPhone or iPad (Chrome)', s: ['Tap the <b>Share</b> button in the address bar (or <b>⋯</b>, then <b>Share</b>).', 'Tap <b>Add to Home Screen</b>. Not there? Scroll down the list or tap <b>Edit actions</b>.', 'Tap <b>Add</b>.'], n: 'If there\'s no Add to Home Screen, open the invite link in Safari instead.' },
  'ios-other': { t: 'iPhone or iPad (Firefox, Edge and others)', s: ['Open the browser menu (<b>☰</b> or <b>⋯</b>) and tap <b>Share</b>.', 'Tap <b>Add to Home Screen</b>, then <b>Add</b>.'], n: 'If it\'s missing, open the invite link in Safari instead.' },
  'android-chrome': { t: 'Android (Chrome)', s: ['Tap <b>⋮</b> at the top right.', 'Tap <b>Add to home screen</b> or <b>Install app</b>.', 'Tap <b>Install</b>.'] },
  'samsung': { t: 'Samsung phone (Samsung Internet)', s: ['Tap <b>☰</b> at the bottom right.', 'Tap <b>Add page to</b>, then <b>Home screen</b>.', 'Tap <b>Add</b>.'] },
  'android-firefox': { t: 'Android (Firefox)', s: ['Tap <b>⋮</b>.', 'Tap <b>Add app to Home screen</b> (or <b>Install</b>).', 'Tap <b>Add</b>.'] },
  'inapp': { t: 'Opened inside Messenger, Instagram, Gmail or similar', s: ['Those built-in browsers can\'t add apps. Tap <b>⋯</b> (or the compass icon) and pick <b>Open in Safari</b> or <b>Open in Chrome</b>.', 'Then follow the steps for your phone below.'], copy: true },
  'desktop-chrome': { t: 'Computer (Chrome or Edge)', s: ['Click the install icon at the right end of the address bar (a screen with a down arrow).', 'Click <b>Install</b>.'] },
  'mac-safari': { t: 'Mac (Safari)', s: ['Click <b>File</b> in the menu bar, then <b>Add to Dock</b>.'] },
  'desktop-firefox': { t: 'Computer (Firefox)', s: ['Firefox on a computer can\'t install apps. Bookmark this page, or open it in Chrome, Edge or Safari.'] }
};
const stepsHTML = k => { const P = INSTALL[k]; return `<ol class="isteps">${P.s.map(x => `<li>${x}</li>`).join('')}</ol>${P.n ? `<p class="fine">${P.n}</p>` : ''}${P.copy ? `<button class="btn sm" data-act="copy-link">Copy the link</button>` : ''}`; };
function openInstall() {
  const k = platform(); const others = Object.keys(INSTALL).filter(x => x !== k);
  const direct = installEvt ? `<button class="cta" data-act="install-now">${IC.plus}Install The Bach9</button><p class="fine center">Or do it by hand:</p>` : '';
  openSheet(`<div class="inst-head"><img src="icons/logo-192.jpg" alt=""><div><h2>Put The Bach9 on your home screen</h2><p class="muted small">It opens full screen like a normal app, works with no signal, and keeps you signed in to the course.</p></div></div>
${isStandalone() ? '<div class="note-card">You\'re already using the home screen app.</div>' : ''}${direct}<h3 class="sheet-sub">${esc(INSTALL[k].t)}</h3>${stepsHTML(k)}
<details class="iother"><summary>Using something else?</summary>${others.map(x => `<h3 class="sheet-sub">${esc(INSTALL[x].t)}</h3>${stepsHTML(x)}`).join('')}</details>`, null, null, 'tall');
}
const installCard = () => isStandalone() || ls.get('dg.installHide', false) ? '' : `<div class="inst-card"><img src="icons/logo-192.jpg" alt=""><div class="grow"><b>Add The Bach9 to your home screen</b><span>One tap to open, works with no signal.</span><button class="btn sm pri" data-act="install">Show me</button></div><button class="inst-x" data-act="install-hide" aria-label="Hide this">${IC.x}</button></div>`;

/* ================= private invite ================= */
// With sync on, the course only opens from an invite link (…/?c=CODE). The code is kept on the phone and in the page address,
// never in the public files, so the GitHub repo and a bare link lead nowhere. The address keeps ?c= so "Add to Home Screen" carries it over.
const CODE_RE = /^[A-Za-z0-9_-]{12,64}$/;
function parseCode(v) { v = String(v || '').trim(); try { const u = new URL(v); const c = u.searchParams.get('c'); if (c && CODE_RE.test(c)) return c; } catch (e) { /* not a link */ } const m = v.match(/[?&#]c=([A-Za-z0-9_-]{12,64})/); if (m) return m[1]; return CODE_RE.test(v) ? v : null; }
function courseCode() {
  const q = new URLSearchParams(location.search).get('c');
  if (q && CODE_RE.test(q)) { ls.set('dg.course', q); return q; }
  const saved = ls.get('dg.course', null); return saved && CODE_RE.test(saved) ? saved : null;
}
// The installed app should open straight into this course, so the manifest's start address carries the code.
function personalManifest(code) {
  const base = location.origin + location.pathname.replace(/[^/]*$/, ''); const abs = u => new URL(u, base).href;
  const m = { name: 'The Bach9', short_name: 'The Bach9', description: 'Scorecard, live GPS hole maps and stats for a backyard disc golf course.', id: abs('./'), start_url: `${abs('./')}?c=${code}#home`, scope: abs('./'), display: 'standalone', orientation: 'portrait', background_color: '#060908', theme_color: '#060908',
    icons: [{ src: abs('icons/icon-192.png'), sizes: '192x192', type: 'image/png' }, { src: abs('icons/icon-512.png'), sizes: '512x512', type: 'image/png' }, { src: abs('icons/icon-1024.png'), sizes: '1024x1024', type: 'image/png' }, { src: abs('icons/icon-maskable-192.png'), sizes: '192x192', type: 'image/png', purpose: 'maskable' }, { src: abs('icons/icon-maskable-512.png'), sizes: '512x512', type: 'image/png', purpose: 'maskable' }] };
  const l = document.querySelector('link[rel=manifest]'); if (l) l.href = URL.createObjectURL(new Blob([JSON.stringify(m)], { type: 'application/manifest+json' }));
}
function keepCodeInUrl(code) {
  personalManifest(code); const u = new URL(location.href); if (u.searchParams.get('c') !== code) { u.searchParams.set('c', code); history.replaceState(null, '', u.pathname + u.search + u.hash); } }
const inviteLink = () => `${location.origin}${location.pathname}?c=${Store.courseId}`;
function newCode() { const a = 'abcdefghijkmnpqrstuvwxyz23456789'; return [...crypto.getRandomValues(new Uint8Array(16))].map(b => a[b % a.length]).join(''); }
function openWithCode(code) { ls.set('dg.course', code); location.href = `${location.pathname}?c=${code}#home`; }
function showLock() {
  $('#tabs').hidden = true;
  app().innerHTML = `<div class="page lock"><div class="lock-card"><button class="lock-logo" data-act="logo" aria-label="Show the course logo"><img src="icons/logo-192.jpg" alt=""><span class="lock-badge">${IC.lock}</span></button><h1>Private course</h1><p class="muted">This app opens from an invite link. Ask whoever runs the course to send you theirs, then tap it.</p>
<form class="row gap addrow" id="lockF"><input type="text" id="lockIn" placeholder="Or paste the invite link here" autocomplete="off" autocapitalize="off" spellcheck="false"><button class="btn pri" type="submit">Open</button></form>
<p class="fine" id="lockErr" hidden>That doesn't look like an invite link.</p></div>
<button class="link lock-new" data-act="lock-new">Setting up a brand-new course? Start one here</button></div>`;
  $('#lockF').addEventListener('submit', e => { e.preventDefault(); const c = parseCode($('#lockIn').value); if (c) openWithCode(c); else $('#lockErr').hidden = false; });
}
async function shareInvite() {
  const url = inviteLink(); const name = 'The Bach9';
  if (navigator.share) { try { await navigator.share({ title: name, text: `Join ${name} on the disc golf app. Open this link, then add it to your home screen:`, url }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(url); toast('Invite link copied. Paste it in a text or email.'); } catch (e) { openSheet(`<h2>Invite link</h2><p class="muted small">Copy this and send it to people you want on the course.</p><input type="text" readonly value="${esc(url)}" onfocus="this.select()">`); }
}
const inviteCard = () => S.cloud && Store.mode === 'cloud' ? `<h2 class="sh">Invite people</h2><div class="card pad"><p class="muted small" style="margin-top:0">Only people with this link can open the course, see scores or post. Anyone you send it to can pass it on, so share it like a house key.</p><div class="invite-url">${esc(inviteLink())}</div><div class="row gap" style="margin-top:12px"><button class="btn pri" data-act="invite">${IC.send}Share the invite</button><button class="btn" data-act="invite-copy">Copy</button></div></div>` : '';

/* ================= boot ================= */
(async function boot() {
  S.lastTab = (location.hash || '#home').slice(1); S.lastTab = OLD_TABS[S.lastTab] || S.lastTab; if (!TABS.includes(S.lastTab)) S.lastTab = 'home'; S.view = S.lastTab; setChrome();
  try { S.defaultCourse = migrate(await (await fetch('data/course-default.json')).json()); } catch (e) { S.defaultCourse = null; }
  await loadTerrain();
  render();
  Store.on({
    course: c => { const first = !S.course; S.course = migrate(c); const upMap = upgradeShapes(S.course), upPar = upgradePar(S.course); if (upMap || upPar) { Store.write('course', 'main', Object.assign(clone(S.course), { updatedAt: Date.now() })); if (upMap) setTimeout(() => toast('The yard map has been redrawn. Your tees and baskets stayed put.'), 600); } S.courseMissing = false; if (!proj && S.course.origin) { proj = makeProj(S.course.origin); ctx.proj = proj; maps.forEach(m => m.renderBase()); } if (S.edit && S.edit.dirty && !first) { S.edit.remote = true; const n = $('#remoteNote'); if (n) n.hidden = false; return; } refresh('course'); },
    players: p => { S.players = p.sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0)); S.loaded.players = true; refresh('players'); maybeAskName(); },
    comments: cs => { S.comments = cs; refresh('comments'); },
    rounds: rs => {
      S.rounds = rs; S.loaded.rounds = true;
      if (S.active) {
        const inc = rs.find(r => r.id === S.active.id);
        if (inc) { const loc = S.active; const m = clone(inc); dirty.forEach(p => { if (loc.scores[p]) m.scores[p] = loc.scores[p]; }); if (saveFull) Object.assign(m, clone(loc)); S.active = m; const i = rs.indexOf(inc); if (dirty.size || saveFull) S.rounds[i] = clone(m); }
        if (inc && inc.status === 'done' && S.view === 'round') { S.active = null; wake(false); S.sumId = inc.id; go('summary'); toast('This round was finished on another phone.'); return; }
      }
      refresh('rounds');
    },
    missing: () => { S.courseMissing = true; S.course = null; refresh('course'); },
    status: () => paintSync()
  });
  proj = S.defaultCourse ? makeProj(S.defaultCourse.origin) : null; ctx.proj = proj;
  const cfg = Object.assign({}, window.DG_CONFIG || {}); S.cloud = !!(cfg.firebase && cfg.firebase.apiKey);
  if (S.cloud) {
    const code = courseCode(); if (!code) { showLock(); return; }
    cfg.courseId = code; keepCodeInUrl(code);
  }
  await Store.init(cfg, S.defaultCourse);
  if (ls.get('dg.loc', false) && 'geolocation' in navigator && navigator.permissions) { try { const st = await navigator.permissions.query({ name: 'geolocation' }); if (st.state === 'granted') Loc.start(); } catch (e) { /* ignore */ } }
  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    // When a new version of the app arrives, switch to it at a quiet moment: straight away on a calm page, otherwise next time the app is put away.
    const had = !!navigator.serviceWorker.controller; let ready = false;
    const calm = () => ['home', 'club', 'players'].includes(S.view) && !$('#sheetHost').firstElementChild && !typing();
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (!had || ready) return; ready = true; if (calm()) setTimeout(() => { if (calm()) location.reload(); }, 1200); });
    document.addEventListener('visibilitychange', () => { if (ready && document.visibilityState === 'hidden') location.reload(); });
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
})();
