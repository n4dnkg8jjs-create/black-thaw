// Fights with fists: who hits back, how they do it, who stands round, and people lying knocked out who get up again.
// Decisions come from temper.js. A fighter has n.fight={foe,st,block}; somebody knocked out has n.out={t,dur}.
import * as THREE from 'three';
import {G} from '../core/game.js';import {rand,pick,clamp,wrapPi} from '../core/util.js';import {navFor} from '../world/nav.js';
import {gritOf,blow,downBlow,outFor,answer,quit,move,read,guard,due,poise,SWING,TRADE} from './temper.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),di=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export const fighters=new Set();
const who=n=>n.jay?{bold:.8,side:'loyal'}:G.react?.id?.(n)||G.life?.who?.(n)||(n.who??={bold:Math.random(),side:'neutral',first:'',name:'',job:''});
// people with a part in a mission keep the simple rules the missions count on
export const inPlay=n=>n.scripted||n.keep&&!!G.runner?.m;
const gone=q=>!q||q.dead||q.gone||q.out||q.wnd||q.vehicle;
const grit=n=>{if(n.gritM===undefined)n.grit=n.gritM=gritOf(n.kind,who(n).bold,(n.no*37%100)/100);return n.gritM};
const pals=n=>G.npcs.filter(m=>m!==n&&!m.dead&&!m.out&&!m.wnd&&!m.jay===!n.jay&&(m===n.mate||m.mate===n||n.crew&&m.crew===n.crew||!n.jay&&TRADE.test(n.kind)&&TRADE.test(m.kind)&&!m.keep&&!m.ev&&!m.scripted)&&di(m.ch.pos,n.ch.pos)<9);
const old=n=>n.ch.gait==='old',child=n=>!!n.child;
const pose=(n,k)=>G.react?.setPose?.(n,k);
const clip=(n,l,o)=>{for(const c of l)if(!n.ch.has||n.ch.has(c))return n.ch.play(c,o);return n.ch.play(l.at(-1),o)};
const vox=(n,k,p=1)=>{if(Math.random()<p){n.mute=0;return n.say(k,true)}};

// ---------- one blow lands on somebody ----------
export function fists(n,d,zone,dir,src,force,info){const T=info.takedown||d>=150;
  if(n.out)return beatDown(n,d,dir,src,info);
  grit(n);const heavy=!!info.heavy||d>=14&&info.heavy===undefined,b=blow({left:n.grit,max:n.gritM},{dmg:d,zone,heavy,block:n.fight?.block,stunned:n.stagT>0,flurry:G.time-(n.blT??-9)<.62&&!T});n.blT=G.time;n.gritT=G.time;n.foughtT=G.time;if(heavy){n.hv=G.time-(n.hvT??-9)<3?(n.hv||0)+1:1;n.hvT=G.time}else{n.lt=G.time-(n.ltT??-9)<1.35?(n.lt||0)+1:1;n.ltT=G.time}
  if(T||b.res==='out'){knockout(n,src,dir,{zone,takedown:T,force});return}
  n.grit=b.left;n.hp=Math.max(n.maxHp*.12,n.hp-d*.11);if(b.res==='block'){n.ch.flinch?.kick?.(0,-.7);if(dir)n.ch.vel.addScaledVector(dir,.8);return}
  n.ch.hurtAnim?.(zone||'head',dir,heavy?22:12);if(dir)n.ch.vel.addScaledVector(dir,heavy?2.4:1.1);if(Math.random()<(heavy?.75:.35))G.audio.play('grunt_hurt',{pos:n.ch.pos,vol:.7,rate:n.female?1.15:1});
  // one good blow rocks him; the next few do not hold him there helpless
  if(b.res==='stagger'&&!(n.poise>G.time)){n.poise=G.time+poise(n);stagger(n,heavy?.5:.3)}after(n,src,info);
  // nobody stands still for a whole row of blows: after two or three they cover up, get off the line and give one back
  n.cmb=G.time-(n.cmbT??-9)<1.35?(n.cmb||0)+1:1;n.cmbT=G.time;const F=n.fight;if(n.cmb>=2+(Math.random()<.5?1:0)&&!n.dead&&!n.out&&!(F?.act&&!F.act.hit)){n.cmb=0;if(F&&heavy&&slip(n,F,src))return;n.stagT=Math.min(n.stagT||0,.12);if(dir){const s=F?.side||1;n.ch.vel.x+=dir.x*1.6-dir.z*s*1.5;n.ch.vel.z+=dir.z*1.6+dir.x*s*1.5}if(F){F.act=null;F.block=true;F.st='block';F.q=rand(.7,1.05);F.next=pick(['hook','jab','shove','cross']);if(!SWING[F.next])F.next='hook';pose(n,'block')}}}
