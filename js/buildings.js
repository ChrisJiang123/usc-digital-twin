// Every building from its surveyed footprint and height; facades, brick, tile and lit windows are drawn in one shader.
import { THREE, U, patch, Geo, M, C3, rng, outset, area2, inPoly, triangulate, clamp } from './util.js';
import { lift, liftB } from './terrain.js';
import { cutWall } from './portals.js';

const VH = 'attribute vec2 aUV;attribute vec4 aF;attribute vec4 aG;varying vec2 vU;flat varying vec4 vF;flat varying vec4 vG;varying vec3 vWN;';
const FH = `varying vec2 vU;flat varying vec4 vF;flat varying vec4 vG;varying vec3 vWN;
float gR,gM,gT,gB;vec3 gE;
const vec3 STONE=vec3(.475,.415,.32);
vec3 brickW(vec2 p,vec3 base,float seed,float px){vec2 s=vec2(.215,.072);vec2 q=p/s;q.x+=.5*mod(floor(q.y),2.);vec2 id=floor(q),f=fract(q);float fade=1.-smoothstep(.012,.06,px);
 float mo=max(smoothstep(.055,.02,min(f.x,1.-f.x)),smoothstep(.15,.06,min(f.y,1.-f.y)));float h=h21(id+seed);vec3 c=base*mix(1.,.74+.5*h,fade);c=mix(c,c*vec3(.62,.58,.62),step(.91,h)*fade*.8);c=mix(c,vec3(.40,.35,.29),mo*.55*fade+.10*(1.-fade));
 gT+=(smoothstep(.07,.0,f.x)-smoothstep(.93,1.,f.x))*-.25*fade;gB+=(smoothstep(.18,.0,f.y)-smoothstep(.82,1.,f.y))*-.25*fade;return c;}
vec3 ashlar(vec2 p,vec3 c,float px){vec2 s=vec2(.92,.44);vec2 q=p/s;q.x+=.5*mod(floor(q.y),2.);vec2 id=floor(q),f=fract(q)*s;float fd=1.-smoothstep(.02,.12,px);float j=smoothstep(.022,.006,min(min(f.x,s.x-f.x),min(f.y,s.y-f.y)));c*=.93+.12*h21(id)*fd;return c*(1.-.35*j*fd);}
float op(vec2 q,vec2 h,float cy,float ar){float b=cy-h.y-q.y;if(ar<.5)return max(abs(q.x)-h.x,max(b,q.y-cy-h.y));float sp;if(ar<1.5){sp=cy+h.y-h.x;return max(q.y>sp?length(vec2(q.x,q.y-sp))-h.x:abs(q.x)-h.x,b);}
 float k=h.x*.9;sp=cy+h.y-sqrt((h.x+k)*(h.x+k)-k*k);return max(q.y>sp?length(vec2(abs(q.x)+k,q.y-sp))-h.x-k:abs(q.x)-h.x,b);}
vec3 facade(vec2 p,int s,vec3 base,vec3 vt){
 float L=vG.x,H=vG.y,y0=vG.z,bay=vF.y,fh=vF.z,seed=vF.w;float px=length(fwidth(p))*.75;float nb=max(1.,floor(L/bay+.35)),bw=L/nb;float bi=clamp(floor(p.x/bw),0.,nb-1.);float nf=max(1.,floor(H/fh+.25)),fi=floor((p.y+.0005)/fh);vec2 q=vec2(p.x-(bi+.5)*bw,p.y-fi*fh);
 bool gf=fi<.5&&y0<1.;bool top=fi>nf-1.5;vec2 hs=vec2(.6,.9);float cy=2.,ar=0.,np=1.,sp=1.5,dep=.22,tr=.0,lit=.35,rows=2.,cols=2.;vec3 trim=STONE,fr=vec3(.05,.045,.04),wall;float blank=max(step(L,2.1),step(.2,abs(vF.x-float(s))));float n2=fbm(p*.45+seed*13.);
 float band=0.;
 if(s==0){wall=brickW(p,base,seed,px);hs=vec2(min(.72,bw*.2),1.05);cy=2.05;np=bw>3.2?2.:1.;sp=min(1.85,bw*.46);tr=.10;ar=top?1.:0.;if(gf){np=1.;hs=vec2(min(1.15,bw*.34),1.6);cy=1.95;ar=1.;tr=.22;}band=step(fh-.28,q.y)*step(fi,.5)+step(fh-.18,q.y)*(top?1.:0.);if(p.y+y0<.75)band=1.;}
 else if(s==1){wall=brickW(p,base,seed,px);float st=step(.80,fract((p.y+y0)/1.22));wall=mix(wall,STONE*(.95+.1*n2),st*.92);hs=vec2(min(.85,bw*.24),1.12);cy=2.05;np=bw>3.4?2.:1.;sp=min(2.,bw*.48);tr=.16;ar=gf?1.:0.;if(gf){np=1.;hs=vec2(min(1.3,bw*.36),1.65);cy=2.0;}if(top)ar=1.;band=step(fh-.22,q.y)*(gf||top?1.:0.);if(p.y+y0<.9)band=1.;}
 else if(s==2){wall=brickW(p,base,seed,px);float fin=step(bw*.5-.26,abs(q.x));wall=mix(wall,vec3(.50,.45,.37)*(.92+.14*n2),fin);np=2.;sp=bw*.42;hs=vec2(bw*.12,fh*.37);cy=fh*.5;tr=.0;dep=.35;band=step(fh-.42,q.y);fr=vec3(.03);rows=2.;cols=1.;gT+=(smoothstep(bw*.5-.30,bw*.5-.26,abs(q.x))-smoothstep(bw*.5-.26,bw*.5-.22,abs(q.x)))*-sign(q.x)*.7;}
 else if(s==3){wall=brickW(p,base,seed,px);hs=vec2(bw*.5+1.,fh*.24);cy=fh*.60;dep=.4;band=smoothstep(.0,.02,q.y-.02)*step(q.y,.42)*step(.5,fi);trim=vec3(.52,.48,.41);rows=1.;cols=3.;fr=vec3(.06);if(gf){hs=vec2(bw*.40,1.35);cy=1.55;}}
 else if(s==4){wall=brickW(p,base,seed,px);float bt=step(bw*.5-.34,abs(q.x));wall=mix(wall,ashlar(p,STONE*1.06,px),bt*step(p.y,H-1.2));np=3.;hs=vec2(min(.42,bw*.105),1.15);sp=hs.x*2.+.17;cy=2.15;ar=top?2.:0.;tr=.15;if(gf){np=1.;hs=vec2(min(1.35,bw*.3),1.75);cy=2.0;ar=2.;tr=.26;cols=4.;}band=step(fh-.26,q.y)*(gf||top?1.:0.);if(p.y+y0<1.05)band=1.;gT+=(smoothstep(bw*.5-.38,bw*.5-.34,abs(q.x)))*0.;}
 else if(s==5){wall=base*(.90+.16*n2)*(.97+.05*vn(p*9.));hs=vec2(.55,.92);cy=1.95;tr=.0;if(gf){hs=vec2(min(1.3,bw*.36),1.75);cy=1.9;ar=1.;tr=.20;}fr=vec3(.09,.05,.03);if(p.y+y0<.9){band=1.;trim=vec3(.42,.20,.15);}if(!gf){float sh=step(abs(abs(q.x)-.83),.24)*step(abs(q.y-cy),.95)*step(.5,h11(seed*7.+fi));wall=mix(wall,vec3(.10,.13,.10)*(.8+.4*step(.5,fract(q.y*9.))),sh);}}
 else if(s==6){wall=ashlar(p,mix(STONE*1.05,base,step(.7,h11(seed))*.0),px);float pil=step(bw*.5-.45,abs(q.x));hs=vec2(bw*.27,H*.36);cy=H*.52;q.y=p.y;fi=floor(p.y/fh);dep=.45;rows=8.;cols=3.;fr=vec3(.10,.09,.07);tr=.12;if(H<8.){hs=vec2(bw*.22,H*.28);cy=H*.55;rows=3.;}wall*=1.-.10*pil;band=step(H-1.1,p.y);}
 else if(s==7){wall=vec3(.47,.44,.38)*(.84+.26*n2)*(.97+.05*vn(p*vec2(30.,3.)));wall=mix(wall,wall*.72,smoothstep(.55,.75,vn(vec2(p.x*1.3,p.y*.08)+seed*9.))*.5);hs=vec2(bw*.34,fh*.33);cy=fh*.52;dep=.65;cols=2.;rows=1.;}
 else if(s==8){wall=vec3(.50,.465,.40)*(.86+.24*n2);hs=vec2(bw*.5+1.,(fh-1.15)*.5);cy=1.15+hs.y;dep=1.6;rows=0.;cols=0.;lit=9.;if(blank<.5){float bp=step(bw*.5-.35,abs(q.x));wall=mix(wall,brickW(p,base,seed,px),bp*.9);}}
 else if(s==9){wall=brickW(p,base,seed,px);hs=vec2(bw*.30,fh*.34);cy=fh*.53;dep=.5;band=step(fh-.26,q.y);trim=vec3(.55,.51,.44);lit=.62;cols=3.;rows=1.;float pn=step(bw*.42,abs(q.x));wall=mix(wall,trim*(.9+.1*n2),pn);}
 else if(s==10){wall=base*(.9+.16*n2);hs=vec2(bw*.32,fh*.33);cy=fh*.55;dep=.25;lit=.5;cols=2.;rows=1.;band=step(fh-.16,q.y);trim=base*.75;if(gf){hs=vec2(bw*.44,fh*.42);cy=fh*.46;lit=.9;}}
 else if(s==11){wall=base*(.86+.2*n2)*(.98+.04*vn(p*14.));hs=vec2(min(.85,bw*.26),.62);cy=1.62;dep=.12;lit=.5;rows=1.;tr=.07;trim=vec3(.72,.70,.66);float w=h11(bi*3.1+seed*5.);if(w>.62){hs=vec2(min(.95,bw*.3),1.02);cy=1.15;}}
 else if(s==12){float r=fract(p.y/.16);wall=base*(.9+.12*n2)*(1.-.28*smoothstep(.16,.0,r)*(1.-smoothstep(.02,.08,px)));gB+=.25*(1.-smoothstep(.02,.08,px))*(r-.5);hs=vec2(.48,.78);cy=1.75;np=bw>3.6?2.:1.;sp=1.12;dep=.10;tr=.12;trim=vec3(.78,.76,.70);fr=vec3(.7);lit=.55;cols=1.;rows=2.;}
 else if(s==13){wall=base*(.86+.2*n2);hs=vec2(.8,.7);cy=1.9;dep=.15;lit=.3;if(gf){hs=vec2(bw*.45,1.35);cy=1.55;lit=.8;float aw=step(3.0,q.y)*step(q.y,3.55);wall=mix(wall,mix(vec3(.45,.05,.04),vec3(.75,.70,.6),step(.5,fract(p.x/.6))*step(.5,h11(seed*3.))),aw);}}
 else if(s==14){wall=base*(.8+.3*n2)*(.88+.16*step(.5,fract(p.x/.3)));hs=vec2(bw*.36,.5);cy=fh-1.;lit=.2;dep=.1;}
 else if(s==15){wall=vec3(.10,.11,.12);hs=vec2(bw*.5-.05,fh*.5-.10);cy=fh*.5;dep=.05;lit=.45;cols=2.;rows=1.;fr=vec3(.16,.17,.18);}
 else wall=base;
 wall=mix(wall,ashlar(p,trim*(.93+.12*n2),px),clamp(band,0.,1.)*(s==5||s==10||s==9||s==3||s==2?0.:1.));if(s==5||s==10||s==9||s==3||s==2)wall=mix(wall,trim*(.9+.16*n2),clamp(band,0.,1.));
 wall*=mix(.66,1.,smoothstep(0.,1.7,p.y+y0))*mix(.72,1.,smoothstep(0.,1.3,H-p.y));wall*=.93+.14*vn(vec2(p.x*.9,p.y*.12)+seed*3.);
 gR=.9;gM=0.;vec3 c=wall;
 if(fi<nf&&blank<.5&&(s!=6||p.y<H)){
  float sx=1.,qi=0.;vec2 r=q;if(np>1.5&&np<2.5){sx=q.x<0.?-1.:1.;r.x=abs(q.x)-sp*.5;qi=sx;}else if(np>2.5){qi=clamp(floor(q.x/sp+.5),-1.,1.);r.x=q.x-sp*qi;}
  float sd=op(r,hs,cy,ar);float a=max(px,.004);float in1=smoothstep(a,-a,sd);
  if(tr>.0){float t=smoothstep(a,-a,sd-tr)*(1.-in1);c=mix(c,trim*(.92+.12*n2)*mix(.66,1.,smoothstep(0.,1.7,p.y+y0)),t);float sl=smoothstep(a,-a,max(abs(r.x)-hs.x-tr*1.4,abs(r.y-(cy-hs.y-tr*.6))-.07));c=mix(c,trim*1.05,sl*step(ar,1.5)*(gf?0.:1.));}
  if(in1>.001){vec3 v=vt;v.x*=sx;vec2 of=v.xy/max(-v.z,.22)*dep;vec2 r2=r+of;float s2=op(r2,hs,cy,ar);float g=smoothstep(a,-a,s2+.0);vec3 rev=(tr>.0?trim:wall)*.52;rev*=mix(1.,.55,step(cy+hs.y*.6,r2.y));
   float hsh=h21(vec2(bi*2.3+qi*.7+seed*31.,fi*1.7+seed*3.+floor(vWN.x*2.+vWN.z*7.+.37)));
   vec3 gc;float gm=0.,gr=.9;vec3 ge=vec3(0.);
   if(s==8){vec2 ir=p+vt.xy/max(-vt.z,.15)*7.;float cei=step(cy+hs.y-.05,q.y+vt.y/max(-vt.z,.15)*4.);gc=mix(vec3(.045,.042,.04),vec3(.10,.095,.085),cei);float col2=smoothstep(.35,.3,abs(fract(ir.x/bw)-.5)*bw);gc=mix(gc,vec3(.13,.12,.105),col2);ge=gc*vec3(1.,.90,.70)*uNight*2.2;}
   else{float bl=step(.66,fract(hsh*7.3));float bh=fract(hsh*3.7)*1.5;float bm=bl*step(cy+hs.y-bh,r2.y)*(s==15?0.:1.);gc=mix(vec3(.30,.345,.37),vec3(.50,.48,.43),bm);gm=mix(.88,0.,bm);gr=mix(.07,.8,bm);
    float dl=smoothstep(.0,.5,-s2);gc*=mix(.7,1.,dl);{vec3 W=normalize(vWPos-cameraPosition);vec3 N_=normalize(vWN);vec3 R=reflect(W,N_);float az=atan(R.x,R.z);float sk=.05+.20*vn(vec2(az*7.,seed*3.))+.10*vn(vec2(az*31.,2.))+.05*vn(vec2(az*90.,5.));float tr2=1.-smoothstep(sk-.015,sk+.02,R.y);float gd=smoothstep(-.02,-.10,R.y);vec3 lf=mix(vec3(.10,.15,.07),vec3(.17,.12,.09),step(.62,vn(vec2(az*4.,9.))));lf*=.62+.8*fbm(mat2(.8,.6,-.6,.8)*vec2(az*26.,R.y*24.));gc=mix(gc,mix(lf,vec3(.24,.23,.21),gd),tr2*.86*(1.-bm));}
    float hr=uHour<12.?uHour+24.:uHour;float late=1.-smoothstep(22.,26.5,hr)*.78;float on=step(hsh,lit*late)*uNight;vec3 lc=mix(vec3(1.,.66,.32),vec3(1.,.86,.62),fract(hsh*11.));lc=mix(lc,vec3(.75,.88,1.),step(.93,fract(hsh*17.)));float vg=.45+.55*smoothstep(cy-hs.y,cy+hs.y,r2.y);vg*=.75+.35*vn(r2*3.+hsh*50.);ge=lc*lc*on*vg*mix(.62,.36,bm)*(.45+.9*fract(hsh*23.));gm*=1.-on*.7;
    float mc=cols>0.?abs(fract((r2.x+hs.x)/(2.*hs.x)*cols+.5)-.5)/cols*2.*hs.x:9.;float mr=rows>0.?abs(fract((r2.y-cy+hs.y)/(2.*hs.y)*rows+.5)-.5)/rows*2.*hs.y:9.;float mu=1.-smoothstep(.028,.028+a*1.5,min(mc,mr));mu=max(mu,smoothstep(-.075-a,-.075+a,s2));mu*=1.-smoothstep(.12,.5,px)*.8;gc=mix(gc,fr,mu);gm*=1.-mu;gr=mix(gr,.6,mu);ge*=1.-mu;}
   vec3 o=mix(rev,gc,g);c=mix(c,o,in1);gM=gm*g*in1;gR=mix(gR,mix(.9,gr,g),in1);gE+=ge*g*in1;gT*=1.-in1;gB*=1.-in1;}
 }
 return c;}
vec3 roofT(int s,vec3 base){vec3 N=normalize(vWN);vec3 T=normalize(cross(vec3(0,1,0),N)+vec3(1e-4,0,0));vec3 B=cross(N,T);vec2 p=vec2(dot(vWPos,T),dot(vWPos,B));float px=length(fwidth(p))*.7;vec3 c=base;gR=.88;
 if(s==-2){float fd=1.-smoothstep(.05,.22,px);vec2 q=p/vec2(.26,.36);vec2 id=floor(q),f=fract(q);float h=h21(id);c=base*mix(1.,.70+.6*h,fd)*(.86+.28*fbm(p*.5));float pr=sin(f.x*3.14159);c*=mix(1.,.45+.62*pr,fd);c*=mix(1.,mix(.62,1.,smoothstep(0.,.16,f.y)),fd);gT+=(f.x-.5)*1.5*fd;}
 else if(s==-4){float fd=1.-smoothstep(.05,.22,px);vec2 q=p/vec2(.32,.17);q.x+=.5*mod(floor(q.y),2.);c=base*mix(1.,.75+.5*h21(floor(q)),fd)*(.85+.3*fbm(p*.6));c*=mix(1.,mix(.7,1.,smoothstep(0.,.2,fract(q.y))),fd);}
 else if(s==-5){float sm=smoothstep(.05,.02,abs(fract(p.x/.5)-.5)*.5);c=base*(.92+.12*fbm(p*.4))*(1.-.25*sm*(1.-smoothstep(.05,.25,px)));gR=.42;gM=.35;}
 else{vec2 w=vWPos.xz;c=base*(.78+.34*fbm(w*.35))*(.95+.1*vn(w*7.));float sm=smoothstep(.06,.02,abs(fract(w.x/2.4)-.5)*2.4);c*=1.-.10*sm*(1.-smoothstep(.1,.5,px));}
 float wt=uWet;c*=1.-.35*wt;gR=mix(gR,.28,wt*.8);return c;}`;
