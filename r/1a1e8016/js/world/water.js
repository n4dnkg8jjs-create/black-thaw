// The sea, open canal water and holes in the ice. One height function drives both the picture and everything that floats:
// waterAt() evaluates the same waves as the vertex shader plus a small ripple field that swimmers, boats, cars and debris push around.
import * as THREE from 'three';
import {G} from '../core/game.js';import {U} from './materials.js';import * as L from './layout.js';import {clamp,rand,damp} from '../core/util.js';import {LAMPS} from './landmarks.js';
const{SEA,PIERS}=L,V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
export const LEVEL=-2.4,ICE_Y=-1.3,HOLE_Y=-1.36;
// direction x,z · length · height · speed
const W=[[.29,.957,17,.13,1.35],[-.55,.835,9.5,.075,1.9],[.86,.51,5.6,.036,2.5],[.08,.997,41,.24,.8]],CH=.55;
const uSt={value:1};
const amp=z=>{let t=clamp((z-SEA)/90,0,1);t=t*t*(3-2*t);return(.35+t)*uSt.value};
// ---------- ripple field: a small wave tank that follows the player ----------
const FN=96,FC=.4,FS=FN*FC,F={h:new Float32Array(FN*FN),p:new Float32Array(FN*FN),f:new Float32Array(FN*FN),d:new Uint8Array(FN*FN*4),ox:1e6,oz:1e6,on:0,acc:0};
for(let i=0;i<F.d.length;i+=4){F.d[i]=F.d[i+2]=F.d[i+3]=128}
const ftex=new THREE.DataTexture(F.d,FN,FN);ftex.minFilter=ftex.magFilter=THREE.LinearFilter;ftex.needsUpdate=true;
const uFo={value:new THREE.Vector4(1e6,1e6,1/FS,0)};
function field(x,z){if(F.on<=0)return 0;const u=(x-F.ox)/FC-.5,v=(z-F.oz)/FC-.5,i=Math.floor(u),j=Math.floor(v);if(i<1||j<1||i>FN-3||j>FN-3)return 0;const a=u-i,b=v-j,k=j*FN+i,h=F.h;return(h[k]*(1-a)+h[k+1]*a)*(1-b)+(h[k+FN]*(1-a)+h[k+FN+1]*a)*b}
// push the surface down (amt<0) or up over radius r and leave foam behind
export function disturb(x,z,r,amt,foam=0){const u=(x-F.ox)/FC-.5,v=(z-F.oz)/FC-.5,R=Math.max(.8,r/FC),n=Math.ceil(R);if(u<-n||v<-n||u>FN+n||v>FN+n)return;F.on=14;for(let j=Math.max(1,Math.floor(v-n));j<=Math.min(FN-2,v+n);j++)for(let i=Math.max(1,Math.floor(u-n));i<=Math.min(FN-2,u+n);i++){const q=1-Math.hypot(i-u,j-v)/R;if(q<=0)continue;const k=j*FN+i,w=q*q*(3-2*q);F.h[k]=clamp(F.h[k]+amt*w,-.45,.5);if(foam)F.f[k]=Math.min(1.25,F.f[k]+foam*w)}}
function shift(p){const s=FC*8,ox=Math.floor((p.x-FS/2)/s)*s,oz=Math.floor((p.z-FS/2)/s)*s;if(ox===F.ox&&oz===F.oz)return;const dx=Math.round((ox-F.ox)/FC),dz=Math.round((oz-F.oz)/FC);for(const k of['h','p','f']){const a=F[k];if(Math.abs(dx)>=FN||Math.abs(dz)>=FN||F.on<=0){a.fill(0);continue}const b=a.slice();a.fill(0);for(let j=0;j<FN;j++){const q=j+dz;if(q<0||q>=FN)continue;for(let i=0;i<FN;i++){const w=i+dx;if(w>=0&&w<FN)a[j*FN+i]=b[q*FN+w]}}}F.ox=ox;F.oz=oz;uFo.value.x=ox;uFo.value.y=oz}
function simulate(){const{h,p,f,d}=F,n=FN;for(let j=1;j<n-1;j++){for(let k=j*n+1,e=j*n+n-1;k<e;k++){const l=h[k-1]+h[k+1]+h[k-n]+h[k+n]-4*h[k];p[k]=(h[k]+(h[k]-p[k])*.985+l*.17)*.9965}}F.h=p;F.p=h;const H=F.h;for(let j=1;j<n-1;j++){const e=Math.min(1,Math.min(j,n-1-j)/6);for(let i=1;i<n-1;i++){const k=j*n+i,o=k*4,ed=e*Math.min(1,Math.min(i,n-1-i)/6);H[k]*=ed<1?.9+.1*ed:1;f[k]=f[k]*.986+(f[k-1]+f[k+1]+f[k-n]+f[k+n]-4*f[k])*.035;d[o]=128+clamp(H[k]*ed*255,-127,127);d[o+1]=Math.min(255,f[k]*ed*200);d[o+2]=128+clamp((H[k+1]-H[k-1])*160,-127,127);d[o+3]=128+clamp((H[k+n]-H[k-n])*160,-127,127)}}ftex.needsUpdate=true}
// ---------- the one height function ----------
const holes=[],open=[];
const inPier=(x,z,m=0)=>PIERS.some(p=>x>p.x0-m&&x<p.x1+m&&z<p.z1+m&&z>p.z0-m);
function wave(x,z,A,flat=1){let px=x,pz=z,t=G.time;for(let k=0;k<3;k++){let hx=0,hz=0;for(const w of W){const c=w[3]*A*CH*Math.cos(6.2832/w[2]*(w[0]*px+w[1]*pz)+t*w[4]);hx+=w[0]*c;hz+=w[1]*c}px=x-hx*flat;pz=z-hz*flat}let y=0;for(const w of W)y+=w[3]*A*Math.sin(6.2832/w[2]*(w[0]*px+w[1]*pz)+t*w[4]);return y}
/** surface of the water as drawn at x,z → {y, depth, flow:{x,z}} or null when there is no open water there */
export function waterAt(x,z){if(G.inside)return null;if(z>SEA-.6){const y=LEVEL+wave(x,z,amp(z))+field(x,z);return{y,depth:Math.max(.1,y-L.heightAt(x,z)),flow:{x:.22*Math.sin(x*.011+G.time*.05),z:-.12}}}
  for(const h of holes)if(h.k>.3&&(x-h.x)**2+(z-h.z)**2<(h.r*.94)**2)return{y:HOLE_Y+field(x,z)+.015*Math.sin(G.time*1.9+x),depth:3.6,flow:{x:0,z:0}};
  for(const o of open)if(x>o.x0&&x<o.x1&&z>o.z0&&z<o.z1){const y=o.y+wave(x,z,.12*.35)+field(x,z);return{y,depth:Math.max(.1,y-L.heightAt(x,z)),flow:{x:0,z:.15}}}
  return null}
