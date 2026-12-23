// Where people sit in a vehicle and how they fold to fit: hips on the real cushion, trunk laid back until the head clears the roof,
// feet on the floor, hands on the wheel or in the lap. All in vehicle space (x left, y up, z forward). Nobody is ever scaled.
// ROOF is measured from the models: `node tools/props_seats.mjs --roof` prints it, `node tools/props_seats.mjs` checks every body in every seat.
import * as THREE from 'three';
const V=(x,y,z)=>new THREE.Vector3(x,y,z),Q=()=>new THREE.Quaternion();
// s: hips [x,y,z] by seat, f: floor, a: lean of the seat back (radians), w: middle of the steering wheel. Seats past the list are out of sight (cargo box, armour, blind glass).
const C=(s,f,a,w)=>({s,f,a,w});
export const SEATS={
 sedan:C([[.38,.47,.04],[-.38,.47,.04],[.34,.45,-.70],[-.34,.45,-.70]],.29,.26,[.38,.87,.32]),
 sedan2:C([[.38,.47,.06],[-.38,.47,.06],[.34,.45,-.84],[-.34,.45,-.84]],.29,.26,[.38,.89,.38]),
 suv:C([[.42,.73,.12],[-.42,.73,.12],[.36,.71,-.84],[-.36,.71,-.84]],.49,.22,[.42,1.07,.46]),
 pickup:C([[.42,.73,.32],[-.42,.73,.32]],.49,.22,[.42,1.07,.66]),
 van:C([[.45,.98,.96],[-.45,.98,.96]],.62,.14,[.45,1.17,1.34]),
 truck:C([[.5,1.34,2.19],[-.5,1.34,2.19]],1.12,.12,[.5,1.55,2.62]),
 bus:C([[.62,1.2,4.54],[.72,1.18,3.24],[-.72,1.18,2.39],[.72,1.18,1.54]],.86,.12,[.62,1.27,4.84])};
