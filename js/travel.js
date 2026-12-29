// Getting about: routes along the real footpaths, the campus shuttle on the real streets, and rides on the E Line.
import { Du } from './lang.js';
import { THREE, U, patch, Geo, M, V3, C3, clamp, lerp, liftDepth } from './util.js';
import { DROP } from './ground.js';

class Heap { constructor() { this.a = []; } push(k, v) { const a = this.a; let i = a.length; a.push([k, v]); while (i) { const p = (i - 1) >> 1; if (a[p][0] <= k) break; a[i] = a[p]; a[p] = [k, v]; i = p; } } pop() { const a = this.a, t = a[0], e = a.pop(); if (a.length) { let i = 0; const n = a.length; for (;;) { let c = 2 * i + 1; if (c >= n) break; if (c + 1 < n && a[c + 1][0] < a[c][0]) c++; if (a[c][0] >= e[0]) break; a[i] = a[c]; i = c; } a[i] = e; } return t; } }
export function astar(N, adj, a, b, cost) { const D = new Map([[a, 0]]), P = new Map(), h = new Heap(), H = i => Math.hypot(N[i][0] - N[b][0], N[i][1] - N[b][1]); h.push(H(a), a); const done = new Set(); while (h.a.length) { const [, u] = h.pop(); if (u === b) { const o = [b]; while (o[o.length - 1] !== a) o.push(P.get(o[o.length - 1])); return o.reverse(); } if (done.has(u)) continue; done.add(u); for (const e of adj[u]) { const d = D.get(u) + (cost ? cost(e, u) : e[1]); if (d < (D.get(e[0]) ?? 1e9)) { D.set(e[0], d); P.set(e[0], u); h.push(d + H(e[0]), e[0]); } } } return null; }

