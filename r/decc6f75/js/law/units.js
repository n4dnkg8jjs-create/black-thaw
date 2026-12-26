// Cars on call: they start a real distance away, drive the streets to the place that was reported, and empty out there.
// A crew follows the player only while somebody in the car can see them; after that they have the last place on the radio.
import * as THREE from 'three';
import {G} from '../core/game.js';import {clamp,rand,pick} from '../core/util.js';import {GR} from '../core/physics.js';import * as L from '../world/layout.js';
import {driveOn} from '../vehicles/crew.js';import {W} from './state.js';import {E,match,armed,ppos,pspeed,sig,note,blank} from './look.js';import {report,raise} from './report.js';import {contact,duty,engage,force,off,free} from './police.js';import {speak} from './act.js';import {wanted,gap,levelTier} from './ladder.js';
const V=p=>new THREE.Vector3(p.x,p.y||0,p.z),di=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const CREW=[null,{v:'patrol',n:2,c:['police']},{v:'patrol',n:2,c:['police'],foam:1},{v:'patrol',n:3,c:['police','trooper'],foam:1},{v:'apc',n:4,c:['trooper','trooper','tracker','heavy']},{v:'apc',n:4,c:['trooper','heavy','trooper','tracker']},{v:'tank',n:1,c:['trooper']}];
// cars wanted now: the ladder decides, by what is known, who is there and what they asked for
export const need=()=>{const H=G.heat;let s=0;for(const n of off)if(n.law?.on)s++;return wanted({tier:levelTier(H.lvl),site:s,asked:W.asked||0,since:G.time-W.t0})+(H.lvl>=6?0:0)};
const roadLen=v=>{const d=v.driver,p=v.pos;if(!d?.pts?.length)return 0;let s=0,a=[p.x,p.z];for(let i=d.i;i<d.pts.length;i++){const b=d.pts[i];s+=Math.hypot(b[0]-a[0],b[1]-a[1]);a=b}return s};
// a car whose crew is gone is only a parked car: it must not keep others from being sent
// an armoured car whose squad is gone pulls out, and makes room on the radio for the next one
const spent=v=>v.d.turret&&v.landed&&!v.dead&&!v.gone&&!v.see&&(v.sd??99)>70&&v.occ.filter(Boolean).length===1&&!v.rb&&!off.some(m=>m.myCar===v)&&!G.npcs.some(m=>m.hop?.v===v);
function prune(){const S=G.spawner;for(let i=S.units.length;i--;){const v=S.units[i];if(spent(v)){if(!v.spT)v.spT=G.time;else if(G.time-v.spT>10){S.units.splice(i,1);v.spT=0;v.landed=v.unit=v.siren=v.empty=false;for(const m of v.occ)if(m){m.heatUnit=false;m.state=m.o.state='life'}if(v.driver){v.driver.chase=null;v.driver.max=9}driveOn(v,v.occ[0])}continue}v.spT=0;if(v.gone||v.dead||v.occ.some(Boolean)||off.some(m=>m.myCar===v)||G.npcs.some(m=>m.hop?.v===v)){v.mtT=0;continue}if(!v.mtT)v.mtT=G.time;else if(G.time-v.mtT>5){S.units.splice(i,1);v.unit=false;v.siren=false;v.auto=false;v.empty=false;v.mtT=0;v.traffic=true;if(!G.traffic.list.includes(v))G.traffic.list.push(v);if(v.driver){v.driver.off=true;v.driver.chase=null}}}}
let prT=0;export function dispatch(){const H=G.heat,S=G.spawner;if(S&&G.time>prT){prT=G.time+1;prune()}if(H.lvl<1||G.inside||G.noDispatch||!S?.on||W.q||G.time<W.nextT)return;const T=levelTier(H.lvl);W.nextT=G.time+gap(T,Math.random());const l=S.units.filter(v=>!v.dead&&!v.gone);if(l.length>=need()){W.nextT=Math.min(W.nextT,G.time+4);return}if(T===1&&W.sent>0||W.sent>=[0,1,3,7,14,99][T])return;
  const men=G.npcs.reduce((a,n)=>a+(n.heatUnit&&!n.dead?1:0),0);if(men>=Math.max(6,G.engine.q.npc*.55))return;
  // patrols that were in the street already count: a murder brings a handful of officers, not a regiment
  if(!W.mission&&T<5){let on=0;for(const n of G.npcs)if(n.tac&&!n.dead&&!n.out&&!n.wnd&&!n.keep&&(n.heatUnit||di(n.ch.pos,W.place)<80))on++;if(on>=[0,3,5,8,11][T]){W.nextT=G.time+5;return}}
  // whoever is already driving about nearby goes first
  if(H.lvl<4){let b=null,bd=230;for(const v of G.traffic.list)if(v.patrol&&!v.unit&&!v.dead&&v.auto&&!v.convoy&&!v.out){const d=di(v.pos,W.place);if(d<bd){bd=d;b=v}}if(b){S.muster(b);W.sent++;return}}
  let c=CREW[H.lvl];if(c.v==='tank'&&(H.v<6.1||G.vehicles.some(v=>v.id==='tank'&&!v.dead)||Math.random()<.5))c=CREW[5];if(H.lvl>=4&&l.length%2)c=CREW[3];if(spawnUnit(c,W.place))W.sent++;else W.nextT=G.time+3}
