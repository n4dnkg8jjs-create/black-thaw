// Temperament: what kind of person somebody is when it matters. Pure rules without a scene, so tools/test_temper.mjs can check them.
// o.x (0..1) is the roll of the die; everything else is who they are and what they see.
const cl=(v,a,b)=>v<a?a:v>b?b:v;
// ---------- how much beating somebody takes with bare fists before going down ----------
// about eight clean punches for an ordinary adult; women and men alike, it goes by trade and temper
const G0={heavy:340,trooper:215,officer:165,police:185,tracker:175,worker:165};
export const gritOf=(kind,bold=.5,x=.5)=>Math.round((G0[kind]||132)*(.84+bold*.2+x*.16));
export const ZONE={head:1.15,torso:.86,pelvis:.86};
// one blow: what is left, and what it did. In a flurry each fist has less behind it than one that was meant
export function blow(g,o){const k=(ZONE[o.zone]||.7)*(o.block?(o.heavy?.55:.18):1)*(o.stunned?1.12:1)*(o.flurry?o.heavy?.58:.68:1),d=o.dmg*k,left=g.left-d;return{left:Math.max(0,left),d,res:left<=0?'out':o.block&&!o.heavy?'block':o.heavy||d>g.max*.17?'stagger':'hit'}}
// kicking somebody who lies there: how many more it takes to kill them. Nobody dies of one
export const DOWN=5;
export const downBlow=(hits,dmg,heavy)=>{const h=hits+(heavy||dmg>24?1.5:1);return{hits:h,dead:h>=DOWN}};
// how long somebody stays down, seconds
export const outFor=(kind,x,o={})=>Math.round((24+x*26)*(/trooper|heavy/.test(kind)?.8:1)*(o.takedown?1.9:1));
// ---------- hit by somebody, or threatened: what now? ----------
// o={bold,side,jay,kind,armed (the other shows a gun),blade,grit (0..1 left),friends,green (toxic hands in view),old,x,drunk}
export function answer(o){if(o.jay)return o.armed?'gun':'fight';
  if(o.old||o.child)return o.armed||o.x<.6?'yield':'run';// the old and the young never raise a hand
  // a gun: most give in, a few brave or desperate ones go for the hand that holds it, and only from close by
  if(o.armed)return o.x<nerve(o)?'fight':o.x<.72-o.bold*.32?'yield':'run';if(o.green)return o.bold>.9&&o.x<.1?'fight':'run';
  // about a third of ordinary people hit back; men who carry sacks for a living, men who have been drinking and anybody with two friends beside him mostly do
  let f=o.bold*.86+Math.min(3,o.friends||0)*.16+(o.drunk?.32:0)+(TRADE.test(o.kind)?.28:0)-(o.blade?.42:0)+(o.side==='loyal'?.04:0);f*=.35+.65*cl(o.grit??1,0,1);
  if(f>.38+o.x*.34)return'fight';if((o.friends||0)>0&&o.x>.7)return'friends';return o.bold<.3&&o.x<.45?'yield':o.x>.9?'shove':'run'}
