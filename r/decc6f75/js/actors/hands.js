// Hands: finger shapes written as joint angles, grips that close round a bar of any thickness, wrists that bend like wrists,
// and reaching: put a palm or a grip on a point in the world (door handle, wheel, cup, another person) and keep it there.
import * as THREE from 'three';
import {qm,qcm,qax,rot,nlerp,IX,FX,PAR,rest,handQ,N} from './anim.js';
import {arm,STD} from './arms.js';
const D2=Math.PI/180;
// ---- shapes. f = index to little finger: [knuckle, middle joint, end joint, spread toward the thumb] in degrees.
// th = thumb: [swing away from the palm, bend at the root across the palm, second joint, end joint, roll of the pad toward the fingers].
// The thumbs were solved so that their tips touch what they should (tools/mocap/hands_solve.mjs).
export const SHAPES={
  ground:{f:[[-12,4,2,5],[-12,4,2,0],[-12,5,3,-5],[-11,6,3,-11]],th:[58,-12,12,12,35]},
  flat:{f:[[4,6,4,3],[3,7,4,0],[4,8,5,-3],[7,9,6,-7]],th:[55,-9,24,23,35]},
  relax:{f:[[15,20,12,0],[20,26,15,0],[26,32,19,0],[32,37,23,1]],th:[-3,-2,20,14,42]},
  relax2:{f:[[11,16,9,0],[17,22,12,0],[24,30,16,0],[32,36,22,1]],th:[-1,-3,18,12,42]},
  relax3:{f:[[21,27,16,0],[27,33,18,0],[32,37,21,0],[36,40,24,1]],th:[-5,-2,22,15,40]},
  open:{f:[[-4,8,5,9],[-3,8,5,2],[-1,10,6,-6],[2,12,8,-14]],th:[61,-22,15,60,-9]},
  spread:{f:[[-10,14,9,13],[-9,15,9,3],[-6,17,10,-8],[-2,19,12,-19]],th:[49,-22,-6,67,-8]},
  claw:{f:[[2,46,28,8],[4,48,30,1],[7,50,32,-7],[10,50,34,-14]],th:[3,-22,30,49,26]},
  cup:{f:[[23,25,14,2],[26,28,16,0],[29,31,18,-2],[33,34,21,-3]],th:[8,-8,20,15,38]},
  fist:{f:[[78,122,86,-2],[82,122,86,0],[84,122,86,2],[86,118,84,5]],th:[-14,24,20,70,40]},
  loosefist:{f:[[56,76,40,0],[62,82,42,0],[66,84,44,1],[68,80,44,2]],th:[-14,0,27,43,13]},
  point:{f:[[6,8,5,1],[72,94,52,0],[78,96,56,2],[82,92,54,4]],th:[-14,-3,39,57,9]},
  press:{f:[[14,20,12,1],[60,78,40,0],[68,82,44,2],[72,80,44,4]],th:[-14,-4,36,55,10]},
  pinch:{f:[[46,40,14,0],[49,42,16,0],[40,40,22,-2],[36,36,20,-5]],th:[-14,16,14,-12,39]},
  sheet:{f:[[52,34,14,1],[56,36,14,0],[60,38,16,-1],[62,40,18,-3]],th:[-14,-8,31,33,17]},
  cig:{f:[[24,26,12,4],[26,26,12,-1],[42,46,24,-2],[46,48,26,-4]],th:[-1,-14,37,43,36]},
  phone:{f:[[30,44,24,4],[34,48,26,1],[38,50,28,-2],[42,52,30,-5]],th:[22,-12,29,31,42]},
  tray:{f:[[-6,16,10,11],[-5,18,10,3],[-3,20,12,-6],[0,22,14,-14]],th:[52,-22,18,58,-2]},
  trigger:{f:[[34,46,18,3],[66,74,40,0],[70,78,42,2],[74,78,44,4]],th:[-14,-1,25,39,33]},
  safe:{f:[[10,12,6,2],[66,74,40,0],[70,78,42,2],[74,78,44,4]],th:[-14,-1,25,39,33]},
  fore:{f:[[30,44,26,3],[34,48,28,0],[38,50,30,-2],[42,50,30,-5]],th:[-11,-17,25,40,23]},
  support:{f:[[56,58,30,0],[60,62,32,0],[64,64,34,1],[66,64,34,2]],th:[-14,1,22,27,46]},
  cloth:{f:[[64,84,42,1],[70,90,46,0],[74,92,48,2],[76,90,48,4]],th:[36,-17,55,66,34]},
  beg:{f:[[16,20,12,4],[20,24,14,0],[24,28,16,-4],[28,32,18,-9]],th:[39,-22,19,59,8]},
  wipe:{f:[[10,14,8,2],[10,15,8,0],[12,16,9,-3],[14,18,10,-6]],th:[36,-21,32,39,35]},
};
// bars gripped with the whole hand: r = radius in mm, c = where the axis passes the hand [toward the fingers, out of the palm], a = tilt of the axis in degrees
const BARS=[
  {r:5,c:[114,21],a:20.5,f:[[32,108,75,2],[71,108,75,0],[85,105,75,-1],[90,108,64,-3]],th:[-14,7,44,33,46]},
  {r:9,c:[114,25],a:19.3,f:[[37,105,73,2],[67,100,70,0],[74,89,66,-1],[73,95,52,-3]],th:[-13,7,37,35,43]},
  {r:13,c:[108,29],a:18.1,f:[[45,92,63,2],[69,82,62,0],[75,72,57,-1],[73,78,47,-3]],th:[-9,4,34,47,33]},
  {r:17,c:[108,33],a:16.9,f:[[41,80,58,2],[62,72,56,0],[67,63,52,-1],[62,69,44,-3]],th:[-14,3,28,47,24]},
  {r:22,c:[103,38],a:15.4,f:[[45,67,51,2],[63,58,50,0],[66,51,45,-1],[60,57,39,-3]],th:[-14,-5,25,54,10]},
  {r:28,c:[101,44],a:13.6,f:[[44,55,44,2],[59,48,43,0],[61,42,39,-1],[54,47,35,-3]],th:[-14,-16,37,57,-11]},
  {r:36,c:[98,52],a:11.2,f:[[44,43,36,2],[55,37,35,0],[57,32,32,-1],[48,38,29,-3]],th:[62,52,18,59,31]},
  {r:45,c:[95,61],a:8.5,f:[[44,34,30,2],[53,29,29,0],[53,25,25,-1],[44,30,24,-3]],th:[54,52,38,-12,-8]},
];
export const HAND={};let RG=null;const Dq=new Float64Array(16);
const ax4=(o,i,x,y,z,a)=>{const l=Math.hypot(x,y,z)||1;qax(o,i,x/l,y/l,z/l,a)};
// one joint: a turn d (in the axes of the rest pose) as a local rotation
function setJ(out,k,j,d,di){const p=PAR[j]*4;qcm(Dq,12,RG,p,d,di);qm(out,k*4,Dq,12,RG,j*4);const l=Math.hypot(out[k*4],out[k*4+1],out[k*4+2],out[k*4+3]);for(let e=0;e<4;e++)out[k*4+e]/=l}
// the thumb of the left hand in the rest pose: d = along it, b = the axis it bends about
const TD=[.79,-.45,.41],TB=(()=>{const t=[.45,-.35,-.82],c=[TD[1]*t[2]-TD[2]*t[1],TD[2]*t[0]-TD[0]*t[2],TD[0]*t[1]-TD[1]*t[0]],l=Math.hypot(...c);return c.map(v=>v/l)})();
export function bakeShape(s){const o=new Float32Array(120);for(let h=0;h<2;h++){const g=h?-1:1; // the right hand is the left one in a mirror
    for(let f=0;f<4;f++){const[a,b,c,sp]=s.f[f],conv=[-.03,0,.05,.1][f]*Math.max(0,a); // a closing hand draws the fingers together
      for(let k=0;k<3;k++){const i=h*15+f*3+k;ax4(Dq,0,0,0,-g,[a,b,c][k]*D2);if(k===0){ax4(Dq,4,0,-g,0,(sp+conv)*D2);qm(Dq,8,Dq,4,Dq,0);setJ(o,i,FX[i],Dq,8)}else setJ(o,i,FX[i],Dq,0)}}
    const[sw,bd,m,e,rl]=s.th,b=[TB[0],g*TB[1],g*TB[2]];for(let k=0;k<3;k++){const i=h*15+12+k;if(k===0){ax4(Dq,0,g*TD[0],TD[1],TD[2],g*rl*D2);ax4(Dq,4,...b,bd*D2);qm(Dq,8,Dq,4,Dq,0);ax4(Dq,4,1,0,0,-sw*D2);qm(Dq,0,Dq,4,Dq,8)}else ax4(Dq,0,...b,[0,m,e][k]*D2);setJ(o,i,FX[i],Dq,0)}}
  return o}
