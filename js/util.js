// Shared helpers: random numbers, growable geometry, GLSL snippets, material patching.
import * as THREE from '../vendor/three.module.min.js';
export { THREE };

export const V3 = THREE.Vector3, C3 = THREE.Color;
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

// The campus street grid is turned 28 degrees from true north.
// Grid frame: +x = campus east, +z = campus south. Rotation about Y that maps grid axes to the world.
export const GRID = -0.48940;
const gc = Math.cos(GRID), gs = Math.sin(GRID);
export const toGrid = (x, z) => [x * gc - z * gs, x * gs + z * gc];
export const toWorld = (gx, gz) => [gx * gc + gz * gs, -gx * gs + gz * gc];

// Uniforms every material shares.
export const U = {
  uTime: { value: 0 }, uNight: { value: 0 }, uHour: { value: 12 }, uWet: { value: 0 }, uWind: { value: .3 },
  uSun: { value: new V3(0, 1, 0) }, uSunCol: { value: new C3(1, 1, 1) }, uFog: { value: .00012 }, uFogTint: { value: new C3(1, 1, 1) },
  uSky: { value: null }, uLM: { value: null }, uLMi: { value: new THREE.Vector4(-720, -1000, 1 / 1520, 1 / 2100) }, uLamp: { value: 0 },
  uPost: { value: 0 }, uFlash: { value: 0 }, uCloud: { value: .2 }, uSkyGain: { value: 1 }, uPlayer: { value: new V3() }, uEye: { value: new V3() }, uFogLift: { value: 0 },
  uLift: { value: null }, uLi: { value: new THREE.Vector4(-720, -1000, 1 / 1520, 1 / 2100) }, // ground level under every point: r = land, g = level around buildings
};
// The world is laid out as if it were flat; the vertex stage then sets everything on the real ground.
// k: 'r' follow the land, 'g' follow the level building plots, 0 = heights are already absolute.
export const LIFTV = 'uniform sampler2D uLift;uniform vec4 uLi;vec2 liftAt(vec2 p){return texture2D(uLift,(p-uLi.xy)*uLi.zw).rg;}\n';
const liftBody = k => `float L_=0.;{vec4 w_=vec4(transformed,1.);vec2 a_;
#ifdef USE_INSTANCING
w_=instanceMatrix*w_;a_=(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xz;
#endif
w_=modelMatrix*w_;
#ifndef USE_INSTANCING
a_=w_.xz;
#endif
${k ? `L_=liftAt(a_).${k};mvPosition.xyz+=(viewMatrix*vec4(0.,L_,0.,0.)).xyz;gl_Position=projectionMatrix*mvPosition;w_.y+=L_;` : ''}
`;
export function liftDepth(m, k = 'r') { const f = m.onBeforeCompile, key = m.customProgramCacheKey; m.onBeforeCompile = (s, r) => { if (f) f(s, r); s.uniforms.uLift = U.uLift; s.uniforms.uLi = U.uLi; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + LIFTV).replace('#include <project_vertex>', '#include <project_vertex>\n' + liftBody(k) + '}'); }; m.customProgramCacheKey = () => (key ? key.call(m) : '') + 'lift' + k; return m; }

