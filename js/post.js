// The finished picture: the scene is drawn into a high-range buffer, then corners darken where light cannot reach (ambient occlusion),
// bright things bleed a little (bloom), low sun throws shafts, and the whole is graded for the screen.
import { THREE, U } from './util.js';

const H = THREE.HalfFloatType, V2 = THREE.Vector2, V4 = THREE.Vector4;
const VS = 'varying vec2 v;void main(){v=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}';
const DEPTH = `uniform sampler2D tD;uniform vec4 uP;uniform vec2 uN;
float vz(vec2 q){float d=texture2D(tD,q).x;return uN.x*uN.y/((uN.y-uN.x)*d-uN.y);} // view-space z, negative
vec3 vp(vec2 q){
 #ifdef SNAP
 q=(floor(q*uS)+.5)/uS;
 #endif
 float z=vz(q);return vec3(((q*2.-1.)+uP.zw)/uP.xy*-z,z);}`;
// horizon search after Jimenez et al., "Practical Realtime Strategies for Accurate Indirect Occlusion"
const AO = `#define PI 3.14159265
#define SNAP
uniform vec2 uS;uniform float uR,uAsp,uMax;${DEPTH}
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
void main(){vec2 v=(floor(gl_FragCoord.xy)*2.+.5)/uS;float d=texture2D(tD,v).x;if(d>.99999){gl_FragColor=vec4(1.,6e4,0.,1.);return;}vec3 p=vp(v);vec2 e=1./uS;
 vec3 r=vp(v+vec2(e.x,0.))-p,l=p-vp(v-vec2(e.x,0.)),t=vp(v+vec2(0.,e.y))-p,b=p-vp(v-vec2(0.,e.y));vec3 n=normalize(cross(abs(r.z)<abs(l.z)?r:l,abs(t.z)<abs(b.z)?t:b)),V=normalize(-p);
 float R=uR*(1.+min(-p.z,90.)*.022),s=min(R*uP.y*.5/-p.z,uMax);if(s*uS.y<1.5){gl_FragColor=vec4(1.,-p.z,0.,1.);return;}
 vec2 g=floor(gl_FragCoord.xy);float n0=ign(g),n1=ign(g.yx+17.3),vis=0.;p+=n*(.002+.0012*-p.z);
 for(int i=0;i<SL;i++){float a=(float(i)+n0)*PI/float(SL);vec2 w=vec2(cos(a),sin(a));vec3 D=vec3(w,0.),o=D-dot(D,V)*V,x=normalize(cross(o,V)),q=n-x*dot(n,x);float ln=max(length(q),1e-4),cn=clamp(dot(q,V)/ln,0.,1.),N=sign(dot(o,q))*acos(cn),l0=cos(N+PI*.5),l1=cos(N-PI*.5),h0=l0,h1=l1;
  for(int j=0;j<ST;j++){float k=(float(j)+n1)/float(ST);k=k*k+.012;vec2 u=w*k*s*vec2(1./uAsp,1.);vec3 A=vp(v+u)-p,B=vp(v-u)-p;float la=length(A),lb=length(B);h0=max(h0,mix(l0,dot(A/la,V),clamp(1.6-1.6*la/R,0.,1.)));h1=max(h1,mix(l1,dot(B/lb,V),clamp(1.6-1.6*lb/R,0.,1.)));}
  float y0=-acos(clamp(h1,-1.,1.)),y1=acos(clamp(h0,-1.,1.));vis+=ln*((cn+2.*y0*sin(N)-cos(2.*y0-N))+(cn+2.*y1*sin(N)-cos(2.*y1-N)))*.25;}
 gl_FragColor=vec4(clamp(vis/float(SL),0.,1.),-p.z,0.,1.);}`;