export const mix=(a,b,k)=>{const o=a.slice();for(let e=0;e<120;e+=4)nlerp(o,e,b,e,k);return o};
// hands that hold nothing: these shapes are never held still
const SOFT=['relax','relax2','relax3','open','spread','beg','cup','claw'];
export function initHands(){if(RG)return;handQ(new Float64Array(4),0,0,1,0,0,0,-1,0);RG=rest.G;for(const k in SHAPES)HAND[k]=bakeShape(SHAPES[k]);for(const k of SOFT)HAND[k].soft=1;HAND.grip=HAND.trigger;HAND.wheel=barOf(.014).set;HAND.rail=barOf(.021).set;HAND.bottle=barOf(.034).set;HAND.torch=barOf(.018).set;HAND.handle=barOf(.011).set;HAND.haft=barOf(.017).set}
// ---- bars ----
const bars=new Map();
// everything about gripping a bar of radius r (metres): finger angles, and where the bar passes the hand
const barShape=r=>{const mm=Math.max(5,Math.min(45,r*1000));let i=0;while(i<BARS.length-2&&BARS[i+1].r<mm)i++;const A=BARS[i],B=BARS[i+1],k=(mm-A.r)/(B.r-A.r),l=(x,y)=>x+(y-x)*k;return{f:A.f.map((f,q)=>f.map((x,w)=>l(x,B.f[q][w]))),th:A.th.map((x,q)=>l(x,B.th[q]))}};
// the wrist of a hand round the grip of gun W, in the gun's own axes: {v, Q}. left: the same grip in the other hand
const wrists=new Map();export function gripWrist(W,left){const k=W.id+(left?'l':'r');let w=wrists.get(k);if(w)return w;const g=W.gh||(W.gh=gunGrip(W)),b=g.bar,A=new Float64Array(3),B=new Float64Array(4);gripFrame(A,B,!left,barOf(b.r),...b.at,...b.ax,left?-.86:.86,0,.5);w={v:new THREE.Vector3(...A),Q:new THREE.Quaternion(...B),at:new THREE.Vector3(...b.at)};wrists.set(k,w);return w}
export function barOf(r){const mm=Math.round(Math.max(5,Math.min(45,r*1000)));let b=bars.get(mm);if(b)return b;let i=0;while(i<BARS.length-2&&BARS[i+1].r<mm)i++;const A=BARS[i],B=BARS[i+1],k=(mm-A.r)/(B.r-A.r),l=(x,y)=>x+(y-x)*k;b={r:mm/1000,c:l(A.c[0],B.c[0])/1000,n:mm/1000+.016,a:l(A.a,B.a)*D2,set:bakeShape({f:A.f.map((f,q)=>f.map((x,w)=>l(x,B.f[q][w]))),th:A.th.map((x,q)=>l(x,B.th[q]))})};bars.set(mm,b);return b}
// hand frame for a grip: p = point on the bar, z = along the bar on the thumb's side, n = where the palm looks. Writes position to P (3) and rotation to Q (4)
export function gripFrame(P,Q,right,b,px,py,pz,zx,zy,zz,nx,ny,nz){let l=1/(Math.hypot(zx,zy,zz)||1);zx*=l;zy*=l;zz*=l;const d=nx*zx+ny*zy+nz*zz;nx-=zx*d;ny-=zy*d;nz-=zz*d;l=Math.hypot(nx,ny,nz);if(l<1e-4){nx=zy;ny=-zx;nz=0;l=Math.hypot(nx,ny)||1}nx/=l;ny/=l;nz/=l;const g=right?1:-1,ex=g*(ny*zz-nz*zy),ey=g*(nz*zx-nx*zz),ez=g*(nx*zy-ny*zx),s=Math.sin(b.a),c=Math.cos(b.a),fx=zx*s+ex*c,fy=zy*s+ey*c,fz=zz*s+ez*c;handQ(Q,0,right,fx,fy,fz,nx,ny,nz);P[0]=px-fx*b.c-nx*b.n;P[1]=py-fy*b.c-ny*b.n;P[2]=pz-fz*b.c-nz*b.n;F3[0]=fx;F3[1]=fy;F3[2]=fz}
// hand frame for a palm laid on a surface: p = the point under the middle of the palm, f = where the fingers point, n = into the surface
export function palmFrame(P,Q,right,px,py,pz,fx,fy,fz,nx,ny,nz){let l=1/(Math.hypot(nx,ny,nz)||1);nx*=l;ny*=l;nz*=l;const d=fx*nx+fy*ny+fz*nz;fx-=nx*d;fy-=ny*d;fz-=nz*d;l=1/(Math.hypot(fx,fy,fz)||1);fx*=l;fy*=l;fz*=l;handQ(Q,0,right,fx,fy,fz,nx,ny,nz);P[0]=px-fx*.085-nx*.017;P[1]=py-fy*.085-ny*.017;P[2]=pz-fz*.085-nz*.017;F3[0]=fx;F3[1]=fy;F3[2]=fz}
// fingertips on a point: index and middle finger tips (shape press or point), or the pinch between thumb and index (shape pinch)
const TIPS={point:[.224,.012],press:[.205,.045],pinch:[.168,.078],sheet:[.15,.062],cig:[.19,.03]};
export function tipFrame(P,Q,right,shape,px,py,pz,fx,fy,fz,nx,ny,nz){const t=TIPS[shape]||TIPS.press;palmFrame(P,Q,right,0,0,0,fx,fy,fz,nx,ny,nz);const g=right?1:-1,l=1/(Math.hypot(nx,ny,nz)||1);let[a,b,c]=F3,x=nx*l,y=ny*l,z=nz*l;const ux=g*(b*z-c*y),uy=g*(c*x-a*z),uz=g*(a*y-b*x),u=shape==='point'||shape==='press'?.034:.02;P[0]=px-a*t[0]-x*t[1]-ux*u;P[1]=py-b*t[0]-y*t[1]-uy*u;P[2]=pz-c*t[0]-z*t[1]-uz*u}
export const F3=new Float64Array(3);
// ---- wrists: the forearm takes half of the roll, the rest of the bend stays inside what a wrist can do ----
const t=new Float64Array(12);
export function wrist(r,side,limit=1){const h=side?IX.hand_r:IX.hand_l,e=side?IX.lowerarm_r:IX.lowerarm_l,l=r.lq,o=h*4,RQ=rest.RQ;const T=rest.RT,L=Math.hypot(T[h*3],T[h*3+1],T[h*3+2])||1,ax=T[h*3]/L,ay=T[h*3+1]/L,az=T[h*3+2]/L;
  // turn of the hand against its rest, in the axes of the forearm
  t[0]=-RQ[o];t[1]=-RQ[o+1];t[2]=-RQ[o+2];t[3]=RQ[o+3];qm(t,4,l,o,t,0);if(t[7]<0)for(let k=4;k<8;k++)t[k]=-t[k];const tw=2*Math.atan2(t[4]*ax+t[5]*ay+t[6]*az,t[7]);const give=Math.max(-1.15,Math.min(1.15,tw*.55));
  qax(t,0,ax,ay,az,-give);qm(t,4,t,0,t,4);if(limit){ // what is left: roll about the forearm, then bend
    const lw=limit>1?.75+limit-1.22:.75,w=Math.max(-lw,Math.min(lw,tw-give));qax(t,0,ax,ay,az,-(tw-give));qm(t,8,t,4,t,0);const a=2*Math.acos(Math.min(1,Math.abs(t[11]))),mx=limit>1?limit:1.22;if(a>mx){const s=Math.sin(mx/2)/(Math.sin(a/2)||1)*(t[11]<0?-1:1);t[8]*=s;t[9]*=s;t[10]*=s;t[11]=Math.cos(mx/2)}qax(t,0,ax,ay,az,w);qm(t,4,t,8,t,0)}
  qm(l,o,t,4,RQ,o);qax(t,0,ax,ay,az,give);qm(t,4,l,e*4,t,0);for(let k=0;k<4;k++)l[e*4+k]=t[4+k]}
