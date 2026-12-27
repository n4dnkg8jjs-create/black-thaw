// Keyboard, mouse, trackpad, gamepad and touch mapped to named actions.
// Two layouts: `mouse` and `laptop` (everything works without a mouse button). What the player changed is kept per layout.
import {G} from './game.js';
// id, name in the settings, group, key with a mouse, key on a laptop
const T=[
 ['fwd','Forward','Moving','KeyW'],['back','Back','Moving','KeyS'],['left','Left','Moving','KeyA'],['right','Right','Moving','KeyD'],
 ['jump','Jump, climb, vault','Moving','Space'],['sprint','Run','Moving','ShiftLeft'],['crouch','Crouch','Moving','KeyC'],['roll','Roll, dodge','Moving','AltLeft','KeyX'],
 ['lookL','Look left','Looking','ArrowLeft'],['lookR','Look right','Looking','ArrowRight'],['lookU','Look up','Looking','ArrowUp'],['lookD','Look down','Looking','ArrowDown'],['shoulder','Other shoulder','Looking','KeyQ','KeyB'],
 ['fire','Shoot, hit','Fighting','Mouse0','KeyF'],['aim','Aim, block','Fighting','Mouse2','KeyQ'],['reload','Reload (hold: suppressor)','Fighting','KeyR'],['melee','Heavy blow, takedown','Fighting','KeyV'],['kick','Kick (hold: stamp)','Fighting','KeyX','KeyZ'],
 ['throw','Throw (hold to aim)','Fighting','KeyT'],['sense','Second heart','Fighting','KeyZ','Backquote'],['wheel','Choose a weapon','Fighting','Tab'],['order','Team: follow or wait (hold: go in)','Fighting','KeyP','Comma'],['view','Sights or shoulder view','Fighting','KeyU'],
 ['use','Use, talk, take','Hands','KeyE'],['enter','Get in or out of a car','Hands','KeyF','KeyE'],['gloves','False hands on or off','Hands','KeyG'],['mask','Face on or off','Hands','KeyH'],['shoes','Shoes on or off','Hands','KeyK'],['trail','Burning steps','Hands','KeyO'],
 ['light','Torch','Hands','KeyL'],['clean','Cover your traces','Hands','KeyN'],['surrender','Raise your hands','Hands','KeyY'],['horn','Horn','Hands','KeyB'],['car','Car keys: bring my car near','Hands','Digit0'],
 ['inv','Things you carry','Papers','KeyI'],['phone','Telephone','Papers','KeyJ'],['map','Map','Papers','KeyM'],['pause','Menu','Papers','Escape']];
