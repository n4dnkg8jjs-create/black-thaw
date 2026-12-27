// Photographs of our own things: each weapon, tool and vehicle is taken once from its real model and kept as a picture.
// One a moment, while nothing else is urgent; until it is there the old stencil stands in.
import * as THREE from 'three';import {G} from '../core/game.js';import {A,inst,model} from '../core/assets.js';import {WEAPONS} from '../../data/weapons.js';import {stencil,WSHEET,VSHEET} from './places.js';import {icon} from './icons.js';
const URLS={},want=[],asked=new Set(),W=512,H=192;let st=null,busy=false,wait=0;
const IC={hands:'hand',torch:'beam',medkit:'heal',bandage:'heal',picks:'pick',lockpicks:'pick',camera:'camera',bug:'bug',tracker:'tracker',charge:'charge',suppressor:'supp',vest:'armour',plates:'armour',plate:'armour',phone:'phone',radio:'beam',helmet:'helmet'};
const arm=id=>!!(G.armor?.item&&G.armor.TYPES?.[id]);
const modelOf=id=>arm(id)?A.models.arm_set?'arm_set':undefined:(IC[id]?['wpn_'+id,'tool_'+id,'prop_tool_'+id]:[WEAPONS[id]?.model,'wpn_'+id,'veh_'+id,'prop_'+id,id]).find(m=>m&&A.models[m]&&!A.models[m].scene.userData.missing);
const stand=id=>WSHEET.includes(id)||VSHEET.includes(id)?stencil(id):`<span class="sic">${icon(IC[id]||(/^helmet/.test(id)?'helmet':/^(vest|carrier)/.test(id)?'armour':WEAPONS[id]?.thrown?'nade':WEAPONS[id]?.melee?'knife':WEAPONS[id]?'gun':'bag'))}</span>`;
// the html for a picture; it fills itself in when the photograph has been taken
export function shot(id){if(URLS[id])return`<img class="shot" src="${URLS[id]}" alt="" draggable="false">`;if(!asked.has(id)){if(modelOf(id)){asked.add(id);want.push(id)}else if(arm(id)){asked.add(id);Promise.resolve(model('arm_set')).then(()=>modelOf(id)?want.push(id):asked.delete(id)).catch(()=>{})}}return`<span class="shot" data-shot="${id}">${stand(id)}</span>`}
// the plain outline for the display while he plays: the drawn stencil, or the photograph turned into one colour
export const pict=id=>WSHEET.includes(id)||VSHEET.includes(id)?stencil(id):shot(id);
export const hasModel=id=>!!modelOf(id);
function studio(){if(st)return st;const s=new THREE.Scene(),c=new THREE.OrthographicCamera(-1,1,1,-1,.01,40);const a=new THREE.DirectionalLight(0xffffff,3.4),b=new THREE.DirectionalLight(0xdfeaf2,1.6),d=new THREE.DirectionalLight(0xffffff,2.2);s.add(a,b,d,a.target,b.target,d.target,new THREE.HemisphereLight(0xf2f6f8,0x77756c,2));
  const rt=new THREE.WebGLRenderTarget(W,H,{type:THREE.HalfFloatType,samples:4,generateMipmaps:false});return st={s,c,a,b,d,rt,buf:new Uint16Array(W*H*4)}}
