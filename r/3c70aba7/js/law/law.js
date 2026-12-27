// The law: who noticed, who told, who comes, what they know, and what they may do. The parts are in this folder:
// look.js (what can be seen), report.js (witnesses, calls, the case), police.js (officers), units.js (cars), state.js (the case itself).
import * as THREE from 'three';
import {tick as chaseTick} from './pursuit.js';import {G} from '../core/game.js';import {clamp,rand} from '../core/util.js';import * as L from '../world/layout.js';
import {GR} from '../core/physics.js';import {W,reset} from './state.js';import {E,env,sig,ppos,look,words,blank,sum,armed,B,sees,note,match,bare} from './look.js';import {crime,report,raise,level,tickWitnesses,tickCalls,clearWitnesses,witness,told,confirm,radio} from './report.js';
import {off,sense,step,tickChallenge,attacked,heard,hold,restrain,challenge,engage,duty,free,force,contact,ask,arrest,surrendered} from './police.js';import {dispatch,unit,crew,landed,go} from './units.js';import {shout} from './act.js';import {torches} from './torch.js';import {initSquad,tick as squadTick} from './squad.js';import {initGoodwill} from './goodwill.js';import {levelTier,tierLabel} from './ladder.js';import {need} from './units.js';
const DECAY=[0,18,26,40,55,75,95],LOOK=[0,34,45,65,85,110,140]; // seconds without a trace before a level starts to fall; seconds they look round the place itself
const info={state:'clear',eta:0,etaMax:0,desc:null,known:null,warn:null,calls:W.calls,units:[]},wn={t:0,max:1,text:'',n:1,of:2,npc:null};info.response={tier:0,units:0,label:''};let units=[],ci=0;
export function initLaw(){if(G.law?.crime)return G.law;const H=G.heat;
  const A={W,info:()=>info,desc:null,zones:zones(),crime,report,confirm,told,witness,attacked,heard,sense,step,hold,restrain,challenge,engage,duty,free,force,unit,crew,landed,go,look,sig,ask,arrest,contact,surrendered,radio,note,blank,words,E,
    // what this officer has seen of the player just now
    saw(n){const D=blank();for(let i=0;i<3;i++)note(D,n,.4);return D},
    // a guard on a post has seen through you: the alarm goes out when he has said it, not before
    alarm(n){const x=H.exposed();radio(n,null,A.saw(n),{lvl:x?2:1,p:ppos(),t:1.7,confirm:x})},
    // marks on the ground: officers follow them
    residue(n,e){const q=new THREE.Vector3(e.x,e.y,e.z);radio(n,null,null,{kind:H.lvl<1?'residue':null,p:H.lost>6?q:null,t:3});if(n.state!=='combat')duty(n,'search',{to:q,solo:H.lvl<1?26:0});if(H.lost>6){H.lost=Math.min(H.lost,8);G.bus.emit('traced')}},
    // how well the player fits what the police know, 0..1
    fits:()=>match(W.desc),lit(p){H.lost=0;W.contactT=G.time;W.place.copy(p);H.last.copy(p)},
    // somebody rang or radioed in where he is: roughly the place, a few seconds old. Officers go there and look for themselves
    sighting(p,o={}){if(H.lvl<1||W.q||W.ch||G.time-W.contactT<3)return false;const e=o.err??9,a=rand(0,6.28),r=Math.sqrt(Math.random())*e;W.place.set(p.x+Math.sin(a)*r,p.y||0,p.z+Math.cos(a)*r);H.last.copy(W.place);H.lost=Math.min(H.lost,2.5);W.contactT=G.time-3;W.dir=null;W.search=null;W.known.r=e+12;W.nextT=Math.min(W.nextT,G.time+4);let b=null,bd=26;for(const n of off)if(!n.vehicle&&n.d<bd){bd=n.d;b=n}if(b)b.say('radio');return true},
    // missions and rooms raise and drop the level directly: J.A.Y. was told, and knows who it is after
    set(v,p){const o=H.lvl;if(v<=0)return A.clear();if(o===0)start();W.mission=v>=2&&!!G.runner?.m;level(v);if(v>=2){W.violent=true;if(W.mission)force(2);describe(.8)}const q=p||ppos();W.place.copy(q);H.last.copy(q);H.lost=0;W.known.r=16;W.nextT=Math.min(W.nextT,G.time+1.5);W.contactT=G.time-3;W.sig=sig()},
    add(n,p,min=0,now){if(G.rules?.noHeat||G.cine)return;
      // nobody is at the door the moment a till is emptied: somebody has to find a telephone first
      if(H.lvl===0&&!now&&!W.mission&&!G.runner?.m){const q=p?p.clone?.()||new THREE.Vector3(p.x,0,p.z):ppos().clone(),l=W.late;if(l){l.n+=n;l.min=Math.max(l.min,min)}else W.late={n,p:q,min,t:G.time+rand(13,24)};return}if(H.lvl===0)start();if(p){W.place.copy(p);H.last.copy(p)}H.lost=0;level(Math.max(H.v+n,min));if(H.lvl>=2){W.violent=true;describe(.55)}if(H.lvl>0)W.nextT=Math.min(W.nextT,G.time+rand(4,7))},
    clear(){const o=H.lvl;for(const n of off)if(n.state==='law')free(n);clearWitnesses();const c=W.cleared,ct=W.clearT;reset();W.late=null;W.cleared=c;W.clearT=ct;info.calls=W.calls;H.lost=0;H.cool=0;H.seen=0;B.v*=.5;for(const n of G.npcs){n.wit=null;if(n.jay&&!n.keep){n.rec=null;n.told=0;n.alert=Math.min(n.alert,.3);if(n.tac&&n.state==='combat'){n.state=n.heatUnit?'life':n.o.state||'life';n.cover=null;n.duck=false}}}level(0);if(o)G.bus.emit('lost',o)}};
  // after a death or a loaded save nothing of the old case is left: calls on the line, cars on the way, the place, the description, cordons, lines waiting on the radio
  A.reset=()=>{A.clear();W.ch=W.q=W.grab=W.inc=W.search=W.dir=null;W.cleared=null;W.clearT=-99;W.silent.length=0;W.calls.length=0;W.nextT=1e9;W.contactT=W.forceT=W.killT=W.chT=W.spT=W.shotT=W.foughtT=W.holdT=W.rT=-99;W.pts=0;W.known={place:null,x:0,z:0,r:20};W.place.set(0,0,0);H.last.set(0,0,0);H.susp=0;W.downs=0;W.lad=null;W.mission=false;W.late=null;B.v=0;G.team?.clear?.();G.siege?.clear?.();
    const U=G.spawner?.units;if(U){for(const v of U){v.unit=v.siren=v.empty=v.landed=false;v.to=null;v.see=0;v.eta=0;if(v.driver)v.driver.chase=null}U.length=0}
    for(const n of G.npcs){n.law=n.rec=n.wit=null;n.alert=n.sees=0;n.role=null;if(n.gst&&!n.dead)n.gst=null}off.length=0;for(const l of G.search?.lights||[])if(l.law){l.law=false;G.search.aim?.(l.id,null)}G.squad?.reset?.();ft=ct=fd=0;info.warn=info.desc=info.known=null;info.state='clear';info.eta=info.etaMax=0;info.units.length=0;G.audio.bed('siren',null,.25);G.bus.emit('lawReset')};const start=()=>{W.t0=G.time;W.asked=W.small=0;W.sent=W.onScene=W.overT=0;W.warned=0};
  // they already know the look
  const describe=c=>{const D=W.desc,l=look();if(l.car){D.cv=l.car;D.vc=Math.max(D.vc,c);D.car??='car'}else{D.coat=l.coat;D.cc=Math.max(D.cc,c);if(l.face&&l.face!=='helmet'){D.face=l.face;D.fc=Math.max(D.fc,c)}}sum(D)};
  A.describe=describe;G.law=A;initSquad();initGoodwill();G.bus.on('outfit',()=>{B.v=0});G.bus.on('playerDead',()=>{W.ch=null;W.q=null});
  G.bus.on('warning',()=>G.audio.play('radio_on',{vol:.25}));return A}
