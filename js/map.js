// SVG map engine: imagery, terrain, smooth camera, pan / pinch / rotate, drag handles.
import { llTo3857, m3857ToLl, tileOf3857, tileBounds3857, affine } from './geo.js';
import { illDefs, contourPaths } from './illus.js';

export const IMAGERY = {
  illus: { label: 'Illustrated', sub: 'A drawn map of the yard: grass, beds, paths and buildings, with fine contour lines for the slopes.', credit: 'Contours: USGS 3DEP lidar' },
  va: { label: 'Leaf-off aerial', sub: 'Virginia state aerial photo, taken with the leaves off. Best view under the trees.', credit: 'Imagery: VGIN, Virginia Base Mapping Program' },
  esri: { label: 'Satellite', sub: 'Esri World Imagery. Summer photo.', credit: 'Imagery: Esri, Maxar, Earthstar Geographics' }
};
const VA_URL = 'https://vginmaps.vdem.virginia.gov/arcgis/rest/services/VBMP_Imagery/MostRecentImagery_WGS/MapServer/export';
const ESRI_URL = 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile';

let seq = 0;
const r2 = n => Math.round(n * 100) / 100;
const ease = t => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const angDiff = (a, b) => ((b - a + 540) % 360) - 180;

export function baseMarkup(ctx, mv) {
  const g = ctx.terrain; if (!g) return '';
  const src = ctx.cfg.source;
  if (src === 'illus') {
    const M = 400, x = g.x0 - M, y = -g.y0 - M, w = g.w + 2 * M, h = g.h + 2 * M; const ld = g.land; const win = !!ctx.cfg.winter;
    return `<rect class="i-out${win ? ' win' : ''}" x="${x}" y="${y}" width="${w}" height="${h}"/>` + (ld ? `<image href="data/${win ? ld.winter : ld.summer}" x="${ld.x0}" y="${-ld.y0}" width="${ld.w}" height="${ld.h}" preserveAspectRatio="none"/>` : '');
  }
  const ext = { x0: g.x0, x1: g.x0 + g.w, y0: g.y0 - g.h, y1: g.y0 };
  let s = `<rect class="lawn" x="${g.x0}" y="${-g.y0}" width="${g.w}" height="${g.h}"/>`;
  if (src === 'va' && ctx.proj) s += vaImage(ctx.proj, ext);
  else if (src === 'esri' && ctx.proj) s += esriTiles(ctx.proj, ext, 19);
  return s;
}
// Slope shading (drawn map only) and contour lines, laid over the ground.
// Over the photos, contour lines sit in their own layer. On the drawn map they are part of the drawing (see illus.js).
export function reliefMarkup(ctx) {
  const g = ctx.terrain; if (!g || !g.contours || !ctx.cfg.contours || ctx.cfg.source === 'illus') return '';
  const ct = contourPaths(g.contours, g.contourMajor || 5);
  return `<path class="ct on-img" d="${ct.minor}" vector-effect="non-scaling-stroke"/><path class="ct ctm on-img" d="${ct.major}" vector-effect="non-scaling-stroke"/>`;
}
function extTo3857(proj, ext) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const [x, y] of [[ext.x0, ext.y0], [ext.x1, ext.y0], [ext.x0, ext.y1], [ext.x1, ext.y1]]) {
    const ll = proj.toLl(x, y); const m = llTo3857(ll.lat, ll.lon);
    x0 = Math.min(x0, m.x); y0 = Math.min(y0, m.y); x1 = Math.max(x1, m.x); y1 = Math.max(y1, m.y);
  }
  return { x0, y0, x1, y1 };
}
const mToLocal = (proj, x, y) => { const ll = m3857ToLl(x, y); return proj.toLocal(ll.lat, ll.lon); };
function vaImage(proj, ext) {
  const b = extTo3857(proj, ext); const wM = b.x1 - b.x0, hM = b.y1 - b.y0;
  const W = Math.min(2048, Math.round(wM / 0.2)), H = Math.round(W * hM / wM);
  const url = `${VA_URL}?bbox=${b.x0.toFixed(2)},${b.y0.toFixed(2)},${b.x1.toFixed(2)},${b.y1.toFixed(2)}&bboxSR=3857&imageSR=3857&size=${W},${H}&format=jpg&transparent=false&f=image`;
  const m = affine(W, H, mToLocal(proj, b.x0, b.y1), mToLocal(proj, b.x1, b.y1), mToLocal(proj, b.x0, b.y0));
  return `<image class="img" data-src="va" href="${url}" width="${W}" height="${H}" preserveAspectRatio="none" transform="matrix(${m.map(v => v.toFixed(6)).join(' ')})"/>`;
}
function esriTiles(proj, ext, z) {
  const b = extTo3857(proj, ext); const t0 = tileOf3857(z, b.x0, b.y1), t1 = tileOf3857(z, b.x1, b.y0);
  let s = '';
  for (let tx = t0.tx; tx <= t1.tx; tx++) for (let ty = t0.ty; ty <= t1.ty; ty++) {
    const tb = tileBounds3857(z, tx, ty);
    const m = affine(256, 256, mToLocal(proj, tb.x0, tb.y1), mToLocal(proj, tb.x1, tb.y1), mToLocal(proj, tb.x0, tb.y0));
    s += `<image class="img" data-src="esri" href="${ESRI_URL}/${z}/${ty}/${tx}" width="256.6" height="256.6" preserveAspectRatio="none" transform="matrix(${m.map(v => v.toFixed(6)).join(' ')})"/>`;
  }
  return s;
}

