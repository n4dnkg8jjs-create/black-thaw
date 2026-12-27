// The first ones. They have been folded up in the dark for a long time, their limbs are too long for this place, and nobody has shown them how it is done.
// Every way out of a pod, every walk and every fall is its own piece of recorded motion on its own clock.
import {Quaternion} from 'three';import {V,damp} from '../cine.js';import {act,cough,byTime,weave} from './weave.js';import {register} from '../../actors/keys.js';import {POSES} from '../../actors/poses.js';
// their arms are longer than those of the people the motion was taken from. A hand that would go into the ground is put down flat on it instead, and stays
// where it was put until the body has moved on
const E5=V(),E6=V(),w0_=V(),w_=V(),e_=V(),f_=V(),n_=V(0,-1,0),k_=V(),m_=V();
// A hand or a foot that lies on the ground stays exactly there and carries. When the body has gone too far for it, it is lifted, set down further on, and only when it
// carries again does the next one go: never two of them in the air. a.load = {l,r}: how much of him lies on each hand (0..1), a.held = what is planted right now
const LIMB=[['hand_l','lowerarm_l','upperarm_l'],['hand_r','lowerarm_r','upperarm_r'],['foot_l','calf_l','thigh_l','ball_l'],['foot_r','calf_r','thigh_r','ball_r']],p_=V(),b_=V(),q_=V(),g_=V(),h_=V(),FQ=[new Quaternion(),new Quaternion()];
export function palms(a,ground,o={}){const up=o.up??.052,H=LIMB.map(()=>({on:0,x:0,y:0,z:0,w:0,ld:0,s:0,sd:.4,fx:0,fz:0,fy:0,rx:0,ry:0,rz:0,v:9,n:0,off:0}));a.load={l:0,r:0};a.held=H;
  const air=()=>H.some(h=>h.on&&h.s>0);let T=0;
  // the way from one place to the next: slowly off the ground, over, and down without a stamp. Each one takes his own time
  const step=(h,x,z,up_,sd)=>{h.fx=h.x;h.fz=h.z;h.fy=h.y;h.tx=x;h.tz=z;h.s=1e-4;h.up=up_;h.sd=sd*(.85+.35*((h.n++*.618+a.ch.seed*.13)%1));h.ld=Math.min(h.ld,.5)};
  const walk=(h,dt,gy)=>{h.s=Math.min(1,h.s+dt/h.sd);const e=h.s*h.s*(3-2*h.s);h.x=h.fx+(h.tx-h.fx)*e;h.z=h.fz+(h.tz-h.fz)*e;h.y=h.fy+(gy(h.x,h.z)-h.fy)*e+Math.sin(Math.PI*Math.min(1,h.s*1.04))*h.up;if(h.s>=1){h.s=0;h.x=h.tx;h.z=h.tz;h.y=gy(h.x,h.z);h.off=0;c_dip(h)}},c_dip=()=>a.ch.dip?.(.035);
  return(dt,c)=>{const b=c.b;T+=dt;
    for(let i=0;i<2;i++){const s=i?'r':'l',h=H[i],w=b[LIMB[i][0]],gy=(x,z)=>ground(x,z)+up;if(!w)continue;const busy=c.rc?.[i]&&!c.rc[i].out&&c.rc[i].w>.5;w_.setFromMatrixPosition(w.matrixWorld);if(busy){if(h.w<.02){h.on=h.w=h.s=0;a.load[s]=c.rc[i].ld??0;h.st=0;continue}}m_.setFromMatrixPosition(b['middle_01_'+s].matrixWorld);
      const y=Math.min(w_.y,m_.y+.02)-ground(w_.x,w_.z),far=h.on&&!h.s&&w0_.setFromMatrixPosition(b['upperarm_'+s].matrixWorld).distanceTo(k_.set(h.x,h.y,h.z))>(e_.setFromMatrixPosition(b['lowerarm_'+s].matrixWorld).distanceTo(w0_)+e_.distanceTo(w_))*.985,want=busy||y<-.30||far||(h.cd=(h.cd||0)-dt)>0?0:h.on?(y<up+.13?1:0):y<up+.015?1:y<up+.17?1-(y-up)/.17:0;
      if(far)h.cd=.28;h.st=h.on&&!h.s&&!far?(h.st||0)+dt:0;if(want>=1){if(!h.on){h.on=1;h.s=0;h.x=w_.x;h.z=w_.z;h.y=Math.max(gy(h.x,h.z),Math.min(h.w>.3?h.y:w_.y,gy(h.x,h.z)+.04));h.ld=0}const d=Math.hypot(w_.x-h.x,w_.z-h.z);if(h.s>0)walk(h,dt,gy);else{h.y+=(gy(h.x,h.z)-h.y)*Math.min(1,dt*14);if(d>.12&&!air()||d>.30)step(h,w_.x+(w_.x-h.x)*.25,w_.z+(w_.z-h.z)*.25,.05,.42)}}else{h.on=0;h.s=0}
      h.w=want>h.w?Math.min(want,h.w+dt*6):Math.max(want,h.w-dt*3);h.ld+=((h.on&&!h.s?1:0)-h.ld)*Math.min(1,dt*(h.on?4.2:9));if(!busy)a.load[s]=h.ld*h.w;if(h.w<.02)continue;
      e_.setFromMatrixPosition(b['lowerarm_'+s].matrixWorld);if(!h.on){const G=gy(w_.x,w_.z);h.x=w_.x;h.z=w_.z;h.y+=(G-h.y)*Math.min(1,dt*10)}
      /* the fingers keep the way they lay down in; the elbow gives outward and back under the weight */if(!h.on||h.s>0||!h.f){k_.setFromMatrixPosition(b.spine_03.matrixWorld);f_.set(w_.x-k_.x,0,w_.z-k_.z).normalize();f_.x+=Math.sin(c.yaw)*.9;f_.z+=Math.cos(c.yaw)*.9;f_.y=-.08;f_.normalize();(h.f??=f_.clone()).lerp(f_,Math.min(1,dt*7))}
      const sg=i?-1:1,cy=Math.cos(c.yaw),sy=Math.sin(c.yaw);c.handTo(s,k_.set(h.on?h.x:w_.x,h.on?h.y:Math.max(w_.y,h.y),h.on?h.z:w_.z),h.f,n_,{w:h.w,pole:[(.9*sg)*cy-.55*sy,.25,-(.9*sg)*sy-.55*cy],shape:h.w>.6?'ground':undefined})}
    if(o.feet===0||a.to||c.vel.x*c.vel.x+c.vel.z*c.vel.z>.01){H[2].on=H[3].on=0;return}
    for(let i=2;i<4;i++){const h=H[i],[f,k,t,l]=LIMB[i],B=b[f];if(!B||!b[l])continue;p_.setFromMatrixPosition(B.matrixWorld);b_.setFromMatrixPosition(b[l].matrixWorld);/* the ball carries, the heel may be up */const G=ground(b_.x,b_.z),y=b_.y-G,v=dt>0?Math.hypot(b_.x-h.rx,b_.z-h.rz)/dt:0;h.rx=b_.x;h.rz=b_.z;h.v+=(Math.min(v,3)-h.v)*Math.min(1,dt*12);
      h.st=h.on&&!h.s?(h.st||0)+dt:0;if(y<-.3){h.on=h.w=0;continue}h.cd=(h.cd||0)-dt;if(!h.on){if(y<.075&&h.v<.45&&h.cd<=0){h.on=1;h.s=0;h.x=b_.x;h.z=b_.z;h.y=b_.y;h.w=0}else{h.w=Math.max(0,h.w-dt*4);if(!h.w)continue;/* lets go of its place slowly */}}else if(y>.17){h.on=0}
      if(h.on){h.w=Math.min(1,h.w+dt*5.5);const d=Math.hypot(b_.x-h.x,b_.z-h.z);if(h.s>0)walk(h,dt,(x,z)=>ground(x,z)+.026);else{h.y+=(ground(h.x,h.z)+.026-h.y)*Math.min(1,dt*13);if(d>.10&&!air()||d>.26)step(h,b_.x,b_.z,.035,.34)}}
      g_.set(h.x-b_.x,h.y-b_.y,h.z-b_.z).multiplyScalar(h.w*h.w*(3-2*h.w));const Q=B.getWorldQuaternion(FQ[0]);/* a sole turns over its ball, it never flips */{const o_=E6.copy(b_).sub(p_).applyQuaternion(FQ[1].copy(Q).invert());if(!h.q||h.st<=dt&&h.w<.05)h.q=(h.q||new Quaternion()).copy(Q);else h.q.rotateTowards(Q,dt*(h.on?4.5:9));Q.copy(h.q);g_.add(b_).sub(o_.applyQuaternion(Q)).sub(p_)}if(g_.lengthSq()<1e-6&&!h.on)continue;q_.setFromMatrixPosition(b[k].matrixWorld);h_.setFromMatrixPosition(b[t].matrixWorld);if(h.on&&E5.copy(p_).add(g_).distanceTo(h_)>(q_.distanceTo(h_)+q_.distanceTo(p_))*.99){h.on=0;h.cd=.22}const m=q_.addScaledVector(h_,-.5).addScaledVector(p_,-.5);c.limb(b[t],b[k],B,p_.add(g_),m,1);c.wset(B,Q)}}}
