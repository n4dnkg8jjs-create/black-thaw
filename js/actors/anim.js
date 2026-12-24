// Animation core: flat poses instead of a mixer. Clips are baked to small integer tables, sampled and blended into typed arrays,
// solved (joints, legs, arms) there, and only then written to the bones. Nothing in here allocates per frame.
import * as THREE from 'three';
import {A} from '../core/assets.js';
export const N=65,BJ=['pelvis','spine_01','spine_02','spine_03','neck_01','Head','clavicle_l','upperarm_l','lowerarm_l','hand_l','clavicle_r','upperarm_r','lowerarm_r','hand_r','thigh_l','calf_l','foot_l','ball_l','thigh_r','calf_r','foot_r','ball_r'],NB=22;
export const NAME=[],PAR=new Int8Array(N),END=new Uint8Array(N),IX={};export const BX=new Uint8Array(NB),FX=new Uint8Array(30); // body joints and finger joints (15 left, 15 right) in the skeleton
const R0=new Float32Array(4),RT=new Float32Array(N*3),RQ=new Float32Array(N*4),MIR=new Uint8Array(N);export const clips=new Map();let raw=null;export const rig={hip:1,ok:false};
// ---- small quaternion helpers on arrays ----
export function qm(o,oi,a,ai,b,bi){const ax=a[ai],ay=a[ai+1],az=a[ai+2],aw=a[ai+3],bx=b[bi],by=b[bi+1],bz=b[bi+2],bw=b[bi+3];o[oi]=ax*bw+aw*bx+ay*bz-az*by;o[oi+1]=ay*bw+aw*by+az*bx-ax*bz;o[oi+2]=az*bw+aw*bz+ax*by-ay*bx;o[oi+3]=aw*bw-ax*bx-ay*by-az*bz}
export function qcm(o,oi,a,ai,b,bi){const ax=-a[ai],ay=-a[ai+1],az=-a[ai+2],aw=a[ai+3],bx=b[bi],by=b[bi+1],bz=b[bi+2],bw=b[bi+3];o[oi]=ax*bw+aw*bx+ay*bz-az*by;o[oi+1]=ay*bw+aw*by+az*bx-ax*bz;o[oi+2]=az*bw+aw*bz+ax*by-ay*bx;o[oi+3]=aw*bw-ax*bx-ay*by-az*bz}
export function qax(o,i,x,y,z,a){const s=Math.sin(a/2);o[i]=x*s;o[i+1]=y*s;o[i+2]=z*s;o[i+3]=Math.cos(a/2)}
export function rot(o,oi,q,qi,x,y,z){const a=q[qi],b=q[qi+1],c=q[qi+2],w=q[qi+3],tx=2*(b*z-c*y),ty=2*(c*x-a*z),tz=2*(a*y-b*x);o[oi]=x+w*tx+b*tz-c*ty;o[oi+1]=y+w*ty+c*tx-a*tz;o[oi+2]=z+w*tz+a*ty-b*tx}
// shortest rotation taking direction a to direction b (both unit), written to o
export function arc(o,i,ax,ay,az,bx,by,bz){let w=1+ax*bx+ay*by+az*bz,x,y,z;if(w<1e-5){if(Math.abs(ax)<.8){x=0;y=az;z=-ay}else{x=-az;y=0;z=ax}w=0}else{x=ay*bz-az*by;y=az*bx-ax*bz;z=ax*by-ay*bx}const l=1/Math.sqrt(x*x+y*y+z*z+w*w);o[i]=x*l;o[i+1]=y*l;o[i+2]=z*l;o[i+3]=w*l}
export function nlerp(o,i,b,bi,k){const d=o[i]*b[bi]+o[i+1]*b[bi+1]+o[i+2]*b[bi+2]+o[i+3]*b[bi+3],s=d<0?-k:k,r=1-k;const x=o[i]*r+b[bi]*s,y=o[i+1]*r+b[bi+1]*s,z=o[i+2]*r+b[bi+2]*s,w=o[i+3]*r+b[bi+3]*s,l=1/(Math.sqrt(x*x+y*y+z*z+w*w)||1);o[i]=x*l;o[i+1]=y*l;o[i+2]=z*l;o[i+3]=w*l}
// ---- clips ----
class Clip{constructor(n,F,r,loop){this.n=n;this.F=F;this.r=r;this.loop=!!loop;this.dur=loop?F/r:Math.max(.001,(F-1)/r);this.b=new Int16Array(F*NB*4);this.f=null;this.p=new Float32Array(F*3);this.ct=null;this.s=0;this.a=0}}
const K=32767;
function unpack(m,buf,off){const F=m.f,c=new Clip(m.n,F,m.r,m.l),dv=new DataView(buf,off+m.o),S=Math.SQRT1_2;for(let i=0;i<F*3;i++)c.p[i]=dv.getInt16(i*2,true)/8192;let o=F*6;for(let i=0;i<F*NB;i++,o+=6){const u=dv.getUint16(o,true),v=dv.getUint16(o+2,true),w=dv.getUint16(o+4,true),big=(u>>15)|((v>>15)<<1),x=((u&32767)/K*2-1)*S,y=((v&32767)/K*2-1)*S,z=((w&32767)/K*2-1)*S,l=Math.sqrt(Math.max(0,1-x*x-y*y-z*z));const q=i*4;let k=0;for(let e=0;e<4;e++)c.b[q+e]=Math.round((e===big?l:(k++,k===1?x:k===2?y:z))*K)}c.ct=new Uint8Array(buf.slice(off+m.o+o,off+m.o+o+F));c.s=m.s||0;c.a=m.a||0;return c}
const tq=new Float32Array(16),tv=new Float32Array(3);
function bake(an){const r=30,F=Math.min(900,Math.max(2,Math.round(an.duration*r)+1)),c=new Clip(an.name,F,an.duration>.02?(F-1)/an.duration:r,/_Loop$|Loop/.test(an.name));c.f=new Int16Array(F*30*4);const at=(t,x,n,o)=>{const T=t.times,v=t.values;let i=0;while(i<T.length-1&&T[i+1]<=x)i++;const j=Math.min(i+1,T.length-1),k=j>i?Math.min(1,Math.max(0,(x-T[i])/(T[j]-T[i]))):0;let s=1;if(n===4){let d=0;for(let e=0;e<4;e++)d+=v[i*4+e]*v[j*4+e];if(d<0)s=-1}for(let e=0;e<n;e++)o[e]=v[i*n+e]*(1-k)+v[j*n+e]*k*s};
  const T={};for(const t of an.tracks)T[t.name]=t;const fill=(arr,n,ix)=>{for(let j=0;j<n;j++){const t=T[NAME[ix[j]]+'.quaternion'];for(let f=0;f<F;f++){if(t)at(t,f/c.r,4,tq);else for(let e=0;e<4;e++)tq[e]=RQ[ix[j]*4+e];const l=1/(Math.hypot(tq[0],tq[1],tq[2],tq[3])||1),o=(f*n+j)*4;for(let e=0;e<4;e++)arr[o+e]=Math.round(tq[e]*l*K)}}};fill(c.b,NB,BX);fill(c.f,30,FX);
  const pt=T['pelvis.position'];for(let f=0;f<F;f++){if(pt)at(pt,f/c.r,3,tv);else{tv[0]=RT[3];tv[1]=RT[4];tv[2]=RT[5]}rot(c.p,f*3,R0,0,tv[0],tv[1],tv[2])}if(c.loop){c.F=F-1;c.dur=c.F/c.r}return c}