// off the line and out of reach, then back in with something of his own
function slip(n,F,foe){if(G.time<(F.slT||0)||!foe?.ch)return false;const p=n.ch.pos,q=foe.ch.pos,l=di(p,q)||1,bx=(p.x-q.x)/l,bz=(p.z-q.z)/l,nav=navFor();for(const s of[0,F.side,-F.side]){const c=s?.45:1,x=bx*c-bz*s*.9,z=bz*c+bx*s*.9,m=Math.hypot(x,z);if(nav?.blocked(p.x+x/m*1.1,p.z+z/m*1.1))continue;F.slip={t:0,x:x/m,z:z/m};F.slT=G.time+(n.jay?1.1:1.5);F.act=null;F.block=false;F.st='back';n.stagT=0;n.path=null;n.poise=Math.max(n.poise||0,G.time+1.5);n.hv=0;F.next=Math.random()<.62?'hook':'jab';F.due=G.time+.3;pose(n,null);clip(n,[s?(s>0?'dodge_l':'dodge_r'):'dodge_b','dodge_b','shoved'],{fade:.04,rate:1.2});G.audio.play('cloth',{pos:p,vol:.5});return true}return false}
export function broken(n,src){const F=n.fight;if(F)F.block=false;if(n.poise>G.time){if(F)slip(n,F,src||G.player);return}n.poise=G.time+poise(n);stagger(n,.55)}
export function stagger(n,t=.6){if(n.dead||n.out)return;n.stagT=Math.max(n.stagT||0,t);const F=n.fight;if(F){F.act=null;F.slip=null;F.block=false;F.q=Math.min(t,.2);F.st='back'}if(t>.8&&!n.ch.full)clip(n,['stagger','Hit_Head'],{fade:.08})}
// what lies at hand: a bottle beside a man who drinks, a bar or a shovel handle where there is work going on
const grab=n=>{const k=n.life?.k;if(n.drunk&&Math.random()<.45||k==='smoke'&&Math.random()<.2)return'bottle';if(k==='shovel'||k==='work'?Math.random()<.7:TRADE.test(n.kind)&&Math.random()<.22)return'baton';return Math.random()<.05?'bottle':null};
// what somebody does about having been hit
function after(n,src,info){if(n.shoot){G.mind?.hit(n,src);return}const I=who(n),F=n.fight;if(!src?.ch||inPlay(n)&&!F||n.ally)return;const g=n.grit/n.gritM,sp=src===G.player,arm=sp&&G.player.weaponOut&&G.player.cur&&!G.player.cur.def.melee;
  if(F){F.hurtT=0;if(F.foe!==src&&!gone(src)&&Math.random()<.5)F.foe=src;/* who puts his fists up throws at least one before he thinks better of it */const q=!F.sw&&g>.2&&!n.jay?null:quit({grit:g,bold:I.bold,jay:n.jay,friends:pals(n).length,drunk:n.drunk,x:Math.random()});if(q)end(n,q);else if(Math.random()<.18)vox(n,'fight_hurt');return}
  if(n.jay)return; // officers: law/police.js decides
  if(G.mind){/* a pistol already in his hand, or under the coat */if(n.gun&&n.ch.weapon===n.gun&&G.mind.shoot(n,src,{warn:0,why:'hit'}))return;if(g<.75&&G.mind.provoke(n,src,'hit'))return}
  const l=pals(n);let a=answer({bold:I.bold,side:I.side,kind:n.kind,armed:arm,blade:sp&&G.player.weaponOut&&!arm,green:sp&&!G.player.gloved,grit:g,friends:l.length,drunk:n.drunk,old:old(n),child:child(n),foul:n.foul,x:Math.random()});if(g<.25&&a!=='run')a='yield';// nearly down and only now fists up: too late for that
  if(a==='fight'||a==='friends'||a==='shove'){start(n,src,{why:'hit',max:a==='shove'?4:0,first:a==='shove'?'shove':null,tool:a==='shove'?null:grab(n)});if(a==='friends')vox(n,'fight_help');let k=0;for(const m of l)if(!m.fight&&!m.jay&&!old(m)&&!child(m)&&k<3&&(m===n.mate||who(m).bold>.22)){k++;start(m,src,{why:'friend',tool:grab(m)},rand(.5,1.6))}return}
  if(a==='yield'&&G.react&&!G.inside){G.react.start(n,Math.random()<.5?'beg':'hands',{p:src.ch.pos.clone(),dur:rand(4,8),then:'flee',fist:1});vox(n,'fight_yield');return}
  run(n,src)}
