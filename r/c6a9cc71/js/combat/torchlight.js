// The hand torch: a real thing that is held. In the left hand when that is free, under the barrel of a gun otherwise; the light leaves the lens and goes where he aims.
// Police and guards get theirs with attachTorch(ch,{mode:'hand'|'gun'}).
import * as THREE from 'three';
import {G} from '../core/game.js';import {A,inst} from '../core/assets.js';import {GR} from '../core/physics.js';import {clamp,damp,lerp} from '../core/util.js';import {HAND,mix} from '../actors/hands.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),Z=V(0,0,1),t1=V(),t2=V(),q1=new THREE.Quaternion(),all=new Set();
let dead=null,body=null,lensM=null,coneG=null,coneM=null,haloM=null;
const mats=()=>{if(body)return;body=new THREE.MeshStandardMaterial({color:0x1d2022,roughness:.42,metalness:.75});lensM=new THREE.MeshBasicMaterial({color:0xfff6e4,toneMapped:false});dead=new THREE.MeshStandardMaterial({color:0x8f979a,roughness:.12,metalness:.8});
  coneG=new THREE.CylinderGeometry(.035,1,1,28,1,true).translate(0,-.5,0).rotateX(-Math.PI/2);
  coneM=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,uniforms:{k:{value:.1}},vertexShader:'varying float a;varying vec3 n,w;void main(){a=clamp(position.z,0.,1.);vec4 p=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);w=normalize(-p.xyz);gl_Position=projectionMatrix*p;}',fragmentShader:'uniform float k;varying float a;varying vec3 n,w;void main(){float f=pow(abs(dot(normalize(n),normalize(w))),1.6);float i=k*f*pow(1.-a,1.8)*smoothstep(0.,.03,a);gl_FragColor=vec4(vec3(1.,.96,.88)*i,i);}'});
  const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);for(const[t,a]of[[0,1],[.10,.95],[.17,.42],[.27,.17],[.42,.065],[.62,.02],[.82,.004],[1,0]])g.addColorStop(t,`rgba(255,244,222,${a})`);x.fillStyle=g;x.fillRect(0,0,64,64);haloM=new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false})};
// 14 cm of knurled aluminium, z forward, origin where the hand closes
function make(small){mats();let g;if(!small&&A.models?.wpn_torch&&!A.models.wpn_torch.scene.userData.missing){g=inst('wpn_torch');g.traverse(o=>{if(o.isMesh&&o.name==='lens')o.material=lensM})}else{g=new THREE.Group();const k=small?.72:1,cyl=(r0,r1,l,z,m)=>{const o=new THREE.Mesh(new THREE.CylinderGeometry(r0*k,r1*k,l*k,16).rotateX(Math.PI/2),m);o.position.z=z*k;o.castShadow=true;g.add(o);return o};cyl(.013,.013,.1,0,body);cyl(.021,.0135,.028,.063,body);cyl(.021,.021,.014,.083,body);cyl(.0145,.0145,.012,-.054,body);const l=cyl(.0175,.0175,.002,.0902,lensM);l.name='lens';l.castShadow=false}
  const h=new THREE.Sprite(haloM);h.scale.setScalar(.2);h.position.z=(small?.72:1)*.096;h.name='halo';g.add(h);const c=new THREE.Mesh(coneG,coneM);c.position.z=(small?.72:1)*.09;c.scale.set(1.35,1.35,5.2);c.name='cone';c.frustumCulled=false;c.renderOrder=6;g.add(c);return g}
// the one he signals with: an old heavy lamp with a dark grip, a wide nickel head and a round glass, so that it is seen in the fist. As long as the other one
let nick=null;function lamp(){const g=make(false);for(const o of[...g.children])if(o.name!=='halo'&&o.name!=='cone')g.remove(o);nick??=new THREE.MeshStandardMaterial({color:0xaeb1ac,roughness:.30,metalness:.62});
  const cyl=(r1,r0,z0,z1,m)=>{const o=new THREE.Mesh(new THREE.CylinderGeometry(r1,r0,z1-z0,24).rotateX(Math.PI/2),m);o.position.z=(z0+z1)/2;o.castShadow=true;g.add(o)};
  cyl(.0135,.0135,-.075,.030,body);cyl(.0148,.0148,-.082,-.074,nick);cyl(.0160,.0148,.026,.034,nick);cyl(.0285,.0150,.034,.066,body);cyl(.0300,.0285,.066,.072,nick);cyl(.0300,.0300,.072,.086,nick);
  const l=new THREE.Mesh(new THREE.SphereGeometry(.0265,20,10,0,Math.PI*2,0,Math.PI/2).rotateX(Math.PI/2).scale(1,1,.34),dead);l.position.z=.0855;l.name='lens';g.add(l);return g}