// the same motion with left and right swapped
function mirror(s){const c=new Clip(s.n+'~',s.F,s.r,s.loop);c.s=s.s;c.a=-s.a;c.dur=s.dur;const g=new Float32Array(N*4),m=new Float32Array(N*4),l=new Float32Array(N*4);if(s.ct){c.ct=new Uint8Array(s.F);for(let f=0;f<s.F;f++)c.ct[f]=(s.ct[f]&1)<<1|(s.ct[f]>>1&1)}
  for(let f=0;f<s.F;f++){for(let e=0;e<4;e++)g[e]=R0[e];l.set(RQ);for(let j=0;j<NB;j++)for(let e=0;e<4;e++)l[BX[j]*4+e]=s.b[(f*NB+j)*4+e]/K;for(let j=1;j<N;j++)qm(g,j*4,g,PAR[j]*4,l,j*4);for(let j=0;j<N;j++){const o=MIR[j]*4;m[j*4]=g[o];m[j*4+1]=-g[o+1];m[j*4+2]=-g[o+2];m[j*4+3]=g[o+3]}for(let j=0;j<NB;j++){const x=BX[j];qcm(tq,0,m,PAR[x]*4,m,x*4);const n=1/Math.hypot(tq[0],tq[1],tq[2],tq[3]);for(let e=0;e<4;e++)c.b[(f*NB+j)*4+e]=Math.round(tq[e]*n*K)}c.p[f*3]=-s.p[f*3];c.p[f*3+1]=s.p[f*3+1];c.p[f*3+2]=s.p[f*3+2]}
  if(c.loop){/* keep phase 0 = left foot strike */const h=s.F>>1,b=c.b.slice(),p=c.p.slice(),t=c.ct?.slice();for(let f=0;f<s.F;f++){const o=(f+h)%s.F;c.b.set(b.subarray(o*NB*4,(o+1)*NB*4),f*NB*4);c.p.set(p.subarray(o*3,o*3+3),f*3);if(t)c.ct[f]=t[o]}}return c}
