// Tyre marks: ribbons laid exactly where each tyre touches the ground, only while it slips. Every ribbon of every car is in one
// mesh and one draw. On cleared road it is rubber, on packed snow a scraped lane, in deep snow a rut with a lip on both sides.
import * as THREE from 'three';import {G} from '../core/game.js';import {U} from '../world/materials.js';
const N=2600,KEEP=100,OUT=26;let M=null,head=0,pos,dat,born,used=0,lo=1e9,hi=-1;
function make(){const g=new THREE.BufferGeometry(),ix=new Uint32Array(N*6);pos=new THREE.BufferAttribute(new Float32Array(N*12),3);dat=new THREE.BufferAttribute(new Float32Array(N*16),4);born=new THREE.BufferAttribute(new Float32Array(N*4).fill(-1e4),1);for(const a of[pos,dat,born])a.setUsage(THREE.DynamicDrawUsage);
  for(let i=0;i<N;i++){const v=i*4;ix.set([v,v+1,v+2,v+1,v+3,v+2],i*6)}g.setAttribute('position',pos);g.setAttribute('normal',new THREE.BufferAttribute(new Float32Array(N*12).map((_,i)=>i%3===1?1:0),3));g.setAttribute('aD',dat);g.setAttribute('aB',born);g.setIndex(new THREE.BufferAttribute(ix,1));g.boundingSphere=new THREE.Sphere(new THREE.Vector3(),1e5);g.setDrawRange(0,0);
  const m=new THREE.MeshStandardMaterial({name:'skid',transparent:true,depthWrite:false,roughness:.9,metalness:0,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-8});const T={uT:{value:0}};
  m.onBeforeCompile=s=>{s.uniforms.uT=T.uT;s.vertexShader='attribute vec4 aD;attribute float aB;varying vec4 vD;varying float vA;uniform float uT;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>\nvD=aD;float age=uT-aB;vA=aD.z*(1.-smoothstep(${KEEP-OUT}.,${KEEP}.,age));`);
    s.fragmentShader='varying vec4 vD;varying float vA;float hs(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+1.),f.x),f.y);}\n'+s.fragmentShader
     .replace('#include <color_fragment>',`float u=vD.x,au=abs(u),rt=clamp(vD.w,0.,1.),gr=ns(vec2(u*5.,vD.y*3.))*.6+ns(vec2(u*17.,vD.y*21.))*.4,rib=smoothstep(.05,.12,abs(fract(au*2.2+.1)-.5));
      float edge=1.-smoothstep(.80,1.,au+(gr-.5)*.22);float rub=edge*(.42+.48*gr)*mix(.72,1.,rib);
      float trough=1.-smoothstep(.55,.80,au),lip=smoothstep(.58,.80,au)*(1.-smoothstep(.84,1.,au+(gr-.5)*.2)),blk=.5+.5*sin(vD.y*44.+step(0.,u)*3.14);
      vec3 cs=mix(vec3(.40,.45,.505)*(.78+.34*gr-.12*blk*rib),vec3(.80,.85,.90),lip);diffuseColor.rgb=mix(vec3(.020,.020,.021),cs,rt);diffuseColor.a=vA*mix(rub*.80,max(trough*(.50+.25*gr),lip*(.25+.45*gr)),rt);if(diffuseColor.a<.012)discard;`)
     .replace('#include <normal_fragment_maps>',`{float h=rt*(lip*.022-trough*(.030-.006*blk*rib))+gr*.004;vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition);vec3 r1=cross(py,normal),r2=cross(normal,px);float det=dot(px,r1);vec3 gd=sign(det)*(dFdx(h)*r1+dFdy(h)*r2);normal=normalize(abs(det)*normal-gd);}`)
     .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(.72,.94,rt);')};
  M=new THREE.Mesh(g,m);M.name='skids';M.frustumCulled=false;M.receiveShadow=true;M.castShadow=false;M.renderOrder=1;M.raycast=()=>{};M.T=T;M.onBeforeRender=()=>{T.uT.value=G.time};G.scene.add(M)}
const quad=(q,A,B)=>{const p=pos.array,d=dat.array,o=q*12,e=q*16;p[o]=A.lx;p[o+1]=A.ly;p[o+2]=A.lz;p[o+3]=A.rx;p[o+4]=A.ry;p[o+5]=A.rz;p[o+6]=B.lx;p[o+7]=B.ly;p[o+8]=B.lz;p[o+9]=B.rx;p[o+10]=B.ry;p[o+11]=B.rz;
  d[e]=-1;d[e+1]=A.s;d[e+2]=A.a;d[e+3]=A.t;d[e+4]=1;d[e+5]=A.s;d[e+6]=A.a;d[e+7]=A.t;d[e+8]=-1;d[e+9]=B.s;d[e+10]=B.a;d[e+11]=B.t;d[e+12]=1;d[e+13]=B.s;d[e+14]=B.a;d[e+15]=B.t;const b=born.array;b[q*4]=b[q*4+1]=A.b;b[q*4+2]=b[q*4+3]=B.b;if(q<lo)lo=q;if(q>hi)hi=q};
const edge=(P,dx,dz,n,w)=>{ // left and right end of the tread, square to the way the tyre travels, lying in the ground plane
  let lx=dz*n.y,ly=dx*n.z-dz*n.x,lz=-dx*n.y;const l=Math.hypot(lx,ly,lz)||1;lx*=w/l;ly*=w/l;lz*=w/l;P.lx=P.x+lx;P.ly=P.y+ly;P.lz=P.z+lz;P.rx=P.x-lx;P.ry=P.y-ly;P.rz=P.z-lz;P.w=w;P.n=n;P.dx=dx;P.dz=dz;return P};
const next=()=>{const q=head;head=(head+1)%N;used=Math.max(used,q+1);return q};
export const Skids={
  /** one tyre of one car this frame. c: contact point, n: ground normal, a: how black (0 = rolling), w: half width, t: 0 rubber .. 1 deep snow */
  lay(v,k,c,n,a,w,t){const R=(v.rib??=[null,null,null,null]);let r=R[k];if(!r){if(a<.05)return;if(!M)make();r=R[k]={a:0,last:null,q:-1,s:Math.random()*9}}
    const x=c.x+n.x*.014,y=c.y+n.y*.014,z=c.z+n.z*.014;let L=r.last;if(!L){r.last={x,y,z,a:0,t,s:r.s,b:G.time,n};r.w=w;return}const dx=x-L.x,dz=z-L.z,d=Math.hypot(dx,dz);if(!(d<2.2)||Math.abs(y-L.y)>.6){R[k]=null;return}if(d<.03){if(a<.05)R[k]=null;return}
    const step=Math.min(1,d/.45);r.a+=(a-r.a)*step;const ux=dx/d,uz=dz/d,P={x,y,z,a:r.a<.02?0:r.a,t:L.t+(t-L.t)*Math.min(1,d/.8),s:L.s+d,b:G.time,n:{x:n.x,y:n.y,z:n.z}};
    // the corner between two pieces is mitred: turn the shared edge half way
    if(L.dx===undefined||L.dx*ux+L.dz*uz<-.75){if(L.dx!==undefined){r.last=null;r.q=-1;r.p=null;edge(L={...L},ux,uz,L.n,w);r.last=L}else edge(L,ux,uz,L.n,w)}else{let mx=L.dx+ux,mz=L.dz+uz;const m=Math.hypot(mx,mz);mx/=m;mz/=m;edge(L,mx,mz,L.n,w);if(r.p&&r.pq>=0)quad(r.pq,r.p,L)}
    edge(P,ux,uz,P.n,w);if(r.q<0)r.q=next();quad(r.q,L,P);
    if(d>=.28){r.p=L;r.pq=r.q;r.last=P;r.q=-1;if(a<.05&&r.a<.03)R[k]=null}},
  lift(v,k){if(v.rib)v.rib[k]=null},
  flush(){if(!M||hi<0)return;for(const[A,s]of[[pos,12],[dat,16],[born,4]]){A.clearUpdateRanges();A.addUpdateRange(lo*s,(hi-lo+1)*s);A.needsUpdate=true}M.geometry.setDrawRange(0,used*6);lo=1e9;hi=-1},
  stats:()=>({used,head})};
const p0={x:0,y:0,z:0},ss=(a,b,x)=>{x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x)};
/** every tyre of a car, once a frame after the physics */
export function tyres(v){const vc=v.vc;if(!vc||v.d.track||v.wet||v.dead||(v.near??0)>75||G.inside){if(v.rib)v.rib=null;return}const b=v.b;if(b.isSleeping()){v.rib=null;return}const lv=b.linvel(),av=b.angvel(),o=b.translation(),f=v.fwd(),sp=v.spd,hb=v.in.h&&v.occ[0],brk=v.in.b||v.in.t<0&&sp>1,slush=v.surf==='slush'?.12:0,t=v.surf==='deep'?1:v.surf==='snow'?.72:v.surf==='ice'?.5:.10+.35*Math.max(0,U.snow.value-.35)+slush,mine=v===G.player?.vehicle,tw=v.d.bike?.045:v.d.mass>4000?.17:.105;
  for(let k=0;k<4;k++){if(v.d.bike&&(k===1||k===3))continue;if(v.lost[k]||!vc.wheelIsInContact(k)){Skids.lift(v,k);continue}const c=vc.wheelContactPoint(k),n=vc.wheelContactNormal(k);if(!c||!n)continue;if(v.d.bike){const q=vc.wheelContactPoint(k+1);if(q){c.x=(c.x+q.x)/2;c.z=(c.z+q.z)/2}}
    const rx=c.x-o.x,rz=c.z-o.z,vx=lv.x+av.y*rz,vz=lv.z-av.y*rx,st=k<2?-v.steer:0,cs=Math.cos(st),sn=Math.sin(st),fx=f.x*cs+f.z*sn,fz=f.z*cs-f.x*sn,lat=Math.abs(vx*fz-vz*fx),lon=vx*fx+vz*fz,sv=Math.hypot(vx,vz);
    let a=ss(1.3,4.2,lat)*.95;if(hb&&k>1&&sv>1.5)a=Math.max(a,.9);if(brk&&sv>5&&v.in.b)a=Math.max(a,ss(5,12,sv)*.55);if(v.occ[0]&&v.in.t>.8&&Math.abs(sp)<5.5&&k>1&&v.d.acc>5)a=Math.max(a,.55*(1-Math.abs(sp)/6));if(v.flat[k])a=Math.max(a,.35);if(mine&&v.surf==='deep'&&sv>.6)a=Math.max(a,.55);if(v.surf==='ice')a*=.35;
    const al=sv>.3?lat/sv:0,w=(tw+(v.flat[k]?.03:0))*(1-al*.25)+al*.07;Skids.lay(v,k,c,n,a,w,t)}}
