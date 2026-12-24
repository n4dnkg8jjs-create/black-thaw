// The human face in his bare hands, and how it gets onto his own.
import * as THREE from 'three';
import {G} from '../../core/game.js';import {model,inst,A} from '../../core/assets.js';import {V,bone,damp} from '../cine.js';
const RX=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1,0,0),Math.PI/2);
export async function maskProp(){for(const id of['prop_mask']){if(!A.models[id]){await model(id)}if(A.models[id])return inst(id)}return new THREE.Group()}
export async function mask(F,a){const m=await maskProp();if(F.dead||!a.ch.root.parent)return;F.put(m);F.mask=m;const c=a.ch,v=V(),w=V(),q=new THREE.Quaternion(),f=V();m.userData.on=0;
  // it lies in his open hands; before he puts it on, the hands go to the sides of it
  c.bothHands?.(m,{l:{at:[-.048,.006,-.01],n:[.45,1,0],f:[.12,0,-1],shape:'cup'},r:{at:[.062,.006,-.01],n:[-.45,1,0],f:[-.12,0,-1],shape:'cup'}},{t:0});
  a.post=dt=>{if(!m.parent||!m.visible)return;const h=bone(c,'Head',v),y=c.yaw;f.set(Math.sin(y),0,Math.cos(y));if(F.mOn!=null){if(!m.userData.on){m.userData.on=1;c.bothHands?.(m,{l:{at:[-.084,.036,-.055],n:[1,.05,0],f:[0,.18,-1],shape:'wipe'},r:{at:[.103,.036,-.055],n:[-1,.05,0],f:[0,.18,-1],shape:'wipe'}},{t:.4})}F.mOn+=dt;const k=THREE.MathUtils.smoothstep(F.mOn,.35,1.45),hb=c.b.Head;hb.getWorldQuaternion(q);w.set(0,.0,.03).applyQuaternion(q).add(h);q.multiply(RX);const low=h.clone().addScaledVector(f,.30).add(V(0,-.36,0));m.position.lerpVectors(low,w,k);m.quaternion.slerpQuaternions(m.userData.q0??=m.quaternion.clone(),q,k);if(F.mOn>1.7){m.visible=false;a.mask(true);G.mask&&0;c.release?.(undefined,.7)}}
    else{m.position.copy(h).addScaledVector(f,.30).add(V(0,-.36,0));m.quaternion.setFromEuler(new THREE.Euler(.80,y+Math.PI,0,'YXZ'))}m.updateMatrixWorld(true)};a.post()}