// ---- he gets up on the rim: rests on his hands, pushes, the foot goes away under him on the frozen mud, waits, tries again more slowly ----
// Written by hand, limb by limb, on the ground he crouches on: knees and palms first. R reaches out and is loaded; a sole comes under him; he pushes, the sole goes away on
// the frozen mud, the left hand catches him far out; he hangs there and breathes; then the same again, more carefully, a hand on his own knee, and up. The knees shake
const KL=[.17,.10,-.56,.06,1.42],KR=[-.18,.10,-.60,-.10,1.42],SL=[.215,.105,.05,.22,0],SR=[-.19,.105,-.02,-.24,0],TR=[-.18,.175,-.45,-.12,.86],dn=(x,z,fx,y=.055)=>[x,y,z,fx,-.05,1,0,-1,0],LK={kl:[.35,-.25,1],kr:[-.35,-.3,1]},LU={kl:[.45,.5,1],kr:[-.35,-.3,1]},UU={kl:[.40,.4,1],kr:[-.40,.3,1]};
register({first_up:{v2:1,d:8.6,bre:.03,n:.006,tr:.004,ct:0,deep:1,k:[
  {t:0,...LK,FL:KL,FR:KR,p:[.03,-.53,-.20],pr:[1.18,.04,.05],s:[.30,.05,.08],h:[.30,.05,.06],Lw:dn(.27,.30,.22),Rw:dn(-.25,.40,-.12),cl:[.10,.06]},
  {t:.55,...LK,FL:KL,FR:KR,p:[.055,-.515,-.18],pr:[1.16,.02,.09],s:[.24,.02,.12],h:[.12,-.12,.08],Lw:dn(.27,.30,.22),Rw:dn(-.25,.40,-.12),cl:[.20,.02]},
  {t:.82,...LK,FL:KL,FR:KR,p:[.065,-.510,-.17],pr:[1.15,-.02,.11],s:[.22,-.03,.13],h:[.02,-.18,.06],Lw:dn(.27,.30,.22),Rw:dn(-.26,.46,-.12,.12),cl:[.24,.0]},
  {t:1.12,...LK,FL:KL,FR:KR,p:[.05,-.50,-.13],pr:[1.17,-.08,.07],s:[.24,-.08,.06],h:[-.05,-.10,.0],Lw:dn(.27,.30,.22),Rw:dn(-.30,.635,-.16),cl:[.18,.04]},
  {t:1.50,...LK,FL:KL,FR:KR,p:[-.03,-.495,-.09],pr:[1.20,-.06,-.07],s:[.30,-.02,-.08],h:[.04,.06,-.05],Lw:dn(.27,.30,.22),Rw:dn(-.30,.635,-.16),cl:[.02,.24]},
  {t:1.72,...LK,FL:[.20,.16,-.30,.14,.80],FR:KR,p:[-.055,-.46,-.10],pr:[1.13,-.02,-.10],s:[.30,.04,-.10],h:[.16,.14,-.06],Lw:dn(.27,.30,.22),Rw:dn(-.30,.635,-.16),cl:[.06,.26]},
  {t:2.02,...LU,FL:SL,FR:KR,p:[-.045,-.42,-.10],pr:[1.06,.03,-.07],s:[.32,.06,-.06],h:[.18,.10,-.04],Lw:dn(.27,.30,.22),Rw:dn(-.30,.635,-.16),cl:[.10,.22]},
  {t:2.34,...LU,FL:SL,FR:TR,p:[.02,-.355,-.07],pr:[1.04,.05,.02],s:[.26,.06,.0],h:[-.08,.04,.02],Lw:dn(.27,.30,.22),Rw:dn(-.30,.635,-.16),cl:[.12,.16]},
  {t:2.50,e:'i',...LU,FL:[.30,.125,-.17,.34,.35],FR:TR,p:[.075,-.42,-.08],pr:[1.08,.10,.20],s:[.28,.08,.10],h:[-.24,-.04,.14],Lw:dn(.36,.33,.4,.13),Rw:dn(-.30,.635,-.16),cl:[.04,.26]},
  {t:2.68,e:'l',...LK,FL:[.30,.12,-.46,.34,1.25],FR:TR,p:[.105,-.535,-.06],pr:[1.20,.12,.26],s:[.32,.10,.14],h:[-.06,-.14,.16],Lw:dn(.47,.40,.5),Rw:dn(-.30,.635,-.16),cl:[.30,.20]},
  {t:2.92,e:'o',...LK,FL:[.30,.10,-.50,.34,1.42],FR:[-.18,.12,-.56,-.10,1.25],p:[.095,-.575,-.06],pr:[1.24,.10,.20],s:[.40,.08,.12],h:[.42,-.10,.10],Lw:dn(.47,.40,.5),Rw:dn(-.30,.635,-.16),cl:[.34,.22]},
  {t:3.35,...LK,FL:[.30,.10,-.50,.34,1.42],FR:KR,p:[.07,-.545,-.08],pr:[1.20,.08,.12],s:[.32,.07,.08],h:[.34,-.02,.06],Lw:dn(.47,.40,.5),Rw:dn(-.30,.635,-.16),cl:[.24,.18]},
  {t:3.80,...LK,FL:[.30,.10,-.50,.34,1.42],FR:KR,p:[.04,-.55,-.09],pr:[1.21,.05,.05],s:[.36,.02,.05],h:[.20,.24,.03],Lw:dn(.47,.40,.5),Rw:dn(-.30,.635,-.16),cl:[.26,.20]},
  {t:4.10,...LK,FL:[.27,.17,-.28,.28,.75],FR:KR,p:[-.04,-.48,-.08],pr:[1.13,.05,-.10],s:[.32,.05,-.06],h:[.26,.22,-.03],Lw:dn(.47,.40,.5),Rw:dn(-.30,.635,-.16),cl:[.14,.28]},
  {t:4.38,...LU,FL:[.245,.13,.03,.24,.0],FR:KR,p:[-.05,-.44,-.08],pr:[1.08,.05,-.09],s:[.32,.07,-.07],h:[.30,.20,-.03],Lw:dn(.47,.40,.5),Rw:dn(-.30,.635,-.16),cl:[.12,.26]},
  {t:4.60,...LU,FL:[.245,.105,.045,.24,.0],FR:KR,p:[-.03,-.44,-.07],pr:[1.08,.04,-.04],s:[.34,.05,-.04],h:[.28,.14,-.02],Lw:dn(.47,.40,.5),Rw:dn(-.30,.635,-.16),cl:[.14,.24]},
  {t:4.98,...LU,FL:[.245,.105,.045,.24,.0],FR:TR,p:[.03,-.37,-.05],pr:[1.00,.02,.05],s:[.30,.0,.03],h:[.10,.04,.0],Lw:dn(.40,.38,.3,.20),Rw:dn(-.30,.635,-.16),cl:[.10,.26]},
  {t:5.36,...LU,FL:[.245,.105,.045,.24,.0],FR:TR,p:[.045,-.34,-.03],pr:[.94,.0,.06],s:[.34,-.03,.05],h:[.02,-.06,.02],Lw:[.25,.555,.17,-.10,-.45,.9,.05,-.9,-.45],Rw:dn(-.30,.635,-.16),cl:[.20,.20]},
  {t:5.75,...LU,FL:[.245,.105,.045,.24,.0],FR:TR,p:[.06,-.30,.0],pr:[.82,-.02,.05],s:[.38,-.03,.05],h:[-.04,-.10,.02],Lw:[.25,.57,.16,-.10,-.45,.9,.05,-.9,-.45],Rw:[-.27,.20,.58,-.05,-.5,.85,0,-1,-.4],cl:[.24,.08]},
  {t:6.15,...UU,FL:[.245,.105,.045,.24,.0],FR:[-.19,.19,-.22,-.20,.35],p:[.075,-.245,.01],pr:[.62,-.05,.05],s:[.44,-.04,.05],h:[.06,-.04,.02],Lw:[.26,.61,.14,-.10,-.5,.9,.05,-.9,-.5],R:[-.17,-.40,.26,.25,-.7,.65,.4,-.2,-.9],cl:[.26,.10]},
  {t:6.55,...UU,FL:[.245,.105,.045,.24,.0],FR:SR,p:[.05,-.235,.0],pr:[.50,-.03,.0],s:[.50,-.01,.02],h:[.14,.02,.0],Lw:[.26,.63,.13,-.10,-.5,.9,.05,-.9,-.5],R:[-.12,-.38,.26,.45,-.5,.65,.4,-.1,-.9],cl:[.24,.12]},
  {t:7.25,...UU,FL:[.245,.105,.045,.24,.0],FR:SR,p:[.01,-.175,-.01],pr:[.34,.0,-.02],s:[.50,.03,-.02],h:[-.02,.08,-.02],Lw:[.265,.66,.12,-.10,-.55,.85,.05,-.85,-.5],R:[-.10,-.36,.24,.6,-.3,.6,.3,-.1,-1],cl:[.18,.14]},
  {t:8.6,...UU,FL:[.245,.105,.045,.24,.0],FR:SR,p:[.02,-.145,-.02],pr:[.26,.0,.0],s:[.48,-.02,.02],h:[-.12,-.08,.02],Lw:[.265,.68,.11,-.10,-.6,.8,.05,-.8,-.55],R:[-.09,-.35,.23,.6,-.3,.6,.3,-.1,-1],cl:[.16,.14]}]}});POSES.first_up={c:'first_up',h:1,H:'relax'};