const run=(n,src)=>{const p=src.ch.pos.clone();vox(n,'fight_run',.6);if(G.react&&!G.inside&&!n.keep&&!n.scripted){n.rx&&G.react.finish(n,true);G.react.start(n,'flee',{p,dur:rand(8,14),lvl:.8,said:1})}else n.flee(p)};

// ---------- begin and end ----------
// the thing itself in his hand, along the line of the forearm; it is let go when the fight is over
let gb=null,mb,gp,mp;
function hold(n,k){const b=n.ch.b;if(n.gear||!b?.hand_r||n.ch.weapon||n.ch.held?.[1]||!n.ch.hold)return;/* the bottle by its neck, the bar by its end */gb??=new THREE.LatheGeometry([[0,-.07],[.0145,-.07],[.0135,-.03],[.015,.04],[.034,.095],[.036,.12],[.036,.23],[.03,.24],[0,.236]].map(a=>new THREE.Vector2(...a)),12);mb??=new THREE.MeshStandardMaterial({color:0x2f5a3a,roughness:.16,metalness:.1});gp??=new THREE.CylinderGeometry(.013,.013,.6,8).translate(0,.22,0);mp??=new THREE.MeshStandardMaterial({color:0x5b5148,roughness:.7});
  const o=k==='bottle'?new THREE.Mesh(gb,mb):new THREE.Mesh(gp,mp);o.castShadow=true;G.audio.play(k==='bottle'?'cloth':'grunt_effort',{pos:n.ch.pos,vol:.4});n.ch.hold('r',o,{at:[0,0,0],z:[0,1,0],n:[1,0,0],r:.014});n.gear={k,obj:o,hand:1,drop(m){m.ch.unhold('r');m.gear=null}}}
