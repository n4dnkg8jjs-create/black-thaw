// Conversations: two people step up to each other, the camera cuts between them, and what you say can go wrong.
// G.talk.open() plays lines and offers choices; G.talk.question() is being stopped and asked things by the police.
import {G} from '../core/game.js';import {Rig,Pair,V,head,face,keyLight,act,gesture,lookAt,turn,clamp,damp,dampAngle,wrapPi} from './cine.js';import {THREADS,COMMON,SILENCE,CONTRA,VERDICT,STREET,KNOW,LEARNED,COUNTER} from '../../data/talk.js';
const pick=a=>a[Math.random()*a.length|0];
let C=null; // the conversation that is running
const S={on:false};
// ---------- words on screen: the UI lane draws them; without it the ordinary subtitles and choice box do ----------
const view=o=>G.ui.talk?G.ui.talk(o):{line:(w,t)=>G.ui.line(w,t),choices:async(l,q={})=>{const r=await G.ui.choice(q.prompt||'',l.filter(c=>!c.disabled).map(c=>({id:c.id,label:c.label+(c.skill?`  (${c.skill[0].toUpperCase()+c.skill.slice(1)}, ${c.word||word(c.chance)})`:'')})));return l.find(c=>c.id===r?.id)||null},result:async()=>{},role(){},meter(){},close(){}};
const word=k=>k>=.85?'almost certain':k>=.65?'likely':k>=.45?'even':k>=.25?'unlikely':'slim';
// ---------- one conversation ----------
const ROLE={police:'City police',trooper:'J.A.Y. trooper',officer:'J.A.Y. officer',heavy:'J.A.Y. armoured section',worker:'Worker'};
const nameOf=(n,who)=>who&&!/^(Officer|Citizen)$/.test(who)?who:n.jay?n.kind==='trooper'||n.kind==='heavy'?'Trooper':'Officer':'Passer-by';
function begin(n,o){const pl=G.player,P=pl.ch,N=n.ch;
  if(C&&C.n===n&&!C.dead){clearTimeout(C.end);C.end=0;return C}
  if(C)finish(true);
  const seated=/^Sitting|^sit/i.test(N.full?.name||'')||N.seated,c=C={n,seated,rig:new Rig(),t:0,step:1.3,last:null,cuts:0,hold:{state:n.state,look:n.look,scripted:n.scripted,path:n.path,mute:n.mute},v:null,fov0:G.camera.fov,o,talkT:0};
  if(pl.cur){pl.cancelReload();pl.equip('hands')}pl.crouching=false;S.on=true;S.npc=S.n=n;G.cine=true;for(const q of[P,N])try{face(q)?.hi?.(true)}catch{}n.scripted=true;n.talking=true;n.state='hold';n.path=null;n.mute=9;n.look=P.pos;n.face=P.pos;N.vel.set(0,0,0);if(!seated&&N.full&&!N.full.soft&&!N.dead)N.stop?.(.3);
  // off the street grid (the crash site, a bus shelter) the walk map calls every spot blocked: there only solid things count
  const map=G.inside?G.inside.nav:G.nav,barred=(x,z)=>!!map?.blocked?.(x,z)&&!map.blocked(N.pos.x,N.pos.z)&&!map.blocked(P.pos.x,P.pos.z);
  // stand at arm's length and a bit: too close or too far looks wrong in a two-shot
  // coming from across the yard, or standing in each other: the first cut hides the last steps
  const apart=Math.hypot(P.pos.x-N.pos.x,P.pos.z-N.pos.z);if(!seated&&(apart>3.2||apart<.75)&&!pl.vehicle){const a0=Math.atan2(P.pos.x-N.pos.x,P.pos.z-N.pos.z);for(const q of[0,.5,-.5,1,-1,1.6,-1.6,2.4,-2.4,3.1]){const x=N.pos.x+Math.sin(a0+q)*1.5,z=N.pos.z+Math.cos(a0+q)*1.5;if(barred(x,z)||G.phys.sphere({x:N.pos.x,y:N.pos.y+1.1,z:N.pos.z},{x:Math.sin(a0+q),y:0,z:Math.cos(a0+q)},1.5,.24)<1.45)continue;pl.teleport(x,N.pos.y+.03,z,a0+q+Math.PI);break}}
  const dx=P.pos.x-N.pos.x,dz=P.pos.z-N.pos.z,d=Math.hypot(dx,dz)||1,ux=d>.05?dx/d:Math.sin(N.yaw),uz=d>.05?dz/d:Math.cos(N.yaw),want=seated?1.45:1.32,to={x:N.pos.x+ux*want,z:N.pos.z+uz*want};
  c.to=Math.abs(d-want)>.1&&!barred(to.x,to.z)&&G.phys.sphere({x:P.pos.x,y:P.pos.y+1,z:P.pos.z},{x:(to.x-P.pos.x)/Math.abs(d-want),y:0,z:(to.z-P.pos.z)/Math.abs(d-want)},Math.abs(d-want),.24)>=Math.abs(d-want)-.05?to:null;
  c.stand=()=>{c.pair=new Pair(P,N);keyOff();c.key=keyLight(c.pair.key(),{})};c.stand();
  c.v=view({npc:n,who:c.who=o.who&&!/^(Officer|Citizen)$/.test(o.who)?o.who:nameOf(n),role:o.role??(n.jay?ROLE[n.kind]:undefined),police:!!n.jay});
  shot('b',o.camera||(o.quick?'ots':'two'));face(N)?.mood?.(o.mood||'calm');G.bus.emit('talk',n,true);return c}