// ---- a free hand is never stiff: it lags a little behind the arm, hangs straight when the arm hangs, and the wrist drifts slowly. S = the person, i = side, k = how free the hand is ----
const w9=new Float64Array(16);
export function looseHand(S,i,k,dt){const r=S.r,h=i?IX.hand_r:IX.hand_l,H=h*4,e=(i?IX.lowerarm_r:IX.lowerarm_l),q=r.gq,l=r.lq,RQ=rest.RQ,A=(S.lhq??=[new Float64Array(5),new Float64Array(5)])[i];
  // straight wrist for a hanging arm
  const fy=(r.gp[h*3+1]-r.gp[e*3+1])/(Math.hypot(r.gp[h*3]-r.gp[e*3],r.gp[h*3+1]-r.gp[e*3+1],r.gp[h*3+2]-r.gp[e*3+2])||1),hang=Math.max(0,Math.min(1,(-fy-.55)/.35)),T=S.t,sd=S.seed+i*17.3;
  for(let c=0;c<4;c++)w9[c]=l[H+c];if(hang>0){// keep the roll, take most of the bend away
    const L=rest.RT,n=Math.hypot(L[h*3],L[h*3+1],L[h*3+2])||1,ax=L[h*3]/n,ay=L[h*3+1]/n,az=L[h*3+2]/n;t[0]=-RQ[H];t[1]=-RQ[H+1];t[2]=-RQ[H+2];t[3]=RQ[H+3];qm(t,4,w9,0,t,0);if(t[7]<0)for(let c=4;c<8;c++)t[c]=-t[c];const tw=2*Math.atan2(t[4]*ax+t[5]*ay+t[6]*az,t[7]);qax(t,0,ax,ay,az,tw);qm(t,8,t,0,RQ,H);nlerp(w9,0,t,8,hang*.62*k)}
  // a hanging hand: palm to the thigh, thumb ahead beside the index finger. Everybody turns it a little differently
  if(hang>0&&!S.nopalm){const cy=Math.cos(S.yaw),sy=Math.sin(S.yaw),m=i?1:-1,a=.2+.17*Math.sin(sd*3.1)+.05*Math.sin(T*.19+sd),u=Math.cos(a)*m,v=-Math.sin(a);let x=r.gp[h*3]-r.gp[e*3],y=r.gp[h*3+1]-r.gp[e*3+1],z=r.gp[h*3+2]-r.gp[e*3+2];const l=1/(Math.hypot(x,y,z)||1);x=x*l+sy*.06;y=y*l-.35;z=z*l+cy*.06;handQ(t,0,i===1,x,y,z,u*cy+v*sy,0,-u*sy+v*cy);const g=e*4;t[4]=-q[g];t[5]=-q[g+1];t[6]=-q[g+2];t[7]=q[g+3];qm(t,8,t,4,t,0);nlerp(w9,0,t,8,hang*.86*k)}
  // slow drift: the hand sinks and lifts, and turns a little
  const a=(Math.sin(T*.71+sd)*.5+Math.sin(T*1.33+sd*2.1)*.3)*.075*k,b=(Math.sin(T*.53+sd*1.7)+.5*Math.sin(T*1.13+sd))*.045*k;qax(t,0,0,0,1,a);qm(t,4,w9,0,t,0);qax(t,0,0,1,0,b);qm(w9,0,t,4,t,0);
  qm(w9,4,q,e*4,w9,0); // where the hand would look now
  // follow through
  if(A[4]&&dt>0&&dt<.2){let d=0;for(let c=0;c<4;c++)d+=A[c]*w9[4+c];if(d<0)for(let c=0;c<4;c++)A[c]=-A[c];d=Math.min(1,Math.abs(d));nlerp(A,0,w9,4,1-Math.exp(-17*dt));d=0;for(let c=0;c<4;c++)d+=A[c]*w9[4+c];const an=2*Math.acos(Math.min(1,Math.abs(d))),mx=.38;if(an>mx)nlerp(A,0,w9,4,1-mx/an);nlerp(w9,4,A,0,k)}else for(let c=0;c<4;c++)A[c]=w9[4+c];A[4]=1;for(let c=0;c<4;c++)A[c]=A[c]+(w9[4+c]-A[c])*(1-k);r.setG(h,w9,4)}