// ---------- material ----------
function ripples(){const S=256,c=document.createElement('canvas');c.width=c.height=S;const x=c.getContext('2d'),d=x.createImageData(S,S),q=[];let r=11;const R=()=>(r=(r*16807)%2147483647)/2147483647;for(let i=0;i<34;i++){const f=2+Math.floor(R()*R()*17),a=R()*6.283,kx=Math.round(Math.cos(a)*f),ky=Math.round(Math.sin(a)*f);if(kx||ky)q.push([kx,ky,R()*6.283,1/(1.5+Math.hypot(kx,ky))])}
  const H=new Float32Array(S*S);for(let j=0;j<S;j++)for(let i=0;i<S;i++){let h=0;for(const[a,b,p,m]of q){const s=Math.sin((a*i+b*j)/S*6.283+p);h+=(1-Math.abs(s))*m}H[j*S+i]=h}
  const h=(i,j)=>H[((j+S)%S)*S+(i+S)%S];for(let j=0;j<S;j++)for(let i=0;i<S;i++){const nx=(h(i-1,j)-h(i+1,j))*3.4,ny=(h(i,j-1)-h(i,j+1))*3.4,l=Math.hypot(nx,ny,1),k=(j*S+i)*4;d.data[k]=(nx/l*.5+.5)*255;d.data[k+1]=(ny/l*.5+.5)*255;d.data[k+2]=(1/l*.5+.5)*255;d.data[k+3]=255}x.putImageData(d,0,0);const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;return t}
const g1=v=>v.toFixed(4);
// each wave fades out where the mesh is too coarse to carry it
const WAVES=`uniform float uT,uSt;
 vec3 wv(vec2 p,vec2 d,float L,float A,float s,float c){float f=6.2832/L*dot(d,p)+uT*s;A*=1.-smoothstep(L*.18,L*.42,c);return vec3(d.x*A*${g1(CH)}*cos(f),A*sin(f),d.y*A*${g1(CH)}*cos(f));}
 vec3 sea(vec2 p,float a,float c){return a*(${W.map(w=>`wv(p,vec2(${w[0].toFixed(3)},${w[1].toFixed(3)}),${g1(w[2])},${g1(w[3])},${g1(w[4])},c)`).join('+')});}
 float seaAmp(float z){return(.35+smoothstep(0.,90.,z-${g1(SEA)}))*uSt;}`;