// a man in a known car: which way he was last seen going
const heading=()=>W.force>0&&W.dir&&G.player.vehicle&&W.desc.cv===G.player.vehicle&&pspeed()>6?W.dir:null;
function spawnUnit(c,at){const P=ppos(),T=G.traffic,hd=heading()&&G.heat.lost<50?W.dir:null,ok=(x,z)=>Math.hypot(x-P.x,z-P.z)>85&&T.hidden(x,z)&&(Math.abs(x)<440&&Math.abs(z)<440||Math.abs(at.x)>430||Math.abs(at.z)>430);const m=W.mission,q=hd&&T.spot(clamp(P.x+hd.x*125,-400,400),clamp(P.z+hd.z*125,-400,400),4,85,ok)||T.spot(at.x,at.z,m?110:150,m?200:270,ok)||T.spot(at.x,at.z,95,330,ok);return q?G.spawner.unit(c.v,q,c,at):null}
// put a crew in a car. Called by the spawner, which owns the constructor
export function crew(v,c,make){for(let i=0;i<c.n;i++){const m=make(c.c[i%c.c.length],c.foam&&i===c.n-1&&c.n>1&&W.t0?{weapon:'foamgun'}:{});m.heatUnit=true;m.hostile=true;m.state=m.o.state='life';v.put(m,i)}go(v,W.place)}
export function go(v,at){const d=v.driver;d.off=false;v.auto=true;d.chase=null;d.roam=false;d.o.reckless=false;d.o.blue=d.o.care=true;d.max=v.id==='tank'?9:v.id==='apc'?14:17;v.to=V(at);d.go(at.x,at.z);v.eta=roadLen(v)/(d.max*.72)+3;v.sent=G.time;v.see=0;v.et=0;v.know=0;v.rec=null;G.bus.emit('dispatch',{v,eta:v.eta,place:v.to})}
const o0={x:0,y:0,z:0},o1={x:0,y:0,z:0};
function eyes(v,dt){if((v.et=(v.et??rand(0,.25))-dt)>0)return v.see;v.et=.25;v.see=0;const p=G.player,P=ppos(),d=di(v.pos,P);v.sd=d;if(p.dead||d>E.range*1.35||!v.occ.some(Boolean))return 0;const f=v.fwd(),a=((P.x-v.pos.x)*f.x+(P.z-v.pos.z)*f.z)/(d||1);if(a<-.25&&d>14)return 0;o0.x=v.pos.x;o0.y=v.pos.y+(v.d.armor?2.2:1.5);o0.z=v.pos.z;o1.x=P.x;o1.y=P.y+1.25;o1.z=P.z;if(!G.phys.clear(o0,o1,GR.WORLD))return 0;
  // seeing is not knowing: the crew has to make out that it is you
  const now=sig();if(v.rec===now&&(G.heat.lost<30||W.mission))return v.see=1;const D=W.desc,p0={ch:{pos:v.pos}},m=armed()?1:p.vehicle&&D.cv===p.vehicle?.8:match(D,p0);v.know=clamp((v.know||0)+.25*(m*m*1.9-.18)*(1.2-d/(E.range*1.4)),0,1);if(v.know>=.6||W.mission&&G.heat.lvl>=2){v.rec=now;v.know=0;return v.see=1}return 0}