// ---- hands on a gun. Everything is measured on the model once per weapon: where its grip and its fore-end are and how thick, then both hands close round
// that, and the index finger is solved so that it lies on the trigger. In the weapon's own space: +z muzzle, +y up, +x left. ----
const gunCache=new Map(),TIP=new Float64Array(3),fq=new Float64Array(12);
const tipOf=(set,h,f,P,Q)=>{for(let e=0;e<4;e++)fq[e]=Q[e];TIP[0]=P[0];TIP[1]=P[1];TIP[2]=P[2];const T=rest.RT;let j=0;for(let k=0;k<4;k++){j=k<3?FX[h*15+f*3+k]:j+1;rot(fq,4,fq,0,T[j*3],T[j*3+1],T[j*3+2]);TIP[0]+=fq[4];TIP[1]+=fq[5];TIP[2]+=fq[6];if(k<3){qm(fq,8,fq,0,set,(h*15+f*3+k)*4);for(let e=0;e<4;e++)fq[e]=fq[8+e]}}};
// the outline of the model cut by a plane (axis 1 = level, 2 = across the barrel), as the box round the points inside the window
const cut=(tris,ax,v,ok)=>{let a=1e9,b=-1e9,c=1e9,d=-1e9,n=0;const o=ax===1?2:1;for(let i=0;i<tris.length;i+=9)for(let k=0;k<3;k++){const p=i+k*3,q=i+(k+1)%3*3,u=tris[p+ax]-v,w=tris[q+ax]-v;if(u>0===w>0)continue;const s=u/(u-w),x=tris[p]+(tris[q]-tris[p])*s,y=tris[p+o]+(tris[q+o]-tris[p+o])*s;if(!ok(x,y))continue;n++;a=Math.min(a,x);b=Math.max(b,x);c=Math.min(c,y);d=Math.max(d,y)}return n>3?{x0:a,x1:b,a0:c,a1:d}:null};
export function gunGrip(W){let g=gunCache.get(W.id);if(g)return g;const o=W.obj;o.updateMatrixWorld(true);const inv=m0.copy(o.matrixWorld).invert(),v=p0,tris=[],mv=[];o.traverse(m=>{if(!m.isMesh||m===W.liteM||m===W.mF||m===W.mN)return;let k=m;while(k&&k!==o&&k!==W.mag)k=k.parent;const out=k===W.mag&&W.mag?mv:tris,p=m.geometry.attributes.position,ix=m.geometry.index;for(let i=0,c=ix?ix.count:p.count;i<c;i++){v.fromBufferAttribute(p,ix?ix.getX(i):i).applyMatrix4(m.matrixWorld).applyMatrix4(inv);out.push(v.x,v.y,v.z)}});
  const pist=W.def.hold==='pistol',t=W.trig?o.worldToLocal(W.trig.getWorldPosition(new THREE.Vector3())):new THREE.Vector3(0,.01,.045);
  // the grip: two level cuts below the trigger give its line and its thickness
  const back=(x,z)=>Math.abs(x)<.04&&z<t.z-.018&&z>t.z-.2,hi=(cut(tris,1,t.y-.036,back)?.a1??-1)<t.z-.052?.028:0,y1=t.y-.036+hi,c1=cut(tris,1,y1,back),c2=cut(tris,1,y1-.03,back);let ax=[0,1,.3],at=[0,t.y-.045,t.z-.055],r=.02;
  if(c1){const f2=c2?c2.a1:c1.a1-.012,bk=c2&&!hi?c1.a0-c2.a0:0,df=c1.a1-f2,dz=hi?.02:Math.max(.005,Math.min(.05,df>bk+.014&&c2?Math.max(bk,.009):Math.max(df,Math.min(bk,.018)))),f1=f2+dz,l=Math.hypot(.03,dz),sl=.03/l,th=Math.min(.056,Math.min(f1-c1.a0,.09)*sl);ax=[0,.03/l,dz/l];r=Math.max(.0165,Math.min(.024,(c1.x1-c1.x0+th)/4));const fz=y=>f1-(y1-y)*dz/.03,my=Math.min(t.y-.012,Math.max(t.y-.046+hi*.6,y1+(dz>.02?(t.z-.036-f1)*.03/dz:0)));at=[0,my,fz(my)-Math.max(r,th*.5)/sl];if(hi)at=[0,t.y-.004,t.z-.078]}
  g={bar:{at,ax,r}};const br=barOf(r),R={q:new Float64Array(4),p:new Float64Array(3)};gripFrame(R.p,R.q,true,br,...at,...ax,.86,0,.5);
  // index finger: on the trigger, and lying along the frame above the guard
  const base=SHAPES.trigger.f[0],BR=barShape(r),solve=(tx,ty,tz,st)=>{let b=st,be=1e9,S=null;const err=q=>{const s=bakeShape({f:[[q[0],q[1],q[1]*.45,q[2]],BR.f[1],BR.f[2],BR.f[3]],th:BR.th});tipOf(s,1,0,R.p,R.q);const e=(TIP[0]-tx)**2+(TIP[1]-ty)**2+(TIP[2]-tz)**2;if(e<be){be=e;b=q;S=s}return e};err(b);for(let h=16;h>1.5;h*=.6)for(let k=0;k<3;k++)for(const d of[-h,h]){const q=b.slice();q[k]+=d;if(q[0]<-10||q[0]>80||q[1]<4||q[1]>100||Math.abs(q[2])>16)continue;err(q)}return S};
  R.on=solve(.013,t.y-.012,t.z+.004,base.slice(0,2).concat(4));R.off=solve(-.024,t.y+.012,t.z+.04,[6,12,4]);R.v=new THREE.Vector3(...R.p);R.Q=new THREE.Quaternion(...R.q);g.r=R;
  // the other hand
  const L={q:new Float64Array(4),p:new Float64Array(3)},gl=W.glP;let set=null;
  if(pist){const rr=Math.min(.034,r+.01),b=barOf(rr);gripFrame(L.p,L.q,false,{...b,a:.42},at[0]-.004,at[1]-.008,at[2]+.007,...ax,-.95,0,-.05);set=b.set}
  else if(gl){const mag=W.magP&&Math.abs(W.magP.z-gl.z)<.05&&mv.length?cut(mv,1,gl.y-.045,()=>true):null,vg=mag?null:cut(tris,1,gl.y-.036,(x,z)=>Math.abs(z-gl.z)<.075&&Math.abs(x)<.035);
    if(mag){const z=(mag.a0+mag.a1)/2,b=barOf(Math.min(.026,(mag.x1-mag.x0+mag.a1-mag.a0)/4+.002));gripFrame(L.p,L.q,false,{...b,a:.35},0,gl.y-.035,z,.12,1,-.12,-.75,0,-.55);set=b.set}
    else if(vg&&vg.a1-vg.a0<.062&&vg.a1-vg.a0>.015){const b=barOf(Math.max(.014,Math.min(.026,(vg.x1-vg.x0+vg.a1-vg.a0)/4)));gripFrame(L.p,L.q,false,{...b,a:.4},0,gl.y-.012,(vg.a0+vg.a1)/2,.12,1,-.12,-.75,0,-.55);set=b.set}
    else{const c=cut(tris,2,gl.z,(x,y)=>Math.abs(x)<.05&&y>gl.y-.055&&y<gl.y+.06)||{x0:-.024,x1:.024,a0:gl.y-.025,a1:gl.y+.025},w=c.x1-c.x0,h=Math.min(c.a1-c.a0,w*1.25),rr=Math.max(.02,Math.min(.03,(w+h)/4)),b=barOf(Math.min(.036,rr*1.15));gripFrame(L.p,L.q,false,{...b,n:rr+.013,a:.72},0,c.a0+h*.5,gl.z,0,0,1,-.42,1,0);set=b.set}}
  if(set){L.set=set;L.v=new THREE.Vector3(...L.p);L.Q=new THREE.Quaternion(...L.q);g.l=L}
  gunCache.set(W.id,g);return g}