const letgo=n=>{if(/^(bottle|baton)$/.test(n.gear?.k||''))G.react?.dropGear?n.gone?n.gear.drop(n):G.react.dropGear(n):n.gear.drop(n)};
export function start(n,foe,o={},delay=0){if(gone(n)||gone(foe)||n.fight||n.shoot||!n.jay&&(old(n)&&o.why!=='brawl'||child(n))||n.ally&&foe===G.player||n.o.god||n.hop||n.scripted)return false;grit(n);
  if(n.rx)G.react?.finish(n,true);if(!n.jay){G.life?.interrupt?.(n,5);n.pin=false}if(n.ch.full)n.ch.stop(.15);
  n.fight={foe,st:'square',block:false,t:0,q:delay+rand(.1,.45),act:null,cool:rand(.2,.8),hurtT:9,why:o.why,max:o.max||0,next:o.first||null,side:Math.random()<.5?1:-1,done:o.done,tool:o.tool||null,seen:foe.pLast,due:G.time+delay+due(n,who(n).bold,Math.random())};fighters.add(n);n.path=null;pose(n,'guard');n.ch.mood='angry';if(o.tool&&!n.jay)hold(n,o.tool);
  if(o.why!=='quiet'&&(n.d??99)<26)setTimeout(()=>{if(n.fight&&!n.dead)vox(n,n.jay?'fight_cop':o.why==='friend'?'fight_friend':'fight_start',.8)},delay*1000+250);return true}
export function end(n,how='stop',quiet){const F=n.fight;if(!F)return;n.fight=null;fighters.delete(n);letgo(n);pose(n,null);n.back=false;n.duck=false;n.path=null;n.ch.mood=null;F.done?.(n,how);if(n.dead||n.out||n.gone||n.jay||quiet)return;
  const p=F.foe?.ch?.pos;if(how==='yield'&&G.react&&!G.inside&&p){vox(n,'fight_yield');G.react.start(n,Math.random()<.4?'beg':'hands',{p:p.clone(),dur:5,then:'flee',fist:1})}else if((how==='run'||how==='yield')&&F.foe?.ch)run(n,F.foe);else if(how==='won'){vox(n,'fight_won',.8);n.state=n.o.state||'life';n.hurry=G.time+20;if(who(n).side==='loyal'&&F.foe===G.player)G.react?.start(n,'call',{p:p.clone()},1.5)}else{n.state=n.o.state||'life';n.hurry=G.time+14}}

