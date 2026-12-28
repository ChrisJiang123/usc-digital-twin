// The ground: one mesh cut from the real map (roads, walks, lawns, planting beds), coloured by a procedural shader.
import { THREE, U, patch, triangulate, toGrid, rng, inPoly, clamp, GRID, area2 } from './util.js';
import { drape, lift, toX, toZ } from './terrain.js';

export const KIND = ['water', 'asphalt', 'sand', 'court', 'artturf', 'flower', 'shrub', 'cover', 'dirt', 'plaza', 'turf', 'path', 'turf2', 'pave', 'parkpave', 'city', 'white', 'yellow', 'track', 'field', 'crosswalk', 'far', 'curb', 'croad', 'brick'];
export const DROP = .12; // roads lie this much below the kerb
export const K = Object.fromEntries(KIND.map((k, i) => [k, i]));
export const LMX = 760, LMZ = 1050; // light / occlusion / mask map, 2 m per texel

const FH = `flat varying float vK;varying vec3 vP;
// lines and joints, filtered over the pixel they fall on: l1 = share of the pixel covered by a line of half width w
float l1(float x,float w,float a){a=max(a*1.35,1e-4);float d=abs(fract(x-.5)-.5);return mix(clamp((min(d+a*.5,w)-max(d-a*.5,-w))/a,0.,1.),2.*w,smoothstep(.35,.8,a));}
float dv(float x){return length(vec2(dFdx(x),dFdy(x)));}
float ln(float x,float w){return l1(x,w,dv(x));}
vec3 brickP(vec2 p,vec3 a,vec3 b){float ax=dv(p.x),ay=dv(p.y),f=1.-smoothstep(.012,.07,max(ax,ay));float r=floor(p.y/.1),x=p.x/.2+.5*mod(r,2.);vec3 c=mix(a,b,mix(.5,h21(vec2(floor(x),r)),f));float m=max(l1(p.y/.1,.045,ay/.1),l1(x,.022,ax/.2));return mix(c,vec3(.34,.30,.26),m*.62);}
float gRough;`;
const FRAG = `
{vec2 w=vP.xz;vec2 g=vec2(w.x*GC-w.y*GS,w.x*GS+w.y*GC);float px=max(fwidth(w.x),fwidth(w.y));float nr=1.-smoothstep(.012,.075,px);
float n1=vn(w*.09),n2=fbm(w*.7),n3=mix(.5,vn(w*17.),nr),n4=mix(.5,vn(w*vec2(53.,61.)),1.-smoothstep(.003,.014,px));vec3 c;gRough=.93;int k=int(vK+.5);
if(k==1){c=vec3(.082,.083,.088)*(.78+.38*n2)*(.86+.28*n3)*(.9+.2*n4);c=mix(c,vec3(.045),smoothstep(.63,.66,fbm(w*.23+9.))*.35);float cr=fbm(w*.55+3.)-.5,ca=max(dv(cr)*1.4,.0004);c*=1.-.42*clamp((min(abs(cr)+ca*.5,.0045)-max(abs(cr)-ca*.5,-.0045))/ca,0.,1.)*(1.-smoothstep(.02,.12,px));gRough=.9;}
else if(k==10||k==12||k==4||k==19){float st=0.;vec3 a=vec3(.070,.128,.026),b=vec3(.125,.190,.045);if(k==12){a=vec3(.082,.118,.030);b=vec3(.170,.185,.065);}
 if(k==4||k==19){a=vec3(.040,.125,.030);b=vec3(.062,.165,.042);st=step(.5,fract(g.y/9.144))*.32;c=mix(a,b,.5+st*1.4-.2)*(.92+.16*n3);}
 else{float m=smoothstep(.25,.8,n1*.55+n2*.5);c=mix(a,b,m);c=mix(c,vec3(.20,.18,.07),smoothstep(.62,.85,fbm(w*.31+20.))*(k==12?.5:.22));st=smoothstep(.45,.55,fract(g.x/3.2))-.5;c*=1.+.05*st;c*=.74+.52*mix(.5,n3,.8);c*=.8+.4*n4;}
 gRough=.96;}
else if(k==7){vec2 q=w*2.6;float v=1.;vec2 i0=floor(q),f0=fract(q);for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 o=vec2(x,y);float d=length(o+h22(i0+o)-f0);v=min(v,d);}c=mix(vec3(.105,.160,.050),vec3(.030,.058,.018),mix(.45,v,nr))*(.72+.6*n2);}
else if(k==6){c=vec3(.10,.070,.048)*(.65+.6*n2)*(.7+.6*n3);c=mix(c,vec3(.05,.09,.03),.45);}
else if(k==5){c=vec3(.10,.066,.045)*(.7+.6*n3);c=mix(c,vec3(.05,.10,.03),.5);}
else if(k==8){c=vec3(.105,.075,.050)*(.75+.4*n2)*(.85+.3*n3);}
else if(k==2){c=vec3(.62,.52,.36)*(.88+.2*n3);}
else if(k==3){vec2 q=g;c=vec3(.05,.16,.10)*(.94+.1*n3);c=mix(c,vec3(.075,.17,.32),.75);}
else if(k==18){c=vec3(.34,.085,.06)*(.92+.16*n3);}
else if(k==9){float bd=max(ln(g.x/6.,.035),ln(g.y/6.,.035));c=brickP(g,vec3(.275,.135,.098),vec3(.205,.100,.078));vec3 cc=vec3(.38,.345,.295)*(.88+.18*n2)*(.94+.1*n3);c=mix(c,cc,bd);c*=.9+.2*n2;gRough=.86;}
else if(k==11||k==13||k==14){float s=k==11?1.52:1.83;vec3 a=k==14?vec3(.325,.305,.27):vec3(.345,.318,.272);c=a*(.86+.2*n2)*(.93+.12*n3)*(.95+.1*n4);vec2 sl=floor(g/s);c*=1.+.1*(h21(sl)-.5)*(1.-smoothstep(.1,.6,px));float j=max(ln(g.x/s,.006),ln(g.y/s,.006));c*=1.-.45*j;
 c=mix(c,c*.72,smoothstep(.60,.75,fbm(w*.4+50.))*.35);gRough=.88;}
else if(k==15){float m=fbm(w*.035+4.);c=mix(vec3(.255,.24,.215),vec3(.13,.128,.125),smoothstep(.42,.58,m));c=mix(c,vec3(.17,.17,.075),smoothstep(.55,.72,fbm(w*.06+31.))*.8);c*=.82+.34*n2;c*=.92+.16*n3;}
else if(k==21){vec2 q=vec2(w.x+566.,w.y-259.);vec2 cl=vec2(134.,268.);vec2 f=abs(fract(q/cl+.5)-.5)*cl;float rd=min(f.x,f.y);float m=fbm(w*.02);vec3 lot=mix(vec3(.24,.225,.20),vec3(.13,.155,.06),smoothstep(.38,.62,m));lot=mix(lot,vec3(.13,.128,.125),step(.72,vn(w*.045+5.)));lot*=.75+.5*n2;c=mix(vec3(.10,.10,.105),mix(vec3(.27,.255,.23),lot,smoothstep(9.5,10.5,rd)),smoothstep(6.8,7.4,rd));}
else if(k==22){c=vec3(.42,.40,.36)*(.86+.2*n2)*(.94+.1*n3);gRough=.85;}
else if(k==23){float s=4.6;c=vec3(.30,.285,.255)*(.80+.26*n2)*(.90+.18*n3)*(.94+.12*n4);vec2 sl=floor(g/s);c*=1.+.12*(h21(sl)-.5)*(1.-smoothstep(.1,.6,px));float j=max(ln(g.x/s,.004),ln(g.y/s,.004));c*=1.-.45*j;c=mix(c,c*.62,smoothstep(.62,.78,fbm(w*.3+12.))*.4);gRough=.9;}
else if(k==24){c=brickP(g,vec3(.29,.145,.108),vec3(.215,.108,.083))*(.88+.2*n2);gRough=.86;}
else if(k==16){c=vec3(.72)*(.8+.3*n2);}
else if(k==17){c=vec3(.72,.46,.05)*(.8+.3*n2);}
else if(k==0){c=vec3(.012,.055,.075);gRough=.06;}
else c=vec3(.4);
vec4 lm=lmAt(w);float ao=lm.g;c*=mix(.42,1.,ao);
if(k!=0){float pud=smoothstep(.57,.66,fbm(w*.33+77.))*(k==1||k==23||k==24||k==11||k==13||k==9||k==14||k==15?1.:0.);float wt=uWet*(k==10||k==12||k==7||k==6?.35:1.);c*=1.-.45*wt;gRough=mix(gRough,.32,wt*.75);gRough=mix(gRough,.09,wt*pud);}
diffuseColor.rgb=c;}`;
const NORM = `
if(vK<.5||uWet>.3){vec2 w=vP.xz*(vK<.5?1.6:9.);float t=uTime*(vK<.5?1.1:6.);float e=.12;float a=vn(w+t*.7)+vn(w*1.9-t),b=vn(w+vec2(e,0)+t*.7)+vn((w+vec2(e,0))*1.9-t),c2=vn(w+vec2(0,e)+t*.7)+vn((w+vec2(0,e))*1.9-t);
vec3 nn=normalize(vec3((a-b)*(vK<.5?.55:.05*uWet),1.,(a-c2)*(vK<.5?.55:.05*uWet)));normal=normalize((viewMatrix*vec4(nn,0.)).xyz);}`;

