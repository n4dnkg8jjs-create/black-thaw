// Things that happen in the street without anybody having asked the player: one at a time, seldom, never on top of a mission or a chase.
// The engine is here; the events themselves are in events/street.js (people), events/acts.js (what J.A.Y. does) and events/cellmen.js (friends under cover).
// An event is a generator: yield seconds, or yield [()=>done, limit in seconds]. It must read well for somebody who only walks past.
import * as THREE from 'three';
import {G} from '../core/game.js';import {rand,pick} from '../core/util.js';import * as L from './layout.js';
import {STREET} from './events/street.js';import {ACTS,pressure,initActs} from './events/acts.js';import {initCell,updateCell,clearCell} from './events/cellmen.js';
const di=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),V=p=>new THREE.Vector3(p.x,p.y||0,p.z);
export const LIST=[...STREET,...ACTS];
let cur=null,next=22,lastT=-1e9;const recent=[],log=[];
const drop=o=>{G.scene.remove(o);o.traverse(m=>{if(m.isMesh){m.geometry.dispose();m.material.map?.dispose?.();m.material.dispose()}})};
export class Ev{constructor(def,p){this.def=def;this.id=def.id;this.p=p;this.men=[];this.cars=[];this.pr=[];this.obj=[];this.t=0;this.out=null;this.wait=null;this.wt=0}
  // ---- people ----
  make(k,x,z,o={}){const y=L.footAt(x,z),n=G.spawner.make(k||G.spawner.folk({x,z}),{x,y,z},{state:'life',...o});n.amb=true;n.ev=this;if(!n.jay)G.life?.who(n);n.life={k:'ev'};this.men.push(n);return n}
  // borrow somebody who is already walking by
  borrow(r=30,f){let b=null,bd=r;for(const n of G.npcs){if(!n.amb||n.jay||n.ev||n.dead||n.out||n.wnd||n.vehicle||n.rx||n.held||n.mate||n.keep||n.life?.k!=='route'||f&&!f(n))continue;const d=di(n.ch.pos,this.p);if(d<bd){bd=d;b=n}}if(b){G.life.leave(b);b.ev=this;b.life={k:'ev'};this.men.push(b)}return b}
  // still taking part: somebody who got frightened, hit or arrested is no longer in the play
  on(n){return !!n&&!n.dead&&!n.gone&&!n.out&&!n.wnd&&!n.fight&&!n.vehicle&&!n.hop&&n.life?.k==='ev'&&!(n.jay&&n.state!=='life')}
  go(n,x,z,sp=1.4,r=.7){if(this.on(n)){n.life.go={x,z,sp,r};n.life.face=null;n.life.arr=false}}
  there(n){return!this.on(n)||!n.life.go}
  face(n,q){if(this.on(n))n.life.face=q?.ch?q.ch.pos:q}
  pose(n,k,o){if(!this.on(n))return 0;if(!k){n.ch.pose?.(null);return 0}for(const c of[].concat(k))if(n.ch.has?.(c))return n.ch.pose(c,o);return 0}
  say(n,k){if(!n||n.dead||n.out||n.gone)return false;n.mute=0;return n.say(k,true)}
  line(n,t){if(!n||n.dead||n.out||n.gone)return false;n.mute=0;return n.speak(t)}
  loose(n){if(!n||n.gone)return;n.ev=null;if(n.life?.k==='ev'){n.life=null;if(n.ch.full&&!n.rx&&!n.out&&!n.wnd&&!n.dead)n.ch.stop(.4)}}
  // ---- the player ----
  get d(){const P=G.player.vehicle?.pos||G.player.ch.pos;return di(P,this.p)}
  close(q,r){const P=G.player.ch.pos;return!G.player.vehicle&&di(P,q.ch?.pos||q)<r}
  prompt(label,at,fn,o={}){const P=at.ch?at.ch.pos:at,q={x:P.x,y:P.y??L.footAt(P.x,P.z),z:P.z,r:o.r||2.6,pri:-(o.pri??1),label,off:()=>q.dead||!G.started||G.heat.lvl>1||!!G.player.weaponOut&&!o.armed||at.ch&&!!(at.dead||at.gone||at.out)||!!o.off?.(),fn:()=>{if(q.dead)return;if(!o.keep)this.unprompt(q);fn()}};q.at=at.ch?at:null;G.prompts.push(q);this.pr.push(q);return q}
  unprompt(q){if(!q){while(this.pr.length)this.unprompt(this.pr[0]);return}q.dead=true;const i=this.pr.indexOf(q);if(i>=0)this.pr.splice(i,1);const j=G.prompts.indexOf(q);if(j>=0)G.prompts.splice(j,1)}
  cash(n){G.state.cash=Math.max(0,(G.state.cash||0)+n);G.ui?.cash?.(n)}
  rep(n){G.state.rep=(G.state.rep||0)+n}
  good(n,why='helped'){G.goodwill?.add(L.district(this.p.x,this.p.z),n,why)}
  add(o,x,y,z){o.position.set(x,y,z);G.scene.add(o);this.obj.push(o);return o}
  end(how='ended'){this.out??=how}
  close_(){this.unprompt();this.obj.forEach(drop);this.off?.();for(const n of this.men)if(!n.gone)this.loose(n)}}
