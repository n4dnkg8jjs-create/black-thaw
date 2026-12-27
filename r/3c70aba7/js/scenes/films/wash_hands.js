// Two hands under the tap, as numbers: where each palm is, where its fingers point, how each finger is bent, at every moment of the shot.
// Nothing here knows about the game: tools/wash/check.mjs reads the same tables, measures the two real hand meshes against each other and writes SEP,
// the distance from palm to palm at which they touch without one being in the other.
// A palm: c = middle of the palm (metres from the mouth of the tap; x away from the wall, y up, z to his left), f = fingers, n = out of the palm, a = 4 x [knuckle, middle, end, spread] + thumb [5]
const D=Math.PI/180,sm=x=>{x=x<0?0:x>1?1:x;return x*x*(3-2*x)},mix=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k);
const un=a=>{const l=Math.hypot(a[0],a[1],a[2])||1;return[a[0]/l,a[1]/l,a[2]/l]},cr=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],add=(a,b,k)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k];
const rot=(v,ax,t)=>{const c=Math.cos(t),s=Math.sin(t),d=(v[0]*ax[0]+v[1]*ax[1]+v[2]*ax[2])*(1-c),x=cr(ax,v);return[0,1,2].map(i=>v[i]*c+x[i]*s+ax[i]*d)};
// smooth through all keys: [time, values...]
export const spline=K=>t=>{let i=0;while(i<K.length-2&&t>=K[i+1][0])i++;const a=K[i],b=K[Math.min(i+1,K.length-1)];if(t<=a[0])return a.slice(1);if(t>=b[0])return b.slice(1);const p=K[Math.max(0,i-1)],n=K[Math.min(K.length-1,i+2)],h=b[0]-a[0],u=(t-a[0])/h,q=u*u,w=q*u,o=[];for(let e=1;e<a.length;e++){const s=(b[e]-a[e])/h,s0=i?(a[e]-p[e])/(a[0]-p[0]):0,s1=i+2<K.length?(n[e]-b[e])/(n[0]-b[0]):0,m=(x,y)=>x*y<=0?0:Math.sign(x)*Math.min(Math.abs(x+y)/2,2*Math.abs(x),2*Math.abs(y)),m0=i?m(s0,s):0,m1=i+2<K.length?m(s,s1):0;o.push(a[e]*(2*w-3*q+1)+b[e]*(3*q-2*w)+(w-2*q+u)*h*m0+(w-q)*h*m1)}return o};
// First the left palm over the back of the right hand with the fingers between the fingers, twice down and up; then he turns the right one over into the other palm.
// The rest was written before that and still counts its own time: t - LATE
export const LATE=1.05,OVER=1.50,JOIN=2.02; // OVER = the left hand leaves the back of the right one, JOIN = palm lies on palm
export const LEN=4.6+LATE,END=2.02; // until END (own time) the palms lie on each other
// finger sets: 16 numbers for the fingers, 5 for the thumb
const FL=[3,7,5,3, 3,7,5,0, 4,8,6,-3, 6,10,7,-6, 22,-14,14,12,30],FR=[0,2,2,3, 0,2,2,0, 0,2,2,-3, 0,3,3,-6, 26,-12,12,10,30];
// together: middle between the two palms
const C=spline([[0,.024,-.128,.004],[.5,.032,-.122,-.004],[1.05,.022,-.130,.006],[1.6,.032,-.122,-.002],[2.02,.026,-.120,.004]]);
// palm to palm, the fingers down and away from him: how far the left one has rolled under the right one, and how steep the fingers point (degrees). One hand works, then the other
const TILT=spline([[0,34,-38],[.45,20,-33],[.95,50,-40],[1.45,26,-34],[2.02,44,-37]]);
const SLIDE=spline([[0,-.014],[.27,.036],[.60,-.030],[.95,.034],[1.34,-.032],[1.68,.028],[2.02,-.004]]);
const TURN=spline([[0,14],[.62,24],[1.34,12],[2.02,20]]);
const CURL=spline([[0,0],[.34,4],[.74,-2],[1.12,5],[1.5,-1],[2.02,3]]);
// from check.mjs, 30 to the second: [distance between the palms in mm, bend of his four right fingers in degrees] so that they lie on the other hand
let SEP=[[50.2,28.9,18.9,22.1,32.6],[50,27.8,17.9,21.4,30],[49.4,25.9,16.7,20.2,26.7],[48.2,22.2,14.4,17.5,22],[47,16.3,10.6,12.9,15.6],[45.8,9.1,6,7.2,8.5],[44.6,3.5,2.3,2.8,3.3],[43.4,0.8,0.5,0.6,0.7],[42.2,0,0,0,0],[42.5,0,0,0,0],[43.7,0.9,0.4,0.5,0.7],[44.9,4.2,2,2.3,3.2],[46.1,11,5.2,5.8,8.3],[47.3,20.2,9.3,10.4,14.8],[48.5,28.2,12.8,14.4,20.1],[49.7,33.3,15.2,17.1,23.3],[50.7,35.9,17.1,19.1,25.1],[51.1,37.2,18.8,20.9,26.5],[51.2,37.9,20.2,22.4,28],[51.1,37.7,20.9,23.2,29.3],[50.7,36.8,20.7,23.1,30],[49.8,35.4,20,22.4,29.9],[48.6,32.7,18.8,21.1,28.6],[47.4,27.7,16.4,18.4,25],[46.2,19.9,12.1,13.6,18.4],[45,10.9,6.8,7.6,10.3],[43.8,4.2,2.6,3,4],[42.6,0.9,0.6,0.6,0.9],[42.7,0,0,0,0],[43.9,0,0,0,0],[45.1,0,0,0,0],[46.3,0,0,0,0],[47.5,0,0,0,0],[48.7,0.7,0.4,0.5,0.8],[49.9,3.5,1.9,2.3,3.6],[51.1,9,5.1,5.9,9.3],[52.3,16.1,9.4,10.6,16.6],[52.8,22,13.5,14.8,22.4],[52.9,25.3,16.7,17.6,25.4],[53,26.8,19,19.3,26.3],[53,27.4,20.7,20.6,26.6],[53,27.8,21.6,21.7,27.3],[52.9,27.9,21.6,22.5,28.3],[52.8,27.6,20.9,22.9,28.8],[52.4,27.1,20,22.8,28.2],[51.4,26.3,19.2,22.4,26.8],[50.2,25.7,18.7,21.9,25.5],[49,25.3,18.4,21.7,24.7],[47.8,25.2,18.2,21.5,24.5],[46.6,25.2,18,21.4,24.4],[45.4,25.2,17.7,21.1,24.4],[44.2,25.2,17.3,20.7,24.4],[43,24.6,16.4,19.5,23.7],[41.8,21.9,14,16.8,21],[40.6,16.4,10.1,12.2,15.6],[39.8,9.3,5.5,6.7,8.8],[41,3.6,2.1,2.6,3.4],[42.2,1.7,0.9,1.1,1.5],[43.1,4.5,2.1,2.4,3.7],[43.6,11.8,5.5,6.3,9.5],[43.7,21,9.8,11.2,16.8],[43.7,28.4,13.2,15.1,22.7],[43.7,32.2,14.9,17,25.7]];export const setSep=a=>SEP=a;const sep_=t=>{if(!SEP)return[50,20,20,20,20];const u=Math.min(SEP.length-1.001,Math.max(0,t*30)),i=u|0;return mix(SEP[i],SEP[i+1],u-i)};
const bend=(a,k,th=0)=>a.map((v,i)=>i<16?(i%4===3?v:v+k*[1,.9,.5][i%4]):v+(i===16?th:0));
export function pair(t,o=sep_(t)){const sep=o[0]/1000,c=C(t),[ro,no]=TILT(t),u=TURN(t)[0],s=SLIDE(t)[0],kl=CURL(t)[0],d=[-Math.cos(no*D),Math.sin(no*D),0] /* where both point */,e=rot([0,0,1],d,ro*D) /* from the right palm to the left one */,f=rot(d,e,u*D/2),g=rot(d,e,-u*D/2);
  const a=FR.map((v,i)=>i<16?(i%4===3?v:v+o[1+(i>>2)]*[1,1.05,.55][i%4]):v);
  return[{c:add(add(c,d,s*.5),e,sep/2),f,n:e.map(v=>-v),a:bend(FL,kl,s*160)},{c:add(add(c,d,-s*.5),e,-sep/2),f:g,n:e,a}]}
