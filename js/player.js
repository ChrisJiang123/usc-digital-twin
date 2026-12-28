// The visitor: mouse-look walking, running, riding, sitting, gestures, and the camera that follows.
import { Du } from './lang.js';
import { THREE, V3, clamp, lerp, smooth, U } from './util.js';

const ang = a => Math.atan2(Math.sin(a), Math.cos(a)), ex = (k, dt) => 1 - Math.exp(-k * dt);
export const GEST = [
  { id: 'wave', zh: Du('挥手', 'Wave'), c: 'wave' }, { id: 'cheer', zh: Du('欢呼', 'Cheer'), c: 'cheer' }, { id: 'clap', zh: Du('鼓掌', 'Clap'), c: 'clap' }, { id: 'dance', zh: Du('跳舞', 'Dance'), c: 'dance', hold: true },
  { id: 'point', zh: Du('指一指', 'Point'), c: 'point' }, { id: 'photo', zh: Du('拍照', 'Selfie'), c: 'photo' }, { id: 'drink', zh: Du('喝咖啡', 'Coffee'), c: 'drink', hold: true }, { id: 'sit', zh: Du('席地坐下', 'Sit down'), c: 'lawn', hold: true, floor: true },
];
export class Player {
  constructor(W) {
    Object.assign(this, { W, x: 0, y: 0, z: 0, r: 0, sp: 0, vy: 0, ground: true, ride: 0, ph: 0, idle: 0, roll: 0, steer: 0, c: 'idle', u: 0, c2: null, u2: 0, w: 0, runT: 0, auto: false, stroll: false, seat: null, veh: null, g: null, look: null, fade: 1, step: 0, stepPh: 0 });
    this.keys = {}; this.joy = { x: 0, y: 0 }; this.pad = { x: 0, y: 0, lx: 0, ly: 0, run: false }; this.view = { yaw: 0, pitch: -.1, dist: 4.2, fp: false, still: 9 }; this.camD = 4; this.cp = new V3(1e9, 0, 0); this.t3 = new V3(); this.sy = 0; this.ev = [];
  }
  get cast() { return this.W.cast; } get moving() { return this.sp > .15; }
  place(x, z, r) { this.x = x; this.z = z; this.y = this.W.groundY(x, z); this.sy = this.y; this.vy = 0; this.ground = true; this.sp = 0; if (r !== undefined) this.r = r; this.stand(true); this.veh = null; this.cp.set(1e9, 0, 0); }
  input() {
    const k = this.keys, d = (a, b) => (k[a] || k[b] ? 1 : 0); let f = d('KeyW', 'ArrowUp') - d('KeyS', 'ArrowDown') - this.joy.y - this.pad.y, r = d('KeyD') - d('KeyA') + this.joy.x + this.pad.x; if (k.KeyS || k.ArrowDown) this.auto = false; if (this.auto) f = 1; const m = Math.hypot(f, r); return { f, r, m: Math.min(1, m), run: k.ShiftLeft || k.ShiftRight || Math.hypot(this.joy.x, this.joy.y) > .94 || this.pad.run || this.auto };
  }
  mouse(dx, dy, s) { const v = this.view; v.yaw -= dx * s; v.pitch = clamp(v.pitch - dy * s * (v.inv ? -1 : 1), -1.38, 1.25); v.still = 0; }
  jump() { if (this.veh) return; if (this.seat) { this.stand(); return; } if (this.ground) { this.vy = this.ride ? 3.6 : 4.75; this.ground = false; this.jt = 0; this.ev.push('jump'); } }
  gesture(i) { const G = GEST[i]; if (!G || this.ride || this.veh) return false; if (this.g && this.g.G === G && G.hold) { this.g.out = true; return true; } if (this.seat && G.floor) { this.stand(); return true; } this.stand(); this.g = { G, c: G.c, w: 0, t: 0, u: 0 }; if (G.floor) this.seat = { floor: true }; this.ev.push('g:' + G.id); return true; }
  sit(s) { this.g = { c: s.c || 'sit', w: 0, t: 0, u: 0, G: { hold: true } }; this.seat = { ...s, fx: this.x, fz: this.z, fr: this.r, k: 0 }; this.sp = 0; this.ev.push('sit'); }
  stand(now) { if (this.seat) { const s = this.seat; this.seat = null; if (this.g) this.g.out = true; if (s.x !== undefined && !now) { const o = { x: s.x + Math.sin(s.r) * .75, z: s.z + Math.cos(s.r) * .75 }; this.W.push(o, .3); this.x = o.x; this.z = o.z; this.ev.push('stand'); } } if (now) this.g = null; }
  update(dt) { const n = Math.max(1, Math.ceil(dt / .034)); for (let i = 0; i < n; i++) this.stepOnce(dt / n); }
  stepOnce(dt) {
    const W = this.W, v = this.view, I = this.input(), k = this.keys; v.still += dt; if (k.ArrowLeft) { v.yaw += dt * 2.1; v.still = 0; } if (k.ArrowRight) { v.yaw -= dt * 2.1; v.still = 0; } if (this.pad.lx || this.pad.ly) { this.mouse(this.pad.lx * dt * 1000, this.pad.ly * dt * 700, .0028); }
    if (this.veh) { this.sp = 0; this.anim(dt); return; }
    if (this.follow && I.m < .05 && !this.seat) { const t = this.follow(this); if (t) { const a = Math.atan2(t[0] - this.x, t[1] - this.z); v.yaw += ang(a - v.yaw) * ex(1.6, dt) * (v.still > .6 ? 1 : 0); I.m = 1; I.abs = a; I.run = t[2]; } } else if (I.m > .05 && this.follow) { this.follow = null; this.ev.push('manual'); }
    if (this.seat) { const s = this.seat; if (I.m > .3) { this.stand(); } else if (s.x !== undefined) { s.k = Math.min(1, s.k + dt * 2.4); const e = smooth(0, 1, s.k); this.x = lerp(s.fx, s.x, e); this.z = lerp(s.fz, s.z, e); this.y = lerp(this.y, s.y || 0, e); this.r = s.fr + ang(s.r - s.fr) * e; } this.anim(dt); return; }
    // how fast
    let max; if (this.ride === 1) max = I.run ? 10.5 : 6.2; else if (this.ride === 2) max = I.run ? 7.4 : 4.6; else if (I.run && I.m > .2) { this.runT = Math.min(3, this.runT + dt); max = lerp(4.5, 6.7, smooth(.6, 2.6, this.runT)); } else { this.runT = 0; max = this.stroll ? 1.2 : 2.05; } if (this.ride && this.y < -2) max *= .5;
    const tgt = max * I.m, kA = this.ride ? (tgt > this.sp ? 1.5 : 1.9) : (tgt > this.sp ? 7 : 10); this.sp += (tgt - this.sp) * ex(kA, dt); if (this.sp < .02 && !tgt) this.sp = 0;
    if (I.m > .05) { const a = I.abs ?? v.yaw + Math.atan2(-I.r, I.f), d = ang(a - this.r), kT = this.ride === 1 ? 3.4 - Math.min(1.6, this.sp * .16) : this.ride ? 3.6 : 11; const tr = d * ex(kT, dt); this.r += tr; this.steer += (clamp(tr / dt * .10 * Math.min(1, this.sp / 4), -.42, .42) - this.steer) * ex(6, dt); if (!this.ride && Math.abs(d) > 2.2 && this.sp > 2.5) this.sp *= 1 - Math.min(.5, dt * 8); } else this.steer *= 1 - ex(5, dt); this.roll = this.ride ? this.steer : 0;
    if (this.sp > .02) { const o = { x: this.x + Math.sin(this.r) * this.sp * dt, z: this.z + Math.cos(this.r) * this.sp * dt }, bx = o.x, bz = o.z; W.push(o, this.ride === 1 ? .42 : .28); const gy = W.groundY(o.x, o.z); if (gy - this.y < 1.35 || !this.ground && gy < this.y + .4) { const mv = Math.hypot(o.x - this.x, o.z - this.z), want = this.sp * dt; this.x = clamp(o.x, -712, 792); this.z = clamp(o.z, -992, 1092); if (Math.hypot(o.x - bx, o.z - bz) > 1e-4 && mv < want * .5) this.sp *= 1 - Math.min(.6, dt * 6); } else this.sp *= .2; }
    const gy = W.groundY(this.x, this.z); if (!this.ground) { this.jt += dt; this.vy -= 11.8 * dt; this.y += this.vy * dt; if (this.y <= gy && this.vy < 0) { this.y = gy; this.ground = true; this.vy = 0; this.land = .22; this.ev.push('land'); } } else if (gy < this.y - 1.2) { this.ground = false; this.vy = 0; this.jt = .3; } else this.y += (gy - this.y) * ex(16, dt);
    this.anim(dt);
  }
  anim(dt) {
    const C = this.cast, S = this.look.s, clip = n => C.clip(this, n), v = this.sp; this.idle += dt; if (this.land > 0) this.land -= dt; const g = this.g;
    if (g) { const c = clip(g.c); g.t += dt; g.u += dt / c.dur; const ends = !g.G.hold && g.t > c.dur - .28; if (ends || (v > .3 && !g.G.floor && !this.seat)) g.out = true; g.w += (g.out ? -dt / .28 : dt / .24); if (g.w <= 0 && g.out) this.g = null; else g.w = Math.min(1, g.w); }
    if (this.ride) { const n = this.ride === 1 ? 'bike' : 'board'; if (this.ride === 1 && this.input().m > .05) this.ph += dt * Math.min(1.7, .25 + v * .19); else if (this.ride === 2) this.ph += dt / 3; this.c = n; this.u = this.ph; this.c2 = null; this.w = 0; return; }
    let A, B, w; if (v < .05) { A = B = 'idle'; w = 0; } else if (v < 1.2) { A = 'stroll'; B = 'walk'; w = smooth(.7, 1.2, v); } else if (v < 2.3) { A = 'walk'; B = 'walkf'; w = smooth(1.35, 2.0, v); } else if (v < 3.4) { A = 'walkf'; B = 'jog'; w = smooth(2.3, 3.2, v); } else { A = 'jog'; B = 'run'; w = smooth(3.6, 5.8, v); }
    if (v >= .05) { const a = clip(A), b = clip(B), st = lerp(a.sp * a.dur, b.sp * b.dur, w) * S; const p0 = this.ph; this.ph += v * dt / st; if (this.ground && Math.floor(this.ph * 2 + .15) !== Math.floor(p0 * 2 + .15)) this.ev.push('step'); this.mv = Math.min(1, (this.mv || 0) + dt * 7); } else { this.mv = Math.max(0, (this.mv || 0) - dt * 5); }
    this.lastA = v >= .05 ? (w > .5 ? B : A) : this.lastA || 'walk';
    // two slots: base gait, plus either its neighbour, the idle, a jump or a gesture on top
    const over = !this.ground || this.land > 0 ? { c: 'jump', u: this.ground ? .93 : clamp(.16 + (1 - (this.vy + 4.75) / 9.5) * .68, .1, .86), w: this.ground ? clamp(this.land / .22, 0, 1) * .8 : clamp(this.jt / .09, 0, 1) } : g ? { c: g.c, u: g.u, w: smooth(0, 1, g.w) } : null;
    if (over) { this.c = v < .05 ? 'idle' : w > .5 ? B : A; this.u = v < .05 ? this.idle / clip('idle').dur : this.ph; this.c2 = over.c; this.u2 = over.u; this.w = over.w; return; }
    if (this.mv < 1) { this.c = 'idle'; this.u = this.idle / clip('idle').dur; this.c2 = this.lastA; this.u2 = this.ph; this.w = smooth(0, 1, this.mv); } else { this.c = A; this.u = this.ph; this.c2 = B; this.u2 = this.ph; this.w = w; }
  }
  // third person over the shoulder, or first person
  camera(cam, dt, fovBase, o = {}) {
    const W = this.W, v = this.view, S = this.look.s, H = (this.cast.av[this.look.av].H - .115) * S; this.sy += (this.y - this.sy) * (Math.abs(this.y - this.sy) > 2 ? 1 : ex(18, dt)); let drop = 0; if (this.seat || this.sd) { const t = this.seat ? this.seat.floor ? .82 : .40 : 0; this.sd = (this.sd || 0) + (t - (this.sd || 0)) * ex(4, dt); if (this.sd < .01 && !this.seat) this.sd = 0; drop = this.sd; }
    this.lo = (this.lo || 0) + ((v.fp ? 0 : o.low || 0) - (this.lo || 0)) * ex(4, dt); const eye = this.sy + H - drop - this.lo + (this.ride === 1 ? .02 : this.ride === 2 ? .05 : 0) + (this.land > 0 ? -.10 * Math.sin(this.land / .22 * Math.PI) : 0), cy = Math.cos(v.pitch), sy = Math.sin(v.pitch), dx = Math.sin(v.yaw) * cy, dz = Math.cos(v.yaw) * cy; let d = v.fp ? 0 : o.dist || v.dist;
    if (d) { const side = .42 * Math.min(1, d / 4) * (this.seat ? 0 : 1), sx = -Math.cos(v.yaw) * side, sz = Math.sin(v.yaw) * side; let k = .3; for (; k < d; k += .16) { const x = this.x + sx - dx * k, z = this.z + sz - dz * k, y = eye - sy * k + .05; if (W.solid(x, z, .2, y) || y < W.groundY(x, z) + .2) break; } d = Math.max(.35, Math.min(d, k - .1)); this.camD += (d - this.camD) * (d < this.camD ? ex(26, dt) : ex(4.5, dt)); const t = this.t3.set(this.x + sx, eye + .05, this.z + sz); if (this.cp.x > 1e8) { this.cp.copy(t); this.camD = d; } this.cp.x = t.x; this.cp.z = t.z; this.cp.y = this.cp.y + (t.y - this.cp.y) * ex(22, dt); cam.position.set(this.cp.x - dx * this.camD, this.cp.y - sy * this.camD, this.cp.z - dz * this.camD); const gy = W.groundY(cam.position.x, cam.position.z); if (gy < 1e8) cam.position.y = Math.max(cam.position.y, gy + .2); }
    else { const bob = this.ground && !this.ride && !this.seat ? Math.min(1, this.sp / 3) : 0, p = this.ph * Math.PI * 2; cam.position.set(this.x + Math.sin(this.r) * .10 - Math.cos(v.yaw) * Math.sin(p) * .012 * bob, eye + .03 + Math.cos(p * 2) * .022 * bob, this.z + Math.cos(this.r) * .10 + Math.sin(v.yaw) * Math.sin(p) * .012 * bob); this.camD = .3; }
    cam.rotation.set(v.pitch, v.yaw + Math.PI, (v.fp && this.ride ? -this.roll * .5 : 0), 'YXZ'); const f = fovBase + (this.ride ? smooth(6, 10.5, this.sp) * 9 : smooth(4.2, 6.6, this.sp) * 6); if (Math.abs(cam.fov - f) > .05) { cam.fov += (f - cam.fov) * ex(4, dt); cam.updateProjectionMatrix(); }
  }
  get hidden() { return this.view.fp && !this.veh || this.camD < .55; }
}
