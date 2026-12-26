// Drivable road graph: city intersections plus the country roads. Used by traffic, pursuit, missions and the map route.
import * as L from './layout.js';
const nodes=[],id=(i,j)=>j*(L.N+1)+i;export const NODES=nodes;
export function buildRoads(){if(nodes.length)return nodes;for(let j=0;j<=L.N;j++)for(let i=0;i<=L.N;i++)nodes.push({x:L.lineAt(i),z:L.lineAt(j),i,j,city:1,e:[]});const link=(a,b)=>{if(a===b||nodes[a].e.some(q=>q.n===b))return;const d=Math.hypot(nodes[a].x-nodes[b].x,nodes[a].z-nodes[b].z);nodes[a].e.push({n:b,d});nodes[b].e.push({n:a,d})};
  for(let j=0;j<=L.N;j++)for(let i=0;i<=L.N;i++){if(i<L.N&&!L.NOCAR(0,i,j))link(id(i,j),id(i+1,j));if(j<L.N&&i!==L.CANAL&&!L.NOCAR(1,i,j))link(id(i,j),id(i,j+1))}
  /* every point of a country road counts: with every second one the cars cut the bends, beside the road and into the end of the bridge */for(const p of L.roadPaths()){let prev=-1;const own=nodes.length;p.forEach((q,k)=>{let n=nodes.findIndex((o,i)=>Math.hypot(o.x-q[0],o.z-q[1])<(i<own?9:2));if(n<0){n=nodes.length;nodes.push({x:q[0],z:q[1],e:[]})}if(prev>=0)link(prev,n);prev=n})}
  // the end of a country road that stops beside another one is joined to it
  nodes.forEach((a,n)=>{if(a.city||a.e.length!==1)return;/* its own road is no other road: what is reached along it within 90 m does not count */const own=new Map([[n,0]]),Q=[n];while(Q.length){const c=Q.pop(),w=own.get(c);for(const e of nodes[c].e){const l=w+e.d;if(l<90&&l<(own.get(e.n)??1e9)){own.set(e.n,l);Q.push(e.n)}}}let b=-1,d=34;nodes.forEach((o,k)=>{if(own.has(k)||!o.e.length)return;const q=Math.hypot(o.x-a.x,o.z-a.z);if(q<d&&!nodes[a.e[0].n].e.some(e=>e.n===k)){d=q;b=k}});if(b>=0)link(n,b)});
  // roads that lead nowhere but to their own end (the quarry, the prison): blind. Traffic that only drives about does not turn into them
  const end=nodes.filter(a=>!a.city&&a.e.length===1);while(end.length){const a=end.pop();a.blind=true;for(const e of a.e){const b=nodes[e.n];if(!b.blind&&!b.city&&b.e.filter(q=>!nodes[q.n].blind).length===1)end.push(b)}}return nodes}
export const nearestNode=(x,z)=>{let b=0,d=1e9;nodes.forEach((n,i)=>{if(!n.e.length)return;const q=(n.x-x)**2+(n.z-z)**2;if(q<d){d=q;b=i}});return b};
// point on the nearest road centre line with its direction
// (the graph does not change once built: every 32 m square remembers the few pieces of road that can be the nearest one there)
let SEG=null;const near=new Map(),CS=32,HD=CS*Math.SQRT1_2,segD=(s,x,z)=>{const t=Math.max(0,Math.min(1,((x-s.x)*s.vx+(z-s.z)*s.vz)/(s.l*s.l)));return Math.hypot(x-(s.x+s.vx*t),z-(s.z+s.vz*t))};
function segsAt(x,z){const i=Math.floor(x/CS),j=Math.floor(z/CS),k=i*65536+j;let l=near.get(k);if(l)return l;if(!SEG){if(!nodes.length)return[];SEG=[];nodes.forEach((a,i)=>{for(const e of a.e){const b=nodes[e.n];if(a.x>b.x||(a.x===b.x&&a.z>b.z))continue;SEG.push({x:a.x,z:a.z,vx:b.x-a.x,vz:b.z-a.z,l:e.d,a:i,b:e.n})}})}
  const cx=(i+.5)*CS,cz=(j+.5)*CS,D=SEG.map(s=>segD(s,cx,cz)),m=D.reduce((a,d)=>Math.min(a,d),1e9)+2*HD+.01;l=SEG.filter((s,q)=>D[q]<=m);if(near.size>4000)near.clear();near.set(k,l);return l}
