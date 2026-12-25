// The hand torch: a real thing that is held. In the left hand when that is free, under the barrel of a gun otherwise; the light leaves the lens and goes where he aims.
// Police and guards get theirs with attachTorch(ch,{mode:'hand'|'gun'}).
import * as THREE from 'three';
import {G} from '../core/game.js';import {A,inst} from '../core/assets.js';import {GR} from '../core/physics.js';import {clamp,damp,lerp} from '../core/util.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),Z=V(0,0,1),t1=V(),t2=V(),q1=new THREE.Quaternion(),all=new Set();
let body=null,lensM=null,coneG=null,coneM=null,haloM=null;
const mats=()=>{if(body)return;body=new THREE.MeshStandardMaterial({color:0x1d2022,roughness:.42,metalness:.75});lensM=new THREE.MeshBasicMaterial({color:0xfff6e4,toneMapped:false});
  coneG=new THREE.CylinderGeometry(.035,1,1,28,1,true).translate(0,-.5,0).rotateX(-Math.PI/2);
  coneM=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,uniforms:{k:{value:.1}},vertexShader:'varying float a;varying vec3 n,w;void main(){a=clamp(position.z,0.,1.);vec4 p=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);w=normalize(-p.xyz);gl_Position=projectionMatrix*p;}',fragmentShader:'uniform float k;varying float a;varying vec3 n,w;void main(){float f=pow(abs(dot(normalize(n),normalize(w))),1.6);float i=k*f*pow(1.-a,1.8)*smoothstep(0.,.03,a);gl_FragColor=vec4(vec3(1.,.96,.88)*i,i);}'});
  const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(255,248,232,1)');g.addColorStop(.18,'rgba(255,240,214,.45)');g.addColorStop(1,'rgba(255,236,200,0)');x.fillStyle=g;x.fillRect(0,0,64,64);haloM=new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false})};
// 14 cm of knurled aluminium, z forward, origin where the hand closes
function make(small){mats();let g;if(!small&&A.models?.wpn_torch&&!A.models.wpn_torch.scene.userData.missing){g=inst('wpn_torch');g.traverse(o=>{if(o.isMesh&&o.name==='lens')o.material=lensM})}else{g=new THREE.Group();const k=small?.72:1,cyl=(r0,r1,l,z,m)=>{const o=new THREE.Mesh(new THREE.CylinderGeometry(r0*k,r1*k,l*k,16).rotateX(Math.PI/2),m);o.position.z=z*k;o.castShadow=true;g.add(o);return o};cyl(.013,.013,.1,0,body);cyl(.021,.0135,.028,.063,body);cyl(.021,.021,.014,.083,body);cyl(.0145,.0145,.012,-.054,body);const l=cyl(.0175,.0175,.002,.0902,lensM);l.name='lens';l.castShadow=false}
  const h=new THREE.Sprite(haloM);h.scale.setScalar(.2);h.position.z=(small?.72:1)*.096;h.name='halo';g.add(h);const c=new THREE.Mesh(coneG,coneM);c.position.z=(small?.72:1)*.09;c.scale.set(1.35,1.35,5.2);c.name='cone';c.frustumCulled=false;c.renderOrder=6;g.add(c);return g}
