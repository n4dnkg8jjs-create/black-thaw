// The light on him, small, under the middle of the screen: an eye that opens in the light and shuts in the dark. Who is about to notice him is drawn by js/ui/hud.js from G.notice.
// Data for others: G.stealth={signs:[{x,z,k 0..1,st,name}],light 0..1,noise 0..1,hid,facts,trail}. G.stealth.own=true silences this one.
import {G} from '../../core/game.js';
let box=null,eye,bar;
export function hudOn(){if(box||typeof document==='undefined')return;box=document.createElement('div');box.id='stealth';box.setAttribute('aria-hidden','true');box.style.cssText='position:fixed;left:50%;bottom:4.5%;transform:translateX(-50%);display:flex;gap:9px;align-items:center;pointer-events:none;z-index:6;filter:drop-shadow(0 0 3px #0009)';
  box.innerHTML='<svg width="30" height="18" viewBox="0 0 30 18"><path d="M1 9Q15-6 29 9Q15 24 1 9Z" fill="none" stroke="#f3f1ea" stroke-width="1.7"/><circle cx="15" cy="9" r="5" fill="#f3f1ea"/></svg><span style="display:block;width:64px;height:3px;background:#0007;overflow:hidden"><i style="display:block;height:100%;width:100%;transform-origin:0 0;background:#f3f1ea"></i></span>';
  (document.getElementById('hud')||document.body).appendChild(box);eye=box.querySelector('circle');bar=box.querySelector('i')}
export function hudOff(){box?.remove();box=null}
let w=-1,o='';
export function hudDraw(){const D=G.stealth;if(!box||!D)return;const n=D.own||G.cine||G.ui?.layer||G.ui?.modal||G.talk?.on?'none':'flex';if(n!==o)box.style.display=o=n;if(n==='none')return;const L=Math.round((D.hid?0:D.light)*25)/25;if(L===w)return;w=L;box.style.opacity=(.45+L*.5).toFixed(2);bar.style.transform=`scaleX(${L})`;eye.setAttribute('r',(1.4+L*4.2).toFixed(1))}