export const makers=new Map(); // name -> function that builds a clip the first time it is asked for (poses.js)
// corrections of single clips, done once when they are first used (n -> function of the clip)
export const fixers=new Map();
export function clip(n){let c=clips.get(n);if(c!==undefined){if(c&&CHIN[n]&&!c.chin)chin(c,CHIN[n]);if(c&&!c.floor&&FLOOR.test(n))clipOffFloor(c);return c}c=null;if(n.endsWith('~')){const s=clip(n.slice(0,-1));if(s)c=mirror(s)}else if(makers.has(n))c=makers.get(n)();else if(A.anims[n])c=bake(A.anims[n]);if(c&&fixers.has(n))fixers.get(n)(c);if(c&&CHIN[n])chin(c,CHIN[n]);if(c&&!c.floor&&FLOOR.test(n))clipOffFloor(c);clips.set(n,c);return c}
const FLOOR=/^(f_|u_|h_|c_|i_crouch|w_loot|w_drag|w_sweep|Roll$|LayToIdle|Death01|Fixing_Kneeling|m_pickbox|sh_duck)/;
// heads that hang or loll too far in the recordings: tilt from upright is held softly under a limit (degrees), turning stays
const CHIN={i_sway:24,i_look:30,i_shift:30,h_scared2:36,i_old:38,i_tired:40,g_old:40,g_drag:40,g_tired:42,g_bent:42,g_afraid:40,g_angry:40,lean_rail:42,lean_table:42};
function chin(c,lim){c.chin=1;const g=new Rig(),z=new Rig(),L=lim/57.3,nk=IX.neck_01,hd=IX.Head,q=new Float64Array(4),u=new Float64Array(3);z.rq[3]=g.rq[3]=1;z.fk();for(let e=0;e<4;e++)q[e]=(e<3?-1:1)*z.gq[hd*4+e];for(let f=0;f<c.F;f++){const o=f*NB*4;for(let j=0;j<NB;j++)for(let e=0;e<4;e++)g.lq[BX[j]*4+e]=c.b[o+j*4+e]/K;g.has.fill(0);g.fk();
    rot(u,0,q,0,0,1,0);rot(u,0,g.gq,hd*4,u[0],u[1],u[2]);const a=Math.acos(Math.max(-1,Math.min(1,u[1]))),k=a-L*Math.tanh(a/L),l=Math.hypot(u[0],u[2]);if(k<.01||l<1e-4)continue;const x=-u[2]/l,y=u[0]/l;g.addW(nk,x,0,y,k*.45);g.addW(hd,x,0,y,k*.55);g.fk();for(let j=0;j<NB;j++)if(BX[j]===nk||BX[j]===hd)for(let e=0;e<4;e++)c.b[o+j*4+e]=Math.round(g.lq[BX[j]*4+e]*K)}}
