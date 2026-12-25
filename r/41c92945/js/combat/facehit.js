// Wounds on people, drawn by the material of the body itself, so they work on any head, coat or level of detail.
// A wound is a place in bind-pose space. The shader paints soaking blood and bruises, swells the skin, and shows the inside of a hole
// by following the view ray to the wall of the hole (no extra mesh, right from every side); a hole burnt through lets you look through.
import * as THREE from 'three';
import {G} from '../core/game.js';import {tex} from '../core/assets.js';import {clamp,rand} from '../core/util.js';
export const NW=16,W={SOAK:1,BRUISE:2,HOLE:3,CRATER:4,SKULL:5,TUNNEL:6,SEAR:7,TORN:8,GASH:9,BAND:10,OFF:11,GONE:12,RUN:13};
export const time={value:0};let nz=null;const noise=()=>nz??={value:tex('gore_noise.png',false,true)};
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),A4=()=>Array.from({length:NW},()=>new THREE.Vector4(0,0,0,0));
export const isBheem=ch=>ch.bheem??/bheem|^player/.test(ch.id);
// A: place, radius · B: direction, kind · C: born, size 2, seed, strength
export function woundUniforms(ch){return{uGA:{value:A4()},uGB:{value:A4()},uGC:{value:A4()},uGN:{value:0},uGS:{value:new THREE.Vector4(ch&&isBheem(ch)?1:0,0,0,0)},uGT:time,uGZ:noise()}}
const COMMON=`
uniform vec4 uGA[${NW}],uGB[${NW}],uGC[${NW}],uGS;uniform int uGN;uniform float uGT;
varying vec3 gwP,gwN,gwD;
`;
const VDEF='#ifdef GW_REST\nattribute vec3 aRest,aRestN;\n#endif\n';
// swelling, a nose knocked sideways, the thickness of a dressing
const VERT=`
#ifdef GW_REST
gwP=aRest;gwN=aRestN;
#else
gwP=position;gwN=normal;
#endif
if(uGN>0){vec3 gd=vec3(0.);for(int i=0;i<${NW};i++){if(i>=uGN)break;float k=uGB[i].w;vec3 dv=gwP-uGA[i].xyz;float d=length(dv);
  if(k==2.){float f=smoothstep(uGA[i].w*1.25,0.,d),g=clamp((uGT-uGC[i].x)*2.5,0.,1.);gd+=(normalize(gwN)*uGC[i].y+uGB[i].xyz)*f*g*uGC[i].w;}
  else if(k==10.){float x=abs(dot(dv,uGB[i].xyz));if(d<uGC[i].y)gd+=normalize(gwN)*.0045*smoothstep(uGA[i].w*1.1,uGA[i].w*.9,x);}
  else if(k==4.||k==5.){float f=smoothstep(uGA[i].w*1.9,uGA[i].w*.9,d);gd-=normalize(gwN)*f*uGA[i].w*.10;}}
 #ifdef USE_SKINNING
 transformed+=mat3(skinMatrix)*gd;
 #else
 transformed+=gd;
 #endif
}`;
const VEND=`
{vec3 q=transpose(mat3(modelViewMatrix))*mvPosition.xyz;
#ifdef USE_SKINNING
q=transpose(mat3(skinMatrix))*q;
#endif
gwD=q;}`;
// red, orange, nearly white: what a burnt edge gives off
export const HEAT='vec3 gwHeat(float h){return vec3(3.6,1.05,.16)*h*h*h+vec3(1.1,.13,.012)*h*h+vec3(2.2,2.,1.5)*smoothstep(.86,1.,h);}\n';
const FDEF=`
uniform sampler2D uGZ;uniform float uGK;vec3 gwE=vec3(0.),gwRN=vec3(0.);float gwK=0.;
vec3 gwz(vec3 p,float s,float l){return textureLod(uGZ,(p.xy+p.z*vec2(.73,.41))*s,l).rgb;}
${HEAT}`;
const FRAG=`
if(uGN>0){vec3 p=gwP;float px=length(fwidth(p));if(px<.06){float lb=log2(max(1e-4,px)*256.);vec3 n1=gwz(p,5.,max(0.,lb+2.32)),n2=gwz(p+.37,23.,max(0.,lb+4.52));vec3 D=normalize(gwD),RN=normalize(gwN);
 bool bh=uGS.x>.5;vec3 deep=bh?vec3(.0088,.0009,.0009):vec3(.0105,.0010,.0010),mid=bh?vec3(.027,.0022,.0021):vec3(.032,.0026,.0024),raw=bh?vec3(.100,.014,.011):vec3(.125,.016,.013);
 vec3 Q=vec3(0.),QN=vec3(0.);float ty=0.,dep=0.,qr=1.,hot=0.,ds=1.,cut=0.;
 for(int i=0;i<${NW};i++){if(i>=uGN)break;vec4 a=uGA[i],b=uGB[i],c=uGC[i];vec3 dv=p-a.xyz;float d=length(dv),k=b.w,ag=uGT-c.x;if(ag<0.)continue;
  if(k==1.){float R=a.w*(.30+.70*(1.-exp(-ag/max(.05,c.y))))*(1.+.40*(1.-exp(-ag*.05)));if(d>R*2.)continue;vec3 e=dv;e.y*=e.y<0.?.66:1.2;float g=length(e)+(n1.g-.5)*R*.75+(n2.r-.5)*R*.22;float w=smoothstep(R,R*.72,g)*c.w,co=smoothstep(R*.75,R*.2,g),wet=exp(-ag*.02);
   diffuseColor.rgb=mix(diffuseColor.rgb,mix(mid,deep,co)*(bh?1.15:2.0)+diffuseColor.rgb*.05*(1.-co),w*.96);roughnessFactor=mix(roughnessFactor,mix(.78,mix(.42,.22,co),wet),w);}
  else if(k==2.){if(uGK<.5||d>a.w*1.6)continue;float w=smoothstep(a.w*1.4,a.w*.15,d+(n1.g-.5)*a.w*.7)*c.w;w*=clamp(ag*.7+.35,0.,1.);vec3 t=mix(bh?vec3(.62,.66,.46):vec3(.92,.46,.42),bh?vec3(.30,.34,.24):vec3(.36,.17,.25),clamp(w*1.35-.15+(n2.b-.5)*.35,0.,1.));diffuseColor.rgb*=mix(vec3(1.),t,min(1.,w*1.15));roughnessFactor=mix(roughnessFactor,.42,w*.4);}
  else if(k==3.){float R=a.w,g=d*(1.+(n2.b-.5)*.35)+(n2.g-.5)*R*.35;if(c.y>0.&&d<c.y){float s=smoothstep(c.y,R,d);float st=smoothstep(.72-.40*s,.80-.34*s,n2.b);diffuseColor.rgb*=1.-.80*st*s-.28*s;}
   if(g>R*2.1)continue;float col=smoothstep(R*2.1,R*1.25,g);diffuseColor.rgb=mix(diffuseColor.rgb,raw*.62,col*.92);roughnessFactor=mix(roughnessFactor,.36,col);float in_=smoothstep(R*1.06,R*.82,g);if(in_>0.){diffuseColor.rgb=mix(diffuseColor.rgb,deep*.45,in_);roughnessFactor=mix(roughnessFactor,.22,in_);}
   float rm=smoothstep(R*1.7,R*1.05,g)*(1.-in_*.8);gwRN+=normalize(dv-RN*dot(dv,RN)+1e-5)*-rm*1.1+RN*(1.-rm);gwK=max(gwK,rm);}
  else if(k==4.||k==5.){float R=a.w,o=R*(1.+(n1.g-.5)*.62+(n2.g-.5)*.30);
   if(d<o*1.55){float w=smoothstep(o*1.55,o*1.02,d+(n2.r-.5)*R*.25);diffuseColor.rgb=mix(diffuseColor.rgb,mix(mid,raw*.7,smoothstep(o*1.2,o,d)),w);roughnessFactor=mix(roughnessFactor,.24,w);}
   if(d<o){float bq=dot(dv,D),q=bq*bq-d*d+o*o;float t=-bq+sqrt(max(0.,q));vec3 q1=p+D*t;float dd=dot(p-q1,RN);if(ty==0.||dd>dep){Q=q1;QN=(a.xyz-q1)/o;dep=max(0.,dd);ty=k;qr=R;ds=clamp((o-d)/max(1e-4,px*1.5),0.,1.);}}}
  else if(k==6.){vec3 A=b.xyz;float z=dot(dv,A),L=c.y;vec3 r=dv-A*z;float rh=length(r),o=a.w*(1.+(n1.g-.5)*.16);if(abs(z)>L+.06||rh>o*2.2)continue;
   float h=exp(-ag*2.6);if(rh>o){float w=smoothstep(o*1.9,o*1.02,rh+(n2.g-.5)*o*.45);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.0085,.0072,.0062),w);roughnessFactor=mix(roughnessFactor,.9,w);gwE+=gwHeat(clamp(h*1.02*smoothstep(o*1.38,o,rh),0.,1.));}
   else{vec3 Dr=D-A*dot(D,A);float aa=dot(Dr,Dr)+1e-6,bb=dot(r,Dr),cc=rh*rh-o*o,t=(-bb+sqrt(max(0.,bb*bb-aa*cc)))/aa;vec3 q1=p+D*t;float zq=dot(q1-a.xyz,A);if(abs(zq)>L)discard;Q=q1;vec3 rr=q1-a.xyz-A*zq;QN=-rr/o;dep=L-abs(zq);ty=6.;qr=L;hot=h;ds=1.;}}
  else if(k==7.||k==8.){float x=abs(dot(dv,b.xyz));if(x>a.w*2.||d>c.y)continue;float w=smoothstep(a.w*1.35,a.w*.25,x+(n1.g-.5)*a.w*.9+(n2.r-.5)*a.w*.45);
   if(k==7.){float h=exp(-ag*2.1);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.0085,.0070,.0060),w);roughnessFactor=mix(roughnessFactor,.88,w);gwE+=gwHeat(clamp(h*smoothstep(a.w*.55,0.,x),0.,1.));}
   else{diffuseColor.rgb=mix(diffuseColor.rgb,mix(mid,deep,smoothstep(a.w*.8,0.,x)),w);roughnessFactor=mix(roughnessFactor,.25,w);}}
  else if(k==9.){float u=dot(dv,b.xyz)/a.w;if(abs(u)>1.1||d>a.w*1.4)continue;float v=length(dv-b.xyz*u*a.w),wd=c.y*max(0.,1.-u*u)*(1.+(n2.g-.5)*.9);float w=smoothstep(wd*2.6+.0012,wd*1.1,v);diffuseColor.rgb=mix(diffuseColor.rgb,raw*.7,w*.8);float in_=smoothstep(wd,wd*.55,v);diffuseColor.rgb=mix(diffuseColor.rgb,deep,in_);roughnessFactor=mix(roughnessFactor,.25,max(in_,w*.7));}
  else if(k==13.){float L=c.y*(1.-exp(-ag*.45)),u=dot(dv,b.xyz);if(u<-.012||u>L+.02)continue;vec3 s=dv-b.xyz*u;vec3 e=normalize(cross(b.xyz,RN)+1e-5);float x=dot(s,e)+sin(u*95.+c.z)*.0022+(n1.g-.5)*.010*smoothstep(0.,.03,u),z=dot(s,RN);if(abs(z)>.05)continue;float wd=a.w*mix(1.25,.62,smoothstep(0.,.03,u))*(1.+.5*smoothstep(L-.012,L-.003,u)),w=smoothstep(wd,wd*.55,abs(x))*smoothstep(-.012,0.,u)*smoothstep(L+.006,L,u)*c.w;
   diffuseColor.rgb=mix(diffuseColor.rgb,mix(mid,deep,.55),w*.94);roughnessFactor=mix(roughnessFactor,mix(.6,.16,exp(-ag*.03)),w);gwRN+=(e*x/wd*.9+RN)*w;gwK=max(gwK,w*.7);}
  else if(k==10.){float x=dot(dv,b.xyz);if(d>c.y||abs(x)>a.w*(1.+(n2.g-.5)*.12))continue;vec3 r=normalize(dv-b.xyz*x);float an=atan(r.x+r.y*.5,r.z);float wr=fract(x/.017+an*.55);float th=.80+.20*sin(x*2600.)*sin(an*700.);diffuseColor.rgb=vec3(.46,.435,.38)*th*(.62+.38*smoothstep(0.,.14,wr))*(.85+.3*n2.b);
   vec3 sp=normalize(vec3(uGC[i].z,0.,1.));float bl=smoothstep(.62,.95,n1.g*.55+c.w*.75-length(vec2(x/a.w,(1.-dot(r,b.xyz.yzx*0.+sp))*1.3))*.42);diffuseColor.rgb=mix(diffuseColor.rgb,mid*1.5,bl*.93);roughnessFactor=.93;gwE*=0.;ty=0.;gwK=0.;}
  else if(k==11.){float x=dot(dv,b.xyz);if(d>c.y)continue;x+=(n1.g-.5)*.030+(n2.g-.5)*.012;if(x>0.)discard;float w=smoothstep(-a.w,-a.w*.15,x);diffuseColor.rgb=mix(diffuseColor.rgb,mix(mid,raw*.6,smoothstep(-.006,0.,x)),w);roughnessFactor=mix(roughnessFactor,.24,w);}
  else if(k==12.){float o=a.w*(1.+(n1.g-.5)*.34+(n2.g-.5)*.16);if(d<o)discard;float w=smoothstep(o+.020,o+.003,d);diffuseColor.rgb=mix(diffuseColor.rgb,mix(mid,raw*.6,smoothstep(o+.006,o,d)),w);roughnessFactor=mix(roughnessFactor,.24,w);}
 }
 if(ty>0.){vec3 m1=gwz(Q*vec3(1.,.55,1.),9.,max(0.,lb+3.17)),m2=gwz(Q.zxy+.2,31.,max(0.,lb+4.95));vec3 fat=bh?vec3(.092,.078,.032):vec3(.175,.088,.040),bone=bh?vec3(.225,.200,.130):vec3(.340,.255,.165),org=bh?vec3(.055,.045,.018):vec3(.085,.020,.017);
  vec3 cc;float ro=.20;float j=(m1.g-.5)*.010;
  if(ty==5.){float q=dep+j*.8;cc=mix(raw,fat*.7,smoothstep(.0015,.0030,q)*smoothstep(.0060,.0045,q));float sk=smoothstep(.0045,.0065,q)*smoothstep(.0145,.0125,q+(m2.b-.5)*.004);cc=mix(cc,bone*(.55+.6*m2.b),sk);float gy=abs(sin((m1.g*3.2+m1.b*.35)*6.283));vec3 br=(bh?vec3(.125,.105,.062):vec3(.215,.092,.074))*(.30+.85*smoothstep(0.,.55,gy));cc=mix(cc,br,smoothstep(.0130,.0155,q));cc=mix(cc,deep*1.4,smoothstep(.50,.72,m1.g+(m2.g-.5)*.4)*.85);}
  else{cc=mix(raw*.8,fat*(.45+.75*m2.b),smoothstep(.0012,.0028,dep+j*.3)*smoothstep(.0100,.0055,dep+j));vec3 mu=raw*(.38+.95*m1.r)*(.6+.8*m2.r);cc=mix(cc,mu,smoothstep(.0050,.0095,dep+j));
   float bq=smoothstep(.60,.655,m1.b*.35+m1.g*.75+(ty==4.?smoothstep(.012,.030,dep)*.10-.05:-.02));cc=mix(cc,bone*(.5+.6*m2.b),bq*smoothstep(.010,.018,dep));cc=mix(cc,org*(.5+.9*m2.g),smoothstep(.034,.055,dep+j*2.)*(1.-bq*.8));
   cc=mix(cc,deep*1.5,smoothstep(.46,.70,m1.g*.6+m2.g*.4)*.88);}
  // it gets darker towards the bottom
  float oc=ty==6.?mix(1.,.30,clamp(dep/.09,0.,1.)):mix(1.,.22,clamp(dep/max(.012,qr),0.,1.));cc*=oc;
  vec3 g3=vec3(m1.r-.5,m1.g-.5,m2.g-.5);QN=normalize(QN+g3*1.5-QN*dot(g3,QN));
  if(ty==6.){float ch=.22+.62*smoothstep(.42,.70,m1.g+(m2.b-.5)*.5);cc=mix(cc,vec3(.0075,.0062,.0052),ch);ro=.62;gwE=gwHeat(clamp(hot*(1.05-.55*clamp(dep/.05,0.,1.)),0.,1.));}
  diffuseColor.rgb=mix(diffuseColor.rgb,cc,ds);roughnessFactor=mix(roughnessFactor,ro,ds);gwRN=QN;gwK=ds;}
}}`;
const FNORM=`
if(gwK>0.){vec3 n0=normalize(gwN),d0=normalize(gwD),v0=normalize(-vViewPosition),n9=normalize(vNormal);vec3 a2=normalize(cross(n0,d0)+1e-5),a3=cross(n0,a2),b2=normalize(cross(n9,v0)+1e-5),b3=cross(n9,b2),g=normalize(gwRN+1e-6);normal=normalize(mix(normal,n9*dot(g,n0)+b2*dot(g,a2)+b3*dot(g,a3),gwK));metalnessFactor*=1.-gwK;}`;
export function woundShader(s,o={}){const u=o.u||{};Object.assign(s.uniforms,u);s.uniforms.uGK={value:o.skin?1:0};const v=(a,b)=>s.vertexShader=s.vertexShader.replace(a,b),f=(a,b)=>s.fragmentShader=s.fragmentShader.replace(a,b);
  v('#include <common>','#include <common>\n'+VDEF+COMMON);v('#include <skinning_vertex>','#include <skinning_vertex>\n'+VERT);v('#include <project_vertex>','#include <project_vertex>\n'+VEND);
  f('#include <common>','#include <common>\n'+COMMON+FDEF);f('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n'+FRAG);f('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n#ifndef FLAT_SHADED\n'+FNORM+'\n#endif');f('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=gwE;');return s}
