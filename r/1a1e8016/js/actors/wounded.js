// People who are shot or run over and live: they stay on the ground, call out, drag themselves, somebody helps, somebody rings, an ambulance comes.
// n.wnd={t,dur,mode,zone,tended}. Killing blows still kill; mission people keep the simple rules (see inPlay in fight.js).
import * as THREE from 'three';
import {G} from '../core/game.js';import {rand,clamp} from '../core/util.js';import {navFor} from '../world/nav.js';
import {call as callAmbulance,coming,updateAmbulance,initAmbulance} from '../vehicles/ambulance.js';import {inPlay,knockout} from './fight.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),di=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export const hurtOnes=new Set();let wait=0;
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
  if(W.t>W.dur&&!coming(n)){if(W.tended||n.hp>n.maxHp*.26||/arm|fore/.test(W.zone))up(n);else{hurtOnes.delete(n);n.wnd=null;n.pin=false;if(Math.random()<.45||G.rules?.noKill)knockout(n,null,null,{takedown:true});else n.die('wound',null)}}}
const up=n=>{n.wnd=null;hurtOnes.delete(n);n.pin=false;const d=n.ch.pose('get_up_back',{fade:.3})||1.6;n.ch.wounds.torso=Math.max(n.ch.wounds.torso||0,.35);n.woozy=G.time+40;n.ch.gait='tired';n.stagT=d;n.hurry=G.time+40;n.state=n.o.state||'life';n.life=null;if(n.jay)n.leave=true};
// who helps: whoever they are with, then bold or kind strangers, then a colleague. Never while it is still going on
const calm=p=>G.time-(G.react?.loud??-99)>4.5&&!G.npcs.some(m=>m.state==='combat'&&!m.dead&&di(m.ch.pos,p)<30);
function seek(n,W){const p=n.ch.pos,h=W.help;if(h&&(h.dead||h.gone||h.out||h.wnd||h.rx?.k!=='aid'&&h.law?.k!=='aid'))W.help=null;
  if(n.jay){if(W.help||!G.law)return;let b=null,bd=34;for(const m of G.npcs)if(m.tac&&m!==n&&!m.dead&&!m.out&&!m.wnd&&!m.vehicle&&!m.hop&&m.law?.k!=='chal'&&m.law?.k!=='cover'&&!(m.state==='combat'&&m.los)){const d=di(m.ch.pos,p);if(d<bd){bd=d;b=m}}if(b){W.help=b;b.cover=null;b.duck=false;if(b.state==='combat')b.state='x';G.law.duty(b,'aid',{who:n});vox(b,'mandown')}return}
  if(!W.help&&G.react&&calm(p)){let b=null,bs=.35;for(const m of G.npcs){if(m.jay||m===n||m.dead||m.out||m.wnd||m.vehicle||m.keep||m.scripted||m.ally||m.fight||m.medic||G.react.rank(m)>3)continue;const d=di(m.ch.pos,p);if(d>26)continue;const I=G.react.id(m),s=(m===n.mate||m.mate===n?2:0)+I.bold*.7+(I.side==='sympathetic'?.3:0)-d*.02;if(s>bs){bs=s;b=m}}if(b&&G.react.start(b,'aid',{who:n,p,dur:70},rand(.3,1)))W.help=b}
  if(!W.rang&&calm(p)&&W.t>9)W.rang=call(n)?1:0}
// ---------- the ambulance: js/vehicles/ambulance.js ----------
export const call=n=>{if(wait>G.time||!n.wnd)return false;const ok=callAmbulance(n);if(!ok)wait=G.time+6;return ok};
export function updateWounded(dt){for(const n of hurtOnes)if(n.dead||n.gone||!n.wnd)hurtOnes.delete(n);updateAmbulance(dt)}
export function initWounded(){if(G.wounded)return G.wounded;const A=initAmbulance();return G.wounded={down,call,list:hurtOnes,get ambulance(){return A.jobs[0]||null},clear(){A.clear();wait=0;hurtOnes.clear()}}}
