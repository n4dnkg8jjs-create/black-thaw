// Keeps the roads open. Looks twice a second at everything that stands on a carriageway and decides what becomes of it:
// queues dissolve by themselves (driver.js), a wreck or an abandoned car is pushed to the kerb by somebody, towed (service.js), or is
// gone when nobody can see the place. Cars of missions, the player's own and police on duty are left alone.
import * as THREE from 'three';
import {G} from '../core/game.js';import {NODES,nearestRoad} from '../world/roads.js';import {GR,mask} from '../core/physics.js';import * as L from '../world/layout.js';import {clamp,rand,wrapPi} from '../core/util.js';
import {crossingAt} from './crossing.js';import {fixed,head} from './driver.js';import {doorSpot} from './crew.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),hy=Math.hypot,di=(a,b)=>hy(a.x-b.x,a.z-b.z);
const stats={aside:0,gone:0,taken:0,reset:0,far:0};let t=0;const rolls=[];
// needed by somebody: not ours to clear
export const exempt=v=>v===G.player?.vehicle||v.owned||v.mine||v.parked||v.d.boat||v.d.heli||v.keep||v.rolling||v.towed||onDuty(v)||v.occ[0]===G.player;
// a police car is theirs as long as somebody sits in it or belongs to it; one whose crew is gone is an abandoned car like any other
const onDuty=v=>v.unit&&(G.heat.lvl>0||v.back>G.time-15)&&(v.occ.some(Boolean)||G.npcs.some(n=>n.myCar===v&&!n.dead&&!n.gone&&!n.out||n.hop?.v===v));
const city=p=>Math.abs(p.x)<434&&p.z>-434&&p.z<434;
/** how far a car reaches into the carriageway: 0 = stands clear at the kerb */
export const inRoad=v=>{const p=v.pos,r=nearestRoad(p.x,p.z);if(!r)return 0;if(crossingAt(p.x,p.z,1))return 3;const f=v.fwd(),s=Math.abs(f.x*r.dz-f.z*r.dx),half=v.d.s[0]+(v.d.s[2]-v.d.s[0])*s;return Math.max(0,(city(p)?4.75:3.2)-(r.d-half))};
const drop=(v,k)=>{stats[k]++;G.traffic.drop(v)};
const waits=d=>d&&(d.red||d.gated||d.dwell>0||d.at||d.park||d.give);
export function initJam(T){T.drop=v=>{v.remove();T.removed++;const i=T.list.indexOf(v);if(i>=0)T.list.splice(i,1)};G.jam={pullOut,stats,exempt,inRoad,aside,rolls,kerb};
  // somebody has a hand free when it is quiet: the driver first, else a passer-by
  G.bus.on('vehDead',v=>{v.diedT=G.time})}
// a place at the kerb this car can be rolled to: {x,z,yaw}
export function kerb(v,live){busyK=true;const p=v.pos,r=nearestRoad(p.x,p.z);if(!r)return null;const f=v.fwd(),side=(p.x-r.x)*-r.dz+(p.z-r.z)*r.dx,in_=city(p),off=in_?5.95:4.7,al=f.x*r.dx+f.z*r.dz,hl=v.d.s[2],hw=v.d.s[0];let b=null,bs=1e9;
  for(let R=22;R<=44&&!b;R+=22)for(let u=-R;u<=R;u+=2)for(const s of[1,-1]){const x=r.x+r.dx*u-r.dz*off*s,z=r.z+r.dz*u+r.dx*off*s;const q=nearestRoad(x,z);if(!q||Math.abs(q.d-off)>1.3||crossingAt(x,z,hl+3))continue;const sc=hy(x-p.x,z-p.z)+(side*s<0?3:0)+(v.badK&&hy(x-v.badK[0],z-v.badK[1])<3?14:0);if(sc>=bs)continue;
    if(G.vehicles.some(o=>{if(o===v||o.gone)return false;const X=o.pos.x-x,Z=o.pos.z-z,a=Math.abs(X*r.dx+Z*r.dz),c=Math.abs(X*r.dz-Z*r.dx);return a<hl+o.d.s[2]+(live&&(X*f.x+Z*f.z)>0?9:.5)&&c<hw+o.d.s[0]+.3}))continue;
    if(!G.phys.clear({x:p.x,y:p.y+1.1,z:p.z},{x,y:L.groundAt(x,z)+1.1,z},1)||!way(v,x,z,Math.atan2(r.dx,r.dz)+(al<0?Math.PI:0)))continue;bs=sc;b={x,z,yaw:Math.atan2(r.dx,r.dz)+(al<0?Math.PI:0)}}return b}
