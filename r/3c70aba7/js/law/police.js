// Officers: what they notice, how they stop you, what they ask, when they may shoot, and how they look for you.
// Nobody here is handed the player's position. It comes from their own eyes (contact), from the radio (W.place) or from a sound.
import * as THREE from 'three';
import {G} from '../core/game.js';import {clamp,rand,pick,wrapPi} from '../core/util.js';import * as L from '../world/layout.js';import {navFor} from '../world/nav.js';
import {GR} from '../core/physics.js';import {doorSpot} from '../vehicles/crew.js';import {W} from './state.js';import {E,sees,note,blank,merge,match,greenClear,armed,blade,blood,ppos,pspeed,sig,words} from './look.js';
import {crime,radio,report,raise,level,confirm,compass,CR} from './report.js';import {gest,speak,shout} from './act.js';import {JOBS,site,call} from './squad.js';import {ground} from '../missions/ground.js';
const V=p=>new THREE.Vector3(p.x,p.y||0,p.z),di=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const face1=s=>s.split('|',2).join('|');// face and coat, whether on foot or in a car
export const off=[]; // officers alive in the street, refreshed each frame by law.js
const busyWith=n=>n.law?.k==='chal'||W.q?.n===n;
export const free=n=>{n.law=null;gest(n,null);n.duck=false;n.back=false;if(n.state==='law')n.state=n.heatUnit?'life':n.o.state||'life';if(n.state==='life'&&n.heatUnit&&!n.life)n.life={k:'beat'};n.path=null};
export const duty=(n,k,o={})=>{if(n.dead||n.out||n.wnd||n.vehicle||n.hop)return;if(n.fight&&k!=='search')G.fight.end(n,'q',true);if(n.state!=='law'){G.life?.interrupt?.(n,4);n.pin=false;if(n.rx)G.react?.finish(n,true);if(n.ch.full)n.ch.stop(.2);n.state='law'}n.duck=false;n.law={k,t:0,...o};n.path=null};
const hasPass=()=>{const S=G.state,p=G.player;return !!(p.papers||S?.papers||S?.items?.jay_pass||S?.items?.badge)};
const drawn=(n,on)=>{n.aimW=on};
// ---------- eyes on the suspect ----------
export function contact(n,h=.15){const P=ppos();W.contactT=G.time;W.seenBy=n;G.heat.lost=0;G.heat.last.copy(P);n.rec=sig();n.last??=new THREE.Vector3();n.last.copy(P);n.lastT=G.time;if(G.time-(W.rT||-9)>1.2){W.rT=G.time;W.place.copy(P);W.known.r=8;const p=G.player,v=p.vehicle?p.vehicle.lv:p.ch.vel,s=Math.hypot(v.x,v.z);W.dir=s>1?{x:v.x/s,z:v.z/s}:W.dir}note(W.desc,n,h);W.sig=sig();W.search=null;W.overT=0}
// ---------- what an officer makes of the person in front of them ----------
// how well he fits the pictures from a camera, 0..1. A coat alone is a common coat
export const filmed=n=>{const K=W.film;if(!K)return 0;const m=match(K,n);return G.player.vehicle||K.fc?m:m*.45};
export function sense(n,dt){n.sdt=(n.sdt??rand(0,.15))+dt;if(n.sdt<.15)return;const h=Math.min(.4,n.sdt);n.sdt=0;const p=G.player,H=G.heat;if(!p||p.dead||G.cine||W.q){n.sees=0;n.vis=false;return}
  if(n.d>100&&n.state!=='combat'){n.sees=0;n.vis=false;n.alert=Math.max(0,n.alert-h*.07);return}
  const k=sees(n,n.state!=='combat');n.sees=k;n.vis=k>0;const now=sig();
  if(!k){if(n.state!=='combat')n.alert=Math.max(0,n.alert-h*(H.lvl?.05:.1));if(n.alert<.2)n.told=0;return}
  // already dealing with him
  if(n.life?.k==='tocar'&&p.vehicle)return;if(H.lvl>0&&n.rec===now||n.state==='combat'&&G.time-(n.lastT||-9)<3){contact(n,h);if(n.state!=='combat'&&!W.ch&&n.law?.k!=='watch')notice(n,'desc');return}
  if(W.cleared===face1(now)&&G.time-W.clearT<600&&!armed()&&!(greenClear(n)>.25))return;
  const d=n.sight.d,near=clamp(1-d/E.range,0,1),C=p.outfit,jay=p.outfit==='jay';let g=0,why='';
  const gr=greenClear(n);if(gr>.25){g=gr*2.6;why='bheem'}
  if(armed()&&!jay&&d<45){const a=1.1+near*2+(p.aiming?1.5:0);if(a>g){g=a;why='weapon'}}else if(blade()&&!jay&&d<13&&.5>g){g=.5;why='weapon'}
  if(H.lvl>0&&W.desc.conf>.1){const m=match(W.desc,n);if(m>.24){const run=pspeed()>3.8&&!p.vehicle?1.45:1,a=(m*m*2.6+.12)*(.25+near)*run*(W.search||W.onScene?1:.75);if(a>g){g=a;why='desc'}}
    // running away from the place itself is reason enough while they are looking
    else if(!p.vehicle&&pspeed()>4.4&&d<26&&di(W.place,p.ch.pos)<60&&.3>g){g=.3;why='check'}}
  // the pictures from a camera hang in every guardroom: no case is needed to know him by (law/cctv.js)
  else if(H.lvl<1&&W.film&&!W.ch){const m=filmed(n);if(m>.24){const a=(m*m*1.7+.1)*(.25+near);if(a>g){g=a;why='desc'}}}
  // whoever stands about where it happened is asked first
  if(H.lvl>0&&!p.vehicle&&!jay&&d<18&&di(W.place,p.ch.pos)<16&&g<.34){g=.2+near*.3;why='check'}
  // a car somebody reported stolen
  if(p.vehicle?.hot&&d<26&&g<.5){g=.28+near*.45;why='hotcar'}
  if(p.masked&&!p.jayGear&&!p.vehicle&&d<4.2){const q=1-(G.mask?.value(d)??1);if(q>.24&&q*1.1>g){g=q*1.1;why='mask'}}
  const bl=blood();if(bl>.3&&!p.vehicle&&d<13*E.light&&bl*.55>g){g=bl*.55;why='blood'}
  if(H.zone&&!H.zone[2].includes(C)&&(!p.vehicle||H.zone[0]==='ground')&&d<32&&.6>g){g=.45+near*.5;why='zone'}
  // let in at the gate, but he runs about, or creeps along behind the boxes: nobody who works here does that
  else if(ground.inside&&!jay&&!p.vehicle&&g<.34&&(p.crouching&&d<16||pspeed()>4.4&&d<26)){g=.24+near*.2;why='check'}
  // the right coat gets you past the gate, not past the man who knows everybody: only an officer close by, and not if you have papers for the place
  else if(H.zone&&!p.vehicle&&(n.kind==='officer'||n.kind==='tracker')&&d<6&&.2>g&&!hasPass()&&!(n.zok===H.zone[0])){g=.2+near*.12;why='zone'}
  if(p.carrying&&d<30*E.light&&1.5>g){g=1.5;why='crime'}
  // the same coat behind them for too long
  if(!g&&!p.vehicle&&d<13&&n.sp>.6&&pspeed()>.6&&!jay){const a=n.ch.pos,b=p.ch.pos,y=n.ch.yaw;if((b.x-a.x)*Math.sin(y)+(b.z-a.z)*Math.cos(y)<0||d>3){n.tail=(n.tail||0)+h;if(n.tail>13&&!n.t1){n.t1=1;call(n,'tailed',20);n.glance(V(b),2)}if(n.tail>26){g=.5;why='check'}}}else if(n.tail>0)n.tail-=h*.5
  if(g<=0){n.alert=Math.max(0,n.alert-h*.08);return}
  if(d>6&&why!=='weapon')g*=1-.11*Math.min(4,E.crowd);if(p.crouching&&d>8&&why!=='weapon')g*=.65;if(n.busyT>0){g*=.45;n.busyT-=h}g*=.45+.55*E.light;if(G.settings.difficulty==='easy')g*=.75;else if(G.settings.difficulty==='hard')g*=1.25;
  // a plate carrier or a helmet under the wrong coat: they look twice
  if(g>0||d<16){const s=G.armor?.suspicion?.()||0;if(s>.05&&!p.vehicle){g=g*(1+s*.8)+(jay?0:s*.22*near);why||='check'}}
  g*=G.stats?.calm?.()??1;if(W.force>0&&G.time-W.contactT<6)g*=1.8;n.alert=Math.min(1.1,n.alert+g*h);n.why=why;
  if(n.alert>=1)notice(n,why);else if(n.alert>.45&&!n.told){n.told=1;n.glance(V(ppos()),2.5);if(!busyWith(n)&&n.state!=='combat'){n.say('suspicious',d<16);if(!p.vehicle&&!W.ch&&(why==='desc'||why==='mask'||why==='blood'||why==='check'))duty(n,'watch',{back:n.law})}}}
