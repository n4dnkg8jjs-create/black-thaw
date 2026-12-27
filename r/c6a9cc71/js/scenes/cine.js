// Camera work and acting shared by conversations and cutscenes: handheld rig, blocked-view tests, key light, actors, captions.
import * as THREE from 'three';
import {G} from '../core/game.js';import {Character} from '../actors/character.js';import {wearFace,faceOf} from '../actors/face.js';import {GR} from '../core/physics.js';import {LAMPS} from '../world/landmarks.js';import {clamp,damp,dampAngle,lerp,smooth,wrapPi} from '../core/util.js';
export const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const a1=V(),a2=V(),a3=V(),UP=V(0,1,0),SOLID=GR.WORLD|GR.VEH|GR.PROP|GR.GLASS;
// ---- where a face is ----
// where the eyes are and how big the head is, measured once on every body: the points that a blink moves, and the skin round them.
// head() is the point between the eyes and the mouth, where a lens looks. {y,z: eyes from the head bone, w: half the width of the head at the temples, k: size against an ordinary head}
const EYE=new WeakMap();export const eyes=ch=>{const m=(ch.meshes||[]).find(m=>m.morphTargetDictionary?.blink!=null&&m.geometry.morphAttributes.position&&m.skeleton&&m.visible)||(ch.meshes||[]).find(m=>m.morphTargetDictionary?.blink!=null&&m.geometry.morphAttributes.position&&m.skeleton);if(!m)return{y:.097,z:.096,w:.091,k:1};let e=EYE.get(m.geometry);if(e)return e;
  const g=m.geometry,P=g.attributes.position,D=g.morphAttributes.position[m.morphTargetDictionary.blink],v=V(),q=V(),c=V(),bi=m.skeleton.bones.findIndex(b=>b.name==='Head'),I=m.skeleton.boneInverses[bi];let n=0;if(bi<0)return{y:.097,z:.096,w:.091,k:1};const M=new THREE.Matrix4().multiplyMatrices(I,m.bindMatrix),B=ch.b.Head,R=new THREE.Matrix4();{let r=I.clone().invert();R.extractRotation(r)}
  const at=i=>q.fromBufferAttribute(P,i).applyMatrix4(M).applyMatrix4(R);for(let i=0;i<P.count;i++){v.fromBufferAttribute(D,i);if(!g.morphTargetsRelative)v.sub(q.fromBufferAttribute(P,i));const l=v.length();if(l<.0008)continue;c.addScaledVector(at(i),l);n+=l}
  if(!n)return{y:.097,z:.096,w:.091,k:1};c.multiplyScalar(1/n);let w=0;for(let i=0;i<P.count;i++){at(i);if(Math.abs(q.y-c.y-.02)<.012&&q.z<c.z-.045&&Math.abs(q.x)<.13)w=Math.max(w,Math.abs(q.x))}
  w=w||.091;e={y:c.y,z:c.z,w,k:Math.min(1.35,Math.max(.92,(c.y/.097+w/.091)/2))};EYE.set(g,e);return e};
