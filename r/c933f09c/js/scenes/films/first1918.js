// The first ones. They have been folded up in the dark for a long time, their limbs are too long for this place, and nobody has shown them how it is done.
// Every way out of a pod, every walk and every fall is its own piece of recorded motion on its own clock.
import {V,damp} from '../cine.js';import {act,cough,byTime,weave} from './weave.js';import {register} from '../../actors/keys.js';import {POSES} from '../../actors/poses.js';
// their arms are longer than those of the people the motion was taken from. A hand that would go into the ground is put down flat on it instead, and stays
// where it was put until the body has moved on
const w_=V(),e_=V(),f_=V(),n_=V(0,-1,0),k_=V(),m_=V();
export function palms(a,ground,o={}){const H=[{on:0,x:0,z:0,w:0,y:0},{on:0,x:0,z:0,w:0,y:0}],up=o.up??.052;return(dt,c)=>{const b=c.b;for(let i=0;i<2;i++){const s=i?'r':'l',h=H[i];const busy=c.rc?.[i]&&!c.rc[i].out&&c.rc[i].w>.5;if(busy&&h.w<.02){h.on=h.w=0;continue}w_.setFromMatrixPosition(b['hand_'+s].matrixWorld);m_.setFromMatrixPosition(b['middle_01_'+s].matrixWorld);const g=ground(w_.x,w_.z),y=Math.min(w_.y,m_.y+.02)-g,want=busy?0:y<up+(h.on?.05:.015)?1:y<up+.17?1-(y-up)/.17:0;
      if(want>=1){if(!h.on){h.on=1;h.x=w_.x;h.z=w_.z}const d=Math.hypot(w_.x-h.x,w_.z-h.z);if(d>.16){h.go=1}if(h.go){h.x=damp(h.x,w_.x,14,dt);h.z=damp(h.z,w_.z,14,dt);if(d<.03)h.go=0}}else h.on=h.go=0;
      h.w=want>h.w?Math.min(want,h.w+dt*7):Math.max(want,h.w-dt*4);if(h.w<.02)continue;const lift=h.go?.035:0;e_.setFromMatrixPosition(b['lowerarm_'+s].matrixWorld);k_.setFromMatrixPosition(b['spine_03'].matrixWorld);f_.set(w_.x-k_.x,0,w_.z-k_.z).normalize();f_.x+=Math.sin(c.yaw)*.9;f_.z+=Math.cos(c.yaw)*.9;f_.y=-.08;
      const X=h.on?h.x:w_.x,Z=h.on?h.z:w_.z,G=ground(X,Z)+up+lift;/* over an edge the hand is lifted, it does not jump */h.y=h.w<=dt*7+1e-6||Math.abs(G-h.y)>.6?G:h.y+Math.max(-dt*1.6,Math.min(dt*1.6,G-h.y));const Y=Math.max(want>=1?-1e9:w_.y,h.y);const sg=i?-1:1,cy=Math.cos(c.yaw),sy=Math.sin(c.yaw);c.handTo(s,k_.set(X,Y,Z),f_,n_,{w:h.w,pole:[(.9*sg)*cy-.55*sy,.25,-(.9*sg)*sy-.55*cy],shape:h.w>.6?'ground':undefined})}}}
// ---- he gets up on the rim: rests on his hands, pushes, the foot goes away under him on the frozen mud, waits, tries again more slowly ----
act('first_up',7.6,[{c:'u_front2',t:[[0,1.02],[.7,1.16],[1.3,1.22],[2.0,1.66],[2.28,1.82],[2.64,1.34],[3.15,1.30],[3.75,1.62],[4.45,2.25],[4.95,2.36],[6.2,3.05],[7.4,3.40]]}],[
  {t:0,h:[.18,.10,0],s:[.05,0,0]},{t:.7,h:[.05,-.25,.06],s:[.08,-.04,0]},{t:1.3,h:[-.20,.10,0],s:[.02,.02,0]},{t:2.0,h:[.10,.05,0]},{t:2.36,h:[-.05,.1,.05],p:[0,0,0],pr:[0,0,0]},
  {t:2.56,e:'o',p:[-.07,-.05,.02],pr:[.10,.06,.22],s:[.10,-.05,-.16],h:[-.30,.12,-.16]},{t:2.95,p:[-.05,-.06,.02],pr:[.12,.04,.14],s:[.18,-.04,-.10],h:[.34,.06,-.04]},{t:3.5,p:[-.01,-.02,0],pr:[.05,0,.03],s:[.12,0,-.02],h:[.30,-.10,.03]},
  {t:4.4,s:[.16,.06,.02],h:[-.05,.22,.02]},{t:5.0,s:[.24,.02,0],h:[.05,-.12,0],p:[0,-.02,0]},{t:6.2,s:[.30,-.05,-.03],h:[.10,-.05,.02],p:[.02,-.06,-.01],pr:[.06,0,.03]},{t:7.6,s:[.34,.04,0],h:[-.18,.05,0],p:[0,-.09,-.02],pr:[.12,0,0]}],{H:'relax'});
