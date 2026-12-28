// The lie of the land: USGS lidar heights, turned into one watertight surface that the ground mesh, feet and every object share.
import { THREE, U, lerp } from './util.js';

const NX = 1537, NZ = 2049, S = 2100 / 2048, X0 = -720, Z0 = -1000, SZ = 1024, W2 = 769, N2 = 1025;
let H = null, B = null, G = null, E = null, base = [];
const gh = (i, j) => G[j * W2 + (i < W2 ? i : W2 - 1)];
const samp = (A, x, z) => { let u = (x - X0) / S, v = (z - Z0) / S; u = u < 0 ? 0 : u > NX - 1.001 ? NX - 1.001 : u; v = v < 0 ? 0 : v > NZ - 1.001 ? NZ - 1.001 : v; const i = u | 0, j = v | 0, f = u - i, g = v - j, o = j * NX + i; return (A[o] * (1 - f) + A[o + 1] * f) * (1 - g) + (A[o + NX] * (1 - f) + A[o + NX + 1] * f) * g; };
export const lift = (x, z) => H ? seat(x, z, samp(H, x, z)) : 0;      // ground level
export const liftB = (x, z) => B ? samp(B, x, z) : 0;     // the same, but level under and right around each building
export const floorOf = i => base[i] ?? 0;

// Stairs are finer than the grid: along the foot (and the head) of each one the paving runs on a straight line that meets the step, and eases into the land within RUN metres.
const RUN = 1.6, CW = 1520 / 4; let Z = null, ZL = []; const mark = (s, f) => { const [x, z, nx, nz, w, n, r, lo, hi, ty, land] = s, run = r / Math.max(1, n - 1); if (ty === 2) return; f(x, z, -nx, -nz, r / 2 + run / 2, w / 2, lo, run / 2 + .1, .03); if (ty === 0) f(x, z, nx, nz, r / 2 + Math.max(land, .25), w / 2, hi, .1, -.006); };
function seats(steps) {
  Z = null; ZL = []; const G = new Int32Array(CW * 540).fill(-1), L = [], over = (x, z, me) => steps.some(s => s !== me && Math.abs((x - s[0]) * s[2] + (z - s[1]) * s[3]) < s[6] / 2 && Math.abs(-(x - s[0]) * s[3] + (z - s[1]) * s[2]) < s[4] / 2);
  for (const s of steps) mark(s, (x, z, nx, nz, a, w, ref, inn, up) => {
    const at = (u, d) => [x - nz * u + nx * (a + d), z + nx * u + nz * (a + d)], N = Math.max(4, Math.min(24, Math.ceil(w))), V = []; let su = 0, sy = 0, suu = 0, suy = 0; for (let i = 0; i <= N; i++) { const u = (i / N * 2 - 1) * w, q = at(u, RUN), y = samp(H, q[0], q[1]); V.push(y); su += u; sy += y; suu += u * u; suy += u * y; }
    const m = V.length; let c1 = w > 1.5 ? suy / suu : 0; c1 = Math.max(-.06, Math.min(.06, c1)); const c0 = V.slice().sort((p, q) => p - q)[m >> 1]; if (Math.abs(c0 - ref) > .35) return; const shut = [-.8, 0, .8].some(k => { const q = at(k * w, RUN); return over(q[0], q[1], s); });
    const o = { x, z, nx, nz, a, w, c0, c1, lo: ref - .14, hi: ref + up, inn, shut }, k = L.push(o) - 1, R = w + 1, X = [], Y = []; for (const u of [-R, R]) for (const d of [-inn, RUN]) { const q = at(u, d); X.push(q[0]); Y.push(q[1]); }
    for (let i = Math.floor((Math.min(...X) - X0) / 4); i <= (Math.max(...X) - X0) / 4; i++) for (let j = Math.floor((Math.min(...Y) - Z0) / 4); j <= (Math.max(...Y) - Z0) / 4; j++) if (i >= 0 && j >= 0 && i < CW && j < 540) { const c = j * CW + i; if (G[c] < 0) G[c] = ZL.push([]) - 1; ZL[G[c]].push(o); }
  });
  Z = G; return L;
}
const zoneAt = (x, z) => { if (!Z) return null; const i = (x - X0) / 4 | 0, j = (z - Z0) / 4 | 0; if (i < 0 || j < 0 || i >= CW || j >= 540) return null; const c = Z[j * CW + i]; return c < 0 ? null : ZL[c]; };
function seat(x, z, y) {
  const L = zoneAt(x, z); if (!L) return y; let B1 = null, D1 = 9, F1 = 0, B2 = null, D2 = 9, F2 = 0; // the two nearest, the nearest laid on last
  for (const o of L) { const dx = x - o.x, dz = z - o.z, d = dx * o.nx + dz * o.nz - o.a, la = Math.abs(-dx * o.nz + dz * o.nx) - o.w; if (d < -o.inn || d >= RUN || la >= .8) continue; const f = la <= .05 ? 1 : 1 - (la - .05) / .75, e = Math.max(d, 0); if (e < D1) { B2 = B1; D2 = D1; F2 = F1; B1 = o; D1 = e; F1 = f; } else if (e < D2) { B2 = o; D2 = e; F2 = f; } }
  if (B2) y = laid(B2, D2, F2, x, z, y); return B1 ? laid(B1, D1, F1, x, z, y) : y;
}
function laid(o, d, f, x, z, y) { const dx = x - o.x, dz = z - o.z, u = -dx * o.nz + dz * o.nx, t = Math.max(o.lo, Math.min(o.hi, o.c0 + o.c1 * u)), far = o.shut ? t : samp(H, o.x - o.nz * u + o.nx * (o.a + RUN), o.z + o.nx * u + o.nz * (o.a + RUN)), v = t + (far - t) * d / RUN; return y + (v - y) * f; }
export const seated = (x, z) => { const L = zoneAt(x, z); if (L) for (const o of L) { const dx = x - o.x, dz = z - o.z, d = dx * o.nx + dz * o.nz - o.a; if (d > -o.inn - .01 && d < RUN + .01 && Math.abs(-dx * o.nz + dz * o.nx) < o.w + .81) return true; } return false; };