// where the fingers and the palm of a hand turned by q look, for the arm solver
const AR={q:null,f:[0,0,0],n:[0,0,0],pole:null,w:1,cl:0},iq=new Float64Array(8);
function handAxes(q,i){const G=rest.G,o=(i?IX.hand_r:IX.hand_l)*4;iq[0]=-G[o];iq[1]=-G[o+1];iq[2]=-G[o+2];iq[3]=G[o+3];qm(iq,4,q,0,iq,0);rot(AR.f,0,iq,4,i?-1:1,0,0);rot(AR.n,0,iq,4,0,-1,0);AR.q=q}
// ---- reaching ----
const P=new Float64Array(3),Q=new Float64Array(4),p0=new THREE.Vector3(),n0=new THREE.Vector3(),z0=new THREE.Vector3(),m0=new THREE.Matrix4(),q0=new THREE.Quaternion(),pv=new Float64Array(3);
const v3=(a,o)=>a.isVector3?o.copy(a):o.set(a[0],a[1],a[2]),sm=x=>{x=x<0?0:x>1?1:x;return x*x*(3-2*x)};
const SIDE=s=>s==='r'||s===1?1:0;
class Hands{
  // put a hand somewhere and keep it there: ch.reach('l'|'r', o) -> the hold, which may be changed while it runs.
  // o.at = point (Vector3, [x,y,z]); o.on = Object3D whose own axes `at`, `n`, `f`, `z` are given in (moves with it); without it they are world axes
  // o.n = where the palm looks. Then ONE of: o.z = along a bar on the thumb's side, with o.r = its radius in metres (closes the fingers round it);
  // o.f = where the fingers point (palm flat on a surface); o.tip = true with o.f: the finger tips touch the point instead of the palm
  // o.shape = finger shape (SHAPES), o.t = seconds to get there, o.k = 0..1 how much, o.pole = [x,y,z] where the elbow would like to point (body axes, x to the left; leave it out and it finds its own place),
  // o.let = how many arm lengths away the thing may be before the hand lets go of it (1.08; doors .98),
  // o.face = true when the hand belongs at the face or the head (else the arm keeps away from it)
  reach(s,o){const i=SIDE(s),R=this.rc??=[null,null],old=R[i];const h={w:old?old.w:0,t:.28,k:1,...o};if(h.z){h.bar=barOf(h.r??.015)}h.set=h.shape?HAND[h.shape]||HAND.cup:h.bar?h.bar.set:HAND.wipe;h.pre=mix(h.set,HAND.open,h.bar||h.tip?.45:.1);if(old&&old.w>.01&&!o.snap){h.from=old.pq?.slice();h.fw=1}if(o.snap)h.w=h.k;R[i]=h;return h}
  // let go
  release(s,t=.25){const R=this.rc;if(!R)return;for(const i of s===undefined?[0,1]:[SIDE(s)]){const h=R[i];if(h){h.out=1;h.t=t}}}
  // both hands on one thing: g = {l:{at,z|f,n,r,shape}, r:{...}} in the thing's own axes. Without g it uses obj.userData.grips
  bothHands(obj,g,o={}){g??=obj.userData?.grips;if(!g)return;for(const s of['l','r'])if(g[s])this.reach(s,{on:obj,...g[s],...o})}
  // both hands on a steering wheel. node: origin at the hub, z along the steering column toward the driver, rim = {r: radius to the middle of the rim, t: half its thickness}.
  // Call it every frame with a = how far the node is turned about its z. The hands turn with the wheel up to about 50 degrees, then the rim slides through them. one = 'l' or 'r' for one hand
  wheel(node,a=0,rim=node.userData?.rim||{r:.175,t:.014},one){const e=node.matrixWorld.elements,/* where the top of the wheel is in its own axes: they differ from car to car */top=Math.atan2(e[5],e[1])-Math.PI/2,k=Math.max(-.9,Math.min(.9,a));for(let i=0;i<2;i++){const s=i?'r':'l';if(one&&one!==s)continue;const f0=(i?.2:Math.PI-.2)+k,f=f0+top,c=Math.cos(f),n=Math.sin(f),g=i?1:-1;let h=this.rc?.[i];if(!h||h.on!==node||h.out)h=this.reach(s,{on:node,at:[0,0,0],n:[0,0,-1],z:[0,1,0],r:rim.t});h.at=[c*rim.r,n*rim.r,0];h.z=[-n*g,c*g,0];h.n=[-c,-n,-.45-1.1*Math.max(0,Math.sin(f0))]}}
  // For a film's own frame code, called AFTER ch.update (also after bones were turned by hand): the wrist to p, fingers toward f, palm toward n (world, Vector3 or [x,y,z]); done at once.
  // o.pole = where the elbow would like to be (world direction), o.w = weight, o.shape = finger shape or o.curl 0 open .. .5 at rest .. 1 fist, o.palm = true: p is where the middle of the palm lies, o.face = the hand belongs at the face.
  handTo(s,p,f,n,o={}){const S=this,r=S.r,i=SIDE(s),w=o.w??1;if(w<.01||!S.boneOK)return;if(S.ext){for(let j=1;j<N;j++){const q=S.bl[j].quaternion,k=j*4;r.lq[k]=q._x;r.lq[k+1]=q._y;r.lq[k+2]=q._z;r.lq[k+3]=q._w}r.has.fill(0);r.fk()}
    v3(p,p0);v3(f,z0).normalize();v3(n,n0).addScaledVector(z0,-n0.dot(z0));if(n0.lengthSq()<1e-6)n0.set(0,-1,0).addScaledVector(z0,z0.y);n0.normalize();const T=S.t||0,sd=S.seed+i*7,a=.022*(Math.sin(T*.8+sd)+.5*Math.sin(T*1.7+sd*2));z0.addScaledVector(n0,a);
    if(o.q){/* the wrist is known exactly */P[0]=p0.x;P[1]=p0.y;P[2]=p0.z;Q[0]=o.q.x;Q[1]=o.q.y;Q[2]=o.q.z;Q[3]=o.q.w}else if(o.palm)palmFrame(P,Q,!!i,p0.x,p0.y,p0.z,z0.x,z0.y,z0.z,n0.x,n0.y,n0.z);else{P[0]=p0.x;P[1]=p0.y;P[2]=p0.z;handQ(Q,0,i,z0.x,z0.y,z0.z,n0.x,n0.y,n0.z)}
    handAxes(Q,i);const e=o.pole;let x,y,z;if(e){x=e.x??e[0];y=e.y??e[1];z=e.z??e[2]}else{const g=i?-1:1,c=Math.cos(S.yaw),d=Math.sin(S.yaw);x=.45*g*c-.25*d;y=-.75;z=-.45*g*d-.25*c}AR.pole=[x,y,z];AR.w=w;AR.prev=(S.hpv??=[new Float64Array(6),new Float64Array(6)])[i];AR.ground=S.pos.y;AR.M=S.meas||STD;AR.hk=o.face?0:.8;arm(r,i,P[0],P[1],P[2],AR);
    let F=o.shape&&HAND[o.shape];if(!F&&o.curl!=null){const c=Math.max(0,Math.min(1,o.curl+.05*Math.sin(T*.6+sd)));F=c<.5?mix(HAND.open,HAND.relax,c*2):mix(HAND.relax,HAND.fist,c*2-1)}if(F)S.fingers(i,F,w);S.write();S.ext=true}
  // the other way round: a thing held in the hand follows the hand. g = {at,z,n,r,shape} in the thing's own axes (or userData.grip)
  hold(s,obj,g){const i=SIDE(s);g??=obj.userData?.grip||{at:[0,0,0],z:[0,1,0],n:[1,0,0],r:.012};const at=v3(g.at,p0),n=v3(g.n,n0);if(g.z){const z=v3(g.z,z0);gripFrame(P,Q,!!i,barOf(g.r??.015),at.x,at.y,at.z,z.x,z.y,z.z,n.x,n.y,n.z)}else{const f=v3(g.f,z0);(g.tip?tipFrame(P,Q,!!i,g.shape,at.x,at.y,at.z,f.x,f.y,f.z,n.x,n.y,n.z):palmFrame(P,Q,!!i,at.x,at.y,at.z,f.x,f.y,f.z,n.x,n.y,n.z))}
    q0.set(Q[0],Q[1],Q[2],Q[3]);m0.compose(p0.set(P[0],P[1],P[2]),q0,z0.set(1,1,1)).invert();const b=this.b[i?'hand_r':'hand_l'];b.add(obj);m0.decompose(obj.position,obj.quaternion,p0);obj.visible=true;obj.updateMatrix();(this.held??=[null,null])[i]=obj;(this.hs??=[null,null])[i]=g.shape?HAND[g.shape]:g.z?barOf(g.r??.015).set:HAND.sheet;this.ver++;return obj}
  // opens the hand; the thing stays in the scene where it is (or is handed back if keep is false)
  unhold(s,keep){const i=SIDE(s),o=this.held?.[i];if(this.hs)this.hs[i]=null;if(!o)return null;this.held[i]=null;if(keep){o.updateWorldMatrix(true,false);o.matrixWorld.decompose(o.position,o.quaternion,p0);keep.add?.(o)}else o.parent?.remove(o);return o}
  // only the fingers: ch.shape('r','point') until ch.shape('r',null)
  shape(s,n){(this.hs??=[null,null])[SIDE(s)]=n?HAND[n]||null:null}
  // where the hand of a reach would sit right now -> P, Q, F3
  target(h,i){let at=h.at.isVector3||!h.at.getWorldPosition?v3(h.at,p0):h.at.getWorldPosition(p0),n=v3(h.n||[0,0,1],n0),z=v3(h.z||h.f||[0,1,0],z0);if(h.on){const m=h.on.matrixWorld;at.applyMatrix4(m);n.transformDirection(m);z.transformDirection(m)}
    if(h.bar)gripFrame(P,Q,!!i,h.bar,at.x,at.y,at.z,z.x,z.y,z.z,n.x,n.y,n.z);else if(h.tip)tipFrame(P,Q,!!i,h.shape,at.x,at.y,at.z,z.x,z.y,z.z,n.x,n.y,n.z);else palmFrame(P,Q,!!i,at.x,at.y,at.z,z.x,z.y,z.z,n.x,n.y,n.z)}
  // called by update() after the arms are placed
  reachArms(dt){const S=this,R=S.rc,r=S.r;if(!R)return;let lx=0,lz=0,lm=0;for(let i=0;i<2;i++){const h=R[i];if(!h)continue;h.w=h.out?h.w-dt/h.t:Math.min(h.k,h.w+dt/h.t);if(h.w<=0&&h.out){R[i]=null;continue}if(h.w<=0)continue;const s=i?'r':'l';if(S.lim?.has(s))continue;S.target(h,i);if(h.from){h.fw-=dt/h.t;if(h.fw<=0)h.from=null;else{const e=sm(h.fw);for(let k=0;k<3;k++)P[k]+=(h.from[k]-P[k])*e;nlerp(Q,0,h.from,3,e)}}
      let w=sm(h.w/(h.k||1))*h.k;const a=IX['upperarm_'+s],b=IX['lowerarm_'+s],c=IX['hand_'+s],p=r.gp,A=a*3,cy=Math.cos(S.yaw),sy=Math.sin(S.yaw),g=i?-1:1;
      // the elbow hangs down and out, and swings so that the forearm runs straight into the hand
      let x=.45*g,y=-.75,z=-.25;if(h.pole){x=h.pole[0];y=h.pole[1];z=h.pole[2]}const X=x*cy+z*sy,Z=-x*sy+z*cy,u=h.pole?.35:.9;const dx=P[0]-p[A],dy=P[1]-p[A+1],dz=P[2]-p[A+2],d=Math.hypot(dx,dy,dz);pv[0]=X-F3[0]*u;pv[1]=y-F3[1]*u;pv[2]=Z-F3[2]*u;
      // a little arc on the way, so the hand does not slide along a line
      const arc=Math.sin(Math.PI*w)*.05*(h.from?0:1);
      {const L0=r.lay,len=(L0?(L0[a][4]+L0[b][4])*.985:.5)*(r.s||1),hl=Math.hypot(dx,dz)||1,ux=dx/hl,uz=dz/hl,/* what lies out of reach is let go: no arm is pulled straight after a thing that moves away */lost=h.stiff||h.far?0:sm(Math.max(0,Math.min(1,(d/len-(h.let??1.08))/.14)));w*=1-lost;h.lost=lost;const q=Math.max(0,Math.min(h.let?.14:.24,(S.rlx||0)*ux+(S.rlz||0)*uz+(d-len*(h.let?.92:1))*1.3))*(1-lost);if(q>0&&!h.stiff/* a man at attention does not follow his hand */){lx+=ux*q*w;lz+=uz*q*w;lm=Math.max(lm,q*w)}}
      handAxes(Q,i);AR.pole=[X,y,Z];AR.w=w;AR.prev=(S.rpv??=[new Float64Array(6),new Float64Array(6)])[i];if(h.w<=dt/h.t+1e-6&&!h.from)AR.prev[3]=0;AR.ground=S.pos.y;AR.M=S.meas||STD;AR.hk=h.face?0:.8;arm(r,i,P[0],P[1]+arc,P[2],AR);const cl=sm((w-.62)/.38);S.fingers(i,h.pre,sm(w*2.5)*(1-cl));if(cl>0)S.fingers(i,h.set,cl);h.pq??=new Float64Array(7);for(let k=0;k<3;k++)h.pq[k]=P[k];for(let k=0;k<4;k++)h.pq[3+k]=Q[k]}
    // too far for the arm: the chest follows (used in the next frame). Two hands on the same table ask for one lean, not for two:
    // added up they pushed him further with every frame until his head lay in the table
    {const l=Math.hypot(lx,lz);if(l>lm&&l>0){lx*=lm/l;lz*=lm/l}}
    S.rlx=(S.rlx||0)+(lx-(S.rlx||0))*Math.min(1,dt*9);S.rlz=(S.rlz||0)+(lz-(S.rlz||0))*Math.min(1,dt*9)}
  // true once a reaching hand has arrived
  arrived(s){const h=this.rc?.[SIDE(s)];return !!h&&h.w>=h.k-.02&&!h.out}
}
export const addHands=C=>{for(const k of Object.getOwnPropertyNames(Hands.prototype))if(k!=='constructor'&&!Object.hasOwn(C.prototype,k))C.prototype[k]=Hands.prototype[k]};
