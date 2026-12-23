// Keyboard, mouse, gamepad and touch mapped to named actions.
import {G} from './game.js';
export const BINDS={fwd:'KeyW',back:'KeyS',left:'KeyA',right:'KeyD',jump:'Space',sprint:'ShiftLeft',crouch:'KeyC',roll:'AltLeft',use:'KeyE',enter:'KeyF',reload:'KeyR',gloves:'KeyG',mask:'KeyH',kick:'KeyX',trail:'KeyZ',melee:'KeyV',map:'KeyM',wheel:'Tab',light:'KeyL',shoulder:'KeyQ',throw:'KeyT',horn:'KeyB',clean:'KeyN',shoes:'KeyK',surrender:'KeyY',phone:'KeyJ',view:'KeyU',pause:'Escape'};
export const LABEL=a=>(BINDS[a]||a).replace('Key','').replace('ShiftLeft','Shift').replace('AltLeft','Alt').replace('Digit','');
export function initInput(el){const I={down:new Set(),hit:new Set(),mx:0,my:0,wheel:0,fire:0,aim:0,locked:false,pad:null,ax:{x:0,y:0},touch:false};const inv={},DEF={...BINDS},index=()=>{for(const k in inv)delete inv[k];for(const k in BINDS)inv[BINDS[k]]=k};for(const k in G.settings.binds||{})if(k in BINDS&&k!=='pause')BINDS[k]=G.settings.binds[k];index();
  // give an action another key; an action that already had that key takes the old one. Without a key: back to the standard
  I.rebind=(a,c)=>{if(!(a in BINDS)||a==='pause'||c==='Escape')return false;c??=DEF[a];const o=inv[c];if(o&&o!==a){if(o==='pause')return false;BINDS[o]=BINDS[a]}BINDS[a]=c;const b=G.settings.binds={};for(const k in BINDS)if(BINDS[k]!==DEF[k])b[k]=BINDS[k];index();I.down.clear();return true};I.resetBinds=()=>{Object.assign(BINDS,DEF);G.settings.binds={};index()};
  const press=a=>{if(!I.down.has(a)){I.down.add(a);I.hit.add(a)}},rel=a=>I.down.delete(a);
  addEventListener('keydown',e=>{if(/INPUT|SELECT|TEXTAREA/.test(e.target.tagName))return;const a=inv[e.code]||e.code;if(!G.paused||a==='pause'||a==='map')if(e.code!=='F5'&&e.code!=='F12'&&!e.ctrlKey)e.preventDefault();if(!e.repeat)press(a)});
  addEventListener('keyup',e=>rel(inv[e.code]||e.code));addEventListener('blur',()=>{I.down.clear();I.fire=I.aim=0});
  el.addEventListener('mousedown',e=>{if(G.paused)return;if(!I.locked&&!I.nolock){I.lock(true);return}if(e.button===0){I.fire=1;I.hit.add('fire')}if(e.button===2){I.aim=1;I.hit.add('aim')}});
  addEventListener('mouseup',e=>{if(e.button===0)I.fire=0;if(e.button===2)I.aim=0});el.addEventListener('contextmenu',e=>e.preventDefault());
  addEventListener('mousemove',e=>{if(G.paused)return;if(I.locked||I.nolock&&!I.touch){I.mx+=e.movementX;I.my+=e.movementY}
    // without the lock the pointer stops at the edge of the window, so resting it there keeps turning
    const x=e.clientX/innerWidth,y=e.clientY/innerHeight;I.edge=I.nolock&&!I.touch?[x<.03?-1:x>.97?1:0,y<.03?-1:y>.97?1:0]:null});
  document.addEventListener('mouseleave',()=>{if(I.edge)I.edge=null});
  addEventListener('wheel',e=>{if(!G.paused)I.wheel+=Math.sign(e.deltaY)},{passive:true});
  // Browsers refuse the lock without a fresh click (after Esc, for one), so only two refused clicks in a row mean it cannot be had
  let miss=0,ask=0,by=false;const no=()=>{if(!ask)return;ask=0;if(by&&++miss>1)I.nolock=true};
  I.lock=click=>{ask=1;by=!!click;if(!el.requestPointerLock){I.nolock=true;return}try{const p=el.requestPointerLock();p?.catch?.(no)}catch{no()}};I.unlock=()=>document.exitPointerLock?.();
  document.addEventListener('pointerlockchange',()=>{const was=I.locked;I.locked=document.pointerLockElement===el;if(I.locked){miss=ask=0;if(!I.touch)I.nolock=false}if(was&&!I.locked&&!G.paused&&!G.ui?.modal)G.bus.emit('pause')});document.addEventListener('pointerlockerror',no);
  // gamepad
  const pb=['jump','roll','reload','enter','shoulder','melee',0,0,'map','pause','sprint','crouch','use','gloves','kick','wheel'];const prev=[];
  I.poll=()=>{if(I.edge&&I.nolock&&!G.paused&&!G.ui?.modal){I.mx+=I.edge[0]*11;I.my+=I.edge[1]*5}const p=[...(navigator.getGamepads?.()||[])].find(Boolean);let x=(I.down.has('right')?1:0)-(I.down.has('left')?1:0),y=(I.down.has('fwd')?1:0)-(I.down.has('back')?1:0);
    if(p){const dz=v=>Math.abs(v)<.16?0:v;if(dz(p.axes[0])||dz(p.axes[1])){x=dz(p.axes[0]);y=-dz(p.axes[1])}I.mx+=dz(p.axes[2])*Math.abs(p.axes[2])*26;I.my+=dz(p.axes[3])*Math.abs(p.axes[3])*18;
      p.buttons.forEach((b,i)=>{if(i===7){if(b.pressed&&!prev[i])I.hit.add('fire');if(b.pressed||prev[i])I.fire=b.pressed?1:0}else if(i===6){if(b.pressed||prev[i])I.aim=b.pressed?1:0}else if(pb[i]){if(b.pressed&&!prev[i])press(pb[i]);if(!b.pressed&&prev[i])rel(pb[i])}prev[i]=b.pressed})}
    if(I.touch&&I.stick){x=I.stick.x;y=I.stick.y}I.ax.x=x;I.ax.y=y};
  I.end=()=>{I.hit.clear();I.mx=I.my=0;I.wheel=0};
  if('ontouchstart'in window&&matchMedia('(pointer:coarse)').matches)touch(I,el,press,rel);
  G.input=I;return I}
