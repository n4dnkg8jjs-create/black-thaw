// The camera at the wheel. It hangs behind the car on a short spring: falls back when he accelerates, closes up when he brakes, opens with speed,
// looks into the bend that is being steered, follows the way of travel in a slide, and turns round for reversing (or while the crouch key is held).
// The mouse looks round freely, carried along with the car; left alone for a second it comes back by itself. Called from actors/view.js.
import * as THREE from 'three';
import {G} from '../core/game.js';import {GR} from '../core/physics.js';import {clamp,damp,dampAngle,lerp,wrapPi,smooth} from '../core/util.js';import {waterAt} from '../world/water.js';import * as L from '../world/layout.js';
const V=()=>new THREE.Vector3(),F=V(),D=V(),O=V(),C=V(),B=V(),Q0=V();
const S={v:null,hy:0,yr:0,al:0,ls:0,vy:0,bump:0,bv:0,roll:0,back:0,bT:0,in_:1,from:V(),py:0,wide:0};
export function driveCam(P,dt){const v=P.vehicle,d=v?.d;if(!d||d.heli||v.turret||G.cine)return false;const c=G.camera,I=G.input,set=G.settings,kk=set.shake??1,T=G.rt||0;
  v.fwd(F);F.copy(v.fwd()).setY(0);const l=F.length()||1;F.divideScalar(l);const hy=Math.atan2(F.x,F.z),lv=v.lv,hs=Math.hypot(lv.x,lv.z),sp=v.spd||0,first=S.v!==v||P.snap;
  if(first){S.v=v;S.hy=hy;S.yr=S.al=S.vy=S.bump=S.bv=S.roll=S.back=S.bT=S.wide=0;S.ls=sp;S.py=v.pos.y;S.from.copy(c.position);S.in_=P.snap?1:0;if(P.snap){P.cy=hy;P.cp=-.13}}
  S.in_=Math.min(1,S.in_+dt/.55);const h=Math.max(dt,.004),turned=wrapPi(hy-S.hy);S.hy=hy;S.yr=damp(S.yr,clamp(turned/h,-2.5,2.5),7,dt);S.al=damp(S.al,clamp((sp-S.ls)/h,-14,9),5,dt);S.ls=sp;
  // which way he wants to see: behind him while he backs up, or for as long as the key is down
  const key=I.down.has('crouch')&&!d.boat;S.bT=sp<-1.1&&v.in.t<0?S.bT+dt:sp>-.3||v.in.t>0?0:S.bT;const back=key||S.bT>.32;if(back!==!!S.back){S.back=back?1:0;P.cy=wrapPi(hy+(back?Math.PI:0));P.cp=-.15;S.turnT=T}
  // the view is carried round with the car; what the mouse did stays until he leaves it alone
  const idle=T-(P.lookT??-9),free=idle<1.15&&!key,aim=P.aiming;P.cy=wrapPi(P.cy+turned*(free||aim?1:.72));
  const slide=hs>4&&!S.back?wrapPi(Math.atan2(lv.x,lv.z)-hy):0,bend=S.back?0:clamp(S.yr*lerp(.10,.24,smooth(3,18,hs)),-.24,.24);
  if(!free&&!aim){const ty=hy+(S.back?Math.PI:0)+bend+clamp(slide,-.7,.7)*.42,k=(hs>1.2||S.back?1:.45)*smooth(1.15,2,idle);P.cy=dampAngle(P.cy,ty,lerp(3.2,6.5,smooth(2,20,hs))*k,dt);P.cp=damp(P.cp,-lerp(.155,.095,smooth(4,30,hs))-clamp(v.fwd().y,-.3,.3)*-.55,2.6*k,dt)}
  // the spring: a push in the back lets the car run ahead a little, the brake brings it closer
  const big=d.s[2]>2.9,room=d.s[2]*(big?1.75:1.72)+(d.bike?2.5:2.55),lag=clamp(S.al*(S.al>0?.075:.05),-.55,.6);S.wide=damp(S.wide,(v.dr>0?.55:0)+smooth(6,34,hs)*1.15,2.4,dt);let dist=room+S.wide+lag;if(aim)dist*=.86;
  // the body bobs, the eye less
  const ay=(lv.y-S.vy)/h;S.vy=lv.y;S.bv+=(clamp(ay,-60,60)*.010-S.bump*150-S.bv*15)*Math.min(dt,.033);S.bump=clamp(S.bump+S.bv*Math.min(dt,.033),-.12,.12);S.py=Math.abs(v.pos.y-S.py)>3?v.pos.y:damp(S.py,v.pos.y,11,dt);
  const pivot=O.set(v.pos.x,S.py+d.y+d.s[1]+(big?.35:.42),v.pos.z),ahead=S.back?0:smooth(3,25,hs)*.7;pivot.x+=F.x*ahead;pivot.z+=F.z*ahead;S.sh=damp(S.sh||0,aim?1:0,9,dt);if(S.sh>.01){/* over the roof, a little to the right: the car does not stand in front of what he aims at */pivot.y+=.42*S.sh;pivot.x-=Math.cos(P.cy)*.6*S.sh;pivot.z+=Math.sin(P.cy)*.6*S.sh}
  const y=P.cy,p=P.cp,dir=D.set(Math.sin(y)*Math.cos(p),Math.sin(p),Math.cos(y)*Math.cos(p)),bd=B.copy(dir).negate();
  let t=G.phys.sphere(pivot,bd,dist,.28,GR.WORLD);t=Math.max(1.1,Math.min(t,dist)-.03);P.cd=first||P.snap?Math.min(t,P.cd||t):t<P.cd-.02?t:Math.min(t,damp(P.cd,t,t-P.cd>1?4:12,dt));
  const eye=C.copy(pivot).addScaledVector(bd,P.cd);eye.y+=S.bump*.6;
  if(!G.inside){const gy=Math.max(-6,L.groundAt(eye.x,eye.z))+.35;if(eye.z<L.SEA&&eye.y<gy)eye.y=gy;const w=waterAt(eye.x,eye.z);if(w&&eye.y<w.y+.3)eye.y=w.y+.3}
  if(S.in_<1)eye.lerpVectors(S.from,Q0.copy(eye),smooth(0,1,S.in_));
  // speed is in the picture too: a wider lens, a hum in the frame, the horizon leaning a hair into the bend
  const sh=P.shakeV*P.shakeV*kk,fast=smooth(16,42,hs)*kk*(v.surf==='asphalt'?.7:1.15),rough=(v.offr?1.6:1)*smooth(4,20,hs)*kk*(v.air?0:1),flat=v.flat?.some?.(Boolean)&&hs>2?.0022*kk:0;
  const nx=Math.sin(T*47)*.6+Math.sin(T*71+1)*.4,ny=Math.sin(T*53+2)*.6+Math.sin(T*83)*.4,ex=nx*(fast*.0016+rough*.0005+flat)+Math.sin(T*34)*sh*.03,ey=ny*(fast*.0018+rough*.0007+flat)+Math.sin(T*53+2)*sh*.03;
  S.roll=damp(S.roll,S.back?0:clamp(-S.yr*hs*.0016,-.03,.03),4,dt);
  const fov=lerp(set.fov||62,(set.fov||62)+17,smooth(3,40,hs))+clamp(S.al,-6,6)*.35-(aim?10:0);P.fov=damp(P.fov,fov,aim?14:5,dt);const f=P.fov+(P.zoomK||0)*1.4;if(Math.abs(c.fov-f)>.02){c.fov=f;c.updateProjectionMatrix()}
  c.position.copy(eye);c.up.set(0,1,0);const y2=y+ex+P.kick.x[1]*.004,p2=clamp(p+ey+P.kick.x[0]*.004,-1.3,1.2);c.lookAt(eye.x+Math.sin(y2)*Math.cos(p2),eye.y+Math.sin(p2),eye.z+Math.cos(y2)*Math.cos(p2));c.rotation.z+=S.roll+Math.sin(T*29)*sh*.02;
  c.updateMatrixWorld();P.snap=false;if(!d.hide&&!P.ch.root.visible)P.ch.root.visible=true;return true}
G.driveCam=driveCam;