export const head=(ch,out=V())=>{const h=ch.b?.Head;if(!h)return out.set(ch.pos.x,ch.pos.y+1.62,ch.pos.z);out.setFromMatrixPosition(h.matrixWorld);out.y+=eyes(ch).y*.67;return out};
export const face=ch=>{try{return faceOf(ch)}catch{return null}};
// ---- camera rig: cuts, slow pushes, a hand that is never quite still ----
const n1=(t,s)=>Math.sin(t*1.13+s)*.5+Math.sin(t*2.41+s*1.7)*.3+Math.sin(t*4.07+s*2.3)*.2;
export class Rig{
  constructor(){this.p=V();this.l=V();this.pb=V();this.lb=V();this.fov=32;this.fovb=32;this.t=0;this.d=1;this.k=1;this.hand=1;this.roll=0;this.sd=Math.random()*20;this.kick=0;this.kt=0}
  // cut to a view. to: end position, target and lens reached over `time`. track: function giving a moving target
  cut({p,l,fov=32,to,time=5,hand=1,track,anchor,ease=true,roll=0}){this.p.copy(p);this.l.copy(l);this.fov=fov;this.pb.copy(to?.p||p);this.lb.copy(to?.l||l);this.fovb=to?.fov??fov;this.t=0;this.d=time;this.hand=hand;this.track=track||null;this.anchor=anchor||null;this.ao=V();if(anchor)this.a0=anchor(V()).clone();this.ease=ease;this.roll=roll;this.tl=track?track(V()).clone():null;this.sd=Math.random()*20;this.apply(0);return this}
  // anchor: somebody whose shoulder the camera looks over. It drifts with him, or he sways into the picture
  shake(v){this.kick=Math.max(this.kick,v)}
  apply(dt){const c=G.camera;this.t+=dt;const q=clamp(this.t/this.d,0,1),k=this.ease?q*q*(3-2*q):q,T=G.time*.55,h=this.hand*.011;this.kick*=Math.exp(-6*dt);this.kt+=dt;
    c.position.lerpVectors(this.p,this.pb,k);if(this.anchor){this.anchor(a1).sub(this.a0).setY(0).clampLength(0,.3);this.ao.x=damp(this.ao.x,a1.x,4,dt);this.ao.z=damp(this.ao.z,a1.z,4,dt);c.position.add(this.ao)}const s=this.kick;c.position.x+=n1(T,this.sd)*h+(s?Math.sin(this.kt*71)*s*.03:0);c.position.y+=n1(T,this.sd+5)*h*.8+(s?Math.sin(this.kt*93)*s*.04:0);c.position.z+=n1(T,this.sd+9)*h;
    if(this.track){this.track(a1);this.tl.x=damp(this.tl.x,a1.x,5,dt);this.tl.y=damp(this.tl.y,a1.y,5,dt);this.tl.z=damp(this.tl.z,a1.z,5,dt);a2.copy(this.tl)}else a2.lerpVectors(this.l,this.lb,k);
    const m=h*.55*c.position.distanceTo(a2);a2.x+=n1(T*.8,this.sd+3)*m;a2.y+=n1(T*.8,this.sd+7)*m;c.up.set(0,1,0);c.lookAt(a2);if(this.roll||s)c.rotateZ(this.roll+(s?Math.sin(this.kt*57)*s*.02:0));
    const f0=lerp(this.fov,this.fovb,k),f=this.lens?this.lens(f0,c):f0;if(Math.abs(c.fov-f)>.001){c.fov=f;c.updateProjectionMatrix()}c.updateMatrixWorld()}}
// is this a usable camera position for looking at target? returns how much of the way is free (1 = all of it)
export function open(target,pos,skip=null){a1.subVectors(pos,target);const l=a1.length();if(l<.05)return 1;a1.divideScalar(l);const o={x:target.x+a1.x*.16,y:target.y+a1.y*.16,z:target.z+a1.z*.16},t=G.phys.sphere(o,a1,l-.16,.13,SOLID);let k=(t+.16)/l;
  for(const n of G.npcs){if(n.dead||skip?.includes(n.ch))continue;head(n.ch,a2);const d=a3.subVectors(a2,target).dot(a1);if(d>0&&d<l+.4){a3.copy(target).addScaledVector(a1,Math.min(d,l));if(a3.distanceTo(a2)<.36)k=Math.min(k,.2)}}return Math.min(1,k)}