// one torch on one person. aim(v) gives the direction; without it the light follows the face
export function attachTorch(ch,{mode='hand',aim=null,power=1}={}){const small=mode==='gun',m=make(small),T={ch,mode,m,k:0,want:1,dir:V(0,0,1),pos:V(),on(b=true){T.want=b?1:0},dispose(){all.delete(T);m.parent?.remove(m);T.light?.dispose?.();G.lights?.spots?.remove?.(T.light)}};T.aim=aim;T.power=power;all.add(T);G.scene.add(m);return T}
function place(T,dt){const ch=T.ch,m=T.m,gun=ch.weapon;T.k=damp(T.k,T.want,18,dt);const vis=T.k>.03&&ch.root.visible!==false||T.keep;m.visible=vis;if(T.k<.03&&!T.keep)return false;
  if(T.mode==='gun'&&gun&&!gun.def.melee){const o=gun.obj,z=(gun.muzzle?(T.mz??=(o.updateMatrixWorld(true),o.worldToLocal(gun.muzzle.getWorldPosition(V())))):V(0,.05,.2));if(T.gun!==gun){T.gun=gun;T.mz=null;return place(T,0)}const pist=gun.def.hold==='pistol';t1.set(pist?0:-.026,z.y-(pist?.034:.012),z.z-(pist?.062:.16)).applyQuaternion(o.quaternion).add(o.position);T.pos.copy(t1);T.dir.copy(Z).applyQuaternion(o.quaternion);if(T.aim&&ch.aim>.5)T.dir.lerp(T.aim(t2),.8*ch.aim).normalize()}
  else{ch.bone('middle_01_l',t1);ch.bone('hand_l',t2);t1.lerp(t2,.25);T.pos.copy(t1);const d=T.aim?T.aim(t2):t2.set(Math.sin(ch.yaw+(ch.look||0)*.7),-.12,Math.cos(ch.yaw+(ch.look||0)*.7));T.dir.lerp(d.normalize(),1-Math.exp(-16*dt)).normalize()}
  m.position.copy(T.pos);m.quaternion.setFromUnitVectors(Z,T.dir);const f=G.inside?1:clamp(G.weather?.lights??1,.08,1);const h=m.getObjectByName('halo'),c=m.getObjectByName('cone');if(h){const e=t2.copy(G.camera.position).sub(T.pos).normalize().dot(T.dir);h.visible=e>-.2||!!T.far;h.scale.setScalar(((T.far?.11:.09)+.5*Math.pow(Math.max(0,e),4))*T.k)}if(c){c.visible=T.k>.5&&f>.15;const L=T.far||5.2;if(c.scale.z!==L){c.scale.set(L>6?2.3:1.35,L>6?2.3:1.35,L)}}if(T.keep){/* in his hand and dark */if(h&&T.k<.05)h.visible=false;const l=m.getObjectByName('lens');if(l)l.material=T.k<.3?dead:lensM}return T.k>=.03}
