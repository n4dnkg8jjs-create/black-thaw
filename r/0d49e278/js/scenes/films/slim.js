// Small devices: the pictures of people who only stand in the background are made smaller before the graphics card sees them,
// and the pictures of a scene that is over are given back before the next one is shown.
import {G} from '../../core/game.js';import {A,tex} from '../../core/assets.js';
const pics=(id,f)=>A.models[id]?.scene?.traverse(o=>{if(o.isMesh)for(const m of[].concat(o.material))for(const k in m){const t=m[k];if(t?.isTexture)f(t,k,o)}});
async function smaller(img,w,h){try{return await createImageBitmap(img,{resizeWidth:w,resizeHeight:h,resizeQuality:'high',premultiplyAlpha:'none',colorSpaceConversion:'none'})}catch{const c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d').drawImage(img,0,0,w,h);return c}}
/** ids: models that have arrived; size(id,slot,mesh) = longest side in points. Only at low quality. */
export async function slim(ids,size){if(G.settings?.quality!=='low')return;const S=new Map();for(const id of ids)pics(id,(t,k,o)=>{if(t.isCompressedTexture)return;const e=S.get(t.source)||{T:new Set(),n:0};e.T.add(t);e.n=Math.max(e.n,size(id,k,o));S.set(t.source,e)});
  for(const[s,e]of S){const i=s.data,w=i?.naturalWidth||i?.width,h=i?.naturalHeight||i?.height,q=e.n/Math.max(w,h);if(!w||!(q<1))continue;try{s.data=await smaller(i,Math.round(w*q),Math.round(h*q));for(const t of e.T){t.dispose();t.needsUpdate=true}}catch{}}}
/** the same for pictures of walls and roofs, which are asked for by name; they have to arrive first */
export async function slimWalls(ids,n){if(G.settings?.quality!=='low')return;await Promise.all(ids.map(async([id,srgb])=>{const t=tex(id,srgb);for(let i=0;i<60&&!t.image?.width;i++)await new Promise(r=>setTimeout(r,50));const i=t.image;if(!i?.width||i.width<=n||t.isCompressedTexture)return;/* a canvas: a bitmap would stand on its head */const c=document.createElement('canvas'),h=Math.round(i.height*n/i.width);c.width=n;c.height=h;c.getContext('2d').drawImage(i,0,0,n,h);t.image=c;t.dispose();t.needsUpdate=true}))}
/** give the memory back. Packed pictures cannot be sent a second time, so they stay (they are small anyway); the others come back by themselves when needed */
const plain=i=>i instanceof HTMLImageElement||i instanceof HTMLCanvasElement||typeof ImageBitmap!=='undefined'&&i instanceof ImageBitmap;
export const letGo=ids=>{for(const id of ids)pics(id,t=>{if(!t.isCompressedTexture)t.dispose()});if(G.settings?.quality==='low')for(const id in A.tex){const t=A.tex[id];if(!t.isCompressedTexture&&plain(t.image))t.dispose()}};