// the officer has made up his mind
function notice(n,why){const p=G.player;if(n.state==='combat'||W.q)return;n.alert=1;n.rec=sig();const D=blank();for(let i=0;i<3;i++)note(D,n,.4);
  if(why==='bheem'){W.sus=1;radio(n,null,D,{kind:'bheem',p:ppos(),confirm:greenClear(n)>.55})}else if(why==='weapon')radio(n,null,D,{kind:'armed',p:ppos()});else if(why==='hotcar'){W.desc.cv=p.vehicle;W.desc.vc=1;radio(n,null,D,{kind:'theft',p:ppos()});shout(n,'hotcar')}else if(why==='desc'){contact(n);if(G.time-(W.spT||-99)>14){W.spT=G.time;radio(n,null,D,{p:ppos(),t:1.4});shout(n,W.violent||W.bheem?'spotted':'spot1')}}
  if(!(n.seenT>G.time-10))G.bus.emit('seen',n);n.seenT=G.time;if(p.vehicle){carStop(n);return}
  if(W.force>=1&&G.heat.lvl>0)return engage(n);if(why==='desc'&&n.sight.d>17){if(!W.ch)duty(n,'watch',{sure:true});return}challenge(n,why==='desc'?(W.bheem?'bheem':'stop'):why)}
// ---------- stop. show me your hands ----------
// max seconds per warning, and what the player is told
const CH={stop:[[6,5],['Stand still','Last warning: stand still']],check:[[7,6],['Stand still','Stand still. They will follow']],mask:[[7,6],['Stand still','Stand still. They will follow']],blood:[[6,5],['Stand still','Last warning: stand still']],zone:[[8,6],['Leave, or stand still','Leave now, or stand still']],
  weapon:[[4.5,3.5],['Put the weapon away','Last warning: weapon away']],bheem:[[5,4],['Hands up. Do not move','Last warning: hands up']],crime:[[5,4],['Stand still','Last warning: stand still']],car:[[7,6],['Stop the engine and wait','Last warning: stop the car']]};
export function challenge(n,kind,o={}){const p=G.player;if(W.ch||W.q||p.dead||G.cine||n.dead||n.vehicle||n.hop)return false;if(W.chT&&G.time-W.chT<1.2&&W.force<1)return false;
  const hot=o.hot||kind==='weapon'||kind==='bheem'||W.violent&&G.heat.lvl>0,of=G.heat.lvl>=4||(kind==='weapon'||o.hot)&&W.violent?1:2;W.ch={n,kind,hot,k:1,of,t:0,max:0,text:'',still:0,ok:false,gone:0,d0:n.sight?.d||10,run:0,mv:0,p0:V(ppos())};warn(W.ch);duty(n,'chal');drawn(n,hot);
  for(const m of off)if(m!==n&&!m.vehicle&&!m.hop&&m.state!=='combat'&&di(m.ch.pos,ppos())<32&&(di(m.ch.pos,n.ch.pos)<9||sees(m,false))){m.rec=sig();duty(m,'cover',{hot});drawn(m,hot)}
  G.bus.emit('challenge',{npc:n,kind,hot});return true}