export class Route {
  constructor(W, scene) {
    this.W = W; this.N = W.walkers.N.slice(); this.adj = W.walkers.adj.map(e => e.slice()); { const X = [[-30, 722], [-76, 722], [-146, 724], [-207, 727], [-262, 716]], n0 = this.N.length, link = (a, b) => { const l = Math.hypot(this.N[a][0] - this.N[b][0], this.N[a][1] - this.N[b][1]); this.adj[a].push([b, l, 3]); this.adj[b].push([a, l, 3]); }; X.forEach(p => { this.N.push(p); this.adj.push([]); }); for (let i = 0; i < 4; i++) link(n0 + i, n0 + i + 1); [...W.walkers.N.keys()].sort((a, b) => Math.hypot(this.N[a][0] + 30, this.N[a][1] - 722) - Math.hypot(this.N[b][0] + 30, this.N[b][1] - 722)).slice(0, 3).forEach(i => link(n0, i)); } /* X: through the peristyle and down to the stadium grass */ this.on = false; this.pts = null; this.comp(); const g = new THREE.CircleGeometry(.20, 20).rotateX(-Math.PI / 2); this.n = 90; const mat = liftDepth(new THREE.MeshBasicMaterial({ color: 0xffcc00, transparent: true, opacity: .92, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); this.m = new THREE.InstancedMesh(g, mat, this.n); this.m.frustumCulled = false; this.m.visible = false; this.m.renderOrder = 930; scene.add(this.m); this.mx = new THREE.Matrix4();
  }
  comp() { const c = new Int32Array(this.N.length).fill(-1); let best = 0, bn = 0; for (let i = 0; i < c.length; i++) if (c[i] < 0) { const st = [i]; c[i] = i; let n = 0; while (st.length) { const u = st.pop(); n++; for (const e of this.adj[u]) if (c[e[0]] < 0) { c[e[0]] = i; st.push(e[0]); } } if (n > bn) { bn = n; best = i; } } this.main = i => c[i] === best; }
  nearest(x, z) { const W = this.W, c = []; this.N.forEach((n, i) => { if (!this.main(i)) return; const d = Math.hypot(n[0] - x, n[1] - z); c.push([d, i]); }); c.sort((a, b) => a[0] - b[0]); for (const [d, i] of c.slice(0, 70)) if (this.clear(x, z, ...this.N[i])) return i; return c[0][1]; }
  clear(x0, z0, x1, z1) { const n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / .7), W = this.W; let h = W.groundY(x0, z0); for (let i = 1; i <= n; i++) { const x = lerp(x0, x1, i / n), z = lerp(z0, z1, i / n), g = W.groundY(x, z); if (Math.abs(g - h) > .75) return false; h = g; if (i < n && W.solid(x, z, i > 2 && i < n - 2 ? .42 : .28, .25)) return false; if (i < n) for (const t of W.treeAt(x, z)) if (Math.hypot(t.x - x, t.z - z) < .38 + Math.min(.45, t.d * .5)) return false; } return true; }
  to(p, from) { // p: place {sp,zh}
    const a = this.nearest(from.x, from.z), b = this.nearest(...p.sp), path = astar(this.N, this.adj, a, b); if (!path) return false; let q = [[from.x, from.z], ...path.map(i => this.N[i]), [...p.sp]]; { const e = this.N[path[path.length - 1]]; if (path.length > 1 && !this.clear(e[0], e[1], ...p.sp)) q.pop(); } const o = [q[0]]; for (let i = 0; i < q.length - 1;) { let j = Math.min(q.length - 1, i + 6); while (j > i + 1 && !(Math.hypot(q[j][0] - q[i][0], q[j][1] - q[i][1]) < 26 && this.clear(...q[i], ...q[j]))) j--; o.push(q[j]); i = j; }
    this.pts = o; this.cum = [0]; for (let i = 1; i < o.length; i++) this.cum.push(this.cum[i - 1] + Math.hypot(o[i][0] - o[i - 1][0], o[i][1] - o[i - 1][1])); this.goal = p; this.on = true; this.s = 0; this.off = 0; this.m.visible = true; return true;
  }
  stop() { this.on = false; this.m.visible = false; this.goal = null; }
  at(s) { const c = this.cum, p = this.pts; let i = 1; while (i < c.length - 1 && c[i] < s) i++; const L = c[i] - c[i - 1] || 1, t = clamp((s - c[i - 1]) / L, 0, 1); return [lerp(p[i - 1][0], p[i][0], t), lerp(p[i - 1][1], p[i][1], t), i]; }
  get left() { return Math.max(0, this.cum[this.cum.length - 1] - this.s); }
  update(pl, t) { if (!this.on) return null; const c = this.cum, p = this.pts; let bd = 1e9, bs = this.s; for (let i = 1; i < p.length; i++) { if (c[i] < this.s - 12 || c[i - 1] > this.s + 45) continue; const ax = p[i - 1][0], az = p[i - 1][1], dx = p[i][0] - ax, dz = p[i][1] - az, l2 = dx * dx + dz * dz || 1, k = clamp(((pl.x - ax) * dx + (pl.z - az) * dz) / l2, 0, 1), d = Math.hypot(pl.x - ax - dx * k, pl.z - az - dz * k); if (d < bd) { bd = d; bs = c[i - 1] + Math.sqrt(l2) * k; } } this.s = Math.max(this.s - 4, bs); if (bd > 16) { if (++this.off > 40) { const g = this.goal; this.to(g, pl); } } else this.off = 0;
    if (this.left < 7 || Math.hypot(pl.x - this.goal.sp[0], pl.z - this.goal.sp[1]) < 6) { const g = this.goal; this.stop(); return g; }
    let k = 0; const s0 = Math.ceil((this.s + 1.4) / 1.5) * 1.5; for (let i = 0; i < this.n; i++) { const s = s0 + i * 1.5; if (s > c[c.length - 1]) break; const [x, z] = this.at(s), f = clamp((this.n * 1.5 - (s - this.s)) / 40, 0, 1), pu = 1 + .35 * Math.max(0, Math.sin(s * .5 - t * 5)); this.mx.makeScale(pu * f, 1, pu * f).setPosition(x, this.W.groundY(x, z) + .035, z); this.m.setMatrixAt(k++, this.mx); } this.m.count = k; this.m.instanceMatrix.needsUpdate = true; return null; }
  // the next real bend: [metres, 'left'|'right'] or null
  turn() { const p = this.pts, c = this.cum; for (let i = 1; i < p.length - 1; i++) { if (c[i] < this.s + 2) continue; const a = Math.atan2(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]), j = this.at(c[i] + 7), b = Math.atan2(j[0] - p[i][0], j[1] - p[i][1]); let d = Math.atan2(Math.sin(b - a), Math.cos(b - a)); if (Math.abs(d) > .72) return [c[i] - this.s, d > 0 ? 'left' : 'right']; } return null; }
  walker() { return pl => { if (!this.on) return null; const [x, z] = this.at(this.s + (pl.ride ? 4.5 : 2.2)); return [x, z, this.auto2 || false]; }; }
}