// ---- out through the hatch. Root: on the floor inside, the sill 1.42 m up and .55 ahead. The arms are led by the script below ----
const IN={FL:[.17,.105,-.05,.2,0],FR:[-.17,.105,-.12,-.15,0]};
const OUT=[
  {t:0,p:[.18,-.52,-.46],pr:[.25,.10,0],s:[.40,.12,.05],h:[.30,.10,0],...IN},
  {t:.75,p:[.18,-.40,-.34],pr:[.22,.12,0],s:[.34,.18,.08],h:[.22,.25,.05],...IN},
  {t:1.30,p:[.10,-.46,-.14],pr:[.20,.10,0],s:[.32,.10,.06],h:[.20,.05,.02],...IN},
  {t:1.7,p:[0.05,-0.1,0.0],pr:[0.16,-0.28,0.06],s:[0.16,-0.36,0.14],h:[.16,.10,.10],...IN,cl:[.25,0]},
  {t:2.1,p:[0.05,-0.02,-0.01],pr:[0.18,-0.26,0.06],s:[0.2,-0.3,0.12],h:[.20,.18,.06],...IN,cl:[.22,.05]},
  {t:2.55,p:[0.02,0.02,0.01],pr:[0.2,-0.12,0.04],s:[0.18,-0.1,0.05],h:[-.10,.24,.10],...IN},
  {t:2.95,p:[0.02,0.01,0.02],pr:[0.21,-0.08,0.03],s:[0.2,-0.06,0.04],h:[-.14,-.26,.12],...IN},
  {t:3.26,p:[0.02,-0.03,0.01],pr:[0.24,-0.06,0.02],s:[0.26,-0.02,0.02],h:[.05,-.12,.05],...IN},
  {t:3.58,p:[0.02,0.14,0.03],pr:[0.24,0.02,0.03],s:[0.12,0.04,0.03],h:[-.08,-.10,.05],FL:[.17,.15,-.08,.2,.35],FR:[-.17,.13,-.13,-.15,.2],cl:[.06,.06]},
  /* not enough: he hangs in his shoulders */{t:3.92,p:[0.02,0.07,0.03],pr:[0.28,0.03,0.02],s:[0.24,0.05,0.02],h:[.18,-.04,.04],FL:[.17,.15,-.08,.2,.35],FR:[-.17,.13,-.13,-.15,.2],cl:[.22,.20]},
  {t:4.22,p:[0.0,0.27,0.04],pr:[0.28,0.06,-0.04],s:[0.12,0.1,-0.05],h:[.06,-.05,0],cl:[.10,.10],FL:[.17,.26,-.12,.2,.8],FR:[-.17,.20,-.14,-.15,.6]},
  {t:4.46,p:[-0.01,0.32,0.08],pr:[0.34,0.08,-0.08],s:[0.14,0.12,-0.08],h:[.10,.0,-.04],FL:[.17,.28,-.12,.2,.8],FR:[-.17,.24,-.14,-.15,.7]},
  {t:4.74,p:[-0.05,0.3,0.16],pr:[0.52,0.12,-0.2],s:[0.2,0.2,-0.18],h:[.22,.14,-.20],FL:[.17,.34,-.16,.2,.9],FR:[-.17,.26,-.20,-.15,.8]},
  {t:4.98,p:[-0.05,0.32,0.22],pr:[0.6,0.1,-0.16],s:[0.2,0.16,-0.14],h:[.34,.05,-.10],FL:[.17,.36,-.16,.2,.9],FR:[-.17,.28,-.20,-.15,.8]},
  /* he pushes himself up on both hands, and for the first time a face looks out of this thing */{t:5.34,p:[-0.02,0.37,0.31],pr:[0.68,0.06,-0.1],s:[0.06,0.1,-0.1],h:[-.30,-.12,.06],FL:[.18,.43,-.09,.2,.95],FR:[-.18,.37,-.20,-.15,.95]},
  {t:5.76,p:[0,0.42,0.4],pr:[0.74,0.02,-0.04],s:[-0.1,0.0,-0.04],h:[-.72,-.46,.20],FL:[.18,.50,-.02,.2,1.0],FR:[-.18,.46,-.20,-.15,1.1]},
  {t:6.6,p:[0,0.46,0.5],pr:[0.8,-0.04,0.04],s:[-0.1,-0.05,0.03],h:[-.66,-.44,-.12],FL:[.18,.60,.10,.2,1.1],FR:[-.18,.52,-.10,-.15,1.2]}];