export const addClip=c=>clips.set(c.n,c),newClip=(n,F,r,l)=>new Clip(n,F,r,l);
// adds one clip at time t with weight w to a body pose (22 quaternions, not normalised) and pelvis position
export function acc(c,t,w,q,p){let x=t*c.r;const F=c.F;let i,j,k;if(c.loop){x%=F;if(x<0)x+=F;i=x|0;if(i>=F)i=F-1;k=x-i;j=i+1;if(j>=F)j=0}else{if(x<0)x=0;if(x>=F-1){i=j=F-1;k=0}else{i=x|0;k=x-i;j=i+1}}
  const b=c.b,a0=i*NB*4,b0=j*NB*4,ka=(1-k)/K,kb=k/K;for(let e=0;e<NB*4;e+=4){const a=a0+e,d=b0+e;const s2=b[a]*b[d]+b[a+1]*b[d+1]+b[a+2]*b[d+2]+b[a+3]*b[d+3]<0?-kb:kb;const X=b[a]*ka+b[d]*s2,Y=b[a+1]*ka+b[d+1]*s2,Z=b[a+2]*ka+b[d+2]*s2,W=b[a+3]*ka+b[d+3]*s2,s=X*q[e]+Y*q[e+1]+Z*q[e+2]+W*q[e+3]<0?-w:w;q[e]+=X*s;q[e+1]+=Y*s;q[e+2]+=Z*s;q[e+3]+=W*s}
  const P=c.p,m=i*3,n=j*3;p[0]+=w*(P[m]*(1-k)+P[n]*k);p[1]+=w*(P[m+1]*(1-k)+P[n+1]*k);p[2]+=w*(P[m+2]*(1-k)+P[n+2]*k)}