function warn(C){const c=CH[C.kind]||CH.stop;C.max=c[0][C.k-1]*(G.settings.difficulty==='hard'?.8:G.settings.difficulty==='easy'?1.3:1);C.t=C.max;C.text=c[1][C.k-1];const b=C.kind==='weapon'?'weapon':C.kind==='bheem'?'green':C.kind==='zone'?'zone':C.kind==='car'?'carstop':C.kind==='check'||C.kind==='mask'||C.kind==='blood'?'check':'stop';if(C.kind==='zone'&&(C.n.kind==='officer'||C.k===1&&Math.random()<.5)){C.n.mute=0;C.n.say('zoneask',true)}else shout(C.n,b+C.k);gest(C.n,C.hot?'aim_shout':'halt');G.bus.emit('warning',C.k,C.of,C.n)}
const drop=()=>{const C=W.ch;W.ch=null;W.chT=G.time;if(C?.n&&!C.n.dead)gest(C.n,null)};
// a stop with a weapon out clears the pavement: people break off, step back, and some of them watch
let byT=0;
function bystand(dt,P){if((byT-=dt)>0||!G.react)return;byT=.5;const hard=G.heat.lvl>=2||W.force>0||armed();for(const n of G.npcs){if(n.jay||n.dead||n.vehicle||n.rx||n.keep||n.scripted||n.ally||n.jayTalk)continue;const d=di(n.ch.pos,P);if(d>15||Math.abs(n.ch.pos.y-P.y)>3)continue;if(n.stood===W.ch)continue;n.stood=W.ch;G.life?.interrupt?.(n,6);if(hard&&d<9)G.react.start(n,'flee',{p:V(P),dur:rand(3,5),lvl:.4},rand(.1,.7));else G.react.start(n,Math.random()<.25?'film':'stare',{p:V(P),dur:rand(5,9)},rand(.2,1.2))}}
export function tickChallenge(dt){const C=W.ch;if(!C)return;const p=G.player,n=C.n,P=ppos();if(p.dead||G.cine){drop();return}bystand(dt,P);
  if(n.dead||n.gone||n.shock>0||n.vehicle){const m=off.find(m=>m!==n&&m.law?.k==='cover'&&!m.dead);if(!m){drop();return}C.n=m;duty(m,'chal');return}
  const k=sees(n,false)||off.some(m=>m.law?.k==='cover'&&sees(m,false)),d=di(n.ch.pos,P),sp=pspeed();
  if(!k){C.gone+=dt;if(C.gone>1.6){const hot=C.hot;drop();
      // out of sight: they come after you, but only to where you were
      W.search=null;if(C.kind==='zone'||C.kind==='check'&&!G.heat.lvl||C.kind==='mask'&&!G.heat.lvl){for(const m of off)if(m.law?.k==='chal'||m.law?.k==='cover')duty(m,'search',{to:V(m.last||W.place),solo:18});return}
      W.warned=Math.max(W.warned,C.k);if(!G.heat.lvl)raise('flee');for(const m of off)if(m.law?.k==='chal'||m.law?.k==='cover')duty(m,'search',{to:V(n.last||P),run:hot||true});shout(n,'lostgo')}return}C.gone=0;
  n.last??=new THREE.Vector3();n.last.copy(P);n.lastT=G.time;if(G.heat.lvl>0||C.kind==='bheem'||C.kind==='weapon')contact(n,dt);n.face=P;
  const arms=armed()||blade()||p.cur&&p.weaponOut&&!p.cur.def.melee,up=p.surrender>.4;
  if(C.kind==='zone'&&!G.heat.zone){shout(n,'zoneok');drop();for(const m of off)if(m.law)free(m);n.alert=0;return}
  if(p.aiming&&arms&&C.hot&&!C.ok){C.aimT=(C.aimT||0)+dt;if(C.aimT>.9){drop();force(2);engage(n);return}}
  if(C.ok){C.mv=sp>1.6&&!up||arms?C.mv+dt:Math.max(0,C.mv-dt);if(C.mv>.7){C.ok=false;C.mv=0;C.still=0;if(C.k<C.of){C.k++;warn(C)}else{C.t=1.5;C.text='Last warning: stand still'}return}
    C.wait=(C.wait||0)+dt;if((p.vehicle?sp<1&&(di(n.ch.pos,door())<1.3||C.wait>6&&d<9):d<2.1||C.wait>3.5&&d<5.5)&&!n.vehicle&&C.wait>.5){if(p.vehicle){if(!C.outT){C.outT=G.time;shout(n,'stepout');gest(n,'beckon')}else if(G.time-C.outT>1.6){p.exit(true);C.wait=0}return}W.ch=null;ask(n,C)}else if(C.wait>14){drop();free(n)}return}
  const calm=(p.vehicle?sp<1:sp<.55)&&!arms;C.still=calm?C.still+dt*(up?2.4:1):Math.max(0,C.still-dt*2);if(C.still>1.5){C.ok=true;C.wait=0;gest(n,C.hot?'aim_shout':'beckon');shout(n,C.hot?'holdhot':'hold');return}
  // running away uses the warning up
  const away=sp>2.6&&d>C.d0+3;C.run=away?C.run+dt:0;C.t-=dt*(away?1.8:1);if(C.t<=0){if(C.k<C.of){C.k++;C.d0=d;warn(C);if(d>9&&!C.hot)n.goalNow(P.x,P.z,4)}else defy(C)}}
function defy(C){const n=C.n;W.warned=C.k;drop();const D=blank();note(D,n,.6);const hot=C.hot||W.violent;if(!hot&&(C.kind==='zone'||C.kind==='check'||C.kind==='mask')&&pspeed()<1.5&&C.kind!=='zone'){W.force=Math.max(W.force,1);engage(n);return}
  radio(n,null,D,{kind:C.kind==='zone'?'trespass':'flee',p:ppos(),t:1.2});force(hot?2:1);engage(n);for(const m of off)if(m.law?.k==='cover')engage(m)}
