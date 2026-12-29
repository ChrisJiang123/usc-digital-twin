// Thomas and Dorothy Leavey Library (1994): four storeys of cast stone and brick bands under a tile roof, a low wing and pavilion towards the quad,
// and in front of them a raised terrace with a trellis, troughs of ivy and the long pool. Measured from the survey and the aerial photograph; the wall pattern follows photographs.
// Local frame: u runs along the building from its north-west corner, n from the north wall towards the quad, y up from the main floor.
import { THREE, Geo, M, clamp, lerp, rng } from './util.js';
import { lift } from './terrain.js';

export const LVL = { x: 211, z: -161.2, r: -.4862, ux: .8841, uz: .4673, y: 2.1 };
export const lvl = (u, n) => [LVL.x + LVL.ux * u - LVL.uz * n, LVL.z + LVL.uz * u + LVL.ux * n];
const POOL = { u0: 41, u1: 73.2, n0: 41.6, n1: 46.7 };
const poolFoot = () => { let hi = -9, lo = 9; for (let u = 40; u <= 74; u += 2) for (const n of [40.6, 47.6]) { const p = lvl(u, n), h = lift(p[0], p[1]); hi = Math.max(hi, h); lo = Math.min(lo, h); } return [lo, hi]; };
export const poolTop = () => { const [lo, hi] = poolFoot(); return Math.max(hi + .32, lo + .78); }; // the coping, level all round

const STONE = 0xcdc4ad, LIGHT = 0xd9d1bd, BRICK = 0x91543f, DARK = 0x3a3b36, CORNICE = 0x3b443c, GLASS = 0x26343a, TILE = 0xae6a50, WHITE = 0xe6e2d6, RED = 0x96382c, CONC = 0xc9c1ae;
const PI = Math.PI, L = 74.3, D = 15.9, EAVE = 17.0, CU = 30.4, W1 = 23.7, W2 = 25.6;