export function accF(c,t,q){if(!c.f)return false;let i=Math.round(t*c.r);if(c.loop)i=((i%c.F)+c.F)%c.F;else i=Math.min(c.F-1,Math.max(0,i));const b=c.f,o=i*120;for(let e=0;e<120;e++)q[e]=b[o+e]/K;return true}
export const zero=(q,p)=>{q.fill(0);p[0]=p[1]=p[2]=0},norm=q=>{for(let e=0;e<q.length;e+=4){const l=1/(Math.sqrt(q[e]*q[e]+q[e+1]*q[e+1]+q[e+2]*q[e+2]+q[e+3]*q[e+3])||1);q[e]*=l;q[e+1]*=l;q[e+2]*=l;q[e+3]*=l}};
export function feetAt(c,t){if(!c.ct)return 0;let i=Math.floor(t*c.r+.5);if(c.loop)i=((i%c.F)+c.F)%c.F;else i=Math.min(c.F-1,Math.max(0,i));return c.ct[i]}
// ---- solved pose of one body ----
export class Rig{constructor(){this.lq=new Float32Array(N*4);this.gq=new Float64Array(N*4);this.gp=new Float64Array(N*3);this.T=RT.slice();this.add=new Float32Array(N*4);this.has=new Uint8Array(N);this.sc=null;this.s=1;this.rq=new Float64Array(4);this.rp=new Float64Array(3);this.pp=new Float64Array(3);this.lq.set(RQ)}
  // world rotations and positions from local ones, joints a..b-1
  fk(a=0,b=N){const{lq,gq,gp,T,has,add,s}=this;if(a===0){qm(gq,0,this.rq,0,R0,0);gp[0]=this.rp[0];gp[1]=this.rp[1];gp[2]=this.rp[2];a=1}
    if(a===1){rot(gp,3,this.rq,0,this.pp[0]*s,this.pp[1]*s,this.pp[2]*s);gp[3]+=gp[0];gp[4]+=gp[1];gp[5]+=gp[2];qm(gq,4,gq,0,lq,4);if(has[1]){qm(gq,4,add,4,gq,4);qcm(lq,4,gq,0,gq,4)}a=2}
    for(let j=a;j<b;j++){const p=PAR[j]*4,q=j*4,o=j*3,P=PAR[j]*3;const x=gq[p],y=gq[p+1],z=gq[p+2],w=gq[p+3],vx=T[o]*s,vy=T[o+1]*s,vz=T[o+2]*s,tx=2*(y*vz-z*vy),ty=2*(z*vx-x*vz),tz=2*(x*vy-y*vx);gp[o]=gp[P]+vx+w*tx+y*tz-z*ty;gp[o+1]=gp[P+1]+vy+w*ty+z*tx-x*tz;gp[o+2]=gp[P+2]+vz+w*tz+x*ty-y*tx;
      const bx=lq[q],by=lq[q+1],bz=lq[q+2],bw=lq[q+3];gq[q]=x*bw+w*bx+y*bz-z*by;gq[q+1]=y*bw+w*by+z*bx-x*bz;gq[q+2]=z*bw+w*bz+x*by-y*bx;gq[q+3]=w*bw-x*bx-y*by-z*bz;if(has[j]){qm(gq,q,add,q,gq,q);qcm(lq,q,gq,p,gq,q)}}}
  // world rotation of a joint is set directly (q at index i of array); children follow after fk(j+1,END[j])
  setG(j,q,i,w=1){const g=this.gq,o=j*4;if(w>=1){g[o]=q[i];g[o+1]=q[i+1];g[o+2]=q[i+2];g[o+3]=q[i+3]}else nlerp(g,o,q,i,w);qcm(this.lq,o,g,PAR[j]*4,g,o)}
  addW(j,x,y,z,a){const o=j*4;if(this.has[j]){qax(sq,0,x,y,z,a);qm(this.add,o,sq,0,this.add,o)}else{qax(this.add,o,x,y,z,a);this.has[j]=1}}
  // two-bone chain a-b-c: bring c to a world point, bend toward the pole. tip = optional world rotation for c
  limb(a,b,c,tx,ty,tz,px,py,pz,w=1,tip=null,tw=1,stretch=.998){const p=this.gp,g=this.gq,A=a*3,B=b*3,C=c*3,ax=p[A],ay=p[A+1],az=p[A+2];let bx=p[B]-ax,by=p[B+1]-ay,bz=p[B+2]-az,cx=p[C]-ax,cy=p[C+1]-ay,cz=p[C+2]-az;tx-=ax;ty-=ay;tz-=az;if(w<1){tx=cx+(tx-cx)*w;ty=cy+(ty-cy)*w;tz=cz+(tz-cz)*w}
    const la=Math.sqrt(bx*bx+by*by+bz*bz),ex=cx-bx,ey=cy-by,ez=cz-bz,lb=Math.sqrt(ex*ex+ey*ey+ez*ez);let d=Math.sqrt(tx*tx+ty*ty+tz*tz)||1e-6;const nx=tx/d,ny=ty/d,nz=tz/d;d=Math.min((la+lb)*stretch,Math.max(Math.abs(la-lb)+.03,d));
    const ca=Math.max(-1,Math.min(1,(la*la+d*d-lb*lb)/(2*la*d))),sa=Math.sqrt(1-ca*ca),k=px*nx+py*ny+pz*nz;let ux=px-nx*k,uy=py-ny*k,uz=pz-nz*k;const ul=Math.sqrt(ux*ux+uy*uy+uz*uz)||1;ux/=ul;uy/=ul;uz/=ul;
    const kx=(nx*ca+ux*sa)*la,ky=(ny*ca+uy*sa)*la,kz=(nz*ca+uz*sa)*la;arc(sq,0,bx/la,by/la,bz/la,kx/la,ky/la,kz/la);qm(g,a*4,sq,0,g,a*4);qcm(this.lq,a*4,g,PAR[a]*4,g,a*4);rot(sv,0,sq,0,ex,ey,ez);const gx=nx*d-kx,gy=ny*d-ky,gz=nz*d-kz,gl=Math.sqrt(gx*gx+gy*gy+gz*gz)||1;arc(sq,4,sv[0]/lb,sv[1]/lb,sv[2]/lb,gx/gl,gy/gl,gz/gl);qm(sq,8,sq,4,sq,0);qm(g,b*4,sq,8,g,b*4);qcm(this.lq,b*4,g,a*4,g,b*4);
    p[B]=ax+kx;p[B+1]=ay+ky;p[B+2]=az+kz;if(b+1!==c)this.fk(b+1,c);const l=this.lq,o=c*4;if(tip){this.fk(c,c+1);this.setG(c,tip,0,tw);this.fk(c+1,END[a])}else this.fk(c,END[a])}
}
const sq=new Float64Array(16),sv=new Float64Array(4);
export function initAnim(){const g=A.models.anims,J=g?.parser?.json;if(!J?.nodes)return false;const nd=J.nodes;if(NAME.length!==N){let k=0;const ids=[];const walk=(i,p)=>{const n=nd[i],me=k++;ids[me]=i;NAME[me]=n.name;PAR[me]=p;IX[n.name]=me;const t=n.translation||[0,0,0],q=n.rotation||[0,0,0,1];for(let e=0;e<3;e++)RT[me*3+e]=t[e];for(let e=0;e<4;e++)RQ[me*4+e]=q[e];for(const c of n.children||[])walk(c,me);END[me]=k};walk(0,0);PAR[0]=0;for(let e=0;e<4;e++)R0[e]=RQ[e];
    BJ.forEach((n,i)=>BX[i]=IX[n]);let f=0;for(const s of['l','r'])for(const n of['index','middle','ring','pinky','thumb'])for(const j of[1,2,3])FX[f++]=IX[`${n}_0${j}_${s}`];NAME.forEach((n,i)=>MIR[i]=IX[n.endsWith('_l')?n.slice(0,-1)+'r':n.endsWith('_r')?n.slice(0,-1)+'l':n])}
  const X=J.extras;if(X?.moves&&!raw){const b=g.parser.extensions.KHR_binary_glTF?.body;if(b){raw=b;const o=J.bufferViews[X.bv].byteOffset||0;for(const m of X.moves)clips.set(m.n,unpack(m,b,o))}}
  rig.ok=true;rest.onready?.();return true}
