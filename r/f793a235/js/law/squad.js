// Officers who work together: who shoots while who moves, what they tell each other, helping a man who is down, closing a street, covering the dead.
// Everything said here is tied to something that has just been decided or seen. G.squad.reset() forgets it all.
import * as THREE from 'three';
import {G} from '../core/game.js';import {rand,pick,clamp} from '../core/util.js';import * as L from '../world/layout.js';import {navFor} from '../world/nav.js';
import {W} from './state.js';import {ppos,pspeed,armed,sees} from './look.js';import {off,duty,free} from './police.js';import {radio,raise,CR} from './report.js';import {gest,shout,speak} from './act.js';import {onSite,wanted,levelTier} from './ladder.js';
const di=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),V=p=>new THREE.Vector3(p.x,p.y||0,p.z);
const movers=new Set(),said={};let t0=0,lineT=0,lost=0,inCar=0,still=0,stillP={x:0,z:0},siteT=0,clothT=0,harshT=0,talkT=0,yardT=0;const sheets=[];
// one voice at a time, and nobody repeats the same order within a few seconds
export function call(n,k,gap=8){if(!n||n.dead||n.out||(n.d??99)>45||G.time<lineT||G.time-(said[k]??-99)<gap)return false;if(!shout(n,k))return false;lineT=G.time+rand(1.7,2.8);said[k]=G.time;return true}
export const reset=()=>{movers.clear();for(const k in said)delete said[k];lineT=lost=inCar=still=siteT=clothT=harshT=talkT=0;for(const s of sheets){G.scene.remove(s.m);s.b.sheet=null}sheets.length=0};
// may this one leave his cover now? Only a third of them move at a time; the others keep the man's head down
export function may(n){if(!n.tac||!n.cover)return true;const l=off.filter(m=>m.state==='combat'&&!m.dead&&di(m.ch.pos,n.ch.pos)<45);if(l.length<2)return true;for(const m of movers)if(m.dead||m.out||m.state!=='combat'||G.time>m.bndT)movers.delete(m);if(movers.has(n))return true;if(movers.size>=Math.max(1,Math.floor(l.length/3)))return false;
  // somebody has to be shooting
  if(!l.some(m=>m!==n&&!movers.has(m)&&m.los&&!(m.rlT>0)))return Math.random()<.3;movers.add(n);n.bndT=G.time+5;n.bnd=1;
  const P=ppos(),a=n.ch.pos,f=l.find(m=>m!==n&&m.role==='flank'),c=n.cover;if(n.role==='flank'&&c){const s=(c.x-a.x)*(P.z-a.z)-(c.z-a.z)*(P.x-a.x);call(n,s>0?'right':'left',7)}else call(n,'moving',6);return true}
export const arrived=n=>{if(!n.bnd)return;n.bnd=0;movers.delete(n);if(Math.random()<.5)call(n,'set',7)};
// they wait for the van when they are too few: nobody goes nearer than this
export const standoff=()=>{const T=levelTier(G.heat.lvl),need=T>=4?4:T>=3?3:0;if(!need||W.mission)return 0;let k=0;for(const n of off)if(n.state==='combat'&&!n.dead)k++;return k<need&&G.time-W.t0<70?17:0};
const nearest=(P,r,f)=>{let b=null,bd=r;for(const n of off){if(n.vehicle||n.hop||f&&!f(n))continue;const d=di(n.ch.pos,P);if(d<bd){bd=d;b=n}}return b};
// ---------- what the first men on the spot find ----------
export function site(n){if(G.time<siteT||W.q||W.ch)return;siteT=G.time+11;const P=n.ch.pos;let dead=0,out=0,wd=0,cops=0;for(const m of G.npcs){if(!(m.dead||m.out||m.wnd)||m.gone||m.hidden||m.acc||m.told||di(m.ch.pos,W.place)>34||di(m.ch.pos,P)>30||!(di(m.ch.pos,P)<9||n.canSee(m.ch.pos,28,false)))continue;m.told=1;if(m.jay)cops++;else if(m.dead&&!m.ko)dead++;else if(m.wnd)wd++;else out++}
  const act=onSite({dead,wounded:wd,out,cops,shots:W.shotT>W.t0,x:Math.random()});if(act){W.asked=(W.asked||0)+1;call(n,'moreunits',5);radio(n,null,null,{kind:act,p:V(P),t:2.2,quiet:true})}else if(G.heat.lvl===1&&!W.small){W.small=1;call(n,'smallcall',30)}}