// let the hands come down again
const TALK=/^(talk[1-4]|talk_angry|Idle_Talking_Loop)$/;
// the little habits of people who stand about (stretching, hugging themselves, stamping) tilt them far out of the picture
const calm=ch=>{if(ch.idl)ch.idl.t=1e3;ch.idT=3};
// some of the filmed talk drops the head right onto a shoulder. In a close-up that reads as a broken neck: a little tilt stays, the rest is taken out
const FW=V(),level=(ch,w)=>{if(ch.dead)return;const m=ch.b.Head.matrixWorld.elements,s=(m[4]*Math.cos(ch.yaw)-m[6]*Math.sin(ch.yaw))/Math.hypot(m[4],m[5],m[6]),r=Math.asin(clamp(s,-1,1)),x=(Math.abs(r)-.14)*.85*w;if(x<.01)return;const a=x*Math.sign(r);FW.set(Math.sin(ch.yaw),0,Math.cos(ch.yaw));turn(ch,'neck_01',FW,a*.5);turn(ch,'Head',FW,a*.5);ch.root.updateMatrixWorld(true)};
// and some of it throws the arms up to the edges of a close picture: while they only talk, elbows stay below the chest and hands below the shoulders
const PA=V(),PB=V(),PC=V(),AX=V(),DN=V(0,-1,0),small=ch=>{if(!TALK.test(ch.full?.name||'')||ch.full.name==='talk_angry'||!ch.b)return;for(const s of['l','r']){const u=ch.b['upperarm_'+s],e=ch.b['lowerarm_'+s],h=ch.b['hand_'+s];if(!u||!e||!h)continue;PA.setFromMatrixPosition(u.matrixWorld);PB.setFromMatrixPosition(e.matrixWorld);PC.subVectors(PB,PA).normalize();let x=Math.asin(clamp(PC.y,-1,1))+.85;if(x>0){turn(ch,'upperarm_'+s,AX.crossVectors(PC,DN).normalize(),x*.9);ch.root.updateMatrixWorld(true);PB.setFromMatrixPosition(e.matrixWorld)}PC.setFromMatrixPosition(h.matrixWorld);const L=PC.distanceTo(PB)||.25,top=Math.asin(clamp((PA.y-.10-PB.y)/L,-1,1));PC.sub(PB).normalize();x=Math.asin(clamp(PC.y,-1,1))-top;if(x>0){turn(ch,'lowerarm_'+s,AX.crossVectors(PC,DN).normalize(),x*.9);ch.root.updateMatrixWorld(true)}}};
const quiet=(ch,f=.45)=>{if(ch.ges&&ch.drop)ch.drop(ch.ges,.35);if(TALK.test(ch.full?.name||''))ch.stop(f)};
// standing people talk with the whole body: the arms alone, on hips that stay still, make them lean
const chat=(ch,g,sit)=>{if(!sit&&/^talk([1-4]|_angry)$/.test(g)&&ch.pose&&ch.has?.(g)&&(!ch.full||ch.full.soft||TALK.test(ch.full.name))){if(ch.ges&&ch.drop)ch.drop(ch.ges,.3);if(ch.pose(g,{upper:false,loop:true,fade:.45,at:Math.random()*3})&&ch.full)ch.full.soft=true}else gesture(ch,g,{k:.8},sit?null:'Idle_Talking_Loop')};
const keyOff=()=>{C?.key?.off();if(C)C.key=null};
// cut to somebody. w: 'a' Elias, 'b' the other
function shot(w,kind,push=0,side=0){const c=C;if(!c)return;const f=c.pair.view(w,kind),ch=w==='a'?c.pair.a:c.pair.b,off=f.l.clone().sub(head(ch,V()));if(side){const r=V().subVectors(f.l,f.p).cross(V(0,1,0)).normalize().multiplyScalar(side);off.add(r);f.l.add(r)}const to=push?f.p.clone().lerp(f.l,push):null;const z=f.fov*(kind==='two'?1:.86);c.rig.cut({p:f.p,l:f.l,fov:z,to:to?{p:to,fov:z-1.5}:null,time:9,track:kind==='two'?null:v=>head(ch,v).add(off),anchor:kind==='ots'?v=>head(w==='a'?c.pair.b:c.pair.a,v):null,hand:kind==='two'?.7:1});S.now=c.now=w+kind;c.cut=0;c.cuts++}
// which body does what while a line is spoken
const GES=[[/^(no|never|nothing|none)\b/i,'shake_head'],[/^(yes|all right|good|fine|agreed)\b/i,'nod'],[/!/,'talk_angry'],[/\b(please|sorry|god|christ)\b/i,'talk_plead'],[/\b(there|over there|that way|look)\b/i,'explain'],[/\b(i|me|my|we|our)\b.*\b(know|think|mean|swear|promise|want|lost|loved)\b/i,'hand_chest'],[/\b(maybe|perhaps|suppose|i think|let me)\b/i,'think'],[/\?$/,'ask']];
// where a line may be cut: the end of a sentence near the middle, never in the middle of a thought
const breath=(t,d)=>{let b=0,q=1;for(const m of t.matchAll(/[.?!,:;]\s/g)){const f=(m.index+1)/t.length,w=Math.abs(f-.55)+(/[,:;]/.test(m[0])?.18:0);if(f>.3&&f<.82&&w<q){q=w;b=f}}return b?b*d+.08:0}
function speak(who,text,sec){const c=C,me=who==='Elias',ch=me?c.pair.a:c.pair.b,ot=me?c.pair.b:c.pair.a;c.speak=ch;c.talkT=sec;const n=c.n;let g=(GES.find(q=>q[0].test(text))||[])[1]||pick(['talk1','talk2','talk3','talk4','explain'].filter(x=>x!==c.lg));if(g==='ask')g=pick(['shrug','talk1','explain']);c.lg=g;if(!c.lockPose||me)chat(ch,g,c.seated&&!me);quiet(ot);c.ear={ch:ot,t:sec*(.45+Math.random()*.4),q:/\?\s*$/.test(text)};const lv=()=>G.voice?.level?.(me?'Elias':n)||0;face(ch)?.say?.(G.voice?.has||sec?sec:lv);return n}
const secs=t=>1.1+t.length*.052;
async function lines(l){const c=C;for(let i=0;i<(l||[]).length;i++){if(!c||C!==c||c.dead)return false;const[w,t]=l[i],me=w==='Elias',k=me?'a':'b',radio=!me&&c.o.radio?.includes(w);
    const v=G.voice?.line?.(w,t,{npc:me?null:c.n,pos:(me?c.pair.a:c.pair.b).pos,radio})||0,d=Math.max(v,v?0:secs(t));
    // vary the frame: open wide, then over the shoulder, close in when it matters
    const prev=c.last;c.last=w;const kind=c.cuts<2&&c.t<1.2?null:prev===w?(c.now?.endsWith('cu')?'ots':'cu'):i===l.length-1&&t.length<44?'cu':'ots';if(kind)shot(k,kind,.05);
    speak(w,t,d);const long=d>3.4&&kind==='ots'?breath(t,d):0;c.late=long&&d-long>1.1?{t:long,f:()=>shot(k==='a'?'b':'a','cu',.03),b:Math.min(1.7,(d-long)*.6),g:()=>shot(k,'cu',.03)}:null;
    if(kind===null)c.late={t:1.5,f:()=>shot(k,'ots',.05)};
    await c.v.line(/^(Officer|Citizen)$/.test(w)?c.who:w,t,{sec:v||undefined});c.late=null}
  return C===c&&!c.dead}