const FRAG = `{gT=0.;gB=0.;gE=vec3(0.);gR=.9;gM=0.;int s=int(floor(vF.x+.5));vec3 base=vColor.rgb;vec2 p=vU;float px=length(fwidth(p))*.7;vec3 c;
if(s>=0&&s<20){vec3 N=normalize(vWN),T=normalize(cross(vec3(0,1,0),N));vec3 V=normalize(vWPos-cameraPosition);c=facade(p,s,base,vec3(dot(V,T),V.y,dot(V,N)));}
else if(s<=-2)c=roofT(s,base);
else if(s==20){c=brickW(p,base,1.,px)*mix(.7,1.,smoothstep(0.,1.6,vWPos.y-vLift));}
else if(s==28){c=brickW(p,base,1.,px);c=mix(c,STONE,step(.80,fract(vWPos.y/1.22))*.92);}
else if(s==21){c=ashlar(p,base,px)*(.9+.18*fbm(p*.6));}
else if(s==22){c=base*(.88+.2*fbm(p*.5))*(.97+.05*vn(p*12.));}
else if(s==23){c=base*(.82+.3*fbm(p*.4))*(.96+.07*vn(p*vec2(40.,4.)));float j=smoothstep(.03,.012,min(abs(fract(p.x/2.4)-.5)*2.4,abs(fract(p.y/1.2)-.5)*1.2));c*=1.-.18*j*(1.-smoothstep(.03,.15,px));}
else if(s==24){float r=fract(p.y/.16);c=base*(.92+.12*fbm(p))*(1.-.28*smoothstep(.16,.0,r)*(1.-smoothstep(.02,.08,px)));}
else if(s==25){c=base*.6;gE=base*uNight*2.6;gR=.5;}
else if(s==29){c=base*.40;float n_=fbm(p*.8);gE=base*(vG.x>.5?vec3(.55,.52,.45)*(1.+uNight*2.6):(.030+.030*n_+uNight*.62)*vec3(1.,.91,.76));gR=.6;}
else if(s==26){c=vec3(.30,.36,.40);gM=.9;gR=.05;gE=vec3(1.,.74,.42)*uNight*.35*step(.35,h21(floor(p/vec2(3.,3.6))));float mm=min(abs(fract(p.x/1.5)-.5)*1.5,abs(fract(p.y/1.8)-.5)*1.8);float m2=1.-smoothstep(.03,.03+px*1.5,mm);c=mix(c,vec3(.12),m2);gM*=1.-m2;gE*=1.-m2;}
else if(s==27){vec2 q=p/vec2(.52,.8);float h=h21(floor(q));c=base*(.72+.5*h)*mix(.55,1.,smoothstep(.0,.35,fract(q.y)));}
else{c=base*(.9+.16*fbm(vWPos.xz*.5+vWPos.y*.4));gR=.8;}
if(s!=25&&s>-2&&s!=26)c*=1.-.18*uWet;diffuseColor.rgb=c/max(vColor.rgb,vec3(.004));}`;