// ---- a light signal: the torch before the chest in the left hand, the right palm over the lens like a shutter ----
// The story says every frame P.sig={t:G.time, k:1 open | 0 shut, dir, up:false = put it away}. When it stops saying so (key let go) he shuts, darkens and puts the torch away by himself.
const sm=x=>{x=clamp(x,0,1);return x*x*(3-2*x)},UP=V(0,1,0),GRIP={at:[0,0,-.02],z:[0,0,1],n:[-.35,.94,0],r:.0135};let warmM=null,warmL=null,warmH=null;
class Signal{
  constructor(P){const ch=this.ch=P.ch;this.P=P;this.p=P.lamp?.28:0;this.r=this.b=this.k=0;this.F=V();this.L=V();this.at=V();this.z=V(0,0,1);this.n=V();this.ra=V();this.rf=V();this.rn=V();this.dir=V().copy(P.sig.dir);
    const m=this.m=lamp();if(!warmM){warmM=coneM.clone();warmM.uniforms.k={value:0};warmM.fragmentShader=coneM.fragmentShader.replace('vec3(1.,.96,.88)','vec3(1.,.84,.60)')}this.cone=m.getObjectByName('cone');this.cone.material=warmM;this.cone.scale.set(2.3,2.3,17);this.halo=m.getObjectByName('halo');this.lens=m.getObjectByName('lens');this.lens.material=dead;/* an old warm bulb */if(!warmH){warmH=haloM.clone();warmH.color.set(0xffcf8e)}this.halo.material=warmH;
    this.glow=G.lights?.add?.({x:0,y:0,z:0,c:0xffbe74,i:0,r:1.5,pri:.005});ch.hold('l',m,GRIP);m.visible=this.p>.2;ch.shape?.('l',null);this.pos=V();this.d=V()}
  // false when all is done
  step(dt,sg){const{P,ch,F,L,at,z}=this;if(P.ch!==ch||P.dead||P.vehicle||P.swim||ch.rd||G.cine){this.end();return false}
    const want=!!sg&&sg.up!==false;if(sg)this.dir.copy(sg.dir);const rise=this.p;this.p=want?Math.min(1,this.p+dt/1.05):this.r>.25?this.p:this.p-dt/.9;
    // the shutter: the hand needs a moment to open and a little longer to come back
    const open=want&&sg.k&&this.p>=1;if(open&&!this.was){this.nf=(this.nf||0)+1;if(this.nf===2)ch.stT=0}this.was=open;this.r=clamp(this.r+dt/(open?.17:-.21),0,1);const o=sm(this.r);
    // the bulb comes up and dies away, it does not jump
    const burn=want&&this.p>.94;if(burn!==!!this.burn){this.burn=burn;G.audio.play('ui_click',{vol:burn?.35:.25,rate:burn?.8:.7})}this.b=damp(this.b,burn?1:0,burn?11:8,dt);if(this.b<.004)this.b=0;this.k=this.b*sm(o*1.25-.12);
    ch.idT=Math.max(ch.idT||0,1.5);const y=ch.yaw,c=ch.pos,e=sm((this.p-.28)/.72);F.set(Math.sin(y),0,Math.cos(y));L.set(F.z,0,-F.x);
    if(this.p<=.02&&!want&&this.lh){ch.release('l',.35);this.lh=null}if(this.p<=0&&!want){this.end();return false}
    // out of the coat pocket, a little way round the coat, up before the chest
    const br=Math.sin(G.time*1.7)*.004;at.copy(c).addScaledVector(F,lerp(.10,.255,e)+.09*Math.sin(Math.PI*e)).addScaledVector(L,lerp(.27,.02,e));at.y+=lerp(.90,1.25,e)+br;
    /* the fist hangs with the palm to the coat, then turns up under the torch */z.copy(F).addScaledVector(UP,-.45).normalize().lerp(this.dir,e).normalize();this.n.copy(L).multiplyScalar(lerp(-1,-.35,e)).addScaledVector(UP,lerp(0,.94,e));
    if(!this.lh&&(want||this.p>.1))this.lh=ch.reach('l',{at,z,n:this.n,r:GRIP.r,stiff:true,t:.3,pole:[.75,-1,-.15]});this.m.visible=this.p>.2;
    // the right hand lies over the lens and swings open about the wrist
    const lens=t1.copy(at).addScaledVector(z,.128),f0=t2.copy(L).multiplyScalar(.80).addScaledVector(UP,.52);f0.addScaledVector(z,-f0.dot(z)).normalize();const a=o*1.22,ca=Math.cos(a),sa=Math.sin(a);
    this.rf.copy(f0).multiplyScalar(ca).addScaledVector(z,sa);this.rn.copy(z).multiplyScalar(-ca).addScaledVector(f0,sa);this.ra.copy(lens).addScaledVector(f0,-.085-.036*o).addScaledVector(UP,-.022*o).addScaledVector(this.rf,.085);
    if(want&&this.p>.42&&!this.rh){this.rh=ch.reach('r',{at:this.ra,n:this.rn,f:this.rf,shape:'cup',stiff:true,t:.42,pole:[-.8,-.8,-.1]});this.so=-1}
    if(this.rh){if(Math.abs(this.so-o)>.02){this.so=o;this.rh.set=mix(HAND.cup,HAND.flat,.25+.7*o)}if(!want&&this.b<.12&&this.r<.05){ch.release('r',.45);this.rh=null}}
    return true}
  // after the hands have been placed: what the light does
  shine(){const m=this.m,b=this.b,k=this.k,night=clamp(G.weather?.lights??1,.12,1);m.updateMatrixWorld(true);this.lens.getWorldPosition(this.pos);this.d.set(0,0,1).transformDirection(m.matrixWorld);this.lens.material=b>.12?warmL??=Object.assign(lensM.clone(),{color:new THREE.Color(0xffd9a0)}):dead;
    warmM.uniforms.k.value=.13*4.6*night*(1+(G.weather?.snow||0)*.5)*k*k;this.cone.visible=k>.02;
    const e=t2.copy(G.camera.position).sub(this.pos).normalize().dot(this.d);/* shut: a thin rim of light round the edge of the palm */this.halo.visible=b>.03;this.halo.scale.setScalar(b*(.10+.09*k+.5*k*Math.pow(Math.max(0,e),4)));
    const g=this.glow;if(g){g.x=this.pos.x+this.d.x*.012-this.L.x*.02;g.y=this.pos.y+.03;g.z=this.pos.z+this.d.z*.012-this.L.z*.02;g.i=b*(.075+.030*k);g.off=b<.02}return k}
  end(){const ch=this.ch;if(this.lh)ch.release?.('l',.25);if(this.rh)ch.release?.('r',.25);this.lh=this.rh=null;ch.unhold?.('l');if(this.glow)G.lights.remove(this.glow);this.glow=null}
}
let pt=null,pm='';
export function initTorchlight(){mats();G.attachTorch=attachTorch}
export function updateTorchlight(rd){const P=G.player;if(!P)return;coneM.uniforms.k.value=.13*(G.inside?.7:clamp(G.weather?.lights??1,0,1))*(1+(G.weather?.snow||0)*.5);
  // ---- his own ----
  // P.sig: a story has him signal with it. {t: last asked for, k: lit or not, dir: where it points}
  const sg=P.sig&&G.time-P.sig.t<.12&&!P.dead&&!P.vehicle?P.sig:null;if(sg&&sg.up!==false&&!P.tsig&&!G.cine){P.tsig=new Signal(P);pt?.dispose();pt=null}if(P.tsig&&!P.tsig.step(rd,sg))P.tsig=null;const ts=P.tsig,on=!ts&&!!P.lamp&&!P.dead&&!P.vehicle&&!P.swim&&!G.cine,gun=P.cur&&!P.cur.def.melee&&!P.lobT&&!P.sw,mode=gun?'gun':'hand';if(on&&(!pt||pm!==mode)){pt?.dispose();pm=mode;const v=V();pt=attachTorch(P.ch,{mode,aim:()=>v.copy(P.camD||P.aimDir())})}if(pt){pt.ch=P.ch;pt.on(on)}
  if(mode==='hand'&&on&&(!P.ch.over||P.ch.over===P.tov)&&!P.carrying){const c=P.ch.has('torch_hold')?'torch_hold':P.ch.has('torch')?'torch':null;if(c){(P.tov??={}).c=c;P.tov.w=1;P.torchPose=P.tov}}else P.torchPose=null;
  let lit=false;for(const T of all){const v=place(T,rd);if(T===pt)lit=v}const sk=ts?ts.shine():0;if(sk>.01)lit=true;
  const L=G.lights,hd=L?.head;P.torchOwn=lit&&!P.vehicle;if(P.vehicle||!hd)return;
  if(lit){const lp=ts?ts.pos:pt.pos,ld=ts?ts.d:pt.dir;hd.color.setHex(ts?0xffdca8:0xfff2dc);hd.intensity=ts?1150*sk:(G.inside?46:95)*pt.k;hd.angle=ts?.26:.4;hd.penumbra=ts?.95:.72;hd.distance=ts?150:46;hd.position.copy(lp).addScaledVector(ld,ts?.16:.1);hd.target.position.copy(hd.position).addScaledVector(ld,10);hd.target.updateMatrixWorld()}else{hd.intensity=0;hd.color.setHex(0xe9f1ff);hd.distance=60;hd.penumbra=.6}
  // a light in a dark street is seen from far away
  if(lit&&!G.inside&&(P.lampN=(P.lampN||0)-rd)<0){P.lampN=1.5;if((G.weather?.lights??0)>.5)G.bus.emit('torch',P.ch.pos,26)}}
