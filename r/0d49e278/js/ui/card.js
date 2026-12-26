// Amounts: one thin line that fills. Used for steps, levels, condition, load.
export const holes=(n,cut=0,{cls='',label=''}={})=>{const k=Array.isArray(cut)?cut.reduce((a,b)=>a+(b?1:0),0):cut;return`<span class="ho ${cls}" style="--k:${n?(Math.min(1,Math.max(0,k/n))).toFixed(3):0}"${label?` role="img" aria-label="${label}"`:' aria-hidden="true"'}><i></i></span>`};
export const strip=()=>'';
// a line that can be set again and again; it only touches the page when the amount changed
export function meter(el,n,cls=''){el.className='ho '+cls;el.innerHTML='<i></i>';let was=-1;return{n,el,set(k){if(k!==was){was=k;el.style.setProperty('--k',(k/n).toFixed(3))}},mark(){}}}
// the notches of the old cards: the letters of the name still spell them (logo.js)
export const code=n=>String(n).split('').flatMap(d=>[7,4,2,1].map(k=>d>=k?(d-=k,1):0));
