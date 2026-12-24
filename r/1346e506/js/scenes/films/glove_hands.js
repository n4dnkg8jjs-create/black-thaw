// How a glove goes on: one hand is held out, the other has the cuff between thumb and finger and draws it down to the wrist. Numbers only, in the axes of his body
// (x to the left, y up, z ahead, metres from the floor between his feet). wear(t) and draw(t) are written for the left hand; the right glove is the same with x mirrored.
import {spline} from './wash_hands.js';
const sm=x=>{x=x<0?0:x>1?1:x;return x*x*(3-2*x)};
export const LEN1=1.5;                                                     // seconds for one glove
export const edge=spline([[0,.930],[.10,.922],[.42,.835],[.52,.830],[.95,.722],[1.06,.716],[1.28,.694],[1.5,.694]]); // where the edge of the cuff is (metres along the arm in the bind pose: finger tips .945, wrist .73)
const C=spline([[0,.050,1.150,.335],[.42,.052,1.168,.352],[.95,.058,1.176,.372],[1.28,.060,1.170,.380],[1.5,.064,1.160,.372]]);
const F=spline([[0,-.50,.30,.82],[.42,-.52,.34,.80],[.95,-.46,.40,.80],[1.5,-.40,.30,.86]]),N=spline([[0,-.10,-.94,.30],[.95,-.16,-.92,.38],[1.5,-.12,-.94,.30]]);
const A0=[5,10,6,2, 5,10,6,0, 6,11,7,-3, 9,14,8,-6, 26,-14,14,14,30],A1=[14,22,14,4, 15,24,14,1, 16,25,15,-3, 18,27,16,-7, 30,-14,16,22,28];
const cu=spline([[0,0],[.95,0],[1.12,1],[1.30,.1],[1.5,.5]]);
export const wear=t=>{const k=cu(t)[0];return{c:C(t),f:F(t),n:N(t),a:A0.map((v,i)=>v+(A1[i]-v)*k)}};
// the drawing hand: thumb and first finger as in the shape 'sheet', the others drawn in
export const DRAW={f:[[52,34,14,1],[70,62,32,0],[76,70,36,1],[78,72,38,3]],th:[-14,-8,31,33,17]};
// lift = how far the pinch stands off the back of the hand, f and n of the hand, how far it has let go
export const LIFT=spline([[0,.014],[.2,.014],[.4,.0160],[.62,.0155],[.8,.0200],[.93,.0262],[1.0,.0258],[1.2,.0240],[1.36,.0210],[1.5,.050]]);
export const DF=spline([[0,.62,-.30,.60],[.95,.74,-.34,.40],[1.5,.70,-.30,.45]]),DN=spline([[0,.10,-.94,-.30],[1.5,.12,-.94,-.20]]);
const un=a=>{const l=Math.hypot(...a);return a.map(v=>v/l)};
// the place on the back of the hand h at x along the arm, lift metres above it
export const cuff=(h,x,lift)=>{const n=un(h.n),d=h.f[0]*n[0]+h.f[1]*n[1]+h.f[2]*n[2],f=un(h.f.map((v,i)=>v-n[i]*d));return h.c.map((v,i)=>v-f[i]*.085-n[i]*.017+f[i]*(x-.730)-n[i]*(.026+lift))};
// one glove at the time t (0..LEN1): {hold: the hand that gets it, at, f, n: the pinch of the other}. g = 1 left glove, -1 right glove
export function glove(t,g=1){const w=wear(t),m=v=>[v[0]*g,v[1],v[2]];return{hold:{c:m(w.c),f:m(w.f),n:m(w.n),a:w.a},at:m(cuff(w,edge(t)[0],LIFT(t)[0])),f:m(DF(t)),n:m(DN(t)),edge:edge(t)[0],lift:LIFT(t)[0]}}
// between the two gloves the hands change places: how far each swings out to its own side (metres), u = 0..1 of the change
export const swing=u=>u<=0||u>=1?0:.24*Math.sin(Math.PI*Math.pow(u,.8));