// lamps that move, on boats or in a hand: {x,y,z,w}. They come before the street lamps
export const glints=[];let shown=[];
const lampU=[0,1,2,3,4,5].map(()=>new THREE.Vector4(0,-99,0,0)),uTex={value:null};
export function waterMaterial(o={}){const m=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.13,metalness:.02,normalMap:uTex.value??=ripples(),normalScale:new THREE.Vector2(.5,.5),side:THREE.DoubleSide});m.defines.GLINTS='';/* water is meant to glitter */const piers=PIERS.map(p=>new THREE.Vector4(p.x0,p.z0,p.x1,p.z1));while(piers.length<4)piers.push(new THREE.Vector4(9e3,9e3,9e3,9e3));const D=o.disc?1:0;
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,{uT:U.time,uSt,uPier:{value:piers.slice(0,4)},uAmp:{value:o.amp??1},uShore:{value:o.shore??SEA},uIce:{value:o.ice??.5},uF:{value:ftex},uFo,uDim:U.dim,uLamp:{value:lampU},uC:o.center||{value:new THREE.Vector3()}});
   s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>
 uniform float uAmp,uShore;uniform sampler2D uF;uniform vec4 uFo;uniform vec3 uC;varying vec3 vW;varying float vCrest,vEdge;`+WAVES)
   .replace('#include <beginnormal_vertex>',D?`vec3 wp0=(modelMatrix*vec4(position,1.)).xyz;vEdge=uv.x;vec3 w0=vec3(0.,texture2D(uF,(wp0.xz-uFo.xy)*uFo.z).r-128./255.,0.)*uFo.w;w0.y*=1.-smoothstep(.8,1.,uv.x);vec3 objectNormal=vec3(0.,1.,0.);`
    :`vec3 wp0=vec3(position.x+uC.x,uC.y,max(position.z+uC.z,uShore-2.));vEdge=0.;float cl=position.y,am=uAmp*seaAmp(wp0.z);vec3 w0=sea(wp0.xz,am,cl),wx=sea(wp0.xz+vec2(.6,0.),am,cl),wz=sea(wp0.xz+vec2(0.,.6),am,cl);vec3 objectNormal=normalize(cross(vec3(0.,wz.y-w0.y,.6),vec3(.6,wx.y-w0.y,0.)));{vec2 fu=(wp0.xz+w0.xz-uFo.xy)*uFo.z;if(uFo.w>.5&&fu.x>0.&&fu.y>0.&&fu.x<1.&&fu.y<1.)w0.y+=texture2D(uF,fu).r-128./255.;}`)
   .replace('#include <begin_vertex>',D?'vec3 transformed=position+w0;vCrest=0.;vW=wp0+w0;':'vec3 transformed=wp0+w0;vCrest=w0.y/max(.05,.4*am);vW=transformed;');
   s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
 uniform float uDim;uniform vec4 uPier[4],uLamp[6],uFo;uniform float uShore,uIce,uT;uniform sampler2D uF;varying vec3 vW;varying float vCrest,vEdge;
 float hs(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+1.),f.x),f.y);}
 float cell(vec2 p){vec2 i=floor(p),f=fract(p);float a=9.,b=9.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=vec2(x,y),o=vec2(hs(i+g),hs(i+g+7.7));o=.5+.4*sin(uT*.35+6.28*o);float d=length(g+o-f);if(d<a){b=a;a=d;}else b=min(b,d);}return b-a;}
 vec4 fld(vec2 p){vec2 u=(p-uFo.xy)*uFo.z;if(uFo.w<.5||u.x<0.||u.y<0.||u.x>1.||u.y>1.)return vec4(0.);vec4 t=texture2D(uF,u);return vec4(t.r-128./255.,t.g,(t.ba-128./255.));}`)
   .replace('#include <normal_fragment_maps>',`{vec2 q=vW.xz;float dv=length(vW-cameraPosition);vec3 a=texture2D(normalMap,q*.085+vec2(uT*.012,uT*.02)).xyz*2.-1.,b=texture2D(normalMap,q.yx*.23+vec2(-uT*.03,uT*.017)).xyz*2.-1.,c=texture2D(normalMap,q*.021+vec2(-uT*.004,uT*.006)).xyz*2.-1.;vec2 r=(a.xy*.33+b.xy*.2*smoothstep(90.,10.,dv)+c.xy*.3)*mix(1.,.35,smoothstep(40.,420.,dv))${D?'*.45':''};r-=fl.zw*3.2;normal=normalize((viewMatrix*vec4(r.x,0.,r.y,0.)).xyz*(1.-foamA*.5)+normal);
   vec3 vd=normalize(vW-cameraPosition),wn=normalize((vec4(normal,0.)*viewMatrix).xyz);wn=normalize(vec3(wn.x*1.5,wn.y,wn.z*1.5));vec3 rf=reflect(vd,wn);rf.y=abs(rf.y);float fr=.03+.97*pow(1.-max(dot(-vd,wn),0.),5.);
   for(int i=0;i<6;i++){vec3 tl=uLamp[i].xyz-vW;float ds=length(tl);float k=max(dot(tl/ds,rf),0.);lampG+=uLamp[i].w*(pow(k,420.)*3.+pow(k,60.)*.12)*fr*smoothstep(150.,30.,ds);}}`)
   .replace('#include <roughnessmap_fragment>',`float roughnessFactor=roughness;float foamA=0.,lampG=0.;vec4 fl=fld(vW.xz);{vec2 q=vW.xz;float e=q.y-uShore;for(int i=0;i<4;i++){vec2 c=.5*(uPier[i].xy+uPier[i].zw),h=.5*(uPier[i].zw-uPier[i].xy);vec2 d=abs(q-c)-h;e=min(e,length(max(d,0.))+min(max(d.x,d.y),0.));}
   float near=smoothstep(170.,50.,length(vW-cameraPosition));
   float lap=e+sin(uT*.9+ns(q*.12)*7.)*.55+ns(q*.7+uT*.15)*1.3;float net=near>0.?cell(q*.55+vec2(0.,uT*.12)):.2;
   // laps along stone: a bright broken edge that breathes, then a lace of foam behind it
   float line=smoothstep(2.6,.3,lap);foamA=line*smoothstep(.34,.05,net-.22*line);foamA=max(foamA,smoothstep(.85,.35,lap)*.8*step(-3.,e));
   foamA=max(foamA,smoothstep(.72,1.02,vCrest)*smoothstep(.55,.8,ns(q*.6+uT*.2))*.6);
   // foam stirred up by bodies: solid where it is thick, lace as it dies
   float st=fl.y*1.25;foamA=max(foamA,smoothstep(.08,.9,st)*smoothstep(.02,.3,st*1.1-net*.9+.16*ns(q*3.1)));
   float far=smoothstep(0.,150.,e);vec3 deep=mix(vec3(.022,.060,.070),vec3(.010,.026,.040),far),thin=vec3(.060,.150,.148);
   float up=smoothstep(-.35,1.,vCrest)+fl.x*2.4;vec3 col=mix(deep,thin,clamp(up*.42+.30*smoothstep(12.,0.,e),0.,1.));
   // light that comes through the thin top of a wave when you look towards it
   vec3 vd=normalize(vW-cameraPosition);col+=vec3(.020,.075,.070)*clamp(up,0.,1.)*pow(1.-abs(vd.y),3.)*near;
   float sl=smoothstep(.56,.68,ns(q*.055+3.)*.7+ns(q*.21)*.3)*smoothstep(80.,4.,e)*uIce*(1.-smoothstep(.1,.5,fl.y));float pc=near>0.?cell(q*.42+11.):.2;float pan=smoothstep(.05,.13,pc);col=mix(col,vec3(.46,.53,.57)*(.8+.3*ns(q*1.3)),sl*pan*.85);roughnessFactor=mix(roughnessFactor,.55,sl*pan);foamA=max(foamA,sl*(1.-pan)*.12);
   ${D?'foamA=max(foamA,smoothstep(.80,.97,vEdge+.10*ns(q*2.3)-.05)*.75);col*=.75;':''}
   col=mix(col,vec3(.70,.78,.81),clamp(foamA,0.,1.)*.88);diffuseColor.rgb=col;roughnessFactor=mix(roughnessFactor,.8,foamA);}`)
   // the picture of the sky that the water mirrors has street lamps in it: without power they go out as well
   .replace('#include <lights_fragment_maps>','#include <lights_fragment_maps>\nradiance*=1.-.96*uDim;')
   // the lamp streaks need the bent normal, so add them once it is known
   .replace('#include <lights_physical_fragment>','totalEmissiveRadiance+=vec3(1.,.72,.42)*lampG*(1.-foamA*.6);\n#include <lights_physical_fragment>')};
  m.customProgramCacheKey=()=>'water3'+D;return m}
