// A man and his Mosin. The butt sits in the pocket of his shoulder and follows it, the cheek comes down to the stock, both hands close round the wood.
// Then what a man with a bolt rifle does: aim, breathe out, fire, lift the cheek, bolt up and back and home again, aim. Each one in his own time.
import * as THREE from 'three';import {G} from '../../core/game.js';import {V,damp,smooth,turn} from '../cine.js';import {reach} from './acts.js';import {stand} from './steppe.js';
import {HAND,barOf,bakeShape} from '../../actors/hands.js';import {register} from '../../actors/keys.js';import {POSES} from '../../actors/poses.js';
const node=(o,n)=>o.getObjectByName(n),rnd=(a,b)=>a+Math.random()*(b-a);
// ---- how he kneels or stands behind it. The arms are led by the rifle; these are only where they start from ----
const KN={p:[-.02,-.45,-.05],pr:[.03,-.62,0],FL:[.10,.105,.36,-.05,0],FR:[-.24,.13,-.36,-.62,1.35],kl:[.10,.35,1],kr:[-.62,-.35,.8]},ST={p:[0,-.06,.02],pr:[.02,-.72,0],FL:[.10,.105,.27,-.25,0],FR:[-.16,.105,-.20,-1.0,0],kl:[.1,.1,1],kr:[-.4,0,1]};
const ARM={L:[.10,.02,.42,-.1,.2,1,.5,.9,.1],R:[-.10,-.06,.22,.1,.35,1,.8,0,.3],le:[.30,-1,.15],re:[-1,-.55,-.15]};
export const AIM={kneel:{s:[-.01,-.287,.086],h:[-.15,.595,-.289],cl:[.05,-.07]},stand:{s:[.07,-.287,.086],h:[-.146,.70,-.289],cl:[.05,-.08]}};
const two_=(B,A)=>({v2:1,loop:1,d:5.2,bre:.010,n:.0012,k:[{t:0,...B,...ARM,...A},{t:2.6,...B,...ARM,...A,s:[A.s[0]+.008,A.s[1]-.006,A.s[2]]}]});
export const poses=()=>({rifle_kneel:two_(KN,AIM.kneel),rifle_stand:two_(ST,AIM.stand)});
register(poses());POSES.rifle_kneel={c:'rifle_kneel',l:1};POSES.rifle_stand={c:'rifle_stand',l:1};
// ---- the right hand round the small of the stock, the index finger on the trigger or straight along the wood (solved on the model, tip 2 mm from the blade) ----
const BUTT=V(0,-.078,-.330);let GR=null;const qi=new THREE.Quaternion();
function grips(){if(GR)return GR;const mk=q=>{const T=bakeShape({f:[q,[60,80,40,0],[60,80,40,0],[60,80,40,0]],th:[0,0,0,0,0]}),s=barOf(HOLD.r.r).set.slice();for(const o of[0,60])s.set(T.subarray(o,o+12),o);return s};return GR={on:mk([-9.9,22.9,45.4,-3]),off:mk([2,10,8,0])}}
// where the hands go, in the rifle's own axes (+z muzzle, +y up, +x left)
export const HOLD={r:{at:[-.004,-.020,-.090],n:[.85,.5,.1],z:[0,.42,.90],r:.021,a:.6,pole:[-.85,-1,-.1]},l:{at:[0,.010,.292],n:[-.25,1,0],z:[-.10,0,1],r:.026,a:.95,pole:[.30,-1,-.15]},b:{f:[.42,.10,.90],shape:'knob'}};
// the hand lies slantwise over the small of the stock, not square to it
const slant=(h,a)=>{h.bar={...h.bar,a};return h};
const need=()=>{HAND.knob??=bakeShape({f:[[34,52,26,2],[38,56,28,0],[42,60,30,-1],[46,62,32,-3]],th:[6,4,24,22,30]})};
const F_=V(),S_=V(),B_=V(),D_=V(),X_=V(),E_=new THREE.Euler(0,0,0,'YXZ');
export function rifle(F,a,obj,o={}){F.put(obj);need();const g=grips(),bolt=node(obj,'bolt'),bz=bolt?.position.z||0,mz=node(obj,'muzzle'),ej=node(obj,'eject'),trig=node(obj,'trigger');const sd=o.seed??a.ch.seed??1;
  // u: seconds since the shot. low: how far the muzzle has sunk while he works the bolt
  const S={g,obj,a,on:false,u:99,wait:o.wait??rnd(.3,1.6),kick:0,ky:0,kx:0,low:0,yaw:o.yaw||0,pitch:o.pitch??.050,vol:o.vol??.38,k:1,own:o.pace??rnd(.92,1.2),t:sd*3.1,hr:null,hl:null,st:'aim',n:0,
    take(t=0){S.hold=1;a.post=(dt,c)=>{/* the cheek comes off the wood while the hand works beside it */const l=S.low*(S.hold||0);if(l>.01){X_.copy(S_);turn(c,'spine_03',X_,-.05*l);turn(c,'neck_01',X_,-.16*l);turn(c,'Head',X_,-.05*l);turn(c,'neck_01',F_,-.14*l)}};S.update(0);S.hl=slant(reach(a,'l',obj,{...HOLD.l,stiff:1,t:t||.3,snap:!t}),HOLD.l.a);S.hr=slant(reach(a,'r',obj,{...HOLD.r,stiff:1,t:t||.3,snap:!t}),HOLD.r.a);S.hr.set=g.on;return S},
    // aiming, the finger on the trigger, w seconds before the next shot
    ready(w){if(!S.hold||S.fall)return;S.u=99;S.st='aim';S.ret=0;S.low=0;S.kick=0;S.wait=w;S.hr=slant(reach(a,'r',obj,{...HOLD.r,stiff:1,t:.01,snap:true}),HOLD.r.a);S.hr.set=g.on},
    fire(){S.u=0;S.n++;S.kick=1;S.kx=rnd(-1,1);mz.getWorldPosition(X_);mz.getWorldQuaternion(qi);D_.set(0,0,1).applyQuaternion(qi);S.onFire?.(X_,D_);G.audio.play('shot_rifle',{vol:S.vol,rate:.95+Math.random()*.1});/* it goes through the shoulder into the trunk and up into the head */a.ch.jolt?.('clavicle_r',-D_.z*.2,1,D_.x*.2,.10,.05);a.ch.jolt?.('spine_03',-D_.z,-.5,D_.x,.075,.07);a.ch.jolt?.('Head',-D_.z,0,D_.x,.06,.08)},
    // the hand and the bolt, from the moment of the shot
    work(dt){const u=S.u*S.own,B=bolt;let rot=0,back=0;const w=(p,q)=>smooth(p,q,u);
      if(u<.42)S.st='shot';else if(u<2.05){if(S.st!=='bolt'){S.st='bolt';S.hr=reach(a,'r',obj,{...HOLD.b,at:[-.066,.030,-.010],n:[.8,.6,0],stiff:1,pole:[-1,-.7,-.2],t:.24})}rot=w(.70,.86)*(1-w(1.42,1.58));back=w(.90,1.08)*(1-w(1.20,1.40));if(u>1.04&&S.sh!==S.n){S.sh=S.n;S.onCase?.(ej.getWorldPosition(X_),S_)}if(S.b1!==S.n&&u>.70){S.b1=S.n;F.sound('gun_cock',{vol:.22*S.vol/.38,rate:1.25})}if(S.b2!==S.n&&u>1.24){S.b2=S.n;F.sound('gun_cock',{vol:.22*S.vol/.38,rate:1.5})}if(u>1.62&&!S.ret){S.ret=1;S.hr=slant(reach(a,'r',obj,{...HOLD.r,stiff:1,t:.26}),HOLD.r.a);S.hr.set=g.off}}
      else if(S.st==='bolt'){S.st='aim';S.ret=0}
      if(B){B.rotation.z=-1.25*rot;B.position.z=bz-.088*back;if(S.st==='bolt'&&!S.ret){/* the open hand lifts the knob from below, takes it back, and pushes it home and down from above */const q=1.25*rot+.25,h=S.hr,o=w(.80,1.0),c=Math.cos(q),e=Math.sin(q);h.at[0]=-.070*c+.004;h.at[1]=.052+.070*e-.009*(1-o)-.034*o;h.at[2]=-.006-.088*back;h.n[0]=.80;h.n[1]=.62-1.05*o;h.n[2]=-.05-.25*o;h.f=[.42-.10*o,.10-.42*o,.90]}}return w(.42,.72)*(1-w(1.65,2.35))},
    update(dt){if(S.fall)return S.drops(dt);if(!S.hold)return;S.t+=dt;S.u+=dt;const ch=a.ch,b=ch.b,y=ch.yaw+S.yaw;F_.set(Math.sin(y),0,Math.cos(y));S_.set(F_.z,0,-F_.x);
      const lw=bolt?S.work(dt):0;S.low=damp(S.low,lw,14,dt||.016);if(trig)trig.rotation.x=S.u<.18?.22:0;
      if(S.on&&S.st==='aim'&&S.u*S.own>2.35){if(S.hr&&S.hr.set!==g.on&&S.wait<.5)S.hr.set=g.on;if((S.wait-=dt)<0){S.wait=rnd(.5,2.3);S.fire()}}
      S.kick*=Math.exp(-11*dt);const k=S.kick,br=Math.sin(S.t*1.7),sw=(1-S.low);
      B_.setFromMatrixPosition(b.upperarm_r.matrixWorld).addScaledVector(S_,(o.in??.045)).addScaledVector(F_,(o.fwd??.118)-.030*k);B_.y+=(o.up??-.012)-S.low*.012;
      E_.set(S.pitch-.075*k+.015*S.low+br*.0032+Math.sin(S.t*.83)*.003*sw,y+Math.sin(S.t*.61+2)*.004*sw+.014*k*S.kx-S.low*.05,-.02+S.low*.16);obj.quaternion.setFromEuler(E_);obj.position.copy(B_).sub(X_.copy(BUTT).applyQuaternion(obj.quaternion));obj.updateMatrixWorld(true);
      /* he looks along it; while he works the bolt he looks past it, over the field */const L=S.look??=V();L.copy(obj.position).addScaledVector(F_,30);L.y=obj.position.y+S.low*2.2;},
    drop(t=.3){a.ch.release?.('l',t);a.ch.release?.('r',t);S.hold=0;S.fall=1;S.v=V(F_.x*.35-S_.x*.2,.1,F_.z*.35-S_.z*.2);S.w=V(rnd(.6,1.2),rnd(-.8,.8),-rnd(1.6,2.4))},
    // let go: it tips over the hand, lands on its side and stays in the snow
    drops(dt){if(S.down)return;S.v.y-=9.8*dt;obj.position.addScaledVector(S.v,dt);X_.set(0,0,1).applyQuaternion(obj.quaternion);obj.quaternion.premultiply(qi.setFromEuler(E_.set(0,S.w.y*dt,0)));obj.rotateX(S.w.x*dt);obj.rotateZ(S.w.z*dt);
      // both ends against the ground
      const e=(z,y)=>{X_.set(0,y,z).applyQuaternion(obj.quaternion).add(obj.position);return X_.y-stand(X_.x,X_.z)-.026},p=e(-.31,-.07),q=e(.88,.05);const lo=Math.min(p,q);if(lo<0){obj.position.y-=lo;S.v.set(S.v.x*.6,Math.max(0,-S.v.y*.12),S.v.z*.6);S.w.x+=(q>p?1:-1)*dt*26;S.w.y*=.9;S.w.z*=.86;S.g=(S.g||0)+dt;if(!S.hit){S.hit=1;F.sound('fall_metal',{vol:.4})}if(Math.max(p,q)<.05||S.g>1.1){S.lie=(S.lie||0)+dt;const E=new THREE.Euler().setFromQuaternion(obj.quaternion,'YXZ');E.z+=((E.z>0?1.35:-1.35)-E.z)*Math.min(1,dt*9);E.x+=(0-E.x)*Math.min(1,dt*5);obj.quaternion.setFromEuler(E);S.w.set(0,0,0);if(S.lie>1.4)S.down=1}}obj.updateMatrixWorld(true)}};
  return S}
