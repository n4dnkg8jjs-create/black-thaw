// Two hands under the tap, as numbers: where each palm is, where its fingers point, how each finger is bent, at every moment of the shot.
// Nothing here knows about the game: tools/wash/check.mjs reads the same tables, measures the two real hand meshes against each other and writes SEP,
// the distance from palm to palm at which they touch without one being in the other.
// A palm: c = middle of the palm (metres from the mouth of the tap; x away from the wall, y up, z to his left), f = fingers, n = out of the palm, a = 4 x [knuckle, middle, end, spread] + thumb [5]
const D=Math.PI/180,sm=x=>{x=x<0?0:x>1?1:x;return x*x*(3-2*x)},mix=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k);
const un=a=>{const l=Math.hypot(a[0],a[1],a[2])||1;return[a[0]/l,a[1]/l,a[2]/l]},cr=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],add=(a,b,k)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k];
const rot=(v,ax,t)=>{const c=Math.cos(t),s=Math.sin(t),d=(v[0]*ax[0]+v[1]*ax[1]+v[2]*ax[2])*(1-c),x=cr(ax,v);return[0,1,2].map(i=>v[i]*c+x[i]*s+ax[i]*d)};
// smooth through all keys: [time, values...]
export const spline=K=>t=>{let i=0;while(i<K.length-2&&t>=K[i+1][0])i++;const a=K[i],b=K[Math.min(i+1,K.length-1)];if(t<=a[0])return a.slice(1);if(t>=b[0])return b.slice(1);const p=K[Math.max(0,i-1)],n=K[Math.min(K.length-1,i+2)],h=b[0]-a[0],u=(t-a[0])/h,q=u*u,w=q*u,o=[];for(let e=1;e<a.length;e++){const s=(b[e]-a[e])/h,s0=i?(a[e]-p[e])/(a[0]-p[0]):0,s1=i+2<K.length?(n[e]-b[e])/(n[0]-b[0]):0,m=(x,y)=>x*y<=0?0:Math.sign(x)*Math.min(Math.abs(x+y)/2,2*Math.abs(x),2*Math.abs(y)),m0=i?m(s0,s):0,m1=i+2<K.length?m(s,s1):0;o.push(a[e]*(2*w-3*q+1)+b[e]*(3*q-2*w)+(w-2*q+u)*h*m0+(w-q)*h*m1)}return o};
export const LEN=4.6,END=2.02; // until END the palms lie on each other
// finger sets: 16 numbers for the fingers, 5 for the thumb
const FL=[6,10,6,3, 7,11,6,0, 9,13,7,-3, 12,16,9,-6, 14,-14,16,12,34],FR=[0,0,0,3, 0,0,0,0, 0,0,0,-3, 0,0,0,-6, 34,-12,12,10,30];
// together: middle of the two palms, tilt, how far they have slid along each other (across the line of touch, metres), angle between them, bend of the fingers of each hand
const C=spline([[0,.032,-.134,.006],[.7,.040,-.130,-.004],[1.4,.030,-.134,.006],[2.0,.036,-.128,.002]]);
const TILT=spline([[0,-10,6],[.6,8,-2],[1.2,-12,7],[1.9,2,0]]);          // roll towards us, nod of the fingers (degrees)
const SLIDE=spline([[0,.004],[.36,.050],[.78,.002],[1.18,.050],[1.6,.004],[2.02,.052]]);
const TURN=spline([[0,34],[.7,44],[1.4,32],[2.02,46]]);
const CURL=spline([[0,0],[.34,4],[.74,-2],[1.12,5],[1.5,-1],[2.02,3]]);
// from check.mjs, 30 to the second: [distance between the palms in mm, bend of his four right fingers in degrees] so that they lie on the other hand
let SEP=[[44.9,17.6,17.3,21.6,28],[45.4,17.7,17.3,21.7,28.1],[46.2,17.9,17.6,22.1,28.4],[47.3,18.4,18.1,22.8,29],[48.4,19.3,19.1,24,30.1],[49.5,20.6,20.4,25.6,31.7],[50.6,22.5,22,27.6,33.7],[51.4,24.6,23.8,29.8,36.1],[51.9,26.9,25.6,31.9,38.7],[52.2,29.1,27.4,33.7,41.2],[52.4,30.9,28.8,35.2,43.3],[52.4,31.6,29.6,36.5,44.6],[52.4,30.9,29.5,37.2,44.8],[52.2,28.8,28.6,37.2,43.9],[51.9,26.1,27.2,36.2,42.2],[51.4,23.5,25.5,34.5,40],[50.7,21.5,23.7,32.8,37.6],[49.7,19.9,22.1,31.2,35.1],[48.6,18.8,20.8,29.8,32.7],[47.4,17.8,19.7,28.7,30.8],[46.4,17.2,19,27.9,29.5],[45.5,16.8,18.6,27.4,28.8],[45,16.6,18.4,27.1,28.5],[44.7,16.6,18.3,27,28.4],[44.8,16.7,18.4,27,28.4],[45.2,17,18.5,27,28.5],[45.9,17.6,18.8,27.2,28.9],[46.9,18.7,19.3,27.6,29.7],[48.1,20.2,20.1,28.2,31.1],[49.3,22,21.2,29.2,33],[50.3,24.2,22.7,30.5,35.2],[51.2,26.5,24.4,32,37.4],[51.7,28.5,26.3,33.3,39.6],[52,30.1,27.9,34,41.5],[52.1,31.1,29,34,42.8],[52.2,31.2,29.3,33.2,43.2],[52.2,30.2,28.7,32.1,42.4],[52.1,28.5,27.4,30.6,40.8],[51.9,26.4,25.8,28.9,38.9],[51.6,24.3,24.3,27.3,36.9],[51,22.5,22.8,25.8,35],[50.3,20.9,21.4,24.8,33.3],[49.4,19.6,20,23.9,31.8],[48.4,18.6,18.9,23.2,30.5],[47.5,17.9,18,22.6,29.5],[46.6,17.5,17.4,22.3,28.8],[45.8,17.3,17.1,22.1,28.5],[45.2,17.3,17,22,28.4],[45.1,17.3,16.9,21.9,28.4],[45.2,17.5,17,22,28.5],[45.7,17.8,17.2,22.4,28.7],[46.5,18.4,17.6,23.1,29.3],[47.5,19.4,18.4,24.5,30.3],[48.6,20.8,19.6,26.4,31.9],[49.8,22.3,21.2,28.7,34.1],[50.9,23.7,23.3,31.4,36.7],[51.7,25,25.5,34.2,39.4],[52.3,26.4,27.8,37.1,42],[52.7,28,29.9,39.8,44],[52.9,29.6,31.8,42.2,45.3],[52.9,31.2,33.3,44,45.8],[53,32.6,34.3,45.2,46],[53,33.6,35,45.7,46]];export const setSep=a=>SEP=a;const sep_=t=>{if(!SEP)return[50,20,20,20,20];const u=Math.min(SEP.length-1.001,Math.max(0,t*30)),i=u|0;return mix(SEP[i],SEP[i+1],u-i)};
const bend=(a,k,th=0)=>a.map((v,i)=>i<16?(i%4===3?v:v+k*[1,.9,.5][i%4]):v+(i===16?th:0));
export function pair(t,o=sep_(t)){const sep=o[0]/1000,c=C(t),[ro,no]=TILT(t),u=TURN(t)[0],s=SLIDE(t)[0],kl=CURL(t)[0];let f=un([-.90,-.16,-.42]),n=[0,1,0] /* out of the back of the left hand */;const side=un(cr(f,n));f=rot(f,side,no*D);n=rot(n,side,no*D);n=rot(n,f,ro*D);const g=rot(f,n,-u*D),d=un(add(f,g,1)) /* along the middle line between the two hands */;
  const a=FR.map((v,i)=>i<16?(i%4===3?v:v+o[1+(i>>2)]*[1,1.05,.55][i%4]):v);
  return[{c:add(add(c,d,-s*.35),n,-sep/2),f,n:n.map(v=>-v),a:bend(FL,kl,s*200)},{c:add(add(c,d,s*.65),n,sep/2),f:g,n:n.map(v=>-v),a}]}
