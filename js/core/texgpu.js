// Textures for the graphics card, made small while loading: pictures are decoded, shrunk into mip levels and packed into the block
// formats every desktop card reads (BC1 and BC3: an eighth and a quarter of the memory) by a few background workers.
//   gpuTex(url,{srgb,size,aniso})                 one picture (BC1)
//   gpuTex([normal,rough],{size})                 relief: r = roughness around .5, g = y, a = x  (read it with RELIEF below)
//   gpuArray(size,[url...],{kind:'c'|'n',srgb})   many tiles in one texture; 'n' files hold x, y, roughness
//   texReady()                                    promise: everything asked for so far has arrived
import * as THREE from 'three';
/** GLSL: turns a relief texel into x, y slope and roughness offset */
export const RELIEF='vec3 relief(vec4 t){return vec3(t.ag*2.-1.,t.r-.5);}';
let W=null,bc=true,plain=false,srgbOk=true,n=0,up=false,alone=null;const wait=new Map(),open=new Set();
// No workers here (a strict page may forbid them): the same work on this thread, one picture at a time, plain instead of packed because packing is slow. Pictures of models are still packed, later and a few milliseconds at a time
const solo=()=>{if(alone)return;alone=import('./texpack.js');for(const w of W)w.terminate();W=[];plain=true;console.warn('textures: no background workers, loading plain');for(const[id,e]of[...wait]){wait.delete(id);e.bmp?e.no(new Error('no worker')):run(e.m).then(e.ok,e.no)}};
const line=[Promise.resolve(),Promise.resolve()],run=m=>{const q=m.bmp?1:0;return line[q]=line[q].catch(()=>{}).then(()=>new Promise(r=>setTimeout(r,0))).then(()=>alone).then(k=>k.job(m,q?rest:0))};const rest=()=>new Promise(r=>{let f=0;const g=()=>{if(!f){f=1;r()}};globalThis.requestIdleCallback?requestIdleCallback(g,{timeout:60}):setTimeout(g,16)});
function boot(){if(W)return;if(!HERE){W=[];return}const g=document.createElement('canvas').getContext('webgl2');bc=!!g?.getExtension('WEBGL_compressed_texture_s3tc');srgbOk=!!g?.getExtension('WEBGL_compressed_texture_s3tc_srgb');g?.getExtension('WEBGL_lose_context')?.loseContext();
  W=[];try{const u=new URL('./texwork.js',import.meta.url),k=Math.max(1,Math.min(4,(navigator.hardwareConcurrency||4)-1));for(let i=0;i<k;i++){const w=new Worker(u,{type:'module'});w.onerror=()=>{up||solo()};w.onmessage=e=>{if(e.data.up){up=true;return}const f=wait.get(e.data.id);wait.delete(e.data.id);f&&(e.data.err?f.no(new Error(e.data.err)):f.ok(e.data.L))};W.push(w)}setTimeout(()=>up||solo(),15e3)}catch(e){solo()}}
const send=(m,tr)=>new Promise((ok,no)=>{const id=++n;if(alone){run(m).then(ok,no);return}wait.set(id,{ok,no,m,bmp:!!m.bmp});W[id%W.length].postMessage({id,...m},tr||[])});
const HERE=typeof document!=='undefined'&&/^(http|file)/.test(document.baseURI||'')&&typeof fetch==='function';   // the city tools run this file in node: no pictures there
const ask=(urls,size,rel,b)=>{if(!HERE)return new Promise(()=>{});boot();return send({urls:urls.map(u=>new URL(u,document.baseURI).href),size,rel,bc:b})};
const track=p=>{open.add(p);p.finally(()=>open.delete(p));return p};export const texReady=()=>Promise.all([...open]);
const fmt=(rel,srgb)=>rel?THREE.RGBA_S3TC_DXT5_Format:THREE.RGB_S3TC_DXT1_Format;
export const cap={get k(){return Math.min(1,cap.scale||1)},scale:1};           // .5 on weak cards: every texture at half size
function setup(t,o){t.wrapS=t.wrapT=o.clamp?THREE.ClampToEdgeWrapping:THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.anisotropy=o.aniso??4;t.generateMipmaps=false;t.colorSpace=o.srgb?THREE.SRGBColorSpace:THREE.NoColorSpace;return t}
export function gpuTex(url,o={}){boot();const pair=Array.isArray(url),b=bc&&!plain&&(!o.srgb||srgbOk),size=Math.max(256,(o.size||1024)*cap.k),one=b?new Uint8Array(pair?16:8):new Uint8Array([128,128,128,128]);if(b&&pair){one[0]=one[1]=128;one[8]=one[10]=0x10;one[9]=one[11]=0x84}else if(b){one[0]=one[2]=0x10;one[1]=one[3]=0x84}
  const t=setup(b?new THREE.CompressedTexture([{data:one,width:4,height:4}],4,4,fmt(pair,o.srgb)):new THREE.DataTexture(one,1,1),o);if(b)t.minFilter=THREE.LinearFilter;t.needsUpdate=true;
  t.ready=track(ask(pair?url:[url],size,pair?2:0,b).then(L=>{t.dispose();t.mipmaps=L;t.image=b?{width:size,height:size}:{data:L[0].data,width:size,height:size};t.minFilter=THREE.LinearMipmapLinearFilter;t.onUpdate=()=>{t.mipmaps=[];t.onUpdate=null};t.needsUpdate=true}).catch(e=>console.warn('texture',e.message)));return t}
