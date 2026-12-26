// People have weight. Whoever stands or walks near the player is an oval as wide as the shoulders and as deep as the chest: two of them never share a place,
// and what happens when they meet depends on how fast and how heavy they are. A brush turns the shoulder, a bump makes both sway, a run into somebody sends him
// stumbling or down, and he takes along who stands behind him. Falling bodies push, walls and tables stop a man, a body on the ground gives way to a foot.
// Only within NEAR metres of the player: further away the personal space in ai.js is enough.
import * as THREE from 'three';import {G} from '../core/game.js';import {clamp,rand,dampAngle} from '../core/util.js';import {GR} from '../core/physics.js';import {groundAt} from '../world/layout.js';import {navFor} from '../world/nav.js';
const NEAR=32,V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),t0=V(),L=[],F=[],met=new Map(),hands=[],cell=new Map(),hy=Math.hypot;
let S=null,uid=1;
const old=n=>n.ch.gait==='old',child=n=>!!n.child||/child|kid|boy|girl/.test(n.kind||'');
const mass=n=>n===G.player?84:child(n)?30:n.kind==='heavy'?125:n.armor||n.jay?88:old(n)?62:n.female?62:76;
const who=n=>G.react?.id?.(n)||{bold:.5};
// half the body in the direction (x,z): .19 deep, .25 wide
export const half=(ch,x,z)=>{const s=x*Math.cos(ch.yaw)-z*Math.sin(ch.yaw);return(.19+.06*s*s)*(ch.r?.s||1)};
const story=n=>n.scripted||n.keep||n.o?.god||n.ally||n.team||!!G.runner?.crew?.includes(n);
const fixed=n=>n.ch.seated||n.scripted||n.pin||n.asleep||n.held||n.ch.mount;
const busy=n=>{const f=n.ch.full;return f&&!f.upper&&!f.soft};
const say=n=>{if(n.saidB>G.time)return;n.saidB=G.time+5;if(n.jay)n.say?.('suspicious');else n.say?.('bump',true)};
const wall=(p,y,x,z,l)=>G.phys.ray({x:p.x,y:p.y+y,z:p.z},{x,y:0,z},l,GR.WORLD|GR.VEH|GR.PROP|GR.GLASS);

// a hand comes up between two people who touch
function hand(n,x,z,at){const ch=n.ch;if(!ch.reach||ch.weapon||n.gear||busy(n)||ch.rc?.some(h=>h&&!h.out)||n.d>12||ch.aim>.1)return;const s=x*Math.cos(ch.yaw)-z*Math.sin(ch.yaw)>0?'l':'r';ch.reach(s,{at:V(at.x,at.y,at.z),n:V(x,0,z),f:V(0,1,0),t:.12,k:.8,let:1});hands.push({ch,s,t:G.time+.42})}
// he is pushed with this speed, m/s. Kicks and shoves of a fight come in here too (o.quiet: they show their own movement)
export function shove(n,vx,vz,src,o={}){if(!n||n===G.player||n.dead||n.out||n.gone||n.vehicle||n.hop)return;const ch=n.ch,v=hy(vx,vz);if(v<.05)return;if(ch.seated||ch.mount||n.scripted){ch.flinch?.kick(0,-v*.5);return}
  const k=n.shv??={x:0,z:0,src:null};k.x+=vx;k.z+=vz;k.src=src;const l=hy(k.x,k.z);if(l>5.5){k.x*=5.5/l;k.z*=5.5/l}n.path&&v>1.5&&(n.pathT=Math.min(n.pathT||0,0));
  const x=vx/v,z=vz/v,f=x*Math.sin(ch.yaw)+z*Math.cos(ch.yaw),s=x*Math.cos(ch.yaw)-z*Math.sin(ch.yaw);
  if(v>1.5&&!o.quiet&&!busy(n)&&ch.crouch<.5){ch.pose(Math.abs(s)>Math.abs(f)*1.2?s>0?'stag_l':'stag_r':f>0?'stag_f':'stag_b',{fade:.07,rate:clamp(.8+v*.12,.9,1.4)});S.stats.stumble++;if(n.gear&&Math.random()<v*.18)G.react?.dropGear?.(n)}
  else if(!o.quiet){const a=Math.min(.42,.12+v*.2);ch.jolt('spine_03',f*.5,s>0?-.8:.8,-s*.6,a,.13);ch.jolt('Head',-f*.5,s>0?.5:-.5,0,a*.5,.12)}}