export function buildLeavey() {
  const A = new Geo().frame(LVL.x, 0, LVL.z, LVL.r), B = new Geo().frame(LVL.x, 0, LVL.z, LVL.r), R = rng(1994), solids = [];
  const solid = (u0, n0, u1, n1, h) => { const q = [lvl(u0, n0), lvl(u1, n0), lvl(u1, n1), lvl(u0, n1)].flat(); if (h) q.h = h; solids.push(q); };
  const side = (G, dir, u, n, fn, y = 0) => { G.push().at(u, y, n, { S: 0, N: PI, E: PI / 2, W: -PI / 2 }[dir]); fn(G); G.pop(); }; // +z out of the wall, +x to the right as one looks at it
  const pane = (g, x0, x1, y0, y1, z) => g.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]);
  // a slab that rises from one point to another: raking trims, copings, stair cheeks
  const rake = (g, x0, y0, x1, y1, z0, z1, t) => { if (x1 < x0) [x0, y0, x1, y1] = [x1, y1, x0, y0]; g.quad([x0, y0, z1], [x1, y1, z1], [x1, y1 + t, z1], [x0, y0 + t, z1]); g.quad([x1, y1, z0], [x0, y0, z0], [x0, y0 + t, z0], [x1, y1 + t, z0]); g.quad([x0, y0 + t, z1], [x1, y1 + t, z1], [x1, y1 + t, z0], [x0, y0 + t, z0]); g.quad([x0, y0, z0], [x1, y1, z0], [x1, y1, z1], [x0, y0, z1]); };

  // ---- one window: sill, jambs, a dark head, the glass and sometimes a blind half down
  const win = (g, x, w, y0, y1, n = 1) => {
    g.mat(M.stone, LIGHT); g.box(x - w / 2 - .12, y0 - .13, 0, x + w / 2 + .12, y0, .15); for (const s of [-1, 1]) g.box(x + s * (w / 2 + .05) - .05, y0, 0, x + s * (w / 2 + .05) + .05, y1, .11); g.box(x - w / 2 - .1, y1 + .16, 0, x + w / 2 + .1, y1 + .3, .13);
    g.mat(M.plain, DARK); g.box(x - w / 2 - .06, y1, 0, x + w / 2 + .06, y1 + .16, .12); g.mat(M.glass, GLASS); pane(g, x - w / 2, x + w / 2, y0, y1, .062); { const du = 3 * Math.floor(R() * 60), dv = 3.6 * Math.floor(R() * 60); for (let i = g.u.length - 8; i < g.u.length; i += 2) { g.u[i] += du; g.u[i + 1] += dv; } } // so that each window is lit or dark on its own at night
   
    if (R() < .45) { g.mat(M.plain, 0xd6d3c6); pane(g, x - w / 2 + .04, x + w / 2 - .04, lerp(y1, y0, .25 + .55 * R()), y1, .068); }
    g.mat(M.plain, DARK); for (let i = 0; i <= n; i++) { const q = x - w / 2 + i * w / n; g.box(q - .025, y0, .05, q + .025, y1, .1); } g.box(x - w / 2, y0 + .02, .05, x + w / 2, y0 + .07, .1);
  };
  const band = (g, x0, x1, y0, y1, z = .04) => { g.mat(M.brick, BRICK); pane(g, x0, x1, y0, y1, z); };
  const stripes = (g, x0, x1, y0, y1, n) => { const p = (y1 - y0) / n; for (let i = 0; i < n; i++) band(g, x0, x1, y0 + p * (i + .28), y0 + p * (i + .78)); };
  const diamond = (g, x, y) => { g.mat(M.plain, 0x6d7164).quad([x - .34, y, .055], [x, y - .13, .055], [x + .34, y, .055], [x, y + .13, .055]); };

  // ---- a stretch of upper wall between two joints, storeys two to four
  const bay = (g, a, b, low = 4.6) => {
    const c = (a + b) / 2, w = b - a, one = w < 4.4, i0 = a + .2, i1 = b - .2;
    for (const f of [4.6, 8.7]) { // paired windows
      const y0 = f + .98, y1 = f + 2.72; band(g, i0, i1, f - .3, f + .72); g.mat(M.stone, LIGHT).box(a, f + .74, 0, b, f + .86, .07); stripes(g, i0, i1, y0, y1, 4); g.mat(M.stone, LIGHT).box(a, y1 + .34, 0, b, y1 + .44, .06);
      if (one) win(g, c, 1.05, y0, y1); else for (const s of [-1, 1]) win(g, c + s * w * .235, 2.5, y0, y1, 2);
    }
    { const f = 12.8, y0 = f + .92, y1 = f + 2.36; band(g, i0, i1, f - .3, f + .66); g.mat(M.stone, LIGHT).box(a, f + .68, 0, b, f + .8, .07); stripes(g, i0, i1, y0, y1, 3); if (one) win(g, c, 1.05, y0, y1); else for (let i = 0; i < 5; i++) win(g, c + (i - 2) * 1.12, .84, y0, y1);
      stripes(g, i0, i1, y1 + .42, y1 + 1.1, 2); if (!one) for (const s of [-1, 1]) diamond(g, c + s * w * .22, y1 + .76); }
  };
  const upper = (g, x1, J) => { // the whole wall with its joints
    g.mat(M.stone, STONE); pane(g, 0, x1, 4.2, EAVE, 0); for (let i = 0; i + 1 < J.length; i++) if (J[i + 1][1] !== 0) bay(g, J[i][0], J[i + 1][0]); for (const [x, , p] of J) if (p !== 0) g.mat(M.stone, LIGHT).box(Math.max(0, x - .16), 4.4, 0, Math.min(x1, x + .16), 16.1, .11);
    g.mat(M.stone, LIGHT).box(0, 16.05, 0, x1, 16.2, .14); g.box(0, 16.5, 0, x1, 16.62, .2);
  };
  const cut = (n, a, b) => Array.from({ length: n }, (_, i) => lerp(a, b, i / n)), J = [0, 3, ...cut(3, 3, 24.6).slice(1), 24.6, 27.4, 33.4, 36.2, ...cut(5, 36.2, 71.3).slice(1), 71.3, L].map(x => [x, x === 33.4 ? 0 : 1]);
  side(A, 'S', 0, D, g => upper(g, L, J)); side(A, 'N', L, 0, g => upper(g, L, [0, 3, ...cut(5, 3, 38.1).slice(1), 38.1, 41, 48.2, 49.7, ...cut(3, 49.7, 71.3).slice(1), 71.3, L].map(x => [x, x === 48.2 ? 0 : 1])));
  for (const [d, u, n] of [['W', 0, 0], ['E', L, D]]) side(A, d, u, n, g => { upper(g, D, [0, 1.4, 7.95, 14.5, D].map((x, i) => [x, i === 1 || i === 4 ? 0 : 1])); g.mat(M.stone, STONE); pane(g, 0, D, EAVE - .4, EAVE + .36, .02); g.tria([0, EAVE + .36, .02], [D, EAVE + .36, .02], [D / 2, EAVE + 3.94, .02]); stripes(g, 4.6, D - 4.6, 17.1, 18.4, 3); });
  // the ground storey where no wing hides it
  const lower = (g, x0, x1, top = 4.4, y0 = -1.7) => { g.mat(M.stone, STONE); pane(g, x0, x1, y0, top, 0); band(g, x0, x1, y0, .32, .03); g.mat(M.stone, LIGHT).box(x0, .34, 0, x1, .5, .08); for (const y of [.86, 1.5, 2.14, 2.78]) band(g, x0, x1, y, y + .3); g.mat(M.stone, LIGHT).box(x0, 3.34, 0, x1, 3.46, .07); };
  side(A, 'N', L, 0, g => { lower(g, 0, L); for (let i = 0; i < 9; i++) { const x = 5 + i * 7.6; if (Math.abs(x - (L - 29.7)) < 5.4 || Math.abs(x - (L - 22.8)) < 3.2) continue; win(g, x, 2.6, .9, 2.9, 2); } });
  side(A, 'W', 0, 0, g => { lower(g, 0, D); for (const x of [4.6, 11.3]) win(g, x, 2.6, .9, 2.9, 2); }); side(A, 'E', L, D, g => { lower(g, 0, D); for (const x of [4.6, 11.3]) win(g, x, 2.6, .9, 2.9, 2); });
  solid(0, 0, L, D);

  // ---- main roof: tiles from eave to ridge between stone copings, a dark cornice, and the red plant room behind the ridge
  { const e = .8, y0 = EAVE, k = (D / 2 + e) * .45, y1 = y0 + k, c = D / 2, a = .32, b = L - .32; A.mat(M.tile, TILE); A.quad([a, y0, D + e], [b, y0, D + e], [b, y1, c], [a, y1, c]); A.quad([b, y0, -e], [a, y0, -e], [a, y1, c], [b, y1, c]);
    A.mat(M.plain, CORNICE); for (const [n0, n1] of [[D, D + e - .04], [-e + .04, 0]]) A.box(0, EAVE - .42, n0, L, EAVE - .02, n1, true); for (const n of [D + e, -e]) A.box(0, EAVE - .16, n - .07, L, EAVE + .03, n + .07, true);
    for (const [u0, u1] of [[-.12, .4], [L - .4, L + .12]]) { A.push().at((u0 + u1) / 2, 0, c, PI / 2); A.mat(M.stone, LIGHT); const h = (u1 - u0) / 2; rake(A, -c - e, y0 - .02, 0, y1 + .02, -h, h, .3); rake(A, c + e, y0 - .02, 0, y1 + .02, -h, h, .3); A.pop(); }
    A.mat(M.plain, RED).box(33.6, 18.6, 4.6, 41.6, 21.9, 11.4); A.mat(M.roof, 0x8f8a80).box(19.5, 18.4, 4.4, 33.6, 21.02, 11.6); A.mat(M.plain, RED).box(24.5, 20.9, 5.2, 28.6, 21.9, 8.2); }

  // ---- the middle of the front: a stone oriel under a white-edged gable
  side(A, 'S', CU, D, g => {
    const P = [[-2.55, 0], [-1.42, 1.3], [1.42, 1.3], [2.55, 0]]; g.mat(M.stone, STONE); pane(g, -3, 3, 4.2, 16.9, .02);
    for (let i = 0; i < 3; i++) { const [x0, z0] = P[i], [x1, z1] = P[i + 1], w = Math.hypot(x1 - x0, z1 - z0); g.push().at((x0 + x1) / 2, 0, (z0 + z1) / 2, Math.atan2(-(z1 - z0), x1 - x0)); const h = w / 2; g.mat(M.stone, LIGHT); pane(g, -h, h, 4.2, 16.35, 0);
      for (const y of [7.55, 8.35, 11.75, 12.3, 15.15, 16.2]) g.box(-h - .03, y, 0, h + .03, y + .15, .1); for (const [y0, y1] of [[5.3, 7.2], [8.75, 11.35], [12.7, 14.8]]) { const q = i === 1 ? w - .5 : w - .62; win(g, 0, q, y0, y1, i === 1 ? 2 : 1); g.mat(M.plain, DARK).box(-q / 2, y1 - .62, .03, q / 2, y1 - .55, .08); } g.pop(); }
    g.mat(M.stone, LIGHT); const top = [...P.map(([x, z]) => [x * 1.04, 16.35, z * 1.06])]; g.quad(top[1], top[2], top[3], top[0]);
    const H = 4.7, y = 16.62, up = 2.4, z = 2.15, m = up / H; g.mat(M.plain, WHITE); rake(g, -H, y, 0, y + up, -.2, z, .34); rake(g, H, y, 0, y + up, -.2, z, .34); g.mat(M.stone, STONE).tria([-H + .5, y, .06], [H - .5, y, .06], [0, y + up - .2, .06]);
    g.mat(M.glass, GLASS).tria([-1.7, y + .1, .1], [1.7, y + .1, .1], [0, y + 1.25, .1]); g.mat(M.plain, WHITE); rake(g, -2.05, y + .02, 0, y + 1.36, .06, .24, .14); rake(g, 2.05, y + .02, 0, y + 1.36, .06, .24, .14); g.box(-2.05, y - .04, .06, 2.05, y + .1, .24, true); for (const x of [-1.05, -.52, 0, .52, 1.05]) { const q = y + .1 + 1.15 * (1 - Math.abs(x) / 1.7); g.box(x - .03, y + .1, .08, x + .03, q, .17); } g.box(-1.1, y + .5, .08, 1.1, y + .55, .16);
    g.mat(M.tile, TILE); const t = y + .36, b = 6.4; g.quad([H + .05, t, z + .05], [H + .05, t, -b], [0, t + up, -b], [0, t + up, z + .05]); g.quad([-H - .05, t, -b], [-H - .05, t, z + .05], [0, t + up, z + .05], [0, t + up, -b]);
    // stone-and-brick strips either side of the oriel
  });

  // ---- the round stair on the north side
  { const u = 29.7, n = -2.55, r = 3.7; A.push().at(u, 0, n); A.mat(M.stone, STONE).lathe([[r, -1.7], [r, 17.6]], 40); A.mat(M.brick, BRICK); for (let y = -1.6; y < 16.6; y += y < 0 ? 2.1 : 1.37) A.lathe([[r + .02, y], [r + .02, y + .72]], 40); A.mat(M.stone, LIGHT); for (const y of [.36, 4.5, 8.6, 12.7, 16.7]) A.lathe([[r + .02, y], [r + .12, y + .02], [r + .12, y + .2], [r + .02, y + .24]], 40);
    for (let i = -2; i <= 2; i++) { const a = PI + i * .62; A.push().at(Math.sin(a) * r, 0, Math.cos(a) * r, a); for (const f of [.9, 5.3, 9.4, 13.4]) win(A, 0, .95, f, f + 2.5); A.pop(); } A.mat(M.stone, LIGHT).lathe([[r + .02, 17.4], [r + .3, 17.5], [r + .3, 17.85], [r - .1, 17.9]], 40); A.mat(M.metal, 0x8f958f).lathe([[r + .05, 17.86], [1.5, 18.6], [1.5, 19], [.001, 19.35]], 40); A.pop();
    const c = []; for (let i = 0; i < 14; i++) { const a = i / 14 * 2 * PI; c.push(...lvl(u + Math.sin(a) * (r + .1), n + Math.cos(a) * (r + .1))); } solids.push(c); }

  // ---- the low wing: banded wall, wide windows, flat roof behind a stone coping
  const wing = (g, x0, x1, ops, top = 4.6) => { lower(g, x0, x1, top); g.mat(M.stone, LIGHT).box(x0 - .02, top - .52, 0, x1 + .02, top - .42, .08); g.box(x0 - .14, top, -.5, x1 + .14, top + .26, .16, true); for (const [x, w, y0, y1, n] of ops) win(g, x, w, y0, y1, n); };
  side(A, 'S', 0, W1, g => { wing(g, 0, 3.9, []); wing(g, 19.4, 38.3, [[22.8, 2.8, .55, 2.75, 3], [36, 2.4, .55, 2.75, 2]]); wing(g, 70.7, L, []); }); side(A, 'S', 0, W2, g => { const o = []; for (let i = 0; i < 5; i++) o.push([41.6 + i * 6.5, i % 2 ? 2.4 : 3.6, i % 2 ? 1 : .3, 2.8, i % 2 ? 2 : 3]); wing(g, 38.3, 70.7, o); });
  for (const [d, u, n, w] of [['W', 0, D, W1 - D], ['E', L, W1, W1 - D], ['W', 38.3, W1, W2 - W1], ['E', 70.7, W2, W2 - W1]]) side(A, d, u, n, g => wing(g, 0, w, []));
  A.mat(M.roof, 0xa9a59a); A.flat(0, D, L, W1, 4.35); A.flat(38.3, W1, 70.7, W2, 4.35); solid(0, D - .2, L, W1); solid(38.3, W1 - .2, 70.7, W2);
  { const g = A; g.mat(M.metal, 0xb9bbb6); for (const [u, n, w, d, h] of [[45, 19.4, 3, 2, 1.1], [58, 20.2, 2.2, 1.6, .9], [66.5, 19, 4, 1.8, 1.2]]) g.bc(u, n, w, d, 4.3, 4.35 + h); }

  // ---- the pavilion at the west end, a tile gable of its own towards the quad
  { const u0 = 3.9, u1 = 19.4, n1 = 38.4, c = (u0 + u1) / 2, h = (u1 - u0) / 2 + .7, y = 4.15, up = 3.1; side(A, 'S', 0, n1, g => { lower(g, u0, u1, 4.2); for (const s of [-1, 1]) win(g, c + s * 5, 2.4, .55, 2.75, 2); win(g, c, 5.2, .3, 2.9, 4); g.mat(M.stone, STONE).tria([u0, y, .02], [u1, y, .02], [c, y + up - .2, .02]); stripes(g, c - 2.7, c + 2.7, y + .25, y + 1.35, 2); g.mat(M.plain, WHITE); g.box(u0 - .3, y - .1, 0, u1 + .3, y + .1, .3, true); });
    side(A, 'W', u0, W1, g => { lower(g, 0, n1 - W1, 4.2); for (const x of [3.2, 7.4, 11.6]) win(g, x, 2.4, .55, 2.75, 2); }); side(A, 'E', u1, n1, g => { lower(g, 0, n1 - W1, 4.2); for (const x of [3.2, 7.4, 11.6]) win(g, x, 2.4, .55, 2.75, 2); });
    A.push().at(c, 0, 0); A.mat(M.plain, WHITE); for (const s of [-1, 1]) rake(A, s * h, y, 0, y + up, n1 - .1, n1 + .85, .3); A.mat(M.plain, 0xbdb6a4); for (const s of [-1, 1]) rake(A, s * h, y + .02, 0, y + up + .02, 22.4, n1 - .1, .2); A.mat(M.tile, TILE); const t = y + .32, a = 22.2, b = n1 + .9; A.quad([h + .06, t, b], [h + .06, t, a], [0, t + up, a], [0, t + up, b]); A.quad([-h - .06, t, a], [-h - .06, t, b], [0, t + up, b], [0, t + up, a]); A.mat(M.stone, STONE).tria([h, t, a + .05], [-h, t, a + .05], [0, t + up, a + .05]); A.pop(); solid(u0, W1 - .2, u1, n1); }

  // ---- entrance porch: brick piers, white-edged tile gable, a wall of glass behind
  { side(A, 'S', CU, W1, g => { g.mat(M.glass, GLASS); pane(g, -2.5, 2.5, .02, 3.05, .05); g.mat(M.plain, DARK); for (const x of [-2.5, -1.25, 1.25, 2.5]) g.box(x - .05, 0, .03, x + .05, 3.1, .13); for (const y of [2.42, 3.05]) g.box(-2.5, y, .03, 2.5, y + .08, .13); g.mat(M.stone, LIGHT).box(-2.8, 3.13, 0, 2.8, 3.4, .16); });
    A.push().at(CU, 0, 0); for (const n of [26.5, 30.1]) for (const s of [-1, 1]) { const x = s * 2.85; A.mat(M.stone, LIGHT).bc(x, n, .96, .96, -.3, .38); A.mat(M.brick, BRICK).bc(x, n, .82, .82, .38, 2.6); A.mat(M.stone, LIGHT); A.bc(x, n, .9, .9, 1.42, 1.62); A.bc(x, n, .96, .96, 2.6, 3.2); }
    A.mat(M.stone, LIGHT); for (const s of [-1, 1]) A.box(s * 2.85 - .3, 3.2, W1, s * 2.85 + .3, 3.62, 30.55, true); A.box(-3.15, 3.2, 29.75, 3.15, 3.62, 30.5, true); A.mat(M.plain, WHITE).box(-2.6, 3.42, W1, 2.6, 3.5, 29.8, true); const h = 3.95, y = 3.52, up = 1.85, b = 31.3; A.mat(M.plain, WHITE); for (const s of [-1, 1]) rake(A, s * h, y, 0, y + up, 29.9, b, .3); A.mat(M.stone, LIGHT).tria([-h + .4, y, 30.3], [h - .4, y, 30.3], [0, y + up - .1, 30.3]);
    A.mat(M.plain, 0xbdb6a4); for (const s of [-1, 1]) rake(A, s * h, y + .02, 0, y + up + .02, W1 - .6, 29.9, .2); A.mat(M.tile, TILE); const t = y + .32, a = W1 - .7; A.quad([h + .06, t, b + .05], [h + .06, t, a], [0, t + up, a], [0, t + up, b + .05]); A.quad([-h - .06, t, a], [-h - .06, t, b + .05], [0, t + up, b + .05], [0, t + up, a]); A.mat(M.stone, STONE).tria([h, t, a + .02], [-h, t, a + .02], [0, t + up, a + .02]); A.mat(M.glow, 0xffdca8).cyl(0, 27.2, .22, 3.3, 3.42, 12); A.pop(); for (const n of [26.5, 30.1]) for (const s of [-1, 1]) solid(CU + s * 2.85 - .5, n - .5, CU + s * 2.85 + .5, n + .5); }

  // ================= from here on heights are absolute: the terrace stands above ground that falls away
  const Y = LVL.y, low = (u, n) => { const p = lvl(u, n); return lift(p[0], p[1]); };
  const TR = [[19.5, 22.9], [35.4, 72.2]]; // the two runs of trough and trellis, west and east of the steps
  for (const [a, b] of TR) {
    let g0 = 9; for (let u = a; u <= b; u += 2) g0 = Math.min(g0, low(u, 37.4)); B.mat(M.stone, STONE).box(a, g0 - .4, 35.7, b, Y + .34, 36.66); B.mat(M.brick, BRICK).box(a, g0 - .4, 36.66, b, g0 + .3, 36.7); B.mat(M.stone, LIGHT); B.box(a, Y - .12, 36.66, b, Y + .02, 36.76); B.box(a - .02, Y + .34, 35.62, b + .02, Y + .44, 36.74, true);
    B.push().at((a + b) / 2, Y + .74, 36.3); B.mat(M.conc, CONC); B.add(new THREE.CylinderGeometry(.42, .42, b - a, 14, 1), new THREE.Matrix4().makeRotationZ(PI / 2)); B.pop(); B.mat(M.conc, CONC).box(a, Y + .44, 35.72, b, Y + 1.12, 36.28); B.mat(M.plain, 0x3d3327).flat(a + .1, 35.82, b - .1, 36.24, Y + 1.13); solid(a, 35.65, b, 36.75, 2);
    // ivy spilling out of the trough
    for (let u = a + .2; u < b - .2; u += .11) for (let k = 0; k < 2; k++) { const n = 35.95 + R() * .42, y = Y + 1.1 + R() * .2, s = .07 + R() * .07, q = R() * 6.28, c = Math.cos(q) * s, d = Math.sin(q) * s; B.mat(M.plain, [0x3f5a2c, 0x4d6b33, 0x35502a][Math.floor(R() * 3)]); B.quad([u - c, y, n - d], [u + d, y + s * .5, n - c], [u + c, y + s * .7, n + d], [u - d, y + s * .3, n + c]); }
  }
  const pier = (u, n, top, lamp) => { B.mat(M.stone, LIGHT).bc(u, n, .98, .98, Y - .5, Y + .36); B.mat(M.brick, BRICK).bc(u, n, .84, .84, Y + .36, top - .62); B.mat(M.stone, LIGHT); B.bc(u, n, .92, .92, Y + 1.32, Y + 1.5); B.bc(u, n, .98, .98, top - .62, top); if (lamp) { for (const s of [-1, 1]) { B.mat(M.metal, DARK).box(u + s * .42 - .02, top - 1.02, n - .02, u + s * .66 + .02, top - .98, n + .02); B.mat(M.glow, 0xfff1d0); B.push().at(u + s * .66, top - .92, n); B.lathe(Array.from({ length: 7 }, (_, i) => [Math.max(.001, .17 * Math.sin(i * PI / 6)), -.17 * Math.cos(i * PI / 6)]), 12); B.pop(); } } solid(u - .5, n - .5, u + .5, n + .5, 5); };
  const T = Y + 3.05, rowU = [[19.9, 22.6], [35.9, 43.1, 50.3, 57.5, 64.7, 71.7]];
  rowU.forEach((U, k) => { const [a, b] = TR[k]; U.forEach((u, i) => { pier(u, 36.15, T, i % 2 === 0); if (k || i) pier(u, 32.9, T, false); }); const u0 = a - .3, u1 = b + .3; B.mat(M.conc, 0xd8d1bf); for (const n of [35.86, 36.44, 32.62, 33.18]) if (k || n > 34) B.box(u0, T, n - .08, u1, T + .34, n + .08, true); const n0 = k ? 32.0 : 34.6; for (let u = u0 + .35; u < u1 - .2; u += 1.2) B.box(u - .06, T + .34, n0, u + .06, T + .58, 37.1, true); });
  // sloping stone blocks between the steps, broad side to the stairs
  for (const u of [23.0, 27.15, 31.15, 35.3]) { const g0 = low(u, 37.9), a = 35.1, b = 38.05, y1 = Y + .72, y0 = Math.max(g0 + .5, y1 - 1.15), w = .38, bt = g0 - .4; B.push().at(u, 0, 0, -PI / 2); B.mat(M.stone, LIGHT); // here x runs along n
    const X = [a, a + .55, b - .25, b], Yy = [y1, y1, y0, y0]; for (let i = 0; i < 3; i++) { B.quad([X[i], Yy[i], w], [X[i + 1], Yy[i + 1], w], [X[i + 1], Yy[i + 1], -w], [X[i], Yy[i], -w]); B.quad([X[i], bt, w], [X[i + 1], bt, w], [X[i + 1], Yy[i + 1], w], [X[i], Yy[i], w]); B.quad([X[i + 1], bt, -w], [X[i], bt, -w], [X[i], Yy[i], -w], [X[i + 1], Yy[i + 1], -w]); }
    B.quad([b, bt, w], [b, bt, -w], [b, y0, -w], [b, y0, w]); B.quad([a, bt, -w], [a, bt, w], [a, y1, w], [a, y1, -w]); B.pop(); solid(u - w, a, u + w, b, 2.2); }
  // the terrace floor: pale slabs with brick joints, and three red umbrellas
  for (const [a, c, b, d] of [[19.5, 23.76, 38.3, 35.5], [38.3, 25.66, 70.7, 35.5], [70.7, 23.76, 72.2, 35.5], [19.5, 35.5, 23.3, 35.7], [35, 35.5, 72.2, 35.7]]) B.mat(M.conc, 0xaea291).flat(a, c, b, d, Y + .014);
  B.mat(M.brick, BRICK); B.flat(19.5, 31.1, 72.2, 31.5, Y + .02); for (const u of [24.6, 36.2, 42.7, 49.9, 57.1, 64.3]) B.flat(u - .2, u < 38 ? 23.8 : 25.7, u + .2, 35.5, Y + .02);
  for (const [u, n] of [[52.6, 28.9], [59.6, 29.3], [66.8, 29]]) { B.push().at(u, Y, n, u); B.mat(M.metal, 0x8b8f92).cyl(0, 0, .04, 0, .72, 8); B.lathe([[.001, .72], [.55, .72], [.55, .75], [.001, .751]], 16); B.cyl(0, 0, .025, .75, 2.75, 6); B.mat(M.metal, 0x5d6163); for (let i = 0; i < 4; i++) { B.push().at(0, 0, 0, i * PI / 2 + .4); B.bc(0, .95, .42, .42, .43, .46, true); B.box(-.21, .46, 1.12, .21, .88, 1.15); for (const [x, z] of [[-.18, .77], [.18, .77], [-.18, 1.13], [.18, 1.13]]) B.bc(x, z, .03, .03, 0, .43); B.pop(); } B.mat(M.plain, 0xa51f22).lathe([[1.75, 2.24], [.9, 2.56], [.03, 2.82]], 8); B.lathe([[.03, 2.8], [.9, 2.54], [1.75, 2.22]], 8); B.pop(); solid(u - .8, n - .8, u + .8, n + .8, 1.2); }
  // climbing green at some of the piers
  for (const u of [39.4, 46.8, 54, 61.2, 68.2]) { const g0 = low(u, 37.5), H = 2.5; B.push().at(u, 0, 37.5); B.mat(M.plain, 0x2c4220).lathe([[.5, g0 - .1], [.52, g0 + .5], [.34, g0 + 1.4], [.001, g0 + 2.2]], 10); B.pop(); for (let i = 0; i < 420; i++) { const t = R(), y = g0 + .05 + t * H, r = .78 * Math.pow(1 - t, .55) * (.55 + .45 * R()), a = R() * 6.28, s = .07 + R() * .06, x = u + Math.sin(a) * r, z = 37.55 + Math.cos(a) * r * .75, q = R() * 6.28, c = Math.cos(q) * s, d = Math.sin(q) * s; B.mat(M.plain, [0x3f5a2c, 0x507036, 0x34502a, 0x47652f][i & 3]); B.quad([x - c, y - s, z - d], [x + d, y - s * .2, z - c], [x + c, y + s, z + d], [x - d, y + s * .3, z + c]); } }

  // ---- the long pool: a raised stone basin with a bench along the quad side and a tiled spillway in it
  const PL = POOL, lo_ = poolFoot()[0], top = poolTop(), bt = lo_ - .5, k = .85;
  { const { u0, u1, n0, n1 } = PL; B.mat(M.stone, LIGHT); const s0 = 54.4, s1 = 58.6, wall = (a, c, b, d) => { B.mat(M.stone, STONE).box(a, bt, c, b, top - .12, d); B.mat(M.stone, LIGHT).box(a - .06, top - .12, c - .06, b + .06, top, d + .06, true); }; wall(u0 - k, n0 - k, u1 + k, n0); wall(u0 - k, n0, u0, n1); wall(u1, n0, u1 + k, n1); wall(u0 - k, n1, s0, n1 + k); wall(s1, n1, u1 + k, n1 + k);
    B.mat(M.stone, STONE); const mid = lerp(lo_, top, .5); for (const [a, b] of [[u0 - k, s0], [s1, u1 + k]]) { B.mat(M.stone, STONE).box(a, bt, n1 + k, b, mid - .08, n1 + k + .8); B.mat(M.stone, LIGHT).box(a - .04, mid - .08, n1 + k, b + .04, mid, n1 + k + .86, true); }
    B.mat(M.plain, 0x7fb9cf).box(s0, bt, n1 - .02, s1, top - .1, n1 + .3); B.mat(M.glass, 0x6fb2cc); pane(B, s0 + .02, s1 - .02, bt, top - .1, n1 + .31); B.mat(M.plain, 0x6aa9c2).flat(s0, n1 + .3, s1, n1 + k + .8, lo_ + .1); B.mat(M.stone, LIGHT); B.box(s0 - .02, bt, n1 + k + .8, s1 + .02, lo_ + .3, n1 + k + 1.1); B.mat(M.plain, 0x4f9ab8).flat(u0, n0, u1, n1, top - .62); for (const [a, b, c, d] of [[u0, n0, u1, n0], [u0, n1, u1, n1], [u0, n0, u0, n1], [u1, n0, u1, n1]]) { B.quad([a, top - .7, b], [c, top - .7, d], [c, top - .1, d], [a, top - .1, b]); B.quad([c, top - .7, d], [a, top - .7, b], [a, top - .1, b], [c, top - .1, d]); }
    solid(u0 - k, n0 - k, u1 + k, n1 + k + .8, 1.4); }
  return { A, B, solids, sign: [[CU, 'LEAVEY', '利维', 15.86, 2.1, .5], [CU, 'LIBRARY', '图书馆', 15.42, 2.1, .5]].map(([u, en, zh, y, w, h]) => { const p = lvl(u, D + 1.3); return { x: p[0], z: p[1], r: LVL.r, y, w, h, en, zh }; }) };
}
