// What happened, who noticed, and whether anybody tells. A crime nobody reports stays unknown.
import * as THREE from 'three';
import {G} from '../core/game.js';import {clamp,rand} from '../core/util.js';import * as L from '../world/layout.js';
import {W} from './state.js';import {sees,note,blank,merge,sum,ppos,B,sig} from './look.js';import {sawCrime} from './police.js';import {gest} from './act.js';import {callPlan} from '../actors/temper.js';import {signal,firstCar,levelTier} from './ladder.js';
// min = level once reported, inc = each further one, cap = as far as this alone can go
// levels follow the ladder in ladder.js: 1 a car to look, 2 two cars, 3 four cars and a cordon, 4 the response team, 5 and 6 armour
export const CR={
  assault:{min:1,inc:.12,cap:2.3,sev:1},copassault:{min:2,inc:.08,cap:2.9,sev:2,hot:1},theft:{min:1,inc:.1,cap:1.9,sev:1},breakin:{min:1,inc:0,cap:1.9,sev:1},vandal:{min:1,inc:0,cap:1.9,sev:1},trespass:{min:1,inc:.1,cap:1.9,sev:1},flee:{min:1,inc:.2,cap:2.2,sev:1},
  armed:{min:2,inc:.05,cap:2.4,sev:2,hot:1},shot:{min:2,inc:.03,cap:2.9,sev:2,hot:1},murder:{min:3,inc:.15,cap:3.9,sev:3,hot:1},copdown:{min:3,inc:.2,cap:4.2,sev:3,hot:1},copkill:{min:3.3,inc:.26,cap:6.4,sev:4,hot:1},melt:{min:3,inc:.2,cap:3.9,sev:4,hot:1,green:1},toxin:{min:2,inc:.1,cap:3.1,sev:3,hot:1,green:1},
  bheem:{min:2,inc:.1,cap:3.1,sev:3,green:1},explosion:{min:3,inc:.2,cap:3.9,sev:4,hot:1},body:{min:1,inc:.2,cap:2.4,sev:2},residue:{min:1,inc:.05,cap:1.9,sev:2},crime:{min:1,inc:.1,cap:1.9,sev:1}};
const V=(p,y=0)=>new THREE.Vector3(p.x,p.y??y,p.z);
// how far the case may climb: a rampage has to last before the city shuts down
// nobody closes a street in the first half minute: whoever is on the radio wants to hear from the first car before that
const gate=()=>{const n=W.cops,t=W.t3?G.time-W.t3:0,hot=G.time-W.killT<60;if(!n&&!W.mission&&G.time-W.t0<35)return 2.9;return n>=20&&t>400&&hot?6.4:n>=9&&t>200&&hot?5.9:(n>=4||W.dead>=9)&&t>60?4.9:3.9};
export function raise(k,n=1){const H=G.heat,C=CR[k];if(!C)return;if(k==='copkill'){W.cops+=n;W.dead+=n;W.killT=G.time}else if(k==='murder'||k==='melt'){W.dead+=n;W.killT=G.time}
  let v=H.v>=C.min?H.v+C.inc*n:C.min+C.inc*(n-1);v=Math.min(v,Math.max(H.v,Math.min(C.cap,gate())));if(C.hot)W.violent=true;level(v)}
