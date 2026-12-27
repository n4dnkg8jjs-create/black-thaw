// Browser-local save games (one viewer, one device).
const K='bheem.save.v1',S='bheem.settings.v1';
const get=k=>{try{return JSON.parse(localStorage.getItem(k))}catch{return null}},set=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));return true}catch{return false}};
export const load=()=>get(K),save=d=>set(K,d),wipe=()=>{try{localStorage.removeItem(K)}catch{}},loadSettings=()=>get(S),saveSettings=d=>set(S,d);
