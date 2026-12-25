// Recorded motion cut and timed by hand. A weave runs one or more captured clips on a clock of its own (slower, faster, a stop in the middle, back a little),
// lets them flow into each other with the hips staying where they are, and lays hand-written keys over the result: a head that turns first, a hand that feels
// for something, a cough, a slip. What comes out is an ordinary clip, made once, so it costs no more than any other.
import {Rig,clip,makers,newClip,acc,zero,norm,NB} from '../../actors/anim.js';import {makePose,register} from '../../actors/keys.js';import {POSES} from '../../actors/poses.js';
const K=32767,sm=x=>{x=x<0?0:x>1?1:x;return x*x*(3-2*x)};
// monotone curve through [t,v] points: no overshoot, soft at the ends of a rest
export function curve(P){const n=P.length,h=[],d=[],m=[];for(let i=0;i<n-1;i++){h[i]=P[i+1][0]-P[i][0]||1e-6;d[i]=(P[i+1][1]-P[i][1])/h[i]}m[0]=d[0]||0;m[n-1]=d[n-2]||0;for(let i=1;i<n-1;i++){if(d[i-1]*d[i]<=0)m[i]=0;else{const a=2*h[i]+h[i-1],b=h[i]+2*h[i-1];m[i]=(a+b)/(a/d[i-1]+b/d[i])}}
  return t=>{if(t<=P[0][0])return P[0][1];if(t>=P[n-1][0])return P[n-1][1];let i=0;while(P[i+1][0]<t)i++;const x=(t-P[i][0])/h[i],x2=x*x,x3=x2*x;return(2*x3-3*x2+1)*P[i][1]+(x3-2*x2+x)*h[i]*m[i]+(3*x2-2*x3)*P[i+1][1]+(x3-x2)*h[i]*m[i+1]}}
const q=new Float32Array(NB*4),p=[0,0,0],Q=new Float32Array(NB*4),P=[0,0,0];
const yawQ=(o,a)=>{/* turns the hips about the upright axis (the pelvis comes first in the list and is stored in the frame of the skeleton root) */if(!a)return;const g=yawQ.g??=new Rig();g.rq[3]=1;for(let e=0;e<4;e++)g.lq[4+e]=o[e];g.pp.fill(0);g.has.fill(0);g.addW(1,0,1,0,a);g.fk(0,2);for(let e=0;e<4;e++)o[e]=g.lq[4+e]};
// L = [{c: clip, t: [[own time, time in the clip], ...], x: seconds of the change into it, yaw, at: [dx,dz], y}]. The times of a part are those of the whole
export function weave(name,dur,L,o={}){makers.set(name,()=>{const r=o.fps||30,F=Math.round(dur*r)+1,c=newClip(name,F,r,!!o.loop);c.ct=new Uint8Array(F).fill(0);const S=L.map(l=>({...l,k:clip(l.c),f:curve(l.t.length>1?l.t:[l.t[0],[l.t[0][0]+99,l.t[0][1]]]),t0:l.t[0][0],x:l.x??.4,ox:0,oz:0}));
    const get=(s,t)=>{zero(q,p);if(!s.k)return;acc(s.k,s.f(t),1,q,p);norm(q);const a=s.yaw||0;yawQ(q,a);const C=Math.cos(a),Z=Math.sin(a),x=p[0],z=p[2];p[0]=x*C+z*Z+s.ox;p[2]=-x*Z+z*C+s.oz;p[1]+=s.y||0};
    // each part starts with its hips over the hips of the one before
    for(let i=0;i<S.length;i++){const s=S[i];s.ox=s.at?.[0]||0;s.oz=s.at?.[1]||0;if(i){const t=s.t0+s.x*.5,b=S[i-1];get(b,t);const x=p[0],z=p[2];get(s,t);s.ox+=x-p[0]+(s.at?.[0]||0);s.oz+=z-p[2]+(s.at?.[1]||0)}}
    for(let f=0;f<F;f++){const t=f/r;let on=false;for(const s of S){if(t<s.t0&&on)break;const w=on?sm((t-s.t0)/s.x):1;if(w<=0)continue;get(s,t);if(!on||w>=1){Q.set(q);for(let e=0;e<3;e++)P[e]=p[e]}else{for(let j=0;j<NB*4;j+=4){const g=Q[j]*q[j]+Q[j+1]*q[j+1]+Q[j+2]*q[j+2]+Q[j+3]*q[j+3]<0?-w:w;for(let e=0;e<4;e++)Q[j+e]=Q[j+e]*(1-w)+q[j+e]*g}norm(Q);for(let e=0;e<3;e++)P[e]+=(p[e]-P[e])*w}on=true}
      for(let j=0;j<NB*4;j++)c.b[f*NB*4+j]=Math.round(Q[j]*K);c.p.set(P,f*3)}
    return c})}
// a weave with keys over it, ready to be played by name. d.k: the keys of js/actors/keys.js; arms and legs that no key names stay as recorded
export function act(name,dur,L,k,o={}){weave('w_'+name,dur,L,o);register({[name]:{v2:1,base:'w_'+name,free:1,d:dur,bre:0,k,...o}});POSES[name]={c:name,h:1,H:o.H??null,...(o.P||{})}}
// coughs as keys: short and hard forward, a little of it in the shoulders, never two alike. at = [[t, strength], ...]
export function cough(at,base=(t)=>({})){const K=[];for(const[t,a]of at){const b=base(t),ad=(x=[0,0,0],y)=>x.map((v,i)=>v+y[i]);K.push({t:t-.10,...b,s:ad(b.s,[-.05*a,0,0]),h:ad(b.h,[-.10*a,0,0])},{t:t+.05,...b,e:'o',s:ad(b.s,[.24*a,.02*a,.01]),h:ad(b.h,[.26*a,0,.03*a]),cl:[.16*a,.16*a]},{t:t+.28,...b,s:ad(b.s,[.08*a,0,0]),h:ad(b.h,[.10*a,0,0]),cl:[.04,.04]})}return K}
export const byTime=L=>L.sort((a,b)=>a.t-b.t);
