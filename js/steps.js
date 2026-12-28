// Real changes of level: surveyed stairs, basement stairwells, ramps, low walls, fences and the rail trench. All heights here are absolute.
import { THREE, Geo, M, clamp, lerp, inPoly, triangulate, area2, outset } from './util.js';
import { lift } from './terrain.js';

// the E Line: level with the street in the west, dropping into its trench towards Figueroa Street
let RT = null; export const railY = x => { if (x < -90 || !RT) return lift(x, 259); let i = 0; while (i + 1 < RT.length && RT[i + 1][0] < x) i++; const a = RT[i], b = RT[Math.min(i + 1, RT.length - 1)]; return a === b ? a[1] : lerp(a[1], b[1], clamp((x - a[0]) / (b[0] - a[0]), 0, 1)); };
export const platY = x => Math.max(railY(x) + 1, lift(x, 253.6) + .12, lift(x, 264.4) + .12);

const ST = 0xd5ccba, ED = 0xa79d8a, RL = 0x34383a, BK = 0x8f5a47, CP = 0xd9cfba;
export class Steps {
  constructor(rel, mats) {
    RT = rel.rail; this.r = rel; this.g = new Map(); this.solids = []; this.group = new THREE.Group(); const cells = new Map(), geo = (x, z) => { const k = Math.floor(x / 160) + ',' + Math.floor(z / 160); if (!cells.has(k)) cells.set(k, new Geo().frame(0, 0, 0, 0)); return cells.get(k); };
    const reg = (o, x0, z0, x1, z1) => { for (let i = Math.floor(x0 / 6); i <= Math.floor(x1 / 6); i++) for (let j = Math.floor(z0 / 6); j <= Math.floor(z1 / 6); j++) { const k = i * 4096 + j; this.g.has(k) ? this.g.get(k).push(o) : this.g.set(k, [o]); } };
    const box = (o, w, a, b) => { const X = [], Z = []; for (const u of [-w, w]) for (const v of [a, b]) { X.push(o.x - o.nz * u + o.nx * v); Z.push(o.z + o.nx * u + o.nz * v); } reg(o, Math.min(...X), Math.min(...Z), Math.max(...X), Math.max(...Z)); };
    const thin = (x0, z0, x1, z1, h, w = .07) => { const L = Math.hypot(x1 - x0, z1 - z0) || 1, a = -(z1 - z0) / L * w, b = (x1 - x0) / L * w; this.solids.push({ p: [x0 + a, z0 + b, x1 + a, z1 + b, x1 - a, z1 - b, x0 - a, z0 - b], h }); };
    // a handrail through points [x,y,z]: posts and two bars
    const rail = (G, P, h = .95, solid = true) => { G.mat(M.metal, RL); for (let i = 0; i + 1 < P.length; i++) { const [a, b] = [P[i], P[i + 1]], L = Math.hypot(b[0] - a[0], b[2] - a[2]); if (L < .05) continue; const up = (p, d) => [p[0], p[1] + d, p[2]]; G.rod(up(a, h), up(b, h), .022, 5); G.rod(up(a, h * .52), up(b, h * .52), .012, 4); const n = Math.max(1, Math.round(L / 1.6)); for (let k = i ? 1 : 0; k <= n; k++) { const t = k / n, p = [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]; G.rod(p, up(p, h), .018, 4); } if (solid) thin(a[0], a[2], b[0], b[2], 1.1, .04); } };
    for (const s of rel.steps) {
      const [x, z, nx, nz, w, n, r, lo, hi, ty, land] = s, o = { x, z, nx, nz, w: w / 2, n, r, lo, hi, ty, land, k: 's' }, G = geo(x, z), a = Math.atan2(nx, nz), rise = (hi - lo) / n, run = r / Math.max(1, n - 1), W = (u, y, v) => [x - nz * u + nx * v, y, z + nx * u + nz * v]; o.run = run;
      G.push().at(x, 0, z, a); const hw = w / 2;
      if (ty === 2) { // down to a basement door: the well is open, so it needs its own walls
        const e = r / 2 + .95; box(o, hw + .1, -r / 2, e); G.mat(M.conc, 0xa9a294); for (let i = 0; i < n; i++) { const y = hi - (i + 1) * rise, v = -r / 2 + i * run; G.box(-hw, lo - .1, v, hw, y, i === n - 1 ? e : v + run); G.mat(M.conc, 0x8f887b).box(-hw, y, v, hw, y + .004, v + .05); G.mat(M.conc, 0xa9a294); } const T = hi + .16; G.mat(M.conc, 0xb9b1a2); G.box(-hw - .2, lo - .1, -r / 2, -hw, T, e + .2); G.box(hw, lo - .1, -r / 2, hw + .2, T, e + .2); G.box(-hw, lo - .1, e, hw, T, e + .2); G.pop();
        rail(G, [W(-hw - .1, T, -r / 2), W(-hw - .1, T, e + .1), W(hw + .1, T, e + .1), W(hw + .1, T, -r / 2)], .92); continue;
      }
      box(o, hw, -r / 2 - .3, r / 2 + land); const base = lo - .45;
      for (let i = 0; i < n; i++) { const y = lo + (i + 1) * rise, v = -r / 2 + i * run - run * .5; const back = i === n - 1 ? r / 2 + Math.max(land, ty === 1 ? .02 : .25) : v + run; G.mat(M.stone, ST).box(-hw, base, v, hw, y, back); G.mat(M.conc, ED).box(-hw + .02, y, v + .015, hw - .02, y + .004, v + .055); }
      if (ty === 1 && w > 2.2 && hi - lo > .4) { G.mat(M.brick, BK); for (const q of [-1, 1]) { const u0 = q * hw, u1 = q * (hw + .32), A = Math.min(u0, u1), B = Math.max(u0, u1), v0 = -r / 2 - run * .5; G.mat(M.brick, BK).box(A, base, v0, B, hi + .04, r / 2 + land); G.mat(M.stone, CP).box(A - .04, hi + .04, v0 - .05, B + .04, hi + .14, r / 2 + land); const c = W(q * (hw + .16), 0, v0), d = W(q * (hw + .16), 0, r / 2 + land); thin(c[0], c[2], d[0], d[2], hi - lift(x, z) + .3, .16); } }
      G.pop(); const V = -r / 2 - run * .3, R = u => [W(u, lo + rise * .2, V), W(u, hi, r / 2)]; if (n >= 3 && hi - lo > .38) { if (w < 5) { if (!(ty === 1 && w > 2.2)) for (const q of [-1, 1]) rail(G, R(q * (hw - .06)), .92); else rail(G, R(0), .92, w < 3 ? false : true); } else { const c = Math.max(1, Math.round(w / 7)); for (let i = 0; i < c; i++) rail(G, R(-hw + (i + .5) * w / c), .92); } }
    }
    this.bars = this.solids.slice(); // stair walls and rails: doorways step aside from these
    // the rails of a ramp are open where a door or a flight of steps meets it
    const gaps = rel.gaps || [], open = (a, b) => { const o = [], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[2] - a[2]) / .1)); let s = -1; for (let i = 0; i <= n; i++) { const t = i / n, x = lerp(a[0], b[0], t), z = lerp(a[2], b[2], t), hit = gaps.some(([gx, gz, r, hw, d]) => { const dx = x - gx, dz = z - gz, u = dx * Math.cos(r) - dz * Math.sin(r), v = dx * Math.sin(r) + dz * Math.cos(r); return Math.abs(u) < hw && v > -.1 && v < d; }); if (!hit && s < 0) s = t; if ((hit || i === n) && s >= 0) { if (t - s > .02) o.push([s, hit ? (i - 1) / n : 1]); s = -1; } } return o.map(q => q.map(t => [0, 1, 2].map(k => lerp(a[k], b[k], t)))); };
    for (const [x0, z0, x1, z1, w, y0, y1, rl] of rel.ramps) {
      const L = Math.hypot(x1 - x0, z1 - z0), nx = (x1 - x0) / L, nz = (z1 - z0) / L, x = (x0 + x1) / 2, z = (z0 + z1) / 2, o = { x, z, nx, nz, w: w / 2, r: L, lo: y0, hi: y1, k: 'r' }, G = geo(x, z), hw = w / 2, W = (u, y, v) => [x - nz * u + nx * v, y, z + nx * u + nz * v]; box(o, hw, -L / 2, L / 2); const b = Math.min(y0, lift(x, z)) - .4;
      G.mat(M.conc, 0xcfc7b8); G.quad(W(hw, y0, -L / 2), W(-hw, y0, -L / 2), W(-hw, y1, L / 2), W(hw, y1, L / 2)); G.quad(W(-hw, y0, -L / 2), W(hw, y0, -L / 2), W(hw, y1, L / 2), W(-hw, y1, L / 2));
      for (const q of [-1, 1]) { const A = q * hw, B = q * (hw + .12), t = .12, F = (u, v, d) => W(u, (v < 0 ? y0 : y1) + d, v); const e = L / 2; G.mat(M.conc, 0xc2b9a8); const s1 = [F(A, -e, t), F(A, e, t), F(B, e, t), F(B, -e, t)], side = u => [W(u, b, -e), W(u, b, e), F(u, e, t), F(u, -e, t)]; for (const S of [s1, side(A), side(B)]) { G.quad(...S); G.quad(S[1], S[0], S[3], S[2]); } G.quad(W(A, b, e), W(B, b, e), F(B, e, t), F(A, e, t)); G.quad(W(B, b, e), W(A, b, e), F(A, e, t), F(B, e, t)); if (rl) for (const s of open(F(q * (hw + .06), -e, .1), F(q * (hw + .06), e, .1))) if (Math.hypot(s[1][0] - s[0][0], s[1][2] - s[0][2]) > .5) rail(G, s, .86); }
    }
    const prism = (G, p, y0, y1, side, sc, top, tc, e = 0) => { const s = area2(p) > 0 ? 1 : -1, n = p.length; G.mat(side, sc); for (let i = 0; i < n; i += 2) { const j = (i + 2) % n, A = s > 0 ? j : i, B = s > 0 ? i : j; if (Math.hypot(p[j] - p[i], p[j + 1] - p[i + 1]) < .03) continue; G.quad([p[A], y0, p[A + 1]], [p[B], y0, p[B + 1]], [p[B], y1, p[B + 1]], [p[A], y1, p[A + 1]]); } G.mat(top, tc); const q = e ? outset(p, e) : p, T = triangulate([q.slice()]), id = []; for (let i = 0; i < T.v.length; i += 2) id.push(G.v(T.v[i], y1 + (e ? .07 : 0), T.v[i + 1], 0, 1, 0, T.v[i], T.v[i + 1])); for (const a of T.i) G.i.push(id[a]); if (e) { const s2 = area2(q) > 0 ? 1 : -1; for (let i = 0; i < q.length; i += 2) { const j = (i + 2) % q.length, A = s2 > 0 ? j : i, B = s2 > 0 ? i : j; G.quad([q[A], y1, q[A + 1]], [q[B], y1, q[B + 1]], [q[B], y1 + .07, q[B + 1]], [q[A], y1 + .07, q[A + 1]]); } } };
    for (const [p, y] of rel.lands) { let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9, m = 1e9; for (let i = 0; i < p.length; i += 2) { x0 = Math.min(x0, p[i]); x1 = Math.max(x1, p[i]); z0 = Math.min(z0, p[i + 1]); z1 = Math.max(z1, p[i + 1]); m = Math.min(m, lift(p[i], p[i + 1])); } reg({ p, y, k: 'l' }, x0, z0, x1, z1); prism(geo(p[0], p[1]), p, Math.min(m, y) - .4, y, M.conc, 0xc2b9a8, M.conc, 0xcfc7b8); }
    for (const [p, holes, y1, y0, wide] of rel.walls) { const G = geo(p[0], p[1]), t = y1 - y0 > 1.7; prism(G, p, y0, y1, M.brick, BK, M.stone, CP, .035); for (const h of holes) prism(G, h.slice().reverse(), y0, y1, M.brick, BK, M.stone, CP); this.solids.push({ p, h: y1 - lift(p[0], p[1]) + .1 }); }
    { // campus fence: steel pickets between square posts
      const F = new Map(); for (const [ty, p] of rel.fences) { const key = Math.floor(p[0] / 200) + ',' + Math.floor(p[1] / 200); if (!F.has(key)) F.set(key, new Geo().frame(0, 0, 0, 0)); const G = F.get(key), h = 1.9; for (let i = 0; i + 3 < p.length; i += 2) { const [x0, z0, x1, z1] = p.slice(i, i + 4), L = Math.hypot(x1 - x0, z1 - z0); if (L < .3) continue; thin(x0, z0, x1, z1, 2, .06); const a = Math.atan2(-(z1 - z0), x1 - x0), n = Math.max(1, Math.round(L / 2.4)); G.push().at(x0, 0, z0, a); G.mat(M.metal, 0x1d2022); for (let k = 0; k <= n; k++) G.bc(L * k / n, 0, .08, .08, -.3, h + .12); for (let k = 0; k < n; k++) for (const y of [.18, h - .16]) G.box(L * k / n, y, -.02, L * (k + 1) / n, y + .04, .02); for (let u = .12; u < L; u += .13) { G.quad([u - .009, 0, 0], [u + .009, 0, 0], [u + .009, h, 0], [u - .009, h, 0]); G.quad([u + .009, 0, 0], [u - .009, 0, 0], [u - .009, h, 0], [u + .009, h, 0]); } G.pop(); } }
      for (const G of F.values()) { const m = new THREE.Mesh(G.build(), mats.land); m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; this.group.add(m); }
    }
    for (const G of cells.values()) { const m = new THREE.Mesh(G.build(), mats.abs); m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; this.group.add(m); }
  }
  // standing height here (absolute), or null when it is plain ground; `cur` keeps feet on the level they are on
  y(x, z, cur = 1e9) {
    const L = this.g.get(Math.floor(x / 6) * 4096 + Math.floor(z / 6)); if (!L) return null; let best = null;
    for (const o of L) {
      let y = null; if (o.k === 'l') { if (inPoly(o.p, x, z)) y = o.y; }
      else { const dx = x - o.x, dz = z - o.z, al = dx * o.nx + dz * o.nz, la = Math.abs(-dx * o.nz + dz * o.nx); if (la > o.w) continue;
        if (o.k === 'r') { if (Math.abs(al) <= o.r / 2) y = lerp(o.lo, o.hi, al / o.r + .5); }
        else if (o.ty === 2) { if (al >= -o.r / 2 && al <= o.r / 2 + .95) return o.hi - clamp(Math.floor((al + o.r / 2) / o.run) + 1, 0, o.n) * (o.hi - o.lo) / o.n; }
        else { const v = al + o.r / 2 + o.run * .5; if (v >= 0 && al <= o.r / 2 + Math.max(o.land, o.ty === 1 ? .02 : .25)) y = o.lo + clamp(Math.floor(v / o.run) + 1, 1, o.n) * (o.hi - o.lo) / o.n; } }
      if (y !== null && y < cur + .75 && (best === null || y > best)) best = y;
    } return best;
  }
}