// is the way there free of cars that stand still? (the one it hangs on to now does not count)
const way=(v,x,z,yaw)=>{const p=v.pos,f=v.fwd(),a0=Math.atan2(f.x,f.z),da=wrapPi(yaw-a0),on=hitsOther(v,p.x,p.z,a0,.16);for(const w of[.15,.35,.55,.75,1]){const o=hitsOther(v,p.x+(x-p.x)*w,p.z+(z-p.z)*w,a0+da*w,.08,on);if(o&&hy(o.lv.x,o.lv.z)<1)return false}return true};
/** roll a dead car to the kerb. n: who pushes (may be nobody) */
export function aside(v,n,live){if(v.rolling||v.gone)return false;const k=kerb(v,live)||live&&kerb(v);if(!k)return false;const p=v.pos;v.rolling={v,n,k,t:0,st:n?0:1,p0:V(p.x,p.y,p.z),q0:v.obj.quaternion.clone(),h:p.y-L.groundAt(p.x,p.z),d:Math.max(2.5,hy(k.x-p.x,k.z-p.z)/.85)};if(v.driver)v.driver.off=true;v.auto=false;Object.assign(v.in,{t:0,s:0,b:0,h:0});v.hazard=!v.dead;if(n){G.life?.leave?.(n);n.life=null;n.scripted=true;n.state='hold';n.path=null}rolls.push(v.rolling);stats.aside++;return true}
const busy=v=>{const p=v.pos,f=v.fwd(),hl=v.d.s[2],r=nearestRoad(p.x,p.z);if(!r||r.d<4)return false;const s=(r.x-p.x)*f.z-(r.z-p.z)*f.x>0?1:-1;return G.vehicles.some(o=>{if(o===v||o.gone||o.parked||o.d.heli)return false;const X=o.pos.x-p.x,Z=o.pos.z-p.z,a=X*f.x+Z*f.z,b=(X*f.z-Z*f.x)*s,g=o.fwd(),u=(o.lv.x*f.x+o.lv.z*f.z),h=hl+o.d.s[2];return b>.4&&b<4.7&&a<h+5&&a>-h-(u>1?5+u*2.4:1)&&(a<h+1||u<1||g.x*f.x+g.z*f.z<0)})};
/** a car that stands at the kerb and is about to drive off looks round first */
export const pullOut=v=>{const d=v.driver,r=nearestRoad(v.pos.x,v.pos.z);if(d&&r&&r.d>4&&city(v.pos)){d.at=[v.pos.x,v.pos.z];d.atT=G.time+.4;d.atN=0}};
const free=n=>{if(!n||n.gone)return;n.pin=false;n.scripted=false;if(!n.dead&&!n.out&&!n.wnd){n.ch.stop?.(.3);n.state=n.o.state='life';n.life=null}};
// does car v, standing at x,z with heading a, touch another one? (two rectangles, separating axes)
const hitsOther=(v,x,z,a,m,skip)=>{const A=[Math.sin(a),Math.cos(a)],h=v.d.s;for(const o of G.vehicles){if(o===v||o===skip||o.gone||o.d.heli||Math.abs(o.pos.y-v.pos.y)>2.5)continue;const X=o.pos.x-x,Z=o.pos.z-z,H=o.d.s;if(X*X+Z*Z>(h[2]+H[2]+2)**2)continue;const g=o.fwd(),l=hy(g.x,g.z)||1,B=[g.x/l,g.z/l],c=Math.abs(A[0]*B[0]+A[1]*B[1]),s=Math.abs(A[0]*B[1]-A[1]*B[0]);
  if(Math.abs(X*A[0]+Z*A[1])<h[2]+H[2]*c+H[0]*s+m&&Math.abs(X*A[1]-Z*A[0])<h[0]+H[2]*s+H[0]*c+m&&Math.abs(X*B[0]+Z*B[1])<H[2]+h[2]*c+h[0]*s+m&&Math.abs(X*B[1]-Z*B[0])<H[0]+h[2]*s+h[0]*c+m)return o}return null};
