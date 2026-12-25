// The page ?film=opening: only the film, played live on this device, with the pictures per second it really reaches.
import {G} from '../core/game.js';
const CSS=`#fp{position:fixed;inset:0;z-index:70;display:grid;align-content:end;padding:clamp(24px,7vh,84px) clamp(20px,6vw,110px);background:#0b1213 center/cover;color:#e4eae7;font-family:"Schibsted Grotesk","Barlow Semi Condensed",sans-serif;transition:opacity .6s}
#fp::before{content:"";position:absolute;inset:0;background:linear-gradient(to top,rgba(6,10,11,.92),rgba(6,10,11,.35) 55%,rgba(6,10,11,.1))}#fp>*{position:relative}#fp.off{opacity:0;pointer-events:none}
#fp h1{font:700 clamp(44px,9vh,92px)/1 Hakk,"Barlow Condensed",sans-serif;margin:0 0 12px}#fp p{margin:0 0 22px;max-width:34em;font-size:clamp(17px,2.4vh,21px);line-height:1.45}
#fp .r{display:flex;flex-wrap:wrap;gap:14px;align-items:center}#fp button{font:600 18px/1 "Schibsted Grotesk",sans-serif;padding:15px 24px;border:0;background:#e4eae7;color:#0f1718;cursor:pointer}#fp button.s{background:transparent;color:inherit;box-shadow:inset 0 0 0 1px rgba(228,234,231,.55)}
#fp button:disabled{opacity:.55;cursor:default}#fp button:focus-visible{outline:3px solid #f2b22a;outline-offset:3px}#fps{position:fixed;right:12px;top:10px;z-index:69;font:500 14px/1 "Schibsted Grotesk",sans-serif;font-variant-numeric:tabular-nums;color:#e4eae7;text-shadow:0 1px 3px #000}`;
// o: {ready: promise, play: async()=>{}} -> {progress(k)}
export function filmPage(o){const st=document.createElement('style');st.textContent=CSS;const e=document.createElement('main');e.id='fp';e.style.backgroundImage='url(assets/ui/load_01.webp)';
  e.innerHTML=`<h1>Black Thaw</h1><p id="fpt">The opening film. It runs live on this device, so you see it at the full frame rate your device can reach. Sound on, please.</p><div class="r"><button id="fpb" disabled>Loading</button><button id="fpg" class="s">Go to the game</button></div>`;document.head.append(st);document.body.append(e);
  fetch('assets/ui/load.json').then(r=>r.json()).then(l=>{if(l[0]?.f)e.style.backgroundImage=`url(assets/ui/${l[0].f})`}).catch(()=>{});
  const b=e.querySelector('#fpb'),t=e.querySelector('#fpt'),f=document.createElement('div');f.id='fps';f.hidden=true;document.body.append(f);let on=false,last=0,n=0,t0=0,acc=[],ready=false;
  const beat=x=>{if(!on)return;requestAnimationFrame(beat);if(last){const d=x-last;if(d<1000)acc.push(d);n++}last=x;if(x-t0>500){f.textContent=Math.round(n*1000/(x-t0))+' fps';t0=x;n=0}};
  const run=async()=>{b.disabled=true;e.classList.add('off');f.hidden=false;acc=[];last=n=0;t0=performance.now();on=true;requestAnimationFrame(beat);let ok=true;try{await o.play()}catch(x){ok=false;G.oops?.(x)}on=false;f.hidden=true;
    const s=acc.slice().sort((a,c)=>a-c),av=acc.length?1000/(acc.reduce((a,c)=>a+c,0)/acc.length):0,lo=s.length?1000/s[Math.floor(s.length*.99)]:0;t.textContent=ok?`On this device: ${Math.round(av)} frames per second on average, ${Math.round(lo)} in the slowest moments.`:'The film stopped because of an error. Reload the page to try again.';e.classList.remove('off');b.textContent='Watch again';b.disabled=!ok;b.focus()};
  b.onclick=()=>{if(ready)run()};e.querySelector('#fpg').onclick=()=>{location.href=location.pathname};
  o.ready.then(()=>{ready=true;b.disabled=false;b.textContent='Play the film';b.focus()},x=>{t.textContent='The film could not load: '+(x?.message||x)+'. Reload the page to try again.';b.textContent='Not loaded'});
  return{progress(k){if(!ready)b.textContent=`Loading ${Math.round(Math.min(.99,k)*100)} %`}}}