const h2f=h=>{const e=(h&0x7c00)>>10,f=h&0x3ff;return e===0?f*5.96e-8:Math.pow(2,e-15)*(1+f/1024)};
// linear light to a print: a soft shoulder so that bare steel does not burn out
const CURVE=(()=>{const t=new Uint8Array(65536);for(let i=0;i<31744;i++){let v=h2f(i)*1.15;v=v<.6?v:.6+(1-Math.exp(-(v-.6)*2))*.4;t[i]=Math.round(255*Math.min(1,v<=.0031308?v*12.92:1.055*Math.pow(v,1/2.4)-.055))}return t})();
async function take(id){const R=G.engine?.r;if(!R)return;const S=studio(),m=modelOf(id);if(!m)return;const ar=arm(id),o=ar?G.armor.item(id):inst(m);if(!o)return;const box=new THREE.Box3(),v=new THREE.Vector3(),q=new THREE.Vector3(),hold=new THREE.Group();o.position.set(0,0,0);hold.add(o);hold.updateMatrixWorld(true);box.setFromObject(o);box.getSize(v);box.getCenter(q);o.position.sub(q);S.s.add(hold);
  // seen from the side, muzzle to the right; vehicles a little from the front
  const along=v.x>v.z*1.05?'x':'z',veh=m.startsWith('veh_'),l=along==='x'?v.x:v.z;hold.rotation.y=along==='x'?0:Math.PI/2;if(v.y>l*2.4)hold.rotation.z=-1.1;if(veh)hold.rotation.y+=.45;if(ar){hold.rotation.set(0,.5,0)}
  S.s.environment=G.scene.environment;S.s.environmentIntensity=veh?.4:.9;{const k=veh?.42:1;S.a.intensity=3.4*k;S.b.intensity=1.6*k;S.d.intensity=2.2*k}const c=S.c;c.position.set(0,veh?1.6:.12,10);c.lookAt(0,0,0);c.updateMatrixWorld(true);hold.updateMatrixWorld(true);
  // fit what the camera sees
  let X=0,Y=0;hold.traverse(k=>{if(!k.isMesh||!k.geometry)return;const g=k.geometry;g.boundingBox||g.computeBoundingBox();for(let i=0;i<8;i++){v.set(i&1?g.boundingBox.max.x:g.boundingBox.min.x,i&2?g.boundingBox.max.y:g.boundingBox.min.y,i&4?g.boundingBox.max.z:g.boundingBox.min.z).applyMatrix4(k.matrixWorld).applyMatrix4(c.matrixWorldInverse);X=Math.max(X,Math.abs(v.x));Y=Math.max(Y,Math.abs(v.y))}});
  const z=Math.max(X*1.04,Y*1.06*W/H);c.left=-z;c.right=z;c.top=z*H/W;c.bottom=-z*H/W;c.updateProjectionMatrix();S.a.position.set(-3,6,7);S.b.position.set(5,1,5);S.d.position.set(2,5,-6);
  const old=R.getRenderTarget(),au=R.shadowMap.autoUpdate,col=R.getClearColor(new THREE.Color()),al=R.getClearAlpha(),ac=R.autoClear;try{R.shadowMap.autoUpdate=false;R.autoClear=true;R.setClearColor(0,0);R.setRenderTarget(S.rt);R.render(S.s,c)}finally{R.setRenderTarget(old);R.setClearColor(col,al);R.shadowMap.autoUpdate=au;R.autoClear=ac;S.s.remove(hold)}
  await R.readRenderTargetPixelsAsync(S.rt,0,0,W,H,S.buf);const cv=document.createElement('canvas');cv.width=W;cv.height=H;const g=cv.getContext('2d'),im=g.createImageData(W,H),D=im.data,B=S.buf;for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=((H-1-y)*W+x)*4,j=(y*W+x)*4,a=Math.min(1,h2f(B[i+3]));if(a<=0)continue;D[j]=CURVE[B[i]];D[j+1]=CURVE[B[i+1]];D[j+2]=CURVE[B[i+2]];D[j+3]=a*255}g.putImageData(im,0,0);
  const b=await new Promise(r=>cv.toBlob(r,'image/png'));if(!b)return;const u=URLS[id]=URL.createObjectURL(b);for(const e of document.querySelectorAll(`[data-shot="${id}"]`))e.outerHTML=`<img class="shot" src="${u}" alt="" draggable="false">`}
// called every frame with the real time that passed; `fast` while a window that shows pictures is open
export function shoot(dt,fast){if(busy||!want.length)return;if((wait-=dt)>0)return;wait=fast?.05:.7;busy=true;const id=want.shift();take(id).catch(e=>console.warn('photograph',id,e?.message)).finally(()=>busy=false)}
