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
 ['use','Use, talk, take','Hands','KeyE'],['enter','Get in or out of a car','Hands','KeyF','KeyE'],['gloves','Gloves on or off','Hands','KeyG'],['mask','Face on or off','Hands','KeyH'],['shoes','Shoes on or off','Hands','KeyK'],['trail','Burning steps','Hands','KeyO'],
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
  I.preset=name=>{const S=G.settings;S.controls=name==='laptop'?'laptop':'mouse';S.askedLaptop=true;Object.assign(S,name==='laptop'?{aimToggle:true,crouchToggle:true,sprintToggle:true,aimAssist:.8,camFollow:.8,keyTurn:1}:{aimToggle:false,crouchToggle:true,sprintToggle:false,aimAssist:.35,camFollow:.25,keyTurn:1});build();drop();G.ui?.saveSettings?.();G.bus.emit('controls',S.controls);return true};
  {const S=G.settings,d={controls:'mouse',aimToggle:false,crouchToggle:true,sprintToggle:false,aimAssist:.35,camFollow:.25,keyTurn:1,sensAim:1};for(const k in d)S[k]??=d[k]}
  // ---- pressing and letting go ----
  let aimT=0,runT=0;const now=()=>performance.now();
  const press=a=>{if(I.down.has(a))return;I.down.add(a);I.hit.add(a);if(a==='fire')I.fire=1;else if(a==='aim'){I.aimHeld=1;if(G.settings.aimToggle&&I.aim){I.aim=0;aimT=0}else{I.aim=1;aimT=now()}}else if(a==='sprint'&&G.settings.sprintToggle){if(I.run){I.run=0;runT=0}else{I.run=1;runT=now()}}};
  // toggle or hold decides itself: a short press stays on, a long one ends with the key
  const rel=a=>{if(!I.down.delete(a))return;if(a==='fire')I.fire=0;else if(a==='aim'){I.aimHeld=0;if(!G.settings.aimToggle||aimT&&now()-aimT>320)I.aim=0}else if(a==='sprint'&&runT&&now()-runT>600)I.run=0};
  const drop=()=>{I.down.clear();I.fire=I.aim=I.aimHeld=I.run=0};I.drop=drop;build();
  const typing=e=>/INPUT|SELECT|TEXTAREA/.test(e.target?.tagName||'');
  addEventListener('keydown',e=>{if(typing(e))return;const l=inv[e.code]||[e.code];if(!G.paused||l.includes('pause')||l.includes('map'))if(e.code!=='F5'&&e.code!=='F12'&&!e.ctrlKey&&!e.metaKey)e.preventDefault();if(e.repeat)return;I.cold=false;for(const a of l)press(a);relock(e.code)});
  // while Cmd is down a Mac never reports other keys going up: let go of everything
  addEventListener('keyup',e=>{if(/^Meta/.test(e.code))drop();for(const a of inv[e.code]||[e.code])rel(a)});
  addEventListener('blur',()=>{drop();I.cold=true});document.addEventListener('visibilitychange',()=>{if(document.hidden)drop()});
  // Pressing on the picture without the pointer lock: a click that only brings the window back does nothing else, any other click is meant
  el.addEventListener('mousedown',e=>{if(G.paused)return;let eat=false;if(!I.locked&&!I.nolock){eat=I.cold||!G.started||!I.had;I.lock(true)}I.cold=false;if(eat)return;if(e.button===1)e.preventDefault();score(e);for(const a of inv['Mouse'+e.button]||[])press(a)});
  addEventListener('mouseup',e=>{for(const a of inv['Mouse'+e.button]||[])rel(a)});el.addEventListener('contextmenu',e=>e.preventDefault());
  addEventListener('mousemove',e=>{if(G.paused)return;if(I.locked||I.nolock&&!I.touch){I.mx+=e.movementX;I.my+=e.movementY}
    // without the lock the pointer stops at the edge of the window, so resting it there keeps turning
    const x=e.clientX/innerWidth,y=e.clientY/innerHeight;I.edge=I.nolock&&!I.touch?[x<.03?-1:x>.97?1:0,y<.03?-1:y>.97?1:0]:null});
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
  document.addEventListener('pointerlockchange',()=>{const was=I.locked;I.locked=document.pointerLockElement===el;if(I.locked){I.had=true;miss=ask=0;if(!I.touch)I.nolock=false}else I.lostAt=now();if(was&&!I.locked&&!G.paused&&!G.ui?.modal)G.bus.emit('pause')});document.addEventListener('pointerlockerror',no);
  // ---- gamepad ----
  const pb=['jump','roll','reload','enter','shoulder','melee',0,0,'map','pause','sprint','crouch','use','gloves','kick','wheel'];const prev=[];let kt=0,kv=0,last=now();
  I.poll=()=>{const t=now(),dt=Math.min(.05,(t-last)/1000);last=t;if(I.edge&&I.nolock&&!G.paused&&!G.ui?.modal){I.mx+=I.edge[0]*11;I.my+=I.edge[1]*5}const p=[...(navigator.getGamepads?.()||[])].find(Boolean),D=I.down;let x=(D.has('right')?1:0)-(D.has('left')?1:0),y=(D.has('fwd')?1:0)-(D.has('back')?1:0);
    // arrow keys turn the view: slow at first so a tap corrects, fast when held
    const tx=(D.has('lookR')?1:0)-(D.has('lookL')?1:0),ty=(D.has('lookD')?1:0)-(D.has('lookU')?1:0),K=G.settings.keyTurn??1;kt=tx?Math.min(1,kt+dt/.45):0;kv=ty?Math.min(1,kv+dt/.5):0;I.turn.x=tx*K*(.55+2.35*kt*kt);I.turn.y=ty*K*(.4+.95*kv*kv);
    if(p){I.pad=p;const dz=v=>Math.abs(v)<.16?0:v;if(dz(p.axes[0])||dz(p.axes[1])){x=dz(p.axes[0]);y=-dz(p.axes[1])}I.mx+=dz(p.axes[2])*Math.abs(p.axes[2])*26;I.my+=dz(p.axes[3])*Math.abs(p.axes[3])*18;
      const both=!!(p.buttons[10]?.pressed&&p.buttons[11]?.pressed);if(both&&!prev.both)press('sense');else if(!both&&prev.both)rel('sense');prev.both=both;
      p.buttons.forEach((b,i)=>{const v=b.pressed||b.value>.35,a=i===7?'fire':i===6?'aim':pb[i];if(a){if(v&&!prev[i])press(a);if(!v&&prev[i])rel(a)}prev[i]=v})}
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