export const rest={RQ,RT,R0,MIR};
// ---- hands: directions of fingers (f) and palm (n) for a wanted hand rotation. In the rest pose the arms point sideways, palms down. ----
const hq=new Float64Array(8),hb=new Float64Array(12);let restG=null;
export function basis(o,i,f0,f1,f2,n0,n1,n2){let l=1/(Math.hypot(f0,f1,f2)||1);f0*=l;f1*=l;f2*=l;const d=f0*n0+f1*n1+f2*n2;n0-=f0*d;n1-=f1*d;n2-=f2*d;l=1/(Math.hypot(n0,n1,n2)||1);n0*=l;n1*=l;n2*=l;const c0=f1*n2-f2*n1,c1=f2*n0-f0*n2,c2=f0*n1-f1*n0; // columns f,n,c
  const t=f0+n1+c2;let x,y,z,w;if(t>0){const s=Math.sqrt(t+1)*2;w=s/4;x=(n2-c1)/s;y=(c0-f2)/s;z=(f1-n0)/s}else if(f0>n1&&f0>c2){const s=Math.sqrt(1+f0-n1-c2)*2;w=(n2-c1)/s;x=s/4;y=(n0+f1)/s;z=(c0+f2)/s}else if(n1>c2){const s=Math.sqrt(1+n1-f0-c2)*2;w=(c0-f2)/s;x=(n0+f1)/s;y=s/4;z=(c1+n2)/s}else{const s=Math.sqrt(1+c2-f0-n1)*2;w=(f1-n0)/s;x=(c0+f2)/s;y=(c1+n2)/s;z=s/4}o[i]=x;o[i+1]=y;o[i+2]=z;o[i+3]=w}
