// The street plan people and drivers share: signals, bus stops, pavement routes with crossings, front doors, kerb parking slots.
import * as L from './layout.js';import {near} from './props.js';import {clamp} from '../core/util.js';
const{O,PITCH,N,CANAL,BLK,lineAt,blockC}=L;
export const RING=BLK/2-2.35,NC=RING-BLK/2;                       // where people walk on the pavement, measured from the block centre
export const hash=(a,b=0,c=0,d=0)=>{let h=Math.imul(a|0,374761393)+Math.imul(b|0,668265263)+Math.imul(c|0,2147483647)+Math.imul(d|0,1274126177);h=Math.imul(h^(h>>>13),1274126177);h=Math.imul(h^(h>>>15),1597334677);return((h^(h>>>16))>>>0)/4294967296};
// ---------- signals: a node has lights when the city placed a light on one of its corners ----------
const sig=new Map(),CY=28;
export function signalled(i,j){const k=j*16+i;if(!sig.has(k)){let y=false;if(i>0&&j>0&&i<N&&j<N&&i!==CANAL)near(lineAt(i),lineAt(j),13,t=>{if(t.id==='trafficlight')y=true});sig.set(k,y)}return sig.get(k)}
// axis 'z' = traffic along z, 'x' = traffic along x. returns [state, seconds until it changes]
export function signal(i,j,axis,t){const c=(t+(i*9+j*13)%CY)%CY,z=axis==='z'?c:(c+CY/2)%CY;return z<10?['g',10-z]:z<12?['y',12-z]:['r',CY-z]}
// ---------- bus stops: {x,z on the pavement, fx,fz travel direction, rx,rz towards the pavement} ----------
export const STOPS=[];
// is there no carriageway on side k of block (i,j)?
export const NOSIDE=(i,j,k)=>k===0?L.NOCAR(0,i,j+1):k===1?L.NOCAR(0,i,j):k===2?L.NOCAR(1,i+1,j):L.NOCAR(1,i,j);
export function buildStops(){if(STOPS.length)return STOPS;const add=(i,j,k,u=0)=>{const cx=blockC(i),cz=blockC(j),r=BLK/2-1.2,n=[[0,1],[0,-1],[1,0],[-1,0]][k];// n points from the block to the road; the pavement is on the driver's right, so right = -n
    const rx=-n[0],rz=-n[1],fx=rz,fz=-rx;STOPS.push({n:STOPS.length,x:cx+n[0]*r+(n[0]?0:u),z:cz+n[1]*r+(n[1]?0:u),fx,fz,rx,rz,i,j,k,D:L.district(cx,cz)})};
  add(3,4,0);for(let j=0;j<N;j++)for(let i=0;i<N;i++){if(i===3&&j===4)continue;const k=hash(i,j,7)*4|0;if((i*2+j*3)%4!==1)continue;const nx=i+[0,0,1,-1][k],nz=j+[1,-1,0,0][k];if(nx<0||nz<0||nx>=N||nz>=N)continue;if(k===2&&i===CANAL-1||k===3&&i===CANAL||L.noBlock(i,j)||NOSIDE(i,j,k))continue;add(i,j,k,hash(i,j,3)<.5?-10:10)}return STOPS}