export const force=k=>{if(k>W.force)W.force=k;W.forceT=G.time};
// from words to action. W.force decides whether they may shoot (2) or only run you down (1)
export function engage(n){if(n.dead||n.out||n.wnd||n.vehicle||n.hop)return;gest(n,null);n.law=null;n.rx=null;if(n.held)n.held=null;if(n.life&&n.life.k!=='sentry'&&n.life.k!=='post'){G.life?.interrupt?.(n,4)}if(n.state!=='combat'){n.state='combat';n.roles?.();n.react=(n.def?.react||.7)*rand(.9,1.5);n.cover=null;if(W.force>1)n.say('spotted',true)}n.alert=1;n.rec=sig();if(!n.last)n.last=V(W.place);if(sees(n,false)){n.last=V(ppos());n.lastT=G.time}else n.lastT??=G.time}
// may this officer not shoot yet?
export const hold=n=>W.force<2&&!W.mission&&n.gun?.id!=='foamgun';
// where to stand to talk to whoever is behind the wheel
let dv=null,dt0=-9,dd0=null;const door=()=>{const v=G.player.vehicle;if(!v)return ppos();if(dv!==v||G.time-dt0>.5){dv=v;dt0=G.time;dd0=doorSpot(v,0)||v.pos}return dd0};
// ---------- bare-handed work: run you down, baton, take hold ----------
export function restrain(n,dt,T,los){const p=n.ch.pos,tp=T.vehicle?T.vehicle.pos:T.ch.pos,d=di(p,tp),pl=G.player;n.duck=false;n.back=false;n.ch.aimT=0;n.face=n.last;if(T.vehicle){const D=door(),e=di(p,D);if(pspeed()>2.5){if(d>7)n.goal(tp.x,tp.z,4.6);else n.path=null;n.doorT=0;return}if(e>.9)n.goal(D.x,D.z,4);else{n.path=null;if((n.doorT=(n.doorT||0)+dt)>1.3){n.doorT=0;shout(n,'pullout');pl.exit(true);G.audio.play('struggle',{pos:p,vol:.7});surrendered(n,true)}}return}
  if(pl.surrender>.8&&!armed()&&d<18&&los){surrendered(n);return}const L0=los?tp:n.last||tp;if(d>1.35||!los){n.goal(L0.x,L0.z,5.5);if((n.shT=(n.shT??1)-dt)<0){n.shT=rand(4,7);n.say('chase',true)}return}
  n.path=null;if((n.mt=(n.mt??.35)-dt)>0)return;n.mt=rand(1.1,1.5);const fought=G.time-(W.foughtT||-99)<5;if(fought&&(n.bat^=1)&&G.fight?.start(n,T,{max:rand(3,6),why:'cop'}))return;
  gest(n,'shove');n.gst=null;if(!n.ch.pose)n.ch.play('Interact',{fade:.1,rate:1.5});if(G.time-(W.holdT||-99)>7)W.pts=0;W.holdT=G.time;const str=G.stats?.get?.('strength')||3;W.pts+=pl.sprinting||pspeed()>4?.55:1;pl.busy=Math.max(pl.busy||0,.35);if(W.pts===1||Math.random()<.4)shout(n,'grab');if(W.pts>=2.4+str*.12){W.pts=0;surrendered(n,true)}}
export function surrendered(n,seized){W.force=0;const kind=W.bheem?'bheem':'crime';for(const m of off)if(m!==n&&(m.state==='combat'||m.law)&&di(m.ch.pos,ppos())<40){m.state='x';duty(m,'cover',{hot:W.violent})}n.state='x';duty(n,'chal');W.ch={n,kind,hot:W.violent,k:1,of:2,t:5,max:5,text:'Stand still',still:9,ok:true,wait:seized?.4:0,gone:0,d0:3,run:0,mv:0,seized,p0:V(ppos())};shout(n,'gotyou')}
// ---------- somebody laid hands on an officer, or shot at one ----------
export function attacked(n,src,d,kind){if(src!==G.player){/* a colleague's stray round, or a civilian: neither is the player's doing */if(src?.jay)return;if(src?.ch&&!src.ally&&!src.hostile&&G.mind){if(src.shoot)G.mind.engage(n,src);else if(kind==='fist')G.fight.start(n,src,{why:'hit'});return}if(src?.ch&&n.canSee(src.ch.pos,50,false)){n.state='combat';n.last=V(src.ch.pos);n.lastT=G.time;n.roles?.()}return}
  const soft=kind==='fist'||kind==='kick';if(n.fight){W.foughtT=G.time;W.contactT=G.time;return}W.foughtT=G.time;const P=ppos(),q=n.ch.pos,D0=di(P,q);if(!n.dead)crime('copassault',V(q),{victim:n});W.violent=W.violent||!soft;force(soft?1:2);if(W.ch)drop();if(W.q)return;
  if(n.sight)n.sight.t=-9;if(D0<11||sees(n,false)){contact(n);engage(n);if(soft&&D0<4&&W.force<2&&!armed()&&!G.player.vehicle)G.fight?.start(n,G.player,{max:rand(4,8),why:'cop'},n.stagT||0)}else{const e=D0*.22,to=new THREE.Vector3(P.x+rand(-e,e),0,P.z+rand(-e,e));n.alert=1;n.supp=1.2;duty(n,'search',{to,run:true,shot:true});drawn(n,true)}}
// ---------- an officer watched it happen ----------
export function sawCrime(n,I,kind){const D=blank();for(let i=0;i<3;i++)note(D,n,.5);contact(n);radio(n,I,D,{p:ppos()});n.alert=1;const bad=CR[kind].sev;if(CR[kind].green&&(kind==='melt'||kind==='bheem'))W.sus=1;if(n.vehicle)return;
  if(kind==='copkill'||kind==='copassault'&&W.force>1||kind==='explosion'||kind==='melt'&&n.jay&&W.inc?.kinds.melt){force(2);if(n.state!=='combat')engage(n);return}
  if(n.state==='combat')return;if(kind==='copassault'){force(1);engage(n);return}W.violent=W.violent||bad>=2;if(G.player.vehicle)return carStop(n);
  // it happened in the middle of a stop: no thanks and no questions now
  if(W.ch&&!W.ch.hot&&bad>=2){drop();W.chT=0;if(kind==='murder'&&armed()){force(2);engage(n);for(const m of off)if(m.law?.k==='cover')engage(m);return}}challenge(n,armed()?'weapon':kind==='toxin'||kind==='bheem'?'bheem':'crime',{hot:bad>=3})}