register({first_out:{v2:1,d:6.6,free:1,ct:0,deep:1,bre:.02,mo:{c:'u_front3',k:.35,from:.2,len:1.2},k:OUT.map(k=>({kl:[.35,.2,1],kr:[-.35,.2,1],...k}))}});POSES.first_out={c:'first_out',h:1,H:'relax'};
// what the hatch lies like, once it is down: height over its hinge, every 20 cm along the way out
const LID=[[-.5,-.95],[-.25,-.02],[0,.06],[.2,.27],[.4,.21],[.6,.15],[.8,.12],[1,.12],[1.2,.07],[1.4,.05],[1.6,.03],[1.85,.02]],lidY=k=>{if(k<=LID[0][0])return LID[0][1];for(let i=1;i<LID.length;i++)if(k<=LID[i][0]){const a=LID[i-1],b=LID[i];return a[1]+(b[1]-a[1])*(k-a[0])/(b[0]-a[0])}return null};
// the way out of one pod: hinge = where the sill is, yaw = which way it opens
export function hatchWay(hinge,yaw,stand){const d=V(Math.sin(yaw),0,Math.cos(yaw)),s=V(d.z,0,-d.x),at=(k,l=0,up=0)=>{const x=hinge.x+d.x*k+s.x*l,z=hinge.z+d.z*k+s.z*l,h=lidY(k),g=stand(x,z);return V(x,(h===null?g:Math.max(g,hinge.y+h))+up,z)};
  const ground=(x,z)=>{const X=x-hinge.x,Z=z-hinge.z,k=X*d.x+Z*d.z,l=X*s.x+Z*s.z,h=Math.abs(l)<.62?lidY(k):null,g=stand(x,z);return h===null?g:Math.max(g,hinge.y+h)};return{at,ground,d,s,yaw,hinge}}