// one car, every frame. true = the crew sees you and may shoot
export function unit(v,dt){const H=G.heat,d=v.driver,p=G.player,P=ppos();if(!d)return false;const s=eyes(v,dt),n=v.occ.find(Boolean);if(!n||v.rb)return reboard(v,n);v.eta=Math.max(0,(v.eta||0)-dt);
  if(s&&!W.q){contact(n,dt);v.lostT=0;v.arr=0;
    if(p.vehicle){if(!d.chase){d.off=false;v.auto=true;d.o.care=false;d.chase=p;d.max=v.id==='tank'?9:v.id==='apc'?16:22+Math.min(5,H.lvl)}if(H.lvl<1)return false;if(W.force<2&&(W.violent||H.lvl>=2)&&pspeed()>7){v.wT=(v.wT||0)+dt;if(v.wT>2&&!v.w1){v.w1=1;loud(v,'pullover')}if(v.wT>9&&!v.w2){v.w2=1;loud(v,'pullover')}if(v.wT>15&&W.violent)force(2)}
      else if(pspeed()<1.2&&v.sd<20&&!p.dead){v.stT=(v.stT||0)+dt;if(v.stT>1)v.empty=true}else v.stT=0}
    else{if(d.chase||v.sd>22&&(v.gT=(v.gT||0)-dt)<0){d.chase=null;v.gT=1.2;d.go(P.x,P.z);d.off=false}if(v.sd<24)v.empty=true;else if(v.sd<62&&Math.abs(v.spd)<1.5){if((v.jamT=(v.jamT||0)+dt)>1.6){v.jamT=0;v.empty=true}}else v.jamT=0}
    return W.force>=2||W.mission}
  // round the corner and out of sight: they saw which way he turned, and stay on him for some seconds. Only then he is gone
  if(d.chase&&p.vehicle&&!p.dead&&!W.q&&(v.lostT=(v.lostT||0)+dt)<(H.lvl>=3?7.5:5)){W.place.copy(P);W.known.r=10;const l=pspeed();if(l>2)W.dir={x:p.vehicle.lv.x/l,z:p.vehicle.lv.z/l};if((v.d.mass||0)<4000)d.max=clamp(l+7,17,31);return false}
  if(d.chase){d.chase=null;d.o.care=true;v.gT=0;if(p.vehicle)W.tipT=G.time}
  // jammed, or left far behind, somewhere out of sight: that crew is written off, and another car comes from another side, while the trail is fresh from the way he is heading
  const far=heading()&&v.sd>165&&H.lost<(H.lvl>=3?50:28)&&G.time>(W.recT||0);if(!s&&v.sd>75&&!v.d.turret&&!v.landed&&v.occ[0]&&!d.off&&(far||Math.abs(v.spd)<1)){if((v.dead0=(v.dead0||0)+dt)>(far?1.5:9)&&G.traffic.hidden(v.pos.x,v.pos.z)){if(far)W.recT=G.time+(H.lvl>=3?6:9);const U=G.spawner.units,i=U.indexOf(v);if(i>=0)U.splice(i,1);for(const m of v.occ)if(m&&!m.keep){v.take(m);m.remove()}v.remove();W.sent=Math.max(0,W.sent-1);W.nextT=Math.min(W.nextT,G.time+(far?.4:3));return false}}else v.dead0=0;
  // what the radio says
  const car_=!!heading();if((G.time-W.contactT<9||G.time-(W.tipT||-99)<9)&&(v.gT=(v.gT||0)-dt)<0){v.gT=2;/* a man in a car is not where he was called in: they drive to where he is heading */const k=car_?55:0,X=clamp(W.place.x+(k?W.dir.x*k:0),-425,425),Z=k?clamp(W.place.z+W.dir.z*k,-425,425):W.place.z,at=k?new THREE.Vector3(X,0,Z):V(W.place);if(!v.to||di(v.to,at)>(k?30:18)){v.to=at;d.off=false;v.auto=true;d.max=v.d.turret||v.d.track?d.max:car_?23:17;d.go(at.x,at.z);v.arr=0}}
  const D=di(v.pos,v.to||W.place),here=D<17||d.done||d.i>=d.pts.length-1&&D<30;if(v.empty)return false;
  if(here){v.eta=0;v.arr=(v.arr||0)+dt;if(!v.said&&n.d<60){v.said=1;v.siren=H.lvl>=3}
    // a man in a car is looked for from a car, anyone else on foot
    if(v.d.turret||W.desc.vc>.3&&W.desc.cv&&(v.cruise||0)<4){if(v.arr>1.5){v.cruise=(v.cruise||0)+1;v.arr=0;W.onScene++;const r=60+v.cruise*30,a=rand(0,6.28),q=L.nearestWalk(W.place.x+Math.sin(a)*r,W.place.z+Math.cos(a)*r);v.to=new THREE.Vector3(q[0],0,q[1]);d.off=false;d.go(q[0],q[1]);d.max=9}}else v.empty=true}
  // held up behind the others, or by a tram, with the place in sight: walk the rest
  else if(Math.abs(v.spd)<1&&!(car_&&D>25)){if((v.jamT=(v.jamT||0)+dt)>(D<75?3.5:12)||G.time-v.sent>75){v.jamT=0;if(D<130||G.time-v.sent>75)v.empty=true}}else v.jamT=0
  return false}
