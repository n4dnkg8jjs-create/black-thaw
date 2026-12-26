// Is this spot free? One answer for everything that stands outdoors.
// place() (props.js) only writes down a wish. Before the props are built, settle() takes them one after the other, the fixed and large things first,
// and holds each against: walls, steps, railings and every other solid thing (the colliders), what is only drawn (claim()), the 1.2 m in front of
// every door, carriageways and tram rails, the kerb places where the game parks cars, and whatever already stands. A thing in the way is pushed out
// the shortest way; if there is no free spot close by, it is left out. So a new scatter rule needs no checks of its own against these.
//   claim(x,y,z,w,h,d,yaw)      a drawn thing without a collider that props keep out of (centre and full sizes, like Kit.box)
// tools/check_city.mjs clash measures the finished city with the same slices.
import {SPOTS} from '../../data/spots.js';import * as L from './layout.js';import {G} from '../core/game.js';import {slotsNear} from './streets.js';
export const FLAT=/^(manhole|drain|grate|vent|leaves)$/,ONWALL=/^(climber|camera|flag_jay|sign_jay)/,TREE=/^(spruce|pine|birch|linden|oak)/,SOFT=/^(grass|reed|fallen|leaves|climber)/;
const PLANT=/^(spruce|pine|birch|linden|oak|shrub|hedge)/,BUSH=/^(shrub|fallen)/,WIDE=/^(spruce|pine|birch|linden|oak|shrub|grass|reed|fallen|climber)/;
export const ROADWORK=/^(barrier|sandbags|cone|floodlight|roadblock)$/;                      // these may stand on a carriageway
const CHAIN=/^(fence_panel|hedge|hedge_low|sandbags|barrier|container|bollard|roadblock|bags|dumppile)$/;
const PAIR=new Map();export const together=(a,b)=>{let m=PAIR.get(a);if(!m)PAIR.set(a,m=new Map());let r=m.get(b);if(r===undefined)m.set(b,r=pair(a,b));return r};
const pair=(a,b)=>a===b&&(CHAIN.test(a)||SOFT.test(a))||a==='rack'&&b==='bike'||a==='bike'&&b==='rack'||FLAT.test(a)||FLAT.test(b)||SOFT.test(a)&&SOFT.test(b)||/^(grass|reed)/.test(a)&&PLANT.test(b)||/^(grass|reed)/.test(b)&&PLANT.test(a);
// ---- the shape of a kind of prop: slices 25 cm high, each cut into short pieces along its longer side, from what is really drawn ----
const H=.25;
export function slices(l,id){let lo=1e9,hi=-1e9;for(let i=0;i<l.v;i++){const y=l.p[i*3+1];if(y<lo)lo=y;if(y>hi)hi=y}const n=Math.max(1,Math.ceil((hi-lo)/H-1e-6)),big=WIDE.test(id),out=[],S=[];
  const bb=Array.from({length:n},()=>[1e9,-1e9,1e9,-1e9]),P=[],Q=[];
  // cuts a triangle to a slab; calls f(x,z) for every corner of what is left
  const cut=(i,k,f)=>{const y0=lo+k*H,y1=y0+H;let m=3;for(let e=0;e<3;e++){const v=l.i[i+e]*3;P[e*3]=l.p[v];P[e*3+1]=l.p[v+1];P[e*3+2]=l.p[v+2]}for(const[c,g]of[[y0,1],[y1,-1]]){let r=0;for(let e=0;e<m;e++){const a=e*3,b=(e+1)%m*3,da=(P[a+1]-c)*g,db=(P[b+1]-c)*g;if(da>=-1e-6){Q[r++]=P[a];Q[r++]=P[a+1];Q[r++]=P[a+2]}if(da>1e-6&&db<-1e-6||da<-1e-6&&db>1e-6){const t=da/(da-db);Q[r++]=P[a]+(P[b]-P[a])*t;Q[r++]=c;Q[r++]=P[a+2]+(P[b+2]-P[a+2])*t}}m=r/3;for(let e=0;e<r;e++)P[e]=Q[e]}for(let e=0;e<m;e++)f(P[e*3],P[e*3+2],e?P[e*3-3]:P[m*3-3],e?P[e*3-1]:P[m*3-1])};
  const each=f=>{for(let i=0;i<l.k;i+=3){const a=l.p[l.i[i]*3+1],b=l.p[l.i[i+1]*3+1],c=l.p[l.i[i+2]*3+1],k0=Math.max(0,Math.floor((Math.min(a,b,c)-lo)/H-1e-4)),k1=Math.min(n-1,Math.floor((Math.max(a,b,c)-lo)/H+1e-4));for(let k=k0;k<=k1;k++)f(i,k)}};
  each((i,k)=>{const b=bb[k];cut(i,k,(x,z)=>{if(x<b[0])b[0]=x;if(x>b[1])b[1]=x;if(z<b[2])b[2]=z;if(z>b[3])b[3]=z})});
  for(let k=0;k<n;k++){const b=bb[k],w=b[1]-b[0],d=b[3]-b[2],ax=w>=d?0:1,len=Math.max(w,d);S[k]={ax,m:big||len<.45||len<Math.min(w,d)*1.5?0:Math.min(8,Math.ceil(len/.3)),len,lo:b[ax*2]};if(S[k].m)S[k].p=Array.from({length:S[k].m},()=>[1e9,-1e9,1e9,-1e9])}
  if(!big)each((i,k)=>{const s=S[k];if(!s.m)return;const st=s.len/s.m;cut(i,k,(x,z,x2,z2)=>{// walk along the edge so that long faces fill every piece they cross
    const u=(s.ax?z:x)-s.lo,u2=(s.ax?z2:x2)-s.lo,q=Math.max(1,Math.ceil(Math.abs(u-u2)/st*1.5));for(let e=0;e<=q;e++){const t=e/q,X=x+(x2-x)*t,Z=z+(z2-z)*t,b=s.p[Math.max(0,Math.min(s.m-1,Math.floor((u+(u2-u)*t)/st)))];if(X<b[0])b[0]=X;if(X>b[1])b[1]=X;if(Z<b[2])b[2]=Z;if(Z>b[3])b[3]=Z}})});
  for(let k=0;k<n;k++){const y0=lo+k*H,y1=Math.min(hi,y0+H),b=bb[k];if(b[1]<=b[0])continue;let l2=[b];if(S[k].m){const p=S[k].p.filter(q=>q[1]>=q[0]),w=S[k].ax?0:2,full=b[w+1]-b[w];if(p.some(q=>q[w+1]-q[w]<full*.75))l2=p}
    for(const q of l2){let hx=Math.max(.01,(q[1]-q[0])/2),hz=Math.max(.01,(q[3]-q[2])/2);if(big){hx*=.5;hz*=.5}out.push({y0,y1,x:(q[0]+q[1])/2,z:(q[2]+q[3])/2,hx,hz})}}
  // a crown needs no fine cuts from three metres up
  if(TREE.test(id)&&out.length>14){const l=out.splice(12);for(let i=0;i<l.length;i+=3){const g=l.slice(i,i+3),x0=Math.min(...g.map(s=>s.x-s.hx)),x1=Math.max(...g.map(s=>s.x+s.hx)),z0=Math.min(...g.map(s=>s.z-s.hz)),z1=Math.max(...g.map(s=>s.z+s.hz));out.push({y0:g[0].y0,y1:g.at(-1).y1,x:(x0+x1)/2,z:(z0+z1)/2,hx:(x1-x0)/2,hz:(z1-z0)/2})}}
  let r=0;for(const s of out)r=Math.max(r,Math.hypot(Math.abs(s.x)+s.hx,Math.abs(s.z)+s.hz));return{s:out,lo,hi,r}}
