// People he has met who are simply there afterwards: Agnes outside her launderette, Gunnar on the pier. They remember what he did (data/talk.js, REGULARS).
import {G} from '../core/game.js';import {POI,groundAt} from '../world/layout.js';import {navFor} from '../world/nav.js';import {REGULARS} from '../../data/talk.js';import {ok} from './steps.js';import {looks} from './cast.js';
const live=new Map();let t=0,cur=null,talking=false;
// one prompt that follows whoever is within reach
const who=()=>live.get(cur)?.ch.pos||{x:0,y:-999,z:0};
const PR={r:2.4,pri:1,get label(){return'Talk to '+(cur?.name||'')},get x(){return who().x},get y(){return who().y},get z(){return who().z},off:()=>!cur||talking||!!G.runner?.m||G.heat.lvl>1,fn:()=>speak()};
const heard=()=>G.state.heard??={};
const fits=c=>{const f=G.state.flags||{},d=G.state.done||[];return(!c.end||f.ending===c.end)&&(!c.done||d.includes(c.done))&&(!c.not||!d.includes(c.not))&&(!c.flag||ok(c,f))};
const spot=q=>{const p=POI[q.at.poi];if(!p)return null;if(p.door||p.roof)return{x:p.x+(q.at.dx||0),y:p.y,z:p.z+(q.at.dz||0),roof:true};const n=navFor(null);let x=p.x+q.at.dx,z=p.z+q.at.dz;
  for(let r=0;r<7&&n?.blocked(x,z);r+=.7)for(let a=0;a<6.28;a+=.6){const u=p.x+q.at.dx+Math.sin(a)*r,v=p.z+q.at.dz+Math.cos(a)*r;if(!n.blocked(u,v)){x=u;z=v;r=9;break}}return{x,z,y:groundAt(x,z)}};
const next=q=>{const h=heard();for(let i=0;i<q.say.length;i++)if(fits(q.say[i])&&!h[q.id+i])return{l:q.say[i].l,k:q.id+i};return{l:q.else}};
function drop(q){const n=live.get(q);live.delete(q);if(n&&!n.gone&&!n.dead){n.keep=false;n.scripted=false;n.remove()}}
export function updateRegulars(dt){const pl=G.player;if(!pl||(t-=dt)>0)return;t=.4;const P=(pl.vehicle||pl.ch).pos||pl.ch.pos,busy=!!G.runner?.m||!!G.scenes?.on,hour=G.weather?.hour??12,st=G.state;
  for(const q of REGULARS){let n=live.get(q);const p=q.p??=spot(q);if(!p)continue;if(n&&(n.dead||n.gone)){if(n.dead)(st.lost??={})[q.id]=true;live.delete(q);n=null}
    const d=Math.hypot(P.x-p.x,P.z-p.z),want=!busy&&!G.inside&&st.done.includes(q.after)&&!st.lost?.[q.id]&&(!q.if||fits(q.if))&&hour>5.5&&hour<22.5&&G.heat.lvl<2;
    // they come and go while nobody is looking at the spot: far enough off, never in front of him
    if(!n&&want&&d<70&&(d>34||p.roof&&d>12)){n=G.spawner.make(q.char,p,{state:'hold',weapon:null,hostile:false,brave:true,...looks(q.name,q.char)});n.nm=q.name;n.keep=true;n.jayTalk=true;n.scripted=true;if(p.roof)n.flY=p.y;live.set(q,n)}
    else if(n&&(d>95||G.inside||(!want&&d>30)))drop(q);
    else if(n&&d<6)n.look=pl.ch.pos}
  let b=null,bd=2.4;if(!busy&&!pl.vehicle&&!G.talk?.on)for(const[q,n]of live){const d=n.ch.pos.distanceTo(pl.ch.pos);if(d<bd){bd=d;b=q}}
  if(!talking)cur=b;if(G.prompts&&!G.prompts.includes(PR))G.prompts.push(PR)}
async function speak(){const q=cur,n=live.get(q);if(!n||talking)return;talking=true;try{const s=next(q),r=await(G.talk?.open?G.talk.open({npc:n,who:q.name,lines:s.l}):(async()=>{for(const l of s.l)await G.ui.line(l[0],l[1]);return true})());if(r!==undefined&&s.k)heard()[s.k]=true}finally{talking=false}}
export const regulars=live;
