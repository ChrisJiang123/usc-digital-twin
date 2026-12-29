// The lie of the land: USGS lidar heights, turned into one watertight surface that the ground mesh, feet and every object share.
import { THREE, U, lerp } from './util.js';

const NX = 1537, NZ = 2049, S = 2100 / 2048, X0 = -720, Z0 = -1000, SZ = 1024, W2 = 769, N2 = 1025, FS = S / 4, FZ = SZ * 8;
let H = null, B = null, G = null, E = null, base = [], SL = null, FH = null, FE = null, nf = 0;
const gh = (i, j) => G[j * W2 + (i < W2 ? i : W2 - 1)];
// Around stairs, ramps and walls the two-metre squares carry a quarter-metre grid of their own (SL: which square has one). i, j count quarter metres from here on.
const slot = (i, j) => { const a = i >> 3, b = j >> 3; return a < 768 && b < 1024 ? SL[b * 768 + a] : -1; };
const plane = (i, j) => { const a = i >> 3, b = j >> 3, u = (i & 7) / 8, v = (j & 7) / 8, p = gh(a, b), q = gh(a + 1, b), r = gh(a, Math.min(b + 1, N2 - 1)), s = gh(a + 1, Math.min(b + 1, N2 - 1)); return (a + b) & 1 ? u + v <= 1 ? p * (1 - u - v) + q * u + r * v : s * (u + v - 1) + r * (1 - u) + q * (1 - v) : u >= v ? p * (1 - u) + q * (u - v) + s * v : p * (1 - v) + r * (v - u) + s * u; };
const hF = (i, j) => { if (!((i | j) & 7)) return gh(i >> 3, j >> 3); const s = slot(i, j); return s < 0 ? plane(i, j) : FH[s * 64 + (j & 7) * 8 + (i & 7)]; };
const samp = (A, x, z) => { let u = (x - X0) / S, v = (z - Z0) / S; u = u < 0 ? 0 : u > NX - 1.001 ? NX - 1.001 : u; v = v < 0 ? 0 : v > NZ - 1.001 ? NZ - 1.001 : v; const i = u | 0, j = v | 0, f = u - i, g = v - j, o = j * NX + i; return (A[o] * (1 - f) + A[o + 1] * f) * (1 - g) + (A[o + NX] * (1 - f) + A[o + NX + 1] * f) * g; };
export const lift = (x, z) => { // ground level
  if (!H) return 0; const u = (x - X0) / FS, v = (z - Z0) / FS, i = Math.floor(u), j = Math.floor(v); if (i < 0 || j < 0 || i >= 6143 || j >= 8191) return samp(H, x, z); const s = slot(i, j); if (s < 0 || s >= nf) return samp(H, x, z);
  const f = u - i, g = v - j; return (hF(i, j) * (1 - f) + hF(i + 1, j) * f) * (1 - g) + (hF(i, j + 1) * (1 - f) + hF(i + 1, j + 1) * f) * g;
};
export const liftB = (x, z) => B ? samp(B, x, z) : 0;     // the same, but level under and right around each building
export const floorOf = i => base[i] ?? 0;

