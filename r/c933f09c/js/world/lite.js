// One-draw distance versions of loaded models (weapons in other people's hands, far vehicles): one mesh, shared painted material.
import * as THREE from 'three';
import {A} from '../core/assets.js';import {BUCKET} from './materials.js';import {bufFrom,simplify} from './kit.js';
const C=new Map();
export function lite(id,cell=.022){const k=id+cell;if(!C.has(k)){const m=A.models[id];if(!m||m.scene.userData.missing)return null;const[o]=bufFrom(m.scene);C.set(k,(cell?simplify(o,cell):o).geo())}const q=new THREE.Mesh(C.get(k),BUCKET.paint);q.castShadow=true;q.name=id+'_lite';return q}