export function handQ(out,oi,right,fx,fy,fz,nx,ny,nz){if(!restG){const r=new Rig();r.rq[3]=1;r.fk();restG=r.gq.slice();rest.G=restG}basis(hb,0,fx,fy,fz,nx,ny,nz);basis(hb,4,right?-1:1,0,0,0,-1,0);hb[8]=-hb[4];hb[9]=-hb[5];hb[10]=-hb[6];hb[11]=hb[7];qm(hq,0,hb,0,hb,8);qm(out,oi,hq,0,restG,(right?IX.hand_r:IX.hand_l)*4)}
// ---- nothing sinks into the floor: knees and elbows swing up, feet lie on their instep, toes and hands bend at the joint ----
const fa=new Float64Array(8);
export function offFloor(g,y0=0,hands=true){const p=g.gp,H=(v,l)=>{const q=Math.hypot(v[0],v[1])||1;return[v[0]/q*l,v[1]/q*l]};let done=false;
  for(const s of['l','r'])for(const[an,bn,cn,rad]of[['thigh_','calf_','foot_',.055],['upperarm_','lowerarm_','hand_',.045]]){if(cn==='hand_'&&!hands)continue;const a=IX[an+s],b=IX[bn+s],c=IX[cn+s],B=b*3+1;if(p[B]>=y0+rad||p[a*3+1]<y0+rad||p[c*3+1]<y0+.02)continue;for(let k=.15;k<3&&p[B]<y0+rad;k+=.2){for(let e=0;e<4;e++)fa[e]=g.gq[c*4+e];const mx=(p[a*3]+p[c*3])/2,my=(p[a*3+1]+p[c*3+1])/2,mz=(p[a*3+2]+p[c*3+2])/2,vx=p[b*3]-mx,vy=p[B]-my,vz=p[b*3+2]-mz,l=Math.hypot(vx,vy,vz)||1;g.limb(a,b,c,p[c*3],p[c*3+1],p[c*3+2],vx/l,vy/l+k,vz/l,1,fa,1);done=true}}
  // turns joint j so that its far point (dir v, length l) reaches height y, heading for hz
  const tip=(j,v,hz,y,end)=>{const l=Math.hypot(v[0],v[1],v[2])||1,q=j*4,ty=Math.min(.97,Math.max(-.97,(y-p[j*3+1])/l)),h=H(hz,Math.sqrt(1-ty*ty));arc(fa,0,v[0]/l,v[1]/l,v[2]/l,h[0],ty,h[1]);qm(fa,4,fa,0,g.gq,q);for(let e=0;e<4;e++)fa[e]=fa[4+e];g.setG(j,fa,0);g.fk(j+1,end);done=true};
  for(const s of['l','r']){const f=IX['foot_'+s],b=IX['ball_'+s],e=IX['ball_leaf_'+s],k=IX['calf_'+s],d=(i,j)=>[p[j*3]-p[i*3],p[j*3+1]-p[i*3+1],p[j*3+2]-p[i*3+2]];
    if(p[b*3+1]<y0+.008&&p[f*3+1]>y0+.03){const v=d(f,b),sh=d(k,f),q=Math.hypot(sh[0],sh[2]),flat=q>.55*Math.hypot(...sh);tip(f,v,flat?[sh[0],sh[2]]:[v[0],v[2]],y0+.02,END[f])}
    if(p[e*3+1]<y0+.006&&p[b*3+1]>y0){const v=d(b,e),u=d(f,b);tip(b,v,[u[0]+v[0]*.2,u[2]+v[2]*.2],y0+.012,END[b])}
    if(hands){const h=IX['hand_'+s],m=IX['middle_01_'+s],r=IX['lowerarm_'+s],v=d(h,m),l=Math.hypot(...v),k2=.185*g.s/l,ty=p[h*3+1]+v[1]*k2;if(ty<y0+.045&&p[h*3+1]>y0+.012){const w=d(r,h),sp=d(IX.pelvis,IX.neck_01),wl=Math.hypot(...w)||1,L=[v[0]/l+w[0]/wl*.25+sp[0]*.5,v[2]/l+w[2]/wl*.25+sp[2]*.5];tip(h,v.map(x=>x*k2),L,y0+.05,END[h])}}}
  return done}
