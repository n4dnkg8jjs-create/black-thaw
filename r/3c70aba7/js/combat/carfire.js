// Shooting out of a car: the arm goes out of the window with the pistol in the hand, the other hand stays on the wheel. The same for him and for the officer beside the driver.
// c.cg = {on: wants the arm out, dir: world direction, gun, w: 0..1 how far out, k: recoil}. Called from vehicles/vehicle.js after the seated pose of a frame.
import * as THREE from 'three';
import {G} from '../core/game.js';import {clamp,damp,smooth} from '../core/util.js';import {gripWrist} from '../actors/hands.js';
const V=()=>new THREE.Vector3(),sh=V(),d=V(),p=V(),f=V(),n=V(),u=V(),q=new THREE.Quaternion(),qi=new THREE.Quaternion(),q2=new THREE.Quaternion(),q3=new THREE.Quaternion(),m=new THREE.Matrix4(),x=V(),y=V();
export const sideOf=(v,i,dir)=>{const s=i%2?-1:1;d.copy(dir).applyQuaternion(qi.copy(v.obj.quaternion).invert());return d.x*s>-.42?s:-s*2};/* +-1 own window, +-2 across the car */
export const want=(c,on,dir,gun)=>{const g=c.cg??={w:0,k:0,dir:V(),at:V()};g.on=on;if(dir)g.dir.copy(dir);if(gun)g.gun=gun;return g};
export const kick=c=>{if(c.cg)c.cg.k=1};
export function carArm(c,v,i,dt,ch){const g=c.cg;if(!g||!g.gun)return;g.w=clamp(g.w+(g.on?dt/.17:-dt/.3),0,1);g.k=damp(g.k,0,11,dt);const o=g.gun.obj;if(!o)return;if(g.w<=0){o.visible=false;g.side=0;return}
  const s=i%2?-1:1;if(!g.side||g.w<.3)g.side=sideOf(v,i,g.dir);else{const k=sideOf(v,i,g.dir);if(k!==g.side){g.side=k;g.w=.3}}const across=Math.abs(g.side)>1,hs=(across?-s:s)>0?'l':'r';
  if(g.w>.55&&!across&&v.windowGone&&!v.windowGone(i)&&g.broke!==v){g.broke=v;v.breakWindow?.(i)}
  const b=ch.b['upperarm_'+hs];if(!b||!ch.handTo)return;b.updateWorldMatrix(true,false);b.getWorldPosition(sh);v.obj.worldToLocal(sh);qi.copy(v.obj.quaternion).invert();d.copy(g.dir).applyQuaternion(qi);
  const R=.53*(ch.r?.s||1);if(across){p.copy(sh).addScaledVector(d,R*.9);p.y+=.02}else{const L=clamp(Math.max(v.d.s[0]+.09-Math.abs(sh.x),d.x*s*R),.1,R),z=Math.sqrt(Math.max(0,R*R-L*L))*clamp(d.z*1.6,-1,1);p.set(sh.x+s*L,sh.y+.12+clamp(d.y,-.3,.4)*.3,sh.z+z)}
  p.addScaledVector(d,-.045*g.k);v.obj.localToWorld(p);
  // the gun looks where he aims; the kick throws the muzzle up
  f.copy(g.dir);f.y+=g.k*.16+(1-smooth(.4,1,g.w))*-.7;f.normalize();u.set(0,1,0);x.crossVectors(u,f).normalize();y.crossVectors(f,x);m.makeBasis(x,y,f);q.setFromRotationMatrix(m);
  const w=smooth(0,1,g.w),W=gripWrist(g.gun,hs==='l'),at=V().copy(p).sub(n.copy(W.at).applyQuaternion(q)),hv=V().copy(W.v).applyQuaternion(q).add(at),hq=q2.copy(q).multiply(W.Q);
  ch.handTo(hs,hv,f,x,{w,q:hq,shape:'grip',pole:{x:v.obj.matrixWorld.elements[0]*s,y:across?-1:.25,z:v.obj.matrixWorld.elements[2]*s}});
  // the pistol sits in the hand that is really there, also while it is still on its way
  const hb=ch.b['hand_'+hs];hb.updateWorldMatrix(true,true);o.visible=g.w>.3&&!(v.near>60);if(w<.995){hb.getWorldQuaternion(q3);q3.multiply(q.copy(W.Q).invert());hb.getWorldPosition(sh);o.quaternion.copy(q3);o.position.copy(sh).sub(n.copy(W.v).applyQuaternion(q3))}else{o.quaternion.copy(q);o.position.copy(at)}o.updateMatrixWorld(true)}
G.carArm=carArm;
