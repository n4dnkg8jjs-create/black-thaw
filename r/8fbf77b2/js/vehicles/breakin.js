// Getting into cars that are not yours. Doors are locked: smash the side window (fast, loud), pick the lock (quiet, takes nerve),
// force it with a crowbar, or melt the lock with a bare hand. A car without its keys has to be hot-wired before it moves.
// player.enter(v) asks start(p,v) first; true means "I am dealing with it" and enter(v,true) follows once the door is open.
import * as THREE from 'three';
import {G} from '../core/game.js';import {LABEL} from '../core/input.js';const I=new Proxy({},{get:(_,k)=>G.input[k]});import {clamp,rand,smooth,lerp,wrapPi} from '../core/util.js';import {Vehicle} from './vehicle.js';import {doorSpot,crewOf} from './crew.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),PI2=Math.PI*2;
// pins to pick, chance that a parked one was left open, chance of an alarm when it is forced
const CAR={sedan:[2,.16,.25],sedan2:[4,.03,.8],suv:[3,.08,.6],van:[2,.14,.3],pickup:[2,.24,.12],truck:[3,.1,.3],patrol:[4,0,1],estate:[2,.2,.1],luxury:[5,.02,.9],taxi:[2,.05,.4],post:[2,.1,.3],ambulance:[2,.3,0],prison:[5,0,1],garbage:[3,.3,0],gritter:[3,.15,.2],tow:[3,.15,.2]};
const has=(v,k)=>!!v.sec?.[k],near=(v,r)=>G.focus&&v.pos.distanceTo(G.focus)<r;
// every car makes up its mind once
function sec(v){if(v.sec)return v.sec;const c=CAR[v.id],mine=v.owned||v.mission||!c||v===G.player?.vehicle;const busy=!!v.occ[0]||v.traffic&&v.auto;
  return v.sec={open:mine||Math.random()<(busy?.5:c[1]),keys:mine||busy||v.keep&&!v.unit||Math.random()<.05,pins:c?.[0]||2,alarm:c&&!busy?c[2]:0,said:false}}
const wasMine=v=>v.owned||v.mission;
let B=null,J=null,W=null,ring=null,css=false;
const say=t=>G.ui?.toast?.(t),snd=(id,p,o={})=>G.audio.play(id,{pos:p,...o});
const crime=(k,p,o)=>{try{G.heat.crime(k,p,o)}catch(e){G.oops?.(e)}};
// door of seat i in the world: a point at the handle or lock, and outwards
function door(v,i,h=.95){if(v.doorWorld){const d=v.doorWorld(i);if(d?.p&&d.n)return d}const s=i%2?-1:1,f=v.fwd(),l=Math.hypot(f.x,f.z)||1,n=V(f.z/l*s,0,-f.x/l*s),p=v.pos.clone().addScaledVector(n,v.d.s[0]+.02);p.x+=f.x/l*(v.seat.z-.28);p.z+=f.z/l*(v.seat.z-.28);p.y=(G.player.ch.pos.y||0)+h;return{p,n}}
const sideOf=(v,p)=>{const f=v.fwd();return(p.x-v.pos.x)*f.z-(p.z-v.pos.z)*f.x>=0?0:1};
const anim=(ch,names,o)=>{for(const n of names)if((n[0]==='!'||ch.has?.(n))&&(ch.pose&&n[0]!=='!'?ch.pose(n,o):ch.play(n.replace('!',''),o)))return n;return null};
function smash(v,i,dir){const d=door(v,i,1.25);if(v.windowGone?.(i))return;G.glass?.blame?.(G.player);v.breakWindow?.(i,dir);G.shake?.(.08)}
function alarm(v,t=22){if(v.dead||v.elec<.3||v.alarmT>0)return;v.alarmT=t;v.alarmN=0}
// ---------- one attempt at a door ----------
function begin(p,v,kind,i){const to=doorSpot(v,i,true)||doorSpot(v,i);if(!to){say('No room at the door');return false}
  if(to.distanceTo(p.ch.pos)>3.4)return false;J={p,v,kind,i,to,from:p.ch.pos.clone(),yaw0:p.ch.yaw,t:0,st:0};B.busy=true;p.busy=.2;p.ch.stop?.(.15);return true}