// a sound: go and look at where it came from, no better than ears allow
export function heard(n,p,r,src,o){if(n.state==='combat'||W.q||n.law&&n.law.k!=='search'&&n.law.k!=='watch')return;const d=di(n.ch.pos,p),e=Math.min(26,d*.16),q=new THREE.Vector3(p.x+rand(-e,e),p.y||0,p.z+rand(-e,e));n.alert=Math.max(n.alert,d<r*.6?.6:.45);n.glance(q,2);if(r>40){if(src===G.player||!src){if(G.time-(W.shotT||-99)>8&&n.tac){W.shotT=G.time;radio(n,W.inc,null,{kind:W.inc?null:'shot',p:q});n.say('shots',true)}}duty(n,'search',{to:q,run:true,solo:40});drawn(n,true)}else if(!n.law){const x=o?.kind==='distract';if(x&&off.some(m=>m!==n&&m.law?.dis&&di(m.ch.pos,p)<20)){n.glance(q,2);return}duty(n,'search',{to:x?V(p):q,solo:14,dis:x});n.say(x?'distract':'suspicious')}}
// ---------- cars ----------
function carStop(n){if(n.vehicle)return;const v=G.player.vehicle;if(!v)return;if(W.force>0&&G.heat.lvl>0){engage(n);return}if(pspeed()<2.5&&di(n.ch.pos,v.pos)<16)challenge(n,'car');else{n.glance(V(v.pos),2);gest(n,'halt')}}
// ---------- questioning ----------
const wait=s=>new Promise(r=>{const t=G.time+s;const f=()=>{if(G.time>=t||G.player.dead)r();else setTimeout(f,60)};f()});
// used until the conversation scenes are there, and whenever they fail
async function plain(n,o){shout(n,'q_'+o.stage);await wait(3);const s=k=>G.stats?.get?.(k)||4,p=G.player;if(armed())return'attack';if(pspeed()>2.5)return'run';if(o.stage==='gloves'||o.stage==='swab'){const c=.12+s('nerve')*.03;return Math.random()<c?'doubt':'caught'}const m=o.stage==='face'?G.mask?.value(1)??.8:.8,c=clamp(m*.75+s('deceit')*.035-(o.match>.5?.3:0)-blood()*.3,.05,.95);return Math.random()<c?'pass':'doubt'}
export async function ask(n,C){if(W.q)return;const Q=W.q={n,stage:'stop',kind:C.kind,t:G.time},p=G.player,sus0=W.sus;gest(n,null);drawn(n,false);n.path=null;const id=++W.askN||(W.askN=1);
  const alive=()=>W.q===Q&&!n.dead&&!n.gone&&!p.dead;const one=async stage=>{Q.stage=stage;G.bus.emit('idcheck',{npc:n,stage});gest(n,stage==='papers'?'papers_take':stage==='face'?'inspect_face':stage==='swab'?'swab':null);const o={stage,desc:W.desc,match:Q.m,kind:C.kind,words:words(W.desc)},t0=G.time;let r=null;try{if(G.talk?.question)r=await G.talk.question(n,o)}catch(e){G.oops?.(e)}Q.said=!!r;if(!r)r=await plain(n,o);/* not a word out of him */Q.mum=r==='doubt'&&G.time-t0>14?(Q.mum||0)+1:0;return r};
  Q.m=G.heat.lvl>0?match(W.desc,n):W.film?filmed(n):0;if(C.kind==='crime')Q.m=Math.max(Q.m,.7);let r='pass',green=C.kind==='bheem'||W.bheem,bad=0;const end=k=>{r=k};
  try{if(green){if(p.gloved&&!W.bheem){r=await one('gloves');if(r==='pass')green=false}else r='caught';if(r==='doubt'){r=await one('swab');green=r!=='pass'}}
    else{for(const st of['stop','papers','face','gloves','swab']){if(!alive())break;if(st==='stop'&&C.kind!=='stop'&&C.kind!=='crime'&&C.kind!=='blood')continue;if(st==='face'&&!bad&&W.sus<.25&&(G.mask?.value(1)??1)>.72&&W.desc.bheem<.3)continue;if(st==='gloves'&&bad<2&&W.sus<.55&&W.desc.bheem<.5)break;if(st==='swab'&&r==='pass')break;
        r=await one(st);/* let go is let go: a good answer ends the whole check, there is no next question */if(r==='pass'||r==='run'||r==='attack'||Q.mum>1)break;if(r==='doubt')bad++;if(r==='caught'){if(st==='stop'||st==='papers'){bad+=2;Q.m=Math.max(Q.m,.6)}else{green=true;break}}}
      if(r!=='run'&&r!=='attack'&&!green&&r==='doubt'&&bad>2)green=G.player.gloved?W.sus>.7:true}}catch(e){G.oops?.(e)}
  if(W.q!==Q)return;G.talk?.close?.();W.q=null;gest(n,null);if(n.state==='hold')n.state='law';if(n.dead||n.gone||p.dead){settle();return}if(n.dead||p.dead){settle();return}
  if(r==='run'){raise('flee');force(W.violent||green?2:1);n.stagT=.6;contact(n);setTimeout(()=>{for(const m of new Set([n,...off]))if(m===n||m.law?.k==='cover')engage(m)},700);return}
  if(r==='attack'){force(armed()?2:1);W.violent=true;crime('copassault',V(n.ch.pos),{victim:n});for(const m of new Set([n,...off]))if(m===n||m.law?.k==='cover')engage(m);return}
  if(green){confirm();return arrest(n,true)}
  // two questions and no answer: he is taken along, somebody else can ask
  if(Q.mum>1){shout(n,'mum');return arrest(n,false)}
  // an ordinary person: does he fit, and what for?
  const H=G.heat,guilty=H.lvl>0&&(Q.m>.45||C.kind==='crime')&&r!=='pass';
  if(guilty){if(H.v<2&&!W.violent){const f=Math.round((80+H.v*60+bad*30)/10)*10,cash=G.state.cash||0;if(cash>=f){G.state.cash-=f;shout(n,'fine');G.ui?.toast(`Fined ${f} kr`);G.bus.emit('inventory');pass(true);return}}return arrest(n,false)}
  if(bad>1&&C.kind==='zone'&&r!=='pass')return arrest(n,false);if(G.heat.zone)n.zok=G.heat.zone[0];if(r!=='pass'||!Q.said)shout(n,C.kind==='zone'?'zonepass':'pass');pass(false)}