// one torch on one person. aim(v) gives the direction; without it the light follows the face
export function attachTorch(ch,{mode='hand',aim=null,power=1}={}){const small=mode==='gun',m=make(small),T={ch,mode,m,k:0,want:1,dir:V(0,0,1),pos:V(),on(b=true){T.want=b?1:0},dispose(){all.delete(T);m.parent?.remove(m);T.light?.dispose?.();G.lights?.spots?.remove?.(T.light)}};T.aim=aim;T.power=power;all.add(T);G.scene.add(m);return T}
function place(T,dt){const ch=T.ch,m=T.m,gun=ch.weapon;T.k=damp(T.k,T.want,18,dt);const vis=T.k>.03&&ch.root.visible!==false||T.keep;m.visible=vis;if(T.k<.03)return false;
  if(T.mode==='gun'&&gun&&!gun.def.melee){const o=gun.obj,z=(gun.muzzle?(T.mz??=(o.updateMatrixWorld(true),o.worldToLocal(gun.muzzle.getWorldPosition(V())))):V(0,.05,.2));if(T.gun!==gun){T.gun=gun;T.mz=null;return place(T,0)}const pist=gun.def.hold==='pistol';t1.set(pist?0:-.026,z.y-(pist?.034:.012),z.z-(pist?.062:.16)).applyQuaternion(o.quaternion).add(o.position);T.pos.copy(t1);T.dir.copy(Z).applyQuaternion(o.quaternion);if(T.aim&&ch.aim>.5)T.dir.lerp(T.aim(t2),.8*ch.aim).normalize()}
  else{ch.bone('middle_01_l',t1);ch.bone('hand_l',t2);t1.lerp(t2,.25);T.pos.copy(t1);const d=T.aim?T.aim(t2):t2.set(Math.sin(ch.yaw+(ch.look||0)*.7),-.12,Math.cos(ch.yaw+(ch.look||0)*.7));T.dir.lerp(d.normalize(),1-Math.exp(-16*dt)).normalize()}
  m.position.copy(T.pos);m.quaternion.setFromUnitVectors(Z,T.dir);const f=G.inside?1:clamp(G.weather?.lights??1,.08,1);const h=m.getObjectByName('halo'),c=m.getObjectByName('cone');if(h){const e=t2.copy(G.camera.position).sub(T.pos).normalize().dot(T.dir);h.visible=e>-.2;h.scale.setScalar((.09+.5*Math.pow(Math.max(0,e),4))*T.k)}if(c)c.visible=T.k>.5&&f>.15;return true}
let pt=null,pm='';
export function initTorchlight(){mats();G.attachTorch=attachTorch}
export function updateTorchlight(rd){const P=G.player;if(!P)return;coneM.uniforms.k.value=.13*(G.inside?.7:clamp(G.weather?.lights??1,0,1))*(1+(G.weather?.snow||0)*.5);
  // ---- his own ----
  const on=!!P.lamp&&!P.dead&&!P.vehicle&&!P.swim&&!G.cine,gun=P.cur&&!P.cur.def.melee&&!P.lobT&&!P.sw,mode=gun?'gun':'hand';if(on&&(!pt||pm!==mode)){pt?.dispose();pm=mode;const v=V();pt=attachTorch(P.ch,{mode,aim:()=>v.copy(P.camD||P.aimDir())})}if(pt){pt.ch=P.ch;pt.on(on)}
  if(mode==='hand'&&on&&!P.ch.over&&!P.carrying){const c=P.ch.has('torch_hold')?'torch_hold':P.ch.has('torch')?'torch':null;if(c){(P.tov??={}).c=c;P.tov.w=1;P.torchPose=P.tov}}else P.torchPose=null;
  let lit=false;for(const T of all){const v=place(T,rd);if(T===pt)lit=v}
  const L=G.lights,hd=L?.head;P.torchOwn=lit&&!P.vehicle;if(P.vehicle||!hd)return;
  if(lit){hd.color.setHex(0xfff2dc);hd.intensity=(G.inside?46:95)*pt.k;hd.angle=.4;hd.penumbra=.72;hd.distance=46;hd.position.copy(pt.pos).addScaledVector(pt.dir,.1);hd.target.position.copy(hd.position).addScaledVector(pt.dir,10);hd.target.updateMatrixWorld()}else{hd.intensity=0;hd.color.setHex(0xe9f1ff);hd.distance=60;hd.penumbra=.6}
  // a light in a dark street is seen from far away
  if(lit&&!G.inside&&(P.lampN=(P.lampN||0)-rd)<0){P.lampN=1.5;if((G.weather?.lights??0)>.5)G.bus.emit('torch',P.ch.pos,26)}}
