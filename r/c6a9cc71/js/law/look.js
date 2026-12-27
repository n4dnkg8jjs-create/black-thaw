// What people can make out. One place decides who sees the player, how clearly, and whether what they see fits a description.
import * as THREE from 'three';
import {G} from '../core/game.js';import {GR} from '../core/physics.js';import {clamp,lerp,wrapPi} from '../core/util.js';import {near as propsNear} from '../world/props.js';
export const COATS={coat:'a long coat',dock:'a dock coat',waiter:'a waiter\u2019s jacket',lab:'a white laboratory coat',medic:'a medic\u2019s coat',worker:'foundry overalls',trooper:'a trooper\u2019s uniform',officer:'an officer\u2019s uniform',police:'a police uniform',press:'a grey press coat',council:'a dark suit coat',civilian:'a red-brown coat',postal:'a blue postal coat'};
// ---- the player as they are right now ----
export function look(){const p=G.player;return{face:p.masked||p.helm?(p.helm&&!p.masked?'helmet':G.mask?.face||'anders'):null,coat:p.outfitId,hat:p.jayGear?'cap':null,car:p.vehicle||null}}
export const sig=()=>{const p=G.player;return(p.masked?G.mask?.face||'anders':'green')+'|'+p.outfitId+'|'+(p.vehicle?p.vehicle.n??1:0)};
// green skin in view: hands, bare feet, or the face itself
export const bare=()=>{const p=G.player;if(p.vehicle)return p.masked||p.helm?0:1;return p.helm?0:p.jayGear?(p.masked?0:4):(!p.gloved?1:0)|(p.shoes===false?2:0)|(!p.masked?4:0)};
export const armed=()=>{const p=G.player,g=p.cur;return!!(p.weaponOut&&g&&!g.def.melee&&!p.vehicle)};
export const blade=()=>{const p=G.player;return!!(p.weaponOut&&p.cur?.def.melee&&!p.vehicle)};
export const ppos=()=>{const p=G.player;return p.vehicle?p.vehicle.pos:p.ch.pos};
export const pspeed=()=>{const p=G.player,v=p.vehicle?p.vehicle.lv:p.ch.vel;return Math.hypot(v.x,v.z)};
// ---- light, fog and company around the player, a few times a second ----
export const E={light:1,crowd:0,range:46,fog:1,t:0};
export function env(dt){if((E.t-=dt)>0)return;E.t=.3;const p=G.player,P=ppos(),W=G.weather;E.fog=G.inside?1:clamp(1-(W.cur.fog-.003)*26,.45,1);let l=G.inside?(G.inside.dark?.5:1):clamp(.34+W.day*1.1,.34,1);
  if(l<.95&&!G.inside){let d=1e9;propsNear(P.x,P.z,11,t=>{if(t.id==='streetlight'&&!t.gone)d=Math.min(d,(t.x-P.x)**2+(t.z-P.z)**2)});if(d<121)l=Math.max(l,.92-Math.sqrt(d)*.035);if(p.lamp)l=Math.max(l,.95);l=Math.max(l,G.search?.lit?.(P)||0)}E.light=l;
  let c=0;if(!p.vehicle)for(const n of G.npcs)if(!n.dead&&!n.jay&&!n.vehicle&&(n.ch.pos.x-P.x)**2+(n.ch.pos.z-P.z)**2<30)c++;E.crowd=c;
  E.range=(p.vehicle?70:p.crouching?24:p.sprinting?56:46)*E.fog*lerp(.62,1,l)}
