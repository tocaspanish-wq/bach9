// Coordinate helpers: UTM (GRS80/WGS84), Web Mercator, tiles. Course "local" coords are UTM metres minus the course origin.
export const FT = 3.28084;
const A = 6378137, F = 1 / 298.257222101, E2 = F * (2 - F), EP2 = E2 / (1 - E2), K0 = 0.9996;
const R = Math.PI / 180;
export function llToUtm(lat, lon, zone) {
  const phi = lat * R, lam = lon * R, lam0 = (-183 + 6 * zone) * R;
  const s = Math.sin(phi), c = Math.cos(phi), t = Math.tan(phi);
  const N = A / Math.sqrt(1 - E2 * s * s), T = t * t, C = EP2 * c * c, Aa = c * (lam - lam0);
  const e4 = E2 * E2, e6 = e4 * E2;
  const M = A * ((1 - E2 / 4 - 3 * e4 / 64 - 5 * e6 / 256) * phi - (3 * E2 / 8 + 3 * e4 / 32 + 45 * e6 / 1024) * Math.sin(2 * phi) + (15 * e4 / 256 + 45 * e6 / 1024) * Math.sin(4 * phi) - (35 * e6 / 3072) * Math.sin(6 * phi));
  const E = K0 * N * (Aa + (1 - T + C) * Aa ** 3 / 6 + (5 - 18 * T + T * T + 72 * C - 58 * EP2) * Aa ** 5 / 120) + 500000;
  const Nn = K0 * (M + N * t * (Aa * Aa / 2 + (5 - T + 9 * C + 4 * C * C) * Aa ** 4 / 24 + (61 - 58 * T + T * T + 600 * C - 330 * EP2) * Aa ** 6 / 720));
  return { E, N: Nn };
}
export function utmToLl(E, N, zone) {
  const x = E - 500000, y = N; const e4 = E2 * E2, e6 = e4 * E2;
  const M = y / K0, mu = M / (A * (1 - E2 / 4 - 3 * e4 / 64 - 5 * e6 / 256));
  const e1 = (1 - Math.sqrt(1 - E2)) / (1 + Math.sqrt(1 - E2));
  const p1 = mu + (3 * e1 / 2 - 27 * e1 ** 3 / 32) * Math.sin(2 * mu) + (21 * e1 * e1 / 16 - 55 * e1 ** 4 / 32) * Math.sin(4 * mu) + (151 * e1 ** 3 / 96) * Math.sin(6 * mu) + (1097 * e1 ** 4 / 512) * Math.sin(8 * mu);
  const s = Math.sin(p1), c = Math.cos(p1), t = Math.tan(p1);
  const N1 = A / Math.sqrt(1 - E2 * s * s), T1 = t * t, C1 = EP2 * c * c, R1 = A * (1 - E2) / Math.pow(1 - E2 * s * s, 1.5), D = x / (N1 * K0);
  const lat = p1 - (N1 * t / R1) * (D * D / 2 - (5 + 3 * T1 + 10 * C1 - 4 * C1 * C1 - 9 * EP2) * D ** 4 / 24 + (61 + 90 * T1 + 298 * C1 + 45 * T1 * T1 - 252 * EP2 - 3 * C1 * C1) * D ** 6 / 720);
  const lon = (-183 + 6 * zone) * R + (D - (1 + 2 * T1 + C1) * D ** 3 / 6 + (5 - 2 * C1 + 28 * T1 - 3 * C1 * C1 + 8 * EP2 + 24 * T1 * T1) * D ** 5 / 120) / c;
  return { lat: lat / R, lon: lon / R };
}
export const zoneOf = crs => { const m = /269(\d\d)$/.exec(crs || ''); return m ? +m[1] : 18; };
export function makeProj(origin) {
  const zone = zoneOf(origin.crs), E0 = origin.E, N0 = origin.N;
  return {
    toLocal(lat, lon) { const u = llToUtm(lat, lon, zone); return { x: u.E - E0, y: u.N - N0 }; },
    toLl(x, y) { return utmToLl(x + E0, y + N0, zone); }
  };
}
const RM = 6378137;
export const llTo3857 = (lat, lon) => ({ x: RM * lon * R, y: RM * Math.log(Math.tan(Math.PI / 4 + lat * R / 2)) });
export const m3857ToLl = (x, y) => ({ lat: (2 * Math.atan(Math.exp(y / RM)) - Math.PI / 2) / R, lon: x / RM / R });
const HALF = Math.PI * RM;
export function tileBounds3857(z, tx, ty) { const s = 2 * HALF / 2 ** z; return { x0: -HALF + tx * s, x1: -HALF + (tx + 1) * s, y1: HALF - ty * s, y0: HALF - (ty + 1) * s }; }
export function tileOf3857(z, x, y) { const s = 2 * HALF / 2 ** z; return { tx: Math.floor((x + HALF) / s), ty: Math.floor((HALF - y) / s) }; }
// affine (SVG matrix) placing an image of W x H px whose corners are given as local points tl, tr, bl (local y north)
export function affine(W, H, tl, tr, bl) {
  return [(tr.x - tl.x) / W, (-tr.y + tl.y) / W, (bl.x - tl.x) / H, (-bl.y + tl.y) / H, tl.x, -tl.y];
}
