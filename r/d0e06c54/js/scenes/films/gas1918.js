// The gas reaches the men on the rise. It is heavier than air and comes along the ground; nobody walks out of it. Each one is caught in his own way:
// one backs off and tears at his collar, one folds over what he was carrying, one crawls, one just goes down.
import {act,cough,byTime,curve} from './weave.js';import {V} from '../cine.js';import {leg} from '../../actors/arms.js';import {IX,N as NB} from '../../actors/anim.js';
const at=(K)=>t=>{let i=0;while(i<K.length-1&&K[i+1].t<=t)i++;const a=K[i],b=K[Math.min(i+1,K.length-1)],k=b.t>a.t?Math.min(1,(t-a.t)/(b.t-a.t)):0,m=(x=[0,0,0],y=[0,0,0])=>x.map((v,j)=>v+(y[j]-v)*k);return{s:m(a.s,b.s),h:m(a.h,b.h)}};
// slow keys and the coughs between them
const mix=(K,C)=>{const G=cough(C,at(K));return byTime([...K.filter(k=>!G.some(g=>Math.abs(g.t-k.t)<.10)),...G])};
// the officer: steps back from it, one hand at the collar, the glasses go, coughs bent over, a knee, a hand on the ground, his side
const OFF=[{t:0,h:[-.10,.10,0]},{t:.5,s:[-.06,.05,0],h:[-.14,-.20,.04]},{t:1.5,s:[.02,-.05,0],h:[.06,.10,-.05]},{t:2.4,s:[.10,.03,.04],h:[.10,-.10,.06]},{t:3.6,s:[.10,0,0],h:[-.12,.14,0]},{t:4.5,s:[.30,.06,.05],h:[.16,.05,.08]},{t:5.6,s:[.22,0,.05],h:[-.18,.20,0]},{t:6.4,s:[.06,0,0],h:[.08,0,.05]},{t:8.2,s:[0,0,0],h:[.03,.04,.02]},{t:10,s:[0,0,0],h:[.03,.06,.02]}];
act('gas_officer',10,[{c:'st_b1',t:[[0,.10],[.55,.34],[1.0,.72],[1.75,1.10],[2.2,1.18]]},{c:'h_cry',x:.6,t:[[1.55,.15],[2.6,1.0],[3.4,1.30],[4.2,1.6]]},{c:'h_kneeldown',x:.7,t:[[3.35,.10],[4.1,.78],[4.8,1.15],[5.4,1.45],[6.2,1.6]]},{c:'f_side',x:.75,t:[[5.55,.62],[6.1,.80],[6.75,1.12],[7.3,1.45],[7.9,1.60],[8.6,1.68],[10,1.68]]}],mix(OFF,[[.85,.5],[1.35,.8],[2.05,1.1],[2.42,.8],[3.15,1.0],[4.45,1.1],[4.85,.6],[5.35,.45]]));
// the rifleman on his knee: the rifle goes, both hands to the face, he pitches forward on his hands and does not get up from there
const RIF=[{t:0,h:[-.1,0,0]},{t:.7,s:[.05,.05,0],h:[.1,-.2,0]},{t:1.6,s:[.18,0,.05],h:[.12,.1,.06]},{t:2.6,s:[.05,0,0],h:[.05,0,0]},{t:3.4,h:[-.25,.1,0]},{t:4.4,h:[.05,.1,0]},{t:6,h:[.05,.12,0]}];
act('gas_kneel',6,[{c:'h_kneeldown',t:[[0,1.60],[.6,1.30],[1.2,1.22],[1.9,1.40]]},{c:'f_knees',x:.6,t:[[1.55,.50],[2.2,.68],[2.9,.86],[3.5,.93],[4.0,1.08],[4.4,1.20],[6,1.22]]}],mix(RIF,[[.55,.8],[.95,1.0],[1.7,.9],[2.75,.6],[3.25,.4]]));
// the loader, sitting on his heels: a cough goes through him, he sinks sideways onto his hip and a hand, the elbow gives way, he lies down
act('gas_heels',6,[{c:'f_side',t:[[0,.96],[.9,1.0],[1.6,1.12],[2.3,1.30],[3.0,1.52],[3.6,1.65],[6,1.68]]}],[{t:0,h:[0,.1,0]},{t:.35,s:[.16,0,0],h:[.2,-.1,0]},{t:.6,s:[.03,0,0],h:[0,-.2,.05]},{t:.95,s:[.18,0,0],h:[.25,.05,.05]},{t:1.3,s:[.04,0,0],h:[.1,.1,0]},{t:2.4,h:[.05,.05,0]},{t:6,h:[.03,.05,0]}]);
// two of those along the crest
act('gas_back',5,[{c:'st_b1',t:[[0,.05],[.5,.40],[1.1,.95],[1.5,1.15]]},{c:'f_back',x:.45,t:[[1.35,.12],[1.75,.34],[2.15,.62],[2.5,.85],[3.0,1.15],[3.6,1.47],[5,1.47]]}],mix([{t:0,h:[-.1,0,0]},{t:.8,s:[.1,0,0],h:[.2,.1,0]},{t:1.6,s:[0,0,0],h:[-.2,.2,0]},{t:3,h:[0,.2,0]},{t:5,h:[0,.25,0]}],[[.6,.9],[1.0,.7]]));
act('gas_stand',5.4,[{c:'h_cry',t:[[0,.3],[.6,.8],[1.4,1.4],[2.0,1.7]]},{c:'f_knees',x:.5,t:[[1.7,.16],[2.3,.42],[2.9,.60],[3.5,.80],[4.1,1.05],[4.5,1.22],[5.4,1.22]]}],mix([{t:0},{t:1,s:[.05,.05,0],h:[.1,.15,0]},{t:2.4,s:[.05,0,0],h:[-.15,0,0]},{t:4,h:[0,.1,0]},{t:5.4,h:[0,.1,0]}],[[.45,1],[.8,.8],[1.5,1.1],[2.7,.6]]));
// feet while he goes down: the pose he leaves and the one he falls into are far apart, so a foot travels there on its own way, never faster than a leg can and
// never through the snow. Runs before the hands
export function feet(a,ground,o={}){const L=[0,1].map(i=>({x:0,y:0,z:0,on:0,i,f:i?'foot_r':'foot_l',k:i?'calf_r':'calf_l',h:i?'thigh_r':'thigh_l'})),q=new Float64Array(4),v=o.v??2.2;return(dt,c)=>{if(!c.boneOK)return;const r=c.r,p=r.gp;if(c.ext){for(let j=1;j<NB;j++){const e=c.bl[j].quaternion,k=j*4;r.lq[k]=e._x;r.lq[k+1]=e._y;r.lq[k+2]=e._z;r.lq[k+3]=e._w}r.has.fill(0);r.fk()}
    let did=0;for(const f of L){const C=IX[f.f]*3,K=IX[f.k]*3,H=IX[f.h]*3,g=ground(p[C],p[C+2])+.065,X=p[C],Y=Math.max(p[C+1],g),Z=p[C+2];if(!f.on){f.on=1;f.x=X;f.y=p[C+1];f.z=Z}const dx=X-f.x,dy=Y-f.y,dz=Z-f.z,d=Math.hypot(dx,dy,dz),k=d>1e-5?Math.min(1,v*dt/d):1;f.x+=dx*k;f.y+=dy*k;f.z+=dz*k;if(Math.hypot(f.x-p[C],f.y-p[C+1],f.z-p[C+2])<.003)continue;
      for(let e=0;e<4;e++)q[e]=r.gq[IX[f.f]*4+e];leg(r,f.i,f.x,f.y,f.z,p[K]-(p[H]+p[C])/2,p[K+1]-(p[H+1]+p[C+1])/2+.05,p[K+2]-(p[H+2]+p[C+2])/2,q);did=1}
    if(did){c.write();c.ext=true}}}
