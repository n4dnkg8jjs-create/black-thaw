// People who are shot or run over and live: they stay on the ground, call out, drag themselves, somebody helps, somebody rings, an ambulance comes.
// n.wnd={t,dur,mode,zone,tended}. Killing blows still kill; mission people keep the simple rules (see inPlay in fight.js).
import * as THREE from 'three';
import {G} from '../core/game.js';import {rand,clamp} from '../core/util.js';import {navFor} from '../world/nav.js';
import {VEH,Vehicle} from '../vehicles/vehicle.js';import {Driver} from '../vehicles/driver.js';import {inPlay,knockout} from './fight.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),di=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export const hurtOnes=new Set();let amb=null,wait=0;
const pose=(n,l,o)=>{for(const k of l)if(n.ch.has?.(k)){n.ch.pose(k,o);return k}n.ch.pose(l.at(-1),o);return l.at(-1)};
const vox=(n,k)=>{n.mute=0;return n.say(k,true)};
// would this blow put somebody on the ground alive instead of killing them?
export function survives(n,d,zone,kind,x=Math.random()){if(n.last1||inPlay(n)||n.ally||n.wnd||n.out||n.vehicle||n.hop||G.inside||zone==='head'||n.vit==='heart'||kind==='toxin'||kind==='fire'||kind==='blade'&&x>.35)return false;const over=(d-n.hp)/n.maxHp;if(over>1.1)return false;const limb=/arm|fore|leg|shin/.test(zone||'');return x<(limb?.85:kind==='car'?.6:kind==='blast'?.4:.45)-(over>.5?.2:0)}
export function down(n,o={}){if(n.wnd||n.dead||n.out)return;const ch=n.ch;G.fight.end(n,'down',true);if(n.rx)G.react?.finish(n,true);n.letGo();n.law=null;n.gst=null;n.path=null;n.pin=false;n.back=false;n.duck=false;n.face=null;ch.aimT=0;n.burst=0;n.alert=0;n.sees=0;if(n.state==='combat'||n.state==='law')n.state=n.heatUnit?'life':n.o.state||'life';
  n.wnd={t:0,dur:rand(75,120),mode:'fall',mt:.9,zone:o.zone||'torso',tended:0,src:o.src,crawl:Math.random()<.6?rand(7,16):0,sy:rand(1,2)};n.hp=clamp(n.hp,n.maxHp*.16,n.maxHp*.3);hurtOnes.add(n);const w=ch.weapon;if(w&&!w.def.melee){const g=w.obj;ch.weapon=null;n.dropped=G.pickups.weapon(w,g.position.clone(),V(rand(-1,1),1.2,rand(-1,1)));n.gun=null}else if(w)ch.setWeapon(null);
  const y=ch.yaw,front=o.dir?o.dir.x*Math.sin(y)+o.dir.z*Math.cos(y)<0:true;pose(n,[/leg|shin/.test(n.wnd.zone)?'fall_side':front?'fall_back':'fall_front','fall_back'],{fade:.12});G.audio.play('body_fall',{pos:ch.pos,vol:.7});
  if(/leg|shin/.test(n.wnd.zone)){const k=/_r/.test(n.wnd.zone)?'leg_r':'leg_l';ch.wounds[k]=Math.max(ch.wounds[k]||0,.6)}G.gore?.bleed?G.gore.bleed(ch,.6):ch.bleed(.8);
  if(o.src===G.player)G.heat.crime(n.jay?'copassault':'shot',ch.pos,{not:n});if(n.jay)setTimeout(()=>{if(n.wnd&&!n.dead&&n.tac)G.law?.radio?.(n,null,null,{kind:'copdown',p:ch.pos.clone(),t:2.2})},1200);G.bus.emit('npcDown',n,o.src)}