// he goes down for a moment, unhurt: not the same as being knocked out
export function fall(n,vel,src){if(n.dead||n.out||n.gone||n.vehicle||n.hop||story(n)||G.fight?.inPlay(n)||child(n)||!G.rag)return false;const ch=n.ch;if(n.fight)G.fight.end(n,'out',true);if(n.rx)G.react?.finish(n,true);if(n.gear)G.react?.dropGear?.(n);n.letGo();n.out={t:0,dur:rand(1.7,3),hits:0,src,trip:true};n.path=null;n.shv=null;n.duck=n.back=false;n.pin=false;n.face=null;n.stagT=0;ch.aimT=0;
  const w=ch.weapon;if(w){if(w.def.melee)ch.setWeapon(null);else{const g=w.obj;ch.weapon=null;n.dropped=G.pickups.weapon(w,g.position.clone(),V(vel.x*.6,1.2,vel.z*.6))}}
  ch.setLod(false);if(!G.rag.ragdoll(ch,vel,null,null,{alive:true,hold:.2})){n.out=null;return false}ch.vel.set(0,0,0);G.audio.play('grunt_hurt',{pos:ch.pos,vol:.5,rate:1.02});S.stats.fall++;
  if(src===G.player&&n.jay)G.heat.crime('assault',ch.pos,{victim:n});else if(src===G.player)G.mind?.add?.(n,'bump',1);return true}
// up again (fight.js calls this when a man who only fell stands)
export function risen(n,O){n.state=n.jay?n.heatUnit?'life':n.o.state||'patrol':n.o.state||'life';n.life=null;const p=G.player,near=O.src===p&&!p.dead&&hy(p.ch.pos.x-n.ch.pos.x,p.ch.pos.z-n.ch.pos.z)<9;if(!near)return;if(n.jay){n.alert=Math.max(n.alert||0,.65);n.state='investigate';n.heard=p.ch.pos.clone();n.invT=0;n.say?.('suspicious',true);return}
  const b=who(n).bold??.5;if(b>.6&&!old(n)&&Math.random()<.55&&G.fight&&!G.inside)G.fight.start(n,p,{why:'hit',max:4,first:'shove'});else if(b<.3&&G.react&&!G.inside)G.react.start(n,'flee',{p:p.ch.pos.clone(),dur:4,lvl:.3});else{n.saidB=0;say(n);n.glance?.(p.ch.pos,3)}}