function done(open){if(!J)return;const{p,v,back}=J;J=null;if(back&&!open&&!p.dead)p.equip(back);B.busy=false;pinUI(false);p.ch.stop?.(.18);if(open&&!p.dead&&!v.dead&&!v.gone){sec(v).open=true;p.busy=0;const o=v.occ[0];if(o&&!o.ally&&o.ch)return drag(p,v,o);p.enter(v,true)}}
// pull the driver out by the collar, then take the seat
function drag(p,v,o){const to=p.ch.pos.clone();J={p,v,o,kind:'drag',i:0,to,from:to,yaw0:p.ch.yaw,t:0,st:0};B.busy=true;p.busy=.2;v.auto=false;if(v.driver)v.driver.off=true;Object.assign(v.in,{t:0,b:1,h:1})}
function tick(dt){const{p,v}=J,ch=p.ch;if(p.dead||p.cuffed||v.dead||v.gone||G.cine||p.vehicle||p.lastHurt<dt*1.5&&J.kind==='pick')return done(false);J.t+=dt;p.busy=.2;ch.vel.set(0,0,0);
  // step up to the door and face it
  const k=smooth(0,.28,J.t),d=door(v,J.i),yaw=Math.atan2(-d.n.x,-d.n.z);if(J.st<9&&k<=1){ch.pos.x=lerp(J.from.x,J.to.x,k);ch.pos.z=lerp(J.from.z,J.to.z,k);ch.yaw=J.yaw0+wrapPi(yaw-J.yaw0)*k}
  if(v.lv&&Math.hypot(v.lv.x,v.lv.z)>1.6)return done(false);if(J.t<.28)return;
  const t=J.t-.28;
  if(J.kind==='try'){if(!J.st){J.st=1;anim(ch,['!Interact'],{rate:1.5});snd('gear',d.p,{vol:.7});sec(v).said=true}if(t>.45){say('Locked. F again smashes the window');done(false)}return}
  if(J.kind==='smash'){if(!J.st){J.st=1;const c=anim(ch,[p.cur&&!p.cur.def.melee?'gun_butt':'elbow_window','!Punch_Cross'],{fade:.06});J.hit=/^[a-z]/.test(c||'')?.41:.26}
    if(J.st===1&&t>J.hit){J.st=2;smash(v,J.i,d.n.clone().negate());G.stats?.xp('strength',1);crime('breakin',d.p,{loud:25});if(Math.random()<sec(v).alarm)alarm(v);const o=v.occ[0];if(o&&o!==p){G.bus.emit('carjack',v,'smash')}else if(!p.gloved){G.bus.emit('clue',d.p,'hand')}}
    if(t>J.hit+.5){J.st=9;snd('gear',d.p,{vol:.5});done(true)}return}
  if(J.kind==='force'){if(!J.st){J.st=1;if(p.guns.crowbar&&p.slot!=='crowbar'){J.back=p.slot;p.equip('crowbar')}anim(ch,['pry','!Push_Loop'],{loop:true});snd('scrape',d.p,{vol:.4})}if(t>1.5){snd('door_metal',d.p,{vol:.7});G.bus.emit('noise',d.p,13,p);crime('breakin',d.p,{loud:12});if(Math.random()<sec(v).alarm*.6)alarm(v);done(true)}return}
  if(J.kind==='drag'){if(!J.st){J.st=1;anim(ch,['drag_out','!Interact'],{fade:.1});if(J.o.dead||J.o.vehicle!==v){J.o=null}else{v.take(J.o);J.o.carjacked?.(p);v.wasTraffic=true;snd('struggle',d.p,{vol:.6})}}if(t>(J.o?1.2:.1)){const q=J;J=null;B.busy=false;p.busy=0;p.ch.stop?.(.15);if(!q.v.dead&&!q.v.gone)p.enter(q.v,true)}return}
  // picking: the pin sits in a window of the ring; press when the marker is inside it
  if(!J.st){J.st=1;anim(ch,['pick_lock','!Fixing_Kneeling'],{loop:true});J.n=0;J.miss=0;J.a=-1;pin();pinUI(true)}
  if(['fwd','back','left','right','enter'].some(q=>I.hit.has(q)))return done(false);
  J.a+=dt*J.sp*J.dir;const w=(()=>{let q=(J.a-J.c)%PI2;if(q>Math.PI)q-=PI2;if(q<-Math.PI)q+=PI2;return q})();J.flash=Math.max(0,(J.flash||0)-dt*4);
  if(t>.35&&(I.hit.has('use')||I.hit.has('jump'))){if(Math.abs(w)<J.w){J.n++;J.flash=1;J.ok=true;snd('gun_cock',d.p,{vol:.35,rate:1.7});if(J.n>=sec(v).pins){G.stats?.xp('nerve',4);snd('gear',d.p,{vol:.8});return done(true)}pin()}
    else{J.miss++;J.flash=1;J.ok=false;snd('impact_metal',d.p,{vol:.3,rate:1.8});if(J.miss>=4){if(sec(v).alarm>.2&&Math.random()<sec(v).alarm){alarm(v);crime('breakin',d.p,{loud:45})}else say('The pick has bent. Try again');return done(false)}}}
  if((J.look=(J.look||0)-dt)<0){J.look=1.1;crime('breakin',d.p,{quiet:true})}draw()}