const MODES={sit:['wounded_sit','sit_slump','bleed_out'],lie:['wounded_lie','bleed_out'],crawl:['drag_self','crawl'],plead:['plead'],care:['wounded_lie','bleed_out']};
const turn=(ch,a,k)=>{const d=a-ch.yaw;ch.yaw+=Math.atan2(Math.sin(d),Math.cos(d))*k};
export function step(n,dt){const W=n.wnd,ch=n.ch,p=ch.pos,pl=G.player,P=pl.vehicle?pl.vehicle.pos:pl.ch.pos,dp=di(P,p);W.t+=dt;n.path=null;n.pin=true;ch.vel.set(0,0,0);if(n.carried)return;
  if(W.mode==='fall'){if((W.mt-=dt)>0)return;W.mode='-'}
  const threat=dp<3.6&&pl.weaponOut&&!pl.vehicle&&!n.jay&&Math.abs(P.y-p.y)<2,want=W.tended?'care':threat&&(W.pt=(W.pt||0)+dt)<8?'plead':W.crawl>0&&W.t>2.4&&W.t<2.4+W.crawl?'crawl':/arm|fore/.test(W.zone)||W.t>30&&n.hp>n.maxHp*.2?'sit':'lie';
  if(want!==W.mode&&(W.hold=(W.hold||0)-dt)<=0){W.hold=1.1;W.mode=want;pose(n,MODES[want],{loop:true,fade:.45})}
  if(W.mode==='crawl'){const a=W.a??=Math.atan2(p.x-P.x,p.z-P.z)+rand(-.5,.5),v=.34*dt,x=p.x+Math.sin(a)*v,z=p.z+Math.cos(a)*v;turn(ch,a,Math.min(1,dt*2.5));if(!navFor()?.blocked(x,z)){p.x=x;p.z=z;ch.vel.set(Math.sin(a)*.34,0,Math.cos(a)*.34)}else W.crawl=0}else if(W.mode==='plead')turn(ch,Math.atan2(P.x-p.x,P.z-p.z),Math.min(1,dt*2.5));p.y=n.gy(p.x,p.z);
  if((W.sy-=dt)<0){W.sy=rand(7,13)*(W.tended?1.8:1);vox(n,W.mode==='plead'?'beg':n.jay?'wounded_cop':'wounded')}
  if(W.tended)n.hp=Math.min(n.maxHp*.5,n.hp+dt*1.2);if((W.ht=(W.ht??rand(2,4))-dt)<0){W.ht=2.5;seek(n,W)}
  if(W.t>W.dur&&!(amb&&amb.for===n)){if(W.tended||n.hp>n.maxHp*.26||/arm|fore/.test(W.zone))up(n);else{hurtOnes.delete(n);n.wnd=null;n.pin=false;if(Math.random()<.45||G.rules?.noKill)knockout(n,null,null,{takedown:true});else n.die('wound',null)}}}
const up=n=>{n.wnd=null;hurtOnes.delete(n);n.pin=false;const d=n.ch.pose('get_up_back',{fade:.3})||1.6;n.ch.wounds.torso=Math.max(n.ch.wounds.torso||0,.35);n.woozy=G.time+40;n.ch.gait='tired';n.stagT=d;n.hurry=G.time+40;n.state=n.o.state||'life';n.life=null;if(n.jay)n.leave=true};
// who helps: whoever they are with, then bold or kind strangers, then a colleague. Never while it is still going on
const calm=p=>G.time-(G.react?.loud??-99)>4.5&&!G.npcs.some(m=>m.state==='combat'&&!m.dead&&di(m.ch.pos,p)<30);
function seek(n,W){const p=n.ch.pos,h=W.help;if(h&&(h.dead||h.gone||h.out||h.wnd||h.rx?.k!=='aid'&&h.law?.k!=='aid'))W.help=null;
  if(n.jay){if(W.help||!G.law)return;let b=null,bd=34;for(const m of G.npcs)if(m.tac&&m!==n&&!m.dead&&!m.out&&!m.wnd&&!m.vehicle&&!m.hop&&m.law?.k!=='chal'&&m.law?.k!=='cover'&&!(m.state==='combat'&&m.los)){const d=di(m.ch.pos,p);if(d<bd){bd=d;b=m}}if(b){W.help=b;b.cover=null;b.duck=false;if(b.state==='combat')b.state='x';G.law.duty(b,'aid',{who:n});vox(b,'mandown')}return}
  if(!W.help&&G.react&&calm(p)){let b=null,bs=.35;for(const m of G.npcs){if(m.jay||m===n||m.dead||m.out||m.wnd||m.vehicle||m.keep||m.scripted||m.ally||m.fight||m.medic||G.react.rank(m)>3)continue;const d=di(m.ch.pos,p);if(d>26)continue;const I=G.react.id(m),s=(m===n.mate||m.mate===n?2:0)+I.bold*.7+(I.side==='sympathetic'?.3:0)-d*.02;if(s>bs){bs=s;b=m}}if(b&&G.react.start(b,'aid',{who:n,p,dur:70},rand(.3,1)))W.help=b}
  if(!W.rang&&calm(p)&&W.t>9){W.rang=1;call(n)}}
