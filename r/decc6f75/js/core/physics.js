// Thin wrapper over Rapier: world, collision groups, ray and shape queries, fixed-step loop.
import RAPIER from '../../../../vendor/rapier.mjs';
import {G} from './game.js';
import {GN,HG,HALF} from '../world/layout.js';
export const GR={WORLD:1,PLAYER:2,NPC:4,VEH:8,PROP:16,RAG:32,GLASS:64,/* a shop window one can stand behind: stops people and the camera, not eyes */PANE:128};
export const mask=(m,f)=>(m<<16)|f;
export let R=null;
export async function initPhysics(){await RAPIER.init();R=RAPIER;const w=new R.World({x:0,y:-12.5,z:0});w.timestep=1/60;w.numSolverIterations=6;
  w.mapNewSoftBodies=()=>{}; // we have no soft bodies; the wrapper walked over every collider of the city after each step to look for them
  // Rapier's wrapper finds things by slot only, so removing something twice wiped whatever had taken its slot since. Now only the thing itself can be removed.
  // guard-start
  for(const[f,set]of[['removeCollider','colliders'],['removeRigidBody','bodies'],['removeImpulseJoint','impulseJoints']]){const go=w[f].bind(w);w[f]=(o,k)=>{if(o&&w[set].get(o.handle)===o)go(o,k)}}
  // guard-end
  const P={w,R,acc:0,tag:new Map(),dyn:new Set()};
  P.box=(x,y,z,hx,hy,hz,yaw=0,data=null,o={})=>{const c=w.createCollider(R.ColliderDesc.cuboid(hx,hy,hz).setTranslation(x,y,z).setRotation({x:0,y:Math.sin(yaw/2),z:0,w:Math.cos(yaw/2)}).setFriction(o.f??.9).setCollisionGroups(mask(o.g||GR.WORLD,0xffff)));if(data)P.tag.set(c.handle,data);return c};
  P.mesh=(v,i,data)=>{const c=w.createCollider(R.ColliderDesc.trimesh(v,i).setFriction(.9).setCollisionGroups(mask(GR.WORLD,0xffff)));if(data)P.tag.set(c.handle,data);return c};
  P.terrain=()=>{const n=GN,h=new Float32Array((n+1)*(n+1));for(let j=0;j<=n;j++)for(let i=0;i<=n;i++)h[i*(n+1)+j]=HG[j*(n+1)+i]; // rapier wants column-major
    return w.createCollider(R.ColliderDesc.heightfield(n,n,h,{x:HALF*2,y:1,z:HALF*2}).setFriction(.8).setCollisionGroups(mask(GR.WORLD,0xffff)))};
  // dynamic body bound to an Object3D
  P.body=(obj,desc,cols,data)=>{const b=w.createRigidBody(desc);for(const c of cols){const k=w.createCollider(c,b);if(data)P.tag.set(k.handle,data)}/* a new body weighs nothing until the first world step: a car made on a slope divided by that nought in its springs and the engine switched it off for good */b.recomputeMassPropertiesFromColliders();const e={b,obj,data};P.dyn.add(e);return e};
  P.remove=e=>{if(!P.dyn.delete(e))return;if(w.getRigidBody(e.b.handle)===e.b)for(let i=e.b.numColliders();i--;){const c=e.b.collider(i);if(c)P.tag.delete(c.handle)}w.removeRigidBody(e.b)};
  P.drop=c=>{if(c&&w.getCollider(c.handle)===c){P.tag.delete(c.handle);w.removeCollider(c,false)}};
  const ray=new R.Ray({x:0,y:0,z:0},{x:0,y:0,z:1});
  P.ray=(o,d,max,filter=GR.WORLD|GR.VEH|GR.PROP|GR.GLASS,skip=null)=>{ray.origin=o;ray.dir=d;const h=w.castRayAndGetNormal(ray,max,true,undefined,mask(0xffff,filter),undefined,skip||undefined);if(!h)return null;const t=h.timeOfImpact;return{t,x:o.x+d.x*t,y:o.y+d.y*t,z:o.z+d.z*t,n:h.normal,c:h.collider,data:P.tag.get(h.collider.handle),body:h.collider.parent()}};
  P.clear=(a,b,filter=GR.WORLD|GR.VEH)=>{const dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z,l=Math.hypot(dx,dy,dz);if(l<.01)return true;return!P.ray(a,{x:dx/l,y:dy/l,z:dz/l},l-.05,filter)};
  const ball=new Map();P.sphere=(o,d,max,r,filter=GR.WORLD|GR.VEH)=>{let s=ball.get(r);if(!s)ball.set(r,s=new R.Ball(r));const h=w.castShape(o,{x:0,y:0,z:0,w:1},d,s,0,max,true,undefined,mask(0xffff,filter));return h?h.time_of_impact??h.timeOfImpact:max};
  P.events=new R.EventQueue(true);
  P.step=dt=>{P.acc=Math.min(P.acc+dt,.1);let n=0;while(P.acc>=1/60){P.pre?.(1/60);w.step(P.events);P.acc-=1/60;n++;
      P.events.drainContactForceEvents(e=>{const f=e.maxForceMagnitude(),a=P.tag.get(e.collider1()),b=P.tag.get(e.collider2());G.bus.emit('impact',a,b,f)})}
    if(n)for(const e of P.dyn){if(e.b.isSleeping()||!e.obj)continue;const t=e.b.translation(),q=e.b.rotation();e.obj.position.set(t.x,t.y,t.z);e.obj.quaternion.set(q.x,q.y,q.z,q.w)}return n};
  G.phys=P;return P}