export function nearestRoad(x,z){let bd=1e9,b=null;for(const s of segsAt(x,z)){const d=segD(s,x,z);if(d<bd){bd=d;b=s}}if(!b)return null;const t=Math.max(0,Math.min(1,((x-b.x)*b.vx+(z-b.z)*b.vz)/(b.l*b.l)));return{x:b.x+b.vx*t,z:b.z+b.vz*t,dx:b.vx/b.l,dz:b.vz/b.l,d:bd,yaw:Math.atan2(b.vx,b.vz),a:b.a,b:b.b}}
// shortest way by road: leaves along the street you are on and ends on the street the target is on
export function route(ax,az,bx,bz){const S=nearestRoad(ax,az),T=nearestRoad(bx,bz);if(!S||!T)return[[bx,bz]];const end=[T.x,T.z];if(S.a===T.a&&S.b===T.b)return[end];
  const n=nodes.length,D=new Float64Array(n).fill(1e9),P=new Int32Array(n).fill(-1),done=new Uint8Array(n),to=(i,q)=>Math.hypot(nodes[i].x-q.x,nodes[i].z-q.z),Q=[S.a,S.b];for(const k of Q)D[k]=to(k,S);let best=1e9,t=-1;
  while(Q.length){let k=0;for(let i=1;i<Q.length;i++)if(D[Q[i]]+to(Q[i],T)<D[Q[k]]+to(Q[k],T))k=i;const c=Q.splice(k,1)[0];if(done[c])continue;const f=D[c]+to(c,T);if(f>=best)break;done[c]=1;if((c===T.a||c===T.b)&&f<best){best=f;t=c}for(const e of nodes[c].e)if(D[c]+e.d<D[e.n]){D[e.n]=D[c]+e.d;P[e.n]=c;Q.push(e.n)}}
  const pts=[];for(let c=t;c>=0;c=P[c])pts.push([nodes[c].x,nodes[c].z]);pts.reverse();if(!pts.length||T.d<60)pts.push(end);return pts}
// shift a polyline to the right-hand lane
export function lane(pts,wide=3){const r=[];for(let i=0;i<pts.length;i++){/* the bridge is narrower than the road: closer to the middle there */const nb=Math.hypot(pts[i][0]-L.BECK.x,pts[i][1]-L.BECK.z),off=nb<44?Math.min(wide,2.15):wide;const a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)],p=pts[i];if(i&&i<pts.length-1){let ax=p[0]-a[0],az=p[1]-a[1],bx=b[0]-p[0],bz=b[1]-p[1];const la=Math.hypot(ax,az)||1,lb=Math.hypot(bx,bz)||1;ax/=la;az/=la;bx/=lb;bz/=lb;if(ax*bx+az*bz<.9){const k=Math.min(9,la/2.2,lb/2.2);r.push([p[0]-ax*k-az*off,p[1]-az*k+ax*off]);const right=ax*bz-az*bx;const q=right>0?.35:.62;r.push([p[0]+(-ax*k+bx*k)*(1-q)*.35-(az+bz)*off*.5,p[1]+(-az*k+bz*k)*(1-q)*.35+(ax+bx)*off*.5]);r.push([p[0]+bx*k-bz*off,p[1]+bz*k+bx*off]);continue}}
    const dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz)||1;r.push([p[0]-dz/l*off,p[1]+dx/l*off])}return r}
// the same as a line a car can really follow: true arcs from lane to lane, [x, z, speed the bend allows]. Rr, Rl: radius to the right and to the left
export function smoothLane(pts,off=3,Rr=7.4,Rl=11.5){const q=pts.filter((p,i)=>!i||Math.hypot(p[0]-pts[i-1][0],p[1]-pts[i-1][1])>.6),n=q.length,r=[];if(n<2)return q.map(p=>[p[0],p[1]]);const D=[];for(let i=0;i<n-1;i++){const x=q[i+1][0]-q[i][0],z=q[i+1][1]-q[i][1],l=Math.hypot(x,z);D.push([x/l,z/l,l])}
  r.push([q[0][0]-D[0][1]*off,q[0][1]+D[0][0]*off]);
  for(let i=1;i<n-1;i++){const[ax,az,la]=D[i-1],[bx,bz,lb]=D[i],p=q[i],c=Math.max(-1,Math.min(1,ax*bx+az*bz)),right=ax*bz-az*bx>0,th=Math.acos(c);
    if(th<.02){r.push([p[0]-az*off,p[1]+ax*off]);continue}
    if(c<-.9){r.push([p[0]-az*off,p[1]+ax*off,2.5],[p[0]-bz*off,p[1]+bx*off,2.5]);continue}
    // the two lane lines meet here
    const m=off/(1+c),X=p[0]-(az+bz)*m,Z=p[1]+(ax+bx)*m,t2=Math.tan(th/2),R=Math.max(1.5,Math.min((right?Rr:Rl)+(th<.9?70*(1-th/.9):0),Math.min(la,lb)*.46/t2)),k=R*t2,v=Math.sqrt(3.1*R),N=Math.max(1,Math.ceil(R*th/1.7));
    const sx=X-ax*k,sz=Z-az*k,nx=right?-az:az,nz=right?ax:-ax;for(let j=0;j<=N;j++){const f=th*j/N,s=Math.sin(f)*R,h=(1-Math.cos(f))*R;r.push([sx+ax*s+nx*h,sz+az*s+nz*h,v])}}
  const e=D[n-2],l=q[n-1];r.push([l[0]-e[1]*off,l[1]+e[0]*off]);
  // two short bends one after the other: their arcs may overlap by a hand's breadth. A line that steps back cannot be followed
  const o=[r[0]];for(let i=1;i<r.length;i++){const a=o.at(-1),b=r[i],c=o.at(-2),x=b[0]-a[0],z=b[1]-a[1],l=Math.hypot(x,z);if(i<r.length-1&&!(b[2]===2.5)&&(l<.3||c&&a[2]!==2.5&&x*(a[0]-c[0])+z*(a[1]-c[1])<0&&l<4)){if(b[2])a[2]=Math.min(a[2]||99,b[2]);continue}o.push(b)}return o}
