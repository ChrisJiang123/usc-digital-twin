// Sky, sun, moon, stars, weather and the light they give. Everything is computed for Los Angeles (34.02 N, 118.29 W).
import { Du } from './lang.js';
import { THREE, U, V3, C3, clamp, lerp, smooth, NOISE, SKYLOOK } from './util.js';

const LAT = 34.0206 * Math.PI / 180, LON = -118.2854, D2R = Math.PI / 180;
export const SEASONS = [
  { id: 'spring', zh: Du('春', 'Spring'), note: Du('5 月 14 日 · 蓝花楹盛开的毕业季', 'May 14 · jacarandas out for commencement'), m: 5, d: 14, tz: -7 },
  { id: 'summer', zh: Du('夏', 'Summer'), note: Du('7 月 18 日 · 日照最长的时候', 'July 18 · the longest days'), m: 7, d: 18, tz: -7 },
  { id: 'autumn', zh: Du('秋', 'Autumn'), note: Du('10 月 24 日 · 橄榄球赛季', 'October 24 · football season'), m: 10, d: 24, tz: -7 },
  { id: 'winter', zh: Du('冬', 'Winter'), note: Du('1 月 16 日 · 洛杉矶的雨季', 'January 16 · the rainy season in Los Angeles'), m: 1, d: 16, tz: -8 },
];
// cov cloud cover, dim direct-sun loss, fog density, haze mie multiplier, rain 0..1, wind 0..1
export const WEATHERS = [
  { id: 'clear', zh: Du('晴朗', 'Clear'), cov: .10, dim: 0, fog: .000055, haze: 1, rain: 0, wind: .25, tint: [1, 1, 1] },
  { id: 'fair', zh: Du('多云', 'Fair'), cov: .46, dim: .12, fog: .000075, haze: 1.2, rain: 0, wind: .4, tint: [1, 1, 1] },
  { id: 'overcast', zh: Du('阴天', 'Overcast'), cov: 1, dim: .86, fog: .00028, haze: 2, rain: 0, wind: .3, tint: [1, 1, 1] },
  { id: 'marine', zh: Du('海雾', 'Marine layer'), cov: .97, dim: .8, fog: .0042, haze: 3, rain: 0, wind: .12, tint: [1.02, 1.03, 1.05] },
  { id: 'rain', zh: Du('小雨', 'Rain'), cov: 1, dim: .9, fog: .0011, haze: 2, rain: .5, wind: .45, tint: [.95, .98, 1.02] },
  { id: 'storm', zh: Du('雷雨', 'Storm'), cov: 1, dim: .96, fog: .0017, haze: 2, rain: 1, wind: .9, tint: [.82, .88, .96] },
  { id: 'santaana', zh: Du('焚风', 'Santa Ana'), cov: .04, dim: .10, fog: .00036, haze: 6, rain: 0, wind: 1, tint: [1.12, 1.0, .82] },
];

const jd = (m, d, h, tz) => { const Y = m <= 2 ? 2025 : 2026, M = m <= 2 ? m + 12 : m, A = Math.floor(Y / 100), B = 2 - A + Math.floor(A / 4); return Math.floor(365.25 * (Y + 4716)) + Math.floor(30.6001 * (M + 1)) + d + (h - tz) / 24 + B - 1524.5; };
const lstOf = J => ((280.46061837 + 360.98564736629 * (J - 2451545) + LON) % 360 + 360) % 360 * D2R;
export function altaz(ra, dec, lst) { const H = lst - ra, sa = Math.sin(dec) * Math.sin(LAT) + Math.cos(dec) * Math.cos(LAT) * Math.cos(H), e = Math.asin(clamp(sa, -1, 1)), y = -Math.cos(dec) * Math.sin(H), x = Math.sin(dec) * Math.cos(LAT) - Math.cos(dec) * Math.sin(LAT) * Math.cos(H); return [e, Math.atan2(y, x)]; }
const dirOf = (e, a) => new V3(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e));
function sunEq(J) { const n = J - 2451545, L = (280.46 + .9856474 * n) * D2R, g = (357.528 + .9856003 * n) * D2R, l = L + (1.915 * Math.sin(g) + .02 * Math.sin(2 * g)) * D2R, ob = 23.439 * D2R; return [Math.atan2(Math.cos(ob) * Math.sin(l), Math.cos(l)), Math.asin(Math.sin(ob) * Math.sin(l)), l]; }
function moonEq(J) { const d = J - 2451545, L = (218.316 + 13.176396 * d) * D2R, M = (134.963 + 13.064993 * d) * D2R, F = (93.272 + 13.22935 * d) * D2R, l = L + 6.289 * D2R * Math.sin(M), b = 5.128 * D2R * Math.sin(F), ob = 23.439 * D2R; return [Math.atan2(Math.sin(l) * Math.cos(ob) - Math.tan(b) * Math.sin(ob), Math.cos(l)), Math.asin(Math.sin(b) * Math.cos(ob) + Math.cos(b) * Math.sin(ob) * Math.sin(l)), l]; }