export class MapView {
  constructor(host, o) {
    this.o = o; this.host = host; this.id = 'mv' + (++seq);
    this.cam = { rot: 0, x: -50, y: -50, w: 100, h: 100 };
    host.insertAdjacentHTML('afterbegin', `<svg class="map" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid slice" role="img" aria-label="${o.label || 'Map'}"><defs>
<pattern id="${this.id}ob" width="1.6" height="1.6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="1.6" height="1.6" class="obfill"/><rect width="0.5" height="1.6" class="obline"/></pattern>
<radialGradient id="${this.id}cone" cx="0" cy="0" r="1" gradientUnits="objectBoundingBox"><stop offset="0" stop-color="#0a84ff" stop-opacity=".55"/><stop offset="1" stop-color="#0a84ff" stop-opacity="0"/></radialGradient>
<linearGradient id="${this.id}coneL" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#0a84ff" stop-opacity=".5"/><stop offset="1" stop-color="#0a84ff" stop-opacity="0"/></linearGradient>
${illDefs(this.id)}</defs><g class="w"><g class="base"></g><g class="ill"></g><g class="relief"></g><g class="slopes"></g><g class="ill2"></g><rect class="night" x="-2000" y="-2000" width="4000" height="4000"/><g class="dy"></g><g class="me"></g></g></svg>`);
    this.svg = host.querySelector('svg.map'); this.w = this.svg.querySelector('.w');
    this.base = this.svg.querySelector('.base'); this.dy = this.svg.querySelector('.dy'); this.me = this.svg.querySelector('.me');
    this.ill = this.svg.querySelector('.ill'); this.ill2 = this.svg.querySelector('.ill2'); this.relief = this.svg.querySelector('.relief'); this.night = this.svg.querySelector('.night'); this.illKey = null; this.slopes = this.svg.querySelector('.slopes'); this.fxKey = null;
    this.ptrs = new Map(); this.drag = null; this.raf = 0; this.anim = 0; this.lastTap = 0;
    const s = this.svg;
    s.addEventListener('pointerdown', e => this.down(e));
    s.addEventListener('pointermove', e => this.move(e));
    s.addEventListener('pointerup', e => this.up(e));
    s.addEventListener('pointercancel', e => { this.ptrs.delete(e.pointerId); this.drag = null; });
    if (!o.fixed) s.addEventListener('wheel', e => { e.preventDefault(); this.stopAnim(); this.setAway(true); this.zoom(Math.exp(e.deltaY * 0.0015), this.toRoot(e.clientX, e.clientY)); }, { passive: false });
    this.ro = new ResizeObserver(() => { if (this.lastFit) this.fit(this.lastFit.rot, this.lastFit.pts, this.lastFit.pad, false); else this.queue(); });
    this.ro.observe(host);
    this.renderBase();
  }
  destroy() { this.ro.disconnect(); cancelAnimationFrame(this.anim); cancelAnimationFrame(this.raf); this.dead = true; }
  renderBase() {
    const src = this.o.ctx.cfg.source;
    this.svg.dataset.src = src;
    this.base.innerHTML = baseMarkup(this.o.ctx, this);
    this.relief.innerHTML = reliefMarkup(this.o.ctx);
    this.illKey = null; this.fxKey = null;
    this.base.querySelectorAll('image.img').forEach(im => im.addEventListener('error', () => this.o.ctx.onImageryError && this.o.ctx.onImageryError(im.dataset.src), { once: true }));
  }
  box() { const r = this.svg.getBoundingClientRect(); return { w: r.width || 1, h: r.height || 1, l: r.left, t: r.top }; }
  target(rot, pts, pad) {
    const a = rot * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const p of pts) { const X = p.x, Y = -p.y, x = X * c - Y * s, y = X * s + Y * c; x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
    if (!isFinite(x0)) { x0 = y0 = -30; x1 = y1 = 30; }
    const pd = typeof pad === 'object' ? pad : { t: pad, r: pad, b: pad, l: pad };
    let w = (x1 - x0), h = (y1 - y0); const b = this.box();
    // padding given in screen pixels, converted after first estimate
    let k = Math.max(w / Math.max(b.w - pd.l - pd.r, 40), h / Math.max(b.h - pd.t - pd.b, 40));
    k = Math.max(k, this.o.minK || 0.025);
    const W = b.w * k, H = b.h * k;
    const cx = (x0 + x1) / 2 + (pd.r - pd.l) * k / 2, cy = (y0 + y1) / 2 + (pd.b - pd.t) * k / 2;
    return { rot, x: cx - W / 2, y: cy - H / 2, w: W, h: H };
  }
  fit(rot, pts, pad, animate) {
    this.lastFit = { rot, pts, pad }; const t = this.target(rot, pts, pad == null ? 24 : pad);
    this.home = t; this.setAway(false);
    if (animate) this.fly(t, 520); else { this.stopAnim(); this.cam = t; this.apply(); }
  }
  // "away" means the person has moved the map off its starting view; the Recenter button only shows then
  setAway(v) { if (this.away === v) return; this.away = v; [this.host, this.host.parentElement].forEach(el => el && el.classList.toggle('away', v)); }
  reset(animate = true) { this.setAway(false); if (this.home) { if (animate) this.fly(this.home, 420); else { this.cam = Object.assign({}, this.home); this.apply(); } } }
  stopAnim() { if (this.anim) { cancelAnimationFrame(this.anim); this.anim = 0; } }
  fly(t, ms) {
    this.stopAnim(); const s = Object.assign({}, this.cam); const dr = angDiff(s.rot, t.rot); const t0 = performance.now();
    const sc = { x: s.x + s.w / 2, y: s.y + s.h / 2 }, tc = { x: t.x + t.w / 2, y: t.y + t.h / 2 };
    const step = now => {
      const p = Math.min(1, (now - t0) / ms), e = ease(p);
      const w = s.w + (t.w - s.w) * e, h = s.h + (t.h - s.h) * e, cx = sc.x + (tc.x - sc.x) * e, cy = sc.y + (tc.y - sc.y) * e;
      this.cam = { rot: s.rot + dr * e, x: cx - w / 2, y: cy - h / 2, w, h };
      this.apply();
      if (p < 1 && !this.dead) this.anim = requestAnimationFrame(step); else { this.anim = 0; this.cam.rot = t.rot; }
    };
    this.anim = requestAnimationFrame(step);
  }
  get rot() { return this.cam.rot; }
  k() { const b = this.box(); return Math.max(this.cam.w / b.w, this.cam.h / b.h); }
  apply() {
    const c = this.cam; this.svg.setAttribute('viewBox', `${c.x} ${c.y} ${c.w} ${c.h}`);
    this.w.setAttribute('transform', `rotate(${c.rot})`);
    this.draw();
  }
  queue() { if (this.raf) return; this.raf = requestAnimationFrame(() => { this.raf = 0; this.apply(); }); }
  draw() { this.drawIll(); this.drawFx(); this.dy.innerHTML = this.o.draw(this); this.drawMe(); }
  drawIll() { // the drawn yard only changes when the course does, so skip the DOM work otherwise
    const on = this.o.ctx.cfg.source === 'illus' && this.o.ill;
    const r = on ? this.o.ill(this) : { ground: '', top: '' };
    const key = r.ground + '|' + r.top; if (key === this.illKey) return; this.illKey = key;
    this.ill.innerHTML = r.ground; this.ill2.innerHTML = r.top;
  }
  drawFx() { // slope arrows: also only change with the course or the setting
    const fx = this.o.fx ? this.o.fx(this) : ''; if (fx === this.fxKey) return; this.fxKey = fx; this.slopes.innerHTML = fx;
  }
  drawMe() { this.me.innerHTML = this.o.me ? this.o.me(this) : ''; }
  toRoot(cx, cy) { const b = this.box(), k = this.k(); const ox = b.l + (b.w - this.cam.w / k) / 2, oy = b.t + (b.h - this.cam.h / k) / 2; return { x: this.cam.x + (cx - ox) * k, y: this.cam.y + (cy - oy) * k }; }
  toWorld(cx, cy) { const pt = this.svg.createSVGPoint(); pt.x = cx; pt.y = cy; const m = this.w.getScreenCTM(); if (!m) return { x: 0, y: 0 }; const p = pt.matrixTransform(m.inverse()); return { x: p.x, y: -p.y }; }
  zoom(f, p) {
    const hw = this.home ? this.home.w : this.cam.w; const nw = Math.min(Math.max(this.cam.w * f, 5), Math.max(hw * 3, 60)); f = nw / this.cam.w;
    this.cam = { rot: this.cam.rot, x: p.x - (p.x - this.cam.x) * f, y: p.y - (p.y - this.cam.y) * f, w: this.cam.w * f, h: this.cam.h * f }; this.queue();
  }
  rotateBy(deg, p) { // rotate the view by deg, keeping root point p fixed on screen
    const wp = this.toWorldRoot(p); this.cam.rot += deg; const np = this.rootOfWorld(wp);
    this.cam.x += np.x - p.x; this.cam.y += np.y - p.y; this.queue();
  }
  toWorldRoot(p) { const a = -this.cam.rot * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); return { x: p.x * c - p.y * s, y: p.x * s + p.y * c }; }
  rootOfWorld(w) { const a = this.cam.rot * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); return { x: w.x * c - w.y * s, y: w.x * s + w.y * c }; }
  down(e) {
    if (e.button !== undefined && e.button > 0) return;
    this.stopAnim();
    this.ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY }); this.moved = 0; this.dragged = false;
    this.tapEl = e.target.closest('[data-tap]');
    const h = e.target.closest('[data-h]');
    if (this.o.fixed) return;
    try { this.svg.setPointerCapture(e.pointerId); } catch (er) { /* ignore */ }
    if (h && this.o.onDrag && this.ptrs.size === 1) { this.drag = { key: h.dataset.h }; e.preventDefault(); }
    else if (this.o.onBgDrag && this.ptrs.size === 1) { this.drag = { key: '*', bg: true }; }
    else if (this.ptrs.size > 1) this.drag = null;
  }
  move(e) {
    const prev = this.ptrs.get(e.pointerId); if (!prev) return;
    const cur = { x: e.clientX, y: e.clientY }; this.moved += Math.hypot(cur.x - prev.x, cur.y - prev.y);
    if (this.o.fixed) { this.ptrs.set(e.pointerId, cur); return; }
    if (this.drag) {
      this.ptrs.set(e.pointerId, cur);
      if (this.moved > 4) {
        if (!this.dragged) { this.dragged = true; this.dragStartW = this.toWorld(prev.x, prev.y); this.o.onDragStart && this.o.onDragStart(this.drag.key); }
        const w = this.toWorld(cur.x, cur.y);
        if (this.drag.bg) { const pw = this.toWorld(prev.x, prev.y); this.o.onBgDrag(w.x - pw.x, w.y - pw.y); }
        else this.o.onDrag(this.drag.key, w);
        this.queue();
      }
      return;
    }
    if (this.ptrs.size === 1) { const k = this.k(); this.cam.x -= (cur.x - prev.x) * k; this.cam.y -= (cur.y - prev.y) * k; this.ptrs.set(e.pointerId, cur); this.queue(); }
    else if (this.ptrs.size === 2) {
      const other = [...this.ptrs.entries()].find(([id]) => id !== e.pointerId)[1];
      const d0 = Math.hypot(prev.x - other.x, prev.y - other.y), d1 = Math.hypot(cur.x - other.x, cur.y - other.y);
      const a0 = Math.atan2(prev.y - other.y, prev.x - other.x), a1 = Math.atan2(cur.y - other.y, cur.x - other.x);
      this.ptrs.set(e.pointerId, cur);
      const mid = this.toRoot((cur.x + other.x) / 2, (cur.y + other.y) / 2);
      if (d0 > 0 && d1 > 0) this.zoom(d0 / d1, mid);
      if (!this.o.noRotate) { const da = angDiff(a0 * 180 / Math.PI, a1 * 180 / Math.PI); if (Math.abs(da) < 20) this.rotateBy(da, this.toRoot((cur.x + other.x) / 2, (cur.y + other.y) / 2)); }
    }
  }
  up(e) {
    const had = this.ptrs.has(e.pointerId); this.ptrs.delete(e.pointerId); if (!had) return;
    if (this.drag) {
      const d = this.drag; this.drag = null; const dragged = this.dragged; this.dragged = false;
      if (dragged) { this.o.onDragEnd && this.o.onDragEnd(d.key); return; }
      if (!d.bg) { this.o.onTap && this.o.onTap(d.key, true); return; }
    }
    if (this.moved >= 8 && !this.o.fixed) this.setAway(true);
    if (this.moved < 8 && this.ptrs.size === 0) {
      if (this.tapEl && this.o.onTap) { this.o.onTap(this.tapEl.dataset.tap, false); return; }
      const now = Date.now(); if (!this.o.fixed && now - this.lastTap < 320) this.reset(); this.lastTap = now;
      if (this.o.onBgTap) this.o.onBgTap(this.toWorld(e.clientX, e.clientY));
    }
  }
}

/* drawing helpers shared by scenes */
export const up = (mv, x, y) => `translate(${r2(x)} ${r2(-y)}) rotate(${r2(-mv.rot)})`;
export const ptsD = (pts, close) => 'M' + pts.map(p => `${r2(p[0])} ${r2(-p[1])}`).join('L') + (close ? 'Z' : '');