// one grid that travels with the camera: fine cells in the middle, wider and wider outwards, never a seam
function grid(){const S=[];const N0=26,c=.8,N1=30,g=1.185;let x=0,s=c;S.push([0,c]);for(let i=1;i<=N0;i++){x+=c;S.push([x,c])}for(let i=0;i<N1;i++){s*=g;x+=s;S.push([x,s])}const A=[...S.slice(1).reverse().map(a=>[-a[0],a[1]]),...S],n=A.length,P=new Float32Array(n*n*3),I=[];for(let j=0;j<n;j++)for(let i=0;i<n;i++){const k=(j*n+i)*3;P[k]=A[i][0];P[k+1]=Math.max(A[i][1],A[j][1]);P[k+2]=A[j][0]}for(let j=0;j<n-1;j++)for(let i=0;i<n-1;i++){const a=j*n+i;I.push(a,a+n,a+1,a+1,a+n,a+n+1)}const q=new THREE.BufferGeometry();q.setAttribute('position',new THREE.BufferAttribute(P,3));q.setAttribute('normal',new THREE.BufferAttribute(new Float32Array(P.length).map((_,i)=>i%3===1?1:0),3));q.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(n*n*2),2));q.setIndex(I);return q}
function sheet(x0,x1,z0,z1,nx,nz){const P=[],I=[];for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++)P.push(x0+(x1-x0)*i/nx,1,z0+(z1-z0)*j/nz);for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const a=j*(nx+1)+i;I.push(a,a+nx+1,a+1,a+1,a+nx+1,a+nx+2)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(P.map((_,i)=>i%3===1?1:0),3));g.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(P.length/3*2),2));g.setIndex(I);return g}
// ---------- ice plates: the shader rides them on the swell, the CPU only moves those somebody pushes ----------
const PL={n:0,L:[],im:null,at:new Map(),t:0};
const hsh=(i,j,k)=>{const s=Math.sin(i*127.1+j*311.7+k*74.7)*43758.5453;return s-Math.floor(s)};
function plateGeo(){const g=[],C=[],n=8,put=(a,b,c,k)=>{g.push(...a,...b,...c);for(let i=0;i<3;i++)C.push(...k)};const R=[],ang=i=>i/n*6.283;for(let i=0;i<n;i++)R.push(.8+.28*hsh(i,3,1));const p=(i,r,y)=>{i%=n;return[Math.cos(ang(i))*R[i]*r,y,-Math.sin(ang(i))*R[i]*r]};const side=[.40,.58,.64],rim=[.62,.74,.79],top=[.72,.77,.82],mid=[.80,.84,.88];
  for(let i=0;i<n;i++){const j=i+1;put(p(i,.96,-.16),p(j,.96,-.16),p(j,1,.07),side);put(p(i,.96,-.16),p(j,1,.07),p(i,1,.07),side);put(p(i,1,.07),p(j,1,.07),p(j,.86,.12),rim);put(p(i,1,.07),p(j,.86,.12),p(i,.86,.12),rim);put(p(i,.86,.12),p(j,.86,.12),p(j,.5,.19),top);put(p(i,.86,.12),p(j,.5,.19),p(i,.5,.19),top);put(p(i,.5,.19),p(j,.5,.19),[.05,.2,0],mid)}
  const q=new THREE.BufferGeometry();q.setAttribute('position',new THREE.Float32BufferAttribute(g,3));q.setAttribute('color',new THREE.Float32BufferAttribute(C,3));q.computeVertexNormals();return q}