function zones(){const o=[];for(const z of G.heat?.ZONES||[]){const p=L.POI[z[0]];if(p)o.push({id:z[0],x:p.x,z:p.z,r:z[1],tags:z[2],name:p.label||p.name||z[0]})}return o}
let ft=0,ct=0,cy=0;const A0=()=>G.law,H0=()=>G.heat;
// a body over the shoulder is noticed by everybody who can see it
const carrying=dt=>{const p=G.player;if(!p.carrying||G.inside){cy=1;return}if((cy-=dt)<0){cy=2.2;crime('body',p.ch.pos,{r:0})}};
export function updateLaw(dt){const H=G.heat,p=G.player;if(!H||!G.law?.crime||!p)return;off.length=0;for(const n of G.npcs)if(n.tac&&!n.dead&&!n.gone)off.push(n);env(dt);G.mask?.update?.(dt);if(!G.started){fill();return}
  if(W.late&&G.time>W.late.t){const l=W.late;W.late=null;A0().add(l.n,l.p,Math.min(l.min,1.6),true);H0().lost=6}tickWitnesses(dt);tickCalls(dt);tickChallenge(dt);beams(dt);torches(dt);rounds(dt);squadTick(dt);chaseTick(dt);carrying(dt);
  // which way the marks on the ground lead is found by officers with their own eyes (ai.js)
  if(W.mission&&!G.runner?.m)W.mission=false;if(H.lvl>0&&!W.q&&!W.ch){const on=G.time-W.contactT<1.2;if(!on)H.lost+=dt;H.seen=on?1:Math.max(0,H.seen-dt);const S=W.search;if(S){S.t+=dt;if(H.lost<1)W.search=null}
    if(W.force>0&&!W.mission&&H.lost>20)W.force=0;if(W.mission&&H.lost>30)W.force=0;
    // traffic posts and cameras keep a wanted car on the board during a mission's pursuit
    if(W.mission&&p.vehicle&&H.lost>7&&(ct-=dt)<0){ct=8;W.place.copy(p.vehicle.pos);H.last.copy(W.place);W.contactT=G.time-4;W.dir=null}
    const changed=W.sig&&sig()!==W.sig,far=ppos().distanceTo(H.last)>70,sc=W.onScene>0?W.sceneT||(W.sceneT=G.time):0,arrived=sc?G.time-sc>LOOK[H.lvl]*(W.mission?.3:changed?.75:1):G.time-W.t0>85||G.noDispatch||W.mission,wait=DECAY[H.lvl]*(changed?.5:1)*(far?.75:1)*(W.mission?.55:1);/* for the picture: how long until they give him up */{const r=changed?.13:.085,l=Math.max(0,H.v-.999)/r;info.quit=on||H.lost<1?null:{left:Math.max(0,wait-H.lost)+l,of:wait+l}}
    if(H.lost>wait&&arrived){H.cool=(H.lost-wait);const o=H.lvl;level(Math.max(0,H.v-dt*(changed?.13:.085)));if(H.lvl<1&&o){H.v=0;H.lvl=0;const n=off.find(n=>n.law&&n.d<40);if(n)shout(n,'giveup');G.law.clear()}}else H.cool=0;
    if((ft-=dt)<0){ft=.5;nearby();dispatch()}}
  H.area=22+H.lvl*9+Math.min(70,H.lost*1.1);W.known.r=Math.min(110,(W.known.r||20)+(H.lost>2?dt*.7:0));if(H.lvl===0&&(W.desc.conf>0||W.violent)&&!W.ch&&!W.q&&!W.calls.length)fade(dt);G.audio.bed('siren',H.lvl>=5?'alarm_loop':null,.25);fill()}