const BLUR = `varying vec2 v;uniform sampler2D tA;uniform vec2 uE;void main(){vec2 c=texture2D(tA,v).rg;float s=c.r,w=1.,k=1./(.02+.012*c.g);for(int i=1;i<4;i++)for(float q=-1.;q<2.;q+=2.){vec2 t=texture2D(tA,v+uE*float(i)*q).rg;float m=exp(-float(i*i)*.12)*max(0.,1.-abs(t.g-c.g)*k*.5);s+=t.r*m;w+=m;}gl_FragColor=vec4(s/w,c.g,0.,1.);}`;
const DOWN = `varying vec2 v;uniform sampler2D tA;uniform vec2 uE;uniform float uX;vec3 f(vec2 o){vec3 c=min(texture2D(tA,v+o*uE).rgb,vec3(60.));if(uX>0.){float l=max(c.r,max(c.g,c.b))*uX,b=max(l-.95,0.);b=b*b/(b+.55);c*=b/max(l,1e-4);c/=1.+max(c.r,max(c.g,c.b))*uX*.5;}return c;}
void main(){vec3 a=f(vec2(0.))*.125;a+=(f(vec2(-1.,-1.))+f(vec2(1.,-1.))+f(vec2(-1.,1.))+f(vec2(1.,1.)))*.125;a+=(f(vec2(-2.,0.))+f(vec2(2.,0.))+f(vec2(0.,-2.))+f(vec2(0.,2.)))*.0625;a+=(f(vec2(-2.,-2.))+f(vec2(2.,-2.))+f(vec2(-2.,2.))+f(vec2(2.,2.)))*.03125;gl_FragColor=vec4(a,1.);}`;
const UP = `varying vec2 v;uniform sampler2D tA,tB;uniform vec2 uE;uniform float uX;void main(){vec3 a=texture2D(tA,v).rgb*4.;a+=(texture2D(tA,v+uE*vec2(1.,0.)).rgb+texture2D(tA,v-uE*vec2(1.,0.)).rgb+texture2D(tA,v+uE*vec2(0.,1.)).rgb+texture2D(tA,v-uE*vec2(0.,1.)).rgb)*2.;a+=texture2D(tA,v+uE).rgb+texture2D(tA,v-uE).rgb+texture2D(tA,v+uE*vec2(1.,-1.)).rgb+texture2D(tA,v+uE*vec2(-1.,1.)).rgb;gl_FragColor=vec4(texture2D(tB,v).rgb+a/16.*uX,1.);}`;
const RAYS = `varying vec2 v;uniform sampler2D tD;uniform vec3 uSunP;uniform float uAsp;void main(){vec2 d=uSunP.xy-v;float s=0.,w=1.,W=0.;float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));for(int i=0;i<36;i++){vec2 q=v+d*((float(i)+j)/36.)*.9;vec2 o=(q-uSunP.xy)*vec2(uAsp,1.);float k=step(.99999,texture2D(tD,q).x)*exp(-dot(o,o)*7.);s+=k*w;W+=w;w*=.965;}vec2 e=(v-uSunP.xy)*vec2(uAsp,1.);gl_FragColor=vec4(vec3(s/W*exp(-dot(e,e)*2.4)),1.);}`;
const ACES = `vec3 fit(vec3 v){vec3 a=v*(v+.0245786)-.000090537,b=v*(.983729*v+.4329510)+.238081;return a/b;}
vec3 film(vec3 c){const mat3 I=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777),O=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);return clamp(O*fit(I*(c*uX/.6)),0.,1.);}`;
const END = `varying vec2 v;uniform sampler2D tC,tA,tB,tR;uniform float uX,uAO,uBl,uRa,uIn;uniform vec2 uE;uniform vec3 uRC;${DEPTH}${ACES}
void main(){vec3 c=texture2D(tC,v).rgb;
 #ifdef FX
 float z=-vz(v),d=texture2D(tD,v).x;if(d<.99999){vec2 q=v/uE-.5,f=fract(q),b=(floor(q)+.5)*uE;float s=0.,w=0.;for(int i=0;i<2;i++)for(int j=0;j<2;j++){vec2 o=vec2(i,j),t=texture2D(tA,b+o*uE).rg;float m=((i==0?1.-f.x:f.x)*(j==0?1.-f.y:f.y)+.02)/(.002+abs(t.g-z)/z);s+=t.r*m;w+=m;}float a=.36+.64*s/w;
  float L=dot(c,vec3(.2126,.7152,.0722))*uX;a=mix(1.,a,uAO);a=mix(a,1.,max(smoothstep(70.,320.,z),smoothstep(.35,1.4,L)*.5));vec3 k=clamp(c*uX*1.1,0.,.75),A=2.0404*k-.3324,B=-4.7951*k+.6417,C=2.7552*k+.6903;c*=max(vec3(a),((a*A+B)*a+C)*a);}
 c+=texture2D(tB,v).rgb*uBl+texture2D(tR,v).r*uRC*uRa;
 #endif
 c=film(c);
 #ifdef FX
 c=pow(c,vec3(.93)); float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,1.07);c=mix(c,c*c*(3.-2.*c),.11);vec2 o=(v-.5)*vec2(1.,.86);c*=1.-dot(o,o)*.34*(1.-uIn*.4);
 #endif
 c=mix(c*12.92,1.055*pow(max(c,0.),vec3(1./2.4))-.055,step(.0031308,c));c+=(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/255.;gl_FragColor=vec4(c,1.);}`;

