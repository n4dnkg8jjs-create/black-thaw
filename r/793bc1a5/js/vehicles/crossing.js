// Who goes first. Every crossing keeps a book of the cars that are in it; a driver gets in only when the light allows it, nobody whose way
// meets his is inside, and there is room for the whole car on the other side. So nobody ever stands in the middle of a crossing.
import {G} from '../core/game.js';import {NODES} from '../world/roads.js';import {signalled,signal} from '../world/streets.js';
const STEP=1.5,hy=Math.hypot;let J=null;
// crossings: three or more ways out, or a street corner of the town where people cross
export const crossings=()=>J??=NODES.map((n,k)=>({k,x:n.x,z:n.z,i:n.i,j:n.j,city:n.city,deg:n.e.length,r:n.city?10.9:8.2,in:[],wait:[]})).filter(n=>n.deg>2);
export const clearBook=()=>{for(const n of J||[])n.in.length=n.wait.length=0};
export const within=(n,x,z,m=0)=>n.city?Math.max(Math.abs(x-n.x),Math.abs(z-n.z))<n.r+m:hy(x-n.x,z-n.z)<n.r+m;
export const crossingAt=(x,z,m=0)=>{for(const n of crossings())if(Math.abs(n.x-x)<14&&Math.abs(n.z-z)<14&&within(n,x,z,m))return n;return null};
// the way in front of the car as points every metre and a half: [x,z,s]
export function sample(d,len){const v=d.v,p=v.pos,o=[];let a=d.i?d.pts[d.i-1]:d.s0||[p.x,p.z],k=d.i,s=0;const b=d.pts[k];if(!b)return o;let dx=b[0]-a[0],dz=b[1]-a[1],l=hy(dx,dz),t=l>.01?Math.min(1,Math.max(0,((p.x-a[0])*dx+(p.z-a[1])*dz)/(l*l))):1,x=a[0]+dx*t,z=a[1]+dz*t;o.push([x,z,0]);let need=STEP;
  for(;k<d.pts.length&&s<len;k++){const q=d.pts[k];dx=q[0]-x;dz=q[1]-z;l=hy(dx,dz);if(l<.001)continue;const x0=x,z0=z;let u=need;while(u<=l&&s<len){s+=STEP;o.push([x0+dx/l*u,z0+dz/l*u,s]);u+=STEP}need=u-l;x=q[0];z=q[1]}return o}
// do two ways through a crossing touch? a, b: point lists, w: room both need sideways
const meet=(a,b,w)=>{const w2=w*w;for(const p of a)for(const q of b){const x=p[0]-q[0],z=p[1]-q[1];if(x*x+z*z<w2)return true}return false};
const half=v=>v.d.s[0]+(v.d.s[2]>3?.35:.1);
// what is left of a car's way: from its tail on
const rest=e=>{const p=e.v.pos,t=e.trk;let b=0,bd=1e9;for(let k=0;k<t.length;k++){const d=(t[k][0]-p.x)**2+(t[k][1]-p.z)**2;if(d<bd){bd=d;b=k}}const c=Math.max(0,b-Math.ceil(e.v.d.s[2]/STEP));return c?t.slice(c):t};
const managed=v=>v.auto&&v.driver&&!v.driver.free&&!v.driver.off&&!v.driver.o.convoy&&!v.dead;
// out of the box, gone, or stuck there for some other reason than the traffic
function tidy(n){for(let k=n.in.length;k--;){const e=n.in[k],v=e.v,p=v.pos;const out=!within(n,p.x,p.z,v.d.s[2]+.4);if(v.gone||v.dead||v.driver!==e.d||(out?e.was||G.time-e.t>9:0)){n.in.splice(k,1);if(e.d.box===n)e.d.box=null}else if(!out)e.was=1}for(let k=n.wait.length;k--;){const e=n.wait[k];if(e.v.gone||G.time-e.seen>.8||e.v.driver?.off)n.wait.splice(k,1)}}
// is there room behind the crossing for the whole car?
function room(d,S,k1,n,e){const v=d.v,hl=v.d.s[2],hw=v.d.s[0];let need=2*hl+2;for(const o of n.in)if(o!==e&&o.v!==v&&o.trk.length&&hy(o.trk.at(-1)[0]-S[k1][0],o.trk.at(-1)[1]-S[k1][1])<3.4)need+=2*o.v.d.s[2]+2;
  const s1=S[k1][2],A=S.filter(q=>q[2]>=s1-1&&q[2]<=s1+need);for(const o of G.vehicles){if(o===v||o.d.heli||o.d.boat||n.in.some(q=>q.v===o))continue;if(hy(o.pos.x-n.x,o.pos.z-n.z)>52||hy(o.lv.x,o.lv.z)>2.4)continue;const f=o.fwd(),c=[-.8,0,.8];for(const u of c){const x=o.pos.x+f.x*u*o.d.s[2],z=o.pos.z+f.z*u*o.d.s[2];if(A.some(q=>(q[0]-x)**2+(q[1]-z)**2<(hw+o.d.s[0]+.1)**2))return o}}return null}