// ---- after that each hand goes its own way ----
const TURN0=spline([[0,0],[3.10,0],[3.70,56],[4.6,56]]); // the cross of the tap, degrees, clockwise from above
export const TURNED=t=>TURN0(t-LATE),FLOW=t=>FLOW0(t-LATE);
const FLOW0=t=>1-sm((t-3.18)/.46);                         // how much still comes out
const KN=[-.155,-.150,-.085];                                    // the cross on his right
const SHL={cup:[14,20,10,2, 15,22,11,0, 17,24,12,-2, 20,27,14,-4, 22,-14,18,18,34],lax:[17,22,13,2, 22,28,16,0, 28,33,19,0, 34,37,22,1, 0,-4,19,16,42]};
const SHR={open:[8,14,8,5, 9,15,8,0, 11,17,9,-4, 14,20,11,-9, 40,-16,14,20,24],grip:[45,62,37,3, 28.3,39.8,24,0, 25.8,36.2,22,-2, 45,62,37,-5, -5,3,30,38,33],lax:[17,22,13,2, 22,28,16,0, 28,33,19,0, 34,37,22,1, 0,-4,19,16,42]};
export const setGrip=a=>{if(a)SHR.grip=a};
// roll = degrees the palm has turned from down (0) over inward (90) to up (180); yaw = fingers to his left, nod = fingers up
const dir=(yaw,nod)=>{const a=yaw*D,b=nod*D;return[-Math.cos(a)*Math.cos(b),Math.sin(b),Math.sin(a)*Math.cos(b)]};
const face=(f,roll,g)=>{let n=un(add([0,-1,0],f,f[1]));return rot(n,f,-g*roll*D)};
// t, x,y,z, yaw,nod,roll, cup
const LF=spline([[2.02,.028,-.140,.026,-2,-36,134,0],[2.22,.050,-.136,.036,-8,-32,140,.2],[2.46,.080,-.118,.036,-12,-30,146,.6],[2.80,.088,-.110,.028,-13,-29,146,1],[3.15,.080,-.112,.022,-11,-28,150,1],[3.50,.080,-.112,.024,-13,-27,140,.8],[3.85,.078,-.114,.036,-12,-28,112,.3],[4.20,.080,-.114,.044,-10,-30,86,0],[4.6,.084,-.110,.050,-9,-32,74,0]]);
const Y0=48,GR=[.024,.036,-14]; // the hand on the cross: how far the palm is from its middle, how high, how steep
const RF=spline([[2.02,.030,-.100,-.026,4,-36,44,0],[2.34,.046,-.030,-.085,20,-22,12,.1],[2.68,-.055,-.028,-.118,36,-16,0,.3],[2.96,-.134,-.066,-.104,47,-14,0,.5]]);
const tw=t=>{const a=(Y0-TURN0(t)[0])*D,r=GR[0],u=sm((t-3.84)/.52),w=sm((t-4.12)/.5);return[KN[0]+r*Math.cos(a)+w*.045,KN[1]+GR[1]+u*.062,KN[2]-r*Math.sin(a)-w*.012]};
const lerpH=(p,q,k)=>({c:mix(p.c,q.c,k),f:un(mix(p.f,q.f,k)),n:un(mix(p.n,q.n,k)),a:mix(p.a,q.a,k)});
function left0(t){if(t<=END)return pair(t)[0];const[x,y,z,ya,no,ro,cu]=LF(t),f=dir(ya,no),h={c:[x,y,z],f,n:face(f,ro,1),a:mix(SHL.lax,SHL.cup,cu)};const k=sm((t-END)/.4);return k<1?lerpH(pair(END)[0],h,k):h}
const fly=t=>{const[x,y,z,ya,no,ro,cu]=RF(t),f=dir(ya,no);return{c:[x,y,z],f,n:face(f,ro,-1),a:mix(SHR.open,SHR.grip,cu*.4)}};
const onTap=t=>{const u=sm((t-4.12)/.4),f=dir(Y0-TURN0(t)[0],GR[2]+u*6);return{c:tw(t),f,n:face(f,0,-1),a:mix(SHR.grip,SHR.open,sm((t-3.92)/.34)*.5)}};
function right0(t){if(t<=END)return pair(t)[1];const h=t<2.90?fly(t):t<3.10?lerpH(fly(t),onTap(t),sm((t-2.90)/.20)):onTap(t),k=sm((t-END)/.34);if(k>=1)return h;const p=lerpH(pair(END)[1],h,k);/* off the other hand first, then away */p.c=add(p.c,p.n,-.016*Math.sin(Math.PI*k));return p}
// where the stream meets the first hand, metres below the mouth of the tap, 30 to the second (from bake.mjs); 0 = it goes past
export const HIT=[0.022,0.022,0.021,0.02,0.02,0.02,0.021,0.025,0.027,0.03,0.031,0.03,0.028,0.028,0.026,0.026,0.026,0.026,0.027,0.028,0.029,0.03,0.031,0.032,0.033,0.035,0.037,0.038,0.039,0.041,0.041,0.041,0.04,0.037,0.035,0.035,0.034,0.034,0.033,0.033,0.033,0.033,0.032,0.033,0.034,0.035,0.029,0.025,0.022,0.02,0.018,0.015,0.012,0.01,0.01,0.013,0.018,0.026,0.035,0.044,0.053,0.055,0.054,0.053,0.051,0.049,0.049,0.051,0.182,0.18,0.18,0.18,0.179,0.176,0.174,0.171,0.17,0.168,0.167,0.053,0.053,0.053,0.053,0.052,0.05,0.049,0.048,0.048,0.046,0.045,0.045,0.044,0.044,0.044,0.046,0.048,0.053,0.051,0.014,0,0.16,0.149,0.14,0.135,0,0,0,0,0.13,0.128,0.127,0.126,0.125,0.125,0.124,0.123,0.123,0.123,0.123,0.124,0.124,0.125,0.126,0.127,0.128,0.129,0.129,0.129,0.128,0.128,0.127,0.126,0.125,0.124,0.123,0.121,0.121,0.121,0.121,0.121,0.122,0.122,0.122,0.123,0.123,0.124,0.125,0.125,0.126,0.127,0.128,0.117,0.113,0.113,0.114,0.114,0.114,0.115,0.115,0.116,0.116,0.117,0.118,0.119,0.12,0.12,0.121,0.121,0.121,0.122,0.122];
export const hit=t=>{const u=Math.min(HIT.length-1.001,Math.max(0,t*30)),i=u|0,a=HIT[i],b=HIT[i+1];return a&&b?a+(b-a)*(u-i):a||b};
// ---- palm over back. The two finger sets come from tools/hands/lace.mjs (left over the right one, nothing in each other); x ahead of him becomes the way to the wall ----
const LR={c:[-.020,1.150,.360],f:[.28,.06,.96],n:[-.05,-.99,.10],a:[7,11,3,10.7, 7,11,3,3.6, 7,11,3,-3.6, 7,11,3,-10.7, 25,-10,18,18,30]},LL={c:[-.023,1.189,.381],f:[-.36,-.399,.844],n:[.263,-.911,-.318],a:[41,46,9,16.7, 36,46,9,10.8, 32,46,9,-7.2, 34,46,9,-17.3, 25,-10,18,18,30]};
// how far the left palm has slid toward his wrist (metres), how far it is off the hand, how steep both point down, how far they are rolled, where they are
const RUB=spline([[0,-.008],[.30,-.029],[.62,-.007],[.98,-.030],[1.28,-.010],[1.50,-.024]]),STEEP=spline([[0,-17],[.45,-23],[1.0,-18],[1.50,-25],[2.1,-37]]),ROLL=spline([[0,-4],[.40,5],[.85,-3],[1.30,6],[1.5,9],[2.1,20]]),MID=spline([[0,.030,-.132,.002],[.45,.022,-.126,-.004],[.95,.034,-.134,.004],[1.5,.026,-.126,.0],[2.1,.026,-.124,.0]]);
// how much straighter than in the lace the upper fingers are (degrees), one after the other, and from tools/hands/rub.mjs how far that palm must be off the hand, 30 to the second (mm)
/* every finger has its own bend, reach and time, the thumb strokes along the edge, and the hand underneath gives way a little */const SOFT=t=>[[28,5,9.4,0],[34,4,9.0,1.1],[37,4,8.5,1.9],[29,8,7.9,3.0]].map(([b,a,w,p])=>b+a*Math.sin(t*w-p)),TH=t=>7*Math.sin(t*9.4+.9)+3*Math.sin(t*5.1),UND=t=>[0,1,2,3].map(i=>[2.5,1.5,2.5,4.5][i]*Math.sin(t*[6.1,6.8,7.4,8.3][i]+i*1.7));let RISE=[14,14,13.8,13.1,11.9,10.8,8.8,5.5,3,1.8,1,0.3,-0.2,-0.7,-0.9,-0.9,-0.6,0.1,0.9,1.6,1.9,2,2,1.9,1.7,1.2,0.7,0,-0.6,-1,-1.1,-0.4,1.6,4.1,6,6.8,7,6.9,6.6,5.6,4.4,3.7,3.8,3.9,4,4,4];
const turnW=(v,no,ro)=>rot(rot([-v[2],v[1],v[0]],[1,0,0],ro*D),[0,0,1],no*-D),place=(h,t,slide,off)=>{const no=STEEP(t)[0],ro=ROLL(t)[0],m=MID(t),r=h.c.map((v,i)=>v-LR.c[i]),k=LR.f;/* along the back of the right hand, toward the wrist */const q=r.map((v,i)=>v-k[i]*slide+[.05,.99,-.10][i]*off),w=turnW(q,no,ro);return{c:m.map((v,i)=>v+w[i]),f:turnW(h.f,no,ro),n:turnW(h.n,no,ro),a:h.a}};
const rise=t=>{const u=Math.max(0,Math.min(RISE.length-1.001,t*30)),i=u|0;return(RISE[i]+((RISE[i+1]??RISE[i])-RISE[i])*(u-i))/1000};
export const over=(t,o=rise(t))=>{const w=SOFT(t),u=UND(t);return[{...place(LL,t,RUB(t)[0],o),a:LL.a.map((v,i)=>i<16&&i%4<2?v-w[i>>2]*(i%4?1:.6):i===17||i===18?v+TH(t)*(i===17?.6:1):v)},{...place(LR,t,0,0),a:LR.a.map((v,i)=>i<16&&i%4<2?v+u[i>>2]*(i%4?1:.5):i===17?v+3*Math.sin(t*6.6+2):v)}]};
// from the one hold into the other: the left hand comes off and goes round over the finger tips, the right one rolls over under it
const change=(t,i)=>{const u=(t-OVER)/(JOIN-OVER),A=over(t)[i],B=pair(t-LATE)[i],k=sm(i?u*1.12:(u-.10)/.90),b=Math.sin(Math.PI*Math.min(1,u*1.02));const p=lerpH(A,B,k);p.c=add(p.c,i?[.25,-.30,-.92]:[-.10,.80,.60],(i?.020:.055)*b);p.a=p.a.map((v,e)=>e<16&&e%4<2?v*(1-.35*b):v);return p};
export const left=t=>t<=OVER?over(t)[0]:t<JOIN?change(t,0):left0(t-LATE),right=t=>t<=OVER?over(t)[1]:t<JOIN?change(t,1):right0(t-LATE);