function touch(I,el,press,rel){I.touch=I.nolock=true;const box=document.getElementById('touch');box.hidden=false;I.stick={x:0,y:0};let sid=null,sx,sy,lid=null,lx,ly;
  el.addEventListener('touchstart',e=>{e.preventDefault();for(const t of e.changedTouches){if(t.clientX<innerWidth*.42&&sid===null){sid=t.identifier;sx=t.clientX;sy=t.clientY}else if(lid===null){lid=t.identifier;lx=t.clientX;ly=t.clientY}}},{passive:false});
  el.addEventListener('touchmove',e=>{e.preventDefault();for(const t of e.changedTouches){if(t.identifier===sid){I.stick.x=Math.max(-1,Math.min(1,(t.clientX-sx)/55));I.stick.y=Math.max(-1,Math.min(1,(sy-t.clientY)/55))}if(t.identifier===lid){I.mx+=(t.clientX-lx)*2.2;I.my+=(t.clientY-ly)*2.2;lx=t.clientX;ly=t.clientY}}},{passive:false});
  const end=e=>{for(const t of e.changedTouches){if(t.identifier===sid){sid=null;I.stick.x=I.stick.y=0}if(t.identifier===lid)lid=null}};el.addEventListener('touchend',end);el.addEventListener('touchcancel',end);
  for(const b of box.querySelectorAll('button')){const a=b.dataset.a;b.addEventListener('touchstart',e=>{e.preventDefault();if(a==='fire'){I.fire=1;I.hit.add('fire')}else if(a==='aim')I.aim=I.aim?0:1;else press(a)},{passive:false});b.addEventListener('touchend',e=>{e.preventDefault();if(a==='fire')I.fire=0;else if(a!=='aim')rel(a)},{passive:false})}}