function pin(){const s=G.stats?.get('nerve')??3;J.c=rand(0,PI2);J.w=clamp(.23+s*.022-J.n*.018,.17,.5);J.sp=2.3+J.n*.38;J.dir=J.n%2?-1:1;if(Math.abs(((J.a-J.c)%PI2+PI2)%PI2)<1.2)J.a+=2.4}
// ---------- the lock on screen ----------
function pinUI(on){if(!on){if(ring){ring.classList.remove('on')}return}
  if(!css){css=true;const s=document.createElement('style');s.textContent='#pinr{position:fixed;left:50%;top:58%;width:148px;height:172px;margin:-74px 0 0 -74px;opacity:0;transform:scale(.94);transition:opacity .16s,transform .16s;pointer-events:none;z-index:6;text-align:center;color:#dfe6e3;font:500 15px "Hakk Tal","Barlow Condensed",sans-serif}#pinr div,#pinr span{display:inline-block;background:#101a17;padding:2px 9px}#pinr.on{opacity:1;transform:none}#pinr canvas{width:148px;height:148px;display:block}@media(prefers-reduced-motion:reduce){#pinr{transition:none}}';document.head.append(s)}
  if(!ring){ring=document.createElement('div');ring.id='pinr';ring.innerHTML='<canvas width="296" height="296"></canvas><span></span>';document.body.append(ring);ring.c=ring.firstChild.getContext('2d')}ring.lastChild.textContent=`${G.input.touch?'Tap use':LABEL('use')} when the pin lines up`;ring.classList.add('on')}
function draw(){const c=ring.c,n=sec(J.v).pins;c.clearRect(0,0,296,296);c.save();c.translate(148,148);c.lineCap='butt';c.fillStyle='#101a17';c.beginPath();c.arc(0,0,140,0,PI2);c.fill();
  c.lineWidth=34;c.strokeStyle='rgba(16,26,23,.86)';c.beginPath();c.arc(0,0,112,0,PI2);c.stroke();c.lineWidth=2;c.strokeStyle='rgba(223,230,227,.45)';c.beginPath();c.arc(0,0,112,0,PI2);c.stroke();c.lineWidth=16;c.strokeStyle=J.flash>0&&!J.ok?'#b92d18':'#f2b22a';c.beginPath();c.arc(0,0,112,J.c-J.w,J.c+J.w);c.stroke();
  c.strokeStyle='#dfe6e3';c.lineWidth=5;c.beginPath();c.moveTo(Math.cos(J.a)*94,Math.sin(J.a)*94);c.lineTo(Math.cos(J.a)*130,Math.sin(J.a)*130);c.stroke();
  for(let i=0;i<n;i++){const x=(i-(n-1)/2)*30;c.fillStyle='rgba(16,26,23,.86)';c.fillRect(x-11,-30,22,48);c.fillStyle=i<J.n?'#f2b22a':'rgba(223,230,227,.55)';c.fillRect(x-7,i<J.n?-26:-14,14,i<J.n?40:28)}c.restore()}
