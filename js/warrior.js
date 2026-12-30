// The bronze warrior in the middle of campus: our own figure of an ancient Greek soldier at rest - spear upright, shield grounded, cloak down his back - and not a copy of the statue that stands there.
// The body is a figure of the MIT-licensed Microsoft Rocketbox library, posed; armour, helmet, cloak, shield and ground are modelled by script. data/warrior.bin holds a light mesh in three
// grades and the fine relief, hollows and worn edges of the full model as pictures.
import { THREE, U, patch, GRID } from './util.js';

const S = 1.36, TOP = 3.25; // size of the figure, height of the plinth it stands on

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
  const R = h.res, tex = new Uint8Array(R * R * 4), cv = document.createElement('canvas'); cv.width = cv.height = R; const cx = cv.getContext('2d', { willReadFrequently: true });
  for (let c = 0; c < 4; c++) { const im = await picture(u.slice(at, at + h.img[c])); at += h.img[c]; cx.drawImage(im, 0, 0, R, R); if (im.close) im.close(); const d = cx.getImageData(0, 0, R, R).data; for (let i = 0; i < tex.length; i += 4) tex[i + c] = d[i]; }
  cv.width = cv.height = 1; const t = new THREE.DataTexture(tex, R, R, THREE.RGBAFormat); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true;
  return { geos, tex: t, c: [(h.lo[0] + h.hi[0]) / 2, h.lo[1], (h.lo[2] + h.hi[2]) / 2] };
}

function bronze(tex, at) {
  const m = patch(new THREE.MeshStandardMaterial({ roughness: .5, metalness: .8, color: 0xffffff }), {
    key: 'warrior', lift: 0, uniforms: { uWar: { value: tex }, uWo: { value: at } }, vh: 'attribute vec2 aT;attribute float aM;varying vec2 vT;varying float vK;varying vec3 vWN;', vbegin: 'vT=aT;vK=aM;vWN=mat3(modelMatrix)*normal;',
    fh: 'uniform sampler2D uWar;uniform vec3 uWo;varying vec2 vT;varying float vK;varying vec3 vWN;vec4 wA;float wO,wR,wM;',
    // brown skin on the metal, green where rain stands and in the folds, bare gold where hands and weather rub
    frag: `{wA=texture2D(uWar,vT);wO=wA.b*wA.b;vec3 q=vWPos-uWo,n_=normalize(vWN);float up=clamp(n_.y,0.,1.),k=floor(vK+.5);
float a=fbm(q.xy*2.3+q.zx*1.7),r=fbm(vec2(q.x*7.+q.z*6.,q.y*.9)),g=vn(q.xz*70.+q.yy*vec2(53.,61.)),b=fbm(q.zy*9.+q.xx*7.);
float ed=smoothstep(.55,.80,wA.a+(b-.5)*.10),cr=smoothstep(.47,.20,wA.a);
float pt=clamp(cr*.75+(1.-wO)*.30+smoothstep(.44,.70,r)*.50*(1.-up*.5)+up*smoothstep(.35,.65,a)*.45+(k==5.?.30:k==2.?.08:0.)-ed*.9,0.,1.);
vec3 br=mix(vec3(.105,.064,.034),vec3(.245,.150,.074),smoothstep(.25,.7,a+(b-.5)*.5));if(k==0.)br*=1.16;else if(k==4.||k==3.)br*=.82;
vec3 c=mix(br,mix(vec3(.085,.130,.105),vec3(.150,.225,.185),b),pt*.62);c=mix(c,vec3(.62,.41,.205),ed*(k==5.?.12:.42));c*=.94+.12*g;
wM=mix(.92,.38,pt);wR=mix(.40,.80,pt)-ed*.10+(b-.5)*.16;c*=1.-.25*uWet;wR=mix(wR,.20,uWet*.7*(.4+.6*up));diffuseColor.rgb=c;}`,
    rough: 'roughnessFactor=clamp(wR,.16,1.);', metal: 'metalnessFactor=wM;',
    normal: `{vec3 m_=vec3(wA.xy*2.-1.,0.);m_.z=sqrt(max(0.,1.-dot(m_.xy,m_.xy)));vec3 e_=-vViewPosition,a_=dFdx(e_),b_=dFdy(e_);vec2 s_=dFdx(vT),t_=dFdy(vT);
vec3 p_=cross(b_,normal),o_=cross(normal,a_),T_=p_*s_.x+o_*t_.x,B_=p_*s_.y+o_*t_.y;float d_=max(dot(T_,T_),dot(B_,B_));d_=d_==0.?0.:inversesqrt(d_);normal=normalize(T_*(d_*m_.x)+B_*(d_*m_.y)+normal*m_.z);}`,
    // after dark four small floods on the step light him from below
    emis: `if(uLamp>.001){vec3 nw=inverseTransformDirection(normal,viewMatrix),v_=normalize(cameraPosition-vWPos),s_=vec3(0.);for(int i=0;i<4;i++){float an=${(GRID + Math.PI / 4).toFixed(4)}+float(i)*1.5707963;vec3 l_=uWo+vec3(sin(an)*3.3,-${(TOP - .5).toFixed(2)},cos(an)*3.3)-vWPos;float d2=dot(l_,l_);l_/=sqrt(d2);float w_=i==0||i==3?1.:.6;s_+=w_*(max(dot(nw,l_),0.)*.75+2.2*pow(max(dot(nw,normalize(l_+v_)),0.),18.))*18./(8.+d2);}
totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.80,.54)*s_*uLamp*(.25+.75*wO);}`,
  });
  const f = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { f(s, r); s.fragmentShader = s.fragmentShader.replace('#include <aomap_fragment>', '{reflectedLight.indirectDiffuse*=wO;reflectedLight.directDiffuse*=.5+.5*wO;reflectedLight.directSpecular*=.35+.65*wO;float nv=saturate(dot(normal,normalize(vViewPosition)));reflectedLight.indirectSpecular*=saturate(pow(nv+wO,exp2(-16.*material.roughness-1.))-1.+wO);}'); };
  return m;
}

export async function buildWarrior(bytes, unzip, picture, y, quality) {
  const W = await unpack(bytes, unzip, picture), at = new THREE.Vector3(0, y + TOP, 0), mat = bronze(W.tex, at), lod = new THREE.LOD(); lod.position.copy(at); lod.rotation.y = GRID + Math.PI / 2; lod.name = 'warrior';
  W.geos.forEach((g, i) => { const m = new THREE.Mesh(g, mat); m.scale.setScalar(S); m.position.set(-W.c[0] * S, -W.c[1] * S - .02, -W.c[2] * S); m.castShadow = m.receiveShadow = true; m.raycast = () => {}; lod.addLevel(m, [0, [14, 24, 34][quality], [46, 80, 120][quality]][i], .06); });
  lod.updateMatrixWorld(true); return lod;
}