const stands=(n,trk,r)=>{const at=c=>{const q=c.pos;return Math.abs(q.x-n.x)<14&&Math.abs(q.z-n.z)<14&&within(n,q.x,q.z,-3.4)&&c.vel.x**2+c.vel.z**2<.3&&trk.some(t=>(t[0]-q.x)**2+(t[1]-q.z)**2<r*r)},pl=G.player;return pl&&!pl.vehicle&&!pl.dead&&at(pl.ch)||G.npcs.some(o=>!o.vehicle&&!o.dead&&!o.scripted&&at(o.ch))};
/** metres the bumper may still go before the next crossing (99: free). d.why says what for */
export function ask(d,hl,sp){const v=d.v,p=v.pos;d.red=false;d.why='';const near=[];for(const n of crossings())if(Math.abs(n.x-p.x)<62&&Math.abs(n.z-p.z)<62)near.push(n);if(!near.length)return 99;const S=sample(d,66);if(S.length<3)return 99;let hold=99;
  if(d.box&&!d.box.in.some(e=>e.v===v))d.box=null;
  for(let k=0,cur=null,k0=0;k<S.length;k++){const n=near.find(n=>within(n,S[k][0],S[k][1]));if(n===cur)continue;if(cur){hold=Math.min(hold,one(d,cur,S,k0,k-1,hl,sp));if(hold<99||S[k][2]>46)break}cur=n;k0=k;if(n&&S[k][2]>46)break;}
  return hold}
