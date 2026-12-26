// Building a room without holding the picture up. A room is one long piece of work (up to 400 000 triangles): the plan is drawn first, with every shape only noted
// down, then the shapes, the light and the buffers follow in slices of a few milliseconds. prepare(id) starts it while the player is still outside (next room of the
// mission, js/world/rooms.js), ready(id) finishes it behind the closed door with the picture running, take(id) hands it to enterInterior.
import {G} from '../core/game.js';
export const SLOW={on:false};let job=null,make=null;
/** interior.js tells how a room is made */
export const maker=f=>{make=f};
const begin=id=>({id,S:null,g:null,p:make(id),done:false,t:G.time||0,ms:[]});
// first the plan (its kit notes the shapes down because SLOW is on while it is drawn), then the shapes
const one=j=>{if(j.p){SLOW.on=true;let r;try{r=j.p.next()}finally{SLOW.on=false}if(r.done){j.p=null;j.S=r.value||null;j.g=j.S?.kit?.job_||j.S?.job_;return!j.g}return false}return j.g.next().done};
/** work on it for so many milliseconds; true when nothing is left */
const work=(j,ms)=>{if(j.done)return true;const t0=performance.now();do{if(one(j)){j.done=true;break}}while(performance.now()-t0<ms);j.ms.push(performance.now()-t0);return j.done};
export function drop(){const j=job;job=null;if(j)try{while(j.p&&!one(j));}catch(e){}const S=j?.S;if(!S)return;for(const c of S.cols||[])G.phys.drop(c);S.dispose?.();S.group.traverse(o=>{if(o.isMesh&&o.matrixAutoUpdate===false&&!o.userData.shared)o.geometry.dispose()})}
/** start on a room that will probably be entered soon. Only while the player is out of doors: two rooms would stand in the same place */
export function prepare(id){if(G.inside||job?.id===id&&(G.time||0)-job.t<90)return;drop();try{job=begin(id)}catch(e){job=null;console.error(e)}}
export const preparing=()=>job?.id;
// a room that fails here is made again, and complains, when he goes in
const safe=(j,ms)=>{try{return work(j,ms)}catch(e){console.error(e);j.p=null;j.done=true;if(job===j)job=null;return true}};
export const step=(ms=3)=>job&&!G.inside?safe(job,ms):true;
const frame=()=>new Promise(r=>{let d=0;const f=()=>{if(!d){d=1;r()}};requestAnimationFrame(f);setTimeout(f,60)});
/** the door is shut behind him: do the rest, a slice per frame */
export async function ready(id,ms=14){if(G.inside)return;if(job?.id!==id){drop();await frame();try{job=begin(id)}catch(e){job=null;console.error(e);return}}const j=job,t0=performance.now();while(j&&j===job&&!safe(j,performance.now()-t0>4000?60:ms))await frame()}
/** the finished room, or null when nobody has begun it */
export function take(id){const j=job;if(!j)return null;if(j.id!==id){drop();return null}job=null;while(!work(j,1e4));G.prepLog=j.ms;return j.S}
