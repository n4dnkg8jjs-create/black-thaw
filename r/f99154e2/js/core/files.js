// Reads a file as bytes, from a pack when there is one.
import {PACKS} from '../../data/packs.js';
const got=new Map();
const get=(u,n=0)=>fetch(u).then(r=>{if(!r.ok)throw new Error(u+' '+r.status);return r.arrayBuffer()}).catch(e=>{if(n>2)throw e;return new Promise(r=>setTimeout(r,400*(n+1))).then(()=>get(u,n+1))});
// A pack nobody has asked for in half a minute is let go; the browser's own file cache still has it if it is needed again.
const idle=new Map(),keep=k=>{clearTimeout(idle.get(k));idle.set(k,setTimeout(()=>{idle.delete(k);got.delete(k)},30000))};
export async function bytes(path){const p=PACKS[path];if(!p)return get(path);if(!got.has(p[0]))got.set(p[0],get(p[0]));let b;keep(p[0]);try{b=await got.get(p[0])}catch(e){got.delete(p[0]);throw e}return b.slice(p[1],p[1]+p[2])}
// the models are read once at start: let go of their packs afterwards
export const drop=re=>{for(const k of[...got.keys()])if(re.test(k))got.delete(k)};