// [when, hand, how far out, how far to the side, height of the wrist over the metal, seconds on the way, fingers]. He feels for the edge, draws back, takes it; later the hand slides away from him
const FEEL=[[0,'r',-.50,.02,.34,.01,'relax2'],[.28,'r',-.14,-.02,.30,.42,'relax2'],[.72,'r',.24,-.10,.060,.24,'ground'],[1.05,'r',.10,-.12,.17,.20,'relax2'],[1.30,'r',.32,-.24,.055,.26,'ground'],[1.82,'l',.08,.24,.22,.56,'relax2'],[2.40,'l',.34,.33,.050,.24,'ground'],[4.28,'r',.46,-.32,.13,.18,'relax2'],[4.46,'r',.66,-.36,.050,.24,'ground'],[4.80,'l',.48,.35,.12,.18,'relax2'],[4.98,'l',.62,.34,.050,.24,'ground'],[5.44,'r',.72,-.34,.12,.18,'relax2'],[5.62,'r',.86,-.33,.050,.24,'ground']];
export function climb(a,way,o={}){const m=o.flip?-1:1,rt=o.rate||1,back=.55;const r=way.at(-back,o.lane||0);a.ch.pos.set(r.x,way.hinge.y-1.42,r.z);a.ch.yaw=a.ty=way.yaw;a.ground=()=>way.hinge.y-1.42;a.ch.pose(m<0?'first_out~':'first_out',{fade:0,at:o.at||0,rate:rt});a.fresh=1;a.lvl=0;a.post=palms(a,way.ground,{feet:0});let t=o.at||0,i=0;
  let L0=null;const LD={l:0,r:0},AT={l:null,r:null},go=(q,snap)=>{const[t0,s,k,l,up,dur,sh]=q,side=m<0?(s==='l'?'r':'l'):s,L=l*m;AT[side]=up<.08?t0+dur:null;a.ch.reach(side,{ld:0,stiff:1,/* the script leads the trunk: a chest that follows the hands by itself swings */at:way.at(k,L+(o.lane||0),up),n:[way.d.x*.10,-1,way.d.z*.10],f:[way.d.x-way.s.x*L*.5,-.04+(up>.1?.25:0),way.d.z-way.s.z*L*.5],shape:sh,pole:s==='r'&&q[0]<1.9?[(side==='l'?.10:-.10),.25,-1]:[(side==='l'?.9:-.9),.15,-.45],t:snap?.01:dur/rt,snap:!!snap})};
  // a palm point, not a wrist: reach() counts from the middle of the hand
  while(i<FEEL.length&&FEEL[i][0]<=t)go(FEEL[i++],1);return dt=>{t+=dt*rt;/* one clock for the hands and the trunk (a body is let fall into its pose first and ran a second ahead) */const A=a.ch.full;if(A&&/^first_out/.test(A.name)){const T=(t-(o.at||0))/rt;/* what it is ahead at the start is given back slowly, without a jump */A.t=Math.max(T,L0===null||A.t-L0>.1?A.t:L0+dt*.35);L0=A.t}while(i<FEEL.length&&FEEL[i][0]<=t)go(FEEL[i++]);for(const s of['l','r']){const w=AT[s]!==null&&t>=AT[s]?1:0;if(w&&LD[s]<.02)a.ch.dip?.(.03);LD[s]+=(w-LD[s])*Math.min(1,dt*(w?4:9));const h=a.ch.rc?.[s==='r'?1:0];if(h){h.ld=LD[s];h.pl=w}}}}