// the slices where a prop stands
export function stand(sh,x,y,z,yaw,sc){const c=Math.cos(yaw),n=Math.sin(yaw);return sh.s.map(q=>({y0:y+q.y0*sc,y1:y+q.y1*sc,x:x+(q.x*c+q.z*n)*sc,z:z+(q.z*c-q.x*n)*sc,hx:q.hx*sc,hz:q.hz*sc,c,n}))}
// how far a has to move to be clear of b (0 = clear), and the way out
export const way=[0,0];
export function sat(a,b){const dx=a.x-b.x,dz=a.z-b.z,w=a.c*b.c+a.n*b.n,s=a.n*b.c-a.c*b.n,W=Math.abs(w),S=Math.abs(s);let m=1e9;
  const t=(u,v,r)=>{const e=dx*u+dz*v,d=r-Math.abs(e);if(d<m){m=d;const g=e<0?-1:1;way[0]=u*g;way[1]=v*g}return d<=0};
  if(t(a.c,-a.n,a.hx+b.hx*W+b.hz*S)||t(a.n,a.c,a.hz+b.hx*S+b.hz*W)||t(b.c,-b.n,b.hx+a.hx*W+a.hz*S)||t(b.n,b.c,b.hz+a.hx*S+a.hz*W))return 0;return m}