export function groundMaterial(lift = 0, over = 0) { // over: thin paint laid on the ground, pulled forward so that the two never flicker into each other
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 0, polygonOffset: !!over, polygonOffsetFactor: -over, polygonOffsetUnits: -4 * over });
  const gc = Math.cos(GRID).toFixed(5), gs = Math.sin(GRID).toFixed(5);
  return patch(m, { key: 'ground', lift, vnormal: 'objectNormal=vec3(0.,1.,0.);', vh: 'attribute float aK;flat varying float vK;varying vec3 vP;', vbegin: 'vK=aK;vP=position;', fh: FH.replace(/^/, `#define GC ${gc}\n#define GS ${gs}\n`), frag: FRAG, rough: 'roughnessFactor=gRough;', normal: NORM });
}

// one plane, many pieces: cancel shared edges, chain the rest into outlines, fill them; falls back to the pieces themselves if the areas disagree
function fill(c, P, I, F0) {
  const E = new Map(), M = 67108864; let A0 = 0; for (const q of c.f) for (let j = 0, n = q.length; j < n; j++) { const a = q[j], b = q[(j + 1) % n], r = b * M + a; if (E.has(r)) E.delete(r); else E.set(a * M + b, 1); A0 += P[a * 3] * P[b * 3 + 2] - P[b * 3] * P[a * 3 + 2]; }
  const plain = () => { for (const q of c.f) for (let j = 2; j < q.length; j++) I.push(q[0], q[j - 1], q[j]); }, out = new Map(); for (const e of E.keys()) { const a = Math.floor(e / M), b = e - a * M; if (out.has(a)) return plain(); out.set(a, b); }
  const loops = []; while (out.size) { const s = out.keys().next().value, L = [s]; let v = out.get(s); out.delete(s); while (v !== s) { L.push(v); const w = out.get(v); if (w === undefined) return plain(); out.delete(v); v = w; } if (L.length < 3) continue;
    const K = []; for (let j = 0, n = L.length; j < n; j++) { const a = L[(j + n - 1) % n] * 3, b = L[j] * 3, d = L[(j + 1) % n] * 3, ux = P[b] - P[a], uz = P[b + 2] - P[a + 2], vx = P[d] - P[b], vz = P[d + 2] - P[b + 2], cr = ux * vz - uz * vx; if (F0[L[j]] || Math.abs(cr) > .0006 * (Math.hypot(ux, uz) + Math.hypot(vx, vz)) || ux * vx + uz * vz < 0) K.push(L[j]); } if (K.length < 3) continue; let s2 = 0; for (let j = 0, n = K.length; j < n; j++) { const a = K[j] * 3, b = K[(j + 1) % n] * 3; s2 += P[a] * P[b + 2] - P[b] * P[a + 2]; } loops.push([K, s2]); }
  const sg = Math.sign(A0) || 1, outer = loops.filter(l => l[1] * sg > 0), holes = loops.filter(l => l[1] * sg <= 0); if (!outer.length || holes.length && outer.length > 1) return plain();
  const add = []; let A1 = 0; for (const [K] of outer) { const all = [K, ...holes.map(h => h[0])], V = all.flat(), pt = K => K.map(v => new THREE.Vector2(P[v * 3], P[v * 3 + 2])), T = THREE.ShapeUtils.triangulateShape(pt(K), holes.map(h => pt(h[0]))); for (const t of T) { let [a, b, d] = t.map(v => V[v]); const s2 = (P[b * 3] - P[a * 3]) * (P[d * 3 + 2] - P[a * 3 + 2]) - (P[b * 3 + 2] - P[a * 3 + 2]) * (P[d * 3] - P[a * 3]); A1 += Math.abs(s2); if (s2 * sg < 0) [b, d] = [d, b]; add.push(a, b, d); } }
  if (Math.abs(A1 - Math.abs(A0)) > Math.abs(A0) * .004 + .004) return plain(); for (const v of add) I.push(v);
}
export class GMesh {
  constructor() { this.p = []; this.k = []; this.i = []; this.s = []; }
  poly(rings, y, kind) { this.s.push(this.i.length); const t = triangulate(rings), o = this.p.length / 3; for (let i = 0; i < t.v.length; i += 2) { this.p.push(t.v[i], y, t.v[i + 1]); this.k.push(kind); } for (const a of t.i) this.i.push(o + a); return this; }
  quad(a, b, c, d, y, kind) { const o = this.p.length / 3; for (const q of [a, b, c, d]) { this.p.push(q[0], y, q[1]); this.k.push(kind); } const s = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); s > 0 ? this.i.push(o, o + 2, o + 1, o, o + 3, o + 2) : this.i.push(o, o + 1, o + 2, o, o + 2, o + 3); return this; }
  strip(x0, z0, x1, z1, w, y, kind) { const dx = x1 - x0, dz = z1 - z0, l = Math.hypot(dx, dz) || 1, nx = -dz / l * w / 2, nz = dx / l * w / 2; return this.quad([x0 + nx, z0 + nz], [x1 + nx, z1 + nz], [x1 - nx, z1 - nz], [x0 - nx, z0 - nz], y, kind); }
  // the same triangles, cut along the terrain network and laid on it: heights are absolute from here on
  // Within one network triangle all pieces of one area lie in one plane, so their inner edges are dropped and the outline is filled afresh: far fewer triangles.
  drape() {
    const P = [], Kd = [], F0 = [], I = [], { p, k, i } = this, own0 = new Set(), ky = (x, z) => Math.round(x * 400) * 1048576 + Math.round(z * 400); for (let q = 0; q < p.length; q += 3) own0.add(ky(p[q], p[q + 2])); // corner points of the plan itself stay, or neighbours would show hairline gaps
    const own = this.s.length ? this.s : [0]; let m = new Map(), lk = -1, cells = new Map(), next = 0, area = 0;
    const flush = () => { for (const c of cells.values()) if (c.f.length < 5) for (const q of c.f) for (let j = 2; j < q.length; j++) I.push(q[0], q[j - 1], q[j]); else fill(c, P, I, F0); cells = new Map(); };
    for (let t = 0; t < i.length; t += 3) {
      if (t >= next) { flush(); let j = own.findIndex(v => v > t); next = j < 0 ? 1e12 : own[j]; if (own.length > 64) { own.splice(0, Math.max(0, j - 1)); } }
      const a = i[t] * 3, b = i[t + 1] * 3, c = i[t + 2] * 3, y0 = p[a + 1], kd = k[i[t]]; if (kd !== lk || m.size > 6000) { flush(); m = new Map(); lk = kd; }
      drape([p[a], p[a + 2], p[b], p[b + 2], p[c], p[c + 2]], (Q, hf, id) => {
        const F = []; for (let q = 0; q < Q.length; q += 2) { const key = Math.round(Q[q] * 400) * 1048576 + Math.round(Q[q + 1] * 400) + y0; let v = m.get(key); if (v === undefined) { v = P.length / 3; m.set(key, v); P.push(toX(Q[q]), hf(Q[q], Q[q + 1]) + y0, toZ(Q[q + 1])); Kd.push(kd); F0.push(own0.has(ky(toX(Q[q]), toZ(Q[q + 1]))) ? 1 : 0); } if (F[F.length - 1] !== v && !(q === Q.length - 2 && F[0] === v)) F.push(v); }
        if (F.length < 3) return; let c2 = cells.get(id); if (!c2) cells.set(id, c2 = { f: [] }); c2.f.push(F);
      });
    }
    flush(); // leave out the points no triangle uses any more
    const map = new Int32Array(P.length / 3).fill(-1), P3 = [], K3 = []; for (let t = 0; t < I.length; t++) { let v = map[I[t]]; if (v < 0) { v = map[I[t]] = P3.length / 3; P3.push(P[I[t] * 3], P[I[t] * 3 + 1], P[I[t] * 3 + 2]); K3.push(Kd[I[t]]); } I[t] = v; }
    this.p = P3; this.k = K3; this.i = I; return this;
  }
  // cut up into squares so that only what is in view gets drawn; kerb faces only close by
  tiles(mat, a, b, S = 190) {
    const pos = new THREE.BufferAttribute(new Float32Array(this.p), 3), kd = new THREE.BufferAttribute(new Float32Array(this.k), 1), out = new THREE.Group(), T = new Map(), { p, i } = this; for (let t = 0; t < i.length; t += 3) { const q = i[t] * 3, key = (t >= a && t < b ? 'k' : 'f') + Math.floor(p[q] / S) + ',' + Math.floor(p[q + 2] / S); (T.get(key) || T.set(key, []).get(key)).push(i[t], i[t + 1], i[t + 2]); }
    const near = []; for (const [key, I] of T) { const g = new THREE.BufferGeometry(); g.setAttribute('position', pos); g.setAttribute('aK', kd); g.setIndex(I); const B = new THREE.Box3(), v = new THREE.Vector3(); for (const q of I) B.expandByPoint(v.fromArray(p, q * 3)); g.boundingBox = B; g.boundingSphere = B.getBoundingSphere(new THREE.Sphere()); const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.matrixAutoUpdate = false; m.renderOrder = 5; out.add(m); if (key[0] === 'k') near.push(m); }
    out.near = c => { for (const m of near) m.visible = m.geometry.boundingSphere.distanceToPoint(c) < 170; }; return out;
  }
  mesh(mat) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.p), 3)); g.setAttribute('aK', new THREE.BufferAttribute(new Float32Array(this.k), 1)); g.setIndex(this.i);
    const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.matrixAutoUpdate = false; return m;
  }
}