// ---------- atmosphere: single scattering plus a cheap multiple-scattering term, integrated on the CPU
const R0 = 6371e3, RT = 6431e3, BR = [5.8e-6, 13.5e-6, 33.1e-6], BO = [.65e-6, 1.88e-6, .085e-6], HR = 8000, HM = 1200;
const LW = 64, LH = 48;
function transm(h, mu, mie, out) { // to space from height h along zenith cosine mu
  const r = R0 + h; let sh = 1; if (mu < 0) { sh = smooth(-14000, 9000, r * Math.sqrt(1 - mu * mu) - R0); if (sh <= 0) { out[0] = out[1] = out[2] = 0; return out; } }
  const deg = 90 - Math.acos(clamp(mu, -1, 1)) / D2R; let am = deg > -2 ? 1 / (Math.max(.01, Math.sin(Math.max(deg, .01) * D2R)) + .15 * Math.pow(Math.max(deg, .01) + 3.885, -1.253)) : 40; if (deg < 0) am = 38 * (1 + -deg * .55);
  const a = Math.exp(-h / HR) * HR * am, b = Math.exp(-h / HM) * HM * Math.min(am, 38), o = h < 25000 ? 22000 * Math.min(am, 22) * .5 : 5000;
  for (let k = 0; k < 3; k++) out[k] = sh * Math.exp(-(BR[k] * a + mie * 1.1 * b + BO[k] * o)); return out;
}
const T0 = [0, 0, 0];
function skyRay(e, da, se, mie, out) {
  const ce = Math.cos(e), sy = Math.sin(e), cs = Math.cos(se), ss = Math.sin(se), mu = clamp(sy * ss + ce * cs * Math.cos(da), -1, 1), r = R0 + 60, b = r * sy, c = r * r - RT * RT, t1 = -b + Math.sqrt(b * b - c), N = 20, g = .78;
  const pr = 3 / (16 * Math.PI) * (1 + mu * mu), pm = 3 / (8 * Math.PI) * ((1 - g * g) * (1 + mu * mu)) / ((2 + g * g) * Math.pow(1 + g * g - 2 * g * mu, 1.5)), ms = .55 / (4 * Math.PI);
  let oR = 0, oM = 0, oO = 0, prev = 0; out[0] = out[1] = out[2] = 0;
  for (let i = 0; i < N; i++) {
    const nx = t1 * Math.pow((i + 1) / N, 2.4), dt = nx - prev, t = prev + dt * .5; prev = nx; const rr = Math.sqrt(r * r + t * t + 2 * r * t * sy), h = rr - R0, dr = Math.exp(-h / HR), dm = Math.exp(-h / HM);
    oR += dr * dt; oM += dm * dt; oO += Math.max(0, 1 - Math.abs(h - 25000) / 15000) * dt;
    const ux = t * ce * Math.cos(da), uy = r + t * sy, zz = (ux * cs + uy * ss) / rr; transm(h, zz, mie, T0);
    for (let k = 0; k < 3; k++) { const T = Math.exp(-(BR[k] * oR + mie * 1.1 * oM + BO[k] * oO)); out[k] += T * dt * T0[k] * (BR[k] * dr * (pr + ms) + mie * dm * (pm + ms)); }
  }
  return out;
}