export const TRADE=/^(worker|docker|garbage|rescue)$/;
// how likely somebody goes for a man with a gun. d = metres to him, foul = lives by it himself, cornered = nowhere to run
export const nerve=o=>(o.d??2)>5?0:o.bold>.82?.22+(o.bold-.82)*1.1+(o.drunk?.15:0)+(o.cornered?.15:0):o.drunk&&o.bold>.5||o.foul?.14:o.cornered&&o.bold>.6?.08:0;
// ---------- a pistol under the coat ----------
// who carries one: behind a counter one in four, men who live by it one in two, anybody else one in forty. Never the young
export const carries=o=>!o.child&&!o.jay&&o.x<(o.foul?.5:o.keeper?.25:.025);
// does he pull it out now? why: 'aimed' (looking down a barrel), 'rob', 'hit', 'friend' (somebody he knows was shot), 'killer' (a man he saw kill walks up), 'again' (the man who robbed him is back)
export const draws=o=>{const b=o.bold+(o.foul?.25:0)+(o.drunk?.1:0);return o.x<cl({aimed:b*.75-.18,rob:b*.6+.12,hit:b*.7-.05,friend:b*.6+.15,killer:b*.5+.35,again:b*.6+.15}[o.why]??0,0,.92)};
// after being hit himself: throws it down and runs, or not yet
export const holds=o=>!!o.foul&&o.x<.5+o.bold*.3||o.x<o.bold*.3;
// ---------- meeting somebody one remembers ----------
// o={ev (robbed|hurt|threat|killer|crime|green|bump|helped), side, bold, sus, kind, d, armed, mate (somebody beside him), by ('told': only heard of it), sure (0..1), n (how many times met), x} -> what he does
export function meet(o){const {ev,x}=o,b=o.bold,hot=/robbed|hurt|killer|threat/.test(ev);if(o.sure<.5)return hot&&x<.75?'doubt':null;
  if(ev==='helped')return o.by==='told'?(x<.4?'greet':null):x<.85?'greet':null;if(ev==='bump')return o.by==='told'||o.n>1?null:x<.4+o.sus*.4?'grumble':'aside';
  if(ev==='green')return o.side==='loyal'?'ring':o.side==='sympathetic'?(x<.5?'greet':null):x<.35?'ring':x<.65?'point':'avoid';
  if(ev==='killer')return b<.45?(x<.7?'flee':'avoid'):x<(o.side==='sympathetic'?.25:.6)?'ring':x<.8?'point':'avoid';
  if(ev==='robbed'&&o.by!=='told'&&!o.armed&&(b>.55||b>.4&&o.mate))return x<.7?'demand':'ring';
  if(ev==='hurt'&&o.by!=='told'&&!o.armed&&(b>.72||b>.5&&o.mate))return x<.5?'square':x<.8?'stare':'ring';
  if(ev==='crime')return x<.3?'point':x<.55?'stare':x<(o.side==='loyal'?.95:.65)?'ring':'avoid';
  const ring=o.side==='loyal'?.7:o.side==='sympathetic'?.12:.3;return x<ring&&o.by!=='told'?'ring':x<ring*.5?'ring':o.mate&&x<ring+.35?'point':b<.35&&!o.by?'flee':b>.6&&x>.7?'stare':'avoid'}
// in the middle of it, after taking a blow
export function quit(o){const g=o.grit;if(o.jay)return g<.18&&o.x<.25?'back':null;const k=o.bold*.62+(o.friends||0)*.07+(o.drunk?.15:0);if(g>.62-k*.35)return null;if(g<.16&&o.x<.5)return'yield';return o.x<(.62-k-g*.4)?(o.bold<.45&&o.x<.2?'yield':'run'):null}
// ---------- the next move. o={d (m),grit,bold,turn (may I step in),foeSwing,foeBlock,foeDown,cool (s since my last swing),hurtT (s since I was hit),jay,x,x2} ----------
export function move(o){if(!o.turn)return o.d<2.2?'back':'circle';if(o.foeSwing&&o.d<2.1&&o.x<.3+o.bold*.18)return'block';
  if(o.d>1.55)return o.cool>.7||o.x<.7?'close':'circle';if(o.hurtT<.5)return o.x<.42?'block':o.x<.62?'back':o.x<.8?'shove':'jab';if(o.cool<.55+(1-o.bold)*.5)return o.x<.5?'circle':'block';
  if(o.foeBlock)return o.x<.5?'shove':o.x<.8?'hook':'clinch';return o.x<.44?'jab':o.x<.72?'hook':o.x<.84?'shove':o.x<.92?'clinch':'circle'}