// ---- what is drawn without a collider ----
const CLAIMS=[];export const claim=(x,y,z,w,h,d,yaw=0)=>{CLAIMS.push({x,z,y0:y-h/2,y1:y+h/2,hx:w/2,hz:d/2,c:Math.cos(yaw),n:Math.sin(yaw)})};
// ---- door fronts: 1.1 m wide, 1.2 m deep, from the step to two metres up ----
let FR=null;export function fronts(DOORS){if(FR)return FR;FR=[];const add=(x,z,yaw,y,name)=>{const n=[Math.sin(yaw),Math.cos(yaw)],g=typeof y==='number'?y:L.groundAt(x+n[0],z+n[1]);FR.push({x:x+n[0]*.6,z:z+n[1]*.6,y0:g+.1,y1:g+2,hx:.55,hz:.6,c:n[1],n:n[0],name,dx:x,dz:z,yaw,g})};
  for(const d of DOORS)add(d.x,d.z,d.yaw,d.y,d.b.sign||d.b.style);for(const d of L.PLACE_DOORS)add(d.x,d.z,d.yaw,d.y,d.poi);for(const[k,x,z,s]of L.WALL_DOORS)add(x,z,[0,Math.PI,Math.PI/2,-Math.PI/2][s],undefined,k);return FR}
// ---- carriageways as boxes; rail strips. roads()[k].tram marks the rails ----
export function roads(){const o=[],r=L.ROAD/2-.1,b=(x,z,hx,hz,yaw,t)=>o.push({x,z,hx,hz,c:Math.cos(yaw),n:Math.sin(yaw),tram:!!t});
  for(let k=0;k<=L.N;k++)for(let i=0;i<L.N;i++){const u=L.blockC(i),v=L.lineAt(k);if(!L.NOCAR(0,i,k)){b(u,v,42,r,0);if(k===5)for(const e of[-1.7,1.7])b(u,v+e,42,1.25,0,1)}if(k!==L.CANAL&&!L.NOCAR(1,k,i)){b(v,u,r,42,0);if(k===3)for(const e of[-1.7,1.7])b(v+e,u,1.25,42,0,1)}}
  for(const p of L.roadPaths())for(let i=0;i+1<p.length;i++){const[x,z]=p[i],[x2,z2]=p[i+1],l=Math.hypot(x2-x,z2-z);if(l>.01)b((x+x2)/2,(z+z2)/2,2.6,l/2,Math.atan2(x2-x,z2-z))}return o}
export const cars=()=>slotsNear(0,0,2000).map(s=>({x:s.x,z:s.z,y0:L.groundAt(s.x,s.z)+.1,y1:L.groundAt(s.x,s.z)+1.6,hx:.95,hz:2.3,c:Math.cos(s.yaw),n:Math.sin(s.yaw)}));
// ---- a grid of boxes ----
const C=4;export class Boxes{constructor(){this.g=new Map();this.m=0}
  add(b){const a=b.hx*Math.abs(b.c)+b.hz*Math.abs(b.n),e=b.hx*Math.abs(b.n)+b.hz*Math.abs(b.c);b.m=0;for(let i=Math.floor((b.x-a)/C);i<=Math.floor((b.x+a)/C);i++)for(let j=Math.floor((b.z-e)/C);j<=Math.floor((b.z+e)/C);j++){const k=i*4096+j,l=this.g.get(k);l?l.push(b):this.g.set(k,[b])}}
  near(x,z,r,f){const m=++this.m;for(let i=Math.floor((x-r)/C);i<=Math.floor((x+r)/C);i++)for(let j=Math.floor((z-r)/C);j<=Math.floor((z+r)/C);j++){const l=this.g.get(i*4096+j);if(l)for(const b of l)if(b.m!==m){b.m=m;f(b)}}}}