export class Post {
  constructor(renderer, best) {
    this.r = renderer; this.on = true; this.full = true; this.best = best; this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); this.tri = new THREE.Mesh(g); this.tri.frustumCulled = false; this.S = new THREE.Scene(); this.S.add(this.tri);
    const D = { tD: { value: null }, uP: { value: new V4() }, uN: { value: new V2() } }; this.D = D;
    const mk = (fragmentShader, uniforms, defines = {}) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader, uniforms, defines, depthTest: false, depthWrite: false, toneMapped: false });
    const t = () => ({ value: null }), n = v => ({ value: v }), e = () => ({ value: new V2() });
    this.mAO = mk(AO, { ...D, uS: e(), uR: n(1.5), uAsp: n(1), uMax: n(.16) }, best ? { SL: 3, ST: 7 } : { SL: 2, ST: 5 }); this.mBl = mk(BLUR, { tA: t(), uE: e() }); this.mDn = mk(DOWN, { tA: t(), uE: e(), uX: n(0) }); this.mUp = mk(UP, { tA: t(), tB: t(), uE: e(), uX: n(1) }); this.mRa = mk(RAYS, { tD: D.tD, uSunP: { value: new THREE.Vector3() }, uAsp: n(1) });
    const E = { ...D, tC: t(), tA: t(), tB: t(), tR: t(), uX: n(1), uAO: n(1), uBl: n(.5), uRa: n(0), uIn: n(0), uE: e(), uRC: { value: new THREE.Color() } }; this.E = E; this.mFx = mk(END, E, { FX: 1 }); this.mPl = mk(END, E); this.sun = new THREE.Vector3(); this.w = 0;
  }
  size() { // follows the canvas
    const c = this.r.domElement, w = c.width, h = c.height; if (w === this.w && h === this.h) return; this.w = w; this.h = h; for (const k of this.all || []) k.dispose(); const T = (w, h, o = {}) => { const x = new THREE.WebGLRenderTarget(Math.max(1, w | 0), Math.max(1, h | 0), { type: H, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, ...o }); this.all.push(x); return x; }; this.all = [];
    this.rt = T(w, h, { depthBuffer: true, samples: 4 }); this.rt.depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedIntType); this.rt.depthTexture.minFilter = this.rt.depthTexture.magFilter = THREE.NearestFilter; const N = { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, format: THREE.RGFormat }; this.a0 = T(w / 2, h / 2, N); this.a1 = T(w / 2, h / 2, N); this.ra = T(w / 4, h / 4); this.dn = []; this.up = []; for (let i = 1; i < 7; i++) { this.dn.push(T(w >> i, h >> i)); if (i < 6) this.up.push(T(w >> i, h >> i)); }
  }
  pass(m, to) { this.tri.material = m; this.r.setRenderTarget(to); this.r.render(this.S, this.cam); }
  // draw(target): the caller renders the scene; then the passes and the screen
  frame(cam, draw, o) {
    const r = this.r; this.size(); r.setRenderTarget(this.rt); draw(this.rt); const ac = r.autoClear, sh = r.shadowMap.autoUpdate, nu = r.shadowMap.needsUpdate; r.autoClear = false; r.shadowMap.autoUpdate = false; r.shadowMap.needsUpdate = false;
    const E = this.E, P = cam.projectionMatrix.elements, D = this.D; D.tD.value = this.rt.depthTexture; D.uP.value.set(P[0], P[5], P[8], P[9]); D.uN.value.set(cam.near, cam.far); E.tC.value = this.rt.texture; E.uX.value = r.toneMappingExposure; const fx = this.full;
    if (fx) {
      const w = this.w, h = this.h, u = this.mAO.uniforms; u.uS.value.set(w, h); u.uAsp.value = w / h; u.uR.value = o.inside ? .9 : 1.5; this.pass(this.mAO, this.a0); const b = this.mBl.uniforms; b.tA.value = this.a0.texture; b.uE.value.set(2 / w, 0); this.pass(this.mBl, this.a1); b.tA.value = this.a1.texture; b.uE.value.set(0, 2 / h); this.pass(this.mBl, this.a0); E.tA.value = this.a0.texture; E.uE.value.set(1 / this.a0.width, 1 / this.a0.height); E.uAO.value = o.inside ? .8 : 1; E.uIn.value = o.inside ? 1 : 0;
      const d = this.mDn.uniforms; let src = this.rt; this.dn.forEach((t, i) => { d.tA.value = src.texture; d.uE.value.set(1 / src.width, 1 / src.height); d.uX.value = i ? 0 : r.toneMappingExposure; this.pass(this.mDn, t); src = t; }); const q = this.mUp.uniforms; let lo = this.dn[this.dn.length - 1]; for (let i = this.up.length - 1; i >= 0; i--) { q.tA.value = lo.texture; q.tB.value = this.dn[i].texture; q.uE.value.set(1 / lo.width, 1 / lo.height); q.uX.value = .85; this.pass(this.mUp, this.up[i]); lo = this.up[i]; } E.tB.value = lo.texture; E.uBl.value = o.inside ? .16 : .13 + .10 * U.uNight.value;
      // shafts of light when the sun stands low and in front
      let k = 0; const s = this.sun.copy(U.uSun.value), y = s.y; if (!o.inside && y > -.02 && o.clear > .02) { const f = new THREE.Vector3(); cam.getWorldDirection(f); const c = f.dot(s); if (c > .2) { s.multiplyScalar(1000).add(cam.position).project(cam); k = THREE.MathUtils.smoothstep(c, .2, .75) * o.clear * (.10 + .55 * (1 - THREE.MathUtils.smoothstep(y, .08, .55))); this.mRa.uniforms.uSunP.value.set(s.x * .5 + .5, s.y * .5 + .5, 0); this.mRa.uniforms.uAsp.value = w / h; if (k > .01) this.pass(this.mRa, this.ra); } } E.uRa.value = k > .01 ? k / r.toneMappingExposure : 0; E.tR.value = this.ra.texture; const c = U.uSunCol.value, m = Math.max(c.r, c.g, c.b, 1e-4); E.uRC.value.setRGB(c.r / m, c.g / m, c.b / m);
    }
    this.pass(fx ? this.mFx : this.mPl, null); r.autoClear = ac; r.shadowMap.autoUpdate = sh; r.shadowMap.needsUpdate = nu && !sh;
  }
}
