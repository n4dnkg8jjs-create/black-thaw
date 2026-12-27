// What goes on in the heads of the people on the street: temperament, what they are out for, what they remember of the player, the way out when it gets dangerous, and the pistol some of them carry.
// Not a second system: life.js walks them about, react.js plays reactions, fight.js the fists, NPC.combat the shooting. This file remembers, decides who does what, and adds a few reactions to react.js.
// n.mind={bold,sus,kind,greed,loyal,why,mem}. mem={ev,all,D,t,n,next,by}: D is a description exactly as the police keep them (law/look.js), so another face and another coat make him a stranger again.
import * as THREE from 'three';
import {G} from '../core/game.js';import {clamp,damp,rand,pick} from '../core/util.js';import {GR} from '../core/physics.js';import * as L from '../world/layout.js';import {navFor} from '../world/nav.js';import {DOORS} from '../world/streets.js';
import {blank,match,sees,faceClear,bare} from '../law/look.js';import {Gun} from '../combat/guns.js';import {answer,carries,draws,holds,meet,TRADE} from './temper.js';
const V=p=>new THREE.Vector3(p.x,p.y||0,p.z),di=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),frac=x=>x-Math.floor(x),roll=(n,k)=>frac(Math.sin((n.no+1)*12.9898+k*78.233)*43758.5453);
const gone=q=>!q||q.dead||q.gone||q.out||q.wnd,pp=()=>G.player.vehicle?G.player.vehicle.pos:G.player.ch.pos;
const gunOut=()=>{const p=G.player;return!!(p.weaponOut&&p.cur&&!p.cur.def.melee&&!p.vehicle)};
// how heavily a thing weighs; the heaviest decides what he does when he meets him again
const RANK={bump:1,helped:2,crime:3,green:4,hurt:5,threat:5.5,robbed:6,killer:7};
let S=null;
export const old=n=>n.ch.gait==='old',child=n=>!!n.child||/child|kid|boy|girl/.test(n.kind);
export function initMind(){if(S)return S;const R=G.react;S={known:[],shooters:new Set(),stats:{},esc:0,escF:-1};const stat=k=>S.stats[k]=(S.stats[k]||0)+1;
  const say=(n,k)=>{n.mute=0;n.constructor.bk=0;return n.say(k,true)};
  S.of=n=>{if(n.mind)return n.mind;const I=R.id(n);return n.mind={get bold(){return I.bold},loyal:I.side==='loyal',sus:roll(n,1),kind:roll(n,2),greed:roll(n,3),why:null,mem:null,pT:0}};
  const plain=n=>!n.jay&&!n.ally&&!n.scripted&&!n.team&&!n.o.god&&!gone(n);
  // ---------- memory ----------
  // what he could take in of the man: coat, face, green skin. c = how good the view was
  const desc=c=>{const p=G.player,D=blank();if(!p.vehicle){D.coat=p.outfitId;D.cc=c}if(p.masked){D.face=G.mask?.face||'anders';D.fc=c}else if(!p.jayGear)D.bheem=c;D.t=G.time;D.seen=V(pp());return D};
  S.desc=desc;
  S.add=(n,ev,sure=.92,o={})=>{if(!n||!plain(n)&&!(n.out&&!n.dead)||n.jay||child(n))return null;const m=S.of(n),M=m.mem;stat('mem_'+ev);
    if(M&&RANK[M.ev]>=RANK[ev]&&!(ev==='helped'&&M.ev==='bump')){M.all[ev]=(M.all[ev]||0)+1;if(!o.by&&M.ev===ev){M.t=G.time;if(sure>M.D.cc)M.D=o.D||desc(sure)}return M}
    const D=o.D?{...o.D,cc:o.D.cc*sure,fc:o.D.fc*sure}:desc(sure);return m.mem={ev,all:{...M?.all,[ev]:1},D,t:G.time,n:0,next:G.time+(o.by?6:18),by:o.by||null,what:o.what||null,sum:o.sum||0}};
  // everybody near who can see him do it
  const crowd=(p,r,ev,not)=>{for(const n of G.npcs){if(n===not||n.jay||!n.amb||!plain(n)||n.vehicle||n.keep)continue;const d=di(n.ch.pos,p);if(d<r&&sees(n,d>10)>0)S.add(n,ev,clamp(1.1-d/r,.25,.9))}};
  // 0 = a stranger, 1 = that is him
  S.knows=(n,M=n.mind?.mem)=>{if(!M||!sees(n))return 0;const D=M.D;if(D.bheem>.5&&bare()&&!D.cc)return .7;return match(D,n)};
  S.fits=(D,n)=>sees(n)?match(D,n):0;
  // people who leave with a grudge, or a debt, come back another time
  S.leave=n=>{if(n.shoot)S.shooters.delete(n);const M=n.mind?.mem;if(!M||n.dead||!n.amb||M.by||RANK[M.ev]<2||M.ev==='crime')return;S.known.push({id:n.id,who:n.who,mind:n.mind,gait:n.ch.gait==='old'?'old':null,tint:n.o.tint,seed:n.o.seed,t:G.time});if(S.known.length>10)S.known.shift()};
  S.back=()=>{const i=S.known.findIndex(k=>G.time-k.t>45);if(i<0||Math.random()>.1)return null;const k=S.known.splice(i,1)[0];stat('back');k.mind.mem.next=G.time+2;return k};
  // ---------- why he is out ----------
  const ERR={work:[[5,9]],home:[[15.5,20],[21,24]],shop:[[8,20]],meet:[[10,23]]};
  S.aim=n=>{const m=S.of(n),h=G.weather.hour,x=Math.random(),on=k=>ERR[k].some(([a,b])=>h>=a&&h<b);const l=[];if(on('work'))l.push('work','work');if(on('home'))l.push('home','home');if(on('shop'))l.push('shop');if(on('meet')&&m.kind>.3)l.push('meet');l.push('walk');m.why=l[x*l.length|0];return m.why};
  const LINE={work:'mind_work',home:'mind_home',shop:'mind_shop',meet:'mind_meet'};
  S.errand=n=>{const k=n.life?.k,w=k==='tostop'?null:n.mind?.why;return w&&LINE[w]&&k==='route'&&!n.jay?n.say(LINE[w],true):false};
  // ---------- meeting him again, a few times a second for those who remember something ----------
  const mateBy=(n,r=6)=>{let b=null,bd=r;for(const o of G.npcs){if(o===n||o.jay||!o.amb||!plain(o)||o.vehicle||o.keep||o.ev||o.held||o.fight||o.shoot||R.rank(o)>1)continue;const d=di(o.ch.pos,n.ch.pos)-(o===n.mate?3:0);if(d<bd){bd=d;b=o}}return b};
  S.mateBy=mateBy;
  S.think=n=>{const m=n.mind,M=m?.mem;if(!M||G.time<M.next||G.time-M.t<16)return;if(R.rank(n)>1||n.fight||n.shoot||n.held||n.ev||n.keep||n.wit?.tell&&!n.wit.done||G.player.dead||G.cine)return;const d=di(n.ch.pos,pp());if(d>24||d>9&&M.ev==='bump'){M.next=G.time+.6;return}
    let k=S.knows(n);if(k<.27){M.look=0;return}/* a look, and another to be sure */if((M.look=(M.look||0)+1)<2){n.glance(G.player.ch.pos,1.6);return}M.look=0;
    const I=R.id(n),near=mateBy(n),armed=gunOut(),a=meet({ev:M.ev,side:I.side,bold:I.bold,sus:m.sus,kind:m.kind,d,armed,mate:!!near,by:M.by,sure:k,n:M.n,x:Math.random()});M.n++;M.next=G.time+rand(26,55);stat('meet_'+M.ev+'_'+a);S.last={n,ev:M.ev,a,k,d};if(a)act(n,M,a,near,d)};
  function act(n,M,a,near,d){const P=G.player.ch.pos,q=V(pp());n.glance(P,3);
    // the pistol comes out when the man who robbed him, or killed in front of him, is back and close
    if(/robbed|killer|threat/.test(M.ev)&&!M.by&&d<10&&S.provoke(n,G.player,M.ev==='killer'?'killer':'again'))return;
    switch(a){case'greet':if(M.ev==='helped'&&G.heat.lvl>0&&G.heat.lvl<4&&!M.by){R.start(n,'help',{p:P,why:'face'},.3);return}if(n.life?.k==='route'&&d<9){n.life.ho=3.4;n.life.fc=P}if(d<14){say(n,M.ev==='helped'?'mind_thanks':'mind_nod');if(d>4)R.P(n,['wave','wave_off'],{fade:.2})}if(M.ev==='helped')M.n>2&&(n.mind.mem=null);return;
      case'grumble':say(n,'mind_bump');n.mind.mem=null;return;
      case'aside':R.start(n,'avoid',{p:P,dur:4,small:1,quiet:1},.1);n.mind.mem=null;return;
      case'doubt':R.start(n,'stare',{p:P,dur:rand(2.5,4),said:1},.2);if(d<16)setTimeout(()=>!gone(n)&&say(n,'mind_doubt'),500);if(d<10&&Math.random()<.4+n.mind.sus*.4){/* looks twice, and then he knows */const D=desc(.8);M.D=D;M.next=G.time+rand(4,7)}return;
      case'stare':R.start(n,'stare',{p:P,dur:rand(4,8),said:1},.2);if(d<14)say(n,'mind_him');return;
      case'point':{const o=near;if(!o){R.start(n,'avoid',{p:P,dur:12},.2);return}R.start(n,'point',{p:P,who:o,ev:M.ev},.2);S.warn(o,M,n);return}
      case'ring':{if(d<14&&Math.random()<.5)say(n,'mind_him');const o=R.cop(n,30);R.start(n,o?'tell':'call',{p:q,o,why:'crime',D:{...M.D}},rand(.8,1.8));return}
      case'demand':R.start(n,'demand',{p:P},.3);return;
      case'square':if(d<9){say(n,'mind_again');G.fight.start(n,G.player,{why:'again'});if(near&&(near===n.mate||R.id(near).bold>.6)&&!old(near)&&R.id(near).bold>.4)G.fight.start(near,G.player,{why:'friend'},rand(.5,1.3))}else R.start(n,'stare',{p:P,dur:5,said:1},.2);return;
      case'flee':say(n,'mind_him');R.start(n,'flee',{p:q,dur:rand(7,11),lvl:.6,said:1},.35);return}
    R.start(n,'avoid',{p:P,dur:rand(8,13)},.2);
    // somebody on his way past a shop puts his head in at the door
    if(/robbed|killer|threat/.test(M.ev)&&n.mind.kind>.4){const D=doorOf(n.ch.pos,14,x=>x.shop);if(D)G.rooms?.warn?.(D,M.D)}}
  // tell o what n remembers
  S.warn=(o,M,from)=>{const t=S.add(o,M.ev,.62,{by:from,D:M.D,what:M.what});if(t){t.next=G.time+rand(4,9);t.t=G.time-20}stat('told');return t};
  const doorOf=(p,r,f)=>{let b=null,bd=r;for(const D of DOORS()){if(!D.out||f&&!f(D))continue;const d=di(D.out,p);if(d<bd){bd=d;b=D}}return b};
  // ---------- the way out ----------
  const seg=(p,c,q)=>{const x=c.x-p.x,z=c.z-p.z,l=x*x+z*z||1,t=clamp(((q.x-p.x)*x+(q.z-p.z)*z)/l,0,1);return Math.hypot(p.x+x*t-q.x,p.z+z*t-q.z)};
  const okPath=(p,l,q,lim)=>{let a=p,s=0;for(const w of l){const b={x:w[0],z:w[1]};if(seg(a,b,q)<lim)return false;s+=di(a,b);if(s>24)break;a=b}return true};
  const onFoot=(x,z)=>{const nav=G.nav,y=L.groundAt(x,z);if(nav&&!nav.blocked(x,z)&&Math.abs(x)<430&&z<428&&z>-430&&y>.1)return{x,z};const w=L.nearestWalk(x,z);return G.nav?.blocked(w[0],w[1])?null:{x:w[0],z:w[1]}};
  // somewhere to run to: away from q, along the pavements, round a corner if there is one, and not where everybody else is running. Sets the path; false = ask again next frame
  S.escape=(n,q,sp,o={})=>{if(S.escF!==G.time){S.escF=G.time;S.esc=0}if(S.esc>=3)return false;S.esc++;const p=n.ch.pos,nav=navFor(),d0=di(p,q),A=o.a||15,B=o.b||36,c=[],base=Math.atan2(p.x-q.x,p.z-q.z),lim=Math.min(d0-1.2,7);
    const put=(x,z)=>{const w=onFoot(x,z);if(!w)return;const dp=di(w,p);if(dp<A*.5||dp>B*1.7)return;if(n.bad&&di(w,n.bad)<7)return;let s=Math.min(di(w,q),55)*.5-dp*.2-Math.max(0,Math.min(d0,11)-seg(p,w,q))*2.4+rand(0,o.calm?3:7);for(const m of G.npcs)if(m!==n&&m.way&&m.rx&&di(m.way,w)<4)s-=5;c.push({x:w.x,z:w.z,s})};
    for(let i=0;i<8;i++){const a=base+(i<5?rand(-1.1,1.1):rand(-2.3,2.3)),r=rand(A,B);put(p.x+Math.sin(a)*r,p.z+Math.cos(a)*r)}
    // the corners of the blocks round about
    if(!o.calm){const i=Math.round((p.x-L.O)/L.PITCH),j=Math.round((p.z-L.O)/L.PITCH),h=L.ROAD/2+2.4;for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)for(const s of[-1,1])for(const t of[-1,1]){const x=L.lineAt(i+a)+s*h,z=L.lineAt(j+b)+t*h;if(Math.hypot(x-p.x,z-p.z)<46)put(x+s*rand(0,5),z+t*rand(0,5))}}
    c.sort((a,b)=>b.s-a.s);c.length=Math.min(c.length,6);for(const k of c)if(!o.calm&&!G.phys.clear({x:q.x,y:(q.y||0)+1.5,z:q.z},{x:k.x,y:p.y+1.4,z:k.z},GR.WORLD))k.s+=9;c.sort((a,b)=>b.s-a.s);
    for(let i=0;i<Math.min(3,c.length);i++){const k=c[i],l=nav?.path(p.x,p.z,k.x,k.z,900);if(!l?.length||!okPath(p,l,q,lim)&&i<2)continue;n.path=l;n.pi=0;n.gs=sp;n.px=n.gx=k.x;n.pz=n.gz=k.z;n.pathT=1.5;n.jam=0;n.way=k;n.arr=false;return true}
    return false};
  // a doorway that is not on the other side of what he runs from
  S.doorFrom=(p,q,r)=>{let b=null,bs=-1e9;const d0=di(p,q);for(const D of DOORS()){if(!D.out||D.busy>2)continue;const dp=di(D.out,p);if(dp>r||dp<1)continue;const g=seg(p,D.out,q);if(g<Math.min(d0-1.5,7)||di(D.out,q)<Math.min(9,d0))continue;const s=-dp+rand(0,9)-D.busy*5;if(s>bs){bs=s;b=D}}return b};
  // ---------- more reactions ----------
  // keeps out of his way: the other side of the street, or a few steps to the wall
  R.more.avoid=(n,r,dt,end)=>{const p=n.ch.pos,q=r.p;if(!r.st){if(r.t<.05&&!S.escape(n,q,r.small?1.6:2.1,{a:r.small?3:9,b:r.small?6:22,calm:1})&&r.t<1){r.t=0;if((r.w0=(r.w0||0)+dt)>.6)return end();return true}r.st=1;if(!r.quiet&&di(p,q)<13&&Math.random()<.35)n.say('mind_avoid')}
    if((r.g=(r.g??1.1)-dt)<0){r.g=rand(1.6,3);n.glance(q,.9)}if(n.jam>.8)return end();if(n.arr&&r.t>.6||r.t>r.dur){n.hurry=G.time+8;return end()}return true};
  // that one there: to whoever stands beside him
  R.more.point=(n,r,dt,end)=>{const m=r.who;n.path=null;if(gone(m)||r.t>3.4)return end();if(r.t<.9)n.face=m.ch.pos;else n.face=r.p;if(!r.st&&r.t>.7){r.st=1;R.P(n,['point'],{fade:.2});n.say(r.ev==='robbed'?'mind_point_rob':r.ev==='killer'?'mind_point_kill':'mind_point',true);m.glance(r.p,3.5);if(R.rank(m)<2&&m.life?.k==='route'){m.life.ho=2.6;m.life.fc=r.p}}return true};
  // goes up to him and wants his money
  R.more.demand=(n,r,dt,end)=>{const pl=G.player,p=n.ch.pos,q=pl.ch.pos,d=di(p,q),M=n.mind.mem,I=R.id(n);const ring=()=>{r.then=null;end();if(!gone(n))R.start(n,R.cop(n,34)?'tell':'call',{p:V(q),why:'crime',D:M&&{...M.D}},.3)};
    if(!M||pl.dead)return end();if(pl.vehicle||d>26)return ring();if(gunOut()&&d<14){r.then='flee';return end()}n.face=q;
    if(d>1.9){n.goal(q.x,q.z,d>5?3.6:2.4);r.out=(r.out||0)+dt;if(!r.said&&d<9){r.said=1;say(n,M.what==='car'?'mind_car':'mind_demand')}if(r.out>14||n.jam>1.5){say(n,'mind_walkoff');return ring()}return true}
    n.path=null;r.on2=(r.on2||0)+dt;if(!r.st){r.st=1;R.P(n,['talk_angry','talk4'],{loop:true,fade:.25});if(!r.said){r.said=1;say(n,M.what==='car'?'mind_car':'mind_demand')}S.ask={n,r}}
    if(r.paid){say(n,'mind_paid');n.mind.mem=null;r.then=null;G.goodwill?.add?.(null,1.5,'helped');return end()}
    if(r.on2>4.5&&!r.two){r.two=1;say(n,'mind_demand2')}if(r.on2>8.5){if(I.bold>.6||n.mate&&!gone(n.mate)&&di(n.mate.ch.pos,p)<7){R.finish(n,true);G.fight.start(n,pl,{why:'again'});return true}say(n,'mind_walkoff');return ring()}return true};
  // it is over: hands on the knees, a look back, and then he goes on, or back to see
  R.more.breath=(n,r,dt,end)=>{n.path=null;n.face=r.t>.8?r.p:null;if(!r.st){r.st=1;R.P(n,['catch_breath','look_around'],{fade:.35})}if(G.time-R.loud<1&&di(n.ch.pos,r.p)<40){r.then='flee';return end()}if(r.t>r.dur){r.then=null;end();const m=S.of(n),F=m.from;m.from=null;if(!n.life&&n.amb&&F&&di(F,n.ch.pos)>12&&!gunOut()&&G.heat.lvl<2){/* he was on his way somewhere, or he wants to know */if(Math.random()<(m.sus>.5?.55:.35)){n.life={k:'route'};G.life.route(n,F.x,F.z,R.id(n).pace);stat('wentback');return true}}n.hurry=G.time+14;return true}return true};
  // ---------- pistols ----------
  S.has=n=>{if(n.jay||child(n))return false;if(n.gun)return n.gun.ammo>0&&n.gun.def.hold==='pistol'||n.gun.ammo>0;const m=S.of(n);m.hid??=carries({foul:n.foul||n.smuggler,keeper:n.owner&&/keeper|cashier/.test(n.role||''),x:Math.random()});return m.hid};
  S.give=(n,show,ammo=4+(Math.random()*5|0))=>{n.gun??=new Gun('pistol',{ammo,res:0});S.of(n).hid=true;if(show&&n.ch.weapon!==n.gun)n.ch.setWeapon(n.gun);return n.gun};
  // something happened that could make him pull it: true when he does. The die is cast once per occasion
  S.provoke=(n,foe,why,o={})=>{if(!plain(n)||n.vehicle||n.hop||n.shoot||old(n)&&why!=='rob'&&why!=='again'||inMission(n)||!foe?.ch||gone(foe))return false;const m=S.of(n);if(m.pW===why&&G.time<m.pT)return false;m.pW=why;m.pT=G.time+9;if(!S.has(n))return false;const I=R.id(n);if(!draws({why,bold:I.bold,foul:n.foul,drunk:n.drunk,x:Math.random()}))return false;stat('draw_'+why);return S.shoot(n,foe,{why,...o})};
  const inMission=n=>n.scripted||n.keep&&!!G.runner?.m;
  S.shoot=(n,foe,o={})=>{if(gone(n)||n.shoot||n.ally||n.team)return false;if(n.fight)G.fight.end(n,'q',true);if(n.rx)R.finish(n,true);if(!n.keep)G.life?.interrupt?.(n,6);else{n.duck=false;n.cower=false;n.pin=false;n.sat&&(n.ch.seated=false)}S.give(n,true);n.ch.stop?.(.15);n.gun.obj.visible=true;n.duck=false;n.path=null;n.ghost=false;
    n.shoot={foe,t:0,st:o.warn===0?'fight':'warn',w:o.warn??rand(1.5,2.6),max:o.max||rand(11,17),why:o.why||'',c:0,lt:G.time};n.st0=n.state;n.last=V(foe.ch.pos);n.lastT=G.time;n.tg=foe;n.tt=.5;n.los=true;n.react=rand(.25,.7);n.burst=0;n.cover=null;n.ct=rand(1.2,2.6);n.fallT=0;S.shooters.add(n);if(o.warn===0)n.state='combat';return true};
  // done with it. how: 'off' (put away), 'drop' (let go of it and run), 'empty'
  S.stop=(n,how='off')=>{const K=n.shoot;if(!K)return;n.shoot=null;S.shooters.delete(n);n.ch.aimT=0;n.duck=n.back=false;n.path=null;n.tg=null;n.cover=null;if(n.state==='combat')n.state=n.keep?'idle':n.o.state||'life';const p=K.foe?.ch?.pos;stat('gun_'+how);
    if(how==='off'){if(n.ch.weapon===n.gun)n.ch.setWeapon(null)}else S.drop(n);if(gone(n))return;if(n.keep){n.scaredT=0;if(how!=='off')n.flee(p||n.ch.pos);return}
    if(how==='off'){n.hurry=G.time+25;if(K.foe===G.player&&!n.foul)setTimeout(()=>!gone(n)&&R.start(n,'call',{p:V(pp()),why:'crime',D:desc(.8)}),1200)}else if(p)R.start(n,'flee',{p:V(p),dur:rand(11,16),lvl:1.1,said:1},.05)};
  S.drop=n=>{const w=n.ch.weapon;if(w&&!w.def.melee){const o=w.obj;n.ch.weapon=null;const q=G.pickups.weapon(w,o.position.clone(),new THREE.Vector3(rand(-1,1),.9,rand(-1,1)));q.ammo=Math.max(2,w.ammo);n.dropped=null;S.dropped=q}n.gun=null;S.of(n).hid=false};
  // hit while he has it in his hand
  S.hit=(n,src)=>{const K=n.shoot;if(!K||gone(n))return;if(holds({bold:R.id(n).bold,foul:n.foul,x:Math.random()})){if(src?.ch&&!gone(src)&&src!==K.foe){K.foe=src;n.tg=src}K.st='fight';n.state='combat';return}say(n,'gun_hit');S.stop(n,'drop')};
  S.gunStep=(n,dt)=>{const K=n.shoot,F=K.foe,ch=n.ch,p=ch.pos,pl=G.player,me=F===pl;K.t+=dt;if(gone(n)||!ch.weapon){n.shoot=null;S.shooters.delete(n);if(n.state==='combat')n.state=n.o.state||'life';return}
    if(gone(F)||me&&pl.dead||me&&pl.vehicle&&K.t>3){if(!me){const o=[...G.npcs].find(o=>o.civ===n&&!gone(o)&&di(o.ch.pos,p)<40);if(o){K.foe=n.tg=o;return}}S.stop(n,'off');return}
    if(n.gun.ammo<=0){if(!K.e){K.e=K.t+rand(.3,.7);G.audio.play('mech_dry',{pos:p})}if(K.t>K.e){say(n,'gun_empty');S.stop(n,'empty')}return}
    const q=F.ch.pos,d=di(p,q);if((K.lk=(K.lk||0)-dt)<0){K.lk=.25;K.sees=n.canSee(q,60,false);if(K.sees){K.lt=G.time;K.at=V(q)}S.alarm(n)}
    if(K.st==='warn'){n.path=null;n.face=q;ch.aimT=1;const e=1.3;n.pitch=damp(n.pitch||0,Math.atan2(q.y+1.15-p.y-e,Math.max(d,1)),9,dt);if(!K.said&&K.t>.3){K.said=1;say(n,K.why==='again'||K.why==='killer'?'gun_warn_again':n.foul?'gun_warn_foul':'gun_warn')}
      // keeps his distance while he shouts
      if(d<4.5){const a=Math.atan2(p.x-q.x,p.z-q.z),x=p.x+Math.sin(a)*1.4,z=p.z+Math.cos(a)*1.4;if(!navFor()?.blocked(x,z)&&!n.keep){n.back=true;n.path=[[x,z]];n.pi=0;n.gs=1.5}}else n.back=false;
      const danger=me?gunOut()||d<2.6||pl.swinging:!!(F.ch.weapon||F.fight?.foe===n);if(K.t>K.w&&danger||K.t>.9&&me&&pl.aiming&&pl.over===n&&gunOut()){K.st='fight';n.state='combat';n.react=rand(.05,.35);return}
      if(d>(me?17:46)||K.t>K.w+4.5&&!danger){say(n,'gun_off');S.stop(n,'off')}return}
    // the shooting itself is NPC.combat, cover and all
    if(G.time-K.lt>5.5||d>46){S.stop(n,n.foul?'drop':'off');return}if(K.t>K.max){say(n,'gun_empty');S.stop(n,'drop');return}n.state='combat';if(n.keep)n.cover??={x:n.home.x,z:n.home.z,low:false},n.ct=9;n.combat(dt)};
  // officers who see a civilian with a drawn pistol
  S.alarm=n=>{if((n.alT||0)>G.time||!G.law?.engage)return;n.alT=G.time+.5;for(const o of G.npcs){if(!o.tac||o.vehicle||o.hop||o.civ===n||o.state==='combat'&&!gone(o.tg)||o.fight)continue;const d=di(o.ch.pos,n.ch.pos);if(d>42||!o.canSee(n.ch.pos,42,d>14))continue;S.engage(o,n)}};
  S.engage=(o,n)=>{o.ev=null;o.pin=false;G.law.engage(o);o.civ=n;o.tg=n;o.tt=.6;o.last=V(n.ch.pos);o.lastT=G.time;o.react=rand(.5,1.2);if(!(S.cT>G.time)){S.cT=G.time+3;o.mute=0;o.constructor.bk=0;o.say('gun_civ',true)}};
  // for NPC.target: an officer who is dealing with an armed civilian. undefined = nothing of the kind, null = that is over
  S.civ=o=>{const c=o.civ;if(!c)return undefined;if(!gone(c)&&c.shoot)return c;o.civ=null;return G.heat.lvl>0?undefined:null};
  // ---------- behind a counter ----------
  // the till is empty, and he has a pistol under it
  S.keeper=(n,why,delay=rand(1.1,2.6))=>{setTimeout(()=>{if(gone(n)||!(G.inside||G.room)||n.friend)return;if(di(n.ch.pos,G.player.ch.pos)<14)S.provoke(n,G.player,why)},delay*1000)};
  // ---------- what they learn from ----------
  const mine=src=>src===G.player||src===G.player?.vehicle;
  G.bus.on('hit',h=>{const n=h.npc;/* hurt between a gunman and the police: nobody is to hunt the player for that */if(n&&h.src?.ch)n.cross=!mine(h.src)&&!!(h.src.shoot||h.src.civ);if(!n||n.jay||!mine(h.src))return;S.add(n,'hurt',.95)});
  G.bus.on('npcOut',(n,src)=>{n.shoot=null;S.shooters.delete(n);if(mine(src)&&!n.jay)crowd(n.ch.pos,20,'crime',n);friends(n,src)});
  G.bus.on('npcDead',(b,src,kind)=>{S.shooters.delete(b);b.shoot=null;if(!mine(src)&&(b.cross||src?.shoot||src?.civ))b.acc=true;if(mine(src)&&!b.foul)crowd(b.ch.pos,kind==='ko'?20:28,kind==='ko'?'crime':kind==='melt'||kind==='toxin'?'green':'killer',b);if(kind!=='ko')friends(b,src)});
  G.bus.on('crime',(k,p,o)=>{if(/^(bheem|toxin|melt)$/.test(k))crowd(p,18,'green',null);else if(/^(theft|breakin|vandal|shot|explosion)$/.test(k))crowd(p,/shot|expl/.test(k)?26:16,'crime',o?.victim)});
  G.bus.on('pulled',n=>S.add(n,'robbed',.95,{what:'car'}));
  // somebody he knows is lying there, and he has seen who did it
  const friends=(b,src)=>{if(b.jay||!src?.ch||gone(src))return;for(const n of G.npcs)if(n!==b&&!n.jay&&n.amb&&plain(n)&&!n.shoot&&(n===b.mate||b.mate===n||b.crew&&b.crew===n.crew)&&di(n.ch.pos,b.ch.pos)<16&&n.canSee(src.vehicle?src.vehicle.pos:src.ch.pos,30,false))S.provoke(n,src,'friend',{warn:0})};
  // the one prompt that belongs to a man who wants his money back
  const q={x:0,y:0,z:0,r:3,pri:-2.5,label:'',off:()=>{const a=S.ask;return!a||a.n.rx!==a.r||gone(a.n)},fn:()=>{const a=S.ask,M=a?.n.mind.mem;if(!M)return;const k=price(M);if((G.state.cash||0)<k){G.ui?.toast?.('You do not have that much');return}G.state.cash-=k;G.ui?.cash?.(-k);G.audio.play('cash',{vol:.5});a.r.paid=1;S.ask=null}};const price=M=>M.sum||=20+(roll({no:M.t|0},5)*9|0)*5;
  S.update=()=>{for(const n of S.shooters)if(gone(n)){n.shoot=null;n.duck=n.back=false;S.shooters.delete(n)}if(!q.in&&G.prompts){q.in=1;G.prompts.push(q)}const a=S.ask;if(a&&!q.off()){q.x=a.n.ch.pos.x;q.y=a.n.ch.pos.y;q.z=a.n.ch.pos.z;q.label=`Give them ${price(a.n.mind.mem)} kr`}else if(a)S.ask=null};
  S.clear=()=>{S.known.length=0;S.shooters.clear();S.ask=null};G.bus.on('playerDead',()=>{for(const n of[...S.shooters])S.stop(n,'off')});
  G.mind=S;return S}
export const goesForGun=(n,d)=>{const I=G.react.id(n);return!old(n)&&!child(n)&&answer({bold:I.bold,armed:true,drunk:n.drunk,foul:n.foul,d,x:Math.random()})==='fight'};
