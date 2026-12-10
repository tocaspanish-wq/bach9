// Illustrated yard map. Everything is drawn in metres (world units), so it only
// needs redrawing when the course changes, not while panning or zooming.
// Light comes from the south-west: shadows fall north-east, highlights face south-west.

const f3 = n => Math.round(n * 1000) / 1000;
const r2 = n => Math.round(n * 100) / 100;
function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const hash = s => { let h = 2166136261; for (const ch of String(s)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
const circ = (x, y, r) => `M${f3(x - r)} ${f3(y)}a${f3(r)} ${f3(r)} 0 1 0 ${f3(2 * r)} 0a${f3(r)} ${f3(r)} 0 1 0 ${f3(-2 * r)} 0Z`;
function wraps(x, y, r, W, H) {
  const xs = [0], ys = [0];
  if (x - r < 0) xs.push(W); if (x + r > W) xs.push(-W);
  if (y - r < 0) ys.push(H); if (y + r > H) ys.push(-H);
  const out = []; for (const dx of xs) for (const dy of ys) out.push([x + dx, y + dy]); return out;
}
const ptsD = (pts, close) => 'M' + pts.map(p => `${r2(p[0])} ${r2(-p[1])}`).join('L') + (close ? 'Z' : '');

/* What each kind of shape can look like. Labels are shown in the editor. */
export const LOOKS = {
  area: [['grass', 'Grass'], ['rough', 'Rough (leaves, brush)'], ['meadow', 'Long grass'], ['mulch', 'Mulch'], ['garden', 'Garden bed'], ['bushes', 'Bushes'], ['woods', 'Woods'], ['stone', 'Gravel or stone'], ['dirt', 'Dirt'], ['sand', 'Sand'], ['patio', 'Patio or pavers'], ['concrete', 'Sidewalk or path'], ['steps', 'Steps'], ['deck', 'Deck'], ['firepit', 'Fire pit'], ['water', 'Water']],
  line: [['fence', 'Wood fence'], ['wire', 'Wire fence'], ['wall', 'Stone wall'], ['path', 'Path'], ['hedge', 'Hedge'], ['slide', 'Slide']],
  tree: [['leafy', 'Leafy tree'], ['pine', 'Evergreen tree'], ['shrub', 'Shrub'], ['stump', 'Stump']],
  building: [['house', 'House roof'], ['shed', 'Shed roof']]
};
export const LINE_W = { fence: 0.16, wire: 0.05, wall: 0.45, path: 1.1, hedge: 1.2, slide: 0.6 };
export const looksFor = f => LOOKS[f.type === 'boundary' ? 'area' : f.type] || [];
export const lookLabel = f => { const l = looksFor(f).find(x => x[0] === f.look); return l ? l[1] : ''; };

/* ---------- textures ---------- */
function strokes(seed, W, H, n, lmin, lmax, classes, angle) {
  const R = rng(seed); const d = classes.map(() => '');
  for (let i = 0; i < n; i++) {
    const x = R() * W, y = R() * H, a = angle == null ? R() * Math.PI : angle + (R() - 0.5) * 0.5, L = lmin + R() * (lmax - lmin), j = Math.floor(R() * classes.length);
    d[j] += `M${f3(x)} ${f3(y)}l${f3(Math.cos(a) * L)} ${f3(Math.sin(a) * L)}`;
  }
  return classes.map((c, j) => d[j] ? `<path class="${c}" d="${d[j]}"/>` : '').join('');
}
function dots(seed, T, n, rmin, rmax, classes) {
  const R = rng(seed); const d = classes.map(() => '');
  for (let i = 0; i < n; i++) { const x = R() * T, y = R() * T, r = rmin + R() * (rmax - rmin), j = Math.floor(R() * classes.length); for (const [a, b] of wraps(x, y, r, T, T)) d[j] += circ(a, b, r); }
  return classes.map((c, j) => d[j] ? `<path class="${c}" d="${d[j]}"/>` : '').join('');
}
// Round clumps with a shadow and a lit side: bushes, tree canopies, plants.
function clumps(seed, T, n, rmin, rmax, body, o = {}) {
  const R = rng(seed); const items = [];
  for (let i = 0; i < n; i++) items.push({ x: R() * T, y: R() * T, r: rmin + R() * (rmax - rmin), j: Math.floor(R() * body.length), f: R() });
  items.sort((a, b) => a.y - b.y);
  let sh = '', s = '';
  for (const it of items) for (const [x, y] of wraps(it.x, it.y, it.r * 1.4, T, T)) {
    sh += circ(x + it.r * 0.22, y - it.r * 0.22, it.r);
    s += `<path class="${body[it.j]}" d="${circ(x, y, it.r)}"/><path class="${o.hi || 'i-hi'}" d="${circ(x - it.r * 0.26, y + it.r * 0.26, it.r * 0.52)}"/>`;
    if (o.flowers && it.f < o.flowers) { const fc = o.flowerCls[Math.floor(it.f * 97) % o.flowerCls.length]; let fd = ''; for (let k = 0; k < 5; k++) { const a = k * 1.256 + it.f * 6, q = it.r * 0.55; fd += circ(x + Math.cos(a) * q, y + Math.sin(a) * q, it.r * 0.16); } s += `<path class="${fc}" d="${fd}"/>`; }
  }
  return (o.noShadow ? '' : `<path class="${o.sh || 'i-csh'}" d="${sh}"/>`) + s;
}
function pavers(W, H) {
  const R = rng(7); let s = ''; const ph = 0.3, pw = 0.6, g = 0.014;
  for (let row = 0; row * ph < H - 0.001; row++) {
    const off = row % 2 ? pw / 2 : 0;
    for (let x = -off; x < W - 0.001; x += pw) {
      const x0 = Math.max(x, 0), x1 = Math.min(x + pw, W); const j = Math.floor(R() * 3);
      s += `<rect class="i-pv${j}" x="${f3(x0 + (x0 === x ? g : 0))}" y="${f3(row * ph + g)}" width="${f3(x1 - x0 - (x0 === x ? g : 0) - (x1 === x + pw ? g : 0))}" height="${f3(ph - 2 * g)}" rx="0.02"/>`;
    }
  }
  return s;
}
function deckTile(W, H) {
  const R = rng(5); let s = ''; const bw = 0.14, g = 0.009;
  for (let i = 0; i * bw < H - 0.001; i++) {
    const y = i * bw + g / 2; const joint = R() * W; const j = Math.floor(R() * 3);
    s += `<rect class="i-dk${j}" x="0" y="${f3(y)}" width="${W}" height="${f3(bw - g)}"/>`;
    s += `<path class="i-dkg" d="M0 ${f3(y + bw * 0.35)}H${W}M${f3(R() * W)} ${f3(y + bw * 0.7)}h${f3(0.6 + R())}"/>`;
    s += `<rect class="i-dkj" x="${f3(joint)}" y="${f3(y)}" width="${g}" height="${f3(bw - g)}"/>`;
  }
  return s;
}
// Sidewalk slabs: a joint across the walk every 1.2 m, fine aggregate speckle.
function concTile() { return dots(41, 1.2, 70, 0.006, 0.016, ['i-cc-a', 'i-cc-b']) + '<path class="i-cc-j" d="M0 0V1.2"/>'; }
// Steps: a tread then a shadowed riser, repeated along the stair.
function stepTile() { return '<rect class="i-st-t" width=".27" height="1"/><rect class="i-st-r" x=".27" width=".05" height="1"/><path class="i-st-n" d="M.27 0V1"/>'; }
function shingleTile() { return '<path class="i-sg" d="M0 .279H.66M0 .559H.66M0 0V.28M.33 0V.28M.165 .28V.56M.495 .28V.56"/>'; }
function ripples(seed, T, n) {
  const R = rng(seed); let d = '';
  for (let i = 0; i < n; i++) { const x = R() * T, y = R() * T, L = 0.25 + R() * 0.35; d += `M${f3(x)} ${f3(y)}q${f3(L / 2)} ${f3(-0.05)} ${f3(L)} 0`; }
  return `<path class="i-rip" d="${d}"/>`;
}

export function illDefs(id) {
  const P = (name, W, H, body, tr) => `<pattern id="${id}-${name}" patternUnits="userSpaceOnUse" width="${W}" height="${H}"${tr ? ` patternTransform="${tr}"` : ''}>${body}</pattern>`;
  let s = '';
  s += P('stripes', 3.2, 3.2, '<rect width="1.6" height="3.2" class="i-str-a"/><rect x="1.6" width="1.6" height="3.2" class="i-str-b"/>', 'rotate(28)');
  s += P('grass', 1.4, 1.4, dots(31, 1.4, 14, 0.04, 0.09, ['i-gm-d', 'i-gm-l']) + strokes(11, 1.4, 1.4, 70, 0.05, 0.11, ['i-bl-d', 'i-bl-l', 'i-bl-m']));
  s += P('meadow', 1.6, 1.6, strokes(12, 1.6, 1.6, 120, 0.1, 0.24, ['i-rb-d', 'i-rb-l', 'i-rb-m']) + dots(13, 1.6, 10, 0.015, 0.03, ['i-rb-s']));
  s += P('rough', 1.8, 1.8, dots(14, 1.8, 26, 0.05, 0.16, ['i-lf-sh', 'i-lf-lt']) + strokes(15, 1.8, 1.8, 150, 0.05, 0.11, ['i-lf-a', 'i-lf-b', 'i-lf-c', 'i-lf-d']) + strokes(16, 1.8, 1.8, 10, 0.18, 0.4, ['i-tw']) + strokes(17, 1.8, 1.8, 40, 0.06, 0.14, ['i-tuft']));
  s += P('mulch', 1, 1, strokes(21, 1, 1, 150, 0.04, 0.11, ['i-mu-a', 'i-mu-b', 'i-mu-c', 'i-mu-d']));
  s += P('gravel', 0.7, 0.7, dots(22, 0.7, 95, 0.018, 0.048, ['i-pb-a', 'i-pb-b', 'i-pb-c', 'i-pb-d']));
  s += P('dirt', 0.9, 0.9, dots(23, 0.9, 70, 0.008, 0.024, ['i-dt-a', 'i-dt-b']) + dots(24, 0.9, 6, 0.025, 0.04, ['i-dt-p']));
  s += P('sand', 0.8, 0.8, dots(25, 0.8, 90, 0.006, 0.014, ['i-sd-a', 'i-sd-b']));
  s += P('patio', 1.2, 1.2, pavers(1.2, 1.2));
  s += P('garden', 1.6, 1.6, dots(26, 1.6, 30, 0.01, 0.025, ['i-dt-b']) + clumps(27, 1.6, 11, 0.11, 0.22, ['i-gd-a', 'i-gd-b', 'i-gd-c'], { hi: 'i-gd-h', flowers: 0.45, flowerCls: ['i-fl-a', 'i-fl-b', 'i-fl-c', 'i-fl-d'] }));
  s += P('bushes', 3.2, 3.2, clumps(28, 3.2, 18, 0.34, 0.72, ['i-bu-a', 'i-bu-b', 'i-bu-c'], { hi: 'i-bu-h', sh: 'i-bu-s' }));
  s += P('woods', 9, 9, clumps(29, 9, 11, 1.1, 2.3, ['i-wd-a', 'i-wd-b', 'i-wd-c'], { hi: 'i-wd-h', sh: 'i-wd-s' }));
  s += P('outside', 28, 28, dots(30, 28, 16, 1.8, 5.5, ['i-oc-a', 'i-oc-b']) + dots(33, 28, 40, 0.3, 0.9, ['i-oc-a', 'i-oc-b']));
  s += P('water', 2.4, 2.4, ripples(32, 2.4, 9));
  return s;
}

/* ---------- shape helpers ---------- */
// Long axis of a footprint, from the tightest box around it (in SVG coordinates).
function mainAxis(pts) {
  const P = pts.map(p => [p[0], -p[1]]); let best = null;
  for (let i = 0; i < P.length; i++) {
    const a = P[i], b = P[(i + 1) % P.length]; const th = Math.atan2(b[1] - a[1], b[0] - a[0]); const c = Math.cos(th), s = Math.sin(th);
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (const p of P) { const u = p[0] * c + p[1] * s, v = -p[0] * s + p[1] * c; x0 = Math.min(x0, u); x1 = Math.max(x1, u); y0 = Math.min(y0, v); y1 = Math.max(y1, v); }
    const area = (x1 - x0) * (y1 - y0); if (!best || area < best.area) best = { area, th, x0, x1, y0, y1 };
  }
  let { th, x0, x1, y0, y1 } = best; const cu = (x0 + x1) / 2, cv = (y0 + y1) / 2; let hu = (x1 - x0) / 2, hv = (y1 - y0) / 2;
  const c = Math.cos(th), s = Math.sin(th); const center = [cu * c - cv * s, cu * s + cv * c];
  if (hv > hu) { th += Math.PI / 2; [hu, hv] = [hv, hu]; }
  return { th, deg: th * 180 / Math.PI, c: center, hu, hv, u: [Math.cos(th), Math.sin(th)], v: [-Math.sin(th), Math.cos(th)] };
}
function alongLine(pts, step) { // evenly spaced points along a polyline (SVG coordinates)
  const out = []; let carry = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const a = [pts[i][0], -pts[i][1]], b = [pts[i + 1][0], -pts[i + 1][1]]; const L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (!L) continue;
    let t = carry ? step - carry : 0;
    for (; t <= L; t += step) out.push([a[0] + (b[0] - a[0]) * t / L, a[1] + (b[1] - a[1]) * t / L]);
    carry = (carry + L) % step;
  }
  const z = pts[pts.length - 1]; out.push([z[0], -z[1]]); return out;
}

const AREA = {
  grass: { base: 'i-lawn', fill: ['stripes', 'grass'], edge: 'i-lawn-e' },
  rough: { base: 'i-rough', fill: ['rough'] },
  meadow: { base: 'i-meadow', fill: ['meadow'] },
  firepit: { base: 'i-ash', fill: [], ring: true },
  mulch: { base: 'i-mulch', fill: ['mulch'], edge: 'i-e-bed' },
  garden: { base: 'i-soil', fill: ['garden'], edge: 'i-e-bed' },
  bushes: { base: 'i-bush', fill: ['bushes'], shadow: 0.45 },
  woods: { base: 'i-wood', fill: ['woods'], shadow: 0.8 },
  stone: { base: 'i-stone', fill: ['gravel'], edge: 'i-e-stone' },
  dirt: { base: 'i-dirt', fill: ['dirt'] },
  sand: { base: 'i-sand', fill: ['sand'], edge: 'i-e-sand' },
  patio: { base: 'i-grout', fill: ['patio'], edge: 'i-e-stone', oriented: true },
  concrete: { base: 'i-conc', fill: [], edge: 'i-e-conc', oriented: true },
  steps: { base: 'i-st-b', fill: [], edge: 'i-e-step', shadow: 0.25, oriented: true },
  deck: { base: 'i-dgap', fill: ['deck'], edge: 'i-e-deck', shadow: 0.4, oriented: true },
  water: { base: 'i-water', fill: ['water'], edge: 'i-e-water' }
};
const AREA_ORDER = ['woods', 'rough', 'meadow', 'grass', 'dirt', 'sand', 'water', 'stone', 'mulch', 'garden', 'bushes', 'patio', 'concrete', 'deck', 'steps', 'firepit'];

const centroidOf = pts => { let x = 0, y = 0; pts.forEach(p => { x += p[0]; y += p[1]; }); return [x / pts.length, y / pts.length]; };
function areaSVG(id, f) {
  const A = AREA[f.look] || AREA.grass; const d = ptsD(f.pts, true); let s = '';
  if (A.shadow) s += `<path class="i-ash" d="${d}" transform="translate(${A.shadow} ${-A.shadow})"/>`;
  s += `<path class="${A.base}" d="${d}"/>`;
  if (A.oriented && f.pts.length > 2) {
    const ax = mainAxis(f.pts); const pid = `${id}-o-${hash(f.id)}`;
    const tile = f.look === 'deck' ? [3.6, 0.56, deckTile(3.6, 0.56)] : f.look === 'concrete' ? [1.2, 1.2, concTile()] : f.look === 'steps' ? [0.32, 1, stepTile()] : [1.2, 1.2, pavers(1.2, 1.2)];
    s += `<pattern id="${pid}" patternUnits="userSpaceOnUse" width="${tile[0]}" height="${tile[1]}" patternTransform="rotate(${f3(ax.deg)})">${tile[2]}</pattern><path d="${d}" fill="url(#${pid})"/>`;
  } else for (const p of A.fill) s += `<path d="${d}" fill="url(#${id}-${p})"/>`;
  if (A.ring) s += `<path class="i-ember" d="${d}" transform="translate(${f3(centroidOf(f.pts)[0] * 0.12)} ${f3(-centroidOf(f.pts)[1] * 0.12)}) scale(.88)"/><path class="i-fp-sh" d="${d}" transform="translate(.06 -.06)"/><path class="i-fp-m" d="${d}"/><path class="i-fp-s" d="${d}"/>`;
  if (A.edge) s += `<path class="${A.edge}" d="${d}"/>`;
  return s;
}
function lineSVG(id, f, top) {
  const d = ptsD(f.pts, false); const w = f.w || LINE_W[f.look] || 0.2; let s = '';
  if (f.look === 'path') return top ? '' : `<path class="i-pa-e" d="${d}" style="stroke-width:${f3(w + 0.16)}"/><path class="i-pa" d="${d}" style="stroke-width:${f3(w)}"/><path d="${d}" fill="none" stroke="url(#${id}-gravel)" stroke-linecap="round" stroke-linejoin="round" style="stroke-width:${f3(w)}"/>`;
  if (!top) return '';
  if (f.look === 'hedge') return `<path class="i-lsh" d="${d}" transform="translate(${f3(w * 0.3)} ${f3(-w * 0.3)})" style="stroke-width:${f3(w)}"/><path class="i-hg" d="${d}" style="stroke-width:${f3(w)}"/><path d="${d}" fill="none" stroke="url(#${id}-bushes)" stroke-linecap="round" stroke-linejoin="round" style="stroke-width:${f3(w)}"/>`;
  if (f.look === 'wall') return `<path class="i-lsh" d="${d}" transform="translate(.28 -.28)" style="stroke-width:${f3(w)}"/><path class="i-wl-m" d="${d}" style="stroke-width:${f3(w)}"/><path class="i-wl-s" d="${d}" style="stroke-width:${f3(w - 0.06)};stroke-dasharray:.52 .04"/><path class="i-wl-t" d="${d}" style="stroke-width:${f3(w * 0.22)};stroke-dasharray:.52 .04"/>`;
  if (f.look === 'slide') {
    const z = f.pts[f.pts.length - 1], a = f.pts[f.pts.length - 2]; const L = Math.hypot(z[0] - a[0], z[1] - a[1]) || 1; const ux = (z[0] - a[0]) / L, uy = (z[1] - a[1]) / L;
    const lip = `M${f3(z[0] - ux * 0.25)} ${f3(-(z[1] - uy * 0.25))}L${f3(z[0])} ${f3(-z[1])}`;
    return `<path class="i-lsh" d="${d}" transform="translate(.35 -.35)" style="stroke-width:${f3(w)}"/><path class="i-sl-r" d="${d}" style="stroke-width:${f3(w)}"/><path class="i-sl-b" d="${d}" style="stroke-width:${f3(w * 0.62)}"/><path class="i-sl-l" d="${lip}" style="stroke-width:${f3(w * 0.62)}"/><path class="i-sl-h" d="${d}" style="stroke-width:${f3(w * 0.14)}"/>`;
  }
  if (f.look === 'wire') { let p = ''; for (const q of alongLine(f.pts, 3)) p += circ(q[0], q[1], 0.06); return `<path class="i-wr" d="${d}" style="stroke-width:${f3(w)}"/><path class="i-wp" d="${p}"/>`; }
  let p = ''; for (const q of alongLine(f.pts, 2.44)) p += circ(q[0], q[1], 0.11);
  return `<path class="i-lsh" d="${d}" transform="translate(.2 -.2)" style="stroke-width:${f3(w + 0.04)}"/><path class="i-fn" d="${d}" style="stroke-width:${f3(w)}"/><path class="i-fp" d="${p}"/>`;
}
function buildingSVG(id, f) {
  if (!f.pts || f.pts.length < 3) return { sh: '', s: '' };
  const d = ptsD(f.pts, true); const ax = mainAxis(f.pts); const look = f.look === 'shed' ? 'shed' : 'house'; const key = hash(f.id);
  // the roof plane facing away from the light (north-east, SVG +x -y) is darker
  let v = ax.v; if (v[0] - v[1] < 0) v = [-v[0], -v[1]];
  const L = ax.hu + 2, H = ax.hv + 2, c = ax.c, u = ax.u;
  const half = `M${f3(c[0] - u[0] * L)} ${f3(c[1] - u[1] * L)}L${f3(c[0] + u[0] * L)} ${f3(c[1] + u[1] * L)}L${f3(c[0] + u[0] * L + v[0] * H)} ${f3(c[1] + u[1] * L + v[1] * H)}L${f3(c[0] - u[0] * L + v[0] * H)} ${f3(c[1] - u[1] * L + v[1] * H)}Z`;
  const ridge = `M${f3(c[0] - u[0] * L)} ${f3(c[1] - u[1] * L)}L${f3(c[0] + u[0] * L)} ${f3(c[1] + u[1] * L)}`;
  const sh = `<path class="i-bsh" d="${d}" transform="translate(${look === 'house' ? '.9 -.9' : '.45 -.45'})"/>`;
  const s = `<pattern id="${id}-sg-${key}" patternUnits="userSpaceOnUse" width=".66" height=".56" patternTransform="rotate(${f3(ax.deg)})">${shingleTile()}</pattern><clipPath id="${id}-cp-${key}"><path d="${d}"/></clipPath>`
    + `<path class="i-rf ${look}" d="${d}"/><path d="${d}" fill="url(#${id}-sg-${key})"/><g clip-path="url(#${id}-cp-${key})"><path class="i-rf-shade" d="${half}"/><path class="i-rf-ridge ${look}" d="${ridge}"/><path class="i-rf-in" d="${d}"/></g><path class="i-rf-edge ${look}" d="${d}"/>`;
  return { sh, s };
}
// Winter look for leafy trees: trunk, tapered limbs, forks and twigs, with a faint dashed ring where the leaves reach.
function winterTree(f) {
  const R = rng(hash(f.id) ^ 0x51ed); const r = Math.max(0.6, f.r || 2), x = f.cx, y = -f.cy;
  const tr = Math.min(0.42, 0.14 + r * 0.05), n = 6 + Math.floor(R() * 3), a0 = R() * 6.283;
  let limbs = '', forks = '', twigs = '';
  const q = (t, a, b, c) => (1 - t) * (1 - t) * a + 2 * (1 - t) * t * b + t * t * c;
  const twig = (px, py, a, l) => { for (const o of [-0.55, 0.5]) { const ta = a + o + (R() - 0.5) * 0.4, tl = l * (0.6 + R() * 0.5); twigs += `M${f3(px)} ${f3(py)}l${f3(Math.cos(ta) * tl)} ${f3(Math.sin(ta) * tl)}`; } };
  for (let i = 0; i < n; i++) {
    const a = a0 + i / n * 6.283 + (R() - 0.5) * 0.5, L = r * (0.7 + R() * 0.25), bend = (R() - 0.5) * 0.6;
    const sx = x + Math.cos(a) * tr * 0.5, sy = y + Math.sin(a) * tr * 0.5, ex = x + Math.cos(a) * L, ey = y + Math.sin(a) * L;
    const mx = x + Math.cos(a + bend) * L * 0.5, my = y + Math.sin(a + bend) * L * 0.5, w0 = tr * 0.55, nx = -Math.sin(a), ny = Math.cos(a);
    limbs += `M${f3(sx + nx * w0)} ${f3(sy + ny * w0)}Q${f3(mx + nx * w0 * 0.4)} ${f3(my + ny * w0 * 0.4)} ${f3(ex)} ${f3(ey)}Q${f3(mx - nx * w0 * 0.4)} ${f3(my - ny * w0 * 0.4)} ${f3(sx - nx * w0)} ${f3(sy - ny * w0)}Z`;
    twig(ex, ey, a, r * 0.12);
    const k = 2 + Math.floor(R() * 2);
    for (let j = 0; j < k; j++) {
      const t = 0.3 + R() * 0.5, px = q(t, sx, mx, ex), py = q(t, sy, my, ey);
      const fa = a + bend * t + (R() < 0.5 ? -1 : 1) * (0.45 + R() * 0.5), fl = L * (1 - t) * (0.55 + R() * 0.4);
      const fx = px + Math.cos(fa) * fl, fy = py + Math.sin(fa) * fl;
      forks += `M${f3(px)} ${f3(py)}Q${f3((px + fx) / 2 + Math.cos(fa + 0.3) * fl * 0.08)} ${f3((py + fy) / 2 + Math.sin(fa + 0.3) * fl * 0.08)} ${f3(fx)} ${f3(fy)}`;
      twig(fx, fy, fa, r * 0.1);
    }
  }
  const o = f3(r * 0.25), sh = `<g transform="translate(${o} ${-o})"><path class="i-wb-sh" d="${limbs}"/><path class="i-wt-sh" d="${forks}" style="stroke-width:.07"/></g>`;
  const fw = f3(Math.min(0.09, 0.04 + r * 0.01));
  return { sh, s: `<path class="i-wdrip" d="${circ(x, y, r)}"/><path class="i-wb" d="${limbs}"/><path class="i-wt" d="${forks}" style="stroke-width:${fw}"/><path class="i-wt" d="${twigs}" style="stroke-width:.025"/><path class="i-wtrunk" d="${circ(x, y, tr)}"/><path class="i-wtrunk-h" d="${circ(x - tr * 0.25, y + tr * 0.25, tr * 0.45)}"/>` };
}
function treeSVG(f, opts = {}) {
  if (opts.winter && (f.look || 'leafy') === 'leafy') return winterTree(f);
  const R = rng(hash(f.id) ^ 0x9e37); const r = Math.max(0.4, f.r || 2), x = f.cx, y = -f.cy;
  if (f.look === 'stump') {
    const rr = Math.max(0.15, r); let rings = ''; for (let i = 1; i <= 3; i++) rings += circ(x - rr * 0.06, y + rr * 0.04, rr * 0.72 * i / 3.4);
    const a = R() * 6.28; const crack = `M${f3(x)} ${f3(y)}l${f3(Math.cos(a) * rr * 0.7)} ${f3(Math.sin(a) * rr * 0.7)}`;
    return { sh: `<path class="i-tsh" d="${circ(x + rr * 0.35, y - rr * 0.35, rr)}"/>`, s: `<path class="i-sp-bark" d="${circ(x, y, rr)}"/><path class="i-sp-top" d="${circ(x - rr * 0.05, y + rr * 0.05, rr * 0.8)}"/><path class="i-sp-ring" d="${rings}"/><path class="i-sp-ring" d="${crack}"/>` };
  }
  if (f.look === 'pine') {
    const n = 11 + Math.floor(R() * 4); const star = (sc, rot) => { let d = ''; for (let i = 0; i < n * 2; i++) { const a = (i + rot) / (n * 2) * Math.PI * 2, rr = r * sc * (i % 2 ? 0.7 : 0.94 + R() * 0.08); d += (i ? 'L' : 'M') + f3(x + Math.cos(a) * rr) + ' ' + f3(y + Math.sin(a) * rr); } return d + 'Z'; };
    const main = star(1, 0);
    return { sh: `<path class="i-tsh" d="${main}" transform="translate(${f3(r * 0.42)} ${f3(-r * 0.42)})"/>`, s: `<path class="i-pn-d" d="${main}"/><path class="i-pn-m" d="${star(0.74, 0.5)}" transform="translate(${f3(-r * 0.06)} ${f3(r * 0.06)})"/><path class="i-pn-l" d="${star(0.42, 0.25)}" transform="translate(${f3(-r * 0.1)} ${f3(r * 0.1)})"/><path class="i-pn-c" d="${circ(x, y, r * 0.07)}"/>` };
  }
  const sh = f.look === 'shrub'; const cl = sh ? ['i-sb-d', 'i-sb-m', 'i-sb-l', 'i-sb-x'] : ['i-tr-d', 'i-tr-m', 'i-tr-l', 'i-tr-x'];
  const n = (sh ? 9 : 7) + Math.floor(R() * 3); const lobes = []; const a0 = R() * 6.28;
  for (let i = 0; i < n; i++) { const lr = r * (0.36 + R() * 0.12), a = a0 + i / n * Math.PI * 2 + (R() - 0.5) * 0.4; const dd = r - lr; lobes.push([x + Math.cos(a) * dd, y + Math.sin(a) * dd, lr]); }
  const body = sc => circ(x, y, r * 0.66 * sc) + lobes.map(l => circ(x + (l[0] - x) * sc, y + (l[1] - y) * sc, l[2] * sc)).join('');
  let hi = ''; for (let i = 0; i < 4; i++) { const a = 2.36 + (R() - 0.5) * 1.3, q = r * (0.3 + R() * 0.25); hi += circ(x + Math.cos(a) * q, y + Math.sin(a) * q, r * (0.16 + R() * 0.08)); }
  let tex = ''; for (let i = 0; i < 9; i++) { const a = R() * 6.28, q = r * Math.sqrt(R()) * 0.8; tex += circ(x + Math.cos(a) * q, y + Math.sin(a) * q, r * 0.05); }
  const main = body(1);
  return { sh: `<path class="i-tsh" d="${main}" transform="translate(${f3(r * (sh ? 0.3 : 0.4))} ${f3(-r * (sh ? 0.3 : 0.4))})"/>`, s: `<path class="${cl[0]}" d="${main}"/><path class="${cl[1]}" d="${body(0.8)}" transform="translate(${f3(-r * 0.08)} ${f3(r * 0.08)})"/><path class="${cl[2]}" d="${hi}"/><path class="${cl[3]}" d="${tex}"/>` };
}

/* ---------- the whole yard ---------- */
// Returns { ground, top }: ground goes under the slope shading, top goes over it.
// Contour paths are built once per data set: thin every foot, heavier every `major` feet.
let ctCache = { src: null };
export function contourPaths(lines, major = 5) {
  if (ctCache.src !== lines || ctCache.major !== major) { let mi = '', ma = ''; for (const c of lines) { const d = 'M' + c.p.map(p => `${p[0]} ${-p[1]}`).join('L'); if (c.ft % major === 0) ma += d; else mi += d; } ctCache = { src: lines, major, minor: mi, majorD: ma }; }
  return { minor: ctCache.minor, major: ctCache.majorD };
}
export function illMarkup(id, c, opts = {}) {
  if (!c) return { ground: '', top: '' };
  let g = '', bsh = '', bld = '', tsh = '', trees = '', lines = '';
  const bnd = c.features.find(f => f.type === 'boundary');
  if (bnd && bnd.pts.length > 2) g += areaSVG(id, Object.assign({}, bnd, { look: bnd.look || 'grass' }));
  const areas = c.features.filter(f => f.type === 'area' && f.pts && f.pts.length > 2).map((f, i) => ({ f, i })).sort((a, b) => (AREA_ORDER.indexOf(a.f.look) - AREA_ORDER.indexOf(b.f.look)) || (a.i - b.i));
  for (const { f } of areas) g += areaSVG(id, f);
  for (const f of c.features) {
    if (f.type === 'line' && f.pts && f.pts.length > 1) { g += lineSVG(id, f, false); lines += lineSVG(id, f, true); }
    else if (f.type === 'building') { const b = buildingSVG(id, f); bsh += b.sh; bld += b.s; }
    else if (f.type === 'tree' && f.shape === 'circle') { const t = treeSVG(f, opts); tsh += t.sh; trees += t.s; }
  }
  // fine contour lines and a soft shadow just inside the course edge, both kept inside the course
  if (bnd && bnd.pts.length > 2) {
    const d = ptsD(bnd.pts, true); const ct = opts.contours ? contourPaths(opts.contours.lines, opts.contours.major) : null;
    g += `<clipPath id="${id}-bclip"><path d="${d}"/></clipPath><g clip-path="url(#${id}-bclip)">`
      + (ct ? `<path class="ct on-ill" d="${ct.minor}" vector-effect="non-scaling-stroke"/><path class="ct ctm on-ill" d="${ct.major}" vector-effect="non-scaling-stroke"/>` : '')
      + `<path class="i-edge1" d="${d}"/><path class="i-edge2" d="${d}"/></g><path class="i-edge3" d="${d}"/>`;
  }
  return { ground: g, top: lines + bsh + bld + tsh + trees };
}