// two wrecks hang together: until they are apart the moved one does not press on the other
export const soft=(v,on)=>{if(!!v.soft_===on||v.thru)return;v.soft_=on;for(let i=v.b.numColliders();i--;)v.b.collider(i).setCollisionGroups(mask(GR.VEH,on?0xffff&~GR.VEH:0xffff))};
const E=new THREE.Euler(),Q=new THREE.Quaternion(),Q2=new THREE.Quaternion();
function roll(R,dt){const{v,n,k}=R,b=v.b;if(v.gone||v.occ[0]===G.player||v.towed){end(R);return}const hurt=n&&(n.dead||n.gone||n.out||n.wnd||n.fight||n.rx||n.state!=='hold');if(hurt){R.n=null;if(R.st===0){end(R);return}}
  R.t+=dt;const f=v.fwd(),dx=k.x-v.pos.x,dz=k.z-v.pos.z,s=(dx*f.x+dz*f.z)>=0?-1:1,at=()=>({x:v.pos.x+f.x*s*(v.d.s[2]+.42),z:v.pos.z+f.z*s*(v.d.s[2]+.42)});
  if(R.st===0){const q=at();if(di(n.ch.pos,q)<.7||R.t>14&&di(n.ch.pos,q)<3){R.st=1;R.t=0;n.path=null}else if(R.t>18){end(R);return}else if((R.g=(R.g||0)-dt)<0){R.g=.6;n.goal(q.x,q.z,1.9)}return}
  if(!R.kin){R.kin=1;b.setBodyType(2,true)}
  // a stranger in the way: wait for him
  const u=clamp(R.t/R.d,0,1),w=u*u*(3-2*u),yaw0=R.y0??=Math.atan2(f.x,f.z),yw=wrapPi(k.yaw-yaw0),nx=R.p0.x+(k.x-R.p0.x)*w,nz=R.p0.z+(k.z-R.p0.z)*w;
  if(G.vehicles.some(o=>o!==v&&hy(o.lv.x,o.lv.z)>1&&hy(o.pos.x-nx,o.pos.z-nz)<v.d.s[2]+o.d.s[2]*.6+.5)&&(R.w=(R.w||0)+dt)<12){R.t-=dt;return}
  // a car that is moved like this cannot be stopped by another one: it must never be pressed against it. It waits, and gives up if it stays so
  const now=hitsOther(v,v.pos.x,v.pos.z,Math.atan2(f.x,f.z),.16);soft(v,!!now);const o=hitsOther(v,nx,nz,yaw0+yw*w,.08,now);if(o){R.t-=dt;if((R.b=(R.b||0)+dt)>5){v.tryT=G.time+4;v.badK=[k.x,k.z];R.stop=1;end(R)}return}
  Q.setFromEuler(E.set(0,yaw0+yw*w,0));const q=R.q0.clone().slerp(Q,Math.min(1,u*3));if(u>.34)q.copy(Q);b.setNextKinematicTranslation({x:nx,y:L.groundAt(nx,nz)+R.h*(1-w)+.02*w,z:nz});b.setNextKinematicRotation(q);
  const m=R.n;if(m){const e=at(),ch=m.ch;m.path=null;m.pin=true;ch.vel.set(e.x-ch.pos.x,0,e.z-ch.pos.z).multiplyScalar(1/Math.max(dt,.01));const l=ch.vel.length();if(l>2)ch.vel.multiplyScalar(2/l);ch.pos.x+=(e.x-ch.pos.x)*Math.min(1,dt*9);ch.pos.z+=(e.z-ch.pos.z)*Math.min(1,dt*9);ch.pos.y=L.groundAt(ch.pos.x,ch.pos.z);ch.yaw=Math.atan2(v.pos.x-ch.pos.x,v.pos.z-ch.pos.z);if(!R.ps){R.ps=1;ch.pose?.('push_heavy',{loop:true,fade:.25})}}
  if(u>=1)end(R)}