// two people touch: a hits b along (x,z), closing with c m/s
function meet(a,b,x,z,c,dva,dvb,y){const P=G.player,at={x:(a.ch.pos.x+b.ch.pos.x)/2,y:y+1.25,z:(a.ch.pos.z+b.ch.pos.z)/2};S.stats.touch++;
  for(const[n,o,sx,sz,dv]of[[a,b,-x,-z,dva],[b,a,x,z,dvb]]){if(n===P){if(dv>.9&&!P.fl){const f=sx*Math.sin(P.ch.yaw)+sz*Math.cos(P.ch.yaw),s=sx*Math.cos(P.ch.yaw)-sz*Math.sin(P.ch.yaw),k=Math.min(.4,.08+dv*.09);P.ch.jolt('spine_03',f*.6,s>0?-.8:.8,0,k,.12);P.ch.jolt('Head',-f*.6,0,0,k*.5,.12);P.shakeV=Math.min(1,(P.shakeV||0)+dv*.045)}continue}
    if(!fixed(n)&&!(n.fight&&o===n.fight.foe)){const src=o===P||o.shv?.src===P?P:o,risk=clamp((dv-3)/2.3,0,.85)*(n.kind==='heavy'?.3:1)+(dv>2.3&&old(n)?.3:0)+(dv>2.6&&(n.drunk||n.woozy)?.3:0);
      if(Math.random()<risk&&fall(n,V(sx*dv*.9,.5,sz*dv*.9),src)){if(o===P)G.react?.bump?.(n,c);continue}
      shove(n,sx*dv*.75,sz*dv*.75,src)}
    else if(!n.fight&&c>.9){/* he sits, leans or stands where he has to: he only sways */const f=sx*Math.sin(n.ch.yaw)+sz*Math.cos(n.ch.yaw),s=sx*Math.cos(n.ch.yaw)-sz*Math.sin(n.ch.yaw),k=Math.min(.4,.1+c*.06);n.ch.jolt('spine_02',f*.7,s>0?-.6:.6,-s*.7,k,.13);n.ch.jolt('Head',-f*.5,0,s*.4,k*.6,.14)}
    if(o===P){if(n.jay&&c>1.2&&!story(n)&&n.state!=='combat'){n.alert=Math.max(n.alert||0,c>3?.62:.5);S.stats.officer++}if(c>2.2)G.react?.bump?.(n,c);else if(c>.9){n.glance?.(P.ch.pos,1.6);if(c>1.4&&Math.random()<.4)say(n)}}else if(c>1.1&&!n.fight){n.glance?.(o.ch.pos,1.1)}
    if(dv<2.4)hand(n,-sx,-sz,at)}
  for(const[n,o]of[[a,b],[b,a]])if(n!==P&&o===P&&c>.9&&!n.out&&!fixed(n)&&!n.fight&&n.state!=='combat'&&!busy(n))n.trn={o,t:G.time+1.6};
  if(c>1.3)G.audio.play('cloth',{pos:at,vol:Math.min(.9,.25+c*.12)});if(c>3)G.audio.play('punch',{pos:at,vol:Math.min(.6,c*.08),rate:.75})}
const inv=n=>n===G.player?1/84:fixed(n)?0:(busy(n)?.4:n.keep?.5:1)/(n.m_??=mass(n));
const edge=(p,x,z)=>{if(G.inside)return false;const a=groundAt(p.x,p.z);return Math.abs(p.y-a)<.6&&Math.abs(groundAt(p.x+x+Math.sign(x)*.15,p.z+z+Math.sign(z)*.15)-a)>.42};
function move(n,x,z){if(!x&&!z)return true;const p=n.ch.pos;if(edge(p,x,z))return false;if(n===G.player){const l=hy(x,z);if(l<1e-5||wall(p,.9,x/l,z/l,l+.3))return false;p.x+=x;p.z+=z;return true}const q=navFor();if(q?.blocked(p.x+x,p.z+z)&&!q.blocked(p.x,p.z))return false;p.x+=x;p.z+=z;return true}
function touch(a,b,dt){const p=a.ch.pos,q=b.ch.pos;if(a.out||b.out||Math.abs(p.y-q.y)>1.25)return;let x=q.x-p.x,z=q.z-p.z,d=hy(x,z);if(d>.62)return;if(a.carry===b||b.carry===a||a.held===b||b.held===a||a.holds===b||b.holds===a||a.fight?.act?.k==='clinch'||b.fight?.act?.k==='clinch')return;
  if(d<.01){x=Math.cos(a.ch.yaw);z=-Math.sin(a.ch.yaw);d=.01}else{x/=d;z/=d}const pen=half(a.ch,x,z)+half(b.ch,x,z)-d;if(pen<-.02)return;
  const me=a===G.player?b:b===G.player?a:null;if(me&&!inv(me)){/* somebody who does not move must never lock him in: after a second of pushing he squeezes past */if(me.thru>G.time){me.thru=G.time+.4;return}const I=G.input;me.prT=I&&hy(I.ax.x,I.ax.y)>.3&&G.time-(me.prL||0)<.2?(me.prT||0)+dt:0;me.prL=G.time;if(me.prT>1){me.prT=0;me.thru=G.time+.6}}
  let ia=inv(a),ib=inv(b),s=ia+ib;if(!s){S.stats.fixed++;return}const va=a.ch.vel,vb=b.ch.vel,c=(va.x-vb.x)*x+(va.z-vb.z)*z;let da=0,db=0;
  if(c>.05){const J=1.08*c/s;da=J*ia;db=J*ib;va.x-=x*da;va.z-=z*da;vb.x+=x*db;vb.z+=z*db}
  const k=Math.min(a.no0,b.no0)*70000+Math.max(a.no0,b.no0),t=met.get(k);met.set(k,G.time);if(c>.35&&!(t&&G.time-t<.7))meet(a,b,x,z,c,da,db,p.y);
  if(pen>0){/* a slow press gives way softly, a real overlap at once */const g=Math.min(pen,Math.max(pen*.35,pen-.03)+dt*.3);if(!move(a,-x*g*ia/s,-z*g*ia/s)&&ib)move(b,x*g*ia/s,z*g*ia/s);if(!move(b,x*g*ib/s,z*g*ib/s)&&ia)move(a,-x*g*ib/s,-z*g*ib/s)}}