SEATS.patrol=SEATS.suv;
// lowest underside of the roof above each seat, from Z0 behind the hips (m) forward in steps of DZ
export const Z0=-.6,DZ=.05;
export const ROOF={
 sedan:[[1.387,1.386,1.385,1.384,1.383,1.382,1.381,1.38,1.379,1.378,1.376,1.375,1.374,1.373,1.372,1.37,1.356,1.367,1.335,1.304],[1.387,1.386,1.385,1.384,1.383,1.382,1.381,1.38,1.379,1.378,1.376,1.375,1.374,1.373,1.372,1.37,1.356,1.367,1.335,1.304],[1.201,1.23,1.26,1.289,1.319,1.348,1.378,1.369,1.388,1.393,1.392,1.391,1.39,1.389,1.388,1.387,1.386,1.385,1.384,1.383],[1.201,1.23,1.26,1.289,1.319,1.348,1.378,1.369,1.388,1.393,1.392,1.391,1.39,1.389,1.388,1.387,1.386,1.385,1.384,1.383]],
 sedan2:[[1.386,1.385,1.385,1.384,1.383,1.383,1.382,1.382,1.381,1.38,1.38,1.379,1.379,1.378,1.377,1.377,1.376,1.375,1.361,1.371],[1.386,1.385,1.385,1.384,1.383,1.383,1.382,1.382,1.381,1.38,1.38,1.379,1.379,1.378,1.377,1.377,1.376,1.375,1.361,1.371],[1.301,1.342,1.382,1.378,1.393,1.394,1.393,1.392,1.392,1.391,1.391,1.39,1.389,1.389,1.388,1.388,1.387,1.386,1.386,1.385],[1.301,1.342,1.382,1.378,1.393,1.394,1.393,1.392,1.392,1.391,1.391,1.39,1.389,1.389,1.388,1.388,1.387,1.386,1.386,1.385]],
 suv:[[1.721,1.72,1.719,1.719,1.718,1.717,1.716,1.715,1.714,1.714,1.713,1.712,1.711,1.71,1.71,1.709,1.708,1.707,1.706,1.698],[1.721,1.72,1.719,1.719,1.718,1.717,1.716,1.715,1.714,1.714,1.713,1.712,1.711,1.71,1.71,1.709,1.708,1.707,1.706,1.698],[1.737,1.736,1.735,1.734,1.733,1.733,1.732,1.731,1.73,1.729,1.729,1.728,1.727,1.726,1.725,1.724,1.724,1.723,1.722,1.721],[1.737,1.736,1.735,1.734,1.733,1.733,1.732,1.731,1.73,1.729,1.729,1.728,1.727,1.726,1.725,1.724,1.724,1.723,1.722,1.721]],
 pickup:[[1.709,1.708,1.707,1.706,1.704,1.703,1.702,1.701,1.699,1.698,1.697,1.696,1.694,1.693,1.692,1.691,1.689,1.688,1.687,1.678],[1.709,1.708,1.707,1.706,1.704,1.703,1.702,1.701,1.699,1.698,1.697,1.696,1.694,1.693,1.692,1.691,1.689,1.688,1.687,1.678]],
 van:[[2.335,2.335,2.334,2.334,2.333,2.24,2.24,2.24,2.24,2.24,2.24,2.24,2.236,2.218,2.199,2.181,2.162,2.144,2.082,2.072],[2.335,2.335,2.334,2.334,2.333,2.24,2.24,2.24,2.24,2.24,2.24,2.24,2.236,2.218,2.199,2.181,2.162,2.144,2.082,2.072]],
 truck:[[2.7,2.7,2.7,2.573,2.599,2.5,2.5,2.5,2.5,2.5,2.5,2.5,2.5,2.5,2.5,2.5,2.5,2.5,2.5,2.5],[2.7,2.7,2.7,2.573,2.599,2.5,2.5,2.5,2.5,2.5,2.5,2.5,2.5,2.5,2.5,2.5,2.5,2.5,2.5,2.5]],
 bus:[[2.885,2.885,2.885,2.885,2.885,2.885,2.885,2.885,2.885,2.885,2.885,2.885,2.885,2.885,2.885,2.885,2.885,2.885,2.92,2.92],[2.885,2.885,2.885,2.885,2.885,2.885,2.885,2.885,2.885,2.885,2.885,2.885,2.885,2.885,2.885,2.885,2.885,2.885,2.885,2.885],[2.885,2.885,2.885,2.885,2.885,2.885,2.885,2.885,2.885,2.885,2.885,2.885,2.885,2.885,2.885,2.885,2.885,2.885,2.885,2.885],[2.885,2.885,2.885,2.885,2.885,2.885,2.885,2.885,2.885,2.885,2.885,2.885,2.885,2.885,2.885,2.885,2.885,2.885,2.885,2.885]],
};
// trunk (hips to head joint) and head (joint to top of hair, hat or helmet) by body
const BODY={heavy:[.7,.30],bheem_f:[.6,.24],civ_f1:[.6,.24],civ_f2:[.6,.24],suit_f:[.6,.24]},MAN=[.645,.275],GAP=.04;
const cache=new Map();
// {x,y,z,a,nod}: hips, lean of the trunk, chin down
export function fit(veh,i,id){const key=veh+i+(BODY[id]?id:'m');let r=cache.get(key);if(r)return r;const S=SEATS[veh],p=S?.s[i];if(!p){cache.set(key,null);return null}
  const[L,T]=BODY[id]||MAN,R=(ROOF[veh==='patrol'?'suv':veh]||[])[i],at=z=>{if(!R)return 9;const k=(z-p[2]-Z0)/DZ,j=Math.max(0,Math.min(R.length-2,Math.floor(k))),u=Math.max(0,Math.min(1,k-j));return R[j]*(1-u)+R[j+1]*u};
  const room=(dy,dz,a,n)=>{const y=p[1]-dy+Math.cos(a)*L,z=p[2]+dz-Math.sin(a)*L,c=Math.cos(n),s=Math.sin(n);let m=9;for(const[f,b]of[[1,0],[.93,-.09],[.93,.09],[.6,-.13],[.6,.12]]){const fy=T*f*c-b*s,fz=T*f*s+b*c;m=Math.min(m,at(z+fz)-y-fy)}return m-GAP};
  // the seat gives a little, then the back goes down, then the hips slide on, last the chin drops
  let best=null;for(const n of[0,.12,.24,.36])for(const dz of[0,.05,.1])for(const dy of[0,.03,.06])for(let a=S.a;a<S.a+.3;a+=.04){const m=room(dy,dz,a,n);const q={x:p[0],y:p[1]-dy,z:p[2]+dz,a,nod:n,room:m,c:dy*5+dz*4+(a-S.a)*1.2+n*2};if(m>=0?(!best||best.room<0||q.c<best.c):(!best||best.room<0&&m>best.room))best=q}
  best.f=S.f;best.w=i===0?S.w:null;cache.set(key,best);return best}