export const NOISE = /* glsl */`
float h11(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec2 h22(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}
`;
// Sky look-up: u = azimuth from the sun (0..pi), v = elevation (square-root spaced).
export const SKYLOOK = /* glsl */`
uniform sampler2D uSky;uniform vec3 uSun;uniform vec3 uSunCol;uniform float uSkyGain;
vec3 skyLUT(vec3 d){float a=1.;vec2 dh=d.xz,sh=uSun.xz;float l=length(dh)*length(sh);if(l>1e-5)a=dot(dh,sh)/l;
 float u=acos(clamp(a,-1.,1.))/3.14159265;float e=asin(clamp(d.y,-1.,1.))/1.5707963;float v=.5+.5*sign(e)*sqrt(abs(e));
 return texture2D(uSky,vec2(u*(63./64.)+.5/64.,v)).rgb*uSkyGain;}
`;
const FRAGH = /* glsl */`
varying vec3 vWPos;varying float vLift;uniform float uTime,uNight,uHour,uWet,uFog,uLamp,uFlash,uFogLift;uniform vec3 uFogTint;uniform sampler2D uLM;uniform vec4 uLMi;
${SKYLOOK}${NOISE}
vec4 lmAt(vec2 p){vec2 q=(p-uLMi.xy)*uLMi.zw;if(q.x<0.||q.y<0.||q.x>1.||q.y>1.)return vec4(0.);return texture2D(uLM,q);}
vec3 lampLight(vec3 w,vec3 n){float l=lmAt(w.xz+n.xz*.9).r;l=l*l*1.6;float h=max(0.,w.y-vLift);
 return vec3(1.,.72,.42)*l*uLamp*(.35+.65*clamp(n.y*.5+.6,0.,1.))*exp(-max(0.,h-3.)*max(0.,h-3.)*.035);}
vec3 atmos(vec3 c){vec3 v=vWPos-cameraPosition;float d=length(v);vec3 dir=v/max(d,1e-3);
 float hf=exp(-max(0.,(cameraPosition.y+vWPos.y)*.5-40.)*.0035*(1.-uFogLift));float f=1.-exp(-pow(d*uFog*mix(.5,1.,hf),1.15));
 vec3 fc=skyLUT(normalize(vec3(dir.x,max(dir.y*.4,.035),dir.z)))*uFogTint;
 fc+=uNight*vec3(.030,.026,.030)*uFogTint;return mix(c,fc,clamp(f,0.,1.));}
`;
// Light inside buildings: two baked 3-D textures (daylight, lamps) plus real sun through the windows.
// Where the picture is finished in a separate pass, see-through things are mixed in linear light: this keeps them looking as they do when mixed on the screen.
export const VEIL = 'if(uPost>.5){float A_=gl_FragColor.a,B_=1.-pow(1.-A_,2.2);gl_FragColor=vec4(gl_FragColor.rgb*pow(A_,2.2)/max(B_,1e-3),B_);}';
export const IU = { uPost: U.uPost, uVd: { value: null }, uVl: { value: null }, uV0: { value: new V3() }, uVs: { value: new V3(1, 1, 1) }, uLo: { value: new THREE.Matrix4() }, uDay: { value: new C3(1, 1, 1) }, uLit: { value: new C3(1, 1, 1) }, uSunC: { value: new C3(0, 0, 0) }, uSunD: { value: new V3(0, 1, 0) }, uShM: { value: new THREE.Matrix4() }, uSh: { value: null }, uGain: { value: 1 }, uRef: { value: null }, uRefM: { value: new THREE.Matrix4() }, uRefY: { value: new THREE.Vector2(-99, 0) }, uAo: { value: null }, uAo0: { value: new THREE.Vector4(0, 0, 1, 1) }, uClip: { value: -1e4 }, uSunB: { value: .0004 }, uTime: U.uTime, uOut: { value: new C3() }, uTxt: { value: null } };
export const INLIGHT = /* glsl */`
uniform sampler3D uVd,uVl;uniform vec3 uV0,uVs,uDay,uLit,uSunC,uSunD;uniform mat4 uLo,uShM;uniform sampler2D uSh;uniform float uGain,uClip,uSunB;
float sunVis(vec3 p,vec3 n){if(uSunC.r+uSunC.g<.002||dot(n,uSunD)<=.02)return 0.;vec3 q=(uShM*vec4(p+n*.07,1.)).xyz;if(q.x<0.||q.y<0.||q.x>1.||q.y>1.||q.z>1.)return 0.;float s=0.;
 for(int i=-1;i<2;i++)for(int j=-1;j<2;j++)s+=step(q.z-uSunB,texture2D(uSh,q.xy+vec2(i,j)*(.8/2048.)).r);return s/9.;}
vec3 inE(vec3 p,vec3 n){vec3 l=(uLo*vec4(p+n*.38,1.)).xyz,m=mat3(uLo)*n,q=(l-uV0)*uVs;vec4 d=texture(uVd,q),a=texture(uVl,q);
 return uDay*max(d.a*.18,d.a+dot(d.rgb,m))+uLit*max(a.a*.18,a.a+dot(a.rgb,m))+uSunC*max(0.,dot(n,uSunD))*sunVis(p,n);}
vec3 inA(vec3 p){vec3 q=((uLo*vec4(p,1.)).xyz-uV0)*uVs;return uDay*texture(uVd,q).a+uLit*texture(uVl,q).a;}
`;
// Shadow edges without stair steps: blended look-ups one step apart, so no pattern can form, stretched along the pixel's own footprint on the shadow map, so far-off shadows on the ground are averaged instead of picked at random.
export function softShadows(fine) {
  const C = THREE.ShaderChunk, t = C.shadowmap_pars_fragment, a = t.indexOf('float getShadow('), b = t.indexOf('#elif defined( SHADOWMAP_TYPE_PCF_SOFT )', a), e = t.indexOf('#elif defined( SHADOWMAP_TYPE_VSM )', b); if (a < 0 || b < 0 || e < 0) return;
  const d = 'bool inFrustum =', head = t.slice(a, b).replace(d, 'vec2 pT=shadowCoord.xy*shadowMapSize,jx=dFdx(pT),jy=dFdy(pT);float zx=dFdx(shadowCoord.z),zy=dFdy(shadowCoord.z);' + d);
  C.shadowmap_pars_fragment = t.slice(0, a) + `float cmp4(sampler2D s,vec2 p,vec2 n,float z){p-=.5;vec2 i=floor(p),f=p-i,u=(i+.5)*n;return mix(mix(texture2DCompare(s,u,z),texture2DCompare(s,u+vec2(n.x,0.),z),f.x),mix(texture2DCompare(s,u+vec2(0.,n.y),z),texture2DCompare(s,u+n,z),f.x),f.y);}
` + head + `#elif defined( SHADOWMAP_TYPE_PCF_SOFT )
 {float lx=length(jx),ly=length(jy),l=max(max(lx,ly),1e-4);vec2 m=(lx>ly?jx:jy)/l,c=vec2(-m.y,m.x);float st=clamp(l*.3,1.,9.),dz=l>1.?clamp((lx>ly?zx:zy)*st/l,-.004,.004):0.,tw=0.;vec2 n=1./shadowMapSize;shadow=0.;
 for(int i=-2;i<3;i++)for(int j=-${fine ? 2 : 1};j<${fine ? 3 : 2};j++){float a=float(i),b=float(j),w=(3.-abs(a))*(${fine ? '3.' : '2.'}-abs(b));tw+=w;shadow+=w*cmp4(shadowMap,pT+m*st*a+c*b,n,shadowCoord.z+dz*a);}shadow/=tw;}
` + t.slice(e);
}
export function patch(mat, o = {}) {
  mat.fog = false;
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, U, o.inside ? IU : {}, o.uniforms || {});
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vWPos;uniform float uTime,uWind,uNight;uniform vec3 uPlayer;\n${o.inside ? '' : 'varying float vLift;' + LIFTV}${o.vh || ''}`);
    if (o.vbegin) s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n${o.vbegin}`);
    if (o.vnormal) s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>\n${o.vnormal}`);
    if (!o.inside) { const k = o.lift === undefined ? 'r' : o.lift; s.vertexShader = s.vertexShader.replace('#include <project_vertex>', `${o.vproj || ''}\n#include <project_vertex>\n${liftBody(k)}vWPos=w_.xyz;vLift=${k ? 'L_' : 'liftAt(w_.xz).r'};}`).replace('#include <worldpos_vertex>', `#include <worldpos_vertex>\n#if defined(USE_ENVMAP)||defined(DISTANCE)||defined(USE_SHADOWMAP)||defined(USE_TRANSMISSION)||NUM_SPOT_LIGHT_COORDS>0\nworldPosition.y+=L_;\n#endif`); }
    else s.vertexShader = s.vertexShader.replace('#include <project_vertex>', `${o.vproj || ''}
#include <project_vertex>
{vec4 w_=vec4(transformed,1.);
#ifdef USE_INSTANCING
w_=instanceMatrix*w_;
#endif
vWPos=(modelMatrix*w_).xyz;}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${o.inside ? 'varying vec3 vWPos;uniform float uNight,uTime;' + INLIGHT : FRAGH}\n${mat.transparent ? 'uniform float uPost;' : ''}${o.fh || ''}`);
    if (o.frag) s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>\n${o.frag}`);
    if (o.rough) s.fragmentShader = s.fragmentShader.replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\n${o.rough}`);
    if (o.metal) s.fragmentShader = s.fragmentShader.replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>\n${o.metal}`);
    if (o.normal) s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${o.normal}`);
    const wn = 'inverseTransformDirection(normal,viewMatrix)';
    s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n${o.emis || ''}\n${o.inside ? `if(vWPos.y<uClip)discard;totalEmissiveRadiance+=diffuseColor.rgb*inE(vWPos,${wn});` : o.nolamp ? '' : `totalEmissiveRadiance+=diffuseColor.rgb*lampLight(vWPos,${wn});`}${o.inside ? '' : 'totalEmissiveRadiance+=diffuseColor.rgb*uFlash*.7;'}`);
    s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `${o.inside ? '' : o.out || ''}\noutgoingLight=${o.inside ? 'outgoingLight*uGain' : 'atmos(outgoingLight)'};\n#include <opaque_fragment>\ngl_FragColor.rgb=min(max(gl_FragColor.rgb,vec3(0.)),vec3(250.));${mat.transparent ? `\n${VEIL}` : ''}`);
    mat.userData.shader = s;
  };
  mat.userData.lift = o.lift === undefined ? 'r' : o.lift; mat.customProgramCacheKey = () => (o.key || mat.uuid) + (o.inside ? 'in' : o.lift === undefined ? '' : 'L' + o.lift);
  return mat;
}