// ---- the others get up too, each in another way and none at the same time ----
act('first_up_side',8,[{c:'u_side',t:[[0,.25],[1.2,.55],[1.9,.95],[2.4,1.02],[3.3,1.02],[4.4,1.75],[5.2,2.2],[5.7,2.12],[6.8,2.75],[8,3.15]]}],[{t:0,h:[.1,0,0]},{t:1.4,h:[-.2,.25,.05]},{t:2.6,s:[.12,0,0],h:[.25,-.2,0]},{t:3.6,h:[-.1,.3,0]},{t:5.2,s:[.20,.05,0],h:[.15,0,0]},{t:6.6,s:[.28,0,.04],h:[-.12,-.3,0],p:[0,-.05,0]},{t:8,s:[.32,.05,0],h:[-.2,.1,0],p:[0,-.09,-.02],pr:[.10,0,0]}],{H:'relax'});
act('first_up_sit',8.4,[{c:'u_sit',t:[[0,.1],[1.6,.35],[2.4,.8],[3.0,.9],[3.9,1.0],[4.9,1.9],[5.6,2.4],[6.2,2.45],[7.4,3.2],[8.4,3.7]]}],[{t:0,h:[.2,.2,0]},{t:1.5,h:[-.25,-.35,.05]},{t:3.2,s:[.15,0,.05],h:[.3,.1,0]},{t:5,s:[.15,0,0],h:[0,.1,0]},{t:6.4,s:[.32,.05,0],h:[.2,-.15,0],p:[0,-.06,0]},{t:8.4,s:[.34,.0,0],h:[-.2,.15,0],p:[0,-.09,-.02],pr:[.12,0,0]}],{H:'relax'});
// ---- upright for the first time. The weight goes from one foot to the other, one foot is lifted off the cold and put down again; he looks at them ----
const FT={FL:[.18,.105,.08,.25,0],FR:[-.18,.105,-.08,-.25,0]},AR=(a,b)=>({L:[.28+a,-.47,.20+b,.05,-1,.30,-1,0,.15],R:[-.27+a*.5,-.45,.24-b,-.05,-1,.35,1,0,.15]});
const F1={FL:[.20,.105,.09,.27,0],kl:[.42,.35,1],kr:[-.42,.3,1]},A0=[-.19,.105,-.08,-.27,0],A1=[-.215,.105,.10,-.24,0],TH=(y,z,x=.235)=>[x,y,z,-.12,-.60,.80,.10,-.80,-.55],BE=(x,y,z)=>[x,y,z,.80,.16,.42,.20,-.05,-1],le=[.9,.2,-.7],re=[-.9,-.5,-.35];
register({first_feet:{v2:1,loop:1,d:9.4,bre:.05,n:.006,tr:.005,k:[
  {t:0,p:[.05,-.175,-.02],pr:[.27,.04,-.03],s:[.50,.06,.05],h:[.12,.05,.02],Lw:TH(.655,.135),R:BE(-.085,-.35,.225),FR:A0,cl:[.20,.12]},{t:1.0,p:[.085,-.19,-.01],pr:[.29,.05,-.05],s:[.54,.08,.09],h:[.26,-.12,.03],Lw:TH(.64,.14),R:BE(-.08,-.34,.22),FR:A0,cl:[.27,.10]},
  {t:1.42,p:[.095,-.18,.0],pr:[.27,.05,-.06],s:[.52,.08,.10],h:[.28,-.18,.02],Lw:TH(.65,.14),R:BE(-.09,-.33,.23),FR:[-.19,.165,-.03,-.22,.34],cl:[.28,.14]},{t:1.88,p:[.088,-.17,.01],pr:[.26,.03,-.05],s:[.50,.06,.08],h:[.30,-.20,.0],Lw:TH(.655,.14),R:BE(-.10,-.33,.23),FR:[-.205,.175,.06,-.20,.20],cl:[.26,.15]},{t:2.36,p:[.05,-.18,.02],pr:[.27,.0,-.01],s:[.52,.02,.03],h:[.30,-.15,-.01],Lw:TH(.65,.14),R:BE(-.09,-.34,.23),FR:A1,cl:[.22,.14]},
  {t:2.9,p:[-.01,-.185,.035],pr:[.27,-.02,.03],s:[.50,-.02,-.03],h:[.24,-.02,-.02],Lw:TH(.648,.142),R:BE(-.085,-.35,.225),FR:A1,cl:[.18,.12]},{t:3.7,p:[-.05,-.165,.03],pr:[.24,-.04,.04],s:[.44,-.07,-.05],h:[.02,.16,-.04],Lw:TH(.66,.138),R:BE(-.08,-.34,.22),FR:A1,cl:[.15,.16]},
  {t:4.8,p:[-.055,-.15,.025],pr:[.21,-.05,.05],s:[.38,-.10,-.06],h:[-.24,.36,-.06],Lw:TH(.675,.135),R:BE(-.08,-.32,.215),FR:A1,cl:[.17,.20]},{t:5.5,p:[-.045,-.155,.025],pr:[.22,-.04,.04],s:[.40,-.08,-.05],h:[-.22,.10,.05],Lw:TH(.67,.135),R:BE(-.08,-.33,.22),FR:A1,cl:[.16,.17]},{t:6.4,p:[.01,-.185,.02],pr:[.27,.0,.0],s:[.50,.0,.0],h:[.08,-.06,.03],Lw:TH(.648,.14),R:BE(-.085,-.35,.225),FR:A1,cl:[.21,.12]},
  {t:7.2,p:[.06,-.18,.0],pr:[.27,.01,-.03],s:[.50,.03,.04],h:[.14,-.10,.03],Lw:TH(.65,.138),R:BE(-.09,-.34,.23),FR:[-.20,.165,.03,-.25,.30],cl:[.25,.14]},{t:7.75,p:[.055,-.18,-.015],pr:[.27,.02,-.02],s:[.50,.04,.04],h:[.16,-.05,.02],Lw:TH(.65,.137),R:BE(-.088,-.345,.227),FR:A0,cl:[.23,.13]},{t:9.4,p:[.05,-.175,-.02],pr:[.27,.04,-.03],s:[.50,.06,.05],h:[.12,.05,.02],Lw:TH(.655,.135),R:BE(-.085,-.35,.225),FR:A0,cl:[.20,.12]}].map(k=>({...F1,le,re,...k}))}});POSES.first_feet={c:'first_feet',l:1,H:'relax'};
