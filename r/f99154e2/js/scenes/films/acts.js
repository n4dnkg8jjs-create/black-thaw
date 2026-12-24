// What every film does the same way: bodies on their marks, faces, and a close view that always stays on its side of the line.
import * as THREE from 'three';
import {G} from '../../core/game.js';import {Y0} from '../../world/interior.js';import {eyes,V,head,face,turn,bone,clamp,damp,lerp,smooth} from '../cine.js';import {idOf} from './cast.js';
export {V,head,face,turn,bone,clamp,damp,lerp,smooth,THREE,Y0,G,idOf};export const PI=Math.PI,X=V(1,0,0),Y=V(0,1,0),W=(x,y,z)=>V(x,Y0+y,z);
export const hd=(a,dy=0)=>v=>{head(a.ch,v);v.y+=dy;return v},at=(a,dy=0)=>{a.fresh&&a.settle?.();return hd(a,dy)(V())};
export const look=(a,p)=>{const q=p?.ch?at(p):p;a.ch.idT=1e9;if(a.ch.idl)a.ch.idl.d=0;a.ch.lookAt?.(q);if(q)face(a.ch)?.look?.(q)},mood=(a,m)=>{try{face(a.ch)?.mood?.(m)}catch{}},hi=(...L)=>{for(const a of L)try{face(a.ch)?.hi?.(true)}catch{}};
// a person as they are at home: own face, own hands
export const bare=(F,who,x,y,z,yaw=0,o={})=>{const id=idOf(who),a=F.add(id,x,y,z,yaw,o);if(id==='player'||id==='elias_field')a.mask(false).gloves(false);return a};
// in his good face, gloves on
export const dressed=(F,x,y,z,yaw=0,o={})=>{const a=F.add('player',x,y,z,yaw,o);a.mask(true).gloves(true);return a};
export const pose=(a,n,o)=>{if(o?.fade===0)a.fresh=1;return a.ch.pose?.(n,{fade:.35,...o})},ges=(a,n,o)=>a.ch.gesture?.(n,o),reach=(a,s,p,o)=>a.ch.reach?.(s,{...(p.isVector3?{at:p.toArray()}:{on:p}),...o});
// close or medium view of a while he talks to b. side: +1/-1 = which side of the line, d: metres from the face, deg: how far off the eye line
// ---- nothing may stand between the lens and a face: every other body, his own arms and the things of the film are tested, and the camera steps round them ----
const bp=(ch,n,v)=>ch.b[n]?v.setFromMatrixPosition(ch.b[n].matrixWorld):null,A1=V(),A2=V(),S1=V(),RC=new THREE.Raycaster(),LIMB=['l','r'];
const segd=(q,a,b)=>{const d=S1.copy(b).sub(a),k=clamp(V().copy(q).sub(a).dot(d)/(d.lengthSq()||1),0,1);return q.distanceTo(d.multiplyScalar(k).add(a))};
export function blocked(F,cam,to,a){let bad=0;const P=[],L=cam.distanceTo(to),n=9,end=1-Math.min(.6,.17/L);for(let i=0;i<=n;i++)P.push(cam.clone().lerp(to,i/n*end));const seg=(ch,x,y,r)=>{if(!bp(ch,x,A1)||!bp(ch,y,A2))return;for(let i=0;i<P.length;i++){const q=segd(P[i],A1,A2)-r-(i<3?.10:.02);if(q<0)bad+=-q+.02}};
  for(const b of F.acts){const c=b.ch;if(!c.b||c.root.visible===false)continue;for(const s of LIMB){seg(c,'upperarm_'+s,'lowerarm_'+s,.065);seg(c,'lowerarm_'+s,'hand_'+s,.055);if(b!==a)seg(c,'thigh_'+s,'calf_'+s,.09)}if(b===a)continue;seg(c,'pelvis','spine_03',.19);seg(c,'spine_03','neck_01',.17);seg(c,'neck_01','Head',.13);if(bp(c,'Head',A1)){A2.copy(A1);A2.y+=.14;for(const q of P)if(q.distanceTo(A2)<.16)bad+=.1}}
  const O=[];for(const o of F.objs)if(o.visible&&!o.isSprite&&!o.isPoints)O.push(o);if(F.S?.group)O.push(F.S.group);RC.set(cam,V().copy(to).sub(cam).normalize());RC.near=0;RC.far=L*end;try{const h=RC.intersectObjects(O,true).find(h=>h.object.isMesh&&h.object.visible&&![].concat(h.object.material)[0]?.transparent);if(h)bad+=1}catch{}return bad}