// two people, one line between them; all shots stay on the same side of it
export class Pair{
  constructor(a,b){this.a=a;this.b=b;this.side=1;
    // somebody placed this very moment has bones still at the origin
    for(const c of[a,b]){c.root.position.copy(c.pos);c.root.rotation.y=c.yaw;c.root.updateMatrixWorld(true)}this.pick()}
  // where a lamp would stand to light both faces from the camera's side
  key(){const f=this.frame('b','two'),r=f.p.clone().sub(f.l).setY(0).normalize();return f.l.clone().addScaledVector(r,1.05).setY(f.l.y+.72)}
  pick(){let bs=-1,bk=1;for(const s of[1,-1]){this.side=s;let sc=0;for(const[w,t]of[['a','ots'],['b','ots'],['a','cu'],['b','cu']]){const f=this.frame(w,t);sc+=open(f.l,f.p,[this.a,this.b])}const f=this.frame('a','two');sc+=open(f.l,f.p,[this.a,this.b])*1.2;if(sc>bs+.15){bs=sc;bk=s}}this.side=bk}
  // who: 'a' or 'b' is looked at. kind: ots, cu, two
  // helmets, caps and hard hats need more air above the eyes
  static HAT=new Set(['police','trooper','heavy','officer','worker']);
  frame(who,kind,zoom=0){const X=who==='a'?this.a:this.b,Y=who==='a'?this.b:this.a,x=head(X,V()),y=head(Y,V());const d=V(x.x-y.x,0,x.z-y.z);let L=d.length();if(L<.05){d.set(0,0,1);L=1}d.divideScalar(L);const sg=who==='a'?1:-1,r=V(-d.z,0,d.x).multiplyScalar(this.side*sg);
    if(kind==='two'){const m=x.clone().lerp(y,.5);m.y=Math.min(x.y,y.y)-.16;return{p:m.clone().addScaledVector(r,2.35+Math.max(0,L-1.3)*.8).addScaledVector(d,.5).add(V(0,.02,0)),l:m,fov:34}}
    if(kind==='cu'){const hat=Pair.HAT.has(X.id),l=x.clone().addScaledVector(r,-.015);l.y-=hat?-.005:.045;const D=(1.12-zoom*.16+(hat?.1:0))*eyes(X).k;return{p:x.clone().addScaledVector(d,-D*.88).addScaledVector(r,D*.47).add(V(0,.0,0)),l,fov:29-zoom*2+(hat?3:0)}}
    const l=x.clone().addScaledVector(r,.1);l.y-=.09;const back=.70,off=.50;return{p:y.clone().addScaledVector(d,-back).addScaledVector(r,off).add(V(0,.05,0)),l,fov:25.5}}
  // the wanted view, moved in along its own line if something is in the way
  view(who,kind,zoom){const f=this.frame(who,kind,zoom);let k=open(f.l,f.p,[this.a,this.b]);if(k<.98&&kind!=='cu'){const g=this.frame(who,'cu',zoom),q=open(g.l,g.p,[this.a,this.b]);if(k<.72||kind==='two'){f.p=g.p;f.l=g.l;f.fov=g.fov;k=q}}if(k<.8){const s0=this.side;this.side=-s0;const g=this.frame(who,'cu',zoom),q=open(g.l,g.p,[this.a,this.b]);if(q>k+.15){f.p=g.p;f.l=g.l;f.fov=g.fov;k=q}this.side=s0}if(k<.98){const l=f.p.distanceTo(f.l);f.p.sub(f.l).multiplyScalar(Math.max(.55/l,k-.04)).add(f.l);f.fov=Math.min(48,f.fov/Math.max(.55,k))}return f}}