// feet of the standing root that puts the hips of the sitting clips on the seat
export const rootOf=(p,out)=>out.set(p[0],p[1]-.52,p[2]+.31);
const v=V(),t=V(),pole=V(),q=Q(),qi=Q(),ax=V(),hl=Q(),hr=Q(),P=V();
// fold a character (after its clip has been laid on) onto its seat. ch.root stands at rootOf(seat) in vehicle space.
export function sit(ch,f,base,steer=0,limbs=true,hands=true){const b=ch.b;if(!b.pelvis||!b.Head)return;if(limbs)foot(ch);const M=ch.root.matrixWorld,rq=ch.root.quaternion,loc=(x,y,z)=>t.set(x-base.x,y-base.y,z-base.z).applyMatrix4(M);
  b.hand_l.matrixWorld.decompose(v,hl,P);b.hand_r.matrixWorld.decompose(v,hr,P);
  b.pelvis.parent.worldToLocal(loc(f.x,f.y,f.z));b.pelvis.position.copy(t);b.pelvis.updateMatrixWorld(true);
  v.setFromMatrixPosition(b.neck_01.matrixWorld).sub(P.setFromMatrixPosition(b.pelvis.matrixWorld)).applyQuaternion(qi.copy(rq).invert());const d=f.a-Math.atan2(-v.z,v.y);
  ax.set(1,0,0).applyQuaternion(rq);ch.wrot(b.pelvis,q.setFromAxisAngle(ax,-d));ch.wrot(b.neck_01,q.setFromAxisAngle(ax,d*.55+f.nod*.6));ch.wrot(b.Head,q.setFromAxisAngle(ax,d*.45+f.nod*.4));
  if(!limbs)return;
  for(const s of['l','r']){const k=s==='l'?1:-1,T=b['thigh_'+s],K=b['calf_'+s],F=b['foot_'+s],A=.79*len(ch,T,K,F),y=f.f+.085,h=f.y-.03-y;
    ch.limb(T,K,F,loc(f.x+k*(f.w?.13:.12),y,f.z+Math.sqrt(Math.max(.05,A*A-h*h))+(f.w&&k<0?.05:0)),pole.set(k*.12,1,.35).applyQuaternion(rq));ch.wset(F,q.copy(rq).multiply(FOOT[s](ch)))}
  if(!hands)return;
  for(const s of['l','r']){const k=s==='l'?1:-1,U=b['upperarm_'+s],L=b['lowerarm_'+s],H=b['hand_'+s];
    if(f.w){const an=(k>0?Math.PI*.90:Math.PI*.10)-steer,cx=-Math.cos(an)*.165,cy=Math.sin(an)*.165;loc(f.w[0]+cx,f.w[1]+cy*.922+.012,f.w[2]+cy*.387-.085)}else loc(f.x+k*.12,f.y+.135,f.z+.29);
    ch.limb(U,L,H,t,pole.set(k*(f.w?.45:.7),-1,-.35).applyQuaternion(rq));ch.wset(H,s==='l'?hl:hr)}}
const lens=new WeakMap();
function len(ch,T,K,F){let l=lens.get(ch);if(!l){const a=V(),c=V(),e=V();a.setFromMatrixPosition(T.matrixWorld);c.setFromMatrixPosition(K.matrixWorld);e.setFromMatrixPosition(F.matrixWorld);l=a.distanceTo(c)+c.distanceTo(e);lens.set(ch,l)}return l}
// foot bones: keep the clip's own flat foot (measured once per body against its root)
const feet=new WeakMap(),FOOT={l:ch=>foot(ch).l,r:ch=>foot(ch).r};
function foot(ch){let f=feet.get(ch);if(!f){f={};const i=Q().copy(ch.root.quaternion).invert();for(const s of['l','r']){const w=Q();ch.b['foot_'+s].matrixWorld.decompose(V(),w,V());f[s]=i.clone().multiply(w)}feet.set(ch,f)}return f}