function buildPlates(parent){const n=PL.n=G.settings.quality==='low'?70:130,g=plateGeo(),m=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.5});m.onBeforeCompile=s=>{Object.assign(s.uniforms,{uT:U.time,uSt,uF:{value:ftex},uFo});s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform sampler2D uF;uniform vec4 uFo;'+WAVES).replace('#include <begin_vertex>',`vec3 transformed=position;`).replace('#include <project_vertex>',`vec4 mvPosition=instanceMatrix*vec4(transformed,1.);{vec3 o=instanceMatrix[3].xyz;if(o.z>${g1(SEA-1)}){float am=seaAmp(o.z);vec3 a=sea(o.xz,am,.8),b=sea(o.xz+vec2(1.2,0.),am,.8),c=sea(o.xz+vec2(0.,1.2),am,.8);vec2 d=mvPosition.xz-o.xz;mvPosition.xyz+=vec3(0.,a.y+(b.y-a.y)/1.2*d.x+(c.y-a.y)/1.2*d.y,0.);}vec2 fu=(o.xz-uFo.xy)*uFo.z;if(uFo.w>.5&&fu.x>.02&&fu.y>.02&&fu.x<.98&&fu.y<.98){vec4 t=texture2D(uF,fu);mvPosition.y+=(t.r-128./255.)*.9+(t.b-128./255.)*(mvPosition.x-o.x)*1.6+(t.a-128./255.)*(mvPosition.z-o.z)*1.6;}}mvPosition=modelViewMatrix*mvPosition;gl_Position=projectionMatrix*mvPosition;`)};m.customProgramCacheKey=()=>'plate';
  const im=PL.im=new THREE.InstancedMesh(g,m,n);im.frustumCulled=false;im.receiveShadow=true;im.renderOrder=1;parent.add(im);for(let i=0;i<n;i++)PL.L.push({i,on:0,k:0,x:0,z:0,y:LEVEL,vx:0,vz:0,a:0,va:0,s:1,q:1,key:null,h:null});const M=new THREE.Matrix4().makeScale(0,0,0);for(let i=0;i<n;i++)im.setMatrixAt(i,M)}
const PC=5.2;function rehome(p){const c0=Math.floor(p.x/PC),r=13,z0=Math.max(SEA+1,p.z-60),j0=Math.floor(z0/PC),want=[];if(p.z>SEA-60)for(let j=j0;j<j0+20;j++)for(let i=c0-r;i<=c0+r;i++){const x=(i+.2+.6*hsh(i,j,1))*PC,z=(j+.2+.6*hsh(i,j,2))*PC,e=z-SEA,pr=PIERS.reduce((a,q)=>Math.min(a,Math.max(q.x0-x,x-q.x1,z-q.z1)),99);if(e<1.4||pr<1.4)continue;const d=Math.hypot(x-p.x,z-p.z),dens=.62*Math.exp(-Math.min(e,pr*1.6)/26)+.05;if(d>66||hsh(i,j,3)>dens)continue;want.push([d,i+','+j,x,z,i,j])}
  want.sort((a,b)=>a[0]-b[0]);want.length=Math.min(want.length,PL.n-16);const keep=new Set(want.map(w=>w[1]));for(const q of PL.L)if(q.on&&!q.h&&!keep.has(q.key)&&Math.hypot(q.x-p.x,q.z-p.z)>58){q.on=0;PL.at.delete(q.key)}for(const w of want){if(PL.at.has(w[1]))continue;const q=PL.L.find(a=>!a.on&&a.k<=.01);if(!q)break;PL.at.set(w[1],q);Object.assign(q,{on:1,key:w[1],x:w[2],z:w[3],y:LEVEL,vx:0,vz:0,a:hsh(w[4],w[5],4)*6.28,va:0,s:.55+1.5*hsh(w[4],w[5],5)**2,q:.7+.5*hsh(w[4],w[5],6),h:null})}}