export function loadTerrain(buf, rel, campus) {
  const q = new Uint8Array(buf), n = W2 * N2, m = NX * NZ; G = new Float32Array(n); const a = new Int32Array(n); base = rel.base;
  for (let j = 0, o = 0; j < N2; j++) for (let i = 0; i < W2; i++, o++) { const z = q[o] | q[n + o] << 8, d = (z >> 1) ^ -(z & 1), p = i && j ? a[o - 1] + a[o - W2] - a[o - W2 - 1] : i ? a[o - 1] : j ? a[o - W2] : 0; a[o] = p + d; G[o] = a[o] / 200; }
  // right-triangulated irregular network: few triangles where the land is even, many where it is not
  E = new Float32Array(N2 * N2); quarter(q, 2 * n + 2 * m, buf); const nT = SZ * SZ * 2 - 2, nP = nT - SZ * SZ;
  for (let i = nT - 1; i >= 0; i--) {
    let id = i + 2, ax = 0, ay = 0, bx = 0, by = 0, cx = 0, cy = 0; if (id & 1) bx = by = cx = SZ; else ax = ay = cy = SZ;
    while ((id >>= 1) > 1) { const mx = (ax + bx) >> 1, my = (ay + by) >> 1; if (id & 1) { bx = ax; by = ay; ax = cx; ay = cy; } else { ax = bx; ay = by; bx = cx; by = cy; } cx = mx; cy = my; }
    const mx = (ax + bx) >> 1, my = (ay + by) >> 1, o = my * N2 + mx; let e = Math.abs((gh(ax, ay) + gh(bx, by)) / 2 - gh(mx, my)) * (campus(X0 + mx * 2 * S, Z0 + my * 2 * S) ? 3.2 : 2);
    if (mx > W2) e = 0; if (e > E[o]) E[o] = e;
    if (i < nP) { const l = ((ay + cy) >> 1) * N2 + ((ax + cx) >> 1), r = ((by + cy) >> 1) * N2 + ((bx + cx) >> 1); if (E[l] > E[o]) E[o] = E[l]; if (E[r] > E[o]) E[o] = E[r]; }
  }
  // the surface itself, on the fine grid
  H = new Float32Array(m); let leaves = 0;
  const fill = (ax, ay, bx, by, cx, cy) => {
    if (Math.min(ax, bx, cx) > W2) return; const mx = (ax + bx) >> 1, my = (ay + by) >> 1;
    if (Math.abs(ax - cx) + Math.abs(ay - cy) > 1 && E[my * N2 + mx] > TH) { fill(cx, cy, ax, ay, mx, my); fill(bx, by, cx, cy, mx, my); return; }
    leaves++; const x0 = Math.min(ax, bx, cx) * 2, x1 = Math.min(NX - 1, Math.max(ax, bx, cx) * 2), y0 = Math.min(ay, by, cy) * 2, y1 = Math.max(ay, by, cy) * 2, A = gh(ax, ay), Bh = gh(bx, by), C = gh(cx, cy), D = ((by - cy) * (ax - cx) + (cx - bx) * (ay - cy)) * 2;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const u = ((by - cy) * (x - 2 * cx) + (cx - bx) * (y - 2 * cy)) / D, v = ((cy - ay) * (x - 2 * cx) + (ax - cx) * (y - 2 * cy)) / D, w = 1 - u - v; if (u > -1e-6 && v > -1e-6 && w > -1e-6) H[y * NX + x] = A * u + Bh * v + C * w; }
  };
  fill(0, 0, SZ, SZ, SZ, 0); fill(SZ, SZ, 0, 0, 0, SZ);
  B = new Float32Array(m); const o0 = 2 * n; for (let j = 0, o = 0; j < NZ; j++) { let k = 0; for (let i = 0; i < NX; i++, o++) { k = (k + (q[o0 + o] | q[o0 + m + o] << 8)) & 65535; B[o] = k ? base[k - 1] : H[o]; } }
  const V = H.slice(); for (let s = 0; s < nf; s++) { const [a, b] = [Q0[s] % 768, Q0[s] / 768 | 0]; for (const [x, y] of [[0, 0], [4, 0], [0, 4], [4, 4]]) V[(b * 8 + y) / 4 * NX + (a * 8 + x) / 4] = hF(a * 8 + x, b * 8 + y); }
  const D = new Uint16Array(m * 2), hf = THREE.DataUtils.toHalfFloat; for (let i = 0; i < m; i++) { D[i * 2] = hf(V[i]); D[i * 2 + 1] = hf(B[i]); }
  const t = new THREE.DataTexture(D, NX, NZ, THREE.RGFormat, THREE.HalfFloatType); t.minFilter = t.magFilter = THREE.LinearFilter; t.generateMipmaps = false; t.unpackAlignment = 4; t.needsUpdate = true;
  U.uLift.value = t; U.uLi.value.set(X0 - S / 2, Z0 - S / 2, 1 / (S * NX), 1 / (S * NZ)); return leaves;
}
const TH = .11, KF = TH / .007; let Q0 = null; export let spill = 0;
// read the quarter-metre squares and find out how finely each has to be cut: errors are handed up from the smallest triangles to the largest, across the edges of the squares
function quarter(q, o, buf) {
  SL = new Int32Array(768 * 1024).fill(-1); const dv = new DataView(buf, buf.byteLength ? 0 : 0); spill = 0; nf = q.length > o + 4 ? dv.getUint32(q.byteOffset + o, true) : 0; const L = []; let k = 0; for (let s = 0; s < nf; s++) { k += dv.getUint32(q.byteOffset + o + 4 + s * 4, true); L.push(k); SL[k] = s; }
  for (let r = 0; r < 2; r++) for (const c of L.slice()) for (let y = -1; y < 2; y++) for (let x = -1; x < 2; x++) { const a = c % 768 + x, b = (c / 768 | 0) + y; if (a < 0 || b < 0 || a >= 768 || b >= 1024) continue; const d = b * 768 + a; if (SL[d] < 0) { SL[d] = L.length; L.push(d); } }
  Q0 = L; const ns = L.length; FH = new Float32Array(ns * 64); FE = new Float32Array(ns * 64); const p0 = o + 4 + nf * 4, p1 = p0 + nf * 64;
  for (let s = 0; s < ns; s++) { const a = L[s] % 768 * 8, b = (L[s] / 768 | 0) * 8; for (let e = 0; e < 64; e++) { const v = plane(a + (e & 7), b + (e >> 3)); let d = 0; if (s < nf) { const z = q[p0 + e * nf + s] | q[p1 + e * nf + s] << 8; d = ((z >> 1) ^ -(z & 1)) / 200; } FH[s * 64 + e] = v + d; } }
  const push = (i, j, e) => { if (!((i | j) & 7)) { const c = (j >> 3) * N2 + (i >> 3); if (i >= 0 && j >= 0 && e > E[c]) E[c] = e; return; } const s = i < 0 || j < 0 ? -1 : slot(i, j); if (s < 0) { if (e > TH) spill++; return; } const c = s * 64 + (j & 7) * 8 + (i & 7); if (e > FE[c]) FE[c] = e; };
  for (const w of [1, 2, 4]) { // middles of edges, then of diagonals
    for (let s = 0; s < ns; s++) { const a = L[s] % 768 * 8, b = (L[s] / 768 | 0) * 8; for (let y = 0; y < 8; y += w) for (let x = 0; x < 8; x += w) { const ox = x / w & 1, oy = y / w & 1; if (ox === oy) continue; const i = a + x, j = b + y, c = s * 64 + y * 8 + x, h = FH[c], e = Math.max(FE[c], Math.abs((ox ? hF(i - w, j) + hF(i + w, j) : hF(i, j - w) + hF(i, j + w)) / 2 - h) * KF); FE[c] = e; if (ox) { push(i, j - w, e); push(i, j + w, e); } else { push(i - w, j, e); push(i + w, j, e); } } }
    for (let s = 0; s < ns; s++) { const a = L[s] % 768 * 8, b = (L[s] / 768 | 0) * 8; for (let y = w; y < 8; y += 2 * w) for (let x = w; x < 8; x += 2 * w) { const i = a + x, j = b + y, c = s * 64 + y * 8 + x, ev = !(((i - w) / (2 * w) + (j - w) / (2 * w)) & 1), e = Math.max(FE[c], Math.abs((ev ? hF(i - w, j - w) + hF(i + w, j + w) : hF(i + w, j - w) + hF(i - w, j + w)) / 2 - FH[c]) * KF); FE[c] = e; if (ev) { push(i + w, j - w, e); push(i - w, j + w, e); } else { push(i - w, j - w, e); push(i + w, j + w, e); } } }
  }
}
const Eat = (i, j) => { if (!((i | j) & 7)) return E[(j >> 3) * N2 + (i >> 3)]; const s = slot(i, j); return s < 0 ? 0 : FE[s * 64 + (j & 7) * 8 + (i & 7)]; };