// ---- out through the hatch. Root: on the floor inside, the sill 1.42 m up and .55 ahead. The arms are led by the script below ----
const IN={FL:[.17,.105,-.05,.2,0],FR:[-.17,.105,-.12,-.15,0]};
const OUT=[
  {t:0,p:[.18,-.52,-.46],pr:[.25,.10,0],s:[.40,.12,.05],h:[.30,.10,0],...IN},
  {t:.75,p:[.18,-.40,-.34],pr:[.22,.12,0],s:[.34,.18,.08],h:[.22,.25,.05],...IN},
  {t:1.30,p:[.10,-.46,-.14],pr:[.20,.10,0],s:[.32,.10,.06],h:[.20,.05,.02],...IN},
  {t:1.95,p:[.05,-.20,.0],pr:[.16,-.28,.06],s:[.20,-.40,.16],h:[.16,.10,.10],...IN,cl:[.25,0]},
  {t:2.35,p:[.05,-.13,.02],pr:[.18,-.30,.06],s:[.26,-.34,.14],h:[.20,.18,.06],...IN,cl:[.22,.05]},
  {t:2.85,p:[.02,-.08,.05],pr:[.20,-.12,.04],s:[.24,-.10,.05],h:[-.10,.24,.10],...IN},
  {t:3.25,p:[.02,-.09,.06],pr:[.21,-.08,.03],s:[.26,-.06,.04],h:[-.14,-.26,.12],...IN},
  {t:3.55,p:[.02,-.12,.05],pr:[.24,-.06,.02],s:[.32,-.02,.02],h:[.05,-.12,.05],...IN},
  {t:4.05,p:[.0,.24,.16],pr:[.34,.06,-.04],s:[.26,.10,-.05],h:[.12,-.05,0],FL:[.17,.26,-.12,.2,.8],FR:[-.17,.20,-.14,-.15,.6]},
  {t:4.26,p:[-.01,.27,.20],pr:[.40,.08,-.08],s:[.28,.12,-.08],h:[.10,.0,-.04],FL:[.17,.28,-.12,.2,.8],FR:[-.17,.24,-.14,-.15,.7]},
  {t:4.66,p:[-.06,.24,.30],pr:[.74,.12,-.24],s:[.42,.20,-.20],h:[.22,.14,-.20],FL:[.17,.34,-.16,.2,.9],FR:[-.17,.26,-.20,-.15,.8]},
  {t:5.02,p:[-.05,.25,.33],pr:[.84,.10,-.18],s:[.40,.16,-.16],h:[.34,.05,-.10],FL:[.17,.36,-.16,.2,.9],FR:[-.17,.28,-.20,-.15,.8]},
  {t:5.72,p:[0,.38,.50],pr:[.98,.02,-.04],s:[.34,.05,-.04],h:[-.16,.12,0],FL:[.18,.50,-.02,.2,1.0],FR:[-.18,.46,-.20,-.15,1.1]},
  {t:6.60,p:[0,.44,.66],pr:[1.05,-.04,.04],s:[.34,-.05,.03],h:[-.24,-.10,0],FL:[.18,.60,.10,.2,1.1],FR:[-.18,.52,-.10,-.15,1.2]}];
