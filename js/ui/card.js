// The notched card. Holes run along its edge; a hole cut open to the edge means yes, done, taken.
// Numbers are written with four holes a digit that stand for 7, 4, 2 and 1, as on the real cards.
export const code=n=>String(n).split('').flatMap(d=>[7,4,2,1].map(k=>d>=k?(d-=k,1):0));
// a row of holes. `cut` is a number (the first n are open) or a list of 0/1; `now` marks one of them; `half` is how far the next one is cut
export const holes=(n,cut=0,{now=-1,cls='',label=''}={})=>{const on=Array.isArray(cut)?i=>cut[i]:i=>i<cut;let h='';for(let i=0;i<n;i++)h+=`<i class="${on(i)?'c':''}${i===now?' n':''}"></i>`;return`<span class="ho ${cls}"${label?` role="img" aria-label="${label}"`:' aria-hidden="true"'}>${h}</span>`};
// the code strip of a card number
export const strip=(n,cls='')=>holes(code(n).length,code(n),{cls:'st '+cls});
// a row that can be set again and again; it only touches the holes that changed
export function meter(el,n,cls=''){el.className='ho '+cls;el.innerHTML='<i></i>'.repeat(n);const c=[...el.children],was=new Int8Array(n);let hot=-1;return{n,el,set(k){for(let i=0;i<n;i++){const v=i<k?1:0;if(was[i]!==v){was[i]=v;c[i].classList.toggle('c',!!v)}}},mark(i){if(i===hot)return;c[hot]?.classList.remove('n');hot=i;c[i]?.classList.add('n')}}}