// ---- after that each hand goes its own way ----
export const TURNED=spline([[0,0],[3.10,0],[3.70,56],[4.6,56]]); // the cross of the tap, degrees, clockwise from above
export const FLOW=t=>1-sm((t-3.18)/.46);                         // how much still comes out
const KN=[-.155,-.150,-.085];                                    // the cross on his right
const SHL={cup:[14,20,10,2, 15,22,11,0, 17,24,12,-2, 20,27,14,-4, 22,-14,18,18,34],lax:[17,22,13,2, 22,28,16,0, 28,33,19,0, 34,37,22,1, 0,-4,19,16,42]};
const SHR={open:[8,14,8,5, 9,15,8,0, 11,17,9,-4, 14,20,11,-9, 40,-16,14,20,24],grip:[45,62,37,3, 28.3,39.8,24,0, 25.8,36.2,22,-2, 45,62,37,-5, -5,3,30,38,33],lax:[17,22,13,2, 22,28,16,0, 28,33,19,0, 34,37,22,1, 0,-4,19,16,42]};
export const setGrip=a=>{if(a)SHR.grip=a};
// roll = degrees the palm has turned from down (0) over inward (90) to up (180); yaw = fingers to his left, nod = fingers up
const dir=(yaw,nod)=>{const a=yaw*D,b=nod*D;return[-Math.cos(a)*Math.cos(b),Math.sin(b),Math.sin(a)*Math.cos(b)]};
const face=(f,roll,g)=>{let n=un(add([0,-1,0],f,f[1]));return rot(n,f,-g*roll*D)};
// t, x,y,z, yaw,nod,roll, cup
const LF=spline([[2.02,.034,-.150,.010,-25,-9,0,0],[2.22,.050,-.152,.022,-24,-8,8,0],[2.46,.068,-.142,.034,-22,-4,70,.3],[2.80,.062,-.131,.022,-14,2,160,1],[3.15,.046,-.134,.014,-10,0,176,1],[3.50,.052,-.134,.018,-14,-4,152,.8],[3.85,.064,-.126,.036,-12,-16,112,.3],[4.20,.074,-.118,.044,-10,-26,86,0],[4.6,.082,-.110,.050,-9,-30,74,0]]);
const Y0=48,GR=[.024,.036,-14]; // the hand on the cross: how far the palm is from its middle, how high, how steep
const RF=spline([[2.02,.056,-.054,-.024,18,-4,0,0],[2.34,.060,-.018,-.085,22,-10,-4,.1],[2.68,-.055,-.028,-.118,36,-16,0,.3],[2.96,-.134,-.066,-.104,47,-14,0,.5]]);
const tw=t=>{const a=(Y0-TURNED(t)[0])*D,r=GR[0],u=sm((t-3.84)/.52),w=sm((t-4.12)/.5);return[KN[0]+r*Math.cos(a)+w*.045,KN[1]+GR[1]+u*.062,KN[2]-r*Math.sin(a)-w*.012]};
const lerpH=(p,q,k)=>({c:mix(p.c,q.c,k),f:un(mix(p.f,q.f,k)),n:un(mix(p.n,q.n,k)),a:mix(p.a,q.a,k)});
export function left(t){if(t<=END)return pair(t)[0];const[x,y,z,ya,no,ro,cu]=LF(t),f=dir(ya,no),h={c:[x,y,z],f,n:face(f,ro,1),a:mix(SHL.lax,SHL.cup,cu)};const k=sm((t-END)/.4);return k<1?lerpH(pair(END)[0],h,k):h}
const fly=t=>{const[x,y,z,ya,no,ro,cu]=RF(t),f=dir(ya,no);return{c:[x,y,z],f,n:face(f,ro,-1),a:mix(SHR.open,SHR.grip,cu*.4)}};
const onTap=t=>{const u=sm((t-4.12)/.4),f=dir(Y0-TURNED(t)[0],GR[2]+u*6);return{c:tw(t),f,n:face(f,0,-1),a:mix(SHR.grip,SHR.open,sm((t-3.92)/.34)*.5)}};
export function right(t){if(t<=END)return pair(t)[1];const h=t<2.90?fly(t):t<3.10?lerpH(fly(t),onTap(t),sm((t-2.90)/.20)):onTap(t),k=sm((t-END)/.34);return k<1?lerpH(pair(END)[1],h,k):h}
// where the stream meets the first hand, metres below the mouth of the tap, 30 to the second (from bake.mjs); 0 = it goes past
export const HIT=[0.076,0.075,0.074,0.073,0.071,0.071,0.071,0.072,0.073,0.072,0.072,0.072,0.072,0.072,0.072,0.072,0.072,0.072,0.073,0.073,0.074,0.075,0.075,0.075,0.074,0.074,0.074,0.074,0.074,0.073,0.072,0.07,0.069,0.068,0.068,0.069,0.069,0.069,0.069,0.069,0.069,0.07,0.07,0.071,0.072,0.073,0.074,0.074,0.074,0.074,0.073,0.073,0.073,0.072,0.071,0.07,0.069,0.069,0.069,0.069,0.069,0.068,0.066,0.063,0.057,0.051,0.048,0.139,0.138,0.135,0.134,0.131,0.131,0.129,0.106,0.099,0.096,0.092,0.091,0.11,0.117,0.123,0.121,0.119,0.118,0.119,0.121,0.123,0.125,0.128,0.13,0.132,0.134,0.135,0.136,0.137,0.137,0.137,0.137,0.137,0.137,0.137,0.137,0.136,0.136,0.136,0.135,0.135,0.134,0.133,0.133,0.133,0.133,0.134,0.134,0.137,0.138,0.131,0.126,0.127,0.128,0.129,0.13,0.131,0.132,0.117,0.116,0.116,0.116,0.116,0.116,0.115,0.115,0.115,0.116,0.117,0.117,0.117,0.117,0.117];
export const hit=t=>{const u=Math.min(HIT.length-1.001,Math.max(0,t*30)),i=u|0,a=HIT[i],b=HIT[i+1];return a&&b?a+(b-a)*(u-i):a||b};