export function level(v){const H=G.heat,o=H.lvl;H.v=clamp(v,0,6.4);H.lvl=Math.floor(H.v+1e-6);if(H.lvl>=3&&!W.t3)W.t3=G.time;if(H.lvl===0&&H.v<1)H.v=0;if(H.lvl!==o){G.bus.emit('heat',H.lvl,o);if(o<2&&H.lvl>=2)G.bus.emit('alarm')}}
// an officer knows for certain that this is a Bheem
export function confirm(){if(W.bheem)return;W.bheem=true;W.violent=true;W.desc.bheem=1;level(Math.max(G.heat.v,Math.min(4.2,Math.max(2,G.heat.v+1))))}
// ---------- something happens ----------
const LOUD={shot:75,explosion:140,assault:9,copassault:12,murder:12,copkill:14,melt:16,toxin:9,theft:11,breakin:0,vandal:25,armed:0,bheem:0,trespass:0,flee:0};
let last={k:'',t:-9};
export function crime(kind,p,o={}){const C=CR[kind],pl=G.player;/* nobody rings for a thief who got a bloody nose */if(kind==='assault'&&(o.victim||o.not)?.foul)return false;if(!C||!pl||G.rules?.noHeat||G.cine||!p)return false;W.cleared=null;
  G.bus.emit('crime',kind,p,o);
  let I=W.inc;
  // breaking in and driving off are one story: whoever rang about the glass adds which car it was
  if(kind==='theft'&&I&&(I.kinds.breakin!==undefined)&&G.time-I.t<90&&Math.hypot(I.p.x-p.x,I.p.z-p.z)<14){I.t=G.time;I.kinds.theft??=0;for(const n of G.npcs)if(!n.dead&&!n.jay&&n.wit?.I===I&&n.wit.tell&&sees(n,false)){late.push({I,n,f:true,D:n.wit.D,t:G.time+rand(3,6)});break}return I.rep||true}
  if(!I||G.time-I.t>30||Math.hypot(I.p.x-p.x,I.p.z-p.z)>40||I.rep&&(C.sev>I.sev||G.time-I.repT>7))I=W.inc={id:++W.ids,p:V(p),t:G.time,t0:G.time,kinds:{},sev:0,rep:false,first:kind};
  I.t=G.time;I.sev=Math.max(I.sev,C.sev);I.kinds[kind]=(I.kinds[kind]||0)+1;if(/murder|copkill|assault/.test(kind)&&Math.hypot(p.x-ppos().x,p.z-ppos().z)<2.6&&!pl.vehicle)B.v=Math.min(1,B.v+(kind==='assault'||kind==='copassault'?.1:.45));
  if(last.k===kind&&G.time-last.t<.6)return true;last={k:kind,t:G.time};const loud=o.r??(typeof o.loud==='number'?o.loud:o.loud==='alarm'?45:o.loud?25:LOUD[kind]??8),quiet=kind==='breakin'&&!(loud>0);let any=false;
  for(const n of G.npcs){if(n.dead||n.gone||n.out||n.ally||n===o.not||n.hop||n.asleep)continue;const q=n.ch.pos,d=Math.hypot(q.x-p.x,q.z-p.z);if(d>(quiet?6.5:Math.max(loud,46))||Math.abs(q.y-p.y)>25)continue;const victim=n===o.victim,heard=d<loud&&loud>0;
    if(n.vehicle)continue;if(heard)n.sight&&(n.sight.t=-9);const deed=victim||d<34&&n.canSee(p,34,!(heard&&d<14)),who=victim||sees(n,!(heard&&d<14))>0;
    if(n.jay){if((deed||kind==='shot'||kind==='explosion')&&who){any=true;sawCrime(n,I,kind)}else if(heard&&loud<20&&n.tac&&n.state!=='combat'&&n.state!=='challenge'){n.glance(V(p),2.5);n.hear(V(p),loud,null)}continue}
    if(n.jayTalk||n.scripted||n.o.brave&&n.keep)continue;if(deed&&who||victim){any=true;witness(n,I,true,victim)}else if(deed||heard&&(loud>30||d<9)){any=true;witness(n,I,false)}}
  return any}
// ---------- witnesses ----------
const list=[];W.wits=list;const p0=n=>n.ch.pos;
export function witness(n,I,saw,victim){if(n.keep&&!n.owner||n.role)return;const o=n.wit;if(o&&o.I===I){if(saw&&!o.saw){o.saw=true;if(!o.tell&&Math.random()<.5){o.tell=true;o.at=Math.max(o.at,G.time+rand(3,6))}}return o}
  const who=G.react?.id?.(n)||{side:'neutral',bold:.5},s=I.sev;const cop=G.react?.cop?.(n,46),plan=callPlan({bheem:!who.rare&&(I.kinds.bheem!==undefined||I.kinds.melt!==undefined||I.kinds.toxin!==undefined),side:who.side,bold:who.bold,sev:s,saw,victim,signal:signal(p0(n).x,p0(n).z,!!G.inside),officer:cop?Math.hypot(cop.ch.pos.x-p0(n).x,cop.ch.pos.z-p0(n).z):1e9,goodwill:G.goodwill?.get?.(L.district(p0(n).x,p0(n).z))||0,x:Math.random()*(I.first==='breakin'?1.3:1),x2:Math.random()});
  const w=n.wit={n,I,saw,victim,D:blank(),t:G.time,plan,tell:plan.how!=='never',st:0,at:G.time+plan.react+plan.wait,cut:0,safe:0,tk:0};if(saw)note(w.D,n,.7);list.push(w);return w}