async function choose(l,q){const c=C;if(!c)return;shot('b','cu',.07,.15);c.speak=null;quiet(c.pair.a);quiet(c.pair.b);const r=await c.v.choices(l,q);return C===c&&!c.dead?r:undefined}
function release(){const c=C;if(!c||c.end)return;c.end=setTimeout(()=>{if(C===c)finish()},260)} // a short grace so the next question carries on in the same frame
function finish(){const c=C;if(!c)return;clearTimeout(c.end);keyOff();C=null;if(c.tense)G.audio.mood?.(null);c.dead=true;const n=c.n,h=c.hold,pl=G.player;try{c.v?.close?.()}catch{}n.talking=false;n.scripted=h.scripted;n.mute=0;if(n.state==='hold'&&!n.dead){n.state=h.state;n.look=h.look;n.path=h.path}lookAt(n.ch,null);lookAt(pl.ch,null);if(n.ch.full?.name==='Idle_Talking_Loop'||n.ch.full?.soft)n.ch.stop(.5);if(pl.ch.full&&!pl.dead)pl.ch.stop(.35);quiet(n.ch);quiet(pl.ch);
  for(const q of[n.ch,pl.ch])try{face(q)?.hi?.(false)}catch{}G.engine.dof=null;S.on=false;S.npc=S.n=null;G.cine=!!G.scenes?.on;if(!G.cine){G.cineCam=null;pl.cy=pl.ch.yaw;pl.cp=-.08;pl.snap=true;pl.fov=62;G.camera.fov=62;G.camera.up.set(0,1,0);G.camera.updateProjectionMatrix()}G.bus.emit('talk',n,false)}
