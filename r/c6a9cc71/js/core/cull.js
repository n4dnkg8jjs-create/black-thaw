// What is drawn where. People behind the camera cost nothing in the picture but keep their shadow, and the simple
// body that throws a near person's shadow is never drawn in the picture itself.
import * as THREE from 'three';import {G} from './game.js';import {initSight,sight} from '../world/sight.js';
const fr=new THREE.Frustum(),pm=new THREE.Matrix4(),sp=new THREE.Sphere(new THREE.Vector3(),2.3),out=[];
export const stats={people:0,hidden:0,cars:0};const cars=[];
// Soft dark patches where feet and cars meet the ground, so nobody floats in the shade. One draw for all of them.
function contacts(scene){const N=112,Z=32,px=new Uint8Array(Z*Z*4);for(let i=0;i<Z*Z;i++){const r=Math.min(1,Math.hypot(i%Z-15.5,(i/Z|0)-15.5)/15.5),a=Math.min(1,(1-r)*1.45);px[i*4]=px[i*4+1]=px[i*4+2]=255;px[i*4+3]=255*a*a*(3-2*a)}
  const tx=new THREE.DataTexture(px,Z,Z);tx.magFilter=tx.minFilter=THREE.LinearFilter;tx.needsUpdate=true;
  const m=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({map:tx,color:0x05080c,transparent:true,opacity:.62,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-6}),N);m.name='contact';m.frustumCulled=false;m.renderOrder=1;m.count=0;scene.add(m);
  const M=new THREE.Matrix4(),q=new THREE.Quaternion(),p=new THREE.Vector3(),k=new THREE.Vector3(),Y=new THREE.Vector3(0,1,0),B=new THREE.Vector3();let n=0;
  const put=(x,y,z,w,l,yaw)=>{if(n<N)m.setMatrixAt(n++,M.compose(p.set(x,y+.05,z),q.setFromAxisAngle(Y,yaw),k.set(w,1,l)))};
  const person=(ch,cam)=>{if(!ch||!ch.root.visible||ch.seated||ch.mount||ch.rd||ch.isMelted||ch.air||ch.swim)return;const d=(ch.pos.x-cam.x)**2+(ch.pos.z-cam.z)**2;if(d>1600)return;for(const s of['foot_l','foot_r']){if(!ch.boneOK)return;const e=ch.bone(s,B),h=e.y-ch.pos.y;if(h>.42||h<-.2)continue;const f=1-Math.max(0,h-.12)*2;put(e.x+Math.sin(ch.yaw)*.05,ch.pos.y,e.z+Math.cos(ch.yaw)*.05,.46*f,.66*f,ch.yaw)}};
  return cam=>{n=0;if(G.player?.ch&&!G.player.swim)person(G.player.ch,cam);for(const o of G.npcs)if(!o.dead)person(o.ch,cam);
    for(const v of G.vehicles)if(!v.d?.boat&&!v.d?.heli&&!v.wet&&!v.air&&v.obj?.visible&&v.pos.distanceToSquared(cam)<6400){const e=v.obj.matrixWorld.elements,w=v.wh?.find(Boolean);if(e[5]<.985||!w)continue;put(e[12],w.getWorldPosition(B).y-v.r,e[14],v.d.s[0]*2.35,v.d.s[2]*2.25,v.yaw)}
    m.count=n;m.instanceMatrix.needsUpdate=true}}
export function initCull(E){initSight(E.scene);const contact=contacts(E.scene);const s=E.scene,sun=E.sun,sh=sun.shadow,up=sh.updateMatrices.bind(sh);let open=false;
  const all=f=>{for(const n of G.npcs||[])if(n.ch?.root)f(n.ch)};
  s.onBeforeRender=(r,_,cam)=>{if(!cam.isPerspectiveCamera)return;contact(cam.position);const main=cam===G.camera;if(main)sight.stand(cam.position);pm.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);fr.setFromProjectionMatrix(pm);out.length=0;stats.people=0;
    all(ch=>{if(!ch.root.visible)return;stats.people++;if(ch.boneOK&&ch.r?.gp)ch.bone('pelvis',sp.center);else sp.center.copy(ch.pos).y+=1;if(!fr.intersectsSphere(sp)||main&&!ch.seated&&sight.hidden(sp.center.x-1.3,sp.center.z-1.3,sp.center.x+1.3,sp.center.z+1.3,sp.center.y+1.7)){ch.root.visible=false;out.push(ch)}});stats.hidden=out.length;cars.length=0;if(main)for(const v of G.vehicles||[])if(v.obj?.visible&&v!==G.player?.vehicle&&v.pos){const b=v.d?.s;if(!b||v.d.heli)continue;const r=Math.hypot(b[0],b[2])*1.15+.6;if(sight.hidden(v.pos.x-r,v.pos.z-r,v.pos.x+r,v.pos.z+r,v.pos.y+b[1]*1.5+2.5)){v.obj.visible=false;cars.push(v.obj)}}stats.cars=cars.length;open=true};
  const back=()=>{for(const ch of out)ch.root.visible=true;out.length=0;for(const o of cars)o.visible=true;cars.length=0};
  const simple=on=>all(ch=>{const w=ch.weapon;if(w?.isSoft&&!w.lite)w.liteM.visible=on;if(ch.shadowLod)for(const m of ch.lodM)m.visible=on&&!ch.off(m)});
  // the list for the picture is made by now, so this only changes what the sun sees
  sh.updateMatrices=l=>{if(open){back();simple(true)}up(l)};
  s.onAfterRender=()=>{if(!open)return;open=false;back();simple(false)}}
