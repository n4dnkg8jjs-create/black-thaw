// What his decisions add up to. Everything is worked out from the saved flags, so loading an old save or trying a step again never counts twice.
// G.fate.score() -> number · .log() -> [{id,choice,who,text,w}] in order · .ending() -> 'water' | 'thaw' · .finale(runner) plays the last scene and leaves the city as it then is.
import {G} from '../core/game.js';import {SCENE} from '../../data/scenes.js';import {BARKS} from '../../data/story.js';import {updateRegulars} from './regulars.js';import {BY_ID,MISSIONS} from '../../data/missions/index.js';
// flag: who it was about, and what each answer weighs. The heavy ones are heavy because somebody has to believe him at the end.
export const WEIGHT={
  nils:['Nils',{truth:.5,lie:-.5}],caller:['Pieter',{spare:.5,nils:-.5}],cargo:['The front hospitals',{medicine:1,guns:-.5}],ten:['Ten from the cannery',{stop:1,wait:-1}],seats:['Berta',{old:.5,young:.5,all:1}],vilma:['Vilma',{true:.5,inside:.25,run:-.25}],nordahl:['The sergeant\'s mother',{stand:.25}],
  lindqvist:['Aksel Lindqvist',{signed:1,both:-.25,dead:-.5}],voss30:['Karl Voss',{saved:.5,taken:-.5}],lena30:['Lena',{saved:.5,taken:-.5}],semyon30:['Behind the boiler',{saved:.5,taken:-.5}],
  cold:['Yuri',{yuri:1,file:-.5}],survey:['The Council',{asked:.5,sent:-.5}],marsh:['Paul Ekman',{signed:1,dead:-1}],
  ask:['Johan Ask',{shut:.5,home:.25,open:-1}],valve:['Ivar',{one:.5,drop:.5,four:-1}],powder:['Hanna Weiss',{told:.25}],semyon:['Semyon',{self:.5,none:.25,let:0}],shift:['The night shift',{told:.5,bell:.25,none:-1}],karl:['Karl Voss',{truth:.5,lie:0,fear:-.5}],face:['The man who sold coal',{krall:0,pencil:.25,stranger:-1}],twelve:['Five men in the dome',{all:.5,walk:-.5}],
  picket:['Sofie',{sit:1,break:-.5}],
  headline:['The city',{ledger:.5,water:.5}],ida:['Ida',{ally:1,bought:-.5}],council:['Josef',{defied:.5,faked:0}],sergei:['Sergei',{truth:2,use:-1,shot:-2}],reyes:['Reyes',{truth:2,silence:-1,dead:-3}],air:['Everybody listening',{both:2,theirs:-1,dead:-2}],
  aldridge:['The commander',{tried:1,dead:-1}],drums:['Both banks',{tell:1,stand:-6}]};
// side quests may carry a decision too: {flag:[who,{answer:weight}]}
export const SIDE_WEIGHT={bread:['Johan',{queue:.25,sold:-.25}],rolf:['Rolf',{home:.1,stay:.25}],kaja:['Kaja',{gave:.25,kept:-.1}],broker:['Room six',{names:-.1,ash:.1}],payday:['The night shift',{paid:.4,kept:-.4}],cab:['A couple in the cab',{help:.4,drive:-.4}],double:['Oskar',{boat:.4,hire:-.4}],aune:['Mrs. Aune',{truth:.5,leave:0}]};
const NEED=5;
// Saves from before the story was rewritten: the same missions, other answers.
const OLD={press:{filmed:'speak',destroyed:'out'},reyes:{ally:'truth',gone:'silence'},cold:{anton:'yuri'},ida:{burned:'bought'},marsh_answer:{family:'kessel',work:'no'},ending:{truce:'water',council:'thaw',leave:'thaw'}};
function migrate(st){if(!st||st.fateV===3)return;const f=st.flags??={};for(const k in OLD)if(OLD[k][f[k]])f[k]=OLD[k][f[k]];
  if(f.novak&&!f.air)f.air={confession:'both',statement:'theirs',dead:'dead'}[f.novak];delete f.novak;
  // decisions that did not exist yet, in missions already done: the ordinary answer, and none that closes a road
  const D={survey:'asked',dahl:'nobody',sergei:'truth'},done=st.done||[];for(const m of MISSIONS)if(done.includes(m.id))for(const s of m.steps)if(s.t==='choice'&&!s.options.some(o=>o.id===f[s.flag]))f[s.flag]=D[s.flag]||s.options[0].id;
  if(done.includes('m50')&&!f.ending)f.ending=f.drums==='tell'?'water':'thaw';
  // names that changed
  const A={ruth:'anton',mira:'matvei',jakob:'josef',vera:'valery'};if(st.allies)st.allies=[...new Set(st.allies.map(a=>A[a]||a))];
  if(done.length&&!st.cover)st.cover=[...MISSIONS].reverse().find(m=>done.includes(m.id)&&m.file?.cover)?.file.cover||null;st.fateV=3}
