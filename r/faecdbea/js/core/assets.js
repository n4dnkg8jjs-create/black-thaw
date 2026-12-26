// Asset loading with progress. A missing file never stops the game: a neutral stand-in is used and logged.
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';import {bytes} from './files.js';
import {nape} from '../actors/nape.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'; // packed geometry (tools/chars_pack.mjs); plain files load as before
import {HDRLoader} from 'three/addons/loaders/HDRLoader.js';
import {clone as skClone} from 'three/addons/utils/SkeletonUtils.js';
import {G} from './game.js';
export const A={tex:{},models:{},anims:{},env:{},missing:[]};
const man=new THREE.LoadingManager(),gl=new GLTFLoader(man),tl=new THREE.TextureLoader(man);
gl.setMeshoptDecoder(MeshoptDecoder);
gl.register(p=>{p.textureLoader=new THREE.TextureLoader(man);return{name:'plain_images'}}); // images as <img>: fetching blob: addresses is blocked where the game is hosted
// Phones and tablets: the browser closes a page that takes too much memory, so big pictures are halved before they reach the graphics card.
export const lean={max:1024,on:typeof matchMedia==='function'&&(matchMedia('(pointer:coarse)').matches||/[?&]lean=1/.test(location.search))};
async function shrink(root){const T=new Map();root.traverse(o=>{for(const m of[].concat(o.material||[]))for(const k of['map','normalMap','roughnessMap','metalnessMap','aoMap','emissiveMap'])if(m[k])T.set(m[k],k==='map'?lean.max:Math.max(T.get(m[k])||0,lean.max/2))});const by=new Map();
  await Promise.all([...T].map(async([t,max])=>{const i=t.image;if(!i||i.width<=max)return;const k=max/i.width;let b=by.get(i);if(!b)by.set(i,b=createImageBitmap(i,{resizeWidth:max,resizeHeight:Math.round(i.height*k),resizeQuality:'high',premultiplyAlpha:'none',colorSpaceConversion:'none'}));try{t.image=await b;t.needsUpdate=true}catch{/* keeps the big one */}}))}
const once=new Map();export const forget=id=>{once.delete(id);delete A.models[id]};
export function model(id){if(!once.has(id))once.set(id,bytes(`assets/models/${id}.glb`).then(b=>gl.parseAsync(b,'assets/models/')).then(g=>{if(/^(char|face)_/.test(id))nape(g.scene);g.scene.traverse(o=>{if(o.isMesh){o.castShadow=o.receiveShadow=true;if(o.isSkinnedMesh)o.frustumCulled=false;const m=o.material;if(m.map)m.map.anisotropy=4}});if(lean.on)return shrink(g.scene).then(()=>A.models[id]=g);A.models[id]=g;return g}).catch(e=>{A.missing.push(id);console.warn('model missing',id,e?.message);const s=new THREE.Group();s.userData.missing=true;return A.models[id]={scene:s,animations:[]}}));return once.get(id)}
export const inst=(id,skinned)=>{const m=A.models[id];if(!m)return new THREE.Group();return skinned?skClone(m.scene):m.scene.clone()};
export function tex(id,srgb,rep=true){if(A.tex[id])return A.tex[id];const t=tl.load(`assets/textures/${id}`,undefined,undefined,()=>{A.missing.push(id)});if(srgb)t.colorSpace=THREE.SRGBColorSpace;if(rep)t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;return A.tex[id]=t}
export async function loadEnv(r){const p=new THREE.PMREMGenerator(r);for(const k of['overcast','night'])try{const h=await new HDRLoader(man).loadAsync(`assets/textures/env_${k}.hdr`);h.mapping=THREE.EquirectangularReflectionMapping;A.env[k]=p.fromEquirectangular(h).texture;h.dispose()}catch(e){A.missing.push('env_'+k)}p.dispose()}
export async function loadAll(ids,cb){let n=0;await Promise.all(ids.map(i=>model(i).then(()=>cb(++n/ids.length,i))))}
export async function loadAnims(){const g=await model('anims');for(const c of g.animations){c.name=c.name.replace(/^.*\|/,'');
  // drop tracks that never move a joint from its rest place: same pose, far less to blend each frame
  c.tracks=c.tracks.filter(t=>{const i=t.name.lastIndexOf('.'),p=t.name.slice(i+1);if(p==='quaternion')return true;const o=g.scene.getObjectByName(t.name.slice(0,i));if(!o||o.name==='pelvis'||o.name==='root')return true;const r=o[p].toArray(),v=t.values;for(let k=0;k<v.length;k++)if(Math.abs(v[k]-r[k%3])>2e-4)return true;return false});
  A.anims[c.name]=c}
  // root motion stays in code: strip horizontal pelvis/root drift
  for(const c of Object.values(A.anims))for(const t of c.tracks)if(/^root\.position$/.test(t.name))for(let i=0;i<t.values.length;i+=3){t.values[i]=0;t.values[i+2]=0}}
G.assets=A;