// they are satisfied: this face and coat is left alone for a while
function pass(closed){W.cleared=face1(sig());W.clearT=G.time;W.sus*=.4;for(const m of G.npcs){if(!m.jay||m.dead||m.keep||!m.law&&!m.alert)continue;m.alert=0;m.rec=null;m.told=0;if(m.law?.k==='chal'||m.law?.k==='cover'||m.law?.k==='watch')free(m)}if(closed)G.heat.clear();else if(G.heat.lvl>0&&!W.search)G.heat.lost=Math.max(G.heat.lost,8)}
const settle=()=>{for(const m of off)if(m.law?.k==='cover'||m.law?.k==='chal'){if(G.heat.lvl>0)duty(m,'search',{});else free(m)}};
export async function arrest(n,bheem){const Q=W.q={n,stage:'arrest',t:G.time},p=G.player,hard=bheem||W.violent;G.bus.emit('arrest',{bheem,npc:n});if(p.cur)p.equip?.('hands');
  if(n.state!=='law'||n.law?.k!=='chal'){n.state='x';duty(n,'chal')}p.poseLock=true;p.surrender=1;for(const m of off)if(m!==n&&!m.vehicle&&!m.hop&&m.law?.k!=='cover'&&di(m.ch.pos,p.ch.pos)<24&&Math.abs(m.ch.pos.y-p.ch.pos.y)<3){m.state='x';duty(m,'cover',{hot:hard})}
  // somebody they are afraid of goes down on his knees first
  if(hard&&!p.vehicle&&!p.swim){gest(n,'aim_shout');shout(n,'kneel');p.ch.pose?.('kneel_surrender');await wait(1.9)}
  // round behind him, then the cuffs
  if(!p.dead&&!n.dead){shout(n,bheem?'arrestb':'arrest');gest(n,null);n.ch.aimT=0;const P=p.ch.pos,y=p.ch.yaw,f={x:Math.sin(y),z:Math.cos(y)},s=Math.sign((n.ch.pos.x-P.x)*f.z-(n.ch.pos.z-P.z)*f.x)||1,b=[P.x-f.x*.62,P.z-f.z*.62],nav=navFor();
    if(!nav?.blocked(b[0],b[1])){n.pin=true;Q.way=[[P.x+f.z*s*1.05-f.x*.1,P.z-f.x*s*1.05-f.z*.1],b];const t=G.time;while(G.time-t<3.4&&!n.dead&&!p.dead&&Math.hypot(n.ch.pos.x-b[0],n.ch.pos.z-b[1])>.32)await wait(.1)}}
  if(!p.dead&&!n.dead){Q.way=null;gest(n,'cuffing');await wait(.9);G.audio.play('cuffs',{pos:n.ch.pos,vol:.7});p.surrender=0;p.cuffed=true;await wait(1.5)}n.pin=false;
  const up=()=>{p.poseLock=false;if(p.ch.full?.name==='kneel_surrender'||p.ch.full?.as==='kneel_surrender')p.ch.pose?.(null)};if(p.dead||W.q!==Q){up();p.cuffed=false;if(W.q===Q)W.q=null;return}
const id=bheem?'press':'booked',t0=performance.now();let ran=false;
  try{const pr=G.scenes?.play?.(id,{officer:n});up();await pr;ran=performance.now()-t0>400}catch(e){G.oops?.(e)}
  if(!ran&&G.runner?.m&&G.runner.fail){p.cuffed=false;W.q=null;G.heat.clear();G.runner.fail(bheem?'They know what you are':'You were arrested');return}
  if(!ran){await G.ui?.fade?.(1);G.weather.time((G.weather.hour+(bheem?9:5))%24);const k=bheem?.25:.1,c=Math.min(bheem?900:400,Math.floor((G.state.cash||0)*k));G.state.cash-=c;for(const m of[...G.npcs])if(m.heatUnit)m.remove();const q=L.POI.police_hq,w=q&&L.nearestWalk(q.x+34,q.z+34);if(p.vehicle)p.exit?.(true);if(w)p.teleport(w[0],L.groundAt(...w)+.05,w[1],0);if(bheem)p.hp=Math.max(20,p.maxHp*.35);G.heat.clear();G.spawner?.fill?.(p.ch.pos);await G.ui?.fade?.(0);G.ui?.toast(bheem?'Somebody left a door open for you':'Released in the morning. They kept '+c+' kr')}
  p.cuffed=false;W.q=null;G.heat.clear();W.cleared=face1(sig());W.clearT=G.time;for(const m of off){m.rec=null;m.alert=0;if(m.state==='law')free(m)}}
// ---------- looking for somebody ----------
const S0=()=>W.search??={c:V(W.place),t:0,dir:W.dir,list:[],dur:[30,45,70,100,130,170,200][G.heat.lvl]||60};
function nextPoint(n,c,r0,r1){let b=null,bs=-1e9;for(let i=0;i<7;i++){let q=G.life?.spot?.(c,r0,r1);if(!q){const a=rand(0,6.28),r=rand(r0,r1),w=L.nearestWalk(c.x+Math.sin(a)*r,c.z+Math.cos(a)*r);q={x:w[0],z:w[1]}}
    let s=rand(0,8)-di(q,n.ch.pos)*.22;const S=W.search;if(S?.dir)s+=((q.x-c.x)*S.dir.x+(q.z-c.z)*S.dir.z)*.35;for(const m of off)if(m!==n&&m.law?.g&&di(m.law.g,q)<16)s-=14;if(n.law?.seen)for(const o of n.law.seen)if(di(o,q)<12)s-=16;if(s>bs){bs=s;b=q}}return b}