// a pavement place that fits and that the player will come upon rather than watch appear
export function place(a=30,b=70,ok){const F=G.focus;for(let i=0;i<8;i++){const q=G.life?.spot?.(F,a,b);if(!q||!G.life.clearOf(q,70)||ok&&!ok(q)||!G.spawner.unseen({x:q.x,y:L.groundAt(q.x,q.z),z:q.z})&&di(q,F)<50)continue;return q}return null}
const quietNow=()=>{const p=G.player;return G.started&&!G.cine&&!G.inside&&(G.runner?.free?.(95)??true)&&!G.talk?.on&&p&&!p.dead&&!p.cuffed&&G.heat.lvl<1&&!G.law?.W?.ch&&!G.law?.W?.q&&!(p.vehicle&&Math.abs(p.vehicle.spd)>17)&&G.spawner?.on&&Math.abs(G.focus.x)<470&&G.focus.z>-470&&G.focus.z<520};
function begin(def,p){const e=new Ev(def,p);if(p.y===undefined)p.y=L.footAt(p.x,p.z);try{e.g=def.run(e)}catch(x){G.oops?.(x);return null}cur=e;recent.push(def.id);if(recent.length>7)recent.shift();log.push({id:def.id,t:G.time,out:null});if(log.length>40)log.shift();G.bus.emit('event',def.id,'start',e);return e}
export function start(id,at){const def=LIST.find(d=>d.id===id);if(!def)return null;if(cur)finish('replaced');const p=at||def.place?.(place)||null;return p?begin(def,p):null}
function finish(how){const e=cur;if(!e)return;cur=null;e.out??=how;const l=log.at(-1);if(l?.id===e.id)l.out=e.out;lastT=G.time;next=rand(32,75);try{e.g?.return?.()}catch(x){G.oops?.(x)}e.close_();(G.state.events??={})[e.id]=e.out;G.bus.emit('event',e.id,e.out,e)}
export function clear(){if(cur){const e=cur;cur=null;e.unprompt();e.obj.forEach(drop);e.off?.()}next=25;clearCell()}
let ct=0;
export function updateEvents(dt){if(!G.events?.start||!G.started||!G.life)return;updateCell(dt);pressure(dt);const e=cur;
  if(e){e.t+=dt;for(const q of e.pr)if(q.at){q.x=q.at.ch.pos.x;q.y=q.at.ch.pos.y;q.z=q.at.ch.pos.z}
    if(e.out)return finish();if(G.inside||G.runner?.m&&!G.runner.free(40)&&!e.def.stay||e.t>(e.def.max||150)||e.d>150)return finish(e.t>(e.def.max||150)?'time':'left');
    // somebody shot or a chase came through: the play is over, everybody does what frightened people do
    if(G.heat.lvl>=2&&!e.def.hot||G.time-(G.react?.loud??-99)<.5&&!e.def.loud)return finish('broken');
    let go=false;const w=e.wait;if(w===null)go=true;else if(typeof w==='number')go=(e.wt+=dt)>=w;else{e.wt+=dt;go=e.wt>=(w[1]??60)||!!w[0]()}
    if(go){e.wt=0;try{const r=e.g.next();if(r.done)return finish(r.value||'done');e.wait=r.value??0}catch(x){G.oops?.(x);finish('error')}}return}
  if((ct-=dt)>0)return;ct=1;if(!quietNow())return;if((next-=1)>0)return;
  // weighted choice among those that fit the place, the hour and what has been going on
  const h=G.weather.hour,l=[];let s=0;for(const d of LIST){if(recent.includes(d.id))continue;const w=d.w?d.w(h):1;if(w>0){l.push([d,w]);s+=w}}
  for(let k=0;k<3&&l.length;k++){let x=Math.random()*s,i=0;while(i<l.length-1&&(x-=l[i][1])>0)i++;const d=l[i][0],p=d.place(place);if(p&&begin(d,p))return;s-=l[i][1];l.splice(i,1)}next=12}
// what one would call it, for the small sign over the place; quarrels, drunks and the like are left for him to notice
const SIGN={shoprob:'Shop robbery',mugging:'Mugging',cartheft:'Car thief',hitrun:'Accident',bridge:'Somebody on the railing',glove_line:'J.A.Y. glove check',stairs:'J.A.Y. house search',hostages:'Hostages',falk:'Arrest',wrong:'Arrest',armed:'Armed robbery',pursuit:'Police chase'};
export const sign=()=>{const e=cur,t=e&&SIGN[e.id];if(!t||e.t<1.2||e.d>95||G.inside||G.cine)return null;return{x:e.p.x,y:(e.p.y||0)+2.3,z:e.p.z,label:t,d:e.d}};
export function initEvents(){G.events={sign,list:LIST,start,clear,finish,log,get current(){return cur},get next(){return next},set next(v){next=v},place};initCell();initActs();
  G.bus.on('playerDead',()=>clear());G.bus.on('lawReset',()=>{next=Math.max(next,30)});return G.events}