register({first_out:{v2:1,d:6.6,free:1,ct:0,deep:1,bre:.02,mo:{c:'u_front3',k:.35,from:.2,len:1.2},k:OUT.map(k=>({kl:[.35,.2,1],kr:[-.35,.2,1],...k}))}});POSES.first_out={c:'first_out',h:1,H:'relax'};
// what the hatch lies like, once it is down: height over its hinge, every 20 cm along the way out
const LID=[[-.5,-.95],[-.25,-.02],[0,.06],[.2,.27],[.4,.21],[.6,.15],[.8,.12],[1,.12],[1.2,.07],[1.4,.05],[1.6,.03],[1.85,.02]],lidY=k=>{if(k<=LID[0][0])return LID[0][1];for(let i=1;i<LID.length;i++)if(k<=LID[i][0]){const a=LID[i-1],b=LID[i];return a[1]+(b[1]-a[1])*(k-a[0])/(b[0]-a[0])}return null};
// the way out of one pod: hinge = where the sill is, yaw = which way it opens
export function hatchWay(hinge,yaw,stand){const d=V(Math.sin(yaw),0,Math.cos(yaw)),s=V(d.z,0,-d.x),at=(k,l=0,up=0)=>{const x=hinge.x+d.x*k+s.x*l,z=hinge.z+d.z*k+s.z*l,h=lidY(k),g=stand(x,z);return V(x,(h===null?g:Math.max(g,hinge.y+h))+up,z)};
  const ground=(x,z)=>{const X=x-hinge.x,Z=z-hinge.z,k=X*d.x+Z*d.z,l=X*s.x+Z*s.z,h=Math.abs(l)<.62?lidY(k):null,g=stand(x,z);return h===null?g:Math.max(g,hinge.y+h)};return{at,ground,d,s,yaw,hinge}}
// [when, hand, how far out, how far to the side, height of the wrist over the metal, seconds on the way, fingers]. He feels for the edge, draws back, takes it; later the hand slides away from him
const FEEL=[[0,'r',-.50,.02,.34,.01,'relax2'],[.28,'r',-.14,-.02,.30,.42,'relax2'],[.72,'r',.24,-.10,.060,.24,'ground'],[1.05,'r',.10,-.12,.17,.20,'relax2'],[1.30,'r',.32,-.24,.055,.26,'ground'],[1.82,'l',.08,.24,.22,.56,'relax2'],[2.40,'l',.34,.33,.050,.24,'ground'],[4.30,'r',.62,-.38,.050,.30,'ground'],[4.62,'l',.50,.36,.10,.18,'relax2'],[4.80,'l',.60,.34,.050,.16,'ground'],[5.00,'r',.56,-.30,.10,.22,'relax2'],[5.24,'r',.74,-.30,.050,.22,'ground'],[5.45,'l',.80,.32,.10,.24,'relax2'],[5.72,'l',1.02,.30,.050,.24,'ground']];
export function climb(a,way,o={}){const m=o.flip?-1:1,rt=o.rate||1,back=.55;const r=way.at(-back,o.lane||0);a.ch.pos.set(r.x,way.hinge.y-1.42,r.z);a.ch.yaw=a.ty=way.yaw;a.ground=()=>way.hinge.y-1.42;a.ch.pose(m<0?'first_out~':'first_out',{fade:0,at:o.at||0,rate:rt});a.fresh=1;a.post=palms(a,way.ground);let t=o.at||0,i=0;
  const go=(q,snap)=>{const[,s,k,l,up,dur,sh]=q,side=m<0?(s==='l'?'r':'l'):s,L=l*m;a.ch.reach(side,{at:way.at(k,L+(o.lane||0),up),n:[way.d.x*.10,-1,way.d.z*.10],f:[way.d.x-way.s.x*L*.5,-.04+(up>.1?.25:0),way.d.z-way.s.z*L*.5],shape:sh,pole:q[0]<1.9?[(side==='l'?.10:-.10),.25,-1]:[(side==='l'?.9:-.9),.15,-.45],t:snap?.01:dur/rt,snap:!!snap})};
  // a palm point, not a wrist: reach() counts from the middle of the hand
  while(i<FEEL.length&&FEEL[i][0]<=t)go(FEEL[i++],1);return dt=>{t+=dt*rt;while(i<FEEL.length&&FEEL[i][0]<=t)go(FEEL[i++])}}