// the material of a piece that came off: same wounds, its own bind-pose attribute
// u: all uniforms of the person. Materials of js/actors/skin.js make their own copy (m.piece), so colours and hidden parts stay right
export function pieceMaterial(m,u,skin){const ud=m.userData;m.userData={};let c;try{c=m.piece?m.piece(u):m.clone()}finally{m.userData=ud}if(m.piece)return c;c.vertexColors=true;c.defines={...c.defines,GW_REST:1};c.onBeforeCompile=s=>woundShader(s,{u,skin});c.customProgramCacheKey=()=>'gwpiece';return c}
// ---------- places ----------
const m1=new THREE.Matrix4(),m2=new THREE.Matrix4(),v1=V(),v2=V();
export function toRest(ch,bone){const sk=ch.meshes.find(x=>x.isSkinnedMesh&&x.visible)?.skeleton||ch.meshes.find(x=>x.isSkinnedMesh)?.skeleton;if(!sk||!bone)return null;const i=sk.bones.indexOf(bone);if(i<0)return null;return m1.copy(sk.boneInverses[i]).invert().multiply(m2.copy(bone.matrixWorld).invert())}
// o: r, d (world direction), rd (direction in bind space), s2, k, wait, seed
export function wound(ch,p,bone,kind,o={}){const u=ch.u;if(!u?.uGA)return-1;if(typeof bone==='string')bone=ch.b[bone];
  if(o.rest)v1.copy(p);else{const M=toRest(ch,bone);if(!M)return-1;v1.set(p.x,p.y,p.z).applyMatrix4(M);if(o.d)v2.set(o.d.x,o.d.y,o.d.z).transformDirection(M)}if(o.rd)v2.copy(o.rd);else if(!o.d)v2.set(0,0,0);
  const w=ch.gw??={n:0,q:[]};let i=o.slot??-1;if(i<0){if(w.n<NW)i=w.n++;else{let b=1e9;i=0;for(let j=0;j<NW;j++){const k=u.uGB.value[j].w,sc=(k===1?0:k===13?.5:k===2?2:k===3?1:k>=11||k===6||k===10?9:4)*1e4+u.uGC.value[j].x;if(sc<b){b=sc;i=j}}}}
  u.uGA.value[i].set(v1.x,v1.y,v1.z,o.r??.05);u.uGB.value[i].set(v2.x,v2.y,v2.z,kind);u.uGC.value[i].set(time.value+(o.wait||0),o.s2??0,o.seed??Math.random()*6.28,o.k??1);u.uGN.value=Math.max(u.uGN.value,i+1);return i}