// he has taken a car and the crew are standing in the street: back in, after him
function reboard(v,n){const pv=G.player.vehicle;if(!v.rb){if(!pv||v.dead||G.heat.lvl<1||G.time-W.contactT>10||di(v.pos,pv.pos)<14)return false;let i=0;for(const m of off)if(m.myCar===v&&!m.vehicle&&!m.hop&&!m.stagT&&di(m.ch.pos,v.pos)<40){free(m);m.ch.aimT=0;m.cover=null;m.duck=false;m.state=m.o.state='life';m.life={k:'tocar',v,i:i++,run:1}}if(i){v.rb=G.time;v.empty=false}return false}
  const wait=off.some(m=>m.myCar===v&&m.life?.k==='tocar'&&m.life.v===v)||G.npcs.some(m=>m.hop?.back&&m.hop.v===v);if(wait&&G.time-v.rb<14)return false;for(const m of off)if(m.myCar===v&&m.life?.k==='tocar'){m.life=null;duty(m,'search',{})}v.rb=0;if(v.occ[0]){v.siren=true;v.landed=false;v.said=0;v.cruise=0;go(v,W.place)}else if(n)v.empty=true;return false}
const loud=(v,k)=>{const n=v.occ.find(Boolean);if(n){n.d=Math.min(n.d??0,20);n.mute=0;n.say(k,true)}};
// feet on the ground
export function landed(m,v){m.myCar=v;m.o.state='life';m.ch.aimT=0;if(!v.landed){v.landed=true;W.onScene++}const n=off.filter(o=>o.myCar===v&&o!==m).length;if(W.force>0&&G.time-W.contactT<4&&m.canSee(ppos(),60,false)){engage(m);return 'fight'}duty(m,'search',{first:n===0,to:n===0?null:G.time-W.contactT<12?V(W.place):null});m.aimW=W.violent;if(n===0&&m.d<40&&G.time-W.contactT>6)m.say('arrive',true);return 'search'}
