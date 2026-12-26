// What weapons are made of. tools/props_weapons.py writes the surface of every face (iron, steel, polymer, rubber, wood, canvas) into the alpha of its colour;
// here it becomes the detail layer, so a gun with ten surfaces still costs one draw per moving part.
import * as THREE from 'three';
import {A,inst} from '../core/assets.js';import {detail} from '../world/materials.js';
const K={satin:[.4,.74,1.15],metal:[.27,.92,1.1],matte:[.78,.04,1]},M={},done=new WeakSet();
const mat=n=>M[n]??=(()=>{const[r,m,k]=K[n],q=new THREE.MeshStandardMaterial({color:n==='matte'?0xffffff:0xe8e8ea,roughness:r,metalness:m,vertexColors:true});q.name=n;q.fixed=true;detail(q,{layer:'attr',k});return q})();
export function gunModel(id){const src=A.models[id]?.scene;if(src&&!done.has(src)&&!src.userData.missing){done.add(src);src.traverse(o=>{if(!o.isMesh||Array.isArray(o.material))return;const n=o.material.name.replace(/[._]\d+$/,'');if(!K[n])return;const g=o.geometry,c=g.attributes.color;if(!g.attributes._layer){const N=g.attributes.position.count,a=new Uint8Array(N);if(c&&c.itemSize===4){let ok=false;for(let i=0;i<N;i++){const l=Math.round(c.getW(i)*255);a[i]=l<37?l:0;ok||=l<255}if(!ok)a.fill(0)}g.setAttribute('_layer',new THREE.BufferAttribute(a,1))}o.material=mat(n)})}return inst(id)}
