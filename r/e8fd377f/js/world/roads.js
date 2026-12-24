// Drivable road graph: city intersections plus the country roads. Used by traffic, pursuit, missions and the map route.
import * as L from './layout.js';
const nodes=[],id=(i,j)=>j*(L.N+1)+i;export const NODES=nodes;
export function buildRoads(){if(nodes.length)return nodes;for(let j=0;j<=L.N;j++)for(let i=0;i<=L.N;i++)nodes.push({x:L.lineAt(i),z:L.lineAt(j),i,j,city:1,e:[]});const link=(a,b)=>{if(a===b||nodes[a].e.some(q=>q.n===b))return;const d=Math.hypot(nodes[a].x-nodes[b].x,nodes[a].z-nodes[b].z);nodes[a].e.push({n:b,d});nodes[b].e.push({n:a,d})};
  for(let j=0;j<=L.N;j++)for(let i=0;i<=L.N;i++){if(i<L.N&&!L.NOCAR(0,i,j))link(id(i,j),id(i+1,j));if(j<L.N&&i!==L.CANAL&&!L.NOCAR(1,i,j))link(id(i,j),id(i,j+1))}
  for(const p of L.roadPaths()){let prev=-1;p.forEach((q,k)=>{if(k%2&&k<p.length-1)return;let n=nodes.findIndex(o=>Math.hypot(o.x-q[0],o.z-q[1])<9);if(n<0){n=nodes.length;nodes.push({x:q[0],z:q[1],e:[]})}if(prev>=0)link(prev,n);prev=n})}
  // the end of a country road that stops beside another one is joined to it
  nodes.forEach((a,n)=>{if(a.city||a.e.length!==1)return;let b=-1,d=34;nodes.forEach((o,k)=>{if(k===n||a.e[0].n===k||!o.e.length)return;const q=Math.hypot(o.x-a.x,o.z-a.z);if(q<d&&!nodes[a.e[0].n].e.some(e=>e.n===k)){d=q;b=k}});if(b>=0)link(n,b)});return nodes}
export const nearestNode=(x,z)=>{let b=0,d=1e9;nodes.forEach((n,i)=>{if(!n.e.length)return;const q=(n.x-x)**2+(n.z-z)**2;if(q<d){d=q;b=i}});return b};
// point on the nearest road centre line with its direction
export function nearestRoad(x,z){let bd=1e9,r=null;for(let i=0;i<nodes.length;i++)for(const e of nodes[i].e){const a=nodes[i],b=nodes[e.n];if(a.x>b.x||(a.x===b.x&&a.z>b.z))continue;const dx=b.x-a.x,dz=b.z-a.z,t=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/(e.d*e.d))),px=a.x+dx*t,pz=a.z+dz*t,d=Math.hypot(x-px,z-pz);if(d<bd){bd=d;r={x:px,z:pz,dx:dx/e.d,dz:dz/e.d,d,yaw:Math.atan2(dx,dz),a:i,b:e.n}}}return r}
// shortest way by road: leaves along the street you are on and ends on the street the target is on
export function route(ax,az,bx,bz){const S=nearestRoad(ax,az),T=nearestRoad(bx,bz);if(!S||!T)return[[bx,bz]];const end=[T.x,T.z];if(S.a===T.a&&S.b===T.b)return[end];
  const n=nodes.length,D=new Float64Array(n).fill(1e9),P=new Int32Array(n).fill(-1),done=new Uint8Array(n),to=(i,q)=>Math.hypot(nodes[i].x-q.x,nodes[i].z-q.z),Q=[S.a,S.b];for(const k of Q)D[k]=to(k,S);let best=1e9,t=-1;
  while(Q.length){let k=0;for(let i=1;i<Q.length;i++)if(D[Q[i]]+to(Q[i],T)<D[Q[k]]+to(Q[k],T))k=i;const c=Q.splice(k,1)[0];if(done[c])continue;const f=D[c]+to(c,T);if(f>=best)break;done[c]=1;if((c===T.a||c===T.b)&&f<best){best=f;t=c}for(const e of nodes[c].e)if(D[c]+e.d<D[e.n]){D[e.n]=D[c]+e.d;P[e.n]=c;Q.push(e.n)}}
  const pts=[];for(let c=t;c>=0;c=P[c])pts.push([nodes[c].x,nodes[c].z]);pts.reverse();if(!pts.length||T.d<60)pts.push(end);return pts}
// shift a polyline to the right-hand lane
export function lane(pts,off=3){const r=[];for(let i=0;i<pts.length;i++){const a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)],p=pts[i];if(i&&i<pts.length-1){let ax=p[0]-a[0],az=p[1]-a[1],bx=b[0]-p[0],bz=b[1]-p[1];const la=Math.hypot(ax,az)||1,lb=Math.hypot(bx,bz)||1;ax/=la;az/=la;bx/=lb;bz/=lb;if(ax*bx+az*bz<.9){const k=Math.min(9,la/2.2,lb/2.2);r.push([p[0]-ax*k-az*off,p[1]-az*k+ax*off]);const right=ax*bz-az*bx;const q=right>0?.35:.62;r.push([p[0]+(-ax*k+bx*k)*(1-q)*.35-(az+bz)*off*.5,p[1]+(-az*k+bz*k)*(1-q)*.35+(ax+bx)*off*.5]);r.push([p[0]+bx*k-bz*off,p[1]+bz*k+bx*off]);continue}}
    const dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz)||1;r.push([p[0]-dz/l*off,p[1]+dx/l*off])}return r}