// ---------- public ----------
S.open=async(o={})=>{const n=o.npc;if(!n||n.dead||G.player.dead)return null;const c=begin(n,o);let r=null;try{if(o.lines?.length){if(!await lines(o.lines))return undefined;r=true}if(o.options?.length){const l=o.options.map(x=>({...x,label:x.label??x.l??x.text}));r=await choose(l,{prompt:o.prompt,time:o.time});if(r){r=o.options.find(x=>x.id===r.id)||r;if(r.say)await lines(r.say)}}}finally{if(C===c&&!o.keep)release()}return r};
S.close=()=>finish();S.lines=lines;
// ---------- standing up to questions ----------
const mem={f:{},face:null,out:null},used=[];let burnt=-1e9;
const know=()=>G.state.know??={};
S.learn=k=>{if(!KNOW[k]||know()[k])return false;know()[k]=true;G.ui.toast?.(KNOW[k]+'. '+LEARNED);G.audio.play('ui_objective',{vol:.35});G.bus.emit('learned',k);return true};S.KNOW=KNOW;
// what an officer can see from where he stands
const context=()=>{const p=G.player,M=G.mask,h=G.weather?.hour??12,cond=p.masked?(M?.value?M.value(1):1):0,blood=G.player.blood||0;return{cond,blood,torn:p.masked&&(M?.cond??1)<.62,night:h<6||h>20.5,burnt:G.time-burnt<240,heat:G.heat?.lvl||0,out:p.outfit}};
const fits=(q,x,n)=>{if(!q)return true;const s=G.state,F=G.state.flags||{};return!(q.know&&!know()[q.know]||q.ally&&!s.allies?.includes(q.ally)||q.done&&!s.done?.includes(q.done)||q.out&&x.out!==q.out||q.torn&&!x.torn||q.blood&&x.blood<.22||q.burnt&&!x.burnt||q.night&&!x.night||q.fact&&!mem.f[q.fact]||q.sympathetic&&!sympathy()||q.flag&&!F[q.flag])};
const sympathy=()=>G.npcs.some(n=>n.amb&&!n.jay&&!n.dead&&n.d<12&&G.life?.who?.(n)?.side==='sympathetic');
const fresh=()=>{const p=G.player,f=G.mask?.face||'own';if(mem.face!==f||mem.out!==p.outfitId){mem.f={};mem.face=f;mem.out=p.outfitId;mem.trust=null}for(const k in mem.f)if(G.time-mem.f[k].t>900)delete mem.f[k]};
const clash=a=>{for(const k in a.fact||{})if(mem.f[k]&&mem.f[k].v!==a.fact[k])return k;return null};
const agrees=a=>Object.keys(a.fact||{}).some(k=>mem.f[k]?.v===a.fact[k]);
// how likely an answer is to work, from skill, looks and what has been said already
function chance(a,x){let m=-(x.match||0)*.3+(a.m||0)+(x.heat?.05:.16)+(x.cond-.8)*.5-x.blood*.22-x.heat*.035+(a.plus&&a.plus.out===x.out?.18:0)+(mem.trust-.5)*.3;if(clash(a))m-=.45;else if(agrees(a))m+=.1;return G.stats.chance(a.skill,a.d,m)}
const pose=(ch,name,fb)=>act(ch,name,{fade:.35},fb);
async function ask(n,stage,x){ // one question and its answer: true, false, or an ending
  const pool=THREADS.filter(t=>t.stage===stage&&!t.off&&fits(t.if,x,n)),rare=pool.filter(t=>t.if&&!t.if.night);let t=pick((rare.length&&!used.includes(rare[0].id)?rare:pool.filter(t=>!used.includes(t.id))).concat())||pick(pool);if(!t)return true;used.push(t.id);if(used.length>7)used.shift();
  const c=C;if(stage==='papers'){pose(c.pair.a,'papers_give');pose(n.ch,'papers_read');c.lockPose=true}else if(stage==='face'){pose(n.ch,'hands_back');c.lockPose=true}else if(stage==='swab'){pose(n.ch,'swab');c.lockPose=true}else c.lockPose=false;
  if(!await lines(pick(t.ask)))return'gone';
  let l=t.a.filter(a=>fits(a.if,x,n));const sp=l.filter(a=>a.if),end=l.filter(a=>a.end),nor=l.filter(a=>!a.if&&!a.end);l=[...sp,...nor].slice(0,4-Math.min(1,end.length)).concat(end.slice(0,1));for(const a of COMMON)if(l.length<4&&!l.some(b=>b.cost&&a.cost||b.end&&a.end)&&a.not!==stage)l.push(a);
  const opts=l.map(a=>{const k=a.end?null:chance(a,x),b=clash(a);return{id:a.id,label:a.l,skill:a.end?undefined:a.skill,chance:k??undefined,word:b?'not what you said before':undefined,cost:a.cost||undefined,disabled:a.cost&&(G.state.cash||0)<a.cost?'Not enough money':undefined}});
  c.v.meter?.(mem.trust,'He believes you');face(n.ch)?.mood?.('calm');const r=await choose(opts,{time:16});if(r===undefined)return'gone';
  if(!r){mem.trust-=.2;G.stats.xp('nerve',1);if(!await lines(pick(SILENCE)))return'gone';return false}
  const a=l.find(q=>q.id===r.id);if(a.end)return a.end;
  const k=chance(a,x),bad=clash(a);let ok=Math.random()<k;if(!await lines(a.say))return'gone';
  if(bad&&!ok){mem.trust-=.34;G.stats.xp('deceit',1);face(n.ch)?.mood?.('angry');if(!await lines(CONTRA[bad]||CONTRA.any))return'gone';c.v.result?.({ok:false,skill:a.skill});return false}
  for(const f in a.fact||{})if(!mem.f[f])mem.f[f]={v:a.fact[f],t:G.time};
  if(ok&&a.cost)G.state.cash-=a.cost;mem.trust=clamp(mem.trust+(ok?.24:-.24)*(a.w||1),0,1);const xp=ok?4+a.d:2;G.stats.xp(a.skill,xp);face(n.ch)?.mood?.(ok?'calm':'angry');c.v.meter?.(mem.trust,'He believes you');
  c.lastT=ok?a.ok.map(l=>l[1]).join(' '):'';if(!await lines(ok?a.ok:a.no))return'gone';await c.v.result?.({ok,skill:a.skill,xp});return ok}