// a low-floor campus bus, front towards +z, doors on the kerb side (-x)
const BL = 9.4, BW = 2.46;
function busGeo() {
  const G = new Geo(), L = BL, W = BW, h = L / 2, w = W / 2, WHITE = 0xf2f0ea, RED = 0x8f1414, GOLD = 0xf2b632, DARK = 0x12171b, both = f => [-1, 1].forEach(f);
  // body in cross-section, lofted from nose to tail so that the corners are round
  const ring = [[-w, .34], [-w, 2.72], [-w + .1, 2.92], [-w + .34, 3.0], [w - .34, 3.0], [w - .1, 2.92], [w, 2.72], [w, .34]], cut = [[-h, .90, .16], [-h + .07, .97, .05], [-h + .22, 1, 0], [h - .42, 1, 0], [h - .14, .965, .02], [h, .885, .14]];
  G.mat(M.plain, WHITE); for (let i = 0; i + 1 < cut.length; i++) { const [z0, k0, d0] = cut[i], [z1, k1, d1] = cut[i + 1]; for (let j = 0; j + 1 < ring.length; j++) { const p = (q, k, d, z) => [q[0] * k, q[1] - (q[1] > 2 ? d : -d * .4), z]; G.quad(p(ring[j], k0, d0, z0), p(ring[j], k1, d1, z1), p(ring[j + 1], k1, d1, z1), p(ring[j + 1], k0, d0, z0)); } }
  for (const [e, s] of [[cut[5], 1], [cut[0], -1]]) { const p = q => [q[0] * e[1], q[1] - (q[1] > 2 ? e[2] : -e[2] * .4), e[0]]; for (let j = 0; j < 3; j++) { const A = p(ring[j]), B = p(ring[7 - j]), C = p(ring[6 - j]), D = p(ring[j + 1]); s > 0 ? G.quad(A, B, C, D) : G.quad(B, A, D, C); } }
  // skirt, stripes, windows
  const z0 = -h + .24, z1 = h - .44, skin = (y0, y1, c, e, a = z0, b = z1, m = M.plain) => { G.mat(m, c); G.quad([w + e, y0, b], [w + e, y0, a], [w + e, y1, a], [w + e, y1, b]); G.quad([-w - e, y0, a], [-w - e, y0, b], [-w - e, y1, b], [-w - e, y1, a]); };
  skin(.36, .98, RED, .006); skin(.98, 1.05, GOLD, .008); skin(1.22, 2.42, DARK, .007); G.mat(M.plain, 0x2c353b); both(s => { for (const z of [-3.1, -1.7, -.3, 1.1, 2.5]) { if (s < 0 && z > 2) continue; G.box(Math.min(s * (w + .009), s * (w + .013)), 1.3, z - .58, Math.max(s * (w + .009), s * (w + .013)), 2.34, z + .58); } });
  G.mat(M.plain, DARK); G.quad([-1.02, 1.16, h + .012], [1.02, 1.16, h + .012], [1.0, 2.46, h + .012], [-1.0, 2.46, h + .012]); G.quad([.86, 1.4, -h - .012], [-.86, 1.4, -h - .012], [-.84, 2.4, -h - .012], [.84, 2.4, -h - .012]); G.mat(M.plain, 0x0a0c0e); G.quad([-1.0, 2.5, h + .014], [1.0, 2.5, h + .014], [.98, 2.74, h + .014], [-.98, 2.74, h + .014]);
  G.mat(M.plain, RED).box(-1.06, .42, h - .02, 1.06, .96, h + .02); G.box(-1.08, .42, -h - .02, 1.08, .96, -h + .02); G.mat(M.plain, 0x24272a).box(-1.12, .30, h - .08, 1.12, .46, h + .07); G.box(-1.12, .30, -h - .07, 1.12, .46, -h + .08);
  // lamps, mirrors, wipers, roof units, wheels
  both(s => { G.mat(M.plain, 0xf7f8f4).box(s * .86 - .17, .62, h + .015, s * .86 + .17, .82, h + .045); G.mat(M.plain, 0xe08a1e).box(s * 1.07 - .05, .62, h, s * 1.07 + .03, .82, h + .035); G.mat(M.plain, 0xb01212).box(s * .98 - .09, 1.0, -h - .035, s * .98 + .09, 1.34, -h - .012); G.mat(M.plain, 0x1a1c1e); G.rod([s * 1.12, 2.5, h - .05], [s * 1.36, 2.3, h + .22], .02, 5); G.box(s * 1.38 - .07, 1.86, h + .14, s * 1.38 + .07, 2.3, h + .24); });
  G.mat(M.plain, 0xe4e2da).box(-.72, 2.99, -2.9, .72, 3.2, -.7); G.box(-.5, 2.99, 1.1, .5, 3.09, 2.0); G.mat(M.plain, 0x2a2d30); for (const x of [-.42, .3]) { G.rod([x, 1.2, h + .03], [x + .36, 1.72, h + .03], .012, 4); }
  for (const z of [-2.75, 2.45]) both(s => { G.mat(M.plain, 0x0c0d0e); const n = 14; for (let i = 0; i < n; i++) { const a = i / n * Math.PI, b = (i + 1) / n * Math.PI, X = s * (w + .012), p = (r, t) => [X, .46 + Math.sin(t) * r, z + Math.cos(t) * r]; G.quad(p(.58, a), p(.58, b), p(.40, b), p(.40, a)); G.quad(p(.58, b), p(.58, a), p(.40, a), p(.40, b)); } G.mat(M.plain, 0x131415); G.add(new THREE.CylinderGeometry(.46, .46, .27, 20), new THREE.Matrix4().makeRotationZ(Math.PI / 2).setPosition(s * (w - .11), .46, z)); G.mat(M.metal, 0xb4b8bb).add(new THREE.CylinderGeometry(.25, .25, .285, 14), new THREE.Matrix4().makeRotationZ(Math.PI / 2).setPosition(s * (w - .11), .46, z)); });
  // the door well: dark, with a lit step
  G.mat(M.plain, 0x1d2226).box(-w - .012, .42, 3.05, -w - .004, 2.5, 4.05); G.mat(M.plain, 0xd8b45a).box(-w - .02, .42, 3.05, -w - .004, .47, 4.05);
  return G.build();
}
function doorGeo() { const G = new Geo(); G.mat(M.plain, 0x2f3a40).box(-.012, .46, -.24, .012, 2.46, .24); G.mat(M.plain, 0xe9e7e0); for (const [a, b, c, d] of [[.44, 2.5, -.25, -.19], [.44, 2.5, .19, .25], [.44, .56, -.25, .25], [2.4, 2.5, -.25, .25]]) G.box(-.02, a, c, .02, b, d); return G.build(); }