// ---------- behind the wheel without a key ----------
function wire(dt){const p=G.player,v=p.vehicle;if(!v||p.vseat>0||!v.sec||v.sec.keys){if(W){W=null;hud(null)}return}
  if(!W||W.v!==v){W={v,t:0,d:clamp(3.3-(G.stats?.get('nerve')??3)*.14,1.7,3.3),s:.5};anim(p.ch,['hotwire'],{loop:true})}
  W.t+=dt;if((W.s-=dt)<0){W.s=rand(.35,.8);const q=v.seatWorld(0);q.y+=.1;snd('electric',q,{vol:.35});G.fx?.burst?.(q.addScaledVector(v.fwd(),.5),3,{sp:1.2,life:.25,s0:.015,s1:.005,c:0xffe2a0,g:6})}
  hud('Hot-wiring',W.t/W.d);if(W.t>=W.d){v.sec.keys=true;W=null;hud(null);snd('engine_start',v.pos);p.ch.play('Driving_Loop',{loop:true,fade:.3});if(v.alarmT>3)v.alarmT=3}}
let bar=null;function hud(t,k){if(!t){if(bar)bar.style.opacity=0;return}if(!bar){bar=document.createElement('div');bar.style.cssText='position:fixed;left:50%;bottom:33%;width:180px;margin-left:-90px;pointer-events:none;z-index:6;color:#dfe6e3;background:#101a17;padding:7px 10px 9px;font:500 16px "Hakk Tal","Barlow Condensed",sans-serif;text-align:center;transition:opacity .2s';bar.innerHTML='<span></span><i style="display:block;height:4px;margin-top:5px;background:rgba(223,230,227,.22)"><b style="display:block;height:100%;background:#f2b22a;transform-origin:left"></b></i>';document.body.append(bar)}
  bar.style.opacity=1;if(bar.t!==t)bar.firstChild.textContent=bar.t=t;bar.querySelector('b').style.transform=`scaleX(${clamp(k,0,1)})`}
// the pedals do nothing until the engine runs
const step0=Vehicle.prototype.step;Vehicle.prototype.step=function(h){if(this.sec&&!this.sec.keys&&this.occ[0]===G.player){const q=this.in;q.t=0;q.up=0}return step0.call(this,h)};
// ---------- prompts and the bare hand ----------
const PP={x:0,y:0,z:0,r:1.7,pri:.45,hold:0,label:'Pick the lock',off:()=>!PP.v||B.busy||!!G.player.vehicle,fn:()=>{const v=PP.v;if(v&&!v.dead)begin(G.player,v,G.player.guns.crowbar?'force':'pick',PP.i)}},LOCK={x:0,y:0,z:0,what:'lock',hp:1,time:1.6,r:.15,onMelt(){const v=LOCK.v;if(!v)return;sec(v).open=true;snd('gear',v.pos,{vol:.6});say('The lock runs down the door');crime('breakin',v.pos,{quiet:true})}};
let nt=0;const target=p=>{let b=null,bd=2.6;for(const v of G.vehicles){if(v.dead||v.gone||!CAR[v.id]||v.dist>12&&v.dist!==undefined&&!near(v,12))continue;const l=v.obj.worldToLocal(V(p.x,p.y+.8,p.z)),d=Math.hypot(Math.max(0,Math.abs(l.x)-v.d.s[0]),Math.max(0,Math.abs(l.z)-v.d.s[2]));if(d<bd){bd=d;b=v}}return b};
function look(){const p=G.player;if(!G.prompts.includes(PP))G.prompts.push(PP);const T=G.toxin.meltables,i=T.indexOf(LOCK);let v=!p.vehicle&&!p.dead&&!G.inside&&!B.busy?target(p.ch.pos):null;if(v&&(sec(v).open||v.occ[0]||v.traffic&&v.auto||Math.hypot(v.lv.x,v.lv.z)>.6))v=null;PP.v=v;
  if(!v){if(i>=0)T.splice(i,1);LOCK.v=null;return}PP.i=sideOf(v,p.ch.pos);const d=door(v,PP.i,.9);PP.x=d.p.x+d.n.x*.4;PP.z=d.p.z+d.n.z*.4;PP.y=p.ch.pos.y;PP.label=p.guns.crowbar?'Force the door':'Pick the lock';
  LOCK.x=d.p.x;LOCK.y=d.p.y;LOCK.z=d.p.z;if(LOCK.v!==v){LOCK.v=v;LOCK.hp=1;LOCK.done=false}if(i<0)T.push(LOCK)}