export function buildingMaterial(lift = 'g') {
  return patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0 }), {
    key: 'bld', lift, vh: VH, vbegin: 'vU=aUV;vF=aF;vG=aG;vWN=normal;', fh: FH, frag: FRAG, rough: 'roughnessFactor=gR;', metal: 'metalnessFactor=gM;', emis: 'totalEmissiveRadiance+=gE;',
    normal: 'if(abs(gT)+abs(gB)>.001){vec3 N=normalize(vWN),T=normalize(cross(vec3(0,1,0),N)+vec3(1e-4,0,0)),B=cross(N,T);normal=normalize((viewMatrix*vec4(normalize(N+T*clamp(gT,-1.2,1.2)*.5+B*clamp(gB,-1.,1.)*.4),0.)).xyz);}',
  });
}
const BR = [0x88523f, 0x935c48, 0x7b4838, 0x9b6550, 0x834d3c], TI = [0xae6a50, 0xa46049, 0xb67657, 0x9d604c], ST = [0xe6d9bd, 0xd9c7a4, 0xe9e2d2, 0xcfc4b2, 0xd8b996, 0xc9ccc4, 0xe4d3c3, 0xbfae98], WD = [0xe8e2d4, 0xc9d1c8, 0xb9a88c, 0xdcd0b8, 0x9fb0b4, 0xd9c9a8, 0xc4b49c, 0xeae6da, 0x8f9c86], SH = [0x4e4a48, 0x5c5048, 0x66584c, 0x474b52, 0x6e5a4c];
const MAP = { rom: [M.rom, 3.9, BR], rom2: [M.rom2, 4.4, BR], mod: [M.mod, 3.2, BR], mod2: [M.mod2, 3.6, BR], goth: [M.goth, 4.6, BR], plast: [M.plast, 3.6, [0xeadbb8, 0xe6d4b0, 0xeddfc2]], deco: [M.deco, 5.2, BR], conc: [M.concw, 3.6, [0xcfc6b4]], park: [M.park, 8.4, BR], slab: [M.slab, 3.9, BR], tow: [M.tow, 3.9, [0xd9c9ae, 0xcdbda4, 0xe2d8c6]], stuc: [M.stuc, 3.5, ST], wood: [M.wood, 3.3, WD], shop: [M.shop, 4.6, ST], indu: [M.indu, 5, [0xb9b4a8, 0xa39c8c, 0xc7c2b6]], trail: [M.wood, 4, [0xd8d4c8]], booth: [M.tow, 2.2, [0xc99a82]], canopy: [M.plain, 4, [0xd8d2c4]] };
const STONE = 0xc4b79c;