// The stops, line names and hours are the university's; the way between two stops is the shortest one over the streets (bus.py).
export const shuttleData = (props) => { const B = props.bus; return { lines: B.lines.map(l => ({ ...l, zh: Du(l.zh, l.en), hours: Du(l.hours[1], l.hours[0]) })), stops: Object.entries(B.stops).map(([id, s]) => ({ ...s, id, zh: Du(s.zh, s.en), L: B.lines.map((l, i) => [i, (l.stops.find(q => q[0] === id) || [])[1]]).filter(q => q[1] !== undefined) })) }; };
// the words on the stop signs, for the sheet of either language
export function shuttleWords(D, items, strip, FE, FZ, gy) {
  for (const s of D.stops) items.push((en, A, G) => { const F = en ? FE : FZ, put = (tx, y, w, h, bg, fg, b = '700') => { const t = strip(tx, 58, `${b} $px ${F}`, A); if (!t) return; const k = Math.min(w, t.a * h); for (const f of [0, Math.PI]) { const r = s.r + Math.PI + f; G.quad(s.x + Math.sin(r) * .024, y + gy(s.x, s.z), s.z + Math.cos(r) * .024, r, k, k / t.a, t.uv, bg, fg, .2); } };
    put(en ? s.en : s.zh.zh, 2.36, .74, .115, 0x7d0b0b, 0xfff4e0); s.L.forEach(([i], k) => { const l = D.lines[i], y = 2.13 - k * .27, c = parseInt(l.col.slice(1), 16); put(en ? l.en : l.zh.zh, y, .7, .095, 0xf4efe2, c); put(en ? l.hours.en : l.hours.zh, y - .105, .72, .062, 0xf4efe2, 0x3a332c, '500'); }); });
}
export class Shuttle {
  constructor(W, scene, mat, D, isRoad) {
    this.W = W; this.isRoad = isRoad; this.lines = D.lines.map(l => { const pts = [], n = l.p.length / 2; for (let i = 0; i < n; i++) pts.push([l.p[i * 2] / 10, l.p[i * 2 + 1] / 10]); const cum = [0]; for (let i = 1; i <= n; i++) { const a = pts[i - 1], b = pts[i % n]; cum.push(cum[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1])); } return { ...l, pts, cum, len: cum[n], stops: [] }; });
    this.stops = D.stops; for (const s of this.stops) for (const [i, at] of s.L) this.lines[i].stops.push({ ...s, s: at, of: s }); for (const l of this.lines) l.stops.sort((a, b) => a.s - b.s);
    const g = busGeo(), dg = doorGeo(); this.bus = []; this.led = []; for (const l of this.lines) for (const f of [0, .5]) {
      const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; scene.add(m); const k = Math.round(f * l.stops.length) % l.stops.length, st = l.stops[k], doors = [3.3, 3.8].map(z => { const d = new THREE.Mesh(dg, mat); d.position.set(-BW / 2 - .02, 0, z); m.add(d); return d; });
      const led = new THREE.Mesh(new THREE.PlaneGeometry(1.86, .2), l.led ||= this.board(l)); led.position.set(0, 2.62, BL / 2 + .022); const side = new THREE.Mesh(new THREE.PlaneGeometry(1.5, .16), l.led); side.position.set(-BW / 2 - .02, 2.56, 1.9); side.rotation.y = -Math.PI / 2; m.add(led, side);
      this.bus.push({ m, L: l, s: st.s, v: 0, wait: 6 + 5 * f, x: 0, z: 0, r: 0, y: 0, at: st, doors, open: 0 }); }
    const G = new Geo(); G.push().at(.43, 0, 0).mat(M.metal, 0x6f7477).lathe([[.05, 0], [.05, .06], [.032, .1], [.032, 2.78], [.001, 2.8]], 8); G.mat(M.conc, 0xbab2a4).cyl(0, 0, .2, -.2, .03, 14); G.pop(); G.mat(M.plain, 0x7d0b0b).box(-.4, 2.27, -.02, .4, 2.72, .02); G.mat(M.plain, 0xf4efe2).box(-.4, 1.62, -.02, .4, 2.27, .02); G.box(-.13, 2.5, -.024, .13, 2.66, .024); G.mat(M.plain, 0x7d0b0b).box(-.1, 2.56, -.027, .1, 2.63, .027); for (const x of [-.07, .07]) G.box(x - .025, 2.485, -.027, x + .025, 2.51, .027);  const sg = G.build();
    for (const s of this.stops) { const m = new THREE.Mesh(sg, mat); m.position.set(s.x, 0, s.z); m.rotation.y = s.r; m.castShadow = true; scene.add(m); }
    this.update(0, null);
  }
  // the lit board over the windscreen: line name in the language of the page
  board(l) { const c = document.createElement('canvas'); c.width = 512; c.height = 56; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = patch(new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: 1.1, roughness: .5, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }), { key: 'busled', lift: 'g' }); this.led.push(() => { const x = c.getContext('2d'); x.fillStyle = '#0a0c0e'; x.fillRect(0, 0, 512, 56); x.fillStyle = '#ffb347'; x.font = '700 40px "Helvetica Neue",Arial,"PingFang SC","Microsoft YaHei","Noto Sans CJK SC",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(`${l.zh}`.toUpperCase(), 256, 30, 490); t.needsUpdate = true; }); this.led[this.led.length - 1](); return m; }
  relang() { for (const f of this.led) f(); }
  at(L, s) { s = ((s % L.len) + L.len) % L.len; let lo = 0, hi = L.pts.length; while (hi - lo > 1) { const m = (lo + hi) >> 1; L.cum[m] <= s ? lo = m : hi = m; } const a = L.pts[lo], b = L.pts[(lo + 1) % L.pts.length], t = (s - L.cum[lo]) / (L.cum[lo + 1] - L.cum[lo] || 1); return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), Math.atan2(b[0] - a[0], b[1] - a[1]), L.slow[lo]]; }
  next(b) { let best = null, bd = 1e9; for (const s of b.L.stops) { const d = ((s.s - b.s) % b.L.len + b.L.len) % b.L.len; if (d > .4 && d < bd) { bd = d; best = s; } } return [best, bd]; }
  // the bus that will be at a stop first: [bus, metres to go, place of the stop on its line]
  first(stop) { let r = null; for (const [i, at] of stop.L) for (const b of this.bus) if (b.L === this.lines[i]) { const d = ((at - b.s) % b.L.len + b.L.len) % b.L.len; if (!r || d < r[1]) r = [b, d, at]; } return r; }
  call(stop) { const [b, , at] = this.first(stop); b.s = (at - 55 + b.L.len) % b.L.len; b.wait = 0; b.v = 4; b.at = null; }
  update(dt, pl) {
    const life = this.W.life, folk = this.W.walkers;
    for (const b of this.bus) {
      const L = b.L; b.open += ((b.wait > .7 && b.at ? 1 : 0) - b.open) * Math.min(1, dt * 4);
      if (b.wait > 0) { b.wait -= dt; b.v = 0; if (b.wait <= 0) b.at = null; } else {
        const [st, d] = this.next(b), here = this.at(L, b.s), top = here[3] ? 6.2 : 10.5, fx = Math.sin(b.r), fz = Math.cos(b.r); let queue = false, v = Math.min(top, Math.sqrt(2 * 1.3 * Math.max(0, d)) + .25);
        for (const c of life.cars) { const dx = c.x - b.x, dz = c.z - b.z, f = dx * fx + dz * fz; if (f > 0 && f < 17 && Math.abs(dx * fz - dz * fx) < 1.9 && Math.cos(c.r - b.r) > .1) { v = Math.min(v, Math.max(0, (f - 7.8) * 1.1)); if (c.hold) queue = true; } }
        for (const c of this.bus) if (c !== b) { const dx = c.x - b.x, dz = c.z - b.z, f = dx * fx + dz * fz; if (f > 0 && f < 22 && Math.abs(dx * fz - dz * fx) < 1.9 && Math.cos(c.r - b.r) > .1) { v = Math.min(v, Math.max(0, (f - 11.2) * .9)); if (c.wait > 0 || c.v < .3) queue = true; } }
        const red = life.sig ? life.sig.ahead(b.x, b.z, b.r, b.v || 0, 6.4) : null; if (red !== null) { v = Math.min(v, Math.sqrt(Math.max(0, 3 * (red - .2)))); queue ||= red < 5; }
        if (pl && !b.on) { const dx = pl.x - b.x, dz = pl.z - b.z, f = dx * fx + dz * fz; if (f > 0 && f < 14 && Math.abs(dx * fz - dz * fx) < 1.8) v = 0; }
        if (here[3] && folk) for (const a of folk.list) { if (!a.on || a.x === undefined) continue; const dx = a.x - b.x, dz = a.z - b.z, f = dx * fx + dz * fz; if (f > 0 && f < 13 && Math.abs(dx * fz - dz * fx) < 1.6) v = Math.min(v, Math.max(.5, (f - 6.2) * .8)); }
        b.stuck = v < .3 && d > 3 && !queue ? (b.stuck || 0) + dt : 0; if (b.stuck > 7) v = 3; const q = this.at(L, b.s + 9)[2] - b.r, turn = Math.abs(Math.atan2(Math.sin(q), Math.cos(q))); v = Math.min(v, lerp(top, 3.6, clamp(turn / .7, 0, 1)));
        b.v += clamp(v - b.v, -dt * 4, dt * 1.3); b.s = (b.s + b.v * dt) % L.len; if (d < .6 + b.v * dt) { b.s = st.s; b.wait = 11; b.at = st; b.ev = 'stop'; }
      }
      const f = this.at(L, b.s + 2.45), k = this.at(L, b.s - 2.75); b.x = (f[0] + k[0]) / 2; b.z = (f[1] + k[1]) / 2; b.r = Math.atan2(f[0] - k[0], f[1] - k[1]); const y = this.isRoad(b.x, b.z) ? -DROP : 0; b.y += (y - b.y) * (dt ? Math.min(1, dt * 5) : 1); b.m.position.set(b.x, b.y, b.z); b.m.rotation.y = b.r; b.doors.forEach((o, i) => { o.position.x = -BW / 2 - .02 - .07 * Math.min(1, b.open * 4); o.position.z = 3.3 + i * .5 + (i ? .5 : -.5) * b.open; });
    }
    if (folk && folk.yieldTo) folk.yieldTo(this.bus, dt);
  }
}