// stage: stop, papers, face, gloves, swab, witness. Resolves to pass, doubt, caught, run or attack.
S.question=async(n,{stage='stop',desc=null,match=0,rounds,last=false}={})=>{const p=G.player;if(!n||n.dead||p.dead||p.vehicle)return'doubt';fresh();const x=context();x.match=match;
  if(mem.trust==null||G.time-(mem.t||0)>240)mem.trust=clamp(.52+(x.cond-.8)*.4-x.blood*.15-x.heat*.04-(desc?.conf||0)*.18+(x.out==='jay'?.15:0)+(G.stats.get('charisma')-2)*.02,.12,.85);mem.t=G.time;
  const c=begin(n,{quick:true});c.tense=true;G.audio.mood?.('question');let res='doubt';try{
    const max=rounds||(stage==='papers'||stage==='witness'?2:1);let ok=false;for(let i=0;i<max;i++){const r=await ask(n,stage,x);if(r==='gone'||C!==c){res='doubt';return res}if(r==='run'||r==='attack'){res=r;lines(VERDICT[r][0]);return res}
        if(r==='show'){await lines(pick(VERDICT.comply));p.setGloves(false);pose(p.ch,'palm_show');shot('a','cu');await wait(1.1);res='caught';return res}
        ok=r;if(ok)break;if(!ok&&mem.trust<.3)break}
    res=ok?'pass':!ok&&(mem.trust<.26||stage==='swab')?'caught':'doubt';
    /* a bad first answer or bad papers only make him look closer: he says he is not done, not that you are under arrest */if(!(ok&&/\b(go|off you|on your way|walking|move|get lost|never mind|run|fair enough|step back|round by the back)\b/i.test(c.lastT||'')))await lines(pick(VERDICT[res==='caught'&&(stage==='stop'||stage==='papers')?'doubt':res]));if(res==='pass'){G.stats.xp('charisma',2);mem.trust=Math.max(mem.trust,.5)}return res}
  finally{mem.t=G.time;if(C===c){c.lockPose=false;res==='run'||res==='attack'?finish():release()}}};