// before a corner: a short stop, a look round it with the torch or the barrel, then on
function corner(n,J){const l=n.path,i=n.pi;if(G.inside||!l||i>=l.length-1||n.d>60||J.cw===l[i]||J.t<2)return false;const p=n.ch.pos,a=l[i],b=l[i+1],d=Math.hypot(a[0]-p.x,a[1]-p.z);if(d>1.5||d<.2)return false;const c=((a[0]-p.x)*(b[0]-a[0])+(a[1]-p.z)*(b[1]-a[1]))/(d*(Math.hypot(b[0]-a[0],b[1]-a[1])||1));if(c>.62)return false;J.cw=a;const l2=Math.hypot(b[0]-p.x,b[1]-p.z);if(l2<4||G.phys.clear({x:p.x,y:p.y+1.4,z:p.z},{x:b[0],y:p.y+1.4,z:b[1]},GR.WORLD))return false;J.cr=J.run?.45:1.1;J.cf={x:b[0],z:b[1]};if(!J.run)call(n,'corner',15);return true}
export const RUNS={...JOBS,
  // walk to a place, look round, move on
  search(n,J,dt){const p=n.ch.pos;if(!J.solo&&G.heat.lvl===0){free(n);return}if(J.solo&&J.t>J.solo+(J.st?6:0)&&!(G.heat.lvl>0)){if(!W.q&&!W.ch)n.say(J.dis?'nothing':'lost');free(n);return}
    // the radio has something newer
    if(!J.solo&&G.time-W.contactT<4&&W.seenBy!==n){const q=W.place;if(!J.to||di(J.to,q)>6)J.to=V(q);J.run=true;J.look=0}
    if(!J.solo)S0();const tgt=J.to||J.g;if(!tgt){const S=W.search||{c:p,t:0},r=clamp(12+(S.t||0)*.55,14,95);if(J.first&&!J.asked){const w=witnessNear(n);J.asked=1;if(w){duty(n,'askw',{w,seen:J.seen});return}}const ld=!J.solo&&off.find(m=>m!==n&&m.no<n.no&&m.law?.k==='search'&&m.law.g&&(m.mate===n||n.mate===m||n.myCar&&m.myCar===n.myCar)&&di(m.ch.pos,p)<26);if(ld){const a=rand(0,6.28),x=ld.law.g.x+Math.sin(a)*2.6,z=ld.law.g.z+Math.cos(a)*2.6;J.g=navFor()?.blocked(x,z)?V(ld.law.g):{x,z};J.run=false;J.look=0;call(ld,'pairs',26);return}J.g=nextPoint(n,J.solo?p:S.c,J.solo?6:Math.max(5,r*.35),J.solo?22:r);J.run=false;J.look=0;return}
    const d=di(tgt,p),near=J.to&&d<(J.near||(J.run?5:2.5))||d<(J.near||1.5);if(!near&&!J.look){const c=J.cr>0?null:corner(n,J);if(J.cr>0){J.cr-=dt;n.path=null;n.face=J.cf;if(J.sh||W.violent)n.ch.aimT=.8;return}if(c)return;n.goal(tgt.x,tgt.z,J.run?(G.heat.lvl>=2||J.shot?4.4:3.4):G.heat.lvl>=2?2.3:1.6);n.ch.look=Math.sin(G.time*1.3+n.no*2)*.75;if(n.aimW&&J.run)n.ch.aimT=0;if(n.jam>2.2||(J.w=(J.w||0)+dt)>26){J.w=0;n.jam=0;(J.seen??=[]).push(V(tgt));J.to=J.g=null}return}
    // two men do not look round from the same spot, nor the same way
    if(!J.look){let m=null;for(const o of off)if(o!==n&&o.law?.k==='search'&&!o.vehicle&&di(o.ch.pos,p)<2.1){m=o;break}if(m&&!J.sp){J.sp=1;const a=Math.atan2(p.x-m.ch.pos.x,p.z-m.ch.pos.z)+(n.id0??=rand(-.6,.6));for(const k of[0,1.2,-1.2,2.4]){const x=p.x+Math.sin(a+k)*3,z=p.z+Math.cos(a+k)*3;if(!navFor()?.blocked(x,z)){J.to=new THREE.Vector3(x,p.y,z);J.run=false;J.near=.6;return}}}if(m)J.y0=m.ch.yaw+2.2+rand(0,1.6)}
    n.path=null;if(!J.look){J.near=0;J.look=rand(2.2,4.4);J.lm=J.look;J.y=J.y0??n.ch.yaw;J.y0=undefined;if(Math.random()<.35)n.say(G.heat.lvl?'searching':'suspicious');gest(n,Math.random()<.5?'look_around':null);if(!J.solo&&!J.on){J.on=1;W.onScene++}if(J.on)site(n)}
    J.look-=dt;const a=J.y+Math.sin((1-J.look/J.lm)*6.2)*1.5;n.face={x:p.x+Math.sin(a)*5,z:p.z+Math.cos(a)*5};n.ch.look=Math.sin(G.time*1.7+n.no)*.5;if(n.aimW&&G.heat.lvl>=2)n.ch.aimT=.5;if(J.look<=0){J.look=0;gest(n,null);(J.seen??=[]).push(V(tgt));if(J.seen.length>8)J.seen.shift();J.to=J.g=null;J.sp=0;J.w=0;if(J.solo&&J.t>J.solo*.7){n.say('lost');free(n)}}},
  // "Did you see anything?"
  askw(n,J,dt){const w=J.w,p=n.ch.pos;if(!w||w.dead||w.gone||w.vehicle||J.t>24||w.rx&&/flee|cower|down|hands/.test(w.rx.k)&&J.st!==2){if(w?.held===J)w.held=null;duty(n,'search',{first:true,asked:1});return}const d=di(w.ch.pos,p);if(d>1.9&&J.st!==2){n.goal(w.ch.pos.x,w.ch.pos.z,2.4);if(d<7&&!w.held){w.glance(p,3);if(w.life?.k==='route')w.life.ho=2.5,w.life.fc=p}return}
    n.path=null;n.face=w.ch.pos;if(!J.st){J.st=1;J.a=0;shout(n,'askwit');gest(n,'talk1');if(w.rx)G.react.finish(w,true)}J.a+=dt;if(w.life?.k==='route'){w.life.ho=2.5;w.life.fc=p}w.face=p;w.path=null;
    if(J.st===1&&J.a>2.1){J.st=2;const D=w.wit?.D,t=D&&words(D),I=G.life?.who?.(w),lie=I?.side==='sympathetic'&&!W.bheem||!!I?.rare;if(lie){w.mute=0;w.say('nosee',true)}else if(t){const c=compass(D.dx||D.dz?{x:D.dx||0,z:D.dz||0}:null);speak(w,(t[0].toUpperCase()+t.slice(1)+'.')+(c&&Math.hypot(D.dx,D.dz)>.8?' Went '+c+'.':''),3);merge(W.desc,D,1);const l=Math.hypot(D.dx||0,D.dz||0);if(l>.8&&W.search)W.search.dir={x:D.dx/l,z:D.dz/l};G.bus.emit('report',{npc:w,how:'asked',place:W.place.clone(),desc:W.desc,lvl:G.heat.lvl})}else{w.mute=0;w.say('nosee',true)}gest(n,'papers_read')}
    if(J.st===2&&J.a>5.4){shout(n,'witthanks');if(w.wit)w.wit.asked=1;const D=w.wit?.D,to=D?.seen?V(D.seen):null;duty(n,'search',{to,asked:1})}},
  // walk up beside somebody who might be the one
  watch(n,J,dt){const p=n.ch.pos,P=ppos(),d=di(p,P);if(!n.vis){J.lost=(J.lost||0)+dt;if(J.lost>3){if(G.heat.lvl>0)duty(n,'search',{to:n.last?V(n.last):null});else free(n);return}}else{J.lost=0;(n.last??=new THREE.Vector3()).copy(P);n.lastT=G.time;if(J.sure){n.alert=1;if(d<15&&!W.ch&&!W.q){if(W.force>0)engage(n);else challenge(n,W.bheem?'bheem':'stop');return}}}if(n.alert<.22||J.t>16&&n.alert<.8){n.told=0;if(G.heat.lvl>0)duty(n,'search',{});else free(n);return}const q=n.last||P;n.glance(q,.5);if(di(p,q)>4.2)n.goal(q.x,q.z,J.sure?4.2:d>14?2.6:1.7);else{n.path=null;n.face=q}},
  // the one giving the orders
  chal(n,J,dt){const C=W.ch,P=ppos(),p=n.ch.pos,d=di(p,P);if(!C||C.n!==n){if(W.q?.n===n){const A=W.q.way;if(A){if(!W.q.on){W.q.on=1;n.path=A;n.pi=0;n.gs=1.8}n.face=n.arr?P:null;return}n.path=null;n.face=P;return}if(J.t>.6){if(G.heat.lvl>0)duty(n,'search',{to:n.last?V(n.last):null,run:true});else free(n)}return}
    n.face=P;if(C.hot)n.ch.aimT=C.ok&&d<3.4?0:1;if(C.ok){const D=G.player.vehicle?door():P;if(di(p,D)>(D===P?1.75:.9)){n.goal(D.x,D.z,C.hot?1.5:1.7);/* he stands against a wall or between things where no path ends: straight up to him, and if that fails he asks from where he is */if(!n.path&&di(p,D)<7&&G.phys.clear({x:p.x,y:p.y+.9,z:p.z},{x:D.x,y:p.y+.9,z:D.z})){n.path=[[D.x,D.z]];n.pi=0;n.gs=1.6}}else n.path=null;return}const far=C.hot?11:7;if(d>far)n.goal(P.x,P.z,d>far+8?4.4:2.6);else if(C.hot&&d<3.6){n.back=true;const a=Math.atan2(p.x-P.x,p.z-P.z);n.path=[[p.x+Math.sin(a)*2,p.z+Math.cos(a)*2]];n.pi=0;n.gs=1.6}else{n.back=false;n.path=null}},
  // the others: spread out and keep him covered
  cover(n,J,dt){const P=ppos(),p=n.ch.pos;if(!W.ch&&!W.q){if((J.idle=(J.idle||0)+dt)>.8){if(G.heat.lvl>0)duty(n,'search',{to:G.time-W.contactT<5?V(W.place):null,run:true});else free(n)}return}J.idle=0;n.face=P;if(!J.g){const o=(W.ch||W.q).n.ch.pos,b=Math.atan2(o.x-P.x,o.z-P.z),i=off.filter(m=>m.law?.k==='cover'&&m.law.g).length,s=i%2?-1:1;for(let k=0;k<5;k++){const a=b+s*(.75+(i>>1)*.6+k*.35),r=J.hot?6.5:4,x=P.x+Math.sin(a)*r,z=P.z+Math.cos(a)*r;if(!navFor()?.blocked(x,z)){J.g={x,z};break}}J.g??={x:p.x,z:p.z}}
    if(Math.hypot(J.g.x-p.x,J.g.z-p.z)>.9&&J.t<9)n.goal(J.g.x,J.g.z,2.6);else n.path=null;if(J.hot&&!W.q)n.ch.aimT=1;else if(J.hot)n.ch.aimT=.55}
};
const witnessNear=n=>{let b=null,bd=34;for(const w of G.npcs){if(w.jay||w.dead||w.vehicle||w.keep||w.scripted||w.ally||!w.wit||w.wit.asked||!w.wit.saw&&Math.random()<.5)continue;const d=di(w.ch.pos,n.ch.pos);if(d<bd){bd=d;b=w}}return b};
export function step(n,dt){const J=n.law;if(!J){free(n);return}J.t+=dt;if(n.shock>0){n.shock-=dt;n.path=null;return}n.pitch=0;RUNS[J.k](n,J,dt)}
