// How a glove goes on: one hand is held out, the other has the cuff between thumb and finger and draws it down to the wrist. Numbers only, in the axes of his body
// (x to the left, y up, z ahead, metres from the floor between his feet). wear(t) and draw(t) are written for the left hand; the right glove is the same with x mirrored.
import {spline} from './wash_hands.js';
const sm=x=>{x=x<0?0:x>1?1:x;return x*x*(3-2*x)};
export const LEN1=1.5;                                                     // seconds for one glove
// where the edge of the cuff is (metres along the arm in the bind pose: finger tips .945, wrist .73). It comes from ahead, the fingers feel for their places, two tugs seat it
export const edge=spline([[0,1.000],[.16,.965],[.30,.930],[.46,.900],[.56,.893],[.86,.782],[.96,.768],[1.06,.752],[1.13,.752],[1.24,.704],[1.30,.700],[1.5,.694]]);
const C=spline([[0,.050,1.150,.335],[.42,.052,1.168,.352],[.95,.058,1.176,.372],[1.28,.060,1.170,.380],[1.5,.064,1.160,.372]]);
const F=spline([[0,-.50,.30,.82],[.42,-.52,.34,.80],[.95,-.46,.40,.80],[1.5,-.40,.30,.86]]),N=spline([[0,-.10,-.94,.30],[.95,-.16,-.92,.38],[1.5,-.12,-.94,.30]]);
const A0=[5,10,6,2, 5,10,6,0, 6,11,7,-3, 9,14,8,-6, 26,-14,14,14,30],A1=[14,22,14,4, 15,24,14,1, 16,25,15,-3, 18,27,16,-7, 30,-14,16,22,28];
const cu=spline([[0,0],[.95,0],[1.12,1],[1.30,.1],[1.5,.5]]);
// while they go in, the fingers work: each one a little later than its neighbour
const feel=(t,i)=>{const k=sm((t-.22)/.14)*(1-sm((t-.80)/.2));return k*Math.sin((t-.22)*13-i*1.15)};
export const wear=t=>{const k=cu(t)[0],a=A0.map((v,i)=>v+(A1[i]-v)*k);for(let i=0;i<4;i++){const w=feel(t,i);a[i*4]+=5*w;a[i*4+1]+=7*w+3*Math.abs(w);a[i*4+2]+=4*w}return{c:C(t),f:F(t),n:N(t),a}};
// the drawing hand: thumb and first finger as in the shape 'sheet', the others drawn in
export const DRAW={f:[[52,34,14,1],[70,62,32,0],[76,70,36,1],[78,72,38,3]],th:[-14,-8,31,33,17]};
// lift = how far the pinch stands off the back of the hand, f and n of the hand, how far it has let go
export const LIFT=spline([[0,.014],[.2,.014],[.4,.0160],[.62,.0155],[.8,.0200],[.93,.0262],[1.0,.0258],[1.2,.0240],[1.36,.0210],[1.5,.050]]);
export const DF=spline([[0,.62,-.30,.60],[.95,.74,-.34,.40],[1.5,.70,-.30,.45]]),DN=spline([[0,.10,-.94,-.30],[1.5,.12,-.94,-.20]]);
const un=a=>{const l=Math.hypot(...a);return a.map(v=>v/l)};
// the place on the back of the hand h at x along the arm, lift metres above it
export const cuff=(h,x,lift)=>{const n=un(h.n),d=h.f[0]*n[0]+h.f[1]*n[1]+h.f[2]*n[2],f=un(h.f.map((v,i)=>v-n[i]*d));return h.c.map((v,i)=>v-f[i]*.085-n[i]*.017+f[i]*(x-.730)-n[i]*(.026+lift))};
const STOP=.745;
// one glove at the time t (0..LEN1): {hold: the hand that gets it, at, f, n: the pinch of the other}. g = 1 left glove, -1 right glove
export function glove(t,g=1){const w=wear(t),m=v=>[v[0]*g,v[1],v[2]],e=edge(t)[0],L=LIFT(t)[0],c=cuff(w,e,L),/* the last bit slips under the sleeve, the fingers stay in front of it */b=cuff(w,Math.max(e,STOP),L+.010*sm((STOP-e)/.03));return{hold:{c:m(w.c),f:m(w.f),n:m(w.n),a:w.a},at:m(c),stay:m(b.map((v,i)=>v-c[i])),f:m(DF(t)),n:m(DN(t)),edge:e,lift:L}}
// between the two gloves the bare hand swings out to its own side (metres), the gloved one fetches the second glove from the pocket of the coat; u = 0..1 of the change
export const CHANGE=.95,swing=u=>u<=0||u>=1?0:.10*Math.sin(Math.PI*Math.pow(u,.8));
const MOUTH=[.138,1.055,.125],PK=spline([[0,.155,1.120,.185],[.30,.140,1.060,.142],[.46,.140,1.052,.136],[.64,.145,1.170,.190],[.82,.110,1.265,.330],[1,0,0,0]]),/* turned the way the forearm hangs: tools/hands/elbow.mjs. Otherwise the elbow flies out sideways between two frames */PF=spline([[0,-.43,-.89,.16],[.46,-.43,-.89,.16],[.82,-.33,-.75,.57],[1,0,0,0]]),PN=spline([[0,-.36,-.38,-.85],[.46,-.36,-.38,-.85],[.82,-.22,-.79,-.57],[1,0,0,0]]);
/** the way of the gloved left hand to the pocket and back to where it will hold the cuff for the right one: q = glove(0,-1) */
export function fetch(u,q,K={PF,PN}){const e=sm((u-.52)/.48),b=(a,c)=>a.map((v,i)=>v+(c[i]-v)*e),w=Math.min(u,.82),k=PK(w),d=MOUTH.map((v,i)=>v-k[i]),far=Math.hypot(...d);return{at:b(PK(w),q.at),f:b(K.PF(w),q.f),n:b(K.PN(w),q.n),there:u>.46,free:1-sm((u-.74)/.26),/* out of the pocket, and where the pocket pulls it */out:.012+far,pull:un(d),tied:sm((.25-far)/.05)}}
// ---- both are on: the fingers go into each other, left over the back of the right, once and a second time deeper, so that the leather sits. Found by tools/hands/lace.mjs ----
const LR={c:[-.020,1.150,.360],f:[.28,.06,.96],n:[-.05,-.99,.10],a:[7,11,3,10.7, 7,11,3,3.6, 7,11,3,-3.6, 7,11,3,-10.7, 25,-10,18,18,30]},LL={c:[-.023,1.189,.381],f:[-.36,-.399,.844],n:[.263,-.911,-.318],a:[41,46,9,16.7, 36,46,9,10.8, 32,46,9,-7.2, 34,46,9,-17.3, 25,-10,18,18,30]};
const OFF=spline([[0,.062],[.30,.050],[.50,.006],[.62,.016],[.78,0],[1.1,0]]),DIP=spline([[0,0],[.36,0],[.50,-.008],[.62,-.001],[.78,-.012],[1.1,-.010]]);
export const lace=t=>{const o=OFF(t)[0],d=DIP(t)[0],up=[.05,.99,-.10],k=Math.min(1,o/.05),m=(q,x)=>({...q,c:q.c.map((v,i)=>v+up[i]*x+(i===1?d:0))}),L=m(LL,o);L.a=LL.a.map((v,i)=>i<16&&i%4<2?v-8*k*(i%4?1:.5):v);return{l:L,r:m(LR,0)}};