const wait=s=>new Promise(r=>{const t=G.time+s,f=()=>G.time>=t||!C?r():setTimeout(f,30);f()});
// ---------- a word with somebody in the street ----------
const heading=n=>{const o=G.npcs.filter(o=>o.jay&&!o.dead&&!o.vehicle).sort((a,b)=>a.d-b.d)[0];if(!o||o.d>70)return'none';if(o.d<16)return'close';const p=G.player.ch.pos,dx=o.ch.pos.x-p.x,dz=o.ch.pos.z-p.z;return Math.abs(dx)>Math.abs(dz)?dx>0?'e':'w':dz>0?'s':'n'};
S.street=async n=>{const I=G.life?.who?.(n)||{side:'neutral'},side=I.side||'neutral',Q=STREET;let rum=Q.rumour.filter(r=>!know()[r.know]);n.asked??=new Set();const c=begin(n,{who:I.first?`${I.first} ${I.last}`:undefined,role:I.job?I.job.replace(/^an? /,'').replace(/^./,q=>q.toUpperCase()):undefined,quick:true,camera:'ots'});
  try{if(!await lines(pick(Q.greet[side])))return;for(let i=0;i<3;i++){const x=context(),l=[];if(!n.asked.has('ask'))l.push({id:'ask',label:Q.ask.l,skill:'charisma',chance:G.stats.chance('charisma',Q.ask.d+(side==='loyal'?4:side==='sympathetic'?-2:0),(x.cond-.8)*.4-x.blood*.3+(n.tipped?.3:0))});if(!n.asked.has('way')&&side!=='loyal')l.push({id:'way',label:Q.way.l});if(!n.tipped&&(G.state.cash||0)>=Q.tip.cost)l.push({id:'tip',label:Q.tip.l,cost:Q.tip.cost});l.push({id:'leave',label:Q.leave.l});if(l.length<2)break;
      const r=await choose(l);if(!r||r.id==='leave'){if(r&&i===0)await lines(pick(Q.leave.say));return}n.asked.add(r.id);if(!await lines(pick(Q[r.id].say)))return;
      if(r.id==='way'){await lines(Q.dir[heading(n)]);continue}
      if(r.id==='tip'){G.state.cash-=Q.tip.cost;n.tipped=true;G.stats.xp('charisma',5);n.asked.delete('ask');await lines(pick(Q.tip.ok));continue}
      if(Math.random()<r.chance){G.stats.xp('charisma',5);const m=rum.length&&Math.random()<.8?pick(rum):null;if(!await lines(m?m.t:pick(Q.small)))return;if(m){S.learn(m.know);rum=rum.filter(q=>q!==m)}}else{G.stats.xp('charisma',1);await lines(side==='loyal'?pick(Q.loyalno):pick(Q.no));if(side==='loyal'){n.suspect=true;return}}}}
  finally{if(C===c)release()}};
