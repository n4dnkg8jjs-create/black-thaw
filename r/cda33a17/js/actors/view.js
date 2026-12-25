// The camera behind his shoulder, in a car, behind sights; looking around; and the lamp of the car. Mixed into Player (js/actors/player.js).
import * as THREE from 'three';
import {G} from '../core/game.js';import {GR} from '../core/physics.js';import {clamp,damp,dampAngle,lerp,wrapPi,smooth} from '../core/util.js';import {waterAt} from '../world/water.js';import * as L from '../world/layout.js';import {IX} from './anim.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),UP={x:0,y:1,z:0},D0=V(),R0=V(),O=V(),B=V(),C=V(),E1=V(),E2=V(),E3=V();
export const View={
  // mouse and arrow keys. Aiming is slower in step with the zoom; near a target the hand is calmed a little
  look(rd,I){const S=G.settings,zoom=this.fov/62,sens=.0021*S.sens*zoom*(this.aiming?S.sensAim??1:1)*(this.fric??1);const mx=I.mx,my=I.my;this.cy=wrapPi(this.cy-mx*sens-I.turn.x*rd*zoom*(this.fric??1));const dy=my*sens+I.turn.y*rd*zoom*(this.fric??1)*.8;this.cp=clamp(this.cp-dy*(S.invertY?-1:1),-1.25,1.15);
    // pulling down against the recoil uses up what would have come back by itself
    if(dy>0&&this.recP>0&&!S.invertY)this.recP=Math.max(0,this.recP-dy);if(Math.abs(mx)+Math.abs(my)>.5||I.turn.x||I.turn.y)this.lookT=G.rt;
    // walking to the side slowly takes the view along, so one hand is enough
    const F=S.camFollow??.25,idle=G.rt-(this.lookT??-9);if(F>0&&!this.vehicle&&!this.aiming&&!this.lobT&&idle>.45&&this.grounded&&!this.fighting){const m=Math.hypot(I.ax.x,I.ax.y),k=F*smooth(.45,1.2,idle)*Math.min(1,Math.hypot(this.ch.vel.x,this.ch.vel.z)/3);if(m>.3){this.cy=wrapPi(this.cy-I.ax.x*1.25*k*rd);if(I.ax.y>.3)this.cp=damp(this.cp,-.09,.9*k,rd)}}},
  camera(dt){const c=G.camera,ch=this.ch,v=this.vehicle;if(G.cine)return;for(let t=dt;t>1e-4;t-=1/90)this.kick.step(Math.min(t,1/90));this.shakeV=Math.max(0,this.shakeV-dt*1.9);this.zoomK=damp(this.zoomK||0,0,12,dt);const g=this.cur,D=g?.def;
    if(v&&G.driveCam?.(this,dt)){c.getWorldDirection(this.camD??=V());this.carLamp(v);G.focus=v.pos;return}
    let yaw=this.cy,pit=this.cp,dist,off=0,up=0,fov=62;const pv=this.pv??=V();
    if(v){if(G.rt-(this.lookT||0)>1.6&&!v.d.heli&&!v.turret&&!this.aiming){const f=v.fwd(),sp=v.spd;if(Math.abs(sp)>2){this.cy=dampAngle(this.cy,Math.atan2(f.x,f.z)+(sp<-1?Math.PI:0),2.2,dt);this.cp=damp(this.cp,-.12,1.6,dt)}}yaw=this.cy;pit=this.cp;pv.lerp(O.copy(v.pos).setY(v.pos.y+v.d.y+v.d.s[1]+.55),this.snap?1:1-Math.exp(-22*dt));dist=(v.d.s[2]*2.05+2.7)*(this.aiming?.75:1);fov=62+clamp(Math.abs(v.spd||Math.hypot(v.lv.x,v.lv.z)),0,50)*.3-(this.aiming?10:0)}
    else{// close over the shoulder within a sixth of a second; a little closer for a fist fight than for a walk
      const gun=g&&!D.melee,a=this.aiming?gun||G.kit?.held?1:.4:this.lobT?.7:0;this.az=damp(this.az||0,a,a>(this.az||0)?17:11,dt);const z=this.az,h=lerp(1.56,1.12,ch.crouch)-(this.dead?.9:0);const p=ch.pos,wl=this.swim?waterAt(p.x,p.z):null,ty=wl?wl.y+.42:p.y+h+(ch.dy||0)*.35;if(this.snap){pv.set(p.x,ty,p.z);this.sd=this.side}pv.x=damp(pv.x,p.x,30,dt);pv.z=damp(pv.z,p.z,30,dt);pv.y=damp(pv.y,ty,14,dt);
      dist=lerp(G.inside?2.35:3.05,1.3,z);this.sd=damp(this.sd??this.side,this.shoulderFor(dt),9,dt);off=lerp(.44,.5,z)*this.sd;up=lerp(.12,.06,z);fov=lerp(62,gun?D.adsFov||50:52,z);
      // a mission shows him something: the view goes closer and turns there by itself while he leaves the mouse alone
      const q=this.gaze;if(q||this.gk>.01){const on=q&&z<.3&&!(G.heat?.lvl>1);this.gk=damp(this.gk||0,on?1:0,1.8,dt);if(on){this.gf=q.fov;if(G.rt-(this.lookT??-9)>1.2){this.cy=dampAngle(this.cy,Math.atan2(q.x-p.x,q.z-p.z),1.6,dt);this.cp=damp(this.cp,Math.atan2(q.y+1.1-pv.y-up,Math.hypot(q.x-p.x,q.z-p.z)),1.6,dt)}}fov=lerp(fov,this.gf||32,this.gk);dist=lerp(dist,1.5,this.gk);off=lerp(off,.62*this.sd,this.gk)}}
    const scoped=!v&&this.aiming&&g&&!D.melee&&(D.scope||G.settings.sights)&&ch.aim>.8&&!(this.reloading>0);this.scoped=scoped&&D.scope;this.sightT=damp(this.sightT||0,scoped?1:0,16,dt);
    fov*=lerp((G.settings.fov||62)/62,1,v?0:this.az||0);if(!v&&this.sprinting)fov+=4;const S=G.sense;if(S?.k>0)fov*=1-.07*S.k-.02*S.k*(S.beat||0);this.fov=damp(this.fov,fov,this.aiming?16:12,dt);
    // after the Second Heart his hands shake: the aim itself wanders, slowly enough to work against
    const T=G.rt||0,tr=S?.shake||0;if(tr>.01&&!v){yaw+=(Math.sin(T*7.3)*.6+Math.sin(T*12.7+1)*.4)*tr*.011;pit+=(Math.sin(T*8.9+2)*.6+Math.sin(T*15.1)*.4)*tr*.009}
    const d=D0.set(Math.sin(yaw)*Math.cos(pit),Math.sin(pit),Math.cos(yaw)*Math.cos(pit)),r=R0.set(Math.cos(yaw),0,-Math.sin(yaw));// r = to the left of the picture
    (this.camD??=V()).copy(d);const P=G.phys,o=O.copy(pv);o.y+=up;if(!v)off=this.roomFor(o,r,d,off,dist,dt);const so=Math.abs(off);if(so>.01){const lr=B.copy(r).multiplyScalar(Math.sign(off)),k=P.sphere(o,lr,so,.2);o.addScaledVector(lr,Math.max(0,Math.min(so,k)-.03))}
    const bd=B.copy(d).negate(),K=v?GR.WORLD:GR.WORLD|GR.VEH;let t=P.sphere(o,bd,dist,.15,K),near=dist;
    if(!v){// a post or a lamp between him and the camera, open on both sides of it: the view stays where it is
      if(t<dist-.6&&!P.ray(E1.copy(o).addScaledVector(r,.36),bd,dist,K)&&!P.ray(E1.copy(o).addScaledVector(r,-.36),bd,dist,K))t=dist;
      // feels to both sides, so the camera is already coming in when a wall swings behind it
      if(this.az<.5)for(const a of[-.32,.32]){const ca=Math.cos(a),sa=Math.sin(a),w=P.sphere(o,E1.set(bd.x*ca+bd.z*sa,bd.y,bd.z*ca-bd.x*sa),dist,.15,K);if(w<dist)near=Math.min(near,w+(dist-w)*.5)}}
    t=Math.max(.2,Math.min(t,dist)-.03);near=Math.max(.6,near-.03);this.cd=t<this.cd?t:this.cd;if(this.snap)this.cd=Math.min(t,near);else{const g=Math.min(t,near);this.cd=Math.min(t,damp(this.cd,g,g<this.cd?9:6,dt))}const cp=C.copy(o).addScaledVector(bd,this.cd);
    // pushed up against his back: look over the shoulder, not through it
    const tight=v?0:1-clamp((this.cd-.3)/.75,0,1);if(tight>0&&!this.dead){const u=P.ray(cp,UP,.5,GR.WORLD);cp.y+=Math.min(.24,Math.max(0,(u?u.t:.5)-.18))*tight}
    // kicks and shaking move the eye, never the line of aim: a push back, a roll, a hair of zoom
    const sh=this.shakeV*this.shakeV*(G.settings.shake??1),tt=T*31,kk=G.settings.shake??1,ky=(this.kick.x[1]*.005+Math.sin(tt*1.1)*sh*.02),kp=(this.kick.x[0]*.006+Math.sin(tt*1.7+2)*sh*.02),room=this.cd<dist-.12?0:1;if(!v)cp.addScaledVector(bd,clamp(this.kick.x[0]*.018,0,.07)*room*kk);
    if(this.sightT>.02&&g&&!v){const e=g.sight??=g.obj.getObjectByName('sight')||false;if(e){const q=g.obj.quaternion,s=e.getWorldPosition(V()).addScaledVector(V(0,0,1).applyQuaternion(q),D.scope?-.06:D.hold==='pistol'?-.27:-.16);cp.lerp(s,smooth(0,1,this.sightT))}}
    // behind the sights the eye sits where his face is: the head is folded away for that time (bone sizes in character.js), nothing else is touched
    {const f=!v&&!this.dead&&this.sightT>.35,H=IX.Head,cut=ch.cut;if(cut&&f&&!(cut[H]<.01)){this.noHead=cut[H];cut[H]=.0001}else if(cut&&!f&&this.noHead){cut[H]=this.noHead;this.noHead=0}}
    if(!v&&!this.dead){const n=c.position.distanceTo(V(ch.pos.x,c.position.y,ch.pos.z));ch.root.visible=!this.scoped&&(this.sightT>.6||n>.44);if(g){let far=true;if(this.sightT<.3&&!D.melee&&n<1.25){const a=g.obj.position,m=g.muzzleP(),ab=m.clone().sub(a),k=clamp(V().copy(cp).sub(a).dot(ab)/(ab.lengthSq()||1),0,1);far=a.clone().addScaledVector(ab,k).distanceTo(cp)>(g.near?.40:.34)}g.near=!far;g.obj.visible=!this.scoped&&(this.sightT>.6||n>.44&&far);if(!far&&n<.8)ch.root.visible=false}}
    if(!G.inside){const gy=Math.max(-6,L.groundAt(cp.x,cp.z))+.12;if(cp.z<L.SEA&&cp.y<gy)cp.y=gy;const w=waterAt(cp.x,cp.z);if(w&&!this.dead&&cp.y<w.y+.24)cp.y=w.y+.24}
    c.position.copy(cp);c.up.set(0,1,0);const y2=yaw+ky,p2=clamp(pit+kp,-1.4,1.4);c.lookAt(cp.x+Math.sin(y2)*Math.cos(p2),cp.y+Math.sin(p2),cp.z+Math.cos(y2)*Math.cos(p2));c.rotation.z+=(this.kick.x[1]*.007+Math.sin(tt*.9)*sh*.012)*kk+(S?.k||0)*Math.sin(T*1.1)*.006;const f=this.fov+this.zoomK*1.6*kk;if(Math.abs(c.fov-f)>.02){c.fov=f;c.updateProjectionMatrix()}this.snap=false;
    if(v)this.carLamp(v);else if(!this.torchOwn)G.lights.head.intensity=0;G.focus=v?v.pos:ch.pos},
  // walking about in a small room: when the wall is right behind his shoulder the camera looks for a better place, over the middle or over the other shoulder, and glides there
  roomFor(o,r,d,off,dist,dt){if(this.az>.5||this.dead){this.ofW=1;this.ofK=this.snap?1:damp(this.ofK??1,1,14,dt);return off*this.ofK}if(this.snap)this.ofT=0;if((this.ofT=(this.ofT||0)-dt)<=0){this.ofT=.12;const P=G.phys,b=E2.copy(d).negate(),K=GR.WORLD|GR.VEH,see=k=>{const w=off*k,s=Math.sign(w)||1,c=Math.max(0,Math.min(Math.abs(w),P.sphere(o,E1.copy(r).multiplyScalar(s),Math.abs(w)+.01,.2))-.03);return P.sphere(E3.copy(o).addScaledVector(r,s*c),b,dist,.15,K)};
      const want=Math.min(dist,1.5);let k=1,m=see(1);if(m<want){m+=.25;for(const q of[.15,-.8]){const x=see(q)+(this.ofW===q?.3:0);if(x>m){m=x;k=q}}}this.ofW=k}
    this.ofK=this.snap?this.ofW:damp(this.ofK??1,this.ofW??1,5,dt);return off*this.ofK},
  // which shoulder: his choice, unless that side looks into a wall while he aims and the other side is free
  shoulderFor(dt){if(!this.aiming){this.sideA=0;return this.side}if((this.shT=(this.shT||0)-dt)>0)return this.sideA||this.side;this.shT=.12;const p=this.pv,d=this.aimDir(),l=V(Math.cos(this.cy),0,-Math.sin(this.cy)),P=G.phys,view=s=>{const lr=l.clone().multiplyScalar(s),k=P.sphere(p,lr,.5,.17);if(k<.38)return 0;const q=p.clone().addScaledVector(lr,.48),h=P.ray(q,d,1.7,GR.WORLD|GR.VEH);return h?h.t/1.7*.8:1};const now=this.sideA||this.side,a=view(now);if(a<.75&&this.now-(this.sideL||-9)>1.2){const b=view(-now);if(b>a+.3){this.sideA=-now;this.sideL=this.now-.6}}return this.sideA||this.side},
  carLamp(v){const hd=G.lights.head;if(!hd)return;if(G.weather.lights>.2&&!this.dead&&!v.noLamp){const f=v.fwd();hd.intensity=210;hd.position.copy(v.pos).addScaledVector(f,v.d.s[2]*.95).setY(v.pos.y+.85);hd.target.position.copy(hd.position).addScaledVector(f,12).setY(hd.position.y-.9);hd.angle=.62}else hd.intensity=0}
};