// ---------- one fighter, every frame ----------
const turnOf=(n,foe)=>{let k=0;for(const m of fighters){if(m===n)return k<2;if(m.fight?.foe===foe&&!m.stagT)k++}return true};
const foeSwing=foe=>foe===G.player?(foe.pt>G.time+.12||!!foe.swinging):!!foe.fight?.act;
export function step(n,dt){const F=n.fight,foe=F.foe,ch=n.ch,p=ch.pos;F.t+=dt;F.hurtT+=dt;F.cool+=dt;
  if(gone(foe)){const o=foe?.out||foe?.dead;if(foe===G.player&&foe.vehicle){end(n,'stop');return}const m=!o?null:[...fighters].find(m=>m!==n&&m.fight?.foe===n&&!gone(m));if(m){F.foe=m;return}end(n,o?'won':'stop');return}
  const q=foe.ch.pos,dx=q.x-p.x,dz=q.z-p.z,d=Math.hypot(dx,dz)||.01,ux=dx/d,uz=dz/d;n.face=q;n.back=true;n.duck=false;ch.aimT=0;
  if(d>(n.jay?8:11)||Math.abs(q.y-p.y)>2.5||F.max&&F.t>F.max&&!F.act){end(n,n.jay?'stop':d>8?'won':'stop');return}
  if(foe===G.player&&!n.jay&&F.why!=='gun'&&foe.weaponOut&&foe.cur&&!foe.cur.def.melee){if(G.mind?.provoke(n,foe,'aimed'))return;const a=answer({bold:who(n).bold,armed:true,d,drunk:n.drunk,foul:n.foul,x:F.gx??=Math.random()});if(a!=='fight'){end(n,'q',true);n.state=n.o.state||'life';a==='yield'&&!G.inside?G.react?.start(n,'hands',{p:q.clone(),then:'flee'}):run(n,foe);return}}
  // he sees the fist start. The first one surprises him, the third of the same kind does not
  if(foe===G.player&&foe.pLast!==F.seen){F.seen=foe.pLast;if(d<2.1&&!(n.stagT>.14)&&!F.slip&&!(F.act&&!F.act.hit)){const o={jay:n.jay,kind:n.kind,bold:who(n).bold,drunk:n.drunk,row:G.time-(n.hvT??-9)<3?n.hv||0:0,light:G.time-(n.ltT??-9)<1.35?n.lt||0:0};if(!(Math.random()<read(o)&&slip(n,F,foe))&&!F.block&&Math.random()<guard(o)){/* hands up for the rest of the combination, and one back as soon as it ends */F.act=null;F.block=true;F.st='block';F.q=rand(.4,.6);F.next=Math.random()<.55?'hook':'jab';F.due=G.time+.45;pose(n,'block')}}}
  if(F.slip){const S=F.slip;S.t+=dt;const v=S.t<.24?4.9:1.2,x=p.x+S.x*v*dt,z=p.z+S.z*v*dt;n.path=null;if(!navFor()?.blocked(x,z)){p.x=x;p.z=z}if(S.t>.36){F.slip=null;F.q=0;F.st='close';pose(n,'guard')}return}
  if(n.stagT>0){n.path=null;return}
  if(F.act){swinging(n,F,foe,d,dt);return}
  // whoever stands his ground also hits: a fist is due every second or two, whatever rains on him
  const own=G.time>F.due&&turnOf(n,foe);if(own&&d<1.75&&!(F.st==='shove'&&F.q>0)){F.q=0;F.next??=pick(n.jay?['hook','hook','jab','shove']:['jab','jab','hook','hook','shove'])}else if(own&&F.st!=='close'){F.st='close';F.block=false;F.q=.6}
  F.q-=dt;if(F.st==='close'&&d<1.32)F.q=0;
  if(F.q<=0){F.block=false;const o={d,grit:n.grit/n.gritM,bold:who(n).bold,turn:turnOf(n,foe),foeSwing:foeSwing(foe),foeBlock:foe===G.player?!!foe.blocking:!!foe.fight?.block,cool:F.cool,hurtT:F.hurtT,jay:n.jay,x:Math.random(),x2:Math.random()};let k=move(o);if(F.next&&d<1.75){k=F.next;F.next=null}
    if(SWING[k]&&d<1.75){let s=k;if(k==='hook'){if(F.tool)s=F.tool;else if(n.jay&&Math.random()<.55)s='baton';else if(Math.random()<.16)s='kick'}F.act={k:s,t:0,hit:false};F.sw=(F.sw||0)+1;F.due=G.time+SWING[s].tell+SWING[s].rec+due(n,who(n).bold,Math.random())*(n.jay?.8:.5);F.st=k==='shove'||k==='clinch'?k:'swing';pose(n,null);n.path=null;const W=SWING[s];if(foe===G.player)foe.incoming?.(n,W.tell);clip(n,W.clip,{fade:.1,rate:clamp(.42/W.tell,.6,1.2)});if(Math.random()<.4)G.audio.play('grunt_effort',{pos:p,vol:.35,rate:n.female?1.18:1});return}
    F.st=SWING[k]?'close':k;F.block=k==='block';F.q=k==='block'?rand(.45,.95):k==='close'?rand(.5,1):k==='back'?rand(.35,.6):rand(.45,1.15);if(Math.random()<.35)F.side*=-1;pose(n,F.block?'block':'guard');n.path=null}
  // footwork: straight steps, no path finding at this distance
  let mx=0,mz=0,sp=1.3;const W=turnOf(n,foe)?1.42:2.7;if(F.st==='close'){if(d>4.5){n.back=false;n.goal(q.x,q.z,4.6);F.pl=null;return}mx=ux;mz=uz;sp=d>2.4?3.4:2.1;if(d<1.12)mx=mz=0}else if(F.st==='back'){mx=-ux;mz=-uz;sp=1.7;if(d>3.2)mx=mz=0}else if(F.st==='circle'){const k=clamp((d-W)*1.4,-1,1);mx=-uz*F.side+ux*k;mz=ux*F.side+uz*k;sp=.95}else{const k=clamp((d-1.5)*1.6,-1,1);mx=ux*k;mz=uz*k;sp=1.1}
  if(mx||mz){const nx=p.x+mx*1.1,nz=p.z+mz*1.1;if(navFor()?.blocked(nx,nz)){F.side*=-1;n.path=null}else{const l=F.pl??=[[0,0]];l[0][0]=nx;l[0][1]=nz;n.path=l;n.pi=0;n.gs=sp;n.jam=0}}else n.path=null}
