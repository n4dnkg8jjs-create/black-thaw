// Moving through menus with arrow keys or a gamepad: the nearest control in that direction takes the focus.
import {G} from '../core/game.js';
const SEL='button:not(:disabled),input:not(:disabled),select,[tabindex="0"]';
export function initNav(U){const vis=e=>e.offsetWidth>0&&e.offsetHeight>0&&getComputedStyle(e).visibility!=='hidden',// the title screen counts as a window as well
  title=()=>{if(G.started)return null;const t=document.getElementById('tm');return t&&!t.hidden?t:null},top=()=>U.modal||U.layer||title(),list=()=>[...top()?.querySelectorAll?.(SEL)||[]].filter(vis),first=()=>U.modal?.querySelector('[aria-selected=true]')||U.modal?.querySelector('[data-first]')||(U.modal?.classList.contains('faces')?U.modal.querySelector('.sh button:not(:disabled)'):null)||list()[0];
  const move=(dx,dy)=>{const a=document.activeElement,L=list();if(!L.length)return;const root=top();if(!root.contains(a)||a===root)return first()?.focus();const r=a.getBoundingClientRect(),cx=(r.left+r.right)/2,cy=(r.top+r.bottom)/2;let b=null,m=1e9;for(const e of L){if(e===a)continue;const q=e.getBoundingClientRect(),x=(q.left+q.right)/2,y=(q.top+q.bottom)/2;
      // distance along the way counts once, off to the side counts more; overlap in the other axis counts nothing
      const along=dx?(dx>0?q.left-r.right:r.left-q.right):(dy>0?q.top-r.bottom:r.top-q.bottom),fwd=dx?(x-cx)*dx:(y-cy)*dy;if(fwd<=2||along<-Math.min(dx?q.width:q.height,dx?r.width:r.height)*.6)continue;const side=dx?Math.max(0,Math.max(q.top-r.bottom,r.top-q.bottom)):Math.max(0,Math.max(q.left-r.right,r.left-q.right));const k=Math.max(0,along)+side*3+(dx?Math.abs(y-cy):Math.abs(x-cx))*.12;if(k<m){m=k;b=e}}
    if(b){b.focus();b.scrollIntoView({block:'nearest'})}else if(dy){let e=root.querySelector('.body');for(const q of[e,...e?.querySelectorAll('*')||[]])if(q&&q.scrollHeight>q.clientHeight+4&&/auto|scroll/.test(getComputedStyle(q).overflowY)){q.scrollBy({top:dy*110,behavior:'auto'});break}}};
  // up and down pass over a list of choices, left and right turn it; opened with Enter or the mouse it works as usual
  let pop=null;const turn=(e,d)=>{const i=e.selectedIndex+d;if(i<0||i>=e.options.length)return;e.selectedIndex=i;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))};addEventListener('mousedown',e=>pop=e.target.tagName==='SELECT'&&pop!==e.target?e.target:null,true);addEventListener('change',()=>pop=null,true);addEventListener('focusout',()=>pop=null,true);
  const nudge=(e,d)=>{const s=(+e.step||.01)*(e.max-e.min>3?1:2);e.value=+e.value+d*s;e.dispatchEvent(new Event('input',{bubbles:true}))};
  addEventListener('keydown',e=>{const root=top();if(!root||e.defaultPrevented&&!/^(Arrow|Tab$|Enter$| $)/.test(e.key))return;const a=document.activeElement,k={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
    if(k&&!U.modal&&!U.layer&&root.contains(a))return; // the title moves its own list
    if((e.key==='Enter'||e.key===' ')&&!G.paused&&a?.tagName==='BUTTON'&&root.contains(a)){e.preventDefault();if(!e.repeat)a.click();return}
    if(a?.tagName==='SELECT'){if(pop===a){if(e.key==='Escape'||e.key==='Enter')pop=null;return}if(e.key==='Enter'||e.key===' '){pop=a;return}if(k&&e.altKey)return;if(k&&k[0]){e.preventDefault();return turn(a,k[0])}}
    if(k){if(a?.type==='range'&&k[0])return;e.preventDefault();move(...k)}
    else if(e.key==='Tab'){const L=list();if(!L.length)return;e.preventDefault();const i=L.indexOf(a);(i<0?first():L[(i+(e.shiftKey?-1:1)+L.length)%L.length])?.focus()}
    else if((e.code==='KeyQ'||e.code==='KeyE')&&U.modal?.o?.tab&&pop!==a){e.preventDefault();U.modal.o.tab(e.code==='KeyQ'?-1:1)}});
  // gamepad: buttons are edge-triggered, directions repeat while held
  const prev=[];let rep=0,dir='',on=null;return dt=>{const p=navigator.getGamepads?.();let g=null;if(p)for(const q of p)if(q){g=q;break}if(!g)return;const B=i=>!!g.buttons[i]?.pressed,hit=i=>B(i)&&!prev[i],ax=i=>Math.abs(g.axes[i]||0)<.3?0:g.axes[i];
    // the button that opened a window must not also act inside it
    if(on!==top()){on=top();for(let i=0;i<g.buttons.length;i++)prev[i]=B(i)}
    if(on){const map=U.mapView&&U.modal?.o?.at?.()==='Map'&&!document.activeElement?.closest?.('.tabs,.mside,.mfil,.mzoom'),x=B(15)?1:B(14)?-1:0,y=B(13)?1:B(12)?-1:0,sx=ax(0),sy=ax(1);
      if(map)U.mapView.pad(sx+ax(2),sy+ax(3),(B(7)?1:0)-(B(6)?1:0),hit(0));let mx=x,my=y;if(!map&&!mx&&!my){if(Math.abs(sx)>.5)mx=Math.sign(sx);else if(Math.abs(sy)>.5)my=Math.sign(sy)}const d=mx+','+my;if(mx||my){rep-=dt;if(d!==dir||rep<=0){const a=document.activeElement;if(a?.type==='range'&&mx)nudge(a,mx);else if(a?.tagName==='SELECT'&&mx)turn(a,mx);else move(mx,my);rep=d!==dir?.38:.11}dir=d}else dir='';
      if(!map&&hit(0)){const a=document.activeElement;if(a&&a!==document.body&&top()?.contains(a))a.click();else first()?.focus()}if((hit(1)||hit(9)||hit(8))&&U.modal&&!U.modal.o.hard)U.close();if(U.modal?.o?.tab){if(hit(4))U.modal.o.tab(-1);if(hit(5))U.modal.o.tab(1)}}
    for(let i=0;i<g.buttons.length;i++)prev[i]=B(i)}}