export function loadTerrain(buf, rel, campus) {
  const q = new Uint8Array(buf), n = W2 * N2, m = NX * NZ; G = new Float32Array(n); const a = new Int32Array(n); base = rel.base;
  for (let j = 0, o = 0; j < N2; j++) for (let i = 0; i < W2; i++, o++) { const z = q[o] | q[n + o] << 8, d = (z >> 1) ^ -(z & 1), p = i && j ? a[o - 1] + a[o - W2] - a[o - W2 - 1] : i ? a[o - 1] : j ? a[o - W2] : 0; a[o] = p + d; G[o] = a[o] / 200; }
  // right-triangulated irregular network: few triangles where the land is even, many where it is not
  const fine = new Uint8Array(N2 * N2); for (const s of rel.steps) mark(s, (x, z, nx, nz, a, w) => { const R = Math.hypot(w + 2, 3.5), cx = x + nx * (a + 1), cz = z + nz * (a + 1); for (let i = Math.max(0, Math.floor((cx - R - X0) / 2 / S)); i <= Math.min(W2 - 1, (cx + R - X0) / 2 / S); i++) for (let j = Math.max(0, Math.floor((cz - R - Z0) / 2 / S)); j <= Math.min(N2 - 1, (cz + R - Z0) / 2 / S); j++) { const dx = X0 + i * 2 * S - x, dz = Z0 + j * 2 * S - z, d = dx * nx + dz * nz - a; if (d > -1.2 && d < 3 && Math.abs(-dx * nz + dz * nx) < w + 2) fine[j * N2 + i] = 1; } });
  E = new Float32Array(N2 * N2); const nT = SZ * SZ * 2 - 2, nP = nT - SZ * SZ;
  for (let i = nT - 1; i >= 0; i--) {
    let id = i + 2, ax = 0, ay = 0, bx = 0, by = 0, cx = 0, cy = 0; if (id & 1) bx = by = cx = SZ; else ax = ay = cy = SZ;
    while ((id >>= 1) > 1) { const mx = (ax + bx) >> 1, my = (ay + by) >> 1; if (id & 1) { bx = ax; by = ay; ax = cx; ay = cy; } else { ax = bx; ay = by; bx = cx; by = cy; } cx = mx; cy = my; }
    const mx = (ax + bx) >> 1, my = (ay + by) >> 1, o = my * N2 + mx; let e = Math.abs((gh(ax, ay) + gh(bx, by)) / 2 - gh(mx, my)) * (campus(X0 + mx * 2 * S, Z0 + my * 2 * S) ? 3.2 : 2);
    if (mx > W2) e = 0; else if (fine[o]) e = 1; if (e > E[o]) E[o] = e;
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
  const V = H.slice(); for (const o of seats(rel.steps)) { const R = Math.hypot(o.w + 1, 2), cx = o.x + o.nx * (o.a + .8), cz = o.z + o.nz * (o.a + .8); for (let j = Math.max(0, Math.ceil((cz - R - Z0) / S)); j <= Math.min(NZ - 1, (cz + R - Z0) / S); j++) for (let i = Math.max(0, Math.ceil((cx - R - X0) / S)); i <= Math.min(NX - 1, (cx + R - X0) / S); i++) V[j * NX + i] = lift(X0 + i * S, Z0 + j * S); }
  const D = new Uint16Array(m * 2), hf = THREE.DataUtils.toHalfFloat; for (let i = 0; i < m; i++) { D[i * 2] = hf(V[i]); D[i * 2 + 1] = hf(B[i]); }
  const t = new THREE.DataTexture(D, NX, NZ, THREE.RGFormat, THREE.HalfFloatType); t.minFilter = t.magFilter = THREE.LinearFilter; t.generateMipmaps = false; t.unpackAlignment = 4; t.needsUpdate = true;
  U.uLift.value = t; U.uLi.value.set(X0 - S / 2, Z0 - S / 2, 1 / (S * NX), 1 / (S * NZ)); return leaves;
}
const TH = .11;

// Cut one flat triangle (metres) along the network and hand every piece on: emit(points [x,z,...], height function, number of the network triangle)
export function drape(P, emit) {
  const Q = P.map((v, i) => (v - (i & 1 ? Z0 : X0)) / (2 * S));
  const split = (Q, cx, cy, mx, my, sg) => { // part of Q on the side sg of the line c-m
    const o = [], n = Q.length, dx = mx - cx, dy = my - cy; let px = Q[n - 2], py = Q[n - 1], pd = ((px - cx) * dy - (py - cy) * dx) * sg;
    for (let i = 0; i < n; i += 2) { const x = Q[i], y = Q[i + 1], d = ((x - cx) * dy - (y - cy) * dx) * sg; if ((d > 1e-7 && pd < -1e-7) || (d < -1e-7 && pd > 1e-7)) { const t = pd / (pd - d); o.push(px + (x - px) * t, py + (y - py) * t); } if (d >= -1e-7) o.push(x, y); px = x; py = y; pd = d; } return o;
  };
  const rec = (Q, ax, ay, bx, by, cx, cy) => {
    const mx = (ax + bx) >> 1, my = (ay + by) >> 1;
    if (Math.abs(ax - cx) + Math.abs(ay - cy) > 1 && E[my * N2 + mx] > TH) {
      const dx = mx - cx, dy = my - cy, sg = (ax - cx) * dy - (ay - cy) * dx > 0 ? 1 : -1; let lo = 1e9, hi = -1e9; for (let i = 0; i < Q.length; i += 2) { const d = ((Q[i] - cx) * dy - (Q[i + 1] - cy) * dx) * sg; if (d < lo) lo = d; if (d > hi) hi = d; }
      if (lo >= -1e-6) rec(Q, cx, cy, ax, ay, mx, my); else if (hi <= 1e-6) rec(Q, bx, by, cx, cy, mx, my); else { const A = split(Q, cx, cy, mx, my, sg), C = split(Q, cx, cy, mx, my, -sg); if (A.length > 5) rec(A, cx, cy, ax, ay, mx, my); if (C.length > 5) rec(C, bx, by, cx, cy, mx, my); } return;
    }
    const A = gh(ax, ay), Bh = gh(bx, by), C = gh(cx, cy), D = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy); emit(Q, (x, y) => { const u = ((by - cy) * (x - cx) + (cx - bx) * (y - cy)) / D, v = ((cy - ay) * (x - cx) + (ax - cx) * (y - cy)) / D; return A * u + Bh * v + C * (1 - u - v); }, (((ax + bx) * 32768 + (ay + by)) * 2 + ((ax - bx || ay - by) > 0 ? 1 : 0)));
  };
  let up = false, dn = false; for (let i = 0; i < Q.length; i += 2) { if (Q[i] - Q[i + 1] > 1e-6) up = true; if (Q[i] - Q[i + 1] < -1e-6) dn = true; }
  if (!dn) rec(Q, 0, 0, SZ, SZ, SZ, 0); else if (!up) rec(Q, SZ, SZ, 0, 0, 0, SZ); else { const A = split(Q, 0, 0, SZ, SZ, 1), C = split(Q, 0, 0, SZ, SZ, -1); const isUp = q => { let s = 0; for (let i = 0; i < q.length; i += 2) s += q[i] - q[i + 1]; return s > 0; }; for (const q of [A, C]) if (q.length > 5) isUp(q) ? rec(q, 0, 0, SZ, SZ, SZ, 0) : rec(q, SZ, SZ, 0, 0, 0, SZ); }
}
export const toX = u => X0 + u * 2 * S, toZ = v => Z0 + v * 2 * S;