// ---- the others get up too, each in another way and none at the same time ----
act('first_up_side',8,[{c:'u_side',t:[[0,.25],[1.2,.55],[1.9,.95],[2.4,1.02],[3.3,1.02],[4.4,1.75],[5.2,2.2],[5.7,2.12],[6.8,2.75],[8,3.15]]}],[{t:0,h:[.1,0,0]},{t:1.4,h:[-.2,.25,.05]},{t:2.6,s:[.12,0,0],h:[.25,-.2,0]},{t:3.6,h:[-.1,.3,0]},{t:5.2,s:[.20,.05,0],h:[.15,0,0]},{t:6.6,s:[.28,0,.04],h:[-.12,-.3,0],p:[0,-.05,0]},{t:8,s:[.32,.05,0],h:[-.2,.1,0],p:[0,-.09,-.02],pr:[.10,0,0]}],{H:'relax'});
act('first_up_sit',8.4,[{c:'u_sit',t:[[0,.1],[1.6,.35],[2.4,.8],[3.0,.9],[3.9,1.0],[4.9,1.9],[5.6,2.4],[6.2,2.45],[7.4,3.2],[8.4,3.7]]}],[{t:0,h:[.2,.2,0]},{t:1.5,h:[-.25,-.35,.05]},{t:3.2,s:[.15,0,.05],h:[.3,.1,0]},{t:5,s:[.15,0,0],h:[0,.1,0]},{t:6.4,s:[.32,.05,0],h:[.2,-.15,0],p:[0,-.06,0]},{t:8.4,s:[.34,.0,0],h:[-.2,.15,0],p:[0,-.09,-.02],pr:[.12,0,0]}],{H:'relax'});
// ---- upright for the first time. The weight goes from one foot to the other, one foot is lifted off the cold and put down again; he looks at them ----
const FT={FL:[.18,.105,.08,.25,0],FR:[-.18,.105,-.08,-.25,0]},AR=(a,b)=>({L:[.28+a,-.47,.20+b,.05,-1,.30,-1,0,.15],R:[-.27+a*.5,-.45,.24-b,-.05,-1,.35,1,0,.15]});
register({first_feet:{v2:1,loop:1,d:8.2,bre:.05,n:.006,tr:.004,k:[
  {t:0,p:[.05,-.11,-.02],pr:[.16,.04,-.03],s:[.40,.06,.06],h:[.16,.05,.02],...AR(.02,0),...FT},{t:.9,p:[.075,-.12,-.01],pr:[.17,.05,-.05],s:[.44,.08,.09],h:[.30,-.12,.03],...AR(.04,.03),...FT,cl:[0,.08]},
  {t:1.35,p:[.08,-.12,.0],pr:[.17,.05,-.06],s:[.45,.08,.10],h:[.32,-.16,.02],...AR(.05,.05),FL:[.18,.105,.08,.25,0],FR:[-.18,.17,-.02,-.20,.35]},{t:1.9,p:[.07,-.11,.01],pr:[.16,.03,-.05],s:[.43,.06,.08],h:[.33,-.18,.0],...AR(.03,.04),FL:[.18,.105,.08,.25,0],FR:[-.19,.19,.06,-.18,.25]},{t:2.35,p:[.03,-.13,.02],pr:[.17,.0,-.01],s:[.44,.02,.02],h:[.30,-.15,-.01],...AR(0,.02),FL:[.18,.105,.08,.25,0],FR:[-.20,.105,.11,-.22,0]},
  {t:3.3,p:[-.05,-.13,.03],pr:[.16,-.04,.04],s:[.40,-.06,-.06],h:[.20,.14,-.03],...AR(-.03,-.02),FL:[.18,.105,.08,.25,0],FR:[-.20,.105,.11,-.22,0]},{t:4.6,p:[-.06,-.11,.02],pr:[.14,-.05,.05],s:[.34,-.10,-.07],h:[-.22,.34,-.04],...AR(-.02,-.03),FL:[.18,.105,.08,.25,0],FR:[-.20,.105,.11,-.22,0]},{t:5.7,p:[-.03,-.12,.02],pr:[.15,.0,.02],s:[.37,.0,-.03],h:[-.16,-.05,.0],...AR(0,0),FL:[.18,.105,.08,.25,0],FR:[-.20,.105,.11,-.22,0]},
  {t:6.6,p:[-.06,-.12,.0],pr:[.16,.0,.05],s:[.38,.02,-.05],h:[.10,-.10,.02],...AR(.01,.01),FL:[.18,.105,.08,.25,0],FR:[-.19,.16,.0,-.22,.3]},{t:7.2,p:[-.02,-.12,-.01],pr:[.16,.02,.01],s:[.39,.04,.0],h:[.14,-.05,.02],...AR(.02,.02),FL:[.18,.105,.08,.25,0],FR:[-.18,.105,-.08,-.25,0]},{t:8.2,p:[.05,-.11,-.02],pr:[.16,.04,-.03],s:[.40,.06,.06],h:[.16,.05,.02],...AR(.02,0),...FT}]}});POSES.first_feet={c:'first_feet',l:1,H:'relax'};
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