// ---------- kerb parking: deterministic slots, so a street keeps its own cars ----------
const DENS={'Old Town':.42,Centre:.46,Northgate:.5,Foundry:.36,Harbour:.36,Research:.34};
// slotsNear: places that have a parked car. kerbNear: the places left empty, same form {id,x,z,yaw,h,i,j,ns,s,u}, yaw = the way the car faces
export const kerbNear=(x,z,r)=>slotsNear(x,z,r,true);
// where Elias's own car stands on the first day: Söderbron, 64 m on foot from the door in Klockgränd and out of its sight. One of the empty places, so nothing else parks here
export const HOME_KERB={x:-102.8,z:162.15,yaw:-Math.PI/2};
export function slotsNear(x,z,r,empty=false){buildStops();const o=[],a=Math.floor((x-r-O)/PITCH),b=Math.floor((x+r-O)/PITCH),c=Math.floor((z-r-O)/PITCH),d=Math.floor((z+r-O)/PITCH);for(let j=c;j<=d;j++)for(let i=a;i<=b;i++)for(const ns of[0,1]){if((ns?(i<0||i>N||j<0||j>=N||i===CANAL):(j<0||j>N||i<0||i>=N))||L.NOCAR(ns,i,j))continue;
    for(const s of[-1,1])for(let k=0;k<7;k++){const u=19+k*7.6+hash(i,j,k,s+ns*5)*.7;const X=ns?lineAt(i)+s*5.85:lineAt(i)+u,Z=ns?lineAt(j)+u:lineAt(j)+s*5.85;if(Math.abs(X)>428||Z>428||Z<-428)continue;if(X>424&&Math.abs(((Z+410)%21+31.5)%21-10.5)<3.4)continue;/* the piers of the viaduct */if((X-x)**2+(Z-z)**2>r*r)continue;const id=`${i},${j},${ns},${s},${k}`;if(hash(i*7+k,j*3+ns,s*11+5)>(DENS[L.district(X,Z)]??.3)!==empty)continue;if(!empty&&Math.abs(X-HOME_KERB.x)<9&&Math.abs(Z-HOME_KERB.z)<1.5)continue;if(L.TURNIN.some(q=>Math.abs(q[0]-X)<q[2]&&Math.abs(q[1]-Z)<q[2]))continue;if(STOPS.some(q=>Math.abs(q.x-X)<(q.fx?17:5)&&Math.abs(q.z-Z)<(q.fz?17:5)))continue;
      // right-hand traffic: heading along +z the kerb is on the -x side
      o.push({id,x:X,z:Z,yaw:ns?(s<0?0:Math.PI):(s>0?Math.PI/2:-Math.PI/2),h:hash(i+k*3,j,s+9,ns),i,j,ns,s,u})}}
  // cars on the driveways of the private houses
  if(!empty)for(const d of L.DRIVES)if((d.x-x)**2+(d.z-z)**2<r*r)o.push(d);return o}
// ---------- pavement graph: four corners per crossing ----------
const W=N+1,cid=(i,j,a,b)=>(j*W+i)*4+(a>0?1:0)+(b>0?2:0),cpos=n=>{const q=n>>2,i=q%W,j=q/W|0;return[lineAt(i)+((n&1)?-NC+7-0:NC-7),lineAt(j)+((n&2)?-NC+7:NC-7)]};
// corner (a,b) of node (i,j): a,b = side of the road centre
const okBlock=(i,j)=>i>=0&&j>=0&&i<N&&j<N&&!L.noBlock(i,j);
function links(n){const q=n>>2,i=q%W,j=q/W|0,a=(n&1)?1:-1,b=(n&2)?1:-1,o=[];const bi=a>0?i:i-1,bj=b>0?j:j-1;if(!okBlock(bi,bj))return o;
  // along the two sides of the block this corner belongs to
  o.push([cid(a>0?i+1:i-1,j,-a,b),PITCH-18,0],[cid(i,b>0?j+1:j-1,a,-b),PITCH-18,0]);
  // over the crossings
  if(okBlock(bi-a,bj))o.push([cid(i,j,-a,b),30,'x']);if(okBlock(bi,bj-b)&&!(i===CANAL&&false))o.push([cid(i,j,a,-b),30,'z']);return o}