export function initBreakin(){if(B)return B;B=G.breakin={busy:false,sec,alarm,get now(){return J},locked:v=>!!CAR[v.id]&&!sec(v).open&&!wasMine(v),
    // what the F prompt should say
    label(v){const n=v.d.name.replace(/^(City|Harbour)/,c=>c.toLowerCase()),s=sec(v);if(wasMine(v)||s.open||!CAR[v.id])return(v.occ[0]&&v.occ[0]!==G.player||v.traffic&&v.auto?'Take the ':'Get in the ')+n;return s.said||v.occ[0]?'Smash the window':'Try the '+n},
    start(p,v){if(B.busy)return true;if(v.dead||v.gone||!CAR[v.id])return false;const s=sec(v);if(wasMine(v))s.open=s.keys=true;const sp=Math.hypot(v.lv.x,v.lv.z);if(sp>3.2){if(!v.occ[0]&&!v.unit){v.in.t=0;v.in.b=1;v.in.h=1;roll={v,t:4}}return true}if(v.traffic&&v.auto&&!v.occ[0])crewOf(v);
      if(s.open||v.windowGone?.(sideOf(v,p.ch.pos))){if(v.occ[0]||v.traffic&&v.auto)G.bus.emit('carjack',v,'door');s.open=true;const o=v.occ[0];if(o&&!o.ally&&o.ch&&sp<1.6){drag(p,v,o);return true}return false}
      return begin(p,v,s.said||v.occ[0]||v.traffic&&v.auto?'smash':'try',sideOf(v,p.ch.pos))||true},
    cancel(){done(false)},dbg:()=>J&&J.kind==='pick'&&J.c!==undefined?{hit:Math.abs(((J.a-J.c)%PI2+PI2+Math.PI)%PI2-Math.PI)<J.w*.6,n:J.n}:null};
  G.bus.on('entered',v=>{const s=sec(v);s.open=true;if(v.wasTraffic||wasMine(v))s.keys=true});return B}
let roll=null; // asked for a car that still rolls with nobody in it: it brakes, and he gets in when it is slow enough
function rolling(dt){const{v}=roll,p=G.player;if((roll.t-=dt)<0||v.gone||v.dead||v.occ[0]||p.vehicle||p.dead||p.hop||G.cine||Math.hypot(v.pos.x-p.ch.pos.x,v.pos.z-p.ch.pos.z)>v.d.s[2]+4){roll=null;return}v.in.b=1;if(Math.hypot(v.lv.x,v.lv.z)<1.6&&v.doorSide?.(p.ch.pos)!==false){roll=null;p.enter(v)}}
export function updateBreakin(dt){if(roll)rolling(dt);if(!B||!G.started)return;/* a finished action leaves a hair below zero, which other code reads as still busy */if(G.player.busy<0)G.player.busy=0;if(J)tick(dt);if((nt-=dt)<0){nt=.15;look()}wire(dt);
  for(const v of G.vehicles)if(v.alarmT>0){v.alarmT-=dt;if(v.dead||v.gone||v.elec<.3){v.alarmT=0;continue}if((v.alarmN-=dt)<=0){v.alarmN=.85;v.alarmF=!v.alarmF;G.audio.play('car_horn',{pos:v.pos,rate:1.18,vol:.7});if(v.alarmF&&near(v,60)){const c=v.pos.clone();c.y+=.7;for(const s of[1,-1]){const q=c.clone().addScaledVector(v.fwd(),v.d.s[2]*s);G.fx?.p?.(q.x,q.y,q.z,0,0,0,.35,.5,.2,0xffa030,.55)}}if((v.alarmC=(v.alarmC||0)+1)%4===1)G.bus.emit('noise',v.pos,24,null)}}}