const F=()=>G.state.flags||{};
const score=()=>{const f=F();let n=0;for(const[W]of[[WEIGHT],[SIDE_WEIGHT]])for(const k in W){const v=W[k][1][f[k]];if(v)n+=v}
  // the street remembers as well: people he stood up for, and people he walked past
  const a=G.state.acts||{};let s=0;for(const k in a)s+=a[k]==='stopped'?.25:a[k]==='used'?-.1:-.05;n+=Math.max(-1,Math.min(1.5,s));
  const g=G.state.goodwill;if(g){const v=Object.values(g);n+=Math.max(-1,Math.min(1,v.reduce((x,y)=>x+y,0)/(v.length||1)/30))}return Math.round(n*100)/100};
const log=()=>{const f=F(),o=[];for(const m of MISSIONS)for(const s of m.steps)if(s.t==='choice'&&f[s.flag]!==undefined){const W=WEIGHT[s.flag]||SIDE_WEIGHT[s.flag],q=s.options.find(x=>x.id===f[s.flag]);if(q)o.push({id:s.flag,choice:q.id,who:W?.[0]||'',text:q.label,mission:m.id,w:W?.[1][q.id]||0})}return o};
const ending=()=>{const f=F();return f.drums==='tell'&&f.reyes!=='dead'&&score()>=NEED?'water':'thaw'};
// the city afterwards
export function aftermath(first){const e=F().ending;if(!e)return;const st=G.state;if(first){st.jayHard=e==='water'?0:70;if(G.goodwill?.districts)for(const d of G.goodwill.districts){const v=G.goodwill.get(d);G.goodwill.add(d,e==='water'?Math.max(0,45-v):Math.min(0,-10-v)*.6,e==='water'?'helped':'betrayed')}}
  // and what people say to each other in it
  if(G.aftermath!==e){const B=BARKS.civilian,o=B.idle0??=B.idle;B.idle=[...B[e],...B[e],...o.slice(0,4)]}G.aftermath=e}
async function finale(S){const e=ending(),told=F().drums==='tell',id=e==='water'?'end_water':'end_thaw';F().ending=e;await G.ui.idle?.();
  if(G.scenes?.has(id))await G.scenes.play(id,{told});else{const l=(SCENE[id]?.shots||[]).flatMap(q=>q.lines||[]).filter(q=>!q[2]||(q[2].is===undefined?F()[q[2].flag]:[].concat(q[2].is).includes(F()[q[2].flag])));await G.ui.fade(1);for(const q of l)await G.ui.line(q[0],q[1]);await G.ui.fade(0)}
  aftermath(true);G.weather.lock=false;G.weather.time(e==='water'?'day':'dusk');G.weather.set(e==='water'?'clear':'fog')}
let last=null;
export function initFate(){G.fate={score,log,ending,finale,need:NEED,migrate:()=>migrate(G.state)};
  G.bus.on('decision',(flag,choice)=>{G.state.fate={score:score(),log:log()}});G.bus.on('streetact',()=>{if(G.state.fate)G.state.fate.score=score()})}
export function updateFate(dt){try{updateRegulars(dt)}catch(e){G.oops?.(e)}const st=G.state;if(st!==last||st.fateV!==3){last=st;migrate(st);aftermath(false);st.fate={score:score(),log:log()}}}