// ---------- twice a second ----------
export function tick(dt){if((t0-=dt)>0)return;t0=.45;const H=G.heat,p=G.player,P=ppos();if(G.inside||p.dead)return;drape();if(H.lvl<1){lost=0;return}
  let fight=null,k=0,seen=false;for(const n of off)if(n.state==='combat'&&!n.dead){k++;if(!fight||n.d<fight.d)fight=n;if(n.los)seen=true}
  if(k&&!W.q){if(!seen){lost+=.45;if(lost>2.6&&lost<3.1){const i=Math.floor((P.x-L.O)/L.PITCH),j=Math.floor((P.z-L.O)/L.PITCH),lx=W.place.x-L.blockC(i),lz=W.place.z-L.blockC(j);call(fight,Math.abs(lx)<27&&Math.abs(lz)<27?'yard':'lostsight',10)}}else{if(lost>4)call(fight,'seenagain',9);lost=0}
    if(k>=2&&Math.random()<.16){const s=off.find(n=>n.state==='combat'&&n.burst>0&&n.gun?.def.auto);if(s)call(s,'suppress',11)}
    if(standoff()&&Math.random()<.2)call(fight,'holdvan',14);if(k>=4&&still>5&&Math.random()<.15)call(fight,'surround',25);
    // he has sat behind the same wall for a while: somebody talks to him instead
    if(di(P,stillP)>2.5){stillP={x:P.x,z:P.z};still=0}else still+=.45;if(still>9&&!seen&&k>=2&&G.time>talkT&&!armedNow()){const b=pick(off.filter(n=>n.state==='combat'&&di(n.ch.pos,P)<34));if(b&&call(b,'negotiate',12)){talkT=G.time+13;W.talk=G.time}}
    // sitting in a car that does not move
    if(p.vehicle&&pspeed()<1&&k){inCar+=.45;if(inCar>1.2)call(nearest(P,26)||fight,'comeout',7)}else inCar=0}else still=0;
  // a death on the ground and nobody shooting: a tape's worth of men turn people back
  if(H.lvl>=3&&!k&&H.lost>7&&W.onScene>0){let c=0;for(const n of off)if(n.law?.k==='cordon')c++;if(c<2){const n=nearest(W.place,45,n=>n.law?.k==='search'&&!n.law.first&&!n.law.solo);if(n){const a=c?Math.PI:0,b=Math.abs(Math.sin(rand(0,6)))>.7?1.57:0,q=L.nearestWalk(W.place.x+Math.sin(a+b)*23,W.place.z+Math.cos(a+b)*23);duty(n,'cordon',{x:q[0],z:q[1],a:a+b})}}}
  if(!k&&H.lost>9&&G.time>clothT){clothT=G.time+6;const b=G.npcs.find(m=>m.dead&&!m.gone&&!m.sheet&&!m.hidden&&!m.carried&&!m.ch.isMelted&&!m.vehicle&&G.time-m.diedAt>12&&!m.cv),n=b&&nearest(b.ch.pos,22,n=>n.law?.k==='search'||n.state==='life');if(n){b.cv=1;duty(n,'sheet',{b})}}
  // with the city after him they are rough with whoever is standing about
  if(H.lvl>=2&&H.lost>5&&G.time>harshT){harshT=G.time+rand(9,17);const c=G.npcs.find(m=>!m.jay&&!m.dead&&!m.out&&!m.wnd&&!m.vehicle&&!m.keep&&!m.scripted&&!m.ally&&!m.rx&&!m.held&&m.d<42&&nearest(m.ch.pos,13,o=>o.law?.k==='search'));if(c){const n=nearest(c.ch.pos,13,o=>o.law?.k==='search');duty(n,'rough',{w:c})}}}