// ---- can this person see the player? The ray is cast at most every .14 to .5 s per person and kept ----
const e0={x:0,y:0,z:0},e1={x:0,y:0,z:0};
export function sees(n,cone=true){const p=G.player;if(!p||p.dead||p.shade&&n.state!=='combat'||p.ch.root.visible===false&&!p.vehicle)return 0;const c=n.sight??={t:-9,k:0,d:99,cone:0};if(G.time<c.t)return c.cone||!cone?c.k:0;
  const P=ppos(),q=n.ch.pos,dx=P.x-q.x,dz=P.z-q.z,d=Math.hypot(dx,dz);c.d=d;c.t=G.time+(d<14?.14:d<40?.26:.5)*(.85+(n.no%7)*.05);c.k=0;const r=n.state==='combat'||n.state==='law'?E.range*1.25:E.range;if(d>r||Math.abs(P.y-q.y)>30)return 0;
  const a=Math.abs(wrapPi(Math.atan2(dx,dz)-n.ch.yaw-(n.ch.look||0)*.6));c.cone=d<2.2||a<(d<12?1.35:1.0)?1:0;if(!c.cone&&cone)return 0;
  e0.x=q.x;e0.y=q.y+(n.ch.crouch>.5?1.05:1.62);e0.z=q.z;const h=p.crouching?.8:1.45;e1.x=P.x;e1.y=P.y+(p.vehicle?1.15:h);e1.z=P.z;let ok=G.phys.clear(e0,e1,p.vehicle?GR.WORLD:GR.WORLD|GR.VEH);
  if(ok&&smoky(e0,e1))ok=false;if(ok)c.k=clamp(1.15-d/r,.08,1)*(c.cone?1:.6);return c.k}
const smoky=(a,b)=>{const l=G.fx?.smokes;if(!l?.length)return false;for(const s of l){const p=s.p||s,dx=b.x-a.x,dz=b.z-a.z,L=dx*dx+dz*dz||1,t=clamp(((p.x-a.x)*dx+(p.z-a.z)*dz)/L,0,1);if(Math.hypot(a.x+dx*t-p.x,a.z+dz*t-p.z)<(s.r||3))return true}return false};
// how well the face can be read from here: needs distance, light and the player turned this way
export function faceClear(n,P=ppos()){const p=G.player,q=n.ch.pos,d=Math.hypot(P.x-q.x,P.z-q.z),max=(p.vehicle?9:17)*(.45+.55*E.light);if(d>max)return 0;const y=p.vehicle?p.vehicle.yaw:p.ch.yaw,a=Math.abs(wrapPi(Math.atan2(q.x-P.x,q.z-P.z)-y-(p.ch.look||0)*.6));if(a>(p.vehicle?2.2:1.5))return 0;return clamp(1.25-d/max,0,1)*(a<.9?1:.55)}
// how surely green skin is noticed: bare hands across the road, feet a little less, a bare face when turned this way
export function greenClear(n){const b=bare();if(!b)return 0;const d=n.sight?.d??99,L=.4+.6*E.light;let k=0;if(b&1)k=Math.max(k,1.15-d/(24*L));if(b&2)k=Math.max(k,.95-d/(13*L));if(b&4)k=Math.max(k,faceClear(n)*1.3,.7-d/(20*L));return clamp(k,0,1)}
// ---- descriptions: every feature carries how sure the speaker is ----
export const blank=()=>({face:null,fc:0,coat:null,cc:0,hat:null,car:null,cv:null,vc:0,bheem:0,conf:0});
export function note(D,n,dt=.3){ // what somebody watching adds to their picture
  const k=sees(n);if(!k)return false;const p=G.player,P=ppos(),d=n.sight.d;D.seen??=new THREE.Vector3();D.seen.copy(P);D.t=G.time;D.dx=p.vehicle?p.vehicle.lv.x:p.ch.vel.x;D.dz=p.vehicle?p.vehicle.lv.z:p.ch.vel.z;
  if(p.vehicle){const v=p.vehicle;D.cv=v;D.car=carWords(v);D.vc=Math.min(1,D.vc+dt*k*2.2)}else{const c=Math.min(1,k*(.5+.5*E.light)*dt*1.5);if(D.coat!==p.outfitId){D.coat=p.outfitId;D.cc=Math.min(D.cc,.2)}D.cc=Math.min(1,D.cc+c);D.hat=p.jayGear?'cap':null}
  const f=faceClear(n,P);if(f&&(p.masked||p.jayGear)){const id=p.masked?G.mask?.face||'anders':'helmet';if(id!=='helmet'){if(D.face!==id){D.face=id;D.fc=0}D.fc=Math.min(1,D.fc+dt*f*1.5)}}
  const g=greenClear(n);if(g>.25)D.bheem=Math.min(1,D.bheem+dt*g*1.6);sum(D);return true}