/* solid again only when nothing stands in it any more: two solid cars inside each other are thrown apart, one on top of the other */
const loose=new Set(),solid=v=>{const f=v.fwd();if(hitsOther(v,v.pos.x,v.pos.z,Math.atan2(f.x,f.z),.05)){soft(v,true);loose.add(v)}else{soft(v,false);loose.delete(v)}};
function end(R){const v=R.v;if(!v.gone)solid(v);rolls.splice(rolls.indexOf(R),1);v.rolling=null;if(!v.gone&&R.kin&&!v.towed){v.b.setBodyType(0,true);v.b.setLinvel({x:0,y:0,z:0},true);v.b.setAngvel({x:0,y:0,z:0},true)}if(!v.gone&&R.live){v.jT=0;v.auto=true;const d=v.driver;if(d){d.off=false;d.wait=d.still=0;d.at=[v.pos.x,v.pos.z];d.atT=G.time+9}}else if(!v.gone&&R.st&&!v.dead&&!R.stop){v.parked=true;v.home=[v.pos.x,v.pos.z];v.slot='kerb'}if(!v.gone&&R.st&&!R.stop)v.asideT=G.time;const n=R.n;free(n);if(n&&!n.gone&&!n.dead&&n.car===v&&!v.dead&&v.hp/v.max>.4&&G.life&&!v.occ[0])n.life={k:'tocar',v,i:0,slow:1}}
// the last half metre into the parking space: close to the kerb and straight, slowly
function settle(dt){for(const v of G.vehicles){const s=v.settle;if(!s)continue;if(!v.parked||v.gone||v.dead||v.occ[0]===G.player){v.settle=null;continue}if(hy(v.lv.x,v.lv.z)>.5)continue;const p=v.pos,f=v.fwd(),r=[Math.cos(s.yaw),-Math.sin(s.yaw)],b=(s.x-p.x)*r[0]+(s.z-p.z)*r[1],a=wrapPi(s.yaw-Math.atan2(f.x,f.z));if(Math.abs(b)>1.6||Math.abs(a)>.6||Math.abs(b)<.06&&Math.abs(a)<.02){v.settle=null;continue}const k=clamp(b,-.22*dt,.22*dt),t=v.b.translation(),q=v.b.rotation();Q.setFromEuler(E.set(0,clamp(a,-.12*dt,.12*dt),0));Q2.set(q.x,q.y,q.z,q.w).premultiply(Q);v.b.setTranslation({x:t.x+r[0]*k,y:t.y,z:t.z+r[1]*k},true);v.b.setRotation(Q2,true)}}
// who could push it: whoever drove it, or a passer-by who has nothing better to do
const helper=v=>{let b=null,bd=34;for(const n of G.npcs){if(!n.amb||n.jay||n.dead||n.gone||n.out||n.wnd||n.vehicle||n.hop||n.rx||n.fight||n.scripted||n.held||n.keep||n.medic||n.state!=='life'||n.life?.k==='tocar'&&n.life.v!==v)continue;const own=n.car===v,d=di(n.ch.pos,v.pos)-(own?20:0);if(d<bd){bd=d;b=n}}return b};
export function updateJam(dt){for(const v of G.vehicles){const l=v.lv;if(l&&!v.d.heli&&v!==G.player?.vehicle&&hy(l.x,l.z)>42&&!v.gone){/* never shot out of a tangle */const k=6/hy(l.x,l.z);v.b.setLinvel({x:l.x*k,y:Math.min(1,l.y),z:l.z*k},true);v.b.setAngvel({x:0,y:0,z:0},true)}}for(let i=rolls.length;i--;)roll(rolls[i],dt);settle(dt);for(const v of loose)if(v.gone)loose.delete(v);else if(!v.rolling&&!v.towed)solid(v);if(!G.focus||G.inside)return;
  // every car is looked at twice a second, a few of them in each frame; a car that is being given a place at the kerb ends the round for this frame
  t+=dt;if(qi>=que.length){if(t<.5)return;t=Math.min(t-.5,.1);que=[...G.vehicles];qi=0}
  const T=G.traffic,calm=G.time-(G.react?.loud??-99)>9;for(let k=Math.ceil(que.length*Math.min(dt,.1)/.42);k-->0&&qi<que.length;){const m=rolls.length;look(que[qi++],T,calm);if(rolls.length!==m||busyK){busyK=false;break}}}
