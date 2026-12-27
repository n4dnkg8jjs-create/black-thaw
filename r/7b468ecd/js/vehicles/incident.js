// A small accident now and then: on the snow somebody does not stop in time and slides into the car in front. Both get out, one shouts, one has hurt
// himself, somebody telephones. Never on top of a mission, a chase or a scene, never twice within some minutes; the road is clear again soon after (jam.js).
import {G} from '../core/game.js';import {rand,pick} from '../core/util.js';import {crossingAt} from './crossing.js';import {bail,crewOf} from './crew.js';
const hy=Math.hypot,di=(a,b)=>hy(a.x-b.x,a.z-b.z),spd=v=>hy(v.lv.x,v.lv.z);let next=0,t=0,J=null;const stats={made:0,tried:0,hurt:0};
const quiet=()=>G.started&&!G.inside&&!G.cine&&!G.player?.dead&&!(G.heat.lvl>0)&&(G.runner?.free?.(120)??true)&&!G.runner?.m&&!G.convoy&&!(G.time-(G.react?.loud??-99)<40)&&!G.ambulance?.jobs.length&&!G.ev?.on;
const plain=v=>v.auto&&v.traffic&&!v.d.jay&&!v.d.bike&&!v.keep&&!v.unit&&!v.out&&!v.dead&&!v.siren&&!v.convoy&&v.driver?.roam&&v.d.mass<3500&&v.d.s[2]<2.9;
// a pair: b stands or crawls, a comes up behind him in the same lane
function pair(){const F=G.focus,l=[];for(const a of G.vehicles){if(!plain(a)||spd(a)<4.5)continue;const b=a.driver.by;if(!b?.driver||!plain(b)||spd(b)>2||a.driver.lead>2)continue;const f=a.fwd(),g=b.fwd();if(f.x*g.x+f.z*g.z<.93)continue;const D=di(a.pos,b.pos),d=di(b.pos,F);if(D<9||D>26||d<16||d>72||crossingAt(b.pos.x,b.pos.z,1)||crossingAt(a.pos.x,a.pos.z,0))continue;if(Math.abs((b.pos.x-a.pos.x)*f.z-(b.pos.z-a.pos.z)*f.x)>.6)continue;if(G.npcs.some(n=>!n.vehicle&&!n.dead&&(di(n.ch.pos,b.pos)<4.5||di(n.ch.pos,a.pos)<4)))continue;l.push([a,b])}return l.length?pick(l):null}
export function crash(p=pair()){if(J||!p)return false;const[a,b]=p,d=a.driver;stats.tried++;crewOf(a);crewOf(b);J={a,b,t:0,max:d.max};d.ram=true;d.max=Math.min(6.2,Math.max(5,spd(a)));G.audio.play('tyre_skid',{pos:a.pos,vol:.7});return true}
const free=()=>{const{a,max}=J,d=a.driver;if(d){d.ram=false;d.max=max}};
export function updateIncident(dt){if(!next)next=G.time+rand(200,420);
  if(J){const{a,b}=J;J.t+=dt;if(a.gone||b.gone||a.dead||a.vehicle||a.occ[0]===G.player||b.occ[0]===G.player){if(!a.gone)free();J=null;return}
    if(!J.hit){const f=a.fwd(),gap=(b.pos.x-a.pos.x)*f.x+(b.pos.z-a.pos.z)*f.z-a.d.s[2]-b.d.s[2];if(gap<.12){J.hit=J.t;free();stats.made++;G.bus.emit('accident',a,b)}else if(J.t>6||spd(b)>4.5){free();J=null;next=G.time+40}return}
    // a moment of silence, then the doors
    if(!J.o&&J.t>J.hit+1.1){J.o=1;const A=J.A=a.occ[0],B=J.B=b.occ[0];if(!a.out)bail(a,'shout',b.pos);if(!b.out)bail(b,'shout',a.pos);if(B)J.sh=G.time+3.4}
    if(J.sh&&G.time>J.sh){J.sh=0;const n=J.B;if(n&&!n.vehicle&&!n.dead){n.mute=0;n.say?.('bump',true)}}
    // the one who drove in has hit the wheel: he stands for a while, then has to sit down in the road beside his car
    if(!J.w&&J.t>J.hit+7){J.w=1;const n=J.A;if(n&&!n.vehicle&&!n.hop&&!n.dead&&!n.wnd&&Math.random()<.6&&G.wounded){stats.hurt++;n.hp=n.maxHp*.6;G.wounded.down(n,{zone:'arm_l'});if(n.wnd){n.wnd.dur=170;n.wnd.crawl=0;n.wnd.mode='-'}J.call=G.time+rand(5,9)}else{J=null;next=G.time+rand(330,640)}return}
    // somebody rings: whoever stands nearest with nothing to do
    if(J.call&&G.time>J.call){J.call=0;const n=J.A;if(n?.wnd){let m=J.B;if(!m||m.vehicle||m.gone||m.dead||m.wnd)m=G.npcs.filter(q=>q.amb&&!q.jay&&!q.vehicle&&!q.dead&&!q.wnd&&q!==n&&!q.rx&&!q.medic).sort((p,q)=>di(p.ch.pos,n.ch.pos)-di(q.ch.pos,n.ch.pos))[0];if(m&&di(m.ch.pos,n.ch.pos)<30){m.ch.play?.('Idle_TalkingPhone_Loop',{loop:true,fade:.25});setTimeout(()=>!m.gone&&!m.dead&&m.ch.stop?.(.3),5200)}G.wounded.call(n)}J=null;next=G.time+rand(330,640)}
    if(J&&J.t>60){J=null;next=G.time+rand(330,640)}return}
  if((t-=dt)>0)return;t=.4;if(G.time<next||!quiet())return;const p=pair();if(p)crash(p)}
export const initIncident=()=>{J=null;next=0;G.incident={crash,stats,get now(){return J},soon(s=0){next=G.time+s}}};
