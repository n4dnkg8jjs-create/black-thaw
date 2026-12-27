// What Elias is good at. Four skills from 1 to 10 that grow by being used, and what each of them changes in play.
import {G} from './game.js';import {clamp} from './util.js';
export const DEF={
  charisma:{name:'Charisma',desc:'People like you, believe you and stand up for you.',effect:l=>`Prices ${Math.round((1-price(l))*100)}% lower`},
  deceit:{name:'Deceit',desc:'You lie without looking like it, and remember what you said.',effect:l=>`Lies hold ${(l-1)*7}% better`},
  nerve:{name:'Nerve',desc:'Your voice and hands stay still when it matters.',effect:l=>`Aim ${Math.round((1-steady(l))*100)}% steadier under fire`},
  strength:{name:'Strength',desc:'You hit harder, carry more and hold on longer.',effect:l=>`Blows ${Math.round((punch(l)-1)*100)}% harder`}};
// ---- what he can learn: three branches of six. cost in points, needs = the perk before it ----
const p=(id,name,desc,cost,needs)=>({id,name,desc,cost,needs:needs||null});
export const TREE=[
 {id:'hands',name:'Hands',desc:'Weapons, fists and the poison in your palms.',perks:[p('quickreload','Quick hands','Reloading is 28% faster and weapons come up faster.',1),p('steady','Steady grip','30% less recoil.',2,'quickreload'),p('heavyhands','Heavy hands','Every blow lands 25% harder.',1),p('powder','Blasting school','Grenades, fire bottles and charges reach a fifth further.',2,'heavyhands'),p('palm2','Steadier glands','Your palms recover in 9 seconds.',2),p('palm3','Old training','Your palms recover in 6.5 seconds.',3,'palm2')]},
 {id:'heart',name:'Hearts',desc:'You have two. Look after both.',perks:[p('heart2','Second wind','The second heart beats for 7 seconds and is ready again sooner.',1),p('heart3','Deep beat','It beats for 8.5 seconds, your hands shake half as much afterwards, and every kill gives some of it back.',3,'heart2'),p('sprint2','Winter legs','You run faster and longer.',1),p('lightfoot','Light foot','Stepping aside from a blow is easier: half as much time again.',2,'sprint2'),p('strongback','Strong back','You carry a quarter more, and armour slows you less.',1),p('tough','Thick coat','You take 28% less damage.',3,'strongback')]},
 {id:'face',name:'Faces',desc:'Being somebody else, and nobody in particular.',perks:[p('quiet','Soft soles','Your footsteps make almost no noise.',1),p('blend','One of them','People take longer to wonder about you.',2,'quiet'),p('lightfingers','Light fingers','Locks open in half the time.',1),p('pockets','Other people\'s pockets','You find more on the people you search.',1,'lightfingers'),p('fieldmedic','Field dressing','Bandages and first aid take a little over half the time.',1),p('silvertongue','Silver tongue','People believe you more often, and shops ask 5% less.',3,'blend')]}];