function swinging(n,F,foe,d,dt){const A=F.act,W=SWING[A.k],p=n.ch.pos,q=foe.ch.pos;A.t+=dt;n.path=null;
  // a step into the blow, so that it reaches
  if(!A.hit&&d>1.02&&A.t>W.tell*.35){const s=Math.min(d-1,dt*2.6),x=p.x+(q.x-p.x)/d*s,z=p.z+(q.z-p.z)/d*s;if(!navFor()?.blocked(x,z)){p.x=x;p.z=z}}
  if(!A.hit&&A.t>=W.tell){A.hit=true;F.cool=0;if(d<1.55&&Math.abs(wrapPi(Math.atan2(q.x-p.x,q.z-p.z)-n.ch.yaw))<.8)contact(n,F,foe,W,A);else G.audio.play('whoosh',{pos:p,vol:.3});if(n.fight!==F)return}
  if(A.t>=W.tell+W.rec){F.act=null;F.st='square';F.q=rand(.15,.5);pose(n,'guard')}}
function contact(n,F,foe,W,A){const p=n.ch.pos,q=foe.ch.pos,dir=V(q.x-p.x,0,q.z-p.z).normalize(),pl=foe===G.player;
  if(A.k==='shove'||A.k==='clinch'){const f=A.k==='shove'?3.2:1.4;G.audio.play('cloth',{pos:q,vol:.7});if(pl){foe.shoved?foe.shoved(dir,f):foe.ch.vel.addScaledVector(dir,f);if(A.k==='clinch')foe.busy=Math.max(foe.busy||0,.5)}else{G.bodies?G.bodies.shove(foe,dir.x*f*1.15,dir.z*f*1.15,n):foe.ch.vel.addScaledVector(dir,f);stagger(foe,.45);if(!foe.fight&&!foe.jay)after(foe,n,{})}vox(n,'fight_shove',.35);return}
  const part=Math.random()<.62?'head':'torso',k=pl?({easy:.65,normal:1,hard:1.25}[G.settings.difficulty]||1):1;
  if(pl){const r=foe.struck?foe.struck(n,{dmg:W.dmg*k,heavy:!!W.heavy,part,dir}):(G.audio.play('punch',{pos:q}),foe.hurt(W.dmg*k*.8,null,dir,n,2,'fist'),'hit');F.last=r;return}
  G.audio.play('punch',{pos:q,vol:.8});const b=foe.ch.b[part==='head'?'Head':'spine_03'],w=b?.getWorldPosition(V())||q;foe.hurt(W.dmg*1.15,{zone:part,x:w.x,y:w.y,z:w.z,bone:b,ch:foe.ch,mul:1},dir,n,2,{kind:'fist',heavy:!!W.heavy,dist:0,point:w})}