function blur(px, w, h) { let a = new Float32Array(w * h), b = new Float32Array(w * h); for (let i = 0; i < a.length; i++) a[i] = px[i * 4]; for (let p = 0; p < 3; p++) for (const s of [1, w]) { for (let i = 0; i < a.length; i++) { const l = i - s < 0 ? i : i - s, r = i + s >= a.length ? i : i + s; b[i] = (a[l] + a[i] * 1.4 + a[r]) / 3.4; } [a, b] = [b, a]; } return a; }

export function buildGround(polys, graphs, props, blds, lamps) {
  const mat = groundMaterial(), matL = groundMaterial('g'), matR = groundMaterial('r'), matP = groundMaterial(0, 2), G = new GMesh(), P2 = new GMesh(), WG = new GMesh();
  // flatten to metres and keep for look-ups
  const flat = q => ({ k: K[q.k], p: q.p.map(r => { const o = new Array(r.length); let x = 0, z = 0; for (let i = 0; i < r.length; i += 2) { x += r[i]; z += r[i + 1]; o[i] = x / 50; o[i + 1] = z / 50; } return o; }) }), recs = polys.map(flat);
  const isRoad = k => k === K.asphalt || k === K.croad;
  for (const r of recs) if (r.k === K.water) { const c = r.p[0]; let s = 0; for (let i = 0; i < c.length; i += 2) s += lift(c[i], c[i + 1]); r.y = s / (c.length / 2); WG.poly(r.p, r.y + .1, r.k); } else G.poly(r.p, isRoad(r.k) ? -DROP : 0, r.k);
  // far ground plane with a hole left for the Coliseum bowl is made in main; road paint here
  const road = graphs.find(g => g.id === 'road'), deg = new Map(), N = road.n; for (const e of road.e) { deg.set(e[0], (deg.get(e[0]) || 0) + 1); deg.set(e[1], (deg.get(e[1]) || 0) + 1); }
  for (const [a, b, lanes, one] of road.e) {
    const A = N[a], B = N[b]; let x0 = A[0] / 10, z0 = A[1] / 10, x1 = B[0] / 10, z1 = B[1] / 10, L = Math.hypot(x1 - x0, z1 - z0); if (L < 3) continue; const dx = (x1 - x0) / L, dz = (z1 - z0) / L, s0 = deg.get(a) > 2 ? 11 : 0, s1 = deg.get(b) > 2 ? L - 11 : L; if (s1 - s0 < 3) continue;
    const at = (s, o) => [x0 + dx * s - dz * o, z0 + dz * s + dx * o];
    for (let l = 1; l < lanes; l++) { const o = (l - lanes / 2) * 3.25, mid = !one && l === Math.round(lanes / 2); if (mid) { for (const q of [-.14, .14]) { const p = at(s0, o + q), r = at(s1, o + q); P2.strip(...p, ...r, .11, .012 - DROP, K.yellow); } } else for (let s = s0 + 1; s < s1; s += 9) { const p = at(s, o), r = at(Math.min(s + 3, s1), o); P2.strip(...p, ...r, .12, .012 - DROP, K.white); } }
  }
  for (const [x0, z0, x1, z1] of props.crosswalks.map(c => c.map(v => v / 10))) { const L = Math.hypot(x1 - x0, z1 - z0), dx = (x1 - x0) / L, dz = (z1 - z0) / L; for (let s = .5; s < L - .3; s += 1.05) P2.strip(x0 + dx * s - dz * 1.4, z0 + dz * s + dx * 1.4, x0 + dx * s + dz * 1.4, z0 + dz * s - dx * 1.4, .5, .014 - DROP, K.white); }
  for (const b of props.bands || []) P2.strip(b[0] / 50, b[1] / 50, b[2] / 50, b[3] / 50, .44, .004, K.brick); // brick bands across the walks
  G.drape(); // kerb faces along every road edge
  const nFlat = G.i.length; for (const r of recs) if (isRoad(r.k)) r.p.forEach((q, ri) => { const inward = area2(q) * (ri ? -1 : 1) > 0; for (let i = 0, n = q.length; i < n; i += 2) { const j = (i + 2) % n, x0 = q[i], z0 = q[i + 1], x1 = q[j], z1 = q[j + 1], L = Math.hypot(x1 - x0, z1 - z0); if (L < .02) continue; const c = Math.ceil(L / 4); for (let t = 0; t < c; t++) { const ax = x0 + (x1 - x0) * t / c, az = z0 + (z1 - z0) * t / c, bx = x0 + (x1 - x0) * (t + 1) / c, bz = z0 + (z1 - z0) * (t + 1) / c, ya = lift(ax, az), yb = lift(bx, bz), o = G.p.length / 3; G.p.push(ax, ya - DROP - .01, az, bx, yb - DROP - .01, bz, bx, yb + .004, bz, ax, ya + .004, az); G.k.push(K.curb, K.curb, K.curb, K.curb); inward ? G.i.push(o, o + 1, o + 2, o, o + 2, o + 3) : G.i.push(o, o + 2, o + 1, o, o + 3, o + 2); } } });
  const nKerb = G.i.length; for (let i = 0, o = G.p.length / 3; i < WG.i.length; i++) G.i.push(o + WG.i[i]); for (const v of WG.p) G.p.push(v); for (const v of WG.k) G.k.push(v);
  const ground = G.tiles(mat, nFlat, nKerb), paint = P2.drape().mesh(matP); paint.renderOrder = 6;

  // light map: r = lamp light, g = ambient occlusion near walls; kinds kept on the CPU for lawns, footsteps, minimap
  const cv = document.createElement('canvas'); cv.width = 1520; cv.height = 2100; const cx = cv.getContext('2d', { willReadFrequently: true }); cx.fillStyle = '#000'; cx.fillRect(0, 0, 1520, 2100);
  const path = r => { cx.beginPath(); for (const q of r) { for (let i = 0; i < q.length; i += 2) i ? cx.lineTo(q[i] + 720, q[i + 1] + 1000) : cx.moveTo(q[i] + 720, q[i + 1] + 1000); cx.closePath(); } };
  for (const r of recs) { cx.fillStyle = `rgb(${(r.k + 1) * 8},0,0)`; path(r.p); cx.fill('evenodd'); }
  cx.globalCompositeOperation = 'source-over'; cx.fillStyle = 'rgb(255,0,0)'; for (const b of blds) if (b.q !== 'up' && b.s !== 'canopy') { path(b.p.map(r => r.map(v => v / 10))); cx.fill('evenodd'); }
  const id = cx.getImageData(0, 0, 1520, 2100).data, kinds = new Uint8Array(1520 * 2100); for (let i = 0; i < kinds.length; i++) { const v = id[i * 4]; kinds[i] = v === 255 ? 255 : v % 8 === 0 && v ? v / 8 - 1 : 254; }
  // occlusion: blur the footprints
  const ac = document.createElement('canvas'); ac.width = LMX; ac.height = LMZ; const ax = ac.getContext('2d', { willReadFrequently: true }); ax.fillStyle = '#fff'; ax.fillRect(0, 0, LMX, LMZ); const t2 = document.createElement('canvas'); t2.width = LMX; t2.height = LMZ; const tx = t2.getContext('2d'); tx.fillStyle = '#fff'; tx.fillRect(0, 0, LMX, LMZ); tx.scale(.5, .5); tx.translate(720, 1000); tx.fillStyle = '#000';
  for (const b of blds) if (b.q !== 'up' && b.s !== 'canopy') { tx.beginPath(); for (const r of b.p) { for (let i = 0; i < r.length; i += 2) i ? tx.lineTo(r[i] / 10, r[i + 1] / 10) : tx.moveTo(r[i] / 10, r[i + 1] / 10); tx.closePath(); } tx.fill('evenodd'); }
  ax.drawImage(t2, 0, 0); const ad = blur(ax.getImageData(0, 0, LMX, LMZ).data, LMX, LMZ), lm = new Uint8Array(LMX * LMZ * 4); for (let i = 0; i < LMX * LMZ; i++) { lm[i * 4 + 1] = ad[i]; lm[i * 4 + 3] = 255; }
  const lf = new Float32Array(LMX * LMZ); for (const [x, z, k] of lamps) { const r = k ? 17 : 12, cx0 = (x / 10 + 720) / 2, cz0 = (z / 10 + 1000) / 2, rr = r / 2 * 1.5; for (let j = Math.floor(cz0 - rr); j <= cz0 + rr; j++) for (let i = Math.floor(cx0 - rr); i <= cx0 + rr; i++) { if (i < 0 || j < 0 || i >= LMX || j >= LMZ) continue; const d = Math.hypot(i + .5 - cx0, j + .5 - cz0) * 2 / r; if (d < 1.5) lf[j * LMX + i] += (k ? 1.0 : .82) * Math.pow(1 - d / 1.5, 2) / (1 + d * .8); } } for (let i = 0; i < lf.length; i++) lm[i * 4] = Math.min(255, Math.sqrt(lf[i]) * 215);
  const lt = new THREE.DataTexture(lm, LMX, LMZ, THREE.RGBAFormat); lt.minFilter = lt.magFilter = THREE.LinearFilter; lt.needsUpdate = true; U.uLM.value = lt;
  const kindAt = (x, z) => { const i = Math.floor(x + 720), j = Math.floor(z + 1000); return i < 0 || j < 0 || i >= 1520 || j >= 2100 ? K.city : kinds[j * 1520 + i]; };
  // grass mask for the blade shader
  const gm = new Uint8Array(1520 * 2100); for (let i = 0; i < gm.length; i++) gm[i] = kinds[i] === K.turf ? 255 : kinds[i] === K.turf2 ? 210 : 0; const gt = new THREE.DataTexture(gm, 1520, 2100, THREE.RedFormat); gt.minFilter = gt.magFilter = THREE.LinearFilter; gt.unpackAlignment = 1; gt.needsUpdate = true;
  return { ground, paint, mat, matP, matL, matR, isRoad, recs, kindAt, kinds, grassTex: gt };
}