function one(d,n,S,k0,k1,hl,sp){const v=d.v,p=v.pos,D=S[k0][2]-hl-(k0?0:STEP);tidy(n);let e=n.in.find(e=>e.v===v);const trk=()=>S.slice(k0,k1+2).map(q=>[q[0],q[1]]);
  const enter=()=>{const w=n.wait.findIndex(q=>q.v===v);if(w>=0)n.wait.splice(w,1);e={v,d,trk:trk(),t:G.time};n.in.push(e);d.box=n;return 99};
  // already over the line: he is in it, whatever the book says
  if(!e&&D<-1.2){enter();e.was=1;return 99}
  if(e){/* let in, but something in front of him stopped him before the line: he gives his turn back */if(D>.6&&sp<.5&&G.time-e.t>2.5){n.in.splice(n.in.indexOf(e),1);d.box=null;e=null}else return 99}
  const stopD=sp*sp/7+1.5+sp*.35;if(D>Math.max(13,stopD+8))return 99;
  const a=S[k0],b=S[Math.min(S.length-1,k0+1)],q0=S[Math.max(0,k1-1)],q1=S[k1],ux=b[0]-a[0],uz=b[1]-a[1],vx=q1[0]-q0[0],vz=q1[1]-q0[1],cr=ux*vz-uz*vx,dt=ux*vx+uz*vz,left=k1>k0+1&&cr<-.6*Math.abs(dt),ax=Math.abs(uz)>Math.abs(ux)?'z':'x';
  let w=n.wait.find(q=>q.v===v);if(!w)n.wait.push(w={v,d,t:G.time});w.seen=G.time;w.D=D;w.ax=ax;w.left=left;w.ux=ux/STEP;w.uz=uz/STEP;w.trk=trk();if(D>4)w.t=Math.max(w.t,G.time-.01);const waited=G.time-w.t,blue=d.o.blue&&v.siren;w.full=false;
  const stop=(y,o)=>{d.why=y;d.for=o;return D};
  if(n.city&&signalled(n.i,n.j)&&!blue&&!d.o.scared&&!(d.push>G.time)/* blue light behind him: he clears the way as soon as the crossing is free */){const[c,left0]=signal(n.i,n.j,ax,G.time);w.go=c==='g';if(c==='r'||c==='y'&&D>stopD-1.5||c==='g'&&left0<.5&&D>4){d.red=true;w.t=G.time;return stop('red')}}else w.go=true;
  if(D>stopD+3.5)return 99; // too early to decide
  // cars nobody steers by these rules: the player, a chase, a column. Keep out of their way while they move
  for(const o of G.vehicles){if(o===v||o.d.heli||o.d.boat||managed(o)||n.in.some(q=>q.v===o))continue;const X=o.pos.x-n.x,Z=o.pos.z-n.z,s=hy(o.lv.x,o.lv.z);if(X*X+Z*Z>46*46||s<.8)continue;const inb=within(n,o.pos.x,o.pos.z,o.d.s[2]*.6),ap=-(X*o.lv.x+Z*o.lv.z)/s,al=(o.lv.x*w.ux+o.lv.z*w.uz)/s;if(al>.85)continue;if(!inb&&(ap<0||ap/s>2.6||hy(X,Z)-ap*ap/(hy(X,Z)||1)>9))continue;if(al<-.85&&!left)continue;return stop('wild',o)}
  const hw=half(v);for(const o of n.in){if(o.v===v)continue;const ox=o.trk[0][0]-a[0],oz=o.trk[0][1]-a[1];if(ox*ox+oz*oz<9)continue; // came in from the same side: he is simply the car in front
    if(meet(w.trk,rest(o),hw+half(o.v)+.35))return stop('box',o.v)}
  // somebody stands still in the crossing, right where his way goes: he takes another street instead of stopping in the middle
  if(stands(n,w.trk,v.d.s[0]+.7)){w.pd??=G.time;if(G.time-w.pd<16){if(G.time-w.pd>.7&&!(d.dtT>G.time)&&d.detourAt?.(n,1))d.dtT=G.time+3;return stop('ped')}}else w.pd=undefined;
  const R=room(d,S,k1,n,null);if(R&&waited<40){w.full=true;if(waited>9&&d.detourAt?.(n)){w.t=G.time-4}return stop('full',R)}
  // others at the line
  if(!blue)for(const o of n.wait){if(o===w||o.full||!o.trk||o.ax===w.ax&&o.ux*w.ux+o.uz*w.uz>.5)continue;const os=Math.max(0,o.v.spd),B=o.d.o.blue&&o.v.siren;if(!meet(w.trk,o.trk,hw+half(o.v)+.35))continue;
    if(B&&o.D<30)return stop('blue',o.v);
    if(n.city&&signalled(n.i,n.j)){if(left&&!o.left&&o.go&&o.D<7+os*2.6&&waited<(os>1?14:7))return stop('oncoming',o.v)}
    else if(o.D<4&&o.t<w.t&&waited<14)return stop('turn',o.v)}
  if(D<Math.max(3.5,stopD+1.5))return enter();return 99}