// hands that go somewhere on his own body while the rest of him falls: to the collar (and tear at it), over the mouth, into the coat over the stomach.
// L = [[side, place, [[t, weight], ...]], ...]; t counts from now
const W=V(),C=V(),F=V(),S=V(),U=V(),N=V(),A=V(),O={collar:[.03,-.030,.088],mouth:[.0,.0,.0],belly:[.03,-.26,.17],throat:[.0,.02,.095]};
export function clutch(a,L){let T=0;const R=L.map(([s,k,K])=>({s,k,f:curve(K),g:s==='l'?1:-1}));a.post=(dt,c)=>{T+=dt;const b=c.b;for(const h of R){const w=h.f(T);if(w<.02)continue;C.setFromMatrixPosition(b.spine_03.matrixWorld);A.setFromMatrixPosition(b.neck_01.matrixWorld);S.setFromMatrixPosition(b.upperarm_l.matrixWorld).sub(U.setFromMatrixPosition(b.upperarm_r.matrixWorld)).normalize();U.copy(A).sub(C).normalize();F.crossVectors(S,U).normalize();const o=O[h.k];
      if(h.k==='mouth'){A.setFromMatrixPosition(b.Head.matrixWorld);const e=b.Head.matrixWorld.elements,q=c.headFwd;N.set(0,0,0);/* in front of the lips, seen from the neck */U.copy(A).sub(W.setFromMatrixPosition(b.neck_01.matrixWorld)).normalize();F.crossVectors(S,U).normalize();W.copy(A).addScaledVector(F,.155).addScaledVector(U,-.005).addScaledVector(S,h.g*.05);void e;void q}
      else W.copy(h.k==='belly'?C:A).addScaledVector(S,o[0]*h.g).addScaledVector(U,o[1]).addScaledVector(F,o[2]);
      const pull=h.k==='collar'?Math.max(0,Math.sin(T*5.1))**3*.030+Math.sin(T*9.7)*.004:Math.sin(T*3.1)*.004;W.addScaledVector(F,pull).addScaledVector(U,-pull*.6);
      N.copy(F).multiplyScalar(-1).addScaledVector(U,h.k==='collar'?-.25:0);A.copy(S).multiplyScalar(-h.g*(h.k==='belly'?.9:.75)).addScaledVector(U,h.k==='belly'?-.05:.55);const y=c.yaw,cy=Math.cos(y),sy=Math.sin(y);c.handTo(h.s,W,A,N,{palm:true,w,face:true,shape:h.k==='collar'?'claw':'cup',pole:[.7*h.g*cy-.1*sy,-.9,-.7*h.g*sy-.1*cy]})}}}
export const HANDS={gas_officer:[['l','collar',[[.35,0],[.85,1],[3.5,1],[4.6,1],[5.5,.9],[6.1,0]]],['r','belly',[[2.9,0],[3.6,1],[5.55,1],[6.0,0]]]],
  gas_kneel:[['l','mouth',[[0,0],[.45,1],[1.45,1],[1.9,0]]],['r','throat',[[.1,0],[.7,1],[1.5,1],[2.0,0]]]],
  gas_heels:[['r','mouth',[[0,0],[.4,1],[1.7,1],[2.3,0]]],['l','belly',[[.2,0],[.9,1],[1.6,0]]]],
  gas_back:[['r','collar',[[0,0],[.45,1],[1.5,1],[2.0,0]]]],gas_stand:[['l','mouth',[[0,0],[.4,1],[1.9,1],[2.4,0]]],['r','belly',[[.3,0],[.9,1],[2.0,.9],[2.6,0]]]]};