// tower lights leave their rounds and sweep the place that was radioed in. A light that finds the right man holds on to him
let lt=0;const beams=dt=>{if((lt-=dt)>0)return;lt=.35;const Q=G.search,H=G.heat;if(!Q?.lights||!Q.aim)return;const hot=H.lvl>=2&&!G.inside,c=H.lost<1.6?H.last:W.place;for(const l of Q.lights){if(l.follow||!l.p)continue;const on=hot&&Math.hypot(l.p.x-c.x,l.p.z-c.z)<(l.far||60)*1.4;if(on){const T=l.lawT??=new THREE.Vector3(),r=H.lost<1.6?0:Math.min(30,5+H.lost*.5),a=G.time*.55+(l.seed||0);T.set(c.x+Math.sin(a)*r,0,c.z+Math.cos(a*.83)*r);T.y=L.groundAt(T.x,T.z)+.9;Q.aim(l.id,T);l.law=true}else if(l.law){l.law=false;Q.aim(l.id,null)}}
  if(hot&&!G.player.dead&&!W.q&&Q.lights.some(l=>l.law&&(l.hit.x-ppos().x)**2+(l.hit.z-ppos().z)**2<49)&&Q.lit(ppos())>.5&&match(W.desc)>.4)G.law.lit(ppos())};