// ---- a soft light for the faces, borrowed from the pool the lamps use. Daylight needs none ----
// Works by day too: backlit faces need it most then
export function keyLight(p,o={}){const inside=!!G.inside,day=!inside&&(G.weather?.lights??0)<.05,l={x:p.x,y:p.y,z:p.z,c:o.c??(day?0xfff3e6:0xffe3c2),i:o.i??(inside?4.5:day?5:6),r:o.r??5,pri:.002};if(G.lights?.add){G.lights.add(l);return{l,off(){G.lights.remove(l)}}}const list=inside?G.inside.lamps:LAMPS;list.push(l);return{l,off(){l.off=true;const i=list.indexOf(l);if(i>=0)list.splice(i,1)}}}
// ---- named poses with a plain clip to fall back on ----
// (the standing idle belongs to the walk blend: played as a pose it would cancel itself and leave the bind pose)
const LOCOM=new Set(['Idle_Loop','Walk_Loop','Jog_Fwd_Loop','Sprint_Loop','Crouch_Idle_Loop','Crouch_Fwd_Loop']);
const plain=(ch,fb,o={})=>{if(!fb||ch.full?.name===fb)return 0;if(LOCOM.has(fb)){ch.stop?.(.3);return 0}const d=ch.play(fb,{fade:o.fade??.35,loop:o.loop??/Loop$/.test(fb),hold:!!o.hold,rate:o.rate||1});if(ch.full&&o.soft!==false)ch.full.soft=true;return d};
export const act=(ch,name,o={},fb)=>ch.pose&&ch.has?.(name)?ch.pose(name,o):plain(ch,fb,o);
export const gesture=(ch,name,o,fb)=>ch.gesture&&ch.has?.(name)?ch.gesture(name,o):plain(ch,fb);
export const lookAt=(ch,p)=>{if(ch.lookAt)ch.lookAt(p);else ch.look=p?clamp(wrapPi(Math.atan2(p.x-ch.pos.x,p.z-ch.pos.z)-ch.yaw),-1.1,1.1):0;face(ch)?.look?.(p)};
// ---- an actor: a body the scene owns, with no brain of its own ----
// how far a head may hang (radians below the horizon) before the neck takes it back, so that a face stays readable
const lf=new THREE.Vector3(),ll=new THREE.Vector3(),lq=new THREE.Quaternion(),lr=new THREE.Quaternion();
function level(c,max){const f=faceOf(c),h=c.b.Head,n=c.b.neck_01;if(!f||!h||!n||!c.b.pelvis)return;/* who lies or crawls keeps his head as it is. In between it comes in little by little: a hard limit made the head jump whenever somebody bent over it */const up=clamp((h.matrixWorld.elements[13]-c.b.pelvis.matrixWorld.elements[13]-.24)/.30,0,1);if(up<=0)return;c.root.updateMatrixWorld(true);lf.copy(f.f).transformDirection(h.matrixWorld);const p=Math.asin(clamp(-lf.y,-1,1));if(p<=max)return;ll.copy(f.l).transformDirection(h.matrixWorld);const d=Math.min(.9,p-max)*up*up*(3-2*up),put=(b,k)=>{b.getWorldQuaternion(lr);c.wset(b,lr.premultiply(lq.setFromAxisAngle(ll,-d*k)))};put(n,.45);put(h,.55)}
export class Actor{
  constructor(id,x,y,z,yaw=0,o={}){this.ch=new Character(id,{nolod:true,.../* a prisoner looks the same in the film */(id==='player'&&G.player?.bareOn?{tint:G.player.tint}:{}),...o});this.ch.pos.set(x,y,z);this.ch.yaw=yaw;this.to=null;this.sp=1.3;this.ty=null;this.post=null;this.gy=y}
  mask(on){for(const[k,v]of[['mask',on]])this.ch.setMesh(k,v);/* his own hair must not come through the hair of the mask */if(this.ch.id==='player')wearFace(this.ch,G.mask?.face||'anders',!!on);return this}gloves(on){this.ch.setMesh('gloves',on);this.ch.setMesh('hands',!on);return this}
  // a new body is let fall into its pose before anybody looks at it
  settle(n=9){if(!this.fresh)return this;this.fresh=0;const to=this.to;this.to=null;for(let i=0;i<n;i++)this.update(.045);this.to=to;this.ch.root.updateMatrixWorld(true);return this}
  walk(x,z,sp=1.3,face){this.to={x,z,face};this.sp=sp;return this}
  update(dt){const c=this.ch;if(this.to){const dx=this.to.x-c.pos.x,dz=this.to.z-c.pos.z,d=Math.hypot(dx,dz);if(d<.06){this.to=null;c.vel.set(0,0,0);this.on?.()}else{const s=Math.min(this.sp,d*3+.15);c.vel.x=damp(c.vel.x,dx/d*s,8,dt);c.vel.z=damp(c.vel.z,dz/d*s,8,dt);c.yaw=dampAngle(c.yaw,this.to.face??Math.atan2(dx,dz),7,dt);const k=Math.min(1,d/(Math.hypot(c.vel.x,c.vel.z)*dt||1e9));c.pos.x+=c.vel.x*dt*k;c.pos.z+=c.vel.z*dt*k}}else{c.vel.x=damp(c.vel.x,0,12,dt);c.vel.z=damp(c.vel.z,0,12,dt);if(this.ty!=null)c.yaw=dampAngle(c.yaw,this.ty,6,dt)}
    if(this.ground)c.pos.y=this.ground(c.pos.x,c.pos.z);c.update(dt);if(this.lvl!==0)level(c,this.lvl??.55);if(this.post){this.post(dt,c);c.root.updateMatrixWorld(true)}}
  dispose(){this.ch.dispose()}}