export function clearWounds(ch){if(!ch.u?.uGN)return;ch.u.uGN.value=0;ch.gw=null}
// ---------- where things are in a face, read from the mesh once ----------
const FM=new WeakMap();
export function landmarks(ch){const sm=ch.meshes.filter(m=>m.isSkinnedMesh),sk=sm[0]?.skeleton;if(!sk||!ch.b.Head)return null;const hi=sk.bones.indexOf(ch.b.Head),H=V().setFromMatrixPosition(m1.copy(sk.boneInverses[hi]).invert());
  const m=sm.filter(m=>/skin/.test([].concat(m.material)[0].name)).sort((a,b)=>high(b)-high(a))[0]||sm[0],g=m.geometry;if(FM.has(g))return FM.get(g);const Z0=g.attributes._zone,SK=Z0?i=>((Z0.getX(i)+.5)&7)===6:()=>true,P=g.attributes.position,L={H};let top=-9,nz=-9,n=null;for(let i=0;i<P.count;i++){if(!SK(i))continue;const y=P.getY(i),x=P.getX(i),z=P.getZ(i);if(y>top)top=y;if(Math.abs(x-H.x)<.012&&y>H.y&&y<H.y+.11&&z>nz){nz=z;n=V(x,y,z)}}
  const s=clamp((top-H.y)/.215,.8,1.25);L.s=s;L.top=top;L.nose=n||V(H.x,H.y+.055,H.z+.11);const at=(dx,dy)=>{let b=1e9,q=null;const X=L.nose.x+dx*s,Y=L.nose.y+dy*s;for(let i=0;i<P.count;i++){const z=P.getZ(i);if(z<H.z+.015||!SK(i))continue;const e=(P.getX(i)-X)**2+(P.getY(i)-Y)**2-z*.0006;if(e<b){b=e;q=i}}return q===null?L.nose.clone():V(X,Y,P.getZ(q))};
  L.eye_l=at(.032,.036);L.eye_r=at(-.032,.036);L.brow_l=at(.030,.054);L.brow_r=at(-.030,.054);L.cheek_l=at(.044,.004);L.cheek_r=at(-.044,.004);L.lip=at(.010,-.030);L.jaw_l=at(.040,-.045);L.jaw_r=at(-.040,-.045);L.chin=at(0,-.062);L.head=V(H.x,H.y+.105*s,H.z+.012);L.neck=V(H.x,H.y-.05*s,H.z);FM.set(g,L);return L}