const armedNow=()=>armed()&&G.player.aiming;
// ---------- jobs ----------
export const JOBS={
  // to a man who is down, kneel, press, talk to him
  aid(n,J,dt){const w=J.who,p=n.ch.pos;if(!w||w.dead||w.gone||!w.wnd||J.t>55||J.t>9&&W.seenBy===n&&n.sees&&G.time-W.contactT<1&&armed()){n.pin=false;gest(n,null);duty(n,'search',{to:n.last?V(n.last):null});return}const y=w.ch.yaw+1.6,x=w.ch.pos.x+Math.sin(y)*.75,z=w.ch.pos.z+Math.cos(y)*.75;if(!J.st&&di(w.ch.pos,p)>1.2&&J.t<14){n.goal(x,z,4.8);return}if(!J.st){J.st=1;n.path=null;n.pin=true;gest(n,n.ch.has?.('help_wounded')?'help_wounded':'kneel_work',{loop:true});call(n,'aid_cop',5)}n.path=null;n.face=w.ch.pos;if((J.k2=(J.k2||0)+dt)>3&&!J.b){J.b=1;w.wnd.tended=1;w.wnd.crawl=0;G.gore?.bandage?.(w.ch,w.wnd.zone);if(!w.wnd.rang&&G.wounded.call(w))w.wnd.rang=1}if(J.k2>14&&J.k2<14.1)call(n,'aid_cop',5)},
  // stand at the end of the street and turn people back
  cordon(n,J,dt){const p=n.ch.pos;if(G.heat.lvl<3||J.t>110){free(n);return}if(Math.hypot(J.x-p.x,J.z-p.z)>1&&J.t<24){n.goal(J.x,J.z,3);return}n.path=null;n.face={x:p.x+Math.sin(J.a)*6,z:p.z+Math.cos(J.a)*6};n.ch.look=Math.sin(G.time*.8+n.no)*.8;if(!J.on){J.on=1;call(n,'closing',12)}if((J.c=(J.c||0)-dt)<0){J.c=1.2;for(const m of G.npcs)if(!m.jay&&!m.dead&&!m.rx&&!m.vehicle&&!m.keep&&!m.scripted&&!m.out&&!m.wnd&&m.life?.k==='route'&&di(m.ch.pos,p)<8&&!(m.shut>G.time)){m.shut=G.time+40;n.face=m.ch.pos;gest(n,'halt');call(n,'closing',6);G.life.interrupt(m,3);m.hurry=G.time+9;setTimeout(()=>{if(!n.dead&&n.law===J)gest(n,null)},1600);break}}},
  // a coat or a blanket over the dead
  sheet(n,J,dt){const b=J.b,p=n.ch.pos;if(!b||b.gone||J.t>20){if(G.heat.lvl)duty(n,'search',{});else free(n);return}if(di(b.ch.pos,p)>1.35&&J.t<14){n.goal(b.ch.pos.x,b.ch.pos.z,1.8);return}n.path=null;n.face=b.ch.pos;if(!J.st){J.st=1;J.e=J.t+2.6;gest(n,'kneel_work',{loop:true});call(n,'coverbody',12)}if(J.t>J.e){cover(b);gest(n,null);if(G.heat.lvl)duty(n,'search',{});else free(n)}},
  // up against the wall with whoever happened to be there
  rough(n,J,dt){const w=J.w,p=n.ch.pos;if(!w||w.dead||w.gone||w.out||w.fight||J.t>15||G.time-W.contactT<2){w?.rx?.k==='hands'&&G.react.finish(w);duty(n,'search',{});return}if(di(w.ch.pos,p)>1.5&&!J.st){n.goal(w.ch.pos.x,w.ch.pos.z,2.8);return}n.path=null;n.face=w.ch.pos;if(!J.st){J.st=1;J.s=J.t;call(n,'harsh',4);gest(n,'shove');G.audio.play('struggle',{pos:p,vol:.5});w.ch.hurtAnim?.('torso',V(w.ch.pos).sub(p).normalize(),12);G.react.start(w,'hands',{p,dur:9},.05)}if(J.st===1&&J.t-J.s>2.4){J.st=2;gest(n,'frisk')}if(J.t-J.s>7){gest(n,null);duty(n,'search',{});if(w.rx?.k==='hands')w.rx.t=99;if(Math.random()<.5)setTimeout(()=>w.say?.('bitter'),1500);G.state.jayHard=Math.min(100,(G.state.jayHard||0)+1)}}
};
// ---------- the sheet itself ----------
let geo=null,mat=null;const v1=new THREE.Vector3(),v2=new THREE.Vector3();
function cover(b){if(!geo){geo=new THREE.PlaneGeometry(1.15,2.05,14,22);geo.rotateX(-Math.PI/2);const a=geo.attributes.position;for(let i=0;i<a.count;i++){const x=a.getX(i),z=a.getZ(i),e=Math.max(Math.abs(x)/.575,Math.abs(z)/1.02),r=Math.max(0,1-(x/.36)**2)*(.17+.05*Math.sin(z*4+1)+(z>.55?.05:0));a.setY(i,e>.93?.012+.012*Math.sin(i*2.7):Math.max(.015,r*Math.min(1,(1.02-Math.abs(z))*5))+.012*Math.sin(x*17+z*6)+.01);a.setX(i,x+.02*Math.sin(z*9));a.setZ(i,z+.02*Math.sin(x*11))}geo.computeVertexNormals();mat=new THREE.MeshStandardMaterial({color:0x5b5d58,roughness:.96,side:THREE.DoubleSide})}
  if(sheets.length>5){const o=sheets.shift();G.scene.remove(o.m)}const m=new THREE.Mesh(geo,mat);m.castShadow=m.receiveShadow=true;const c=b.ch;c.bone('Head',v1);c.bone('pelvis',v2);const y=Math.min(v1.y,v2.y);m.position.set((v1.x*.25+v2.x*.75),b.gy(v2.x,v2.z)+.02,(v1.z*.25+v2.z*.75));m.rotation.y=Math.atan2(v1.x-v2.x,v1.z-v2.z);G.scene.add(m);b.sheet=m;b.checked=true;sheets.push({m,b})}
function drape(){for(let i=sheets.length;i--;){const s=sheets[i];if(s.b.gone||s.b.carried){G.scene.remove(s.m);s.b.sheet=null;sheets.splice(i,1)}}}
export const initSquad=()=>G.squad={reset,may,arrived,call,standoff,site,cover};