export const ACTIONS=T.map(([id,name,group])=>({id,name,group}));
export const PRESETS={mouse:Object.fromEntries(T.map(r=>[r[0],r[3]])),laptop:Object.fromEntries(T.map(r=>[r[0],r[4]||r[3]]))};
// a second key that always works in that layout, unless the player gave it to something else
const ALSO={mouse:{sense:'Mouse1'},laptop:{fire:'Mouse0',aim:'Mouse2',sense:'KeyP'}},ALSO2={laptop:{fire:'Enter',aim:'ShiftRight'}};
// actions that never compete, so one key may do both
const PAIR=[['use','enter'],['shoulder','horn']],shared=(a,b)=>PAIR.some(p=>p.includes(a)&&p.includes(b));
export const BINDS={...PRESETS.mouse};
const NAMES={Mouse0:'Click',Mouse1:'Middle click',Mouse2:'Right click',ShiftLeft:'Shift',ShiftRight:'Right shift',AltLeft:'Alt',AltRight:'Right alt',ControlLeft:'Ctrl',ControlRight:'Right ctrl',MetaLeft:'Cmd',Backquote:'`',Minus:'-',Equal:'=',BracketLeft:'[',BracketRight:']',Semicolon:';',Quote:"'",Comma:',',Period:'.',Slash:'/',Backslash:'\\',ArrowLeft:'Left arrow',ArrowRight:'Right arrow',ArrowUp:'Up arrow',ArrowDown:'Down arrow',Escape:'Esc',CapsLock:'Caps lock',IntlBackslash:'<',Backspace:'Backspace'};
const cap=c=>NAMES[c]||c.replace(/^Key|^Digit/,'').replace(/^Numpad/,'Num ');
export const LABEL=a=>cap(BINDS[a]||a);
export const KEYNAME=cap;
export function initInput(el){
  const I={down:new Set(),hit:new Set(),mx:0,my:0,wheel:0,fire:0,aim:0,aimHeld:0,locked:false,pad:null,ax:{x:0,y:0},turn:{x:0,y:0},touch:false,capture:false,presets:['mouse','laptop']};
  const inv={},lap=()=>G.settings.controls==='laptop',box=()=>lap()?'bindsL':'binds',def=()=>PRESETS[lap()?'laptop':'mouse'];
  const index=()=>{for(const k in inv)delete inv[k];const put=(c,a)=>{if(c&&!(inv[c]??=[]).includes(a))inv[c].push(a)};for(const a in BINDS)put(BINDS[a],a);for(const L of[ALSO,ALSO2]){const m=L[lap()?'laptop':'mouse'];for(const a in m||{})if(!inv[m[a]])put(m[a],a)}};
  // standard keys, then what the player changed; an action nobody has moved gives way when its key was taken
  const FREE=['KeyO','KeyP','KeyI','KeyU','KeyB','KeyN','Semicolon','Comma','Period','Slash','Digit8','Digit9','Digit0'];
  const build=()=>{const D=def(),own=G.settings[box()]||{};Object.assign(BINDS,D);const mine=new Set();for(const a in own)if(a in D&&a!=='pause'&&typeof own[a]==='string'){BINDS[a]=own[a];mine.add(a)}
    for(const a in BINDS){if(mine.has(a))continue;const clash=[...mine].find(b=>BINDS[b]===BINDS[a]&&!shared(a,b));if(clash){const used=new Set(Object.values(BINDS)),f=[D[clash],...FREE].find(c=>!used.has(c));if(f)BINDS[a]=f}}index()};
  const keep=()=>{const b=G.settings[box()]={},D=def();for(const k in BINDS)if(BINDS[k]!==D[k])b[k]=BINDS[k]};
  // give an action another key; an action that already had that key takes the old one. Without a key: back to the standard
  I.rebind=(a,c)=>{if(!(a in BINDS)||a==='pause'||c==='Escape')return false;c??=def()[a];const old=BINDS[a];for(const o in BINDS)if(o!==a&&BINDS[o]===c&&!shared(o,a)){if(o==='pause')return false;BINDS[o]=old}BINDS[a]=c;keep();index();I.down.clear();return true};
  I.resetBinds=()=>{G.settings[box()]={};build();I.down.clear()};
  // a layout also brings the habits that fit it; they can all be changed one by one afterwards
  I.preset=name=>{const S=G.settings;S.controls=name==='laptop'?'laptop':'mouse';S.askedLaptop=true;Object.assign(S,name==='laptop'?{aimToggle:true,crouchToggle:true,sprintToggle:true,aimAssist:.8,camFollow:.8,keyTurn:1}:{aimToggle:false,crouchToggle:true,sprintToggle:false,aimAssist:.35,camFollow:0,keyTurn:1});build();drop();G.ui?.saveSettings?.();G.bus.emit('controls',S.controls);return true};
  {const S=G.settings,d={controls:'mouse',aimToggle:false,crouchToggle:true,sprintToggle:false,aimAssist:.35,camFollow:0,keyTurn:1,sensAim:1};for(const k in d)S[k]??=d[k];// with a mouse the view moves only when the mouse does
    if(!S.viewStill){S.viewStill=1;if(S.controls!=='laptop'&&S.camFollow===.25)S.camFollow=0}}
  // ---- pressing and letting go ----
  let aimT=0,runT=0;const now=()=>performance.now();
  const press=a=>{if(I.down.has(a))return;if(I.via)delete I.via[a];I.down.add(a);I.hit.add(a);if(a==='fire')I.fire=1;else if(a==='aim'){I.aimHeld=1;if(G.settings.aimToggle&&I.aim){I.aim=0;aimT=0}else{I.aim=1;aimT=now()}}else if(a==='sprint'&&G.settings.sprintToggle){if(I.run){I.run=0;runT=0}else{I.run=1;runT=now()}}};
  // toggle or hold decides itself: a short press stays on, a long one ends with the key
  const rel=a=>{if(!I.down.delete(a))return;if(a==='fire')I.fire=0;else if(a==='aim'){I.aimHeld=0;if(!G.settings.aimToggle||aimT&&now()-aimT>320)I.aim=0}else if(a==='sprint'&&runT&&now()-runT>600)I.run=0};
  const drop=()=>{I.down.clear();I.fire=I.aim=I.aimHeld=I.run=0};I.drop=drop;build();
  const typing=e=>/INPUT|SELECT|TEXTAREA/.test(e.target?.tagName||'');
  addEventListener('keydown',e=>{if(typing(e))return;const l=inv[e.code]||[e.code];if(!G.paused||l.includes('pause')||l.includes('map'))if(e.code!=='F5'&&e.code!=='F12'&&!e.ctrlKey&&!e.metaKey)e.preventDefault();if(e.repeat)return;I.cold=false;for(const a of l)press(a);relock(e.code)});
  // while Cmd is down a Mac never reports other keys going up: let go of everything
  addEventListener('keyup',e=>{if(/^Meta/.test(e.code))drop();for(const a of inv[e.code]||[e.code])rel(a)});
  addEventListener('blur',()=>{drop();I.cold=true});document.addEventListener('visibilitychange',()=>{if(document.hidden)drop()});
  // Pressing on the picture without the pointer lock: a click that only brings the window back does nothing else, any other click is meant
  el.addEventListener('mousedown',e=>{if(G.paused)return;let eat=false;if(!I.locked&&!I.nolock){eat=I.cold||!G.started||!I.had;I.lock(true)}I.cold=false;if(eat)return;if(e.button===1)e.preventDefault();score(e);for(const a of inv['Mouse'+e.button]||[])if(!I.down.has(a)){press(a);(I.via??={})[a]=e.button}});
  addEventListener('mouseup',e=>{for(const a of inv['Mouse'+e.button]||[])rel(a)});el.addEventListener('contextmenu',e=>e.preventDefault());
  // A browser sometimes reports one wild jump of the mouse, mostly right after it has taken hold of it: that is no movement of the hand.
  // And a button let go outside the window or over a menu may never be reported: the next movement tells
  let jm=0,lk=0;const BT=[1,4,2];
  addEventListener('mousemove',e=>{if(I.down.size&&!I.touch)for(const b of[0,1,2])if(!(e.buttons&BT[b]))for(const a of inv['Mouse'+b]||[])if(I.down.has(a)&&I.via?.[a]===b)rel(a);if(G.paused)return;const mv=Math.abs(e.movementX)+Math.abs(e.movementY),wild=mv>420&&mv>jm*8+120||I.locked&&now()-lk<60&&mv>60;jm=wild?jm*.5+110:mv;if(!wild&&(I.locked||I.nolock&&!I.touch)){I.mx+=e.movementX;I.my+=e.movementY}
    // without the lock the pointer stops at the edge of the window, so resting it there keeps turning
    const x=e.clientX/innerWidth,y=e.clientY/innerHeight;const q=I.nolock&&!I.touch?[x<.02?-1:x>.98?1:0,y<.02?-1:y>.98?1:0]:null;if(!q||!q[0]&&!q[1])I.edge=null;else{q[2]=I.edge&&I.edge[0]===q[0]&&I.edge[1]===q[1]&&!(e.movementX*q[0]>0||e.movementY*q[1]>0)?I.edge[2]:now();I.edge=q}});
  document.addEventListener('mouseleave',()=>{if(I.edge)I.edge=null});
  // a mouse wheel gives one step per notch; two fingers give a stream that runs on after they have left: one step per clear push
  let acc=0,wl=0,wq=0;addEventListener('wheel',e=>{score(e);if(G.paused)return;const t=now(),y=e.deltaMode===1?e.deltaY*33:e.deltaMode===2?e.deltaY*300:e.deltaY;if(t-wl>170){acc=0;wq=0}wl=t;const notch=!pad.on&&(Math.abs(y)>=80||e.deltaMode===1);acc+=y;if(notch||Math.abs(acc)>=(wq?260:36)){I.wheel+=Math.sign(acc||y);acc=0;wq++}},{passive:true});
  // ---- is there a mouse at all? asked once, on the first run ----
  const pad=I.trackpad={n:0,m:0,on:false};
  const score=e=>{if(e.type==='wheel'){const y=Math.abs(e.deltaY),w=Math.abs(e.wheelDeltaY||0);if(e.deltaMode===1||y>=80&&w%120===0)pad.m+=2;else if(e.deltaX!==0||y%1!==0||y<40)pad.n++;pad.on=pad.n>4&&pad.n>pad.m*3}else if(e.button===2||e.button===1)pad.m++;
    const S=G.settings;if(!S.askedLaptop&&!I.touch&&S.controls!=='laptop'&&G.started&&!G.cine&&pad.on&&pad.n>8){S.askedLaptop=true;G.bus.emit('suggestLaptop')}};
  // ---- the pointer lock ----
  // Browsers refuse it without a fresh click (after Esc, for one), so only two refused clicks in a row mean it cannot be had
  let miss=0,ask=0,by=false;const no=()=>{if(!ask)return;ask=0;if(by&&++miss>1)I.nolock=true};
  I.lock=click=>{ask=1;by=!!click;if(!el.requestPointerLock){I.nolock=true;return}try{const p=el.requestPointerLock();p?.catch?.(no)}catch{no()}};I.unlock=()=>document.exitPointerLock?.();
  // any key brings the lock back, so the first click after a menu or a talk is a shot and not a wasted one
  const relock=c=>{if(c==='Escape'||I.locked||I.nolock||I.touch||!I.had||!G.started||G.paused||G.cine||G.ui?.modal||G.ui?.layer||now()-(I.lostAt||0)<1300)return;I.lock()};
  document.addEventListener('pointerlockchange',()=>{const was=I.locked;I.locked=document.pointerLockElement===el;if(I.locked){lk=now();I.had=true;miss=ask=0;if(!I.touch)I.nolock=false}else I.lostAt=now();if(was&&!I.locked&&!G.paused&&!G.ui?.modal)G.bus.emit('pause')});document.addEventListener('pointerlockerror',no);
  // ---- gamepad ----
  const pb=['jump','roll','reload','enter','shoulder','melee',0,0,'map','pause','sprint','crouch','use','gloves','kick','wheel'];const prev=[];let kt=0,kv=0,last=now();
  // Wheels, pedals, headsets and worn-out sticks also report as controllers and would turn, jump and hit by themselves.
  // Only a proper controller counts, and only after it has been seen at rest and then somebody has pressed a button on it.
  const rest=new Map();const padOf=()=>{for(const p of navigator.getGamepads?.()||[]){if(!p||!p.connected||p.mapping!=='standard'||p.buttons.length<16)continue;let r=rest.get(p.index);const any=p.buttons.some(b=>b.pressed||b.value>.35),far=[0,1,2,3].some(i=>Math.abs(p.axes[i])>.3);
      if(!r||r.id!==p.id)rest.set(p.index,r={id:p.id,on:false,still:false});if(!r.on){if(!any&&!far)r.still=true;else if(r.still&&any)r.on=true}if(r.on)return p}return null};
  I.poll=()=>{const t=now(),dt=Math.min(.05,(t-last)/1000);last=t;if(I.edge&&I.nolock&&!G.paused&&!G.ui?.modal){{// it starts gently and stops by itself: a pointer forgotten at the edge must not spin him round
      const a=(t-I.edge[2])/1000,k=a<1.7?Math.min(1,a/.5)*Math.min(1,(1.7-a)/.3):0;I.mx+=I.edge[0]*9*k*dt*60;I.my+=I.edge[1]*4*k*dt*60}}const p=padOf(),D=I.down;let x=(D.has('right')?1:0)-(D.has('left')?1:0),y=(D.has('fwd')?1:0)-(D.has('back')?1:0);
    // arrow keys turn the view: slow at first so a tap corrects, fast when held
    const tx=(D.has('lookR')?1:0)-(D.has('lookL')?1:0),ty=(D.has('lookD')?1:0)-(D.has('lookU')?1:0),K=G.settings.keyTurn??1;kt=tx?Math.min(1,kt+dt/.45):0;kv=ty?Math.min(1,kv+dt/.5):0;I.turn.x=tx*K*(.55+2.35*kt*kt);I.turn.y=ty*K*(.4+.95*kv*kv);
    if(!p&&I.pad){I.pad=null;prev.fill(false);prev.both=false;for(const a of new Set([...pb,'fire','aim','sense']))if(a&&D.has(a)&&I.via?.[a]===-1)rel(a)}
    if(p){I.pad=p;const dz=v=>Math.abs(v)<.16?0:v;if(dz(p.axes[0])||dz(p.axes[1])){x=dz(p.axes[0]);y=-dz(p.axes[1])}I.mx+=dz(p.axes[2])*Math.abs(p.axes[2])*26;I.my+=dz(p.axes[3])*Math.abs(p.axes[3])*18;
      const both=!!(p.buttons[10]?.pressed&&p.buttons[11]?.pressed);if(both&&!prev.both)press('sense');else if(!both&&prev.both)rel('sense');prev.both=both;
      p.buttons.forEach((b,i)=>{const v=b.pressed||b.value>.35,a=i===7?'fire':i===6?'aim':pb[i];if(a){if(v&&!prev[i]){press(a);(I.via??={})[a]=-1}if(!v&&prev[i])rel(a)}prev[i]=v})}
    if(I.touch&&I.stick){x=I.stick.x;y=I.stick.y}I.ax.x=x;I.ax.y=y;
    if(!x&&!y&&!D.has('sprint'))I.run=0;I.sprint=G.settings.sprintToggle?(I.run||0):D.has('sprint')?1:0};
  I.end=()=>{I.hit.clear();I.mx=I.my=0;I.wheel=0};
  if('ontouchstart'in window&&matchMedia('(pointer:coarse)').matches)touch(I,el,press,rel);
  G.input=I;return I}