export const corner=(i,j,a,b)=>cpos(cid(i,j,a,b));
export function nearestCorners(x,z){const i=clamp(Math.floor((x-O)/PITCH),0,N-1),j=clamp(Math.floor((z-O)/PITCH),0,N-1);return[cid(i,j,1,1),cid(i+1,j,-1,1),cid(i,j+1,1,-1),cid(i+1,j+1,-1,-1)]}
// walking distance along the block edge from a pavement point to one of its block's corners; points on a side only see that side's corners first
const ringDist=(x,z,c)=>{const[p,q]=cpos(c);return Math.abs(p-x)+Math.abs(q-z)};
// returns [{x,z,cross?:axis walked,i,j}] from a pavement point to another
export function walkRoute(ax,az,bx,bz,avoid=0){const A=nearestCorners(ax,az),B=nearestCorners(bx,bz),same=A[0]===B[0];if(same&&(Math.abs(ax-bx)<1.5||Math.abs(az-bz)<1.5))return[{x:bx,z:bz}];
  const onSide=(x,z,c)=>{const[p,q]=cpos(c);return Math.abs(p-x)<3.2||Math.abs(q-z)<3.2};
  const g=new Map(),from=new Map(),open=[],goal=new Map();for(const c of B)if(onSide(bx,bz,c))goal.set(c,ringDist(bx,bz,c));for(const c of A)if(onSide(ax,az,c)){const d=ringDist(ax,az,c);g.set(c,d);open.push([d+Math.abs(cpos(c)[0]-bx)+Math.abs(cpos(c)[1]-bz),c])}
  let best=null,bd=1e9,n=0;const done=new Set();while(open.length&&n++<500){let k=0;for(let i=1;i<open.length;i++)if(open[i][0]<open[k][0])k=i;const[f,c]=open.splice(k,1)[0];if(f>=bd)break;if(done.has(c))continue;done.add(c);const gc=g.get(c);if(goal.has(c)&&gc+goal.get(c)<bd){bd=gc+goal.get(c);best=c}for(const[m,w]of links(c)){const d=gc+w;if(d<(g.get(m)??1e9)){g.set(m,d);from.set(m,c);const p=cpos(m);open.push([d+Math.abs(p[0]-bx)+Math.abs(p[1]-bz),m])}}}
  if(best===null)return null;const l=[];for(let c=best;c!==undefined;c=from.get(c))l.push(c);l.reverse();const o=[];for(let k=0;k<l.length;k++){const[x,z]=cpos(l[k]),p={x,z};if(k&&l[k]>>2===l[k-1]>>2){const q=l[k]>>2,i=q%W,j=q/W|0,ax2=(l[k]^l[k-1])&1?'x':'z';p.cross=ax2;p.i=i;p.j=j;if(i===CANAL&&ax2==='x'){ // the bridge has no pavement: hug the parapet
          const s=z>lineAt(j)?1:-1,d=x>lineAt(i)?1:-1;o.push({x:lineAt(i)-d*8.6,z:lineAt(j)+s*5.7,cross:'x',i,j,bridge:1},{x:lineAt(i)+d*8.6,z:lineAt(j)+s*5.7,bridge:1});p.cross=null}}o.push(p)}o.push({x:bx,z:bz});return o}
// random pavement point on a block side: {x,z,nx,nz} n = towards the road
export function sidePoint(i,j,k,u,r=RING){if(L.noBlock(i,j))i+=i?-1:1;const n=[[0,1],[0,-1],[1,0],[-1,0]][k];return{x:blockC(i)+n[0]*r+(n[0]?0:u),z:blockC(j)+n[1]*r+(n[1]?0:u),nx:n[0],nz:n[1],i,j,k,u}}
// ---------- front doors: middle bay of every street-facing facade ----------
let doors=null;
export function DOORS(){if(doors)return doors;doors=[];for(const b of L.BUILDINGS){const k=b.side??0,n=[[0,1],[0,-1],[1,0],[-1,0]][k],hx=n[0]*b.w/2,hz=n[1]*b.d/2;if(b.out){const s=b.side?-1:1,zs=b.z+s*(b.d/2+9);doors.push({x:b.x,z:b.z+hz,nx:0,nz:s,wx:b.x,wz:zs,shop:!!b.shop,sign:b.sign||null,D:'Northgate',i:b.i,j:b.j,b,busy:0,out:1});continue}const cx=blockC(b.i),cz=blockC(b.j),e=Math.max(Math.abs(b.x+hx-cx)*Math.abs(n[0]),Math.abs(b.z+hz-cz)*Math.abs(n[1]));if(e<16)continue;const sx=b.x+hx,sz=b.z+hz;
    // a clear walk straight out to the pavement
    if(L.BUILDINGS.some(o=>o!==b&&o.i===b.i&&o.j===b.j&&Math.abs(o.x-(sx+n[0]*3))<o.w/2+.4&&Math.abs(o.z-(sz+n[1]*3))<o.d/2+.4))continue;if(L.SPECIAL[b.i+','+b.j]&&['hq','embassy','fence','gate','motor'].some(q=>L.SPECIAL[b.i+','+b.j][q]))continue;
    const walk=n[0]?[cx+n[0]*RING,sz]:[sx,cz+n[1]*RING];doors.push({x:sx,z:sz,nx:n[0],nz:n[1],wx:walk[0],wz:walk[1],shop:!!b.shop,sign:b.sign||null,D:L.district(b.x,b.z),i:b.i,j:b.j,b,busy:0})}return doors}