const PM=new THREE.Matrix4(),PQ=new THREE.Quaternion(),PP=V(),PS=V(),YY=V(0,1,0);
function plates(dt,bodies){if(!PL.im)return;let any=false;for(const q of PL.L){const k=damp(q.k,q.on,2.5,dt),mv=q.vx||q.vz||q.va;if(Math.abs(k-q.k)<1e-4&&!mv&&!bodies.length&&!q.dirty){if(!q.on&&q.k<.01)q.k=0;continue}q.k=q.on||k>.01?k:0;if(q.k>0){for(const b of bodies){const dx=q.x-b.x,dz=q.z-b.z,r=b.r+q.s*.85,d=Math.hypot(dx,dz);if(d>r||d<1e-3)continue;const f=(r-d)*7*dt;q.vx+=dx/d*f*1.6+b.vx*dt*1.4;q.vz+=dz/d*f*1.6+b.vz*dt*1.4;q.va+=(dx*b.vz-dz*b.vx)*dt*.5}const fr=Math.exp(-.7*dt);q.vx*=fr;q.vz*=fr;q.va*=fr;if(Math.abs(q.vx)+Math.abs(q.vz)+Math.abs(q.va)<.01)q.vx=q.vz=q.va=0;q.x+=q.vx*dt;q.z+=q.vz*dt;q.a+=q.va*dt;if(q.h){const h=q.h,d=Math.hypot(q.x-h.x,q.z-h.z),m=h.r-.45*q.s;if(d>m){q.x=h.x+(q.x-h.x)/d*m;q.z=h.z+(q.z-h.z)/d*m;q.vx*=-.2;q.vz*=-.2}}else if(q.z<SEA+.9*q.s)q.z=SEA+.9*q.s;else if(inPier(q.x,q.z,q.s*.6)){q.vx*=-.4;q.vz*=-.4;const p=PIERS.find(p=>q.x>p.x0-3&&q.x<p.x1+3);if(p)q.x+=(q.x>(p.x0+p.x1)/2?1:-1)*dt*2}}
    q.dirty=false;any=true;PM.compose(PP.set(q.x,q.y,q.z),PQ.setFromAxisAngle(YY,q.a),PS.set(q.s*q.k,Math.min(1.4,.7+q.s*.35)*q.k,q.s*q.q*q.k));PL.im.setMatrixAt(q.i,PM)}if(any)PL.im.instanceMatrix.needsUpdate=true}
// ---------- holes in the canal ice ----------
let iceC;const canalX=()=>L.lineAt(L.CANAL);
// Cars that have broken the ice stop colliding with it (membership bit 128); everybody else keeps walking on it.
export const THROUGH=128;
function iceCollider(){if(iceC!==undefined)return iceC;iceC=null;const h=G.phys.ray({x:canalX(),y:-.9,z:300.5},{x:0,y:-1,z:0},1.2,1);if(h&&Math.abs(h.y-ICE_Y)<.12){iceC=h.c;iceC.setCollisionGroups((1<<16)|(0xffff&~THROUGH))}return iceC}
export const onIce=(x,z)=>Math.abs(x-canalX())<6.7&&z>-298&&z<428;
export function breakIce(x,z,r=3,yaw=0){if(!onIce(x,z)||!iceCollider())return null;const cx=canalX();x=clamp(x,cx-6.6+Math.min(r,5),cx+6.6-Math.min(r,5));for(const h of holes)if(Math.hypot(h.x-x,h.z-z)<h.r*.75){h.want=Math.min(5.4,Math.max(h.want,r));h.age=0;return h}
  while(holes.length>=3){const h=holes.shift();h.dispose()}
  const N=34,P=[0,0,0],uv=[0,0],I=[],rs=[];let q=1;const sd=Math.random()*99;for(let i=0;i<N;i++){const a=i/N*6.283;q=.88+.12*Math.sin(a*3+sd)+.09*(i%2)+.10*Math.sin(a*7+sd*2);rs.push(q)}for(const k of[.55,1])for(let i=0;i<N;i++){const a=i/N*6.283;P.push(Math.cos(a)*rs[i]*k,0,-Math.sin(a)*rs[i]*k);uv.push(k,0)}for(let i=0;i<N;i++){const j=(i+1)%N;I.push(0,1+i,1+j,1+i,1+N+i,1+N+j,1+i,1+N+j,1+j)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(P.map((_,i)=>i%3===1?1:0),3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(I);
  const m=new THREE.Mesh(g,G.water.disc??=waterMaterial({disc:1,shore:-9e3,ice:0}));m.position.set(x,ICE_Y+.105,z);m.renderOrder=1;m.receiveShadow=true;G.scene.add(m);
  // tilted slabs of ice around the edge
  const E=[],C=[],put=(a,b,c,k)=>{E.push(...a,...b,...c);for(let i=0;i<3;i++)C.push(...k)};for(let i=0;i<N;i+=1){const a0=i/N*6.283,a1=(i+.92)/N*6.283,ro=1.10+.22*hsh(i,sd,2),t=.05+.17*hsh(i,sd,3),j=(i+1)%N,A=(a,r,y)=>[Math.cos(a)*r,y,-Math.sin(a)*r],r0=rs[i]*.97,r1=rs[j]*.97,s=.9+.12*hsh(i,sd,5),top=[.76*s,.82*s,.86*s],sid=[.36,.56,.63];put(A(a0,r0,t),A(a1,r1,t*.8),A(a1,ro,.012),top);put(A(a0,r0,t),A(a1,ro,.012),A(a0,ro,.012),top);put(A(a0,r0,-.05),A(a1,r1,-.05),A(a1,r1,t*.8),sid);put(A(a0,r0,-.05),A(a1,r1,t*.8),A(a0,r0,t),sid);put(A(a0,ro,.012),A(a0,r0,-.05),A(a0,r0,t),sid);put(A(a1,ro,.012),A(a1,r1,t*.8),A(a1,r1,-.05),sid)}
  const eg=new THREE.BufferGeometry();eg.setAttribute('position',new THREE.Float32BufferAttribute(E,3));eg.setAttribute('color',new THREE.Float32BufferAttribute(C,3));eg.computeVertexNormals();const rim=new THREE.Mesh(eg,G.water.rim??=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.42,side:THREE.DoubleSide}));rim.position.set(x,ICE_Y+.06,z);rim.receiveShadow=true;G.scene.add(rim);
  const h={x,z,r:.4,want:r,k:0,age:0,m,rim,dispose(){G.scene.remove(m,rim);g.dispose();eg.dispose();for(const p of PL.L)if(p.h===h){p.on=0;p.h=null;p.dirty=true}}};holes.push(h);let n=0;for(const p of PL.L)if(!p.on&&p.k<.02&&n<12){const a=Math.random()*6.283,d=Math.sqrt(Math.random())*r*.9,v=rand(.3,1.6);Object.assign(p,{on:1,k:.5,key:null,h,x:x+Math.cos(a)*d,z:z+Math.sin(a)*d,y:ICE_Y+.07,vx:Math.cos(a)*v,vz:Math.sin(a)*v,a:rand(0,6),va:rand(-2,2),s:rand(.28,.85),q:rand(.6,1.1),dirty:true});n++}
  G.audio.play('ice_crack',{pos:{x,y:ICE_Y,z},rate:.62});G.audio.play('ice_crack',{pos:{x,y:ICE_Y,z},rate:.9});G.bus.emit('iceBreak',h);return h}