export function on(F,a,b,o={}){const x=at(a,o.dy??-.045),y=b.isVector3?b.clone():at(b),d=y.clone().sub(x).setY(0);if(d.length()<.05)d.set(Math.sin(a.ch.yaw),0,Math.cos(a.ch.yaw));d.normalize();for(const b of F.acts)if(b.fresh)b.settle();let s=(o.side??1),D=(o.d??.95)*eyes(a.ch).k,dg=o.deg??24;
  if(o.free!==0){let best=1e9,B=null;for(const[k,g,m]of[[1,0,1],[1,12,1],[1,-12,1],[-1,0,1],[1,24,1],[-1,14,1],[1,0,.8],[1,38,1],[-1,28,1],[-1,0,.8],[1,54,1],[-1,46,1],[1,30,.72],[-1,30,.72]]){const e=Math.max(6,dg+g),c=d.clone().applyAxisAngle(Y,e*PI/180*s*k),p=x.clone().addScaledVector(c,D*m).add(V(0,o.h??0,0)),v=blocked(F,p,x,a);if(v<best-.001){best=v;B=[s*k,e,D*m]}if(!v)break}[s,dg,D]=B}
  const q=dg*PI/180*s,c=d.clone().applyAxisAngle(Y,q),r=c.clone().multiplyScalar(D),p=x.clone().add(r).add(V(0,o.h??0,0)),lead=d.clone().multiplyScalar(.03).add(V(-d.z,0,d.x).multiplyScalar(-s*(o.lead??.035)));
  const e=x.clone().add(c.multiplyScalar(D-(o.push??.10))).add(V(0,o.h??0,0)),tr=v=>hd(a,o.dy??-.045)(v).add(lead);
  F.rig.cut({p,l:tr(V()),fov:o.fov??27,track:tr,to:{p:e,l:tr(V()),fov:(o.fov??27)-(o.zoom??1.2)},time:o.time??8,hand:o.hand??.5});
  if(o.key!==0){const k=d.clone().applyAxisAngle(Y,-(o.kdeg??48)*PI/180*s).multiplyScalar(o.kd??1.25).add(x).add(V(0,o.kh??.55,0));F.key(k,x,o.kc??0xffd0a0,o.ki??4.2,{angle:.42,r:5,soft:o.soft??3.5})}
  hi(a);if(o.look!==0)look(a,b);return{p,x,d}}
// over b's shoulder onto a
export function over(F,a,b,o={}){const x=at(a,-.06),y=at(b),d=y.clone().sub(x).setY(0).normalize(),r0=V(d.z,0,-d.x),pt=(s,off,back)=>y.clone().addScaledVector(d,back).addScaledVector(r0,off*s).add(V(0,o.h??.03,0));let s=o.side??1,B=null,best=1e9;const f0=o.off??.40,b0=o.back??.62;
  for(const[k,m,n]of[[1,0,0],[1,.10,0],[1,.10,.15],[1,.22,.1],[-1,0,0],[-1,.12,.1],[1,.32,-.1],[-1,.28,0],[1,.45,-.25]]){const p=pt(s*k,f0+m,b0+n),v=blocked(F,p,x,a);if(v<best-.001){best=v;B=[p,s*k]}if(!v)break}
  const p=B[0];s=B[1];const r=r0.clone().multiplyScalar(s),l=x.clone().addScaledVector(r,.10);F.rig.cut({p,l,fov:o.fov??30,to:{p:p.clone().addScaledVector(d,-(o.push??.12)),l,fov:(o.fov??30)-1},time:o.time??9,hand:o.hand??.5});if(o.key!==0){const k=x.clone().addScaledVector(d,.9).addScaledVector(r,-.8).add(V(0,.6,0));F.key(k,x,o.kc??0xffd0a0,o.ki??5,{angle:.45,r:5})}hi(a,b);look(a,b);look(b,a)}
export const view=(F,p,l,fov,q,m,f2,time=8,hand=.5)=>F.rig.cut({p,l,fov,to:q?{p:q,l:m||l,fov:f2??fov}:undefined,time,hand});
// runs a function every frame until the shot ends; several can run
export const every=(F,f)=>{const L=F.ev??=[];L.push(f);F.tick=(dt,t)=>{for(const q of F.ev)q(dt,t)}};
export const fresh=F=>{F.ev=[...(F.st||[])];F.tick=(dt,t)=>{for(const q of F.ev)q(dt,t)}};
// something of the place itself (a flame, a drip): it outlives the shots of its stage
export const always=(F,f)=>{(F.st??=[]).push(f);every(F,f);F.off.push(()=>{F.st=F.st.filter(q=>q!==f)})};
export const mesh=(g,c,o={})=>{const m=new THREE.Mesh(g,c.isMaterial?c:new THREE.MeshStandardMaterial({color:c,roughness:.7,...o}));m.castShadow=m.receiveShadow=true;m.userData.own=true;return m};
// title card at the end of a film
export function title(F,t){const d=document.createElement('div');d.textContent=t;d.style.cssText='position:fixed;inset:0;display:grid;place-items:center;z-index:42;color:#dfe6e3;font:600 clamp(44px,9vh,110px)/1 Hakk,"Barlow Condensed",sans-serif;opacity:0;transition:opacity 2.2s;pointer-events:none;text-shadow:0 2px 30px rgba(0,0,0,.55)';document.body.append(d);requestAnimationFrame(()=>requestAnimationFrame(()=>d.style.opacity=1));F.last=()=>d.remove();return d}