function thud(n,k,v,x,z,hi){const p=n.ch.pos;k.w=G.time+1;S.stats.wall++;const ch=n.ch,f=x*Math.sin(ch.yaw)+z*Math.cos(ch.yaw);ch.jolt('spine_02',-f,0,0,Math.min(.5,v*.12),.08);ch.jolt('Head',f,0,0,Math.min(.45,v*.1),.09);G.audio.play(hi.data?.veh?'impact_metal':'impact_wood',{pos:p,vol:Math.min(.8,v*.18),rate:.7});if(!story(n)&&v>2.6){n.hp=Math.max(1,n.hp-v*2);n.stagT=Math.max(n.stagT||0,.5)}k.x*=-.25;k.z*=-.25;if(v>3.4&&Math.random()<.5)fall(n,V(-x*.7,.2,-z*.7),k.src);}
// whoever was pushed goes on until his feet have caught it: into a wall, or over what is only as high as his hips
function slide(n,dt){const k=n.shv,p=n.ch.pos,v=hy(k.x,k.z);if(v<.12){n.shv=null;return}const x=k.x/v,z=k.z/v;
  if(v>1.7&&!(k.w>G.time)){const hi=wall(p,1.2,x,z,.5),lo=hi?null:wall(p,.62,x,z,.55);
    if(hi){thud(n,k,v,x,z,hi);return}
    if(lo&&v>2.2){k.w=G.time+1;if(fall(n,V(x*v*.95,1.9,z*v*.95),k.src)){S.stats.over++;return}}}
  if(!move(n,k.x*dt,k.z*dt)){/* the grid ends a little before the wall does: the last bit up to it he goes all the same */const h=v>1.6&&!(k.w>G.time)&&wall(p,1.2,x,z,1.1);if(h){const g=Math.max(0,h.t-.34);p.x+=x*g;p.z+=z*g;thud(n,k,v,x,z,h);return}k.x*=.3;k.z*=.3}const e=Math.exp(-3.4*dt);k.x*=e;k.z*=e;n.ch.vel.x+=(k.x-n.ch.vel.x)*.5;n.ch.vel.z+=(k.z-n.ch.vel.z)*.5}
// bodies that fall or lie: they push who stands next to them, a walker steps round, a foot moves them
function down(n,dt){const ch=n.ch,B=ch.rd?.B?.pelvis;ch.bone('pelvis',t0);const x=t0.x,y=t0.y,z=t0.z,v=B?B.rb.linvel():null,sp=v?hy(v.x,v.z):0,mv=ch.rd&&ch.rd.t<1.5&&sp>.7;
  for(const o of L){if(o===n)continue;const p=o.ch.pos,dx=p.x-x,dz=p.z-z,d=hy(dx,dz)||.01;if(d>.62||y-p.y>1.5||p.y-y>.6)continue;const ux=dx/d,uz=dz/d,osp=hy(o.ch.vel.x,o.ch.vel.z);
    if(mv){const c=v.x*ux+v.z*uz;if(c>.7&&!(o.dnT>G.time)){o.dnT=G.time+.8;const dv=c*76/(76+mass(o));if(o===G.player){o.ch.vel.x+=ux*dv;o.ch.vel.z+=uz*dv}else if(!(dv>2&&Math.random()<.45&&fall(o,V(ux*dv,.3,uz*dv),n.out?.src||n)))shove(o,ux*dv,uz*dv,n.out?.src||n);S.stats.domino++}}
    else if(o===G.player){if(osp>.8&&d<.42&&!(n.ftT>G.time)&&(n.dead||n.out)&&!n.carried){n.ftT=G.time+1.1;S.stats.foot++;G.rag.push?.(ch,V(o.ch.vel.x*.55,.2,o.ch.vel.z*.55),1);o.ch.dip?.(.05);o.ch.vel.multiplyScalar(.75);G.audio.play('cloth',{pos:p,vol:.5})}}
    else if(!fixed(o)&&d<.5){if(osp>2.6&&Math.random()<dt*5&&fall(o,V(o.ch.vel.x*.8,.4,o.ch.vel.z*.8),null)){S.stats.over++;continue}const g=(.5-d)*.2;move(o,ux*g,uz*g)}}}