// Material / facade ids understood by the building shader (buildings.js).
export const M = { plain: -1, tile: -2, roof: -3, shingle: -4, metal: -5, brick: 20, stone: 21, plaster: 22, conc: 23, siding: 24, glow: 25, glass: 26, seats: 27, brickstripe: 28, lobby: 29,
  rom: 0, rom2: 1, mod: 2, mod2: 3, goth: 4, plast: 5, deco: 6, concw: 7, park: 8, slab: 9, tow: 10, stuc: 11, wood: 12, shop: 13, indu: 14, curtain: 15 };

const tmp = new V3(), tn = new V3();
// Growable triangle soup with the attributes used by the building shader.
export class Geo {
  constructor() { this.p = []; this.n = []; this.c = []; this.u = []; this.f = []; this.g = []; this.i = []; this.m = new THREE.Matrix4(); this.nm = new THREE.Matrix3(); this.st = []; this.col = [1, 1, 1]; this.s = -1; this.seed = 0; }
  push() { this.st.push(this.m.clone()); return this; }
  pop() { this.m.copy(this.st.pop()); this.nm.getNormalMatrix(this.m); return this; }
  at(x, y, z, r = 0) { this.m.multiply(new THREE.Matrix4().makeRotationY(r).setPosition(x, y, z)); this.nm.getNormalMatrix(this.m); return this; }
  frame(x, y, z, r = 0) { this.m.makeRotationY(r).setPosition(x, y, z); this.nm.getNormalMatrix(this.m); return this; }
  grid(gx, gz, r = 0, y = 0) { const [x, z] = toWorld(gx, gz); return this.frame(x, y, z, GRID + r); }
  mat(s, col) { this.s = s; if (col !== undefined) this.col = typeof col === 'number' ? new C3(col).toArray() : col; return this; }
  v(x, y, z, nx, ny, nz, u = 0, v = 0, f = null, g = null) {
    tmp.set(x, y, z).applyMatrix4(this.m); tn.set(nx, ny, nz).applyMatrix3(this.nm).normalize();
    this.p.push(tmp.x, tmp.y, tmp.z); this.n.push(tn.x, tn.y, tn.z); this.c.push(...this.col); this.u.push(u, v);
    f ? this.f.push(...f) : this.f.push(this.s, 0, 0, this.seed); g ? this.g.push(...g) : this.g.push(0, 0, 0, 0);
    return this.p.length / 3 - 1;
  }
  tri(a, b, c) { this.i.push(a, b, c); }
  // planar quad a-b-c-d (counter-clockwise seen from the front), uv in metres along a-b and a-d
  quad(a, b, c, d, f, g) {
    const e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e2 = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
    let n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]]; if (Math.hypot(...n) < 1e-9) { const p = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], q = [d[0] - b[0], d[1] - b[1], d[2] - b[2]]; n = [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]]; } const l = Math.hypot(...n) || 1; n = n.map(q => q / l); // two corners in one place: the diagonals still tell which way it faces
    const w = Math.hypot(...e1), h = Math.hypot(...e2), w2 = Math.hypot(c[0] - d[0], c[1] - d[1], c[2] - d[2]), o = ((d[0] - a[0]) * e1[0] + (d[1] - a[1]) * e1[1] + (d[2] - a[2]) * e1[2]) / (w || 1);
    const A = this.v(...a, ...n, 0, 0, f, g), B = this.v(...b, ...n, w, 0, f, g), C = this.v(...c, ...n, o + w2, h, f, g), D = this.v(...d, ...n, o, h, f, g);
    this.i.push(A, B, C, A, C, D); return this;
  }
  // the same for a piece of a front in the local x-y plane: the pattern runs on from piece to piece
  front(a, b, c, d) { const e1 = [b[0] - a[0], b[1] - a[1]], e2 = [d[0] - a[0], d[1] - a[1]], n = e1[0] * e2[1] - e1[1] * e2[0] < 0 ? -1 : 1, I = [a, b, c, d].map(q => this.v(...q, 0, 0, n, q[0], q[1])); this.i.push(I[0], I[1], I[2], I[0], I[2], I[3]); return this; }
  // facade wall from (x0,z0) to (x1,z1): outside is on the right-hand side when walking from 0 to 1 with y up reversed; see order
  wall(x0, z0, x1, z1, y0, y1, style, bay, fh, seed = this.seed) {
    const L = Math.hypot(x1 - x0, z1 - z0);
    return this.quad([x0, y0, z0], [x1, y0, z1], [x1, y1, z1], [x0, y1, z0], [style, bay, fh, seed], [L, y1 - y0, y0, 0]);
  }
  box(x0, y0, z0, x1, y1, z1, bottom = false) {
    this.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]); this.quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]);
    this.quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]); this.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]);
    this.quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]); if (bottom) this.quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]);
    return this;
  }
  // box with softened edges, centre + size
  rb(cx, cy, cz, w, h, d, r = .02) {
    const X = [w / 2, h / 2, d / 2], q = Math.min(r, ...X.map(v => v * .98)), id = {}, S = [-1, 1], P = [cx, cy, cz];
    for (const sx of S) for (const sy of S) for (const sz of S) { const s = [sx, sy, sz]; for (let a = 0; a < 3; a++) { const p = [0, 1, 2].map(i => P[i] + s[i] * (X[i] - (i === a ? 0 : q))), n = [0, 0, 0]; n[a] = s[a]; const u = a === 0 ? p[2] : p[0], v = a === 1 ? p[2] : p[1]; id[sx + ',' + sy + ',' + sz + ',' + a] = this.v(...p, ...n, u, v); } }
    const V = (s, a) => id[s[0] + ',' + s[1] + ',' + s[2] + ',' + a], T = (a, b, c, o) => { const p = i => [this.p[3 * i], this.p[3 * i + 1], this.p[3 * i + 2]], A = p(a), B = p(b), C = p(c), e = B.map((v, i) => v - A[i]), f = C.map((v, i) => v - A[i]), n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], m = [a, b, c].reduce((t, i) => [t[0] + this.n[3 * i], t[1] + this.n[3 * i + 1], t[2] + this.n[3 * i + 2]], [0, 0, 0]); n[0] * m[0] + n[1] * m[1] + n[2] * m[2] > 0 ? this.i.push(a, b, c) : this.i.push(a, c, b); }, Q = (a, b, c, d) => { T(a, b, c); T(a, c, d); };
    for (let a = 0; a < 3; a++) for (const s of S) { const b = (a + 1) % 3, c = (a + 2) % 3, m = (i, j) => { const t = [0, 0, 0]; t[a] = s; t[b] = i; t[c] = j; return V(t, a); }; Q(m(-1, -1), m(1, -1), m(1, 1), m(-1, 1)); }
    for (let a = 0; a < 3; a++) { const b = (a + 1) % 3, c = (a + 2) % 3; for (const i of S) for (const j of S) { const t = k => { const o = [0, 0, 0]; o[a] = k; o[b] = i; o[c] = j; return o; }; Q(V(t(-1), b), V(t(1), b), V(t(1), c), V(t(-1), c)); } }
    for (const sx of S) for (const sy of S) for (const sz of S) T(V([sx, sy, sz], 0), V([sx, sy, sz], 1), V([sx, sy, sz], 2)); return this;
  }
  tube(pts, r, seg = 6, cl = false) { const c = new THREE.CatmullRomCurve3(pts.map(p => new V3(...p)), cl); const g = new THREE.TubeGeometry(c, Math.max(4, (pts.length - 1) * 5), r, seg, cl); this.add(g); g.dispose(); return this; }
  rod(a, b, r, seg = 6) { const A = new V3(...a), B = new V3(...b), d = B.clone().sub(A), L = d.length(), m = new THREE.Matrix4().compose(A.clone().add(B).multiplyScalar(.5), new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), d.normalize()), new V3(1, 1, 1)); const g = new THREE.CylinderGeometry(r, r, L, seg, 1); this.add(g, m); g.dispose(); return this; }
  bc(cx, cz, w, d, y0, y1, bottom) { return this.box(cx - w / 2, y0, cz - d / 2, cx + w / 2, y1, cz + d / 2, bottom); }
  // block whose four walls use a facade style
  block(x0, z0, x1, z1, y0, y1, style, bay, fh, sides = 15) {
    if (sides & 1) this.wall(x0, z1, x1, z1, y0, y1, style, bay, fh); if (sides & 2) this.wall(x1, z1, x1, z0, y0, y1, style, bay, fh);
    if (sides & 4) this.wall(x1, z0, x0, z0, y0, y1, style, bay, fh); if (sides & 8) this.wall(x0, z0, x0, z1, y0, y1, style, bay, fh); return this;
  }
  flat(x0, z0, x1, z1, y) { return this.quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0]); }
  lathe(pts, seg = 20, a0 = 0, a1 = Math.PI * 2) { // pts: [r,y]...
    const rows = []; let vv = 0;
    for (let k = 0; k < pts.length; k++) {
      const [r, y] = pts[k], a = pts[Math.max(0, k - 1)], b = pts[Math.min(pts.length - 1, k + 1)]; let nr = b[1] - a[1], ny = a[0] - b[0]; const l = Math.hypot(nr, ny) || 1; nr /= l; ny /= l;
      if (k) vv += Math.hypot(r - pts[k - 1][0], y - pts[k - 1][1]); const row = [];
      for (let s = 0; s <= seg; s++) { const t = a0 + (a1 - a0) * s / seg, c = Math.sin(t), d = Math.cos(t); row.push(this.v(c * r, y, d * r, c * nr, ny, d * nr, t * Math.max(r, .5), vv)); } rows.push(row);
    }
    for (let k = 0; k + 1 < rows.length; k++) for (let s = 0; s < seg; s++) { const a = rows[k][s], b = rows[k][s + 1], c = rows[k + 1][s + 1], d = rows[k + 1][s]; this.i.push(a, b, c, a, c, d); }
    return this;
  }
  cyl(x, z, r, y0, y1, seg = 12, r2 = r) { this.push().at(x, 0, z); this.lathe([[r, y0], [r2, y1]], seg); this.lathe([[r2, y1], [0.001, y1 + .001]], seg); return this.pop(); }
  column(x, z, r, y0, y1, seg = 10) { this.push().at(x, 0, z); const h = y1 - y0; this.lathe([[r * 1.5, y0], [r * 1.5, y0 + .12], [r * 1.15, y0 + .28], [r, y0 + .36], [r * .9, y1 - .5], [r * 1.05, y1 - .42], [r * 1.55, y1 - .12], [r * 1.6, y1]], seg); return this.pop(); }
  dome(x, z, y, r, h = r, seg = 24, rows = 8) { this.push().at(x, 0, z); const p = []; for (let i = 0; i <= rows; i++) { const a = i / rows * Math.PI / 2; p.push([Math.max(.001, Math.cos(a) * r), y + Math.sin(a) * h]); } this.lathe(p, seg); return this.pop(); }
  // hip roof on a rectangle; ridge runs along the longer side. overhang o, pitch k
  hip(x0, z0, x1, z1, y, k = .45, o = .7, gable = false, style = M.tile) {
    x0 -= o; z0 -= o; x1 += o; z1 += o; const w = x1 - x0, d = z1 - z0, s = Math.min(w, d) / 2, H = s * k, os = this.s, oc = this.col; this.s = style; if (style === M.tile) this.col = new C3(0xae6a50).toArray();
    const g = gable ? 0 : s; let P;
    if (w >= d) { const a = [x0 + g, y + H, (z0 + z1) / 2], b = [x1 - g, y + H, (z0 + z1) / 2]; P = [[[x0, y, z1], [x1, y, z1], b, a], [[x1, y, z0], [x0, y, z0], a, b]]; if (!gable) { this.tria([x1, y, z1], [x1, y, z0], b); this.tria([x0, y, z0], [x0, y, z1], a); } }
    else { const a = [(x0 + x1) / 2, y + H, z0 + g], b = [(x0 + x1) / 2, y + H, z1 - g]; P = [[[x1, y, z1], [x1, y, z0], a, b], [[x0, y, z0], [x0, y, z1], b, a]]; if (!gable) { this.tria([x0, y, z1], [x1, y, z1], b); this.tria([x1, y, z0], [x0, y, z0], a); } }
    for (const q of P) this.quad(...q); this.s = os; this.col = oc; this.quad([x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]); // soffit
    this.box(x0, y - .22, z0, x1, y + .02, z1); return H;
  }
  tria(a, b, c) {
    const e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e2 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]]; let n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]]; const l = Math.hypot(...n) || 1; n = n.map(q => q / l);
    const w = Math.hypot(...e1), t = (e2[0] * e1[0] + e2[1] * e1[1] + e2[2] * e1[2]) / (w || 1), h = l / (w || 1); const A = this.v(...a, ...n, 0, 0), B = this.v(...b, ...n, w, 0), C = this.v(...c, ...n, t, h); this.i.push(A, B, C); return this;
  }
  gableEnd(x0, x1, z, y, h, back = false) { return back ? this.tria([x1, y, z], [x0, y, z], [(x0 + x1) / 2, y + h, z]) : this.tria([x0, y, z], [x1, y, z], [(x0 + x1) / 2, y + h, z]); }
  // any three.js geometry; planar uv in metres from local x,y
  add(geo, mx) {
    const g = geo.index ? geo.toNonIndexed() : geo, P = g.attributes.position, N = g.attributes.normal, q = new V3(), r = new V3(), n3 = mx && new THREE.Matrix3().getNormalMatrix(mx);
    for (let k = 0; k < P.count; k++) { q.fromBufferAttribute(P, k); r.fromBufferAttribute(N, k); const u = Math.abs(r.x) > .7 ? q.z : q.x, v = Math.abs(r.y) > .7 ? q.z : q.y; if (mx) { q.applyMatrix4(mx); r.applyMatrix3(n3); } this.i.push(this.v(q.x, q.y, q.z, r.x, r.y, r.z, u, v)); }
    return this;
  }
  // wall panel with arched openings in the local xy plane, thickness t behind z
  arches(x0, x1, y0, y1, z, t, ops) { // ops: [cx, width, sill, spring, pointed?]
    const s = new THREE.Shape([[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(a => new THREE.Vector2(...a)));
    for (const [cx, w, b, sp, pt] of ops) {
      const h = new THREE.Path(); h.moveTo(cx - w / 2, b); h.lineTo(cx + w / 2, b); h.lineTo(cx + w / 2, sp);
      if (pt) { h.quadraticCurveTo(cx + w / 2, sp + w * .55, cx, sp + w * .8); h.quadraticCurveTo(cx - w / 2, sp + w * .55, cx - w / 2, sp); } else h.absarc(cx, sp, w / 2, 0, Math.PI, false);
      h.lineTo(cx - w / 2, b); s.holes.push(h);
    }
    const g = new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: false, curveSegments: 10 }); this.add(g, new THREE.Matrix4().setPosition(0, 0, z - t)); g.dispose(); return this;
  }
  steps(x0, x1, z0, dz, n, rise, run) { for (let i = 0; i < n; i++) this.box(x0, 0, dz > 0 ? z0 : z0 - (n - i) * run, x1, (i + 1) * rise, dz > 0 ? z0 + (n - i) * run : z0); return this; }
  build() {
    const g = new THREE.BufferGeometry(), F = (n, a, s) => g.setAttribute(n, new THREE.BufferAttribute(new Float32Array(a), s));
    F('position', this.p, 3); F('normal', this.n, 3); F('color', this.c, 3); F('aUV', this.u, 2); F('aF', this.f, 4); F('aG', this.g, 4); g.setIndex(this.i); g.computeBoundingSphere(); g.computeBoundingBox(); return g;
  }
}
export const area2 = r => { let s = 0; for (let i = 0; i < r.length; i += 2) { const j = (i + 2) % r.length; s += r[i] * r[j + 1] - r[j] * r[i + 1]; } return s / 2; };
export function outset(ring, d) {
  const n = ring.length / 2, s = Math.sign(area2(ring)), o = [];
  for (let i = 0; i < n; i++) {
    const p = (i + n - 1) % n, r = (i + 1) % n; let ax = ring[2 * i] - ring[2 * p], az = ring[2 * i + 1] - ring[2 * p + 1], bx = ring[2 * r] - ring[2 * i], bz = ring[2 * r + 1] - ring[2 * i + 1];
    const la = Math.hypot(ax, az) || 1, lb = Math.hypot(bx, bz) || 1; ax /= la; az /= la; bx /= lb; bz /= lb; const nax = az * s, naz = -ax * s, nbx = bz * s, nbz = -bx * s; let mx = nax + nbx, mz = naz + nbz; const l = Math.hypot(mx, mz) || 1; mx /= l; mz /= l;
    const c = Math.max(.45, mx * nax + mz * naz); o.push(ring[2 * i] + mx * d / c, ring[2 * i + 1] + mz * d / c);
  }
  return o;
}
export function inPoly(r, x, z) { let c = false; for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) { if ((r[i + 1] > z) !== (r[j + 1] > z) && x < (r[j] - r[i]) * (z - r[i + 1]) / (r[j + 1] - r[i + 1]) + r[i]) c = !c; } return c; }
export function triangulate(rings) { // rings: flat arrays in metres -> {v:[x,z...], i:[...]}
  const R = rings.map(r => { const a = []; for (let i = 0; i < r.length; i += 2) a.push(new THREE.Vector2(r[i], r[i + 1])); return a; });
  if (!THREE.ShapeUtils.isClockWise(R[0])) R[0].reverse(); for (let i = 1; i < R.length; i++) if (THREE.ShapeUtils.isClockWise(R[i])) R[i].reverse();
  const t = THREE.ShapeUtils.triangulateShape(R[0], R.slice(1)), v = R.flat(), out = [];
  for (const [a, b, c] of t) { const A = v[a], B = v[b], C = v[c], s = (B.x - A.x) * (C.y - A.y) - (B.y - A.y) * (C.x - A.x); s > 0 ? out.push(a, c, b) : out.push(a, b, c); } // up-facing with z south
  return { v: v.flatMap(q => [q.x, q.y]), i: out };
}
