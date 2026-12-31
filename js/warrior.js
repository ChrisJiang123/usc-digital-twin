// Tommy Trojan: Roger Noble Burnham's bronze of 1930 on its concrete plinth, modelled by hand after photographs. Where the real plinth carries the university's seal, this one has a laurel wreath and torch of our own.
// The body is a figure of the MIT-licensed Microsoft Rocketbox library, posed and re-sculpted by script; helmet, crest, trunks, leg armour, shield and rock are built from scratch. data/warrior.bin holds a light
// mesh in three grades, the fine relief, hollows and worn edges of the full model as pictures, and the reliefs and lettering of the plinth.
import { THREE, U, patch, GRID } from './util.js';

const S = 1.18, TURN = 7.1 * Math.PI / 180, AT = [.038, 2.240, .006]; // size of the figure, its turn and place on the plinth (x to its left, z to the front, metres above the slab)
const SLAB = .14, SX = 1.12, SZ = 1.36; // the granite slab: height, half its width, half its depth

async function unpack(u, unzip, picture) {
  const dv = new DataView(u.buffer, u.byteOffset, u.byteLength), hl = dv.getUint32(0, true), h = JSON.parse(new TextDecoder().decode(u.subarray(4, 4 + hl))); let at = 4 + hl;
  const b = new Uint8Array(await unzip(u.subarray(at, at + h.mesh))); at += h.mesh; let o = 0;
  const take = n => { const q = b.subarray(o, o + n); o += n; return q; };
  const nums = (n, k) => { const out = new Uint16Array(n * k); for (let c = 0; c < k; c++) { const lo = take(n), hi = take(n); let v = 0; for (let i = 0; i < n; i++) { const z = lo[i] | hi[i] << 8; v = v + ((z >>> 1) ^ -(z & 1)) & 65535; out[i * k + c] = v; } } return out; };
  const list = n => { const p = take(n), q = take(n), r = take(n), out = new Uint32Array(n); let top = 0; for (let i = 0; i < n; i++) { const z = p[i] | q[i] << 8 | r[i] << 16, v = top - ((z >>> 1) ^ -(z & 1)); out[i] = v; if (v >= top) top = v + 1; } return out; };
  const place = q => { const p = new Float32Array(q.length); for (let i = 0; i < p.length; i++) p[i] = h.lo[i % 3] + q[i] / 65535 * (h.hi[i % 3] - h.lo[i % 3]); return p; };
  const P = place(nums(h.np, 3)), mt = take(h.np), map = list(h.nw), uv = nums(h.nw, 2), f0 = list(h.n0), f1 = list(h.n1), P2 = place(nums(h.nf, 3)), oct = take(h.nf * 2), li = take(h.nf), mt2 = take(h.nf), f2 = list(h.n2);
  const N = new Float32Array(h.np * 3); for (let i = 0; i < f0.length; i += 3) { const a = map[f0[i]] * 3, b = map[f0[i + 1]] * 3, c = map[f0[i + 2]] * 3, x = P[b] - P[a], y = P[b + 1] - P[a + 1], z = P[b + 2] - P[a + 2], X = P[c] - P[a], Y = P[c + 1] - P[a + 1], Z = P[c + 2] - P[a + 2], n = [y * Z - z * Y, z * X - x * Z, x * Y - y * X]; for (const q of [a, b, c]) for (let k = 0; k < 3; k++) N[q + k] += n[k]; }
  const pos = new Float32Array(h.nw * 3), nor = new Float32Array(h.nw * 3), kind = new Uint8Array(h.nw); for (let i = 0; i < h.nw; i++) { const j = map[i] * 3, l = Math.hypot(N[j], N[j + 1], N[j + 2]) || 1; for (let k = 0; k < 3; k++) { pos[i * 3 + k] = P[j + k]; nor[i * 3 + k] = N[j + k] / l; } kind[i] = mt[map[i]]; }
  const geo = (p, n, t, k, ix) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', p); g.setAttribute('normal', n); g.setAttribute('aT', t); g.setAttribute('aM', k); g.setIndex(new THREE.BufferAttribute(ix, 1)); g.computeBoundingSphere(); return g; }, at3 = a => new THREE.BufferAttribute(a, 3);
  const n2 = new Float32Array(h.nf * 3), t2 = new Uint16Array(h.nf * 2); for (let i = 0; i < h.nf; i++) { let x = (oct[i * 2] << 24 >> 24) / 127, y = (oct[i * 2 + 1] << 24 >> 24) / 127; const z = 1 - Math.abs(x) - Math.abs(y); if (z < 0) { const X = (1 - Math.abs(y)) * (x < 0 ? -1 : 1); y = (1 - Math.abs(x)) * (y < 0 ? -1 : 1); x = X; } const l = Math.hypot(x, y, z); n2.set([x / l, y / l, z / l], i * 3); t2[i * 2] = (.05 + .9 * li[i] / 255) * 65535; t2[i * 2 + 1] = 65535 * (1 - 1 / 128); }
  const A = [at3(pos), at3(nor), new THREE.BufferAttribute(uv, 2, true), new THREE.BufferAttribute(kind, 1)], geos = [geo(...A, f0), geo(...A, f1), geo(at3(P2), at3(n2), new THREE.BufferAttribute(t2, 2, true), new THREE.BufferAttribute(mt2, 1), f2)];
  // four grey pictures become the four channels of one texture: tilt in two directions, light, wear
  const grey = async (W, H, len) => { const tex = new Uint8Array(W * H * 4), cv = document.createElement('canvas'); cv.width = W; cv.height = H; const cx = cv.getContext('2d', { willReadFrequently: true });
    for (let c = 0; c < 4; c++) { const im = await picture(u.slice(at, at + len[c])); at += len[c]; cx.drawImage(im, 0, 0, W, H); if (im.close) im.close(); const d = cx.getImageData(0, 0, W, H).data; for (let i = 0; i < tex.length; i += 4) tex[i + c] = d[i]; }
    cv.width = cv.height = 1; const t = new THREE.DataTexture(tex, W, H, THREE.RGBAFormat); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t; };
  const t = await grey(h.res, h.res, h.img);
  const q = h.pl, tx2 = await grey(q.w, q.h, q.img);
  return { geos, tex: t, tex2: tx2, pl: q };
}