const PERK={};for(const b of TREE)for(const q of b.perks)PERK[q.id]=q;
const KEYS=Object.keys(DEF),MAX=10;
const price=l=>1-.02*(l-1),steady=l=>1-.045*(l-1),calm=l=>1-.04*(l-1),punch=l=>1+.05*(l-1),carry=l=>1+.08*(l-1);
export const need=l=>l>=MAX?Infinity:30+l*22; // practice needed to leave this level
// saves made before skills existed simply start fresh; a loaded save may replace G.state at any time, so it is read every call
const box=()=>{const s=G.state.stats??={};for(const k of KEYS)if(!Array.isArray(s[k])||!(s[k][0]>=1))s[k]=[k==='nerve'||k==='deceit'?3:2,0];return s};
export function initStats(){const S={DEF},own=k=>!!G.state.perks?.includes(k);
  S.get=k=>box()[k]?.[0]??1;
  S.xp=(k,n=1)=>{const s=box()[k];if(!s||!(n>0)||s[0]>=MAX)return false;s[1]+=n;let up=false;while(s[1]>=need(s[0])){s[1]-=need(s[0]);s[0]++;up=true;if(s[0]>=MAX){s[1]=0;break}}if(up){G.ui?.skill?G.ui.skill(k,s[0]):G.ui?.toast?.(`${DEF[k].name} is now ${s[0]}`);G.bus.emit('skill',k,s[0])}return up};
  S.list=()=>KEYS.map(k=>{const[l,x]=box()[k];return{id:k,name:DEF[k].name,desc:DEF[k].desc,lvl:l,max:MAX,xp:x,next:need(l),k:l>=MAX?1:x/need(l),effect:DEF[k].effect(l)}});
  // multipliers for the other systems
  S.price=()=>price(S.get('charisma'))*(own('silvertongue')?.95:1);   // shops: cost * price()
  S.steady=()=>steady(S.get('nerve'));    // spread and sway while people shoot at you
  S.calm=()=>calm(S.get('nerve'))*(own('blend')?.7:1);        // how fast suspicion grows
  S.punch=()=>punch(S.get('strength'))*(own('heavyhands')?1.25:1);   // bare hands and blades
  S.carry=()=>carry(S.get('strength'));   // spare magazines
  // chance for a check: skill 1..10 against difficulty 1..10 plus what people can see
  S.chance=(k,d,m=0)=>clamp(.5+(S.get(k)-d)*.085+m+(own('silvertongue')&&(k==='charisma'||k==='deceit')?.08:0),.05,.95);
  // practice that happens outside conversations
  let hot=0,run=0;S.update=dt=>{if(!G.started||G.cine||G.player?.dead)return;const f=G.heat?.lvl>=2&&G.player.lastHurt<14;hot=f?hot+dt:0;if(hot>12){hot=0;S.xp('nerve',2)}if(G.player.sprinting&&!G.player.vehicle)run+=dt;if(run>45){run=0;S.xp('strength',1)}};
  G.bus.on('npcDead',(n,src,k)=>{if(src!==G.player)return;if(k==='fist'||k==='blade'||k==='ko')S.xp('strength',5)});
  G.bus.on('lost',()=>S.xp('nerve',4));G.bus.on('missionDone',m=>S.xp('nerve',m?.act?6:3));
  // ---- perks. Learned ones and those that came with a mission lie in the same list, G.state.perks ----
  const X=G.perks={tree:TREE,get points(){return G.state.points??=1},has:own,can:id=>{const q=PERK[id];return!!q&&!own(id)&&X.points>=q.cost&&(!q.needs||own(q.needs))},
    buy:id=>{if(!X.can(id))return false;G.state.points-=PERK[id].cost;G.state.perks.push(id);(G.state.bought??=[]).push(id);G.audio?.play?.('ui_skill',{});G.bus.emit('perks');G.bus.emit('inventory');return true},
    add:(n=1)=>{G.state.points=X.points+n;G.bus.emit('perks');return G.state.points}};
  // a job teaches something; if it teaches what he already paid for, the points come back
  G.bus.on('missionDone',m=>{X.add(m?.act?2:1);for(const u of m?.reward?.unlock||[]){const id=u.startsWith('perk:')&&u.slice(5),b=G.state.bought,i=id&&b?b.indexOf(id):-1;if(i>=0){b.splice(i,1);X.add(PERK[id].cost)}}});
  let ups=0;G.bus.on('skill',()=>{if(++ups%2===0)X.add(1)});
  import('../missions/runner.js').then(m=>{for(const k in PERK)m.PERKS[k]??=[PERK[k].name,PERK[k].desc]}).catch(()=>{});
  // everything about him on one page
  S.sheet=()=>{const P=G.player,t=P.stats,s=G.state,w=P.ch.wounds,W={head:'Head',torso:'Chest',arm_l:'Left arm',arm_r:'Right arm',leg_l:'Left leg',leg_r:'Right leg'},hurt=Object.keys(W).filter(k=>w[k]>.12).map(k=>W[k]).join(', ');return[
    {group:'Body',rows:[['Health',`${Math.ceil(P.hp)} of ${P.maxHp}`],['Wounds',hurt||'None'],['Carrying',`${G.inv?.weight?.()??0} of ${G.inv?.max?.()??0} kg`],['Armour',(G.armor?.zones?.()||[]).map(z=>`${z.name} ${Math.round(z.hp/z.max*100)}%`).join(', ')||'None'],['Second heart',`${Math.round((G.sense?.left||0)*10)/10} s`]]},
    {group:'Skills',rows:S.list().map(q=>[q.name,`${q.lvl}, ${q.effect}`])},
    {group:'So far',rows:[['Jobs done',`${s.done.length}`],['On foot',t.dist>1000?`${(t.dist/1000).toFixed(1)} km`:`${Math.round(t.dist)} m`],['Shots fired',`${t.shots}`],['People killed',`${t.kills}`],['By hand',`${t.melts+(t.kicks||0)}`],['Put to sleep',`${t.asleep||0}`]]}]};
  G.bus.on('tool',o=>{if(o.action==='takedown'&&o.lethal===false)G.player.stats.asleep=(G.player.stats.asleep||0)+1});
  G.stats=S;return S}