// ---------- splashes ----------
/** size ~0.3 hand, 1 person, 3 car. vy = speed downwards */
export function splash(x,z,size=1,vy=4){const w=waterAt(x,z);if(!w)return;const y=w.y,fx=G.fx,q=G.settings.quality==='low'?.55:1,E=clamp(vy/6,.25,1.8);disturb(x,z,.5+size*.75,-.16*size*E,.9*Math.min(1.3,size*E));if(size>1.2)for(let i=0;i<8;i++){const a=i*.785;disturb(x+Math.cos(a)*size*.8,z+Math.sin(a)*size*.8,.6,.12*E,.7)}
  const day=.35+.65*G.weather.day,c=0xdce8ee,n=Math.ceil((9+24*size)*q);for(let i=0;i<n;i++){const a=Math.random()*6.283,r=size*rand(.25,.75),u=rand(.35,1)*E*(1.6+size*1.4);fx.p(x+Math.cos(a)*r,y+.05,z+Math.sin(a)*r,Math.cos(a)*u*.5,u*rand(.8,2.1),Math.sin(a)*u*.5,rand(.7,1.35),rand(.02,.05)+.018*size*Math.random(),.015,c,.9,1,11,.25)}
  for(let i=0,m=Math.ceil((4+5*size)*q);i<m;i++){const a=i/m*6.283+rand(-.2,.2),r=size*rand(.3,.7),u=E*(1+size*.85)*rand(.7,1.2);fx.p(x+Math.cos(a)*r,y+.02,z+Math.sin(a)*r,Math.cos(a)*u*.5,u*rand(.9,1.9),Math.sin(a)*u*.35,rand(.45,.8),.16*size,.95*size,c,.34,3,9.5,.4)}
  for(let i=0,m=Math.ceil(3*size*q);i<m;i++)fx.p(x+rand(-1,1)*size*.6,y+.3,z+rand(-1,1)*size*.6,rand(-.5,.5),rand(.4,1),rand(-.5,.5),rand(1.4,2.4),.5*size,1.7*size,0xc6d2da,.22,0,.2,.6);
  G.audio.play(size>2?'plunge':size>.7?'impact_water':'step_water',{pos:{x,y,z},vol:clamp(.3+size*E*.3,.2,1)})}
// ---------- build and update ----------
let S=null,seaBox=null;const fr=new THREE.Frustum(),pm=new THREE.Matrix4(),bodies=[];
export function buildWater(parent,op=[]){const m=waterMaterial();const s=S=new THREE.Mesh(grid(),m);s.frustumCulled=false;s.receiveShadow=true;s.renderOrder=1;/* after everything solid: an open boat keeps it out with a lid that only it can see */parent.add(s);G.sea=m;G.seaMesh=s;const C=new THREE.Vector3(0,LEVEL,SEA+16);m.onBeforeCompile=(f=>r=>{f(r);r.uniforms.uC.value=C})(m.onBeforeCompile);s.userData.C=C;
  if(op.length){for(const o of op){open.push(o);const k=waterMaterial({amp:.12,shore:-9e3,ice:0,center:{value:new THREE.Vector3(0,o.y,0)}});const q=new THREE.Mesh(sheet(o.x0,o.x1,o.z0,o.z1,24,Math.max(8,Math.min(120,(o.z1-o.z0)/1.5|0))),k);q.frustumCulled=false;q.receiveShadow=true;parent.add(q)}}
  buildPlates(parent);seaBox=new THREE.Box3(V(-1400,-3.4,SEA-2),V(1400,-1.2,1900));
  G.water={at:waterAt,disturb,splash,breakIce,onIce,holes,LEVEL,plates:PL,field:F};return s}