function touch(I,el,press,rel){I.touch=I.nolock=true;Object.assign(G.settings,{aimToggle:true,aimAssist:Math.max(.8,G.settings.aimAssist||0),camFollow:Math.max(.6,G.settings.camFollow||0)});const box=document.getElementById('touch');box.hidden=false;I.stick={x:0,y:0};let sid=null,sx,sy,lid=null,lx,ly;
  el.addEventListener('touchstart',e=>{e.preventDefault();for(const t of e.changedTouches){if(t.clientX<innerWidth*.42&&sid===null){sid=t.identifier;sx=t.clientX;sy=t.clientY}else if(lid===null){lid=t.identifier;lx=t.clientX;ly=t.clientY}}},{passive:false});
  el.addEventListener('touchmove',e=>{e.preventDefault();for(const t of e.changedTouches){if(t.identifier===sid){I.stick.x=Math.max(-1,Math.min(1,(t.clientX-sx)/55));I.stick.y=Math.max(-1,Math.min(1,(sy-t.clientY)/55))}if(t.identifier===lid){I.mx+=(t.clientX-lx)*2.2;I.my+=(t.clientY-ly)*2.2;lx=t.clientX;ly=t.clientY}}},{passive:false});
  const end=e=>{for(const t of e.changedTouches){if(t.identifier===sid){sid=null;I.stick.x=I.stick.y=0}if(t.identifier===lid)lid=null}};el.addEventListener('touchend',end);el.addEventListener('touchcancel',end);
  for(const b of box.querySelectorAll('button')){const a=b.dataset.a;b.addEventListener('touchstart',e=>{e.preventDefault();press(a)},{passive:false});b.addEventListener('touchend',e=>{e.preventDefault();rel(a)},{passive:false});b.addEventListener('touchcancel',()=>rel(a))}}