// ---- order: what cannot move first. how far a kind may be pushed before it is left out ----
const RANK=id=>/^(streetlight|trafficlight|container|crane|generator|flag_jay|sign_jay|camera|floodlight|barrier|roadblock|sandbags|grate|vent|manhole|drain)$/.test(id)?0:/^(fence_panel|hedge|hedge_low|rack)$/.test(id)?1:TREE.test(id)?2:/^(bench|phonebox|planter|dumpster|cabinet|postbox|newsbox|meter|hydrant|bollard)$/.test(id)?3:BUSH.test(id)?5:SOFT.test(id)?6:4;
const REACH=id=>/^(fence_panel|trafficlight|bollard|meter)$/.test(id)?.3:/^hedge/.test(id)?.35:id==='streetlight'?2.8:/^(floodlight|barrier|sandbags|sign_jay|hydrant)$/.test(id)?1.2:TREE.test(id)?3:1.7;
const STAY=/^(streetlight|trafficlight|container|crane|generator|flag_jay|sign_jay|camera|grate|vent|manhole|drain|floodlight|barrier|roadblock|sandbags|leaves|climber.*)$/;
const TOL=.035;
export function settle(lists,shape,DOORS,LAMPS){const P=G.phys,solid=new Boxes(),zone=new Boxes(),done=new Boxes(),trees=new Boxes(),log={moved:0,gone:0,list:[]},t0=performance.now();
  // the packed game brings the answer along (tools/bake_spots.mjs): the same wishes always end in the same places, so nothing has to be tried out again
  let sum=17,n=0;const ev=[],from=[];for(const[k,l]of lists)for(const t of l){sum=Math.imul(sum,31)+Math.round(t.x*50)*7+Math.round(t.z*50)*13+k.length|0;ev.push(t);n++}sum=(sum>>>0)+':'+n;log.sum=sum;
  if(SPOTS.sum===sum&&!globalThis.nobake){for(let i=0;i<SPOTS.m.length;i+=4){const t=ev[SPOTS.m[i]];if(t.lamp!=null&&LAMPS[t.lamp]){LAMPS[t.lamp].x+=SPOTS.m[i+1]-t.x;LAMPS[t.lamp].z+=SPOTS.m[i+3]-t.z}t.x=SPOTS.m[i+1];t.y=SPOTS.m[i+2];t.z=SPOTS.m[i+3]}for(const i of SPOTS.off)ev[i].off=1;for(const[k,l]of lists)if(l.some(t=>t.off))lists.set(k,l.filter(t=>!t.off));log.moved=SPOTS.m.length/4;log.gone=SPOTS.off.length;log.baked=1;log.ms=performance.now()-t0;G.settled=log;return log}
  for(const t of ev)from.push(t.x,t.y,t.z);
  // houses are drawn with a foot, sills and frames that stand out from the collider
  const HOUSE=new Map(L.BUILDINGS.map(b=>[b.x.toFixed(2)+','+b.z.toFixed(2),/^(ind|shed)$/.test(b.style)?.27:b.style==='glass'?.24:.16]));
  P.w.forEachCollider(c=>{const e=c.shape?.halfExtents;if(!e||(c.collisionGroups()>>>16)!==1)return;const g=P.tag.get(c.handle);if(g?.mat==='snow')return;const t=c.translation(),q=c.rotation();if(e.y>40&&e.x>200)return;let hx=e.x,hz=e.z;const h=hx>2&&hz>2?HOUSE.get(t.x.toFixed(2)+','+t.z.toFixed(2))||0:0,yaw=2*Math.atan2(q.y,q.w);solid.add({x:t.x,z:t.z,y0:t.y-e.y,y1:t.y+e.y,hx:hx+h,hz:hz+h,c:Math.cos(yaw),n:Math.sin(yaw),of:g?.of})});
  for(const b of CLAIMS)solid.add(b);for(const b of fronts(DOORS))zone.add(b);for(const b of roads())zone.add({...b,road:1,y0:-9,y1:900});for(const b of cars())zone.add({...b,car:1});
  // the middle of back lanes and garden gates stays open
  const lane=new Boxes();for(const[a,b,c,d]of L.NAVLANE){const l=Math.hypot(c-a,d-b)||1;lane.add({x:(a+c)/2,z:(b+d)/2,y0:-9,y1:900,hx:1,hz:l/2,c:(d-b)/l,n:(c-a)/l})}for(const[x,z]of L.NAVGATE)lane.add({x,z,y0:-9,y1:900,hx:.5,hz:.5,c:1,n:0});
  const all=[];for(const[id,l]of lists){const sh=shape(id);if(!sh?.s.length)continue;const r=RANK(id);for(const t of l)all.push({t,id,sh,r,k:all.length})}all.sort((a,b)=>a.r-b.r||a.k-b.k);
  // near the door of a place the lane stays wide
  const way2=Object.values(L.POI).filter(p=>p.door).map(p=>[p.x,p.z]);
  let gx,gz,gy;const ground=(x,z)=>{if(x!==gx||z!==gz){gy=L.groundAt(x,z);gx=x;gz=z}return gy};
  let out,rank,id,sh,sc,yaw,y,px,pz,worst,ux,uz,B,own;
  // the worst clash at (x,z)
  const test=(x,z,tr)=>{B=stand(sh,x,y+(ground(x,z)-own),z,yaw,sc);if(rank===1)for(const b of B){const w=b.hx>b.hz?'hx':'hz';if(b[w]>.6)b[w]-=.45;else if(Math.hypot(b.x-x,b.z-z)>sh.r*sc-.5)b.y1=b.y0}worst=0;const R=sh.r*sc,tree=TREE.test(id),y0=B[0].y0,top=B[B.length-1].y1,hit=(b,m=0,v=.04)=>{if(b.y1<=y0+v||b.y0>=top)return;for(const a of B){if(Math.min(a.y1,b.y1)-Math.max(a.y0,b.y0)<=v)continue;const d=sat(a,b);if(d>m&&d-m>worst){worst=d-m;ux=way[0];uz=way[1]}}};
    if(tr)trees.near(x,z,R*.9+4.2,o=>{const e=Math.hypot(x-o.x,z-o.z),q=(o.r+(tree?R:Math.min(R,.8)))*(out?.72:.9);if(e<q&&q-e>worst){worst=q-e;ux=(x-o.x)/(e||1);uz=(z-o.z)/(e||1);if(!e)ux=1}});
    solid.near(x,z,R,b=>{if(!b.of||b.of!==id)hit(b)});const rw=ROADWORK.test(id);zone.near(x,z,R,b=>{if(b.road){if(rw&&!b.tram||id==='cone'||y0>ground(x,z)+1)return;for(const a of B){if(a.y0>y0+1.9)break;const d=sat(a,b);if(d>(tree?.2:.06)&&d>worst){worst=d;ux=way[0];uz=way[1]}}}else hit(b)});
    done.near(x,z,R,b=>{if(b.id===undefined||together(b.id,id)&&!(b.id===id&&id==='bags'))return;b.id===id?hit(b,0,.14):hit(b)});return worst};
  for(const o of all){const t=o.t;id=o.id;rank=o.r;sh=o.sh;sc=t.sc;yaw=t.yaw;y=t.y;px=t.x;pz=t.z;out=Math.abs(px)>446||pz<-446;if(FLAT.test(id)||ONWALL.test(id)){continue}
    const soft=SOFT.test(id)&&id!=='fallen',tr=TREE.test(id)||BUSH.test(id);if(soft&&(out||/^reed/.test(id)))continue;own=L.groundAt(px,pz);gx=px;gz=pz;gy=own;
    let x=px,z=pz,d=test(x,z,tr);if(d>TOL){const reach=REACH(id),up=y>own+.3;let bx=0,bz=0,best=1e9,lim=.02;
      const mid=(X,Z)=>{let m=0;if(rank>1)for(const a of stand(sh,X,y,Z,yaw,sc))if(a.y0<y+1.8)lane.near(X,Z,sh.r*sc,b=>{m=Math.max(m,sat(a,b))});return m},m0=mid(px,pz);
      // what leant on a wall stays at the wall
      const hug=(X,Z)=>{let w=0;const l=stand(sh,X,y,Z,yaw,sc);solid.near(X,Z,sh.r*sc+.4,b=>{if(w||b.y1-b.y0<2.5||Math.max(b.hx,b.hz)<2)return;const g={...b,hx:b.hx+.32,hz:b.hz+.32};for(const a of l)if(a.y0<b.y1&&a.y1>b.y0&&sat(a,g)>0){w=1;break}});return w},wall0=rank>2&&!out&&hug(px,pz);
      const good=(X,Z)=>Math.abs(ground(X,Z)-own)<(out?1.2:.02)&&(!up||Math.hypot(X-px,Z-pz)<.4)&&mid(X,Z)<=m0+lim&&(!wall0||Math.hypot(X-px,Z-pz)<.4||hug(X,Z));
      // out the shortest way, again if that leads into the next thing; first with the lane wide open, then with a metre left
      const d0=d,u0=ux,w0=uz;for(lim of[.02,.3]){if(best<1e8)break;if(lim>.1){if(rank<2||rank>3&&way2.some(p=>Math.abs(p[0]-px)<9&&Math.abs(p[1]-pz)<9))break;x=px;z=pz;d=d0;ux=u0;uz=w0}
      for(let q=0;q<7&&d>TOL;q++){x+=ux*(d+.015);z+=uz*(d+.015);if(Math.hypot(x-px,z-pz)>reach||!good(x,z)){d=9;break}d=test(x,z,tr)}
      if(d<=TOL){best=Math.hypot(x-px,z-pz);bx=x;bz=z}
      if(best>.35)for(let q=1;q<=5;q++){const e=reach*q/5;if(e>=best)break;for(let a=0;a<12;a++){const X=px+Math.sin(yaw+a*.5236)*e,Z=pz+Math.cos(yaw+a*.5236)*e;if(good(X,Z)&&test(X,Z,tr)<=TOL){best=e;bx=X;bz=Z;break}}if(best<=e)break}}
      if(best<1e8){t.x=bx;t.z=bz;t.y=y+L.groundAt(bx,bz)-own;log.moved++;log.list.push([id,px,pz,best]);if(t.lamp!=null&&LAMPS[t.lamp]){const l=LAMPS[t.lamp];l.x+=bx-px;l.z+=bz-pz}test(bx,bz,tr)}
      else{test(px,pz,tr);if(!STAY.test(id)){t.off=1;log.gone++;log.list.push([id,px,pz,-worst]);continue}log.list.push([id,px,pz,-worst,'stays'])}}
    if(tr&&id!=='fallen')trees.add({x:t.x,z:t.z,hx:.1,hz:.1,c:1,n:0,r:sh.r*sc});
    // against other things a tree counts with its trunk and what hangs low
    for(const b of B){if(tr&&b.y0>t.y+2.2)break;b.id=id;done.add(b)}}
  log.bake=()=>{const m=[],off=[],r=v=>Math.round(v*1000)/1000;ev.forEach((t,i)=>{if(t.off)off.push(i);else if(t.x!==from[i*3]||t.y!==from[i*3+1]||t.z!==from[i*3+2])m.push(i,r(t.x),r(t.y),r(t.z))});return{sum,m,off}};
  for(const[k,l]of lists)if(l.some(t=>t.off))lists.set(k,l.filter(t=>!t.off));log.ms=performance.now()-t0;G.settled=log;return log}
