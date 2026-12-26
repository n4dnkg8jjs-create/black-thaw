// Loading pictures: one still from the story, moving very slowly, one line of words and how far the loading really is.
// The list is assets/ui/load.json: [{f,x,y,side,line?}] - focus 0..1, side = where it is quiet enough for words.
let list=null;const DIR='assets/ui/',seen=[];
export const cards=()=>list||(list=fetch(DIR+'load.json').then(r=>r.ok?r.json():[]).catch(()=>[]));
// new game: always the first picture (small, and the right one to begin with); otherwise one not seen lately
export async function pick(kind){const L=await cards();if(!L.length)return null;let c=L[0];if(kind!=='new'){const f=L.filter(x=>!seen.includes(x.f));if(!f.length)seen.length=0;const P=f.length?f:L;c=P[Math.floor(Math.random()*P.length)]}seen.push(c.f);return c}
// fetch the next one ahead of time, so it is there when it is needed
export async function warm(kind='new'){const L=await cards();if(L[0]&&kind==='new'){const i=new Image();i.src=DIR+L[0].f}}
const CSS=`#lc{position:fixed;inset:0;z-index:60;background:#070b0b;overflow:hidden;color:#f6f9fa;font-family:Instrument,"Helvetica Neue",Arial,sans-serif;font-weight:500;transition:opacity .8s}
#lc.off{opacity:0;pointer-events:none}#lc img{position:absolute;inset:-4%;width:108%;height:108%;object-fit:cover;opacity:0;transition:opacity 1.2s;will-change:transform}#lc.in img{opacity:1}
#lc .sh{position:absolute;inset:0;background:linear-gradient(to top,rgba(5,8,8,.86),rgba(5,8,8,.25) 26%,transparent 46%)}
#lc .t{position:absolute;bottom:clamp(20px,6vh,72px);width:min(31em,calc(100vw - 48px));left:clamp(20px,5vw,100px)}#lc.r .t{left:auto;right:clamp(20px,5vw,100px)}
#lc p{margin:0 0 18px;font-size:clamp(18px,2.5vh,46px);line-height:1.4;text-wrap:balance}
#lc .b{height:4px;background:rgba(246,249,250,.26)}#lc .b i{display:block;height:100%;background:#f6f9fa;transform-origin:0 0;transform:scaleX(0);transition:transform .35s}
#lc small{display:flex;justify-content:space-between;margin-top:9px;font-size:clamp(15px,1.5vh,28px);font-variant-numeric:tabular-nums;color:#d3dde2}`;
export function show(kind='load'){const e=document.createElement('div');e.id='lc';e.setAttribute('role','status');e.innerHTML=`<style>${CSS}</style><img alt=""><div class="sh"></div><div class="t"><p></p><div class="b"><i></i></div><small><span></span><b></b></small></div>`;document.body.append(e);
  const q=s=>e.querySelector(s),im=q('img'),still=matchMedia('(prefers-reduced-motion:reduce)').matches;let dead=false,top=0;
  pick(kind).then(c=>{if(dead||!c)return;e.classList.toggle('r',c.side==='r');q('p').textContent=c.line||'';im.style.objectPosition=`${(c.x??.5)*100}% ${(c.y??.5)*100}%`;im.style.transformOrigin=im.style.objectPosition;im.onload=()=>{e.classList.add('in');if(!still)im.animate([{transform:'scale(1) translateX(0)'},{transform:`scale(1.07) translateX(${c.side==='r'?1.2:-1.2}%)`}],{duration:36000,easing:'linear',fill:'forwards'})};im.src=DIR+c.f});
  return{progress(k,t){top=Math.max(top,Math.min(1,k||0));q('i').style.transform=`scaleX(${top})`;q('b').textContent=Math.round(top*100)+'%';if(t)q('span').textContent=t},off(){if(dead)return;dead=true;e.classList.add('off');setTimeout(()=>e.remove(),still?0:850)}}}