// a shop with somebody behind the counter: a word first, then the goods. Coming back within a minute goes straight to them
S.counter=async(n,then)=>{if(G.time-(n.served??-99)<60||G.heat.lvl>1||n.state==='combat'||S.on)return then();const c=begin(n,{quick:true,camera:'ots',who:'Shopkeeper',role:''});let go=false;try{const r=await choose(['buy','ask','leave'].map(id=>({id,label:COUNTER[id].l})),{prompt:COUNTER.prompt});if(!r)return;if(r.id==='ask'){c.v.role?.('');return await S.street(n)}await lines(COUNTER[r.id].say);go=r.id==='buy'}finally{if(C===c)release()}if(go){n.served=G.time;finish();then()}};
// nothing between the lens and the face: a hand that swings into the line is lowered, and the camera goes a little higher until it is free
const c1=V(),c2=V(),c3=V();function clearLens(c,dt){const cam=G.camera,w=c.now?.[0],t=w==='a'?c.pair.a:c.pair.b;if(!w||c.now.endsWith('two')){c.up=0;G.engine.dof=null;return}head(t,c1);const L=c2.subVectors(c1,cam.position).length();c2.divideScalar(L);let hit=null;for(const ch of[c.pair.a,c.pair.b])for(const s of['hand_l','hand_r','lowerarm_l','lowerarm_r']){const b=ch.b[s];if(!b)continue;c3.setFromMatrixPosition(b.matrixWorld).sub(cam.position);const d=c3.dot(c2);if(d<.05||d>L-.16)continue;c3.addScaledVector(c2,-d);if(c3.length()<.055+.10*d)hit=ch}if(hit){c.up=Math.min(.09,(c.up||0)+dt*.35);if((c.block=(c.block||0)+dt)>.12&&!c.lockPose){c.block=0;quiet(hit,.3)}}else{c.block=0;c.up=Math.max(0,(c.up||0)-dt*.05)}if(c.up){cam.position.y+=c.up;cam.rotateX(-c.up/L);cam.updateMatrixWorld()}G.engine.dof={d:L,k:c.now.endsWith('cu')?1:.75}}
// ---------- every frame ----------
G.cineTalk=S;
export function initTalk(){G.talk=S;G.bus.on('toxin',()=>burnt=G.time);G.bus.on('melted',()=>burnt=G.time);const stop=p=>{if(C&&p&&Math.hypot((p.x??p.ch?.pos.x)-C.n.ch.pos.x,(p.z??p.ch?.pos.z)-C.n.ch.pos.z)<34)finish()};G.bus.on('explosion',stop);G.bus.on('shot',stop);G.bus.on('playerDead',()=>finish());G.bus.on('npcDead',n=>{if(C?.n===n)finish()});return S}
let shopped=false;const counter=()=>{if(!G.ui?.shop)return;shopped=true;const old=G.ui.shop;G.ui.shop=(k,...a)=>{const n=G.inside?.keeper;if(n&&!n.dead&&!n.gone&&n.ch.pos.distanceTo(G.player.ch.pos)<4.5)S.counter(n,()=>old(k,...a));else return old(k,...a)}};
export function updateTalk(dt){const c=C;if(!shopped)counter();
  if(!c){const t=G.life?.talk;if(t&&!t.scenes){t.scenes=true;const old=t.fn;t.fn=q=>{const n=t.n;if(!n)return;if(G.heat.exposed?.()||G.heat.lvl>1||n.rx||n.held||G.runner?.m&&G.rules?.noAlarm)return old(q);t.cd=G.time+2.5;S.street(n)}}return}
  const pl=G.player,P=pl.ch,n=c.n,N=n.ch;c.t+=dt;c.cut+=dt;P.root.visible=true;if(n.dead||n.gone||pl.dead||n.state==='combat')return finish();
  // step in, turn to face, look each other in the eye
  if(c.to){const dx=c.to.x-P.pos.x,dz=c.to.z-P.pos.z,d=Math.hypot(dx,dz);if(d<.07||c.t>1.5){c.to=null;P.vel.set(0,0,0);c.stand();if(c.now)shot(c.now[0],c.now.slice(1),.05)}else{const s=Math.min(1.7,d*3+.4);P.vel.x=dx/d*s;P.vel.z=dz/d*s}}
  P.yaw=dampAngle(P.yaw,Math.atan2(N.pos.x-P.pos.x,N.pos.z-P.pos.z),7,dt);pl.cy=P.yaw;pl.cp=0;n.face=P.pos;n.look=P.pos;n.mute=9;if(!c.seated)N.yaw=dampAngle(N.yaw,Math.atan2(P.pos.x-N.pos.x,P.pos.z-N.pos.z),6,dt);
  calm(P);calm(N);lookAt(P,head(N,c.h1??=V()));lookAt(N,head(P,c.h2??=V()));const lw=Math.min(1,c.t*4);small(P);small(N);level(P,lw);level(N,lw);
  if(c.speak&&(c.talkT-=dt)<0){const s=c.speak;c.speak=null;quiet(s);}
  // the listener is alive: a nod at a pause, a glance away at a question
  const E=c.ear;if(E&&(E.t-=dt)<0){c.ear=null;if(!c.lockPose&&!E.ch.full&&E.ch.has?.('nod')&&Math.random()<.6)E.ch.gesture?.(E.q?'think':'nod',{k:.6})}
  const L=c.late;if(L&&(L.t-=dt)<0){L.f();c.late=L.g?{t:L.b,f:L.g}:null}
  c.rig.apply(dt);clearLens(c,dt);G.cineCam=null}
