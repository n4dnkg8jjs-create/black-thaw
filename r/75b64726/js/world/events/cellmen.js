// The others: Bheem field men who live in the city under false names (data/cell.js). They do not know him, he does not know them.
// They say a line in passing, warn when something is wrong, and now and then make it easier for him to get away. Ordinary people do the same where he is liked.
import {G} from '../../core/game.js';import {rand,pick} from '../../core/util.js';import * as L from '../layout.js';import {wearFace} from '../../actors/face.js';import {CELL} from '../../../data/cell.js';
const di=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);const live=new Map(),said={};let t=0,helpT=0,gwT=0,doorT=0,pr=null;
export const stationed=c=>{const d=G.state.done||[];return!!c.from&&d.includes(c.from)&&!(c.until&&d.includes(c.until))&&!(c.hidden&&d.includes(c.hidden[0])&&!d.includes(c.hidden[1]))};
const home=c=>{const p=L.POI[c.at];if(!p)return null;const w=L.nearestWalk(p.x,p.z+6);return{x:w[0],z:w[1]}};
const hush=n=>!n||n.dead||n.gone||n.out||n.wnd;
export const initCell=()=>{G.cell={live,stationed,list:CELL}};
export function clearCell(){for(const n of live.values())n.cell=null;live.clear();unDoor()}
const unDoor=()=>{if(!pr)return;pr.dead=true;const i=G.prompts.indexOf(pr);if(i>=0)G.prompts.splice(i,1);pr=null};
export function updateCell(dt){if((t-=dt)>0)return;t=.5;const H=G.heat,F=G.focus;if(G.inside||G.cine||!G.life||!G.spawner?.on){unDoor();return}const P=G.player.vehicle?.pos||G.player.ch.pos,day=G.weather.hour>6.5&&G.weather.hour<23;
  for(const c of CELL){let n=live.get(c.id);if(n&&(n.gone||n.dead)){if(n.dead&&!n.gone)(G.state.cellLost??=[]).includes(c.id)||G.state.cellLost.push(c.id);live.delete(c.id);n=null}
    if(!n){if(G.runner?.m||!day||!stationed(c)||(G.state.cellLost||[]).includes(c.id)||H.lvl>2)continue;const h=home(c);if(!h)continue;const d=di(h,F);if(d>78||d<26||G.nav?.blocked(h.x,h.z)||!G.spawner.unseen({x:h.x,y:L.groundAt(h.x,h.z),z:h.z}))continue;n=G.spawner.make(wearFace?c.id:c.char,{x:h.x,y:L.footAt(h.x,h.z),z:h.z},{state:'life',tint:{cloth:c.tint}});n.amb=true;const nm=c.cover.split(' ');n.who={first:nm[0],last:nm[1]||'',name:'',home:c.district,job:c.job,bold:.9,side:'sympathetic',pace:1.35};n.cell=c;try{wearFace?.(n.ch,c.id,true)}catch(e){G.oops?.(e)}n.life={k:'cell',h,t:rand(4,10)};live.set(c.id,n);continue}
    if(hush(n)||n.rx||G.runner?.m)continue;const d=di(n.ch.pos,P),S=said[c.id]??={t:-99,w:-99,i:Math.random()*3|0};if(G.player.vehicle||d>16)continue;
    const cop=G.npcs.find(m=>m.jay&&!m.dead&&!m.out&&di(m.ch.pos,n.ch.pos)<24&&(m.alert>.35||m.state==='law'));
    // something is wrong: once, without looking at him
    if((H.lvl>0||cop)&&d<9&&G.time-S.w>70){S.w=G.time;n.mute=0;n.speak(c.warn[1]);n.eyes=null}else if(!H.lvl&&d<4.6&&G.time-S.t>85){S.t=G.time;n.mute=0;n.speak(c.pass[S.i++%c.pass.length][1])}
    // he sends them the wrong way
    if(H.lvl>0&&H.lvl<4&&H.lost>4&&G.time>helpT&&d<16){const o=G.npcs.find(m=>m.law?.k==='search'&&!m.dead&&di(m.ch.pos,n.ch.pos)<15);if(o){helpT=G.time+120;n.face=o.ch.pos;n.glance(o.ch.pos,4);n.ch.pose?.('point');const a=Math.atan2(n.ch.pos.x-P.x,n.ch.pos.z-P.z);G.law.sighting({x:n.ch.pos.x+Math.sin(a)*60,y:0,z:n.ch.pos.z+Math.cos(a)*60},{err:12});setTimeout(()=>{if(!hush(n))n.ch.pose?.(null)},2600)}}}
  locals(H,P)}