function metal(tex, at) {
  const m = patch(new THREE.MeshStandardMaterial({ roughness: .5, metalness: .8, color: 0xffffff }), {
    key: 'warrior', lift: 0, uniforms: { uWar: { value: tex }, uWo: { value: at } }, vh: 'attribute vec2 aT;attribute float aM;varying vec2 vT;varying float vK;varying vec3 vWN;', vbegin: 'vT=aT;vK=aM;vWN=mat3(modelMatrix)*normal;',
    fh: 'uniform sampler2D uWar;uniform vec3 uWo;varying vec2 vT;varying float vK;varying vec3 vWN;vec4 wA;float wO,wR,wM;',
    // figure (kinds 0-5): waxed bronze gone nearly black, brown where it is thin, a little green in the folds; plaques (8) browner; plinth (6) cast concrete with rain marks; slab (7) dark granite
    frag: `{wA=texture2D(uWar,vT);wO=wA.b*wA.b;vec3 q=vWPos-uWo,n_=normalize(vWN);float up=clamp(n_.y,0.,1.),k=floor(vK+.5);
float a=fbm(q.xy*2.3+q.zx*1.7),b=fbm(q.zy*9.+q.xx*7.),g=vn(q.xz*70.+q.yy*vec2(53.,61.));vec3 c;
if(k<5.5||k>7.5){float r=fbm(vec2(q.x*7.+q.z*6.,q.y*.9));
float ed=smoothstep(.56,.82,wA.a+(b-.5)*.10),cr=smoothstep(.46,.20,wA.a);
float pt=clamp(cr*.60+(1.-wO)*.22+smoothstep(.50,.74,r)*.34*(1.-up*.5)+up*smoothstep(.45,.70,a)*.30+(k==5.?.12:0.)-ed*.9,0.,1.);
if(k==8.){c=mix(vec3(.150,.078,.046),vec3(.255,.140,.084),smoothstep(.25,.7,a+(b-.5)*.5));c=mix(c,vec3(.070,.052,.040),pt*.75);c=mix(c,vec3(.52,.32,.19),ed*.40);wM=mix(.80,.45,pt);wR=mix(.46,.72,pt)-ed*.10+(b-.5)*.14;}
else{c=mix(vec3(.056,.042,.032),vec3(.132,.099,.073),smoothstep(.25,.72,a+(b-.5)*.5));if(k==3.)c*=vec3(1.18,1.0,.88);else if(k==4.)c*=.82;else if(k==5.)c=mix(c,vec3(.095,.090,.084),.55);
c=mix(c,mix(vec3(.030,.034,.030),vec3(.074,.092,.080),b),pt*.55);c=mix(c,vec3(.36,.27,.18),ed*(k==5.?.22:.30));wM=mix(.86,.45,pt);wR=mix(.385,.68,pt)-ed*.06+(b-.5)*.15+(k==5.?.10:0.);}
c*=.94+.12*g;}
else if(k==6.){vec2 e=vec2(q.x*${Math.cos(GRID).toFixed(5)}-q.z*${Math.sin(GRID).toFixed(5)},q.x*${Math.sin(GRID).toFixed(5)}+q.z*${Math.cos(GRID).toFixed(5)}),en=vec2(n_.x*${Math.cos(GRID).toFixed(5)}-n_.z*${Math.sin(GRID).toFixed(5)},n_.x*${Math.sin(GRID).toFixed(5)}+n_.z*${Math.cos(GRID).toFixed(5)});float h=q.y,w=up>.7?0.:1.;vec2 u=up>.7?e:vec2(abs(en.x)>abs(en.y)?e.y+7.3:e.x,h);float s=fbm(vec2(u.x*6.+3.1,h*.50)),m=fbm(u*1.5+4.7),p=vn(u*95.),p2=vn(u*41.+13.),f=vn(u*260.);
c=mix(vec3(.262,.258,.242),vec3(.385,.380,.360),smoothstep(.25,.75,m));c*=1.-.22*smoothstep(.46,.78,s)*w;c*=1.-.26*smoothstep(.60,.0,h+(m-.5)*.7)*w;c*=1.-.15*smoothstep(.52,.8,fbm(u*3.9+9.));c*=.92+.12*f;c*=1.-.34*smoothstep(.88,.97,p)*(.4+.6*p2);c*=mix(.62,1.,smoothstep(.25,.49,wA.a));wM=0.;wR=.90-.06*f;}
else{vec2 e=vec2(dot(q.xz,vec2(cos(${(GRID).toFixed(5)}),-sin(${(GRID).toFixed(5)}))),dot(q.xz,vec2(sin(${(GRID).toFixed(5)}),cos(${(GRID).toFixed(5)}))));vec2 j=abs(fract(e/.68)-.5)*.68,w=fwidth(e)*.7+.002;float o=max(smoothstep(.340-.004-w.x,.340-.003,j.x),smoothstep(.340-.004-w.y,.340-.003,j.y))*up;
float t_=vn(floor(e/.68)*7.3);c=mix(vec3(.105,.108,.112),vec3(.175,.178,.182),t_*.6+.4*a);c*=.80+.40*vn(q.xz*240.+q.yy*170.);c+=.05*smoothstep(.80,.95,vn(q.xz*170.+9.));c*=1.-.55*o;wM=0.;wR=.62;}
c*=1.-.28*uWet*(k==6.?1.2:1.);wR=mix(wR,.20,uWet*.7*(.4+.6*up));diffuseColor.rgb=c;}`,
    rough: 'roughnessFactor=clamp(wR,.16,1.);', metal: 'metalnessFactor=wM;',
    normal: `{vec3 m_=vec3(wA.xy*2.-1.,0.);m_.z=sqrt(max(0.,1.-dot(m_.xy,m_.xy)));vec3 e_=-vViewPosition,a_=dFdx(e_),b_=dFdy(e_);vec2 s_=dFdx(vT),t_=dFdy(vT);
vec3 p_=cross(b_,normal),o_=cross(normal,a_),T_=p_*s_.x+o_*t_.x,B_=p_*s_.y+o_*t_.y;float d_=max(dot(T_,T_),dot(B_,B_));d_=d_<1e-20?0.:inversesqrt(d_);normal=normalize(T_*(d_*m_.x)+B_*(d_*m_.y)+normal*m_.z);}`,
    // after dark four small floods on the corners of the slab light it from below
    emis: `if(uLamp>.001){vec3 nw=inverseTransformDirection(normal,viewMatrix),v_=normalize(cameraPosition-vWPos);float s_=0.;for(int i=0;i<4;i++){vec2 o_=vec2(i==0||i==3?1.:-1.,i<2?1.:-1.)*vec2(${(SZ - .10).toFixed(2)},${(SX - .10).toFixed(2)});
vec3 l_=uWo+vec3(o_.x*${Math.cos(GRID).toFixed(5)}+o_.y*${Math.sin(GRID).toFixed(5)},.12,-o_.x*${Math.sin(GRID).toFixed(5)}+o_.y*${Math.cos(GRID).toFixed(5)})-vWPos;float d2=dot(l_,l_);l_/=sqrt(d2);float w_=i==0||i==3?1.:.6;s_+=w_*(max(dot(nw,l_),0.)*(vK>5.5&&vK<7.5?.30:vK>4.5&&vK<5.5?.28:.72)+(vK<4.5||vK>7.5?1.9*pow(max(dot(nw,normalize(l_+v_)),0.),18.):0.))*14./(6.+d2);}
totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.80,.54)*s_*uLamp*(.25+.75*wO);}`,
  });
  const f = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { f(s, r); s.fragmentShader = s.fragmentShader.replace('#include <aomap_fragment>', '{reflectedLight.indirectDiffuse*=wO;reflectedLight.directDiffuse*=.5+.5*wO;reflectedLight.directSpecular*=.35+.65*wO;float nv=saturate(dot(normal,normalize(vViewPosition)));reflectedLight.indirectSpecular*=saturate(pow(nv+wO,exp2(-16.*material.roughness-1.))-1.+wO);}'); };
  return m;
}