// ---------- knocked out ----------
export function knockout(n,src,dir,o={}){if(n.dead||n.out)return;if(n.team&&G.team.hit(n,0,'torso',src))return;if(n.vehicle||n.hop||inPlay(n)){n.die('ko',src,o.zone?{zone:o.zone}:null,dir,o.force||3);return}const ch=n.ch;end(n,'out',true);if(n.rx)G.react?.finish(n,true);n.letGo();
  n.out={t:0,dur:outFor(n.kind,Math.random(),o),hits:0,src};n.wnd=null;n.grit=0;n.hp=Math.max(n.maxHp*.12,Math.min(n.hp,n.maxHp*.7));n.path=null;n.law=null;n.alert=0;n.sees=0;n.duck=n.back=false;n.pin=false;n.face=null;n.stagT=0;n.gst=null;ch.aimT=0;ch.seated=false;ch.mount=null;if(n.state==='combat'||n.state==='law')n.state=n.heatUnit?'life':n.o.state||'life';
  const w=ch.weapon;if(w){if(w.def.melee)ch.setWeapon(null);else{const g=w.obj;ch.weapon=null;n.dropped=G.pickups.weapon(w,g.position.clone(),V(rand(-1,1),1.2,rand(-1,1)))}}
  ch.setLod(false);const vel=V(ch.vel.x,0,ch.vel.z);if(o.vel)vel.add(o.vel);G.rag.ragdoll(ch,vel,o.zone?{zone:o.zone}:null,dir?dir.clone().multiplyScalar((o.force||3)*5):null,{alive:true,hold:.25});ch.vel.set(0,0,0);ch.face?.('dead');G.audio.play('grunt_hurt',{pos:ch.pos,vol:.6,rate:.86});
  if(src===G.player){G.heat.crime(n.jay?'copassault':'assault',ch.pos,{not:n});if(n.jay)G.pickups.cash(ch.pos,rand(8,30)|0)}G.bus.emit('npcOut',n,src)}
function beatDown(n,d,dir,src,info){const O=n.out,r=downBlow(O.hits,d,info.heavy);O.hits=r.hits;O.t=Math.min(O.t,O.dur-9);if(O.up){O.up=0;n.out=null;knockout(n,src,dir,{});n.out.hits=r.hits}else G.rag.push?.(n.ch,dir||V(0,.2,0),1.6);n.hp=Math.max(1,n.hp-n.maxHp*.12);if(src===G.player&&!n.told2){n.told2=1;for(const m of G.npcs)if(!m.jay&&!gone(m)&&di(m.ch.pos,n.ch.pos)<14&&m.canSee(n.ch.pos,16,false)){vox(m,'fight_enough');break}}if(r.dead&&!(G.rules?.noKill&&src===G.player)){n.out=null;n.die('fist',src,null,dir,1)}}
// lying there, then coming round
export function outStep(n,dt){const O=n.out,ch=n.ch;O.t+=dt;n.path=null;ch.body.visible=true;n.d=ch.pos.distanceTo(G.focus);
  if(n.carried){O.t=Math.min(O.t,O.dur-10);return}
  if(ch.rd&&(O.t>1.3&&ch.rd.still>.4||O.t>6))G.rag.freeze(ch);
  if(O.up>0){O.up-=dt;n.anT=.1;n.wasVis=false;n.animate(dt,false);if(O.up<=0)woke(n,O);return}
  if(!ch.rd&&O.t>O.dur-5&&!O.moan){O.moan=1;ch.face?.(null);G.audio.play('grunt_hurt',{pos:ch.pos,vol:.35,rate:.8})}
  if(O.t>O.dur&&!ch.rd&&!n.hidden){ch.face?.(null);O.up=(G.rag.getUp(ch)||1.8)+.1}}