// ---- his hands: the left one lies open before him, the right one feels over its wrist and palm, stops, turns it a little to the light, begins again ----
{const FE={FL:[.18,.105,.07,.25,0],FR:[-.19,.105,-.07,-.28,0],kl:[.4,.3,1],kr:[-.4,.3,1],le:[.75,-1,-.1],re:[-.85,-.8,-.1]},H1=(x,y,z,g=0)=>[x,y,z,-.42,.22,.88,-.10-g,.97,-.22+g],H2=(x,y,z,g=0)=>[x,y,z,.80,.06+g,.42,.02,-1,.10];
register({first_hands:{v2:1,loop:1,d:7.8,bre:.05,n:.005,tr:.005,k:[
  {t:0,p:[.02,-.13,-.02],pr:[.17,.02,-.01],s:[.36,.03,.02],h:[.34,.06,.02],L:H1(.10,-.235,.31),R:H2(-.115,-.165,.30),cl:[.08,.10]},{t:.9,p:[.03,-.14,-.02],pr:[.18,.03,-.02],s:[.39,.04,.03],h:[.38,.08,.05],L:H1(.10,-.24,.31),R:H2(-.085,-.160,.33),cl:[.04,.08]},
  {t:1.7,p:[.03,-.125,-.02],pr:[.16,.02,-.02],s:[.32,.02,.02],h:[.30,.04,.03],L:H1(.10,-.225,.32,.1),R:H2(-.055,-.145,.37,.05),cl:[.12,.14]},{t:2.3,p:[.02,-.12,-.02],pr:[.15,.01,-.01],s:[.30,.01,.01],h:[.30,.02,.0],L:H1(.10,-.22,.32,.22),R:H2(-.05,-.135,.375,.10),cl:[.15,.15]},
  {t:3.4,p:[-.02,-.135,-.01],pr:[.17,-.02,.02],s:[.35,-.03,-.03],h:[.36,.10,-.06],L:H1(.095,-.235,.315,.30),R:H2(-.10,-.160,.32,.08),cl:[.06,.08]},{t:4.6,p:[-.035,-.13,-.005],pr:[.16,-.03,.03],s:[.33,-.04,-.03],h:[.28,.14,-.09],L:H1(.09,-.225,.32,.12),R:H2(-.125,-.175,.29,.0),cl:[.10,.10]},
  {t:5.5,p:[-.02,-.14,-.01],pr:[.18,-.01,.01],s:[.38,.0,-.01],h:[.40,.04,-.02],L:H1(.095,-.24,.31),R:H2(-.12,-.170,.29),cl:[.05,.07]},{t:7.8,p:[.02,-.13,-.02],pr:[.17,.02,-.01],s:[.36,.03,.02],h:[.34,.06,.02],L:H1(.10,-.235,.31),R:H2(-.115,-.165,.30),cl:[.08,.10]}].map(k=>({...FE,...k}))}});POSES.first_hands={c:'first_hands',l:1,H:'open'};}