const late=[]; // people who got indoors and ring from there
const H0=()=>G.heat.lvl;let wt=0;
export function tickWitnesses(dt){for(let i=late.length;i--;){const q=late[i];if(q.f){if(q.n.dead||q.n.gone||G.time>q.t+25){late.splice(i,1);continue}note(q.D,q.n,.2);if(G.time>q.t&&q.D.vc>.2){late.splice(i,1);if(q.D.cv)q.D.cv.hot=G.time;if(q.I.rep){merge(W.desc,q.D,.85);G.bus.emit('report',{npc:q.n,how:'phone',place:W.place.clone(),desc:W.desc,lvl:H0()})}}continue}if(q.I.rep){late.splice(i,1);continue}if(G.time>q.t){late.splice(i,1);report({I:q.I,D:q.D,how:'phone'})}}
  if((wt-=dt)>0)return;wt=.25;for(let i=list.length;i--;){const w=list[i],n=w.n,I=w.I;if(n.out||n.wnd||n.fight){w.at=Math.max(w.at,G.time+rand(4,8));if(w.st===1)w.st=0;if(!n.gone)continue}if(n.dead||n.gone||G.time-w.t>150||w.done){list.splice(i,1);if(n.gone&&!n.dead&&w.tell&&!w.done&&!I.rep)late.push({I,D:w.D,t:G.time+rand(9,16)});continue}
    if(w.saw&&G.time-w.t<45)note(w.D,n,.25);if(!w.tell||I.rep)continue;const S=G.react,r=n.rx;
    if(w.st===1){if(!r||r.w!==w){w.st=0;w.at=G.time+rand(4,9);if(++w.cut>1)w.tell=false}continue}
    if(G.time<w.at||!S||G.inside||n.vehicle)continue;const P=ppos(),d=Math.hypot(P.x-n.ch.pos.x,P.z-n.ch.pos.z);
    if(r&&/hands|cower|beg|trip|hide|wall|sob|dead|shield|towed|slip|dive|startle|freeze|recoil|drag|mourn|aid/.test(r.k)&&r.on)continue;
    // nobody phones with the man standing over them: get away first
    const near=d<7||I.sev>=2&&d<13;if(r?.k==='flee'||near&&w.saw){w.safe=d>24||d>9&&!sees(n,false)?w.safe+.25:0;if(!r&&near){S.start(n,'flee',{p:V(P),dur:rand(6,10),lvl:I.sev>=2?1:.4});continue}if(w.safe<1.2)continue}
    if(W.calls.filter(c=>c.I===I).length>=(I.sev>=4?2:1)){w.at=G.time+2.5;continue}
    const o=w.plan.how==='officer'||w.plan.how==='later'?S.cop(n,48):S.cop(n,14);if(n.rx)S.finish(n,true);if(S.start(n,o&&o.sight?.d!==0?'tell':'call',{p:w.D.seen?V(w.D.seen):V(I.p),I,w,o,why:I.kinds.bheem||I.kinds.melt||I.kinds.toxin?(G.player.gloved?'face':'gloves'):'crime'}))w.st=1;else w.at=G.time+1}}