export const campusStyle = blds => { for (const b of blds) { if (b.s !== 'stuc' || b.lm) continue; const r = b.p[0], n = r.length / 2; let cx = 0, cz = 0; for (let i = 0; i < r.length; i += 2) { cx += r[i] / 10; cz += r[i + 1] / 10; } cx /= n; cz /= n; if (cx * -.4701 + cz * .8826 > -345 && cz < 246 && cx > -555) b.s = b.c === 'DNI' ? 'mod2' : 'mod'; } };
export function buildCity(blds, skip, mat = buildingMaterial()) {
  const R = rng(1929), cells = new Map(); let count = 0;
  const cell = (x, z) => { const k = Math.floor(x / 230) + ',' + Math.floor(z / 230); if (!cells.has(k)) cells.set(k, new Geo()); return cells.get(k); };
  for (const b of blds) {
    if (b.lm && skip(b)) continue; const pr = b.p.map(r => r.map(v => v / 10)); let cx = 0, cz = 0; for (let i = 0; i < pr[0].length; i += 2) { cx += pr[0][i]; cz += pr[0][i + 1]; } cx /= pr[0].length / 2; cz /= pr[0].length / 2;
    const G = cell(cx, cz), D = MAP[b.s] || MAP.stuc; G.seed = R(); const col = b.k || D[2][Math.floor(R() * D[2].length)], y0 = b.y0 || 0, H = b.h, brick = D[2] === BR; if (b.q !== 'up' && b.s !== 'canopy' && b.s !== 'booth' && !/\.\d+$/.test(b.id)) count++;
    if (b.s === 'canopy') { slab(G, pr, H - .4, H, 0xd8d2c4); const r = outset(pr[0], -.4); G.mat(M.plain, 0x77736a); for (let i = 0; i < r.length; i += 2) { const j = (i + 2) % r.length, L = Math.hypot(r[j] - r[i], r[j + 1] - r[i + 1]), n = Math.max(1, Math.round(L / 6)); for (let k = 0; k < n; k++) { const t = k / n; G.bc(r[i] + (r[j] - r[i]) * t, r[i + 1] + (r[j + 1] - r[i + 1]) * t, .2, .2, 0, H - .4); } } continue; }
    if (b.q !== 'up') for (const r of pr) { // foundation wall down to the real ground
      const s = Math.sign(area2(r)) * (r === pr[0] ? 1 : -1); G.mat(M.conc, brick ? 0xb9ab90 : 0xb3a994); for (let i = 0; i < r.length; i += 2) { const j = (i + 2) % r.length; let a = [r[i], r[i + 1]], c = [r[j], r[j + 1]]; if (s > 0) [a, c] = [c, a]; const lo = Math.min(0, lift(...a) - liftB(...a), lift(...c) - liftB(...c)); if (lo > -.04) continue; G.quad([a[0], lo - .5, a[1]], [c[0], lo - .5, c[1]], [c[0], .001, c[1]], [a[0], .001, a[1]]); }
    }
    const flat = b.r === 'flat', fh = Math.max(2.6, H / Math.max(1, b.f)), par = flat && H > 4 ? .8 : 0;
    for (const r of pr) { const s = Math.sign(area2(r)) * (r === pr[0] ? 1 : -1); for (let i = 0; i < r.length; i += 2) { const j = (i + 2) % r.length; let a = [r[i], r[i + 1]], c = [r[j], r[j + 1]]; if (s > 0) [a, c] = [c, a]; G.mat(D[0], col); const cut = b.portals && b.portals.filter(p => p.ri === pr.indexOf(r) && p.i === i); if (cut && cut.length && y0 < 1) cutWall(G, a, c, y0, H, D[0], b.b || D[1], fh, G.seed, cut); else G.wall(...a, ...c, y0, H, D[0], b.b || D[1], fh, G.seed); } }
    if (flat) {
      const tr = brick || b.s === 'deco' || b.s === 'plast' ? STONE : b.s === 'conc' || b.s === 'park' ? 0xc4baa6 : new C3(col).multiplyScalar(.86).getHex(); if (b.s === 'park' ) deck(G, pr, H, R); else { const T = triangulate(pr); G.mat(M.roof, brick ? 0xa39c8f : [0xaeaaa0, 0x969187, 0xbab6ac][Math.floor(R() * 3)]); const ids = []; for (let i = 0; i < T.v.length; i += 2) ids.push(G.v(T.v[i], H - par, T.v[i + 1], 0, 1, 0)); for (const i of T.i) G.i.push(ids[i]); }
      if (H > 3.4) rim(G, pr[0], H, tr, .22, .5); for (const h of pr.slice(1)) rim(G, h, H, tr, -.2, .4);
      const A = Math.abs(area2(pr[0])); if (A > 150 && b.s !== 'park' && b.s !== 'booth') for (let k = 0, n = Math.min(14, A / 190); k < n; k++) { const xs = pr[0].filter((_, i) => !(i & 1)), zs = pr[0].filter((_, i) => i & 1), x = Math.min(...xs) + R() * (Math.max(...xs) - Math.min(...xs)), z = Math.min(...zs) + R() * (Math.max(...zs) - Math.min(...zs)), w = 1.4 + R() * 2.6, d = 1.2 + R() * 1.8; if ([[-1, -1], [1, -1], [1, 1], [-1, 1]].every(q => inPoly(pr[0], x + q[0] * (w / 2 + .9), z + q[1] * (d / 2 + .9)))) { G.push().at(x, H - par, z, cx > -560 && cz < 260 ? -.4894 : 0); G.mat(M.plain, [0xb8b8b4, 0x9a9c9c, 0xcfcac0][k % 3]).bc(0, 0, w, d, 0, .9 + R() * 1.3); G.pop(); } }
    } else {
      const over = b.ro || .6, or = outset(pr[0], over), tile = b.r === 'tile', V = b.rv, rc = tile ? TI[Math.floor(R() * TI.length)] : SH[Math.floor(R() * SH.length)]; G.mat(tile ? M.tile : M.shingle, rc);
      for (let i = 0; i < b.ri.length; i += 3) { const P = [0, 1, 2].map(k => { const o = b.ri[i + k] * 3; return [V[o] / 10, H + V[o + 2] / 100, V[o + 1] / 10]; }); const e1 = [P[1][0] - P[0][0], P[1][2] - P[0][2]], e2 = [P[2][0] - P[0][0], P[2][2] - P[0][2]]; if (e1[0] * e2[1] - e1[1] * e2[0] > 0) [P[1], P[2]] = [P[2], P[1]]; G.tria(...P); }
      if (b.rc) { const T = triangulate([outset(pr[0], over - b.rc / 100 / b.rk), ...pr.slice(1).map(h => outset(h, over))].slice(0, 1)); G.mat(M.roof, 0xa39c8f); const ids = []; for (let i = 0; i < T.v.length; i += 2) ids.push(G.v(T.v[i], H + b.rc / 100 - .25, T.v[i + 1], 0, 1, 0)); for (const i of T.i) G.i.push(ids[i]); }
      eave(G, or, H, tile ? (brick ? 0xcfc0a2 : 0x8a6a50) : 0xdad4c6); for (const h of pr.slice(1)) eave(G, outset(h, -over), H, 0xcfc0a2);
      const T = triangulate([or, ...pr.slice(1)]); G.mat(M.plain, tile ? 0x9c8468 : 0xb8b0a0); const ids = []; for (let i = 0; i < T.v.length; i += 2) ids.push(G.v(T.v[i], H + .01, T.v[i + 1], 0, -1, 0)); for (let i = 0; i < T.i.length; i += 3) G.i.push(ids[T.i[i]], ids[T.i[i + 2]], ids[T.i[i + 1]]);
    }
  }
  const group = new THREE.Group(); for (const G of cells.values()) if (G.i.length) { const m = new THREE.Mesh(G.build(), mat); m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; group.add(m); }
  return { group, mat, count };
}
function strip(G, r, y0, y1, out) { const s = Math.sign(area2(r)) * out; for (let i = 0; i < r.length; i += 2) { const j = (i + 2) % r.length; s > 0 ? G.quad([r[j], y0, r[j + 1]], [r[i], y0, r[i + 1]], [r[i], y1, r[i + 1]], [r[j], y1, r[j + 1]]) : G.quad([r[i], y0, r[i + 1]], [r[j], y0, r[j + 1]], [r[j], y1, r[j + 1]], [r[i], y1, r[i + 1]]); } }
function ringTop(G, a, b, y, up = 1) { for (let i = 0; i < a.length; i += 2) { const j = (i + 2) % a.length, A = [a[i], y, a[i + 1]], B = [a[j], y, a[j + 1]], C = [b[j], y, b[j + 1]], D = [b[i], y, b[i + 1]], n = (B[0] - A[0]) * (D[2] - A[2]) - (B[2] - A[2]) * (D[0] - A[0]); (n > 0) === (up > 0) ? G.quad(D, C, B, A) : G.quad(A, B, C, D); } }
export function rim(G, r, y, col, o, h) { const a = outset(r, o), b = outset(r, o > 0 ? -.35 : .35); G.mat(M.plain, col); strip(G, a, y - h, y + .04, 1); strip(G, b, y - .9, y + .04, -1); ringTop(G, a, b, y + .04); ringTop(G, a, r, y - h, -1); }
function eave(G, r, y, col) { G.mat(M.plain, col); strip(G, r, y - .2, y + .04, 1); }
function slab(G, pr, y0, y1, col) { const T = triangulate(pr); G.mat(M.plain, col); const a = [], b = []; for (let i = 0; i < T.v.length; i += 2) { a.push(G.v(T.v[i], y1, T.v[i + 1], 0, 1, 0)); b.push(G.v(T.v[i], y0, T.v[i + 1], 0, -1, 0)); } for (let i = 0; i < T.i.length; i += 3) { G.i.push(a[T.i[i]], a[T.i[i + 1]], a[T.i[i + 2]]); G.i.push(b[T.i[i]], b[T.i[i + 2]], b[T.i[i + 1]]); } strip(G, pr[0], y0, y1, 1); }
function deck(G, pr, H, R) { const T = triangulate(pr); G.mat(M.roof, 0x8f8b84); const ids = []; for (let i = 0; i < T.v.length; i += 2) ids.push(G.v(T.v[i], H - 1, T.v[i + 1], 0, 1, 0)); for (const i of T.i) G.i.push(ids[i]);
  const xs = pr[0].filter((_, i) => !(i & 1)), zs = pr[0].filter((_, i) => i & 1), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs), c = Math.cos(-.4894), s = Math.sin(-.4894), CC = [0xd8d8d6, 0x2c2e33, 0x8d9299, 0x7a1f1c, 0x24405f, 0xe9e6de, 0x55595c];
  for (let u = -120; u < 120; u += 2.9) for (let v = -120; v < 120; v += 16.5) for (const q of [-2.7, 2.7]) { if (R() < .45) continue; const x = (x0 + x1) / 2 + u * c + (v + q) * s, z = (z0 + z1) / 2 - u * s + (v + q) * c; if (![[-2.5, -3], [2.5, -3], [2.5, 3], [-2.5, 3]].every(k => inPoly(pr[0], x + k[0], z + k[1]))) continue; G.push().at(x, H - 1, z, -.4894); G.mat(M.plain, CC[Math.floor(R() * 7)]); G.bc(0, 0, 1.8, 4.4, .3, .95); G.bc(0, .2, 1.6, 2.3, .95, 1.45); G.pop(); } }