const high=m=>{m.geometry.boundingBox||m.geometry.computeBoundingBox();return m.geometry.boundingBox.max.y};
// ---------- fists ----------
const DN=V(0,-1,0);
const st=ch=>ch.face0??={slots:{},v:{},t:0};
const slot=(S,n,ch,p,kind,o)=>{const i=wound(ch,p,null,kind,{...o,rest:true,slot:S.slots[n]});if(i>=0)S.slots[n]=i;return i};
// feature: eye_l eye_r nose lip cheek_* brow_* jaw_*. k: how hard, 0..1. A second blow on the same place makes it worse
export function beat(ch,feature,k=.4,side=1){const L=landmarks(ch);if(!L||!ch.u?.uGA)return 0;const S=st(ch),v=S.v[feature]=Math.min(1,(S.v[feature]||0)+k),p=L[feature],s=L.s;S.t=Math.min(1,S.t+k*.17);if(!p)return v;
  const age=S.slots[feature]!==undefined?-3:0,sd=/_l$/.test(feature)?1:-1;
  if(/eye|brow|cheek/.test(feature)){const eye=/eye/.test(feature);slot(S,feature,ch,p,W.BRUISE,{r:(eye?.023:.026)*s*(1+.35*v),s2:(eye?.0068:.0055)*s,k:.35+.65*v,rd:v2.set(0,eye?-.0008:0,0),wait:age});
    if(v>.55&&!S.slots['cut'+feature]){const q=v1.copy(p);if(eye)q.copy(L['brow_'+feature.slice(-1)]);const Q=q.clone();slot(S,'cut'+feature,ch,Q,W.GASH,{r:.011*s,s2:.0016,rd:V(1,-.25*sd,0).normalize()});slot(S,'run'+feature,ch,Q,W.RUN,{r:.0036,s2:.075*s,rd:V(sd*.18,-1,-.05).normalize(),k:1})}}
  else if(feature==='nose'){slot(S,'nose',ch,p.clone().add(V(0,.012*s,-.010*s)),W.BRUISE,{r:.022*s,s2:.0022*s,k:.4+.6*v,rd:V(side*.0085*(v>.45?1:.2)*s,-.0015*v,-.004*v)});for(const e of[-1,1])if(e===Math.sign(side)||v>.6)slot(S,'nb'+e,ch,p.clone().add(V(e*.0065*s,-.009*s,-.007*s)),W.RUN,{r:.0042+.002*v,s2:(.030+.05*v)*s,rd:V(e*.05,-1,-.10).normalize()})}
  else if(feature==='lip'){slot(S,'lip',ch,p.clone().setX(L.nose.x+side*.011*s),W.BRUISE,{r:.014*s,s2:.0036*s,k:.5+.5*v,rd:V()});if(v>.3){const q=p.clone().setX(L.nose.x+side*.010*s);slot(S,'liph',ch,q,W.GASH,{r:.0062*s,s2:.0017,rd:V(.12,1,0).normalize()});slot(S,'lipr',ch,q,W.RUN,{r:.0036,s2:(.02+.04*v)*s,rd:V(side*.1,-1,-.28).normalize()})}}
  else if(/jaw/.test(feature)){slot(S,feature,ch,p,W.BRUISE,{r:.026*s,s2:.0044*s,k:.3+.6*v,rd:V()})}
  return v}
// a fist on the head: which part of the face it was, from the place or by chance
export function fist(ch,p,dir,dmg=12){const L=landmarks(ch);if(!L)return null;let f=null,side=Math.random()<.5?1:-1;const M=p&&toRest(ch,ch.b.Head);if(M){v1.set(p.x,p.y,p.z).applyMatrix4(M);if(v1.z<L.head.z)return null;if(Math.abs(v1.x-L.H.x)>.012)side=v1.x>L.H.x?1:-1;const S=side>0?'_l':'_r',y=(v1.y-L.nose.y)/L.s,c=Math.abs(v1.x-L.H.x)/L.s,r=Math.random();f=y>.03?(r<.7?'eye'+S:'brow'+S):y<-.022?(r<.55?'lip':'jaw'+S):c<.016||r<.32?'nose':r<.62?'cheek'+S:r<.8?'eye'+S:'lip'}
  else{const S=side>0?'_l':'_r';f=['eye'+S,'nose','lip','cheek'+S,'jaw'+S,'eye'+S][Math.random()*6|0]}
  const k=clamp(dmg/34,.16,.7)*rand(.8,1.2),v=beat(ch,f,k,side);return{f,v,side}}