export const clearWitnesses=()=>{for(const w of list)if(w.n.wit===w){w.n.wit=null;w.done=1}list.length=0;late.length=0};
// a call went through, or an officer was told in person
export function told(n,r){const w=r.w||n.wit,I=r.I||w?.I;if(w)w.done=2;if(I){if(W.q&&I.rep)return;report({I,D:w?.D,by:n,how:r.k==='tell'?'person':'phone',o:r.o})}else{const b=r.why==='body',cr=r.why==='crime';if(!b&&(W.q||W.ch||G.time-W.contactT<6))return;let D=null;if(!b){D=r.D&&cr?r.D:blank();if(!cr)D.bheem=.6;D.seen=V(r.p||ppos());note(D,n,.8);sum(D)}report({kind:b?'body':cr?'crime':'bheem',p:r.p,D,by:n,how:r.k==='tell'?'person':'phone'})}}
// ---------- dispatch hears about it ----------
// a road accident is a road accident: nobody is hunted for it
const accident=p=>{let a=false;if(p)for(const n of G.npcs)if(n.dead&&Math.hypot(n.ch.pos.x-p.x,n.ch.pos.z-p.z)<5){if(!n.acc)return false;a=true}return a};
export function report(o){const H=G.heat;if(G.rules?.noHeat||G.cine&&!o.force||o.kind==='body'&&accident(o.p))return;const I=o.I,was=H.lvl,D=o.D;
  if(I){if(!I.rep)I.repT=G.time;I.rep=true;for(const k in I.kinds)if(I.kinds[k]){raise(k,I.kinds[k]);I.kinds[k]=0}}else if(o.kind)raise(o.kind,1);if(o.lvl&&H.v<o.lvl)level(o.lvl);if(o.add)level(Math.min(H.v+o.add,Math.max(H.v,gate())));
  if(D?.cv&&D.vc>.25&&(I?.kinds.theft!==undefined||I?.kinds.breakin!==undefined))D.cv.hot=G.time;if(D){merge(W.desc,D,o.how==='phone'?.8:1);if(D.bheem>.5)W.sus=Math.max(W.sus,D.bheem)}
  if(was===0){W.asked=0;W.small=0;W.t0=G.time;W.sent=0;W.onScene=0;W.sceneT=0;W.overT=0;W.sig=sig()}
  // the first officers get the place it happened, and which way the caller saw them go
  const p=o.p||I?.p||D?.seen;if(p&&!(G.time-W.contactT<4)){W.place.set(p.x,p.y||0,p.z);H.last.copy(W.place);W.known.r=D?.seen?14:30;if(D?.seen){W.dir=dirOf(p,D)}else W.dir=null;H.lost=0}
  if(was===0||H.lvl>was)W.nextT=Math.min(W.nextT,G.time+firstCar(levelTier(H.lvl),Math.random()));
  G.bus.emit('report',{npc:o.by||null,how:o.how,place:W.place.clone(),desc:W.desc,lvl:H.lvl});if(o.by&&!o.by.jay)G.bus.emit('reported',o.by,W.place)}
const dirOf=(p,D)=>{let x=D.seen.x-p.x,z=D.seen.z-p.z,l=Math.hypot(x,z);if(l<4){x=D.dx||0;z=D.dz||0;l=Math.hypot(x,z)}return l>.8?{x:x/l,z:z/l}:null};
export const compass=d=>!d?null:Math.abs(d.x)>Math.abs(d.z)*2?d.x>0?'east':'west':Math.abs(d.z)>Math.abs(d.x)*2?d.z>0?'south':'north':(d.z>0?'south':'north')+(d.x>0?' east':' west');
// ---------- radio: officers call in what they see, and can be stopped too ----------
export function radio(n,I,D,o={}){const q=W.calls.find(c=>c.npc===n&&c.radio);if(q){if(D)merge(q.D||(q.D=blank()),D);if(o.confirm)q.o.confirm=true;if(o.lvl)q.o.lvl=Math.max(q.o.lvl||0,o.lvl);return q}
  const max=o.t??(G.time-W.contactT<6?.9:rand(1.6,2.6)),c={npc:n,t:0,max,radio:true,I,D,o,p:o.p?V(o.p):null};W.calls.push(c);if(n.jay&&n.state!=='combat'&&!n.vehicle)gest(n,'radio');if(!o.quiet&&Math.random()<.6)setTimeout(()=>{if(!n.dead&&!c.off)n.say('radio')},700);return c}
export function tickCalls(dt){for(let i=W.calls.length;i--;){const c=W.calls[i],n=c.npc;if(n.dead||n.out||n.gone||c.off){W.calls.splice(i,1);if(n.gst==='radio'&&!n.dead)gest(n,null);
      // a unit that stops answering is noticed, but not at once
      if(c.radio&&(n.dead||n.out)&&!c.off)W.silent.push({t:G.time+rand(28,45),p:V(n.ch.pos)});continue}
    if(!c.radio)continue;if(n.stagT>0||n.shock>0)continue;c.t+=dt;if(c.t<c.max)continue;W.calls.splice(i,1);if(n.gst==='radio'&&!n.dead)gest(n,null);if(c.o.confirm)confirm();report({I:c.I,D:c.D,p:c.p,by:n,how:'radio',kind:c.o.kind,lvl:c.o.lvl})}
  for(let i=W.silent.length;i--;){const s=W.silent[i];if(G.time>s.t){W.silent.splice(i,1);if(!G.inside&&!G.rules?.noAlarm&&!G.rules?.keepDisguise)report({kind:'body',p:s.p,how:'silence'})}}}
