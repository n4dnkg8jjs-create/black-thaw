// The crane at the ship berth: the same crane as the others, but this one turns, its hook goes up and down, and a man can climb it and drive it.
// G.crane: {x,z, yaw, hook (height of the hook), swing, load(obj|null), drive(dt,slew,hoist), hookPos(out), cab(out), deck, foot}
import * as THREE from 'three';
import {G} from '../core/game.js';import {clamp,damp} from '../core/util.js';import {Kit} from './kit.js';import {portalCrane2} from './yardcrane.js';import {LAMPS} from './landmarks.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
export const DOCKCRANE={x:178,z:515};
const R=25.2,TIP=34,HOOK0=7.75,TOP=27;let C=null;
export function buildDockCrane(parent,col){const{x,z}=DOCKCRANE,mk=(part,X,Z,o)=>{const K=new Kit('dc'),F=new Kit('dcd',{shadow:false});portalCrane2(K,F,X,Z,{part,...o});const g=new THREE.Group(),f=new THREE.Group();K.group(g);F.group(f);g.add(f);g.userData.fine=f;return g};
  const root=new THREE.Group(),base=mk('base',0,0,{col:(a,b,c,w,h,d)=>col(a+x,b,c+z,w,h,d)}),top=mk('top',0,0,{}),hook=mk('hook',0,0,{});root.position.set(x,0,z);root.add(base,top);
  // the hook is built out at the end of the jib: bring it to the middle of its own group, so that it can hang from anywhere
  const H=new THREE.Group();hook.position.set(0,-HOOK0,-R);H.add(hook);root.add(H);
  const rope=new THREE.CylinderGeometry(.016,.016,1,5).translate(0,-.5,0),rm=new THREE.MeshStandardMaterial({color:0x2a2c2e,roughness:.7,metalness:.4}),ropes=[-.24,-.12,.12,.24].map(a=>{const m=new THREE.Mesh(rope,rm);m.userData.a=a;root.add(m);return m});
  // the platform under the slewing house can be walked on
  col(x,13.8,z,8.3,.16,9.9);for(const e of[-1,1]){col(x+e*4.12,14.4,z,.08,1.1,9.8);col(x,14.4,z+e*4.87,8.3,1.1,.08)}G.phys.box(x,16.2,z-1.6,2.2,2.2,3.5,0,{mat:'metal'});
  LAMPS.push({x:x+2.4,y:12.6,z:z+6,W:1,i:60,r:22},{x:x-2.4,y:12.6,z:z+6,W:1,i:60,r:22});parent.add(root);root.traverse(o=>{o.frustumCulled=true});
  C=G.crane={x,z,R,root,top,H,yaw:0,w:0,hook:HOOK0,v:0,s:V(),sv:V(),mass:0,obj:null,lift:0,held:false,deck:{x:x-3.2,y:13.9,z:z-4,yaw:.6},foot:{x:x-5.7,y:.1,z:z-4.4,yaw:Math.PI/2},
    // where the hook hangs, with its swing
    hookPos(o=V()){return o.set(x+Math.sin(C.yaw)*R+C.s.x,C.hook,z+Math.cos(C.yaw)*R+C.s.z)},cab(o=V(),a=0,b=0,c=0){const s=Math.sin(C.yaw),k=Math.cos(C.yaw),u=2.3+a,w=2.75+c;return o.set(x+u*k+w*s,16.45+b,z-u*s+w*k)},
    load(obj,h=0){C.obj=obj;C.lift=h;C.sv.set(0,0,0);C.s.set(0,0,0)},
    // slew -1..1 (to the left and right of the man in the cab), hoist -1..1
    drive(dt,slew,hoist){C.held=true;C.w=damp(C.w,-slew*.19,slew?1.1:1.7,dt);C.v=damp(C.v,hoist*(hoist>0?3.2:3.8),hoist?2.2:4,dt);C.hook=clamp(C.hook+C.v*dt,.6,TOP);if(C.hook<=.6||C.hook>=TOP)C.v=0},
    reset(){C.held=false;C.load(null);C.yaw=0;C.w=0;C.hook=HOOK0;C.v=0;C.s.set(0,0,0);C.sv.set(0,0,0)},
    update(dt){const f=G.focus||G.camera?.position,d=f?Math.hypot(f.x-x,f.z-z):0,c=G.camera.position,dc=Math.hypot(c.x-x,c.z-z);root.visible=dc<190||C.held;for(const g of[base,top,hook])g.userData.fine.visible=dc<80||C.held;if(!root.visible)return;
      if(!C.held&&G.time>0){C.w=0}dt=Math.min(dt,.05);const w0=C.w,p0x=Math.sin(C.yaw)*R,p0z=Math.cos(C.yaw)*R;C.yaw+=C.w*dt;const p1x=Math.sin(C.yaw)*R,p1z=Math.cos(C.yaw)*R;
      // the load lags behind, then swings: a pendulum on the rope that is out
      const L=Math.max(5,TIP-C.hook);C.s.x-=p1x-p0x;C.s.z-=p1z-p0z;C.sv.x+=(-9.8/L*C.s.x-C.sv.x*(C.w?.55:.8))*dt;C.sv.z+=(-9.8/L*C.s.z-C.sv.z*(C.w?.55:.8))*dt;C.s.x+=(C.sv.x)*dt+(p1x-p0x)*.86;C.s.z+=C.sv.z*dt+(p1z-p0z)*.86;const m=Math.hypot(C.s.x,C.s.z);if(m>5){C.s.multiplyScalar(5/m)}void w0;
      top.rotation.y=C.yaw;const h=C.hookPos(V()),tx=p1x,tz=p1z;H.position.set(h.x-x,h.y,h.z-z);H.rotation.y=C.yaw;const D=V(tx,TIP-.1,tz).sub(V(h.x-x,h.y+1.6,h.z-z)),l=D.length();for(const r of ropes){const a=r.userData.a,ca=Math.cos(C.yaw)*a,sa=-Math.sin(C.yaw)*a;r.position.set(tx+ca,TIP-.1,tz+sa);r.scale.set(1,l,1);r.quaternion.setFromUnitVectors(V(0,1,0),D.clone().normalize())}
      if(C.obj){C.obj.position.set(h.x,h.y-C.lift,h.z);C.obj.rotation.set(C.s.z*.02,(C.obj.userData.y0||0)+C.yaw*.9,-C.s.x*.02)}void d}};
  C.update(0);return C}