/** several tiles of one size in one texture. ready when all are in; missing pictures stay grey */
export function gpuArray(size,urls,o={}){boot();const rel=o.kind==='n',b=bc&&!plain&&(!o.srgb||srgbOk),N=urls.length;size=Math.max(256,size*cap.k);const t=setup(b?new THREE.CompressedArrayTexture([{data:new Uint8Array((rel?16:8)*N).fill(b?0x84:0),width:4,height:4}],4,4,N,fmt(rel,o.srgb)):new THREE.DataArrayTexture(new Uint8Array(4*N).fill(128),1,1,N),o);t.minFilter=THREE.LinearFilter;t.needsUpdate=true;
  t.ready=track(Promise.all(urls.map(u=>ask(Array.isArray(u)?u:[u],size,rel?Array.isArray(u)?2:1:0,b).catch(e=>(console.warn('texture',e.message),null)))).then(A=>{const F=A.find(Boolean);if(!F)return;const M=F.map((l,k)=>{const s=l.data.length,d=new Uint8Array(s*N).fill(128);A.forEach((a,i)=>a&&d.set(a[k].data,i*s));return{data:d,width:l.width,height:l.height}});t.dispose();t.mipmaps=M;t.image=b?{width:size,height:size,depth:N}:{data:M[0].data,width:size,height:size,depth:N};t.minFilter=THREE.LinearMipmapLinearFilter;t.onUpdate=()=>{t.mipmaps=[];t.onUpdate=null};t.needsUpdate=true;o.done?.()}));return t}
// ---- pictures that came with a model: pack them where they are, let go of the decoded picture ----
const did=new WeakSet();
/** list: [[texture,'c'|'n']]. A normal picture with an alpha channel stays as it is. */
export async function squeeze(list){boot();if(!bc)return 0;const by=new Map();for(const[t,k]of list){const i=t.image;if(!t.isTexture||t.isCompressedTexture||!(i instanceof HTMLImageElement||t.userData.once&&i instanceof HTMLCanvasElement||typeof ImageBitmap!=='undefined'&&i instanceof ImageBitmap)||did.has(t.source))continue;const w=i.naturalWidth||i.width,h=i.naturalHeight||i.height;if(!w||w*h<65536||w&3||h&3||t.colorSpace===THREE.SRGBColorSpace&&!srgbOk)continue;let e=by.get(t.source);if(!e)by.set(t.source,e={i,w,h,k,T:new Set()});e.T.add(t);if(k==='n')e.k='n'}
  const L=[...by].sort((a,b)=>b[1].w*b[1].h-a[1].w*a[1].h);let saved=0,at=0;const one=async()=>{while(at<L.length){const[src,e]=L[at++];did.add(src);try{const t0=[...e.T][0],bmp=await createImageBitmap(e.i,{imageOrientation:t0.flipY?'flipY':'none',premultiplyAlpha:'none',colorSpaceConversion:'none'});
      const M=await send({bmp,rel:e.k==='n'?4:0,bc:true},[bmp]);
      const s2=new (THREE.TextureSource||THREE.Source)({width:e.w,height:e.h});for(const t of e.T){t.dispose();t.source=s2;t.mipmaps=M;t.isCompressedTexture=true;t.format=e.k==='n'||M[0].alpha?THREE.RGBA_S3TC_DXT5_Format:THREE.RGB_S3TC_DXT1_Format;t.type=THREE.UnsignedByteType;t.flipY=false;t.generateMipmaps=false;t.onUpdate=()=>{for(const q of e.T){q.mipmaps=[];q.onUpdate=null}};t.needsUpdate=true}
      saved+=e.w*e.h*(e.k==='n'||M[0].alpha?3:3.5)*1.333}catch(x){if(!/alpha/.test(x.message))console.warn('pack',x.message)}}};
  await Promise.all((W.length?W:[0]).map(one));return saved/1e6}
