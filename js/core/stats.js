// What Elias is good at. Four skills from 1 to 10 that grow by being used, and what each of them changes in play.
import {G} from './game.js';import {clamp} from './util.js';
export const DEF={
  charisma:{name:'Charisma',desc:'People like you, believe you and stand up for you.',effect:l=>`Prices ${Math.round((1-price(l))*100)}% lower`},
  deceit:{name:'Deceit',desc:'You lie without looking like it, and remember what you said.',effect:l=>`Lies hold ${(l-1)*7}% better`},
  nerve:{name:'Nerve',desc:'Your voice and hands stay still when it matters.',effect:l=>`Aim ${Math.round((1-steady(l))*100)}% steadier under fire`},
  strength:{name:'Strength',desc:'You hit harder, carry more and hold on longer.',effect:l=>`Blows ${Math.round((punch(l)-1)*100)}% harder`}};
const KEYS=Object.keys(DEF),MAX=10;
const price=l=>1-.02*(l-1),steady=l=>1-.045*(l-1),calm=l=>1-.04*(l-1),punch=l=>1+.05*(l-1),carry=l=>1+.08*(l-1);
export const need=l=>l>=MAX?Infinity:30+l*22; // practice needed to leave this level
// saves made before skills existed simply start fresh; a loaded save may replace G.state at any time, so it is read every call
const box=()=>{const s=G.state.stats??={};for(const k of KEYS)if(!Array.isArray(s[k])||!(s[k][0]>=1))s[k]=[k==='nerve'||k==='deceit'?3:2,0];return s};
export function initStats(){const S={DEF};
  S.get=k=>box()[k]?.[0]??1;
  S.xp=(k,n=1)=>{const s=box()[k];if(!s||!(n>0)||s[0]>=MAX)return false;s[1]+=n;let up=false;while(s[1]>=need(s[0])){s[1]-=need(s[0]);s[0]++;up=true;if(s[0]>=MAX){s[1]=0;break}}if(up){G.ui?.skill?G.ui.skill(k,s[0]):G.ui?.toast?.(`${DEF[k].name} is now ${s[0]}`);G.bus.emit('skill',k,s[0])}return up};
  S.list=()=>KEYS.map(k=>{const[l,x]=box()[k];return{id:k,name:DEF[k].name,desc:DEF[k].desc,lvl:l,max:MAX,xp:x,next:need(l),k:l>=MAX?1:x/need(l),effect:DEF[k].effect(l)}});
  // multipliers for the other systems
  S.price=()=>price(S.get('charisma'));   // shops: cost * price()
  S.steady=()=>steady(S.get('nerve'));    // spread and sway while people shoot at you
  S.calm=()=>calm(S.get('nerve'));        // how fast suspicion grows
  S.punch=()=>punch(S.get('strength'));   // bare hands and blades
  S.carry=()=>carry(S.get('strength'));   // spare magazines
  // chance for a check: skill 1..10 against difficulty 1..10 plus what people can see
  S.chance=(k,d,m=0)=>clamp(.5+(S.get(k)-d)*.085+m,.05,.95);
  // practice that happens outside conversations
  let hot=0,run=0;S.update=dt=>{if(!G.started||G.cine||G.player?.dead)return;const f=G.heat?.lvl>=2&&G.player.lastHurt<14;hot=f?hot+dt:0;if(hot>12){hot=0;S.xp('nerve',2)}if(G.player.sprinting&&!G.player.vehicle)run+=dt;if(run>45){run=0;S.xp('strength',1)}};
  G.bus.on('npcDead',(n,src,k)=>{if(src!==G.player)return;if(k==='fist'||k==='blade'||k==='ko')S.xp('strength',5)});
  G.bus.on('lost',()=>S.xp('nerve',4));G.bus.on('missionDone',m=>S.xp('nerve',m?.act?6:3));
  G.stats=S;return S}