// the same for a whole clip, once, when it is first played: the body (with its thickness and its coat) is lifted out of the ground, slowly before and after
// the moment it is needed; a hand that is too low is raised by its own arm
const THICK=[['pelvis',.105],['spine_02',.11],['spine_03',.12],['Head',.085],['calf_l',.06],['calf_r',.06],['upperarm_l',.06],['upperarm_r',.06]];
let ofR=null;export function clipOffFloor(c){if(c.floor)return c;c.floor=1;ofR??=new Rig();const g=ofR,F=c.F,P=g.gp,need=new Float32Array(F);g.rq[3]=1;
  const load=(f,dy)=>{const o=f*NB*4;for(let j=0;j<NB;j++)for(let e=0;e<4;e++)g.lq[BX[j]*4+e]=c.b[o+j*4+e]/K;g.pp[0]=c.p[f*3];g.pp[1]=c.p[f*3+1]+dy;g.pp[2]=c.p[f*3+2];g.has.fill(0);g.fk()};let any=0;
  for(let f=0;f<F;f++){load(f,0);let lo=0;for(const[n,r]of THICK)lo=Math.min(lo,P[IX[n]*3+1]-r);for(const s of['l','r'])lo=Math.min(lo,(P[IX['thigh_'+s]*3+1]+P[IX['calf_'+s]*3+1])/2-.085,P[IX['foot_'+s]*3+1]-(P[IX.pelvis*3+1]<.32?.098:.062));need[f]=lo<-.008?-lo:0;any=Math.max(any,need[f])}
  const at=(a,f)=>a[c.loop?(f%F+F)%F:Math.max(0,Math.min(F-1,f))];let up=need;if(any){const m=new Float32Array(F),w=1;for(let f=0;f<F;f++)for(let k=-w;k<=w;k++)m[f]=Math.max(m[f],at(need,f+k));up=new Float32Array(F);for(let f=0;f<F;f++){let v=0;for(let k=-w;k<=w;k++)v+=at(m,f+k);up[f]=v/(2*w+1)}}
  for(let f=0;f<F;f++){load(f,up[f]);if(up[f])c.p[f*3+1]+=up[f];let ch=false;for(const s of['l','r']){const a=IX['upperarm_'+s],b=IX['lowerarm_'+s],h=IX['hand_'+s];if(P[h*3+1]<.035){for(let e=0;e<4;e++)fa[e]=g.gq[h*4+e];const x=P[b*3]-(P[a*3]+P[h*3])/2,y=P[b*3+1]-(P[a*3+1]+P[h*3+1])/2,z=P[b*3+2]-(P[a*3+2]+P[h*3+2])/2;g.limb(a,b,h,P[h*3],.035,P[h*3+2],x,y+.05,z,1,fa,1);ch=true}}
    if(offFloor(g)||ch){const o=f*NB*4;for(let j=0;j<NB;j++)for(let e=0;e<4;e++)c.b[o+j*4+e]=Math.round(g.lq[BX[j]*4+e]*K)}}return c}