// ordinary people, by what they think of him in this part of town
function locals(H,P){const gw=G.goodwill?.get?.()||0,p=G.player;
  // the good name belongs to the man in the coat. With his hands or his face seen, nobody opens a door
  if(p.vehicle||p.dead||p.jayGear||H.exposed()||G.law.W.bheem){unDoor();return}
  if(gw>=25){if(H.lvl>0&&H.lvl<5&&H.lost>4&&!G.runner?.m&&G.time>doorT){const D=G.life.doorNear(P,13);if(D&&!pr){const w=G.npcs.find(m=>!m.jay&&!hush(m)&&!m.vehicle&&!m.keep&&di(m.ch.pos,D.out)<14&&!m.fight);if(w){w.mute=0;w.say('goodwill',true);w.glance(P,3)}pr={x:D.out.x,y:L.footAt(D.out.x,D.out.z),z:D.out.z,r:2.3,pri:-3,label:'Go in. Somebody has left it open',off:()=>!pr||pr.dead||G.heat.lvl<1||G.heat.lost<2.5||!!G.player.vehicle,fn:()=>hide(D)};pr.D=D;G.prompts.push(pr)}else if(pr&&di(pr,P)>22)unDoor()}else if(pr&&(H.lvl<1||H.lost<2))unDoor();
    if(!H.lvl&&G.time>gwT){gwT=G.time+rand(45,110);const n=G.npcs.find(m=>m.amb&&!m.jay&&!hush(m)&&!m.rx&&!m.vehicle&&!m.held&&m.life?.k==='route'&&di(m.ch.pos,P)<7);if(n){n.glance(P,2);n.say('goodwill')}else gwT=G.time+4}}
  else{unDoor();if(gw<=-25&&G.time>gwT){gwT=G.time+rand(30,70);const n=G.npcs.find(m=>m.amb&&!m.jay&&!hush(m)&&!m.rx&&!m.vehicle&&!m.held&&!m.mate&&m.life?.k==='route'&&m.who?.side!=='sympathetic'&&di(m.ch.pos,P)<11&&m.canSee(P,12,false));if(!n){gwT=G.time+4;return}const o=G.react?.cop?.(n,45);
      // where he robbed the small shops, people go and tell
      if(o&&!G.runner?.m&&Math.random()<.5+(-25-gw)*.01){n.mute=0;n.say('informer',true);const D=G.law.blank();G.law.note(D,n,.8);G.react.start(n,'tell',{p:{x:P.x,y:P.y,z:P.z},o,why:'crime',D},.4)}else{n.glance(P,3);n.say('badwill')}}}}
async function hide(D){unDoor();doorT=G.time+150;const H=G.heat,p=G.player;G.audio.play('door_open',{pos:D.out,vol:.6});p.busy=2;try{await G.ui?.fade?.(1)}catch{}if(!p.dead&&H.lost>1.5){G.weather.time((G.weather.hour+.6)%24);H.clear();for(const n of[...G.npcs])if(n.heatUnit&&!n.vehicle)n.remove()}p.teleport?.(D.out.x+D.nx*.6,L.footAt(D.out.x,D.out.z)+.05,D.out.z+D.nz*.6,Math.atan2(D.nx,D.nz));G.audio.play('door_close',{pos:D.out,vol:.5});try{await G.ui?.fade?.(0)}catch{}G.ui?.toast?.('They gave you tea and asked nothing')}