// Cut one flat triangle (metres) along the network and hand every piece on: emit(points [x,z,...], height function, number of the network triangle)
export function drape(P, emit) {
  const Q = P.map((v, i) => (v - (i & 1 ? Z0 : X0)) / FS);
  const split = (Q, cx, cy, mx, my, sg) => { // part of Q on the side sg of the line c-m
    const o = [], n = Q.length, dx = mx - cx, dy = my - cy; let px = Q[n - 2], py = Q[n - 1], pd = ((px - cx) * dy - (py - cy) * dx) * sg;
    for (let i = 0; i < n; i += 2) { const x = Q[i], y = Q[i + 1], d = ((x - cx) * dy - (y - cy) * dx) * sg; if ((d > 1e-7 && pd < -1e-7) || (d < -1e-7 && pd > 1e-7)) { const t = pd / (pd - d); o.push(px + (x - px) * t, py + (y - py) * t); } if (d >= -1e-7) o.push(x, y); px = x; py = y; pd = d; } return o;
  };
  const rec = (Q, ax, ay, bx, by, cx, cy) => {
    const mx = (ax + bx) >> 1, my = (ay + by) >> 1;
    if (Math.abs(ax - cx) + Math.abs(ay - cy) > 1 && Eat(mx, my) > TH) {
      const dx = mx - cx, dy = my - cy, sg = (ax - cx) * dy - (ay - cy) * dx > 0 ? 1 : -1; let lo = 1e9, hi = -1e9; for (let i = 0; i < Q.length; i += 2) { const d = ((Q[i] - cx) * dy - (Q[i + 1] - cy) * dx) * sg; if (d < lo) lo = d; if (d > hi) hi = d; }
      if (lo >= -1e-6) rec(Q, cx, cy, ax, ay, mx, my); else if (hi <= 1e-6) rec(Q, bx, by, cx, cy, mx, my); else { const A = split(Q, cx, cy, mx, my, sg), C = split(Q, cx, cy, mx, my, -sg); if (A.length > 5) rec(A, cx, cy, ax, ay, mx, my); if (C.length > 5) rec(C, bx, by, cx, cy, mx, my); } return;
    }
    const A = hF(ax, ay), Bh = hF(bx, by), C = hF(cx, cy), D = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy); emit(Q, (x, y) => { const u = ((by - cy) * (x - cx) + (cx - bx) * (y - cy)) / D, v = ((cy - ay) * (x - cx) + (ax - cx) * (y - cy)) / D; return A * u + Bh * v + C * (1 - u - v); }, (((ax + bx) * 32768 + (ay + by)) * 2 + ((ax - bx || ay - by) > 0 ? 1 : 0)));
  };
  let up = false, dn = false; for (let i = 0; i < Q.length; i += 2) { if (Q[i] - Q[i + 1] > 1e-6) up = true; if (Q[i] - Q[i + 1] < -1e-6) dn = true; }
  if (!dn) rec(Q, 0, 0, FZ, FZ, FZ, 0); else if (!up) rec(Q, FZ, FZ, 0, 0, 0, FZ); else { const A = split(Q, 0, 0, FZ, FZ, 1), C = split(Q, 0, 0, FZ, FZ, -1); const isUp = q => { let s = 0; for (let i = 0; i < q.length; i += 2) s += q[i] - q[i + 1]; return s > 0; }; for (const q of [A, C]) if (q.length > 5) isUp(q) ? rec(q, 0, 0, FZ, FZ, FZ, 0) : rec(q, FZ, FZ, 0, 0, 0, FZ); }
}
export const toX = u => X0 + u * FS, toZ = v => Z0 + v * FS;