function woke(n,O){n.out=null;const ch=n.ch,I=who(n);if(n.regun){/* a passer-by does not walk on with a pistol in his hand: it goes back under the coat */if(!ch.weapon&&(n.jay||!n.amb))ch.setWeapon?.(n.regun);n.regun=null}ch.dead=false;ch.stop?.(.3);n.home.copy(ch.pos);if(!O.trip){n.grit=n.gritM*.42;n.gritT=G.time+12;ch.gait='drunk';n.woozy=G.time+rand(18,30)}n.path=null;n.pathT=0;
  const q=n.dropped,l=G.pickups.list;if(n.jay&&n.gun){if(q&&l.includes(q)&&di(q.obj?.position||ch.pos,ch.pos)<4){G.scene.remove(q.obj);G.phys.remove(q.e);l.splice(l.indexOf(q),1);n.gun.obj.removeFromParent();ch.setWeapon(n.gun)}else n.gun=null}n.dropped=null;if(O.trip){G.bodies?.risen(n,O);return}
  if(n.jay){vox(n,'woke');n.alert=.6;if(n.tac&&G.law){G.law.radio(n,null,null,{kind:'copassault',p:ch.pos.clone(),t:2.4});G.law.duty(n,'search',{to:null,solo:20})}else{n.state='investigate';n.heard=ch.pos.clone();n.invT=0}return}
  n.state=n.o.state||'life';n.life=null;vox(n,'woke',.8);if(G.inside)return;const near=O.src===G.player&&di(G.player.ch.pos,ch.pos)<9;if(near)G.react?.start(n,'flee',{p:G.player.ch.pos.clone(),dur:8,lvl:.4});else if(I.side!=='sympathetic'&&O.src===G.player&&Math.random()<.6)G.react?.start(n,'call',{p:ch.pos.clone(),why:'crime'},rand(2,5));else n.hurry=G.time+20}
// somebody looks after a person who is out: they come round sooner
export const rouse=n=>{if(n.out)n.out.t=Math.max(n.out.t,n.out.dur-rand(3,6))};

// ---------- the ring: people stop, shout, film, step in or leave ----------
let rt=0;const seenF=new WeakMap();
export function updateFight(dt){for(const n of fighters)if(n.gone||n.dead||!n.fight)fighters.delete(n);
  if((rt-=dt)>0)return;rt=.6;for(const n of G.npcs)if(n.woozy&&G.time>n.woozy){n.woozy=0;if(n.ch.gait==='drunk'&&!n.drunk)n.ch.gait=null}
  if(!fighters.size||!G.react||G.inside)return;const done=new Set();for(const f of fighters){const F=f.fight;if(!F||done.has(F.foe)||done.has(f))continue;done.add(f);done.add(F.foe);const a=f.ch.pos,b=F.foe.ch.pos,c={x:(a.x+b.x)/2,y:a.y,z:(a.z+b.z)/2};let ring=0,part=0;for(const m of G.npcs)if(m.rx?.k==='ring'&&m.rx.f?.fight){ring++;if(m.rx.part)part++}
    const armed=G.player.weaponOut&&G.player.cur&&!G.player.cur.def.melee;for(const m of G.npcs){if(m.jay||m.fight||gone(m)||m.keep||m.scripted||m.ally||m.jayTalk||m.hop||m.shoot||seenF.get(m)===f)continue;const d=di(m.ch.pos,c);if(d>15||G.react.rank(m)>2||!m.canSee(a,16,d>6))continue;seenF.set(m,f);const I=who(m),x=Math.random();
      if((m===f.mate||m.mate===f||F.foe.mate===m||m.mate===F.foe)&&I.bold>.45){const mine=m===f.mate||m.mate===f;start(m,mine?F.foe:f,{why:'friend'},rand(.3,1.2));continue}
      if(armed||I.bold<.22){G.react.start(m,'flee',{p:V(c.x,0,c.z),dur:rand(5,8),lvl:.4},rand(.3,1));continue}
      if(ring<8){const pt=part<1&&I.bold>.74&&x<.5;if(pt)part++;ring++;G.react.start(m,'ring',{p:V(c.x,c.y,c.z),f,part:pt,film:x>.72,dur:rand(14,24)},rand(.2,1.3))}}}}
export function initFight(){return G.fight??={start,end,stagger,broken,knockout,rouse,fighters,inPlay,brawl(a,b,o={}){a.drunk=b.drunk=o.drunk;start(a,b,{why:'brawl',...o});start(b,a,{why:'brawl',...o},.5)}}}