// The plinth, measured from a photograph: base block, a hollow curve, a tapering shaft, a band of key pattern. Reliefs and lettering are laid on as pictures.
function plinth(pl) {
  const P = [], N = [], T = [], K = [], I = [], EX = .224, blank = [1830 / pl.w, 1200 / pl.h], sl = (.376 - .421) / (1.912 - .340), hw = y => .421 + sl * (y - .340);
  const quad = (p, uv, k, nn) => { const o = P.length / 3; let [a, b, c, d] = p; const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n) || 1; p.forEach((q, i) => { P.push(...q); N.push(...(nn ? nn[i] : n.map(t => t / l))); T.push(...(uv ? uv[i] : blank)); K.push(k); }); I.push(o, o + 1, o + 2, o, o + 2, o + 3); };
  const uvOf = (name, m = 0) => { const [x, y, w, h] = pl.slot[name]; return [[(x + m) / pl.w, (y + h - m) / pl.h], [(x + w - m) / pl.w, (y + h - m) / pl.h], [(x + w - m) / pl.w, (y + m) / pl.h], [(x + m) / pl.w, (y + m) / pl.h]]; };
  // side 0 front (+z), 1 the figure's left (+x), 2 back, 3 its right (-x): a point `s` along the side seen from outside, `y` up, `d` out from the middle
  const at = (side, s, y, d) => side === 0 ? [s, y, d] : side === 1 ? [d, y, -s] : side === 2 ? [-s, y, -d] : [-d, y, s], half = (side, w) => side & 1 ? w + EX : w, out = (side, w) => side & 1 ? w : w + EX;
  const ringed = (w0, y0, w1, y1, k = 6, sm = null) => { for (let q = 0; q < 4; q++) quad([at(q, -half(q, w0), y0, out(q, w0)), at(q, half(q, w0), y0, out(q, w0)), at(q, half(q, w1), y1, out(q, w1)), at(q, -half(q, w1), y1, out(q, w1))], null, k, sm && [sm[0], sm[0], sm[1], sm[1]].map(([a, b]) => { const n = at(q, 0, a, b); return n; })); };
  // base block with a softened edge, then the hollow curve up to the shaft
  ringed(.501, -.01, .501, .240); ringed(.501, .240, .489, .252);
  const cv = Array.from({ length: 9 }, (_, i) => { const t = i / 8 * Math.PI / 2; return [.489 - .068 * Math.sin(t), .256 + .084 * (1 - Math.cos(t)), t]; }); ringed(.489, .252, cv[0][0], cv[0][1]);
  for (let i = 0; i < 8; i++) { const [a, b, t] = cv[i], [c, d, r] = cv[i + 1], n = t => { const x = .084 * Math.sin(t), y = .068 * Math.cos(t), l = Math.hypot(x, y); return [y / l, x / l]; }; ringed(a, b, c, d, 6, [n(t), n(r)]); }
  // shaft: rows across each side, cut round the lettering
  const cuts = [[['W', 0, .732, .46, .420], ['T', 0, 1.7475, .46, .090]], [], [['F', 0, 1.215, .30, .600]], []];
  for (let q = 0; q < 4; q++) { const row = (s0, s1, y0, y1, uv) => quad([at(q, s0(y0), y0, out(q, hw(y0))), at(q, s1(y0), y0, out(q, hw(y0))), at(q, s1(y1), y1, out(q, hw(y1))), at(q, s0(y1), y1, out(q, hw(y1)))], uv, 6), L = y => -half(q, hw(y)), R = y => half(q, hw(y)); let y = .340;
    for (const [n, s, y0, w, h] of cuts[q]) { row(L, R, y, y0); row(L, () => s - w / 2, y0, y0 + h); row(() => s - w / 2, () => s + w / 2, y0, y0 + h, uvOf(n)); row(() => s + w / 2, R, y0, y0 + h); y = y0 + h; } row(L, R, y, 1.912); }
  // ledge, band of keys, top
  ringed(.376, 1.912, .359, 1.912); const A = 1.912, B = 2.057, U0 = .0954;
  for (let q = 0; q < 4; q++) { const n = q & 1 ? 12 : 7, hf = half(q, .359), d = out(q, .359), m = hf - n * U0 / 2; for (const [a, b] of [[-hf, -hf + m], [hf - m, hf]]) quad([at(q, a, A, d), at(q, b, A, d), at(q, b, B, d), at(q, a, B, d)], null, 6); for (let i = 0; i < n; i++) { const a = -hf + m + i * U0; quad([at(q, a, A, d), at(q, a + U0, A, d), at(q, a + U0, B, d), at(q, a, B, d)], uvOf('K', .5), 6); } }
  quad([[-.359, B, .359 + EX], [.359, B, .359 + EX], [.359, B, -.359 - EX], [-.359, B, -.359 - EX]], null, 6);
  // the bronzes stand a little proud of the leaning sides
  const cast = (q, name, y0, w, h, t) => { const f = (s, y, o) => at(q, s, y, out(q, hw(y)) + o), c = [[-w / 2, y0], [w / 2, y0], [w / 2, y0 + h], [-w / 2, y0 + h]]; quad(c.map(([s, y]) => f(s, y, t)), uvOf(name), 8); for (let i = 0; i < 4; i++) { const [a, b] = c[i], [e, g] = c[(i + 1) % 4]; quad([f(a, b, -.004), f(e, g, -.004), f(e, g, t), f(a, b, t)], null, 8); } };
  cast(3, 'A', 1.1235, .885, .595, .016); cast(1, 'B', 1.1235, .885, .595, .016); cast(2, 'V', .800, .52, .300, .012);
  { const n = 72, R = .2375, cy = 1.457, [x, y, w, h] = pl.slot.M, o = P.length / 3, f = (s, v, t) => at(0, s, v, out(0, hw(v)) + t), nz = at(0, 0, .0286, 1); P.push(...f(0, cy, .016)); N.push(...nz); T.push((x + w / 2) / pl.w, (y + h / 2) / pl.h); K.push(8);
    for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); P.push(...f(c * R, cy + s * R, .016)); N.push(...nz); T.push((x + w * (.5 + c * R / .5)) / pl.w, (y + h * (.5 - s * R / .5)) / pl.h); K.push(8); } for (let i = 0; i < n; i++) I.push(o, o + 1 + i, o + 2 + i);
    for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, b = (i + 1) / n * Math.PI * 2, na = [Math.cos(a), Math.sin(a), 0], nb = [Math.cos(b), Math.sin(b), 0]; quad([f(na[0] * R, cy + na[1] * R, -.004), f(nb[0] * R, cy + nb[1] * R, -.004), f(nb[0] * R, cy + nb[1] * R, .016), f(na[0] * R, cy + na[1] * R, .016)], null, 8, [na, nb, nb, na]); } }
  // granite slab, edge softened
  const slab = (x0, z0, y0, x1, z1, y1) => { const c = (x, z, y) => [[-x, y, z], [x, y, z], [x, y, -z], [-x, y, -z]], a = c(x0, z0, y0), b = c(x1, z1, y1); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; quad([a[i], a[j], b[j], b[i]], null, 7); } }; slab(SX, SZ, -.5, SX, SZ, -.012); slab(SX, SZ, -.012, SX - .012, SZ - .012, 0); quad([[-SX + .012, 0, SZ - .012], [SX - .012, 0, SZ - .012], [SX - .012, 0, -SZ + .012], [-SX + .012, 0, -SZ + .012]], null, 7);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('aT', new THREE.Float32BufferAttribute(T, 2)); g.setAttribute('aM', new THREE.Float32BufferAttribute(K, 1)); g.setIndex(I); g.computeBoundingSphere(); return g;
}

export async function buildWarrior(bytes, unzip, picture, y, quality) {
  const W = await unpack(bytes, unzip, picture), at = new THREE.Vector3(0, y + SLAB, 0), all = new THREE.Group(), lod = new THREE.LOD(), mat = metal(W.tex, at); all.position.copy(at); all.rotation.y = GRID + Math.PI / 2; all.name = 'warrior'; all.add(lod);
  const set = m => { m.castShadow = m.receiveShadow = true; m.raycast = () => {}; return m; }; lod.position.set(...AT); lod.rotation.y = TURN;
  W.geos.forEach((g, i) => { const m = set(new THREE.Mesh(g, mat)); m.scale.setScalar(S); lod.addLevel(m, [0, [12, 21, 30][quality], [40, 70, 105][quality]][i], .06); });
  all.add(set(new THREE.Mesh(plinth(W.pl), metal(W.tex2, at)))); all.updateMatrixWorld(true); return all;
}
export const PLINTH = { SLAB, SX, SZ };