// ---- hand-made poses: turn a bone in world space, put a palm somewhere, hold the pelvis in a place ----
const qa=new THREE.Quaternion(),qb=new THREE.Quaternion(),qc=new THREE.Quaternion(),qd=new THREE.Quaternion(),IDQ=new THREE.Quaternion();
export const turn=(ch,n,ax,a)=>{const b=ch.b[n];if(!b||!a)return;b.getWorldQuaternion(qa);ch.wset(b,qa.premultiply(qb.setFromAxisAngle(ax,a)))};
// s side, p wrist, F where the fingers point, N where the palm faces, pole elbow direction
export const hand=(ch,s,p,F,N,pole,curl=.5,w=1)=>{const b=ch.b,f=G.ref?.['f'+s];if(!f)return;ch.limb(b['upperarm_'+s],b['lowerarm_'+s],b['hand_'+s],p,pole,w);if(w<.5)return;const h0=b['hand_'+s].getWorldQuaternion(qa),h1=qc.setFromUnitVectors(a1.copy(f.f).applyQuaternion(h0),F).multiply(h0),c=a1.copy(f.n).applyQuaternion(h1),q=a2.copy(N).addScaledVector(F,-N.dot(F)).normalize();h1.premultiply(qd.setFromAxisAngle(F,Math.atan2(a3.crossVectors(c,q).dot(F),c.dot(q))));ch.wset(b['hand_'+s],h1);for(const n of['index','middle','ring','pinky'])for(const j of[1,2,3]){const x=b[`${n}_0${j}_${s}`];if(!x)continue;if(curl>=0)x.quaternion.slerp(IDQ,(1-curl)*(j===1?.5:.8));}};
export const bone=(ch,n,o=V())=>o.setFromMatrixPosition(ch.b[n].matrixWorld);
export const foot=(ch,s,p,F,pole)=>{const b=ch.b,f=b['foot_'+s].getWorldQuaternion(qa).clone();ch.limb(b['thigh_'+s],b['calf_'+s],b['foot_'+s],p,pole,1);ch.wset(b['foot_'+s],F||f)};
// ---- a scene as a list of moments: [seconds, what happens] ----
export function timeline(dur,marks,tick,rest={}){let t=0,i=0,res,on=false,hold=false,over=false;marks.sort((a,b)=>a[0]-b[0]);const done=new Promise(r=>res=r);return{start(){on=!over},hold(v){hold=v},get t(){return t},update(dt){if(!on||hold)return;t+=dt;while(i<marks.length&&marks[i][0]<=t)marks[i++][1]();tick?.(dt,t);if(t>=dur){on=false;res(true)}},skip(){on=false;over=true;res('skip')},done,...rest}}
// lights and glows for a scene: soft discs that ignore the fog
let glowT=null;export function glow(c,size,o={}){if(!glowT){const n=128,q=document.createElement('canvas');q.width=q.height=n;const x=q.getContext('2d'),g=x.createRadialGradient(n/2,n/2,0,n/2,n/2,n/2);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.12,'rgba(255,255,255,.62)');g.addColorStop(.35,'rgba(255,255,255,.17)');g.addColorStop(.7,'rgba(255,255,255,.035)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,n,n);glowT=new THREE.CanvasTexture(q)}const s=new THREE.Sprite(new THREE.SpriteMaterial({map:glowT,color:c,blending:o.normal?THREE.NormalBlending:THREE.AdditiveBlending,transparent:true,depthWrite:false,depthTest:o.depth!==false,fog:false,opacity:o.a??1}));s.scale.setScalar(size);if(o.sy)s.scale.y=size*o.sy;G.scene.add(s);s.off=()=>{G.scene.remove(s);s.material.dispose()};return s}
// recolour an actor's cloth or skin; the material is its own copy already
export const dye=(ch,o,only)=>{for(const m of ch.meshes){if(only&&!only.test(m.name+(m.parent?.name||'')))continue;for(const x of[].concat(m.material))if(o[x.name]!=null)x.color.setHex(o[x.name])}};
// lines of a scene, one after the other, without holding the scene up
export const say=(l,radio)=>{for(const[w,t]of l)G.ui.line(w,t,!!radio)};
// a dated title in the lower left, the way a file is stamped
export function caption(a,b){const d=document.createElement('div');d.style.cssText='position:fixed;left:7vw;top:16vh;z-index:40;color:#e9ece6;font-family:Hakk,"Barlow Condensed",sans-serif;pointer-events:none;opacity:0;transition:opacity .9s;text-shadow:0 1px 10px rgba(0,0,0,.8);max-width:min(560px,80vw)';const x=document.createElement('div'),y=document.createElement('div');x.textContent=a;y.textContent=b||'';x.style.cssText='font-size:clamp(22px,3.8vh,38px);font-weight:600;line-height:1.1';y.style.cssText='font-size:clamp(15px,2.2vh,21px);line-height:1.35;margin-top:.35em;color:#c4ccc6;font-family:"Barlow Semi Condensed",sans-serif';d.append(x,y);document.body.append(d);requestAnimationFrame(()=>requestAnimationFrame(()=>d.style.opacity=1));return{off(){d.style.opacity=0;setTimeout(()=>d.remove(),950)}}}
export {clamp,damp,dampAngle,lerp,smooth,wrapPi,THREE};