let que=[],qi=0,busyK=false;
function look(v,T,calm){if(v.gone)return;const p=v.pos;
    // a body the physics has given up (broken numbers) can never be moved again: a stranger's car goes at once
    if(!v.b.isEnabled()&&v!==G.player?.vehicle&&!v.keep&&!v.mine&&!v.owned&&!v.d.boat&&!v.d.heli){stats.broken=(stats.broken||0)+1;drop(v,'gone');return}
    // from the kerb back into the lane: only when nobody stands there or is coming
    {const d=v.driver;if(d?.atT&&G.time>d.atT){if(d.at&&!d.off&&busy(v)&&(d.atN=(d.atN||0)+1)<70){d.atT=G.time+.8}else{d.atT=d.atN=0;if(d.at){d.at=null;if(d.roam)d.next();else if(d.dest)d.go(...d.dest)}}}}
    // a parked car that somebody has knocked out of its place into the lane: put back when nobody looks, else pushed to the kerb
    if(v.parked&&v.home&&!v.owned&&!v.mine&&!v.keep&&!v.rolling&&!v.towed&&!v.settle&&!v.occ[0]){if(hy(p.x-v.home[0],p.z-v.home[1])>.45&&hy(v.lv.x,v.lv.z)<.3&&inRoad(v)>.25&&city(p)){v.jT=(v.jT||0)+.5;if(v.jT>4&&(v.tryT||0)<G.time&&!(v.asideT>G.time-30)){v.tryT=G.time+5;if(v.jT>9&&T.hidden(p.x,p.z)&&di(p,G.focus)>24)drop(v,'taken');else{const n=v.jT<14&&calm?helper(v):null;if(n)aside(v,n);else if(v.jT>14)aside(v,null)}}}else v.jT=0;return}if(exempt(v)||v.convoy&&!(v.jT>45)){if(!(v.convoy&&!v.keep&&hy(v.lv.x,v.lv.z)<.5&&!waits(v.driver)))v.jT=0;else v.jT=(v.jT||0)+.5;return}
    const d=v.driver;
    // an abandoned car or a wreck: the time it has been in the way, whatever has been tried so far
    if((v.dead||!v.auto)&&!v.occ.includes(G.player)&&inRoad(v)>.3){v.lieT??=G.time-(v.an?Math.min(30,G.time-v.an[2]):0);/* the time in the queue before he got out counts too, in part */const l=G.time-v.lieT,D=v.near??di(p,G.focus);if(l>45&&hy(v.lv.x,v.lv.z)<2&&(D>20||l>150&&D>12)&&T.hidden(p.x,p.z)){drop(v,'gone');return}if(l>50&&(v.tryT||0)<G.time&&!v.out&&!(v.burn>0)&&(v.dead||!v.occ.some(Boolean))&&!(v.d.mass>5000&&l<60)){v.tryT=G.time+5;if(aside(v,null))return}}else if(!v.rolling)v.lieT=undefined;
    // off the carriageway, on the pavement or in a yard: he has lost his way
    if(d?.roam&&v.auto&&!v.out&&!d.free&&(nearestRoad(p.x,p.z)?.d??0)>8.5){if((v.offT=(v.offT||0)+.5)>5){if(T.hidden(p.x,p.z)&&di(p,G.focus)>30){drop(v,'taken');return}if(v.offT>12){v.offT=6;d.next()}}}else v.offT=0;
    // whatever the reason he gives: nobody stands on one spot for longer than this (red lights, a full crossing, a creeping queue)
    if(!v.an||hy(p.x-v.an[0],p.z-v.an[1])>6||v.occ[0]===G.player)v.an=[p.x,p.z,G.time];else if(G.time-v.an[2]>58&&v.auto&&!v.dead&&!v.out&&!(d?.dwell>0)&&!d?.park){const D=di(p,G.focus);if(D>20&&T.hidden(p.x,p.z)){drop(v,'taken');return}
      if((v.tryT||0)<G.time&&G.time-v.an[2]>66&&hy(v.lv.x,v.lv.z)<1&&!rolls.some(r=>r.live&&di(r.v.pos,p)<24)){v.tryT=G.time+8;if(aside(v,null,1)){v.rolling.live=true;v.an=null;return}}}
    if(hy(v.lv.x,v.lv.z)>.7||v.auto&&!d?.off&&!v.dead&&waits(d)){v.jT=0;return}v.jT=(v.jT||0)+.5;const j=v.jT,dead=fixed(v),dist=v.near??di(p,G.focus),far=dist>60;if(j<12)return;
    // nobody sees it: away with it
    if((dead?j>14:j>28)&&(far&&T.hidden(p.x,p.z)||dist>210)||dead&&!(v.asideT&&inRoad(v)<.3)&&(j>45&&dist>38||j>80&&dist>20)&&T.hidden(p.x,p.z)){drop(v,dead?'gone':'taken');return}
    if(!dead){if(j>42&&dist>22&&T.hidden(p.x,p.z)){drop(v,'taken');return}if(j>40&&d&&!d.turn&&((v.jq=(v.jq||0)-.5)<=0)){v.jq=9;const h=head(v);if(h===null||h===v){d.slim=G.time+4;d.creep=2.5;if(d.roam)d.next()}else d.turnRound()}
      // everything tried, he watches: one of them is manoeuvred to the kerb and waits there until it is clear
      if(j>42&&!v.occ.includes(G.player)&&(v.tryT||0)<G.time&&!rolls.some(r=>r.live)){v.tryT=G.time+7;if(aside(v,null,1)){const R=v.rolling;R.live=true;v.hazard=false}}return}
    // a wreck in the road in front of the player: somebody pushes it to the kerb
    if(v.out||!v.dead&&v.occ.some(n=>n&&n!==G.player)||v.asideT&&!(inRoad(v)>.3)||j<14||!calm||v.burn>0/* nobody lays hands on a burning car */||v.d.mass>5000&&(v.dead&&j<60)||(v.tryT||0)>G.time)return;if(!(inRoad(v)>.3))return;v.tryT=G.time+6;
    // whoever left it standing comes back for it when it is quiet
    if(!v.dead&&v.hp/v.max>.4&&G.life&&!(v.backT>1)){const o=G.npcs.find(n=>n.car===v&&!n.dead&&!n.gone&&!n.out&&!n.wnd&&!n.vehicle&&!n.hop&&!n.scripted&&!n.keep&&!n.jay&&!n.fight&&!n.rx&&di(n.ch.pos,p)<60);if(o){v.backT=(v.backT||0)+1;v.tryT=G.time+15;o.life={k:'tocar',v,i:0,slow:1};return}}
    const n=helper(v);/* a bus is not pushed: somebody gets in and drives it on; so is a sound car for which there is no place at the kerb */
    if(!v.dead&&v.hp/v.max>.4&&G.life&&n&&(v.d.mass>5000||j>40&&!kerb(v))){v.tryT=G.time+20;n.life={k:'tocar',v,i:0,slow:1};return}
    if(v.d.mass>5000&&j<50)return;if(n&&v.d.mass<=5000)aside(v,n);else if(j>(T.hidden(p.x,p.z)?30:50))aside(v,null)}
/** the player has left the place where something happened: everything there starts afresh */
export function reset(at,r=45){let k=0;for(const v of[...G.vehicles])if(!exempt(v)&&di(v.pos,at)<r&&(fixed(v)||v.jT>8)&&(v.near??0)>60){drop(v,'reset');k++}return k}