// Grass blades that follow the camera; each blade looks up the lawn mask.
export function buildGrass(tex, n) {
  const g = new THREE.InstancedBufferGeometry(), P = [], I = []; // 3 crossed blades per tuft
  for (let b = 0; b < 4; b++) { const a = b * 1.7, c = Math.cos(a), s = Math.sin(a), ox = Math.sin(b * 9.1) * .07, oz = Math.cos(b * 5.3) * .07, h = .8 + .3 * Math.sin(b * 3), o = P.length / 3; for (const [u, v] of [[-.5, 0], [.5, 0], [-.32, .5], [.32, .5], [0, 1]]) P.push(ox + c * u * .016 + s * v * v * .05, v * h, oz + s * u * .016 - c * v * v * .05); I.push(o, o + 1, o + 3, o, o + 3, o + 2, o + 2, o + 3, o + 4); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(P.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setIndex(I); const R = rng(7), o = new Float32Array(n * 3); for (let i = 0; i < n; i++) o.set([R(), R(), R()], i * 3); g.setAttribute('aO', new THREE.InstancedBufferAttribute(o, 3)); g.instanceCount = n;
  const m = patch(new THREE.MeshStandardMaterial({ roughness: .9, side: THREE.DoubleSide }), {
    key: 'grass', lift: 'r', uniforms: { uG: { value: tex } }, vh: 'attribute vec3 aO;uniform sampler2D uG;varying float vH;varying float vR;',
    vbegin: `float S=44.;vec2 c0=uPlayer.xz;vec2 w0=(aO.xy-.5)*S;w0=c0+mod(w0-c0+S*.5,S)-S*.5;float d0=length(w0-c0);float mk=texture2D(uG,(w0-vec2(-720.,-1000.))/vec2(1520.,2100.)).r;float hh=(.035+.045*aO.z)*smoothstep(.75,.95,mk)*(1.-smoothstep(S*.32,S*.5,d0));
     vH=position.y;vR=aO.z;float an=aO.z*40.;mat2 r2=mat2(cos(an),-sin(an),sin(an),cos(an));transformed.xz=r2*transformed.xz;transformed.y*=hh;transformed.x+=vH*vH*hh*.5*sin(uTime*2.2+w0.x*.6+w0.y*.4)*uWind;transformed.xz+=w0;if(hh<.012)transformed=vec3(0.,-50.,0.);`,
    fh: 'varying float vH;varying float vR;', frag: 'diffuseColor.rgb=mix(vec3(.080,.130,.032),mix(vec3(.135,.215,.05),vec3(.19,.215,.075),vR*vR),vH);', normal: 'normal=normalize(vNormal);',
  });
  const M = new THREE.Mesh(g, m); M.frustumCulled = false; M.receiveShadow = true; return M;
}