// ---- shot. The blow first, then the long body finding out about it ----
const HIT=(y)=>[{t:0},{t:.10,e:'o',s:[-.14,y,.05],h:[.22,-y*.8,0]},{t:.42,s:[.12,-y*.4,0],h:[.1,y*.3,0]},{t:1.0,s:[.06,0,0]}];
act('first_fall_a',3.4,[{c:'f_knees',t:[[0,0],[.45,.16],[1.0,.42],[1.5,.56],[2.1,.72],[2.7,1.0],[3.1,1.2],[3.4,1.22]]}],[...HIT(-.4),{t:1.6,h:[-.25,.2,0]},{t:2.3,h:[.1,0,0]},{t:3.4,h:[.05,.1,0]}],{H:'claw'});
act('first_fall_b',3.0,[{c:'f_side',t:[[0,0],[.35,.14],[.9,.42],[1.3,.62],[1.8,.86],[2.4,1.35],[2.8,1.66],[3.0,1.68]]}],[...HIT(.5),{t:1.6,h:[.1,.1,0]},{t:3.0,h:[0,.1,0]}],{H:'claw'});
act('first_fall_c',2.6,[{c:'st_b1',t:[[0,.1],[.4,.5],[.8,.9]]},{c:'f_back',x:.4,t:[[.6,.06],[1.1,.32],[1.5,.6],[1.9,.95],[2.3,1.40],[2.6,1.47]]}],[...HIT(-.3),{t:1.3,h:[-.2,.2,0]},{t:1.95,h:[0,.3,0],Lw:[.62,.075,-.62,.7,0,.4,0,-1,0],Rw:[-.50,.075,-.95,-.5,0,-.6,0,-1,0]},{t:2.6,h:[0,.3,0],Lw:[.64,.065,-.60,.7,0,.4,0,-1,0],Rw:[-.52,.065,-.97,-.5,0,-.6,0,-1,0]}],{H:'claw'});
act('first_fall_d',4.4,[{c:'h_cry',t:[[0,.1],[.7,.6],[1.5,1.2]]},{c:'f_knees',x:.6,t:[[1.2,.14],[1.8,.42],[2.4,.58],[3.1,.76],[3.7,1.05],[4.1,1.22],[4.4,1.22]]}],[...HIT(.35),{t:1.8,h:[-.2,-.2,0]},{t:3,h:[.1,.1,0]},{t:4.4,h:[.05,.05,0]}],{H:'claw'});
// ---- one that does not walk on: down on a knee by the one who fell, a hand on his back, shaking him a little, looking up at the noise ----
act('first_kneel',6,[{c:'h_kneeldown',t:[[0,1.60],[1.6,1.52],[3,1.60],[4.5,1.53],[6,1.60]]}],[{t:0,s:[.22,.05,0],h:[.22,0,0],Lw:[.10,.30,.62,-.2,-.1,1,0,-1,0],Rw:[-.16,.28,.58,.2,-.1,1,0,-1,0]},{t:1.2,s:[.26,.10,0],h:[.26,.1,.05],Lw:[.12,.31,.70,-.2,-.1,1,0,-1,0],Rw:[-.16,.28,.60,.2,-.1,1,0,-1,0]},{t:2.0,s:[.22,.02,0],h:[.24,-.05,0],Lw:[.10,.30,.60,-.2,-.1,1,0,-1,0],Rw:[-.16,.28,.56,.2,-.1,1,0,-1,0]},{t:3.4,s:[.10,.05,0],h:[-.30,.10,0],Lw:[.10,.30,.60,-.2,-.1,1,0,-1,0],Rw:[-.16,.28,.56,.2,-.1,1,0,-1,0]},{t:6,s:[.22,.05,0],h:[.22,0,0],Lw:[.10,.30,.62,-.2,-.1,1,0,-1,0],Rw:[-.16,.28,.58,.2,-.1,1,0,-1,0]}],{loop:1,H:'relax'});POSES.first_kneel={c:'first_kneel',l:1,H:'relax'};
export const FALLS=['first_fall_a','first_fall_b','first_fall_c','first_fall_d'];
// how they come over the steppe toward the rise: x, z, gait, speed, near model or not. Nobody keeps step
export const MARCH=[[-2,46,'g_drag',.46,1],[3.4,42,'g_limp',.52,1],[7.5,48.5,'g_tired2',.46,0],[-7.4,51.5,'g_belly',.60,0],[12.5,51,'g_sad',.52,0],[.6,53,'g_bent',.62,0],[-12.5,45,'g_drag',.44,0],[-4.2,58,'g_limp~',.50,0],[5.4,61,'g_tired',.54,0],[17.5,50,'g_bent',.60,0],[-16.5,55,'g_tired2',.44,0],[10.2,65,'g_drag',.46,0]];
// the ones far back are frozen steps of one walk; the walk runs in the time the crowd counts in, so that no foot slides
weave('first_march',.625,[{c:'g_drag',t:[[0,0],[.625,1.3733]]}],{fps:48});POSES.first_march={c:'first_march',l:1};
// ---- he has seen what happens to the others. He looks at his empty hands, then he shows them: first the one, then the other, and shrinks back from what does not stop ----
{const FE={FL:[.15,.105,.05,.22,0],FR:[-.16,.105,-.17,-.30,0],le:[1,-.75,-.05],re:[-1,-.6,-.15]},up=(x,y,z,g,a=.12)=>[x*g,y,z,.10*g,1,a,-.12*g,-.10,1];
register({first_plead:{v2:1,d:8,bre:.05,n:.006,tr:.006,k:[
  {t:0,p:[.02,-.08,-.02],pr:[.12,0,0],s:[.30,.04,.02],h:[.12,.06,0],L:[.20,-.20,.36,-.15,.25,1,-.3,.8,.5],R:[-.18,-.25,.33,.15,.15,1,.3,.8,.5],...FE},
  {t:.75,p:[.03,-.07,-.02],pr:[.10,0,-.01],s:[.22,-.06,.02],h:[-.24,.10,.03],L:[.24,-.16,.38,-.05,.5,.9,-.2,.5,.9],R:up(.33,.06,.33,-1,.25),...FE},
  {t:1.35,p:[.04,-.06,-.02],pr:[.07,.02,-.02],s:[.12,.05,.04],h:[-.12,-.08,-.06],L:up(.31,-.02,.38,1,.35),R:up(.37,.19,.27,-1),...FE},
  {t:2.5,p:[.05,-.07,.0],pr:[.08,.02,-.03],s:[.15,.02,.05],h:[-.20,.12,.05],L:up(.33,.03,.36,1,.25),R:up(.36,.15,.30,-1),...FE},
  {t:3.6,p:[.0,-.06,-.05],pr:[.03,-.03,.01],s:[.05,-.08,-.03],h:[-.08,-.10,.07],L:up(.30,.10,.31,1),R:up(.32,.22,.22,-1),...FE},
  {t:4.5,p:[-.02,-.08,-.08],pr:[.02,-.03,.02],s:[.10,-.06,-.03],h:[.02,.03,.05],L:up(.27,.13,.29,1),R:up(.30,.20,.25,-1,.2),...FE},
  {t:8,p:[-.02,-.09,-.08],pr:[.02,-.03,.02],s:[.12,-.04,-.03],h:[-.05,.05,.03],L:up(.27,.12,.30,1),R:up(.30,.19,.26,-1,.2),...FE}]}});POSES.first_plead={c:'first_plead',h:1,H:'open'};}