// a patrol car on its round sees what anyone in it would: a gun, green skin, a stolen car
let pt=0;const rounds=dt=>{if((pt-=dt)>0)return;pt=.5;const p=G.player;if(G.inside||p.dead||W.q||G.noDispatch)return;const gun=armed()&&!p.jayGear,gr=bare(),hot=p.vehicle?.hot;if(!gun&&!gr&&!hot)return;const P=ppos();for(const v of G.traffic?.list||[]){if(!v.patrol||v.unit||v.dead||!v.auto||v.convoy)continue;const dx=P.x-v.pos.x,dz=P.z-v.pos.z,d=Math.hypot(dx,dz);if(d>(gun?34:hot?24:18)){v.hk=0;continue}const f=v.fwd();if((dx*f.x+dz*f.z)/d<.1&&d>7||!G.phys.clear({x:v.pos.x,y:v.pos.y+1.5,z:v.pos.z},{x:P.x,y:P.y+1.3,z:P.z},GR.WORLD))continue;v.hk=(v.hk||0)+(gun?.3:gr?.2:.16)*(1.2-d/40);if(v.hk<1)continue;v.hk=0;const n=v.occ[0]||G.crew&&null;G.spawner.muster(v);const m=v.occ[0]||n;if(!m)return;const D=blank();if(hot){D.cv=p.vehicle;D.vc=1;D.car='car'}else for(let i=0;i<3;i++)note(D,m,.4);sum(D);v.rec=sig();report({kind:gun?'armed':gr?'bheem':'theft',p:P,D,by:m,how:'radio'});return}};
// with nobody looking any more, descriptions are forgotten
let fd=0;function fade(dt){if((fd+=dt)<40)return;fd=0;const D=W.desc;D.fc*=.5;D.cc*=.4;D.vc*=.4;D.bheem*=.6;sum(D);if(D.conf<.12){W.desc=blank();W.violent=false;W.bheem=false;W.force=0}}
// beats within a few streets are sent on foot
const chasing=v=>!!(v.driver?.chase&&v.see);
function nearby(){const H=G.heat;if(G.noDispatch||G.time-W.t0<3.5||H.lost>40)return;let on=0;for(const n of off)if(n.law&&!n.law.solo&&!n.heatUnit)on++;const max=H.lvl>=2&&G.time-W.t0>45?4:2;if(on>=max)return;let b=null,bd=H.lvl>=2?120:85;for(const n of off){if(n.vehicle||n.hop||n.heatUnit||n.law||n.state!=='life'||n.held||n.rx||n.life?.k==='sentry'||n.life?.k==='post')continue;const d=Math.hypot(n.ch.pos.x-W.place.x,n.ch.pos.z-W.place.z);if(d<bd&&d>12){bd=d;b=n}}if(b){b.o.state='life';duty(b,'search',{to:W.place.clone(),run:true,first:on===0});b.aimW=W.violent;b.say('going',true);const m=b.mate;if(m&&m.tac&&!m.dead&&m.state==='life')duty(m,'search',{to:W.place.clone(),run:true})}}
function fill(){const H=G.heat,I=info,U=G.spawner?.units||units;I.units.length=0;let eta=0,on=false;for(const v of U)if(!v.dead&&!v.gone&&v.occ?.some(Boolean)){if(ci<U.length||1)I.units.push(v.pos);if(v.eta>0&&(!eta||v.eta<eta))eta=v.eta}
  let fight=false;for(const n of off)if(n.state==='combat'&&!n.dead){fight=true;break}for(const n of off)if(n.law?.k==='search'&&n.law.on||n.law?.k==='askw'){on=true;break}
  I.state=W.ch||W.q?'challenge':(fight||H.lost<2&&G.spawner.units.some(chasing))&&H.lvl>0?'combat':H.lvl>0?(on||W.onScene?'search':eta?'enroute':'reported'):W.calls.length?'reported':'clear';I.eta=eta;if(!eta)I.etaMax=0;else I.etaMax=Math.max(I.etaMax,eta);
  I.desc=W.desc.conf>.08?W.desc:null;G.law.desc=I.desc;if(H.lvl>0){const K=W.known;K.x=W.place.x;K.z=W.place.z;if(!K.place||(K.nt||0)<G.time){K.nt=G.time+1;K.place=L.district(K.x,K.z)}I.known=K}else I.known=null;
  I.soldiers=H.lvl>=4;if(H.lvl<1||W.q||W.ch)I.quit=null;const R=I.response;R.tier=levelTier(H.lvl);R.units=I.units.length;R.label=tierLabel(R.tier);
  const C=W.ch;if(C&&!C.ok){wn.t=C.t;wn.max=C.max;wn.text=C.text;wn.n=C.k;wn.of=C.of;wn.npc=C.n;I.warn=wn}else I.warn=null;I.ok=!!C?.ok;I.calls=W.calls}