export class Env {
  constructor(renderer, scene) {
    this.r = renderer; this.scene = scene; this.hour = 9.5; this.season = 0; this.speed = 0; this.w = { ...WEATHERS[0], tint: [1, 1, 1] }; this.target = WEATHERS[0]; this.flash = 0; this.nextFlash = 4; this.dirty = true;
    this.front = new Float32Array(LW * LH * 4); this.back = new Float32Array(LW * LH * 4); this.tex = new THREE.DataTexture(this.front, LW, LH, THREE.RGBAFormat, THREE.FloatType); this.tex.minFilter = this.tex.magFilter = THREE.LinearFilter; this.tex.needsUpdate = true; U.uSky.value = this.tex;
    this.half = new Uint16Array(LW * LH * 4); this.tex = new THREE.DataTexture(this.half, LW, LH, THREE.RGBAFormat, THREE.HalfFloatType); this.tex.minFilter = this.tex.magFilter = THREE.LinearFilter; U.uSky.value = this.tex;
    this.sun = new THREE.DirectionalLight(0xffffff, 3); this.sun.castShadow = true; const s = this.sun.shadow; s.mapSize.set(4096, 4096); s.bias = -.00022; s.normalBias = .05; s.camera.near = 10; s.camera.far = 900; scene.add(this.sun, this.sun.target);
    this.hemi = new THREE.HemisphereLight(0x8fb4ff, 0x40372c, 0); scene.add(this.hemi); this.sd = new V3(0, 1, 0); this.md = new V3(0, 1, 0); this.span = 130;
    const domeU = { uMoon: { value: this.md }, uMoonSun: { value: new V3(1, 0, 0) }, uStarM: { value: new THREE.Matrix3() }, uTime: U.uTime, uNight: U.uNight, uSky: U.uSky, uSun: U.uSun, uSunCol: U.uSunCol, uSkyGain: U.uSkyGain, uCloud: U.uCloud, uFlash: U.uFlash, uFog: U.uFog, uFogTint: U.uFogTint, uEnv: { value: 0 } }; this.domeU = domeU;
    this.domeMat = new THREE.ShaderMaterial({
      uniforms: domeU, side: THREE.BackSide, depthWrite: false,
      vertexShader: 'varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',
      fragmentShader: `varying vec3 vD;uniform vec3 uMoon,uMoonSun,uFogTint;uniform float uTime,uNight,uCloud,uFlash,uFog,uEnv;${SKYLOOK}${NOISE}
      void main(){vec3 d=normalize(vD);vec3 c=skyLUT(d);
       float gl=exp(-max(d.y,0.)*6.);c+=uNight*(vec3(.007,.010,.022)+vec3(.050,.036,.030)*gl*(1.+.7*max(0.,dot(normalize(d.xz+1e-5),vec2(.62,-.78)))));
       float cs=dot(d,uSun);if(uEnv<.5)c+=uSunCol*smoothstep(.99994,.99997,cs)*18.*(1.-smoothstep(.5,.95,uCloud));c+=uSunCol*pow(max(cs,0.),900.)*.35*(1.-uCloud*.8);
       // moon with its real phase
       float cm=dot(d,uMoon);if(cm>.99985&&uMoon.y>-.05){vec3 r=normalize(cross(vec3(0,1,0),uMoon)),u=cross(uMoon,r);vec2 q=vec2(dot(d,r),dot(d,u))/.0165;float rr=dot(q,q);if(rr<1.){vec3 n=r*q.x+u*q.y-uMoon*sqrt(1.-rr);float l=smoothstep(-.03,.25,dot(n,uMoonSun));float t=.72+.28*fbm(q*2.6+3.);c+=vec3(1.,.96,.88)*(l*t*1.5+.012)*mix(.25,1.,uNight)*(1.-uCloud*.85);}}
       c+=vec3(.5,.55,.7)*pow(max(cm,0.),700.)*.05*uNight*(1.-uCloud*.6);
       if(d.y>.0){vec2 p=d.xz/(d.y+.16)*1.15+vec2(uTime*.0028,uTime*.0011);float n=fbm(p*1.3)+.5*fbm(p*4.1+7.)*.55;n=n/1.22;float th=mix(.74,.12,uCloud);float k=smoothstep(th,th+.26,n);
        float n2=fbm((p+uSun.xz*.12)*1.3)+.5*fbm((p+uSun.xz*.1)*4.1+7.)*.55;n2/=1.22;float lit=clamp(.62+(n-n2)*3.2,0.,1.);
        vec3 amb=skyLUT(normalize(vec3(d.x,.55,d.z)))*1.05;vec3 cc=amb*mix(.75,1.15,lit)+uSunCol*(.10+.16*lit+.35*pow(max(cs,0.),12.))*(1.-smoothstep(.75,1.,uCloud)*.93);
        cc+=uNight*vec3(.020,.017,.017)+uFlash*vec3(.8,.85,1.)*(.4+n);float fade=smoothstep(.015,.17,d.y);c=mix(c,cc,k*fade*mix(.86,.97,uCloud));}
       float fg=1.-exp(-uFog*mix(900.,3500.,exp(-max(d.y,0.)*9.)));vec3 fc=skyLUT(normalize(vec3(d.x,max(d.y*.4,.035),d.z)))*uFogTint+uNight*vec3(.030,.026,.030);c=mix(c,fc,clamp(fg,0.,1.)*exp(-max(d.y,0.)*2.2));
       if(uEnv<.5&&d.y<-.01)c=mix(c,vec3(.24,.225,.20)*(skyLUT(normalize(vec3(.3,.8,.2)))*1.1+uSunCol*max(uSun.y,0.)*.3*(1.-uCloud*.9)),smoothstep(-.01,-.06,d.y)); // below the horizon the sky is ground-coloured: a hairline seam between two paving stones must not flash white
       if(uEnv>.5){float l=dot(c,vec3(.3,.5,.2));c=mix(c,vec3(l)*vec3(1.04,1.,.95),.45);}gl_FragColor=vec4(c,1.);
       #include <tonemapping_fragment>
       #include <colorspace_fragment>
      }`,
    });
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(10, 48, 32), this.domeMat); this.dome.frustumCulled = false; this.dome.renderOrder = 900; scene.add(this.dome);
    this.envScene = new THREE.Scene(); this.envDome = new THREE.Mesh(this.dome.geometry, this.domeMat); this.envDome.frustumCulled = false; this.envScene.add(this.envDome); this.pm = new THREE.PMREMGenerator(renderer); this.envT = 0;
    this.job = null; this.lastKey = '';
  }
  async loadStars(list) { // [ra,dec,mag,bv]
    const n = list.length, p = new Float32Array(n * 3), a = new Float32Array(n * 4);
    list.forEach(([ra, de, m, bv], i) => {
      const r = ra * D2R, d = de * D2R; p.set([Math.cos(d) * Math.cos(r), Math.cos(d) * Math.sin(r), Math.sin(d)], i * 3); const t = clamp((bv + .3) / 1.9, 0, 1);
      a.set([lerp(.66, 1, Math.min(1, t * 1.8)), lerp(.78, .74, t) + (t < .4 ? .12 : 0), lerp(1.12, .45, t), Math.pow(10, -.4 * (m - 1.2))], i * 4);
    });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aS', new THREE.BufferAttribute(a, 4));
    this.starU = { uPost: U.uPost, uM: this.domeU.uStarM, uK: { value: 1 }, uTime: U.uTime, uPx: { value: this.r.getPixelRatio() } };
    this.stars = new THREE.Points(g, new THREE.ShaderMaterial({
      uniforms: this.starU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: `attribute vec4 aS;uniform mat3 uM;uniform float uK,uTime,uPx;varying vec3 vC;void main(){vec3 d=uM*position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(d*10.,1.);gl_Position=p.xyww;gl_Position.z=p.w*.99999;float b=pow(aS.a,.55);
       float tw=1.+.22*sin(uTime*(3.+fract(aS.a*91.)*5.)+aS.a*700.)*(1.-smoothstep(.2,.9,d.y));float ex=smoothstep(-.01,.22,d.y);vC=aS.rgb*(.10+b)*tw*ex*uK*3.6;gl_PointSize=uPx*clamp(1.9+b*2.6,1.8,6.5);if(d.y<-.01)gl_Position=vec4(2.);}`,
      fragmentShader: 'varying vec3 vC;uniform float uPost;void main(){vec2 q=gl_PointCoord-.5;float a=exp(-dot(q,q)*18.);vec3 c=vC*a;gl_FragColor=vec4(uPost>.5?pow(min(c,vec3(1.6)),vec3(2.2))*.8:c,1.);}',
    })); this.stars.frustumCulled = false; this.stars.renderOrder = 901; this.scene.add(this.stars); this.nStars = n;
  }
  setWeather(i, now) { this.target = WEATHERS[i]; this.wi = i; if (now) { Object.assign(this.w, WEATHERS[i], { tint: [...WEATHERS[i].tint] }); } this.dirty = true; }
  astro() {
    const S = SEASONS[this.season], J = jd(S.m, S.d, this.hour, S.tz), lst = lstOf(J), [ra, de] = sunEq(J), [e, a] = altaz(ra, de, lst); this.sunEl = e; this.sunAz = a; this.sd.copy(dirOf(e, a));
    const [mr, md] = moonEq(J), [me, ma] = altaz(mr, md, lst); this.moonEl = me; this.md.copy(dirOf(me, ma)); // sun direction as seen from the moon
    this.domeU.uMoonSun.value.copy(this.sd); this.phase = .5 * (1 - this.sd.dot(this.md));
    const cl = Math.cos(lst), sl = Math.sin(lst), sp = Math.sin(LAT), cp = Math.cos(LAT); // equatorial -> x east, y up, z south
    this.domeU.uStarM.value.set(-sl, cl, 0, cp * cl, cp * sl, sp, sp * cl, sp * sl, -cp);
  }
  bake(rows) { // incremental sky integration
    const w = this.w, mie = 3.2e-6 * w.haze, out = [0, 0, 0], se = this.job.se, G = 26 * (1 + 7 * smooth(.03, -.10, se)), B = this.back;
    for (; rows-- && this.job.y < LH; this.job.y++) {
      const y = this.job.y, v = (y + .5) / LH * 2 - 1, e = Math.sign(v) * v * v * Math.PI / 2;
      for (let x = 0; x < LW; x++) {
        const o = (y * LW + x) * 4; if (v < 0) { B[o + 3] = 1; continue; }
        skyRay(Math.max(e, .004), x / (LW - 1) * Math.PI, se, mie, out); let l = (out[0] * .3 + out[1] * .5 + out[2] * .2) * G;
        const day = smooth(-.12, .25, se), grey = (l * .35 + (.05 + .62 * Math.max(0, Math.sin(se))) * day * .55 + .004) * (1 - .45 * w.rain) * (1.12 - .3 * Math.cos(e)); const k = smooth(.55, 1, w.cov) * .95;
        B[o] = lerp(out[0] * G, grey * .98, k); B[o + 1] = lerp(out[1] * G, grey, k); B[o + 2] = lerp(out[2] * G, grey * 1.05, k); B[o + 3] = 1;
      }
    }
    if (this.job.y < LH) return false;
    // ground bounce below the horizon
    const mid = LH / 2, sc = this.sunColor(se), s = Math.max(0, Math.sin(se)); let ar = 0, ag = 0, ab = 0; for (let y = mid; y < LH; y++) for (let x = 0; x < LW; x += 4) { const o = (y * LW + x) * 4; ar += B[o]; ag += B[o + 1]; ab += B[o + 2]; } const n = mid * LW / 4; ar /= n; ag /= n; ab /= n; this.amb = [ar, ag, ab];
    for (let y = 0; y < mid; y++) for (let x = 0; x < LW; x++) { const o = (y * LW + x) * 4; B[o] = .2 * (ar + sc.r * s * .32); B[o + 1] = .19 * (ag + sc.g * s * .32); B[o + 2] = .165 * (ab + sc.b * s * .32); }
    for (let i = 0; i < B.length; i++) this.half[i] = THREE.DataUtils.toHalfFloat(Math.min(B[i], 60)); this.tex.needsUpdate = true; return true;
  }
  sunColor(se) { const T = transm(60, Math.sin(Math.max(se, -.01)), 3.2e-6 * this.w.haze, [0, 0, 0]), k = 9.5 * (1 - this.w.dim) * smooth(-.012, .03, se); return new C3(T[0] * k, T[1] * k, T[2] * k); }
  update(dt, focus, force) {
    if (this.speed) { this.hour = (this.hour + dt * this.speed / 3600 + 24) % 24; }
    const w = this.w, t = this.target, k = force ? 1 : 1 - Math.exp(-dt * .9); let ch = 0; for (const p of ['cov', 'dim', 'fog', 'haze', 'rain', 'wind']) { const d = t[p] - w[p]; w[p] += d * k; ch += Math.abs(d) / (Math.abs(t[p]) + .3); } for (let i = 0; i < 3; i++) w.tint[i] += (t.tint[i] - w.tint[i]) * k;
    this.astro(); const se = this.sunEl, night = 1 - smooth(-.21, -.015, se);
    U.uNight.value = night; U.uHour.value = this.hour; U.uCloud.value = w.cov; U.uFog.value = w.fog * lerp(1, .8, night); U.uFogTint.value.setRGB(...w.tint); U.uWind.value = w.wind; U.uLamp.value = smooth(.05, -.06, se) * .9 + (w.cov > .95 && w.rain > .3 ? .25 : 0) * smooth(.3, .05, se); U.uWet.value += (clamp(w.rain * 1.6, 0, 1) - U.uWet.value) * (force ? 1 : 1 - Math.exp(-dt * .35)); U.uFogLift.value = 0;
    // lightning
    this.flash *= Math.exp(-dt * 7); if (w.rain > .8 && !force) { this.nextFlash -= dt; if (this.nextFlash < 0) { this.flash = 1; this.nextFlash = 5 + Math.random() * 11; this.onflash && this.onflash(); this.again = .13; } if (this.again > 0) { this.again -= dt; if (this.again <= 0) this.flash = .8; } } U.uFlash.value = this.flash * .55;
    const key = Math.round(se * 700) + '|' + Math.round(w.cov * 60) + '|' + Math.round(w.haze * 12) + '|' + Math.round(w.rain * 20);
    if (force || !this.job && key !== this.lastKey) { this.job = { y: LH / 2, se }; this.lastKey = key; }
    if (this.job && this.bake(force ? 999 : 5)) { this.job = null; this.renderEnv(); }
    // direct light: sun by day, moon by night
    const sc = this.sunColor(se), moon = night > .6 && this.moonEl > .03 ? (.05 + .32 * this.phase) * (1 - w.cov * .85) * smooth(.6, 1, night) : 0; U.uSunCol.value.copy(sc);
    const L = this.sun, D = moon > 0 && se < -.05 ? this.md : this.sd; U.uSun.value.copy(this.sd); if (D === this.md) L.color.setRGB(.55, .68, 1), L.intensity = moon; else { const m = Math.max(sc.r, sc.g, sc.b, 1e-4); L.color.setRGB(sc.r / m, sc.g / m, sc.b / m); L.intensity = m; }
    L.visible = L.intensity > .01; const S = this.span, tx = S * 2 / L.shadow.mapSize.x, c = L.shadow.camera; if (c.right !== S) { c.left = c.bottom = -S; c.right = c.top = S; c.updateProjectionMatrix(); }
    const dir = new V3().copy(D); if (dir.y < .06) { dir.y = .06; dir.normalize(); } // snap to texels so shadows do not crawl
    const up = Math.abs(dir.y) > .99 ? new V3(1, 0, 0) : new V3(0, 1, 0), rx = new V3().crossVectors(up, dir).normalize(), uy = new V3().crossVectors(dir, rx), f = focus.clone(), a = Math.round(f.dot(rx) / tx) * tx, b = Math.round(f.dot(uy) / tx) * tx, q = f.dot(dir); f.set(0, 0, 0).addScaledVector(rx, a).addScaledVector(uy, b).addScaledVector(dir, q); L.target.position.copy(f); L.position.copy(f).addScaledVector(dir, 450); L.target.updateMatrixWorld();
    this.hemi.intensity = night * .75 * (1 - .3 * w.cov) + this.flash * 1.2; this.hemi.color.setRGB(.55, .66, 1); this.hemi.groundColor.setRGB(.5, .36, .24);
    this.r.toneMappingExposure = lerp(.55, 1.4, night) * lerp(1, 1.55 + .35 * w.rain, smooth(.6, 1, w.cov)); this.r.toneMappingExposure *= lerp(1, 1.35, smooth(.25, .0, se) * (1 - night));
    if (this.stars) { const v = smooth(-.06, -.2, se) * (1 - smooth(.35, .95, w.cov)) * (w.fog > .002 ? 0 : 1); this.stars.visible = v > .01; this.starU.uK.value = v; }
    this.scene.environmentIntensity = lerp(1.3, 1.1, night);
  }
  renderEnv() { this.domeU.uEnv.value = 1; const tm = this.r.toneMapping, ae = this.r.autoClear; this.r.toneMapping = THREE.NoToneMapping; const rt = this.pm.fromScene(this.envScene, 0, 1, 100); this.r.toneMapping = tm; this.r.autoClear = ae; this.domeU.uEnv.value = 0; this.scene.environment = rt.texture; if (this.rt) this.rt.dispose(); this.rt = rt; }
}