// ---------- the ambulance ----------
export function call(n){if(amb||wait>G.time||!n.wnd||G.inside||!G.traffic?.spot)return false;amb={for:n,st:0,t:0,at:G.time+rand(14,24)};return true}
const medic=(v,i)=>{const n=G.spawner.make(i?'nurse':'rescue',v.pos,{state:'hold',tint:{cloth:0xd8dcd6},brave:true});n.amb=true;n.medic=true;v.put(n,i);return n};
export function updateWounded(dt){for(const n of hurtOnes)if(n.dead||n.gone||!n.wnd)hurtOnes.delete(n);const A=amb;if(!A)return;const n=A.for,v=A.v;
  const drop=()=>{amb=null;wait=G.time+20;if(!v)return;for(const m of A.men){m.o.brave=false;m.medic=false;m.state=m.o.state='life';if(!m.dead&&!m.gone&&!m.vehicle)m.life={k:'tocar',v,i:m.seat0}}v.keep=false;v.siren=false;const off=k=>{if(v.gone||v.dead)return;const q=v.occ[0];if(q&&q!==G.player)G.crew.driveOn(v,q);else if(!q&&k<6)setTimeout(()=>off(k+1),2500)};off(0)};
  A.t+=dt;if(n.gone||n.dead||n.out||!n.wnd&&A.st<4||v&&(v.dead||v.gone))return drop();const p=n.ch.pos;
  if(A.st===0){if(G.time<A.at)return;const s=G.traffic.spot(p.x,p.z,90,230,G.traffic.hidden);if(!s){A.at=G.time+3;if(A.t>70)amb=null;return}const a=A.v=new Vehicle(VEH.ambulance?'ambulance':'van',s.x,s.z,s.yaw,VEH.ambulance?{}:{tint:0xdfe2dc});a.keep=true;a.siren=true;A.men=[medic(a,0),medic(a,1)];A.men.forEach((m,i)=>m.seat0=i);new Driver(a,{speed:14,care:true,reckless:true}).go(p.x,p.z);A.st=1;A.t=0;return}
  if(A.st===1){const d=di(v.pos,p);if(d<15||v.driver.done&&d<40||A.t>70&&d<45){v.driver.off=true;v.in.t=0;v.in.b=1;if(Math.abs(v.spd)<1){A.st=2;A.t=0;for(const m of A.men)if(m.vehicle)v.leave(m,{hurry:true,then:q=>{q.state='hold'}})}}else if(A.t>95){for(const m of A.men)m.remove();v.remove();amb=null;n.wnd.rang=0}return}
  const go=(m,x,z,sp=3.4)=>{if(Math.hypot(x-m.ch.pos.x,z-m.ch.pos.z)>.5){m.goal(x,z,sp);return false}m.path=null;return true},able=m=>!m.dead&&!m.out&&!m.gone&&!m.vehicle&&!m.hop&&!m.wnd;
  if(A.st===2){let ok=0;A.men.forEach((m,i)=>{if(!able(m))return;m.look=p;const y=n.ch.yaw+(i?1.6:-1.6);if(m.kn||go(m,p.x+Math.sin(y)*.8,p.z+Math.cos(y)*.8)||A.t>16){m.path=null;if(!m.kn){m.kn=1;pose(m,['help_wounded','kneel_work','Fixing_Kneeling'],{loop:true,fade:.3});if(!i)vox(m,'medic')}ok++}});if(ok){n.wnd.tended=1;if(!A.b){A.b=1;G.gore?.bandage?.(n.ch,n.wnd.zone)}if((A.k=(A.k||0)+dt)>8){for(const m of A.men){m.kn=0;m.ch.stop?.(.3)}const h=n.wnd.help;if(h?.rx?.k==='aid')h.rx.t=1e3;
        // no stretcher: they get him to his feet and to the rear door
        n.wnd=null;hurtOnes.delete(n);n.pin=false;n.state=n.o.state='hold';n.o.brave=true;n.ch.pose('get_up_back',{fade:.3});n.ch.gait='tired';n.stagT=1.8;A.st=4;A.t=0}}else if(A.t>25)drop();return}
  const f=v.fwd(),bx=v.pos.x-f.x*(v.d.s[2]+.7),bz=v.pos.z-f.z*(v.d.s[2]+.7),there=A.t>1.8&&go(n,bx,bz,.95);A.men.forEach((m,i)=>{if(able(m)){const y=n.ch.yaw+(i?1.57:-1.57);m.goal(p.x+Math.sin(y)*.62,p.z+Math.cos(y)*.62,1.5);m.look=p}});if(there||A.t>26){G.audio.play('car_door',{pos:v.pos});G.bus.emit('rescued',n);n.remove();drop()}}
export function initWounded(){if(G.wounded)return G.wounded;return G.wounded={down,call,list:hurtOnes,get ambulance(){return amb},clear(){amb=null;wait=0;hurtOnes.clear()}}}