let lt=0,st=0,rt=0,murk=null;
const wade=(p,vx,vz,r,dt,strength)=>{const v=Math.hypot(vx,vz);bodies.push({x:p.x,z:p.z,vx,vz,r});const k=clamp(v/2.5,.12,1.4)*strength;disturb(p.x+vx*.12,p.z+vz*.12,r,-.55*k*dt,v>.6?1.7*k*dt:.35*dt);if(v>.7){const s=Math.sin(G.time*5);disturb(p.x+vz/v*r*.7*s-vx/v*.5,p.z-vx/v*r*.7*s-vz/v*.5,r*.6,.5*k*dt,1.5*k*dt)}};
export function updateWater(dt){const c=G.camera?.position;if(!c||!S)return;const p=G.focus||c;uSt.value=damp(uSt.value,{clear:.8,snow:1,fog:.7,overcast:1.05,blizzard:1.55}[G.weather.kind]??1,.15,dt);
  const C=S.userData.C;C.x=Math.round(c.x/1.6)*1.6;C.z=Math.max(SEA+16,Math.round(c.z/1.6)*1.6);fr.setFromProjectionMatrix(pm.multiplyMatrices(G.camera.projectionMatrix,G.camera.matrixWorldInverse));S.visible=!G.inside&&c.z>-140&&fr.intersectsBox(seaBox);
  if(G.inside||p.z<SEA-230&&c.z<SEA-230&&!holes.length&&F.on<=0&&!open.length){PL.im.visible=false;G.under=false;if(murk)murk.visible=false;return}PL.im.visible=true;
  shift(p);bodies.length=0;
  // whoever is in the water stirs it
  const pl=G.player;if(pl?.ch&&!pl.vehicle&&pl.swim)wade(pl.ch.pos,pl.ch.vel.x,pl.ch.vel.z,.62,dt,1.3);if((st-=dt)<0){st=.25;S.userData.sw=G.npcs.filter(n=>!n.vehicle&&n.ch&&n.ch.pos.y<-1.2&&Math.abs(n.ch.pos.x-p.x)<30&&Math.abs(n.ch.pos.z-p.z)<30&&waterAt(n.ch.pos.x,n.ch.pos.z))}for(const n of S.userData.sw||[])if(!n.gone)wade(n.ch.pos,n.ch.vel?.x||0,n.ch.vel?.z||0,.6,dt,.9);
  for(const v of G.vehicles)if(v.wet&&!v.sunk&&v.dist<60){const q=v.b.linvel(),f=v.fwd(),D=v.d;for(const s of D.boat?[1,-.6]:[.8,0,-.8]){const x=v.pos.x+f.x*D.s[2]*s,z=v.pos.z+f.z*D.s[2]*s;bodies.push({x,z,vx:q.x,vz:q.z,r:D.s[0]+.35})}}
  if((rt-=dt)<0){rt=.6;rehome(p)}plates(dt,bodies);
  if(F.on>0){F.on-=dt;F.acc=Math.min(F.acc+dt,.1);let n=0;while(F.acc>=1/30&&n<2){F.acc-=1/30;simulate();n++}if(n===2)F.acc=0;uFo.value.w=1;if(F.on<=0){F.h.fill(0);F.p.fill(0);F.f.fill(0);uFo.value.w=0}}
  for(let i=holes.length;i--;){const h=holes[i];h.age+=dt;h.k=Math.min(1,h.k+dt*3.2);h.r=damp(h.r,h.want,5,dt);h.m.scale.setScalar(h.r);h.rim.scale.set(h.r,1,h.r);if(h.age>40&&Math.hypot(h.x-p.x,h.z-p.z)>95||h.age>600){h.dispose();holes.splice(i,1)}}
  if((lt-=dt)<0){lt=.5;const on=G.weather.lights,N=on>.02?LAMPS.filter(l=>!l.off&&l.z>SEA-34&&Math.abs(l.x-c.x)<140&&l.z<c.z+150).map(l=>[(l.x-c.x)**2+(l.z-c.z)**2,l]).sort((a,b)=>a[0]-b[0]):[];shown=N.slice(0,6).map(q=>q[1])}
  {const on=G.weather.lights;let i=0;for(const g of glints)if(g.w>.01&&i<4)lampU[i++].set(g.x,g.y,g.z,g.w);for(let k=0;i<6;i++,k++){const l=shown[k];l?lampU[i].set(l.x,l.y,l.z,on*2.2):lampU[i].set(0,-99,0,0)}}
  // eyes under the surface
  const w=c.z>SEA-1||holes.length?waterAt(c.x,c.z):null;G.under=w&&c.y<w.y+.02;if(G.under&&!murk){murk=new THREE.Mesh(new THREE.SphereGeometry(16,16,12),new THREE.MeshBasicMaterial({side:THREE.BackSide,fog:false}));murk.frustumCulled=false;G.scene.add(murk)}if(murk){murk.visible=!!G.under;murk.position.copy(c)}if(G.under){G.scene.fog.color.setRGB(.012,.05,.058).multiplyScalar(.35+.65*G.weather.day);G.scene.fog.density=.22;murk.material.color.copy(G.scene.fog.color)}}