// how soon somebody who stands his ground must have a fist on its way, seconds; how long after being rocked he cannot be rocked again; and whether he reads a blow that is only starting (row = heavy blows he has just taken)
export const due=(n,bold,x)=>(n.jay?.55:.7)+x*.6+(1-bold)*.25;
export const poise=n=>n.jay?/trooper|heavy/.test(n.kind)?2.7:2.4:2.3;
export const read=o=>{const k=o.jay?/trooper|heavy/.test(o.kind)?.2:.14:o.kind==='worker'?.05:.03;return cl((k+(o.jay?.62:.48+o.bold*.25)*(o.row>=2?1:o.row===1?.5:.08)+(o.jay?0:o.light>=2?.16+o.bold*.14:o.light===1?.06:0))*(o.drunk?.45:1),0,.9)};
// a row of light punches is easier to see coming: how often he steps out of the next one, and how often he gets his hands up
export const guard=o=>o.light?cl((o.light>=2?.5:.28)+o.bold*.2,0,.8)*(o.drunk?.5:1):0;
export const SWING={jab:{tell:.36,dmg:8,rec:.42,clip:['punch_jab','Punch_Jab'],heavy:0},hook:{tell:.56,dmg:13,rec:.7,clip:['punch_hook','Punch_Cross'],heavy:1},kick:{tell:.6,dmg:13,rec:.8,clip:['kick_front','Punch_Cross'],heavy:1},baton:{tell:.5,dmg:13,rec:.6,clip:['axe_side','Punch_Cross'],heavy:1},bottle:{tell:.6,dmg:18,rec:.8,clip:['axe_over','Punch_Cross'],heavy:1},shove:{tell:.34,dmg:0,rec:.6,clip:['shove','Interact'],heavy:0},clinch:{tell:.4,dmg:0,rec:.5,clip:['shove','Interact'],heavy:0}};
// ---------- afraid ----------
// o={bold,side,d (metres to the danger),lvl (0..1.5 how bad),gun,aimed,mate,loved,cover (a car or counter near),wall,door,holds,hurt,sp,x,x2} -> first reaction and what follows
export function dread(o){const b=o.bold,near=o.d<7,w=[],add=(k,v)=>{if(v>0)w.push([k,v])};
  if(o.aimed)add('hands',.55+b*.3),add('beg',.75-b*.7),add('cower',.4-b*.3),add('dead',near?0:.05);
  else{add('flee',.5+b*.3+(o.d>12?.35:0)+(o.door?.12:0));add('freeze',(near?.3:.16)*(1.2-b));add('trip',(o.lvl>=1?.24:.08)*(1.2-b)*(o.d<18?1:.5));add('beg',near?.42*(1.05-b)*(o.lvl>=1?1:.3):0);
    add('hide',o.cover?.42+(o.gun?.3:0)-(near?.2:0):0);add('wall',o.wall?.2*(1.1-b)+(o.gun?.08:0):0);add('cower',.24*(1.15-b)+(o.gun?.12:0));add('sob',(o.d>9?.1:.04)*(1.1-b));add('dead',o.gun&&o.d<16&&o.lvl>=1?.12*(1.1-b):0);
    if(o.mate)add('pull',.5+b*.2),add('shield',o.loved?.2+b*.55:.08+b*.12)}
  let s=0;for(const e of w)s+=e[1];let t=o.x*s,k='flee';for(const e of w){t-=e[1];if(t<=0){k=e[0];break}}
  return{k,drop:!!o.holds&&o.x2<.55+(1-b)*.3,then:k==='flee'?null:k==='sob'?'flee':k==='shield'?'flee':'flee'}}
// ---------- calling for help ----------
// o={side,bold,sev (1..4),saw,victim,signal,officer (m, or 99),old,x,x2} -> {how:'never|phone|officer|later',react,wait,talk} in seconds. From the event to the end of the call: 12 to 25 s
export function callPlan(o){const s=o.sev;let p=o.bheem?.93:o.side==='loyal'?1:o.side==='sympathetic'?(s>=4?.35:.05):s>=3?.8:s>=2?.68:.52;if(o.victim&&!o.bheem)p=o.side==='loyal'?1:o.side==='sympathetic'?0:.4;if(!o.saw)p*=.3;p-=o.goodwill>0&&!o.bheem?o.goodwill*.004:0;if(o.goodwill<0)p+=-o.goodwill*.003;
  if(o.x>=p)return{how:'never'};const react=3.2+o.x2*3.4+(1-o.bold)*1.6,wait=.9+o.x2*1.6,talk=8+(p>0?o.x/p:1)*5.2;
  if(o.officer<(s>=3?46:30))return{how:'officer',react,wait:0,talk:2.6};if(!o.signal)return{how:'later',react,wait:wait+9,talk};return{how:'phone',react,wait,talk}}