export const sum=D=>{D.conf=clamp(1-(1-.55*D.fc)*(1-.4*D.cc)*(1-.6*D.vc)*(1-.35*D.bheem),0,1);return D};
// dispatch puts several accounts together
export function merge(A,B,w=1){const f=(k,c)=>{if(!B[k]||!B[c])return;const v=B[c]*w;if(A[k]===B[k])A[c]=clamp(1-(1-A[c])*(1-v*.8),0,1);else if(v>=A[c]*.75){A[k]=B[k];A[c]=v}};f('face','fc');f('coat','cc');if(B.cv&&B.vc){if(A.cv===B.cv)A.vc=Math.max(A.vc,B.vc*w);else if(B.vc*w>=A.vc*.6){A.cv=B.cv;A.car=B.car;A.vc=B.vc*w}}if(B.hat)A.hat=B.hat;A.bheem=clamp(1-(1-A.bheem)*(1-B.bheem*w),0,1);return sum(A)}
const HUE=[[0x5e6b73,'grey'],[0x7a2f28,'red'],[0x3d4a42,'dark green'],[0xa9a496,'sand-coloured'],[0x2c3440,'dark blue'],[0x4b5c6a,'blue'],[0xc4c6c4,'white'],[0x31302e,'black'],[0x6d5a49,'brown']];
const kind={sedan:'saloon',sedan2:'saloon',suv:'four-by-four',van:'van',pickup:'pickup',truck:'lorry',bus:'bus',patrol:'patrol car',apc:'carrier',tank:'tank',boat:'boat',heli:'helicopter'};
export const carWords=v=>{const t=v.o?.tint??v.tint;let c='';if(typeof t==='number'){const r=t>>16&255,g=t>>8&255,b=t&255;let bd=1e9;for(const[h,w]of HUE){const d=(r-(h>>16&255))**2+(g-(h>>8&255))**2+(b-(h&255))**2;if(d<bd){bd=d;c=w+' '}}}return c+(kind[v.id]||'car')};
export function words(D){if(!D||D.conf<.08)return null;const o=[];if(D.bheem>.4)o.push('green skin');if(D.cc>.15&&D.coat)o.push(COATS[D.coat]||'a dark coat');if(D.fc>.3&&D.face)o.push(G.mask?.FACES?.[D.face]?.words||'face seen');if(D.vc>.2&&D.car)o.push('in a '+D.car);return o.length?o.join(', '):null}
// ---- does what I see fit? 0 = no, 1 = that is him ----
export function match(D,n){if(!D)return 0;const p=G.player,f=n?faceClear(n):1;let s=0,w=0;
  if(p.vehicle){const v=p.vehicle;if(D.vc>.15&&D.cv){if(D.cv===v)return clamp(.55+.45*D.vc,0,1);s-=.5}else s-=.15;if(D.fc>.2&&f>.2&&p.masked&&D.face===(G.mask?.face||'anders'))return clamp(D.fc*f*1.1,0,1);return clamp(.1+s,0,1)}
  // a uniform is its own cover until somebody has described the uniform
  if(D.cc>.12&&D.coat){w+=.5;s+=(D.coat===p.outfitId?.62:-.42)*D.cc}
  if(D.fc>.12&&D.face&&f>.12){const same=p.masked&&D.face===(G.mask?.face||'anders');w+=.6;s+=(same?.72:-.75)*D.fc*Math.min(1,f*1.6)}
  if(!w)return .12;return clamp(s+.06,0,1)}
// ---- blood on the clothes ----
export const B={v:0};
export const blood=()=>{const p=G.player;return typeof p.blood==='number'?p.blood:B.v};
