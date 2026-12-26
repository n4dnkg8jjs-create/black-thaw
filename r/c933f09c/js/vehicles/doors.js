// Doors that people really use. Whoever gets in or out (player.hop, npc.hop) has a hand on the handle, the leaf swings with it and is
// pulled shut from the inside; people in a hurry leave it open; pulling away slams it; a wall, another car or a crash tears it off.
import * as THREE from 'three';import {G} from '../core/game.js';import {clamp,smooth,rand} from '../core/util.js';import {GR} from '../core/physics.js';
const a=new THREE.Vector3(),b=new THREE.Vector3(),held=new Map();
// how far open at t 0..1 of the movement
const into=t=>smooth(.08,.30,t)*(1-smooth(.80,.985,t)),outof=t=>smooth(0,.20,t)*(1-smooth(.80,.99,t));
function hand(ch,h,v,g,i,t,back){ // one hand on the handle outside, then on the pull inside (or the other way round)
  if(!ch.reach||!g.userData.handle||(v.near??0)>22)return;const s=i%2?'r':'l',u=g.userData,want=h.hw!==undefined?u[h.hw]?h.hw:'':back?(t<.30?'handle':t>.70&&t<.97?'pull':''):(t<.22?'pull':t>.78&&t<.93?u.edge?'edge':'handle':'');if(h.hold===want)return;h.hold=want;if(want){const q=ch.reach(s,{on:g,...u[want],t:.09,let:.98});if(q)held.set(ch,{t:G.time+(h.hw!==undefined?2.2:1.4)})}else if(held.has(ch)){held.delete(ch);ch.release?.(undefined,.14)}}
function serve(ch,h,back,t,stay){const v=h.v;if(!v?.doors||v.gone)return;let i=h.i??0;if(h.to&&h.i===undefined){a.copy(h.to);v.obj.worldToLocal(a);i=a.x>=0?0:1}
  const d=v.leaf(i),g=d&&v.doors[d.i];if(i>1&&!v.doors[i]&&v.lids.boot2){const o=h.o01??(back?into(t):stay?outof(Math.min(t,.7)):outof(t));if(!h.o0)h.o0=v.door('rear');v.door('rear',Math.max(o,back?0:0));return}if(!g||v.isOff(g.userData.part))return;
  const was=h.o0??=g.userData.o,o=h.o01??(back?into(t):outof(stay?Math.min(t,.7):t)),k=t<.5?Math.max(o,was):o;v.door(d.i,k);g.userData.to=g.userData.o;h.leaf=d.i;hand(ch,h,v,g,d.i,t,back)}
let scan=0;
export function updateDoors(dt){const p=G.player;
  if(p?.hop?.v)serve(p.ch,p.hop,!p.hop.out,p.hop.t,false);else if(p&&held.has(p.ch)){held.delete(p.ch);if(!p.vehicle)p.ch.release?.()}
  for(const n of G.npcs){const h=n.hop;if(!h||!h.v||h.swim)continue;if((n.d??0)>48)continue;serve(n.ch,h,!!h.back,clamp(h.t,0,1),!!(h.o?.hurry||h.o?.drag))}
  for(const[ch,e]of held)if(e.t<G.time){held.delete(ch);ch.release?.(undefined,.2)}
  scan-=dt;const slow=scan<0;if(slow)scan=.1;
  for(const v of G.vehicles){const L=v.leftDoor;if(L&&!v.gone){if(L.out?!p||p.hop||Math.hypot(p.ch.pos.x-v.pos.x,p.ch.pos.z-v.pos.z)>2.5+(v.d.w||1.8)*.2:(L.t-=dt)<=0){if(!(p?.hop?.v===v)){v.swing(L.i,0,L.out?2.1:3.6)}v.leftDoor=null}}if(!v.doorsOpen||v.gone)continue;const busy=p?.hop?.v===v||slow&&G.npcs.some(n=>n.hop?.v===v);if(v.near>60&&!busy){for(const g of v.doors)if(g)v.door(g.userData.i,0);v.doorsOpen=false;continue}
    const drv=v.occ[0]&&!v.dead,sp=Math.abs(v.spd);
    for(const g of v.doors){if(!g)continue;const u=g.userData;if(u.o<.05){if(u.o>0&&u.to>0&&u.to<.05&&!busy)v.swing(u.i,0,1.2);continue}if(u.slide){if(!busy&&!(v.driver?.dwell>0)&&!v.keepOpen)v.swing(u.i,0,1.6);continue}
      if(drv&&sp>2.2&&!busy&&!v.keepOpen){if((u.wind=(u.wind||0)+dt)>.25)v.swing(u.i,0,4.5)}else u.wind=0;
      // brushing something with the leaf out
      if(slow&&u.o>.4&&sp>3.2&&v.near<50){const sg=Math.sign(u.p.x)||1;a.set(u.p.x+sg*.12,v.d.y+.1,u.p.z-.35);b.set(u.p.x+sg*.95,v.d.y+.1,u.p.z-.35);v.obj.localToWorld(a);v.obj.localToWorld(b);b.sub(a);const l=b.length();b.divideScalar(l);if(G.phys.ray(a,b,l,GR.WORLD|GR.VEH,v.b)){G.fx.sparks(a,14,null,5);G.audio.play('car_crash',{pos:a,vol:.5,rate:1.3});v.shed('door'+u.i,3)}}}
    if(v.lids.boot2&&!v.keepOpen&&!busy&&v.door('rear')>0&&(drv&&sp>1.5||(v.rearT=(v.rearT||0)+dt)>6)){v.rearT=0;v.swing('rear',0,2.2)}}
}
export function initDoors(){G.doors={update:updateDoors,enter:()=>false,exit:()=>false};G.bus.on('busStop',(s,v)=>{v.swing(1,1,1.4);v.swing(3,1,1.4)})}