// he sees the player coming straight at him and makes room, if he is that kind of man
function dodge(P){const v=P.ch.vel,sp=hy(v.x,v.z);if(sp<.8||sp>7.5||P.weaponOut)return;const x=v.x/sp,z=v.z/sp,p=P.ch.pos;for(const n of L){if(n===P||n.shv||n.dgT>G.time||fixed(n)||n.fight||n.jay||n.keep||n.ally||busy(n))continue;const q=n.ch.pos,dx=q.x-p.x,dz=q.z-p.z,a=dx*x+dz*z;if(a<.5||a>1+sp*.42)continue;const l=dx*z-dz*x;if(Math.abs(l)>.5)continue;n.dgT=G.time+3;if(-(Math.sin(n.ch.yaw)*x+Math.cos(n.ch.yaw)*z)<.3||Math.random()>.8-(who(n).bold??.5)*.45-(sp>5?.25:0))continue;const s=l<0?-1:1;S.stats.aside++;n.glance?.(p,1.2);shove(n,z*s*1.9,-x*s*1.9,null,{quiet:1})}}
export function updateBodies(dt){if(!S)return;const T=performance.now();for(let i=hands.length;i--;)if(hands[i].t<G.time){hands[i].ch.release?.(hands[i].s,.22);hands.splice(i,1)}
  if(G.cine||!G.started)return;const P=G.player,f=G.focus;L.length=F.length=0;cell.clear();
  const add=n=>{n.no0??=uid++;L.push(n);const k=Math.floor(n.ch.pos.x)*4096+Math.floor(n.ch.pos.z);const c=cell.get(k);c?c.push(n):cell.set(k,[n])};
  if(P&&!P.dead&&!P.vehicle&&!P.hop&&!P.fl&&!P.swim&&!P.climb&&!P.onLadder&&P.ch.root.visible)add(P);
  for(const n of G.npcs){if(n.gone||n.vehicle||n.hop||n.carried||n.hidden)continue;const p=n.ch.pos;if((p.x-f.x)**2+(p.z-f.z)**2>NEAR*NEAR)continue;if(n.dead||n.out){if(!n.ch.isMelted&&!n.out?.up)F.push(n);continue}if(n.wnd){if(n.ch.rd)F.push(n);continue}add(n)}
  for(const n of L){if(n.shv)slide(n,dt);const T=n.trn;if(T){if(T.t<G.time||T.o.dead||n.fight||n.rx)n.trn=null;else if(hy(n.ch.vel.x,n.ch.vel.z)<.8||n.shv)n.ch.yaw=dampAngle(n.ch.yaw,Math.atan2(T.o.ch.pos.x-n.ch.pos.x,T.o.ch.pos.z-n.ch.pos.z),n.shv?1.5:5,dt)}}
  if(L[0]===P)dodge(P);
  for(const[k,c]of cell)for(let i=0;i<c.length;i++){for(let j=i+1;j<c.length;j++)touch(c[i],c[j],dt);for(const o of[1,4095,4096,4097]){const e=cell.get(k+o);if(e)for(let j=0;j<e.length;j++)touch(c[i],e[j],dt)}}
  for(const n of F)down(n,dt);
  if(met.size>600)for(const[k,t]of met)if(G.time-t>2)met.delete(k);S.ms=S.ms*.98+(performance.now()-T)*.02}
export function initBodies(){return S=G.bodies={shove,fall,risen,half,ms:0,stats:{touch:0,stumble:0,fall:0,wall:0,over:0,domino:0,foot:0,fixed:0,aside:0,officer:0}}}
