// Limbs that bend like limbs: elbows and knees are hinges, the upper arm turns no further than a shoulder lets it, the collar bone rises with a lifted arm,
// and the elbow looks for the place where nothing is forced: not in the chest, not in the head, not under the ground. Used for baking (keys.js) and live (touch.js).
import {rest,basis,qm,qax,rot,IX,END,NB,BX,Rig,fixers} from './anim.js';
const cl=(x,a,b)=>x<a?a:x>b?b:x,R2=57.29578,sq=x=>x*x,SMAX=.848; // cos(32): 148 degrees is all an elbow or a knee has
let J=null;const bq=new Float64Array(12),iq=new Float64Array(12),P0=new Float64Array(12);
function init(){const n=(a,s)=>a.map(x=>IX[x+s]),f=s=>n(['upperarm_','lowerarm_','hand_','clavicle_'],s),l=s=>n(['thigh_','calf_','foot_'],s);J={A:[f('l'),f('r')],L:[l('l'),l('r')],S:[IX.pelvis,IX.spine_01,IX.spine_02,IX.spine_03]}}
// per rig: the turn that lays each limb bone along a direction with its hinge axis square to it, and the bone lengths
function lay0(g){if(!J)init();const T=g.T,G=rest.G,L={};const mk=(a,b,h)=>{const o=new Float64Array(8),j=a*4;rot(P0,0,G,j,T[b*3],T[b*3+1],T[b*3+2]);basis(o,0,P0[0],P0[1],P0[2],...h);const c=new Float64Array(5);qm(c,0,[-o[0],-o[1],-o[2],o[3]],0,G,j);c[4]=Math.hypot(T[b*3],T[b*3+1],T[b*3+2]);L[a]=c};
  for(const r of[0,1]){const[a,b,c]=J.A[r],[d,e,f]=J.L[r],h=[0,r?1:-1,0];mk(a,b,h);mk(b,c,h);mk(d,e,[1,0,0]);mk(e,f,[1,0,0])}return g.lay=L}
const layB=(g,j,ux,uy,uz,hx,hy,hz)=>{basis(bq,0,ux,uy,uz,hx,hy,hz);qm(bq,4,bq,0,g.lay[j],0);g.setG(j,bq,4)};
// chain a-b-c with the bend toward k: c reaches x,y,z. tip = world rotation of c (with weight tw) or null = it keeps the turn it has
export function hinge(g,a,b,c,tx,ty,tz,kx,ky,kz,tip,tw=1){const Y=g.lay||lay0(g),p=g.gp,q=g.gq,A=a*3,s=g.s,la=Y[a][4]*s,lb=Y[b][4]*s;let nx=tx-p[A],ny=ty-p[A+1],nz=tz-p[A+2],d=Math.sqrt(nx*nx+ny*ny+nz*nz)||1e-6;nx/=d;ny/=d;nz/=d;
  const e=kx*nx+ky*ny+kz*nz;kx-=nx*e;ky-=ny*e;kz-=nz*e;const kl=Math.sqrt(kx*kx+ky*ky+kz*kz)||1;kx/=kl;ky/=kl;kz/=kl;d=cl(d,Math.sqrt(la*la+lb*lb-2*la*lb*SMAX),(la+lb)*.9985);
  const ca=cl((la*la+d*d-lb*lb)/(2*la*d),-1,1),sa=Math.sqrt(1-ca*ca),hx=ky*nz-kz*ny,hy=kz*nx-kx*nz,hz=kx*ny-ky*nx,ux=nx*ca+kx*sa,uy=ny*ca+ky*sa,uz=nz*ca+kz*sa,fx=(nx*d-ux*la)/lb,fy=(ny*d-uy*la)/lb,fz=(nz*d-uz*la)/lb,o=c*4;
  let q0=q[o],q1=q[o+1],q2=q[o+2],q3=q[o+3];if(tip){let v=(q0*tip[0]+q1*tip[1]+q2*tip[2]+q3*tip[3])<0?-tw:tw;const m=1-tw;q0=q0*m+tip[0]*v;q1=q1*m+tip[1]*v;q2=q2*m+tip[2]*v;q3=q3*m+tip[3]*v;v=Math.sqrt(q0*q0+q1*q1+q2*q2+q3*q3)||1;q0/=v;q1/=v;q2/=v;q3/=v}
  layB(g,a,ux,uy,uz,hx,hy,hz);g.fk(b,b+1);layB(g,b,fx,fy,fz,hx,hy,hz);g.fk(b+1,c+1);bq[8]=q0;bq[9]=q1;bq[10]=q2;bq[11]=q3;g.setG(c,bq,8);g.fk(c+1,END[a])}
// ---- what the body measures (touch.js reads it from the mesh; this is a plain person in a coat). Torso: one ellipse per spine joint [half width, half depth, middle in z, from y, to y] ----
export const STD={tor:[[.185,.135,-.015,-.1,.1],[.17,.13,-.02,-.05,.09],[.175,.135,-.03,-.06,.09],[.185,.135,-.03,-.06,.12]],arm:.055,fore:.045,head:[0,.1,.01,.115],pc:.085,pt:.024,kr:.065};
const loc=new Float64Array(4),SQ=new Float64Array(16);
// the four spine joints as axes of the body (turn against the rest pose, inverted)
export function torsoFrames(g){if(!J)init();const G=rest.G,q=g.gq;for(let i=0;i<4;i++){const j=J.S[i]*4;iq[0]=-G[j];iq[1]=-G[j+1];iq[2]=-G[j+2];iq[3]=G[j+3];qm(iq,4,q,j,iq,0);SQ[i*4]=-iq[4];SQ[i*4+1]=-iq[5];SQ[i*4+2]=-iq[6];SQ[i*4+3]=iq[7]}}
// how deep a ball of radius r at x,y,z sits in the torso (metres, below 0 = free)
export function inTorso(g,M,x,y,z,r){let w=-1;for(let i=0;i<4;i++){const j=J.S[i]*3,T=M.tor[i];rot(loc,0,SQ,i*4,x-g.gp[j],y-g.gp[j+1],z-g.gp[j+2]);const Y=loc[1]/g.s;if(Y<T[3]-r||Y>T[4]+r)continue;const X=loc[0]/g.s,Z=loc[2]/g.s-T[2],q=Math.sqrt(X*X/(T[0]*T[0])+Z*Z/(T[1]*T[1]))||1e-3,h=Math.sqrt(X*X+Z*Z);let d=h*(1-1/q);if(i===3&&Y>.02)d+=(Y-.02)*.6;/* the shoulders slope */const o=Y>T[4]?Y-T[4]:Y<T[3]?T[3]-Y:0;if(o)d=Math.hypot(Math.max(0,d),o);if(r-d>w)w=r-d}return w}
// the price of one elbow position. u = upper arm, f = forearm, h = hinge axis, k = side of the elbow, a = shoulder; all world
let g0=null,M0=null,rt=0,gy=0,hd=null,fg=null,hasP=0;const PK=new Float64Array(3),PV=new Float64Array(3),T3=new Float64Array(12),KS=[.5,.72,1],KF=[.35,.7],KH=[0,.35,.7];
export const why=new Float64Array(8);
function cost(ux,uy,uz,fx,fy,fz,hx,hy,hz,kx,ky,kz,ax,ay,az,la,lb){let c=0;const s=g0.s,m=rt?-1:1;
  // in the axes of the chest; the right side is read in a mirror
  rot(T3,0,SQ,12,ux,uy,uz);rot(T3,3,SQ,12,hx,hy,hz);const X=T3[0]*m,Y=T3[1],Z=T3[2],h0=T3[3],h1=T3[4]*m,h2=T3[5]*m;
  {// turn of the upper arm about itself against the way it hangs: + inward. 90 in and 80 out are the ends
    const e=-.7071*(X+Y);let nx=-.7071-X*e,ny=-.7071-Y*e,nz=-Z*e;const l=Math.sqrt(nx*nx+ny*ny+nz*nz)||1e-6;nx/=l;ny/=l;nz/=l;const co=h0*nx+h1*ny+h2*nz,si=(ny*h2-nz*h1)*X+(nz*h0-nx*h2)*Y+(nx*h1-ny*h0)*Z,t=Math.atan2(si,co)*R2;why[0]=t;const o=t>0?t-62:-t-52;if(o>0)c+=sq(o/14)}
  if(Z<-.6)c+=sq((-.6-Z)/.1);if(X<-.45)c+=sq((-.45-X)/.1); // behind the back and across the chest
  let w=-1;for(const k of KS){const t=k*la;w=Math.max(w,inTorso(g0,M0,ax+ux*t,ay+uy*t,az+uz*t,k>.8?.042:M0.arm))}const ex=ax+ux*la,ey=ay+uy*la,ez=az+uz*la;why[1]=w;if(w>.003)c+=sq((w-.003)/.01);let v=-1;for(const k of KF){const t=k*lb;v=Math.max(v,inTorso(g0,M0,ex+fx*t,ey+fy*t,ez+fz*t,M0.fore))}why[2]=v;if(v>.003)c+=sq((v-.003)/.02);
  if(hd)for(const k of KH){const t=k*lb,d=Math.hypot(ex+fx*t-hd[0],ey+fy*t-hd[1],ez+fz*t-hd[2]),p=hd[3]+M0.fore-.008-d;if(p>0)c+=sq(p/.02)}
  {const lo=gy+.05*s-ey;if(lo>0)c+=sq(lo/.012)}
  if(fg){// the wrist: bend, and roll of the palm against the elbow's hinge (0 = thumb up)
    const b=Math.acos(cl(fx*fg[0]+fy*fg[1]+fz*fg[2],-1,1))*R2;why[3]=b;if(b>28)c+=sq((b-28)/20);/* read from the line across the knuckles, which a bent wrist does not turn */const c0=fg[1]*fg[5]-fg[2]*fg[4],c1=fg[2]*fg[3]-fg[0]*fg[5],c2=fg[0]*fg[4]-fg[1]*fg[3],pd=c0*fx+c1*fy+c2*fz,n0=c0-pd*fx,n1=c1-pd*fy,n2=c2-pd*fz,H0=(fy*hz-fz*hy)*m,H1=(fz*hx-fx*hz)*m,H2=(fx*hy-fy*hx)*m,r=Math.atan2((H1*n2-H2*n1)*fx+(H2*n0-H0*n2)*fy+(H0*n1-H1*n0)*fz,n0*H0+n1*H1+n2*H2)*R2;why[4]=r;const o=Math.abs(r)-60;if(o>0&&n0*n0+n1*n1+n2*n2>.12)c+=sq(o/20)}
  c+=(1-(kx*PK[0]+ky*PK[1]+kz*PK[2]))*.55;if(hasP)c+=(1-(kx*PV[0]+ky*PV[1]+kz*PV[2]))*.5;return c}
const H4=new Float64Array(4),FG=new Float64Array(6);let lastA=0;
// the whole arm to x,y,z. o = {q: hand rotation or null, f, n: fingers and palm (world, for the wrist), pole: wanted elbow side (world), prev: Float64Array(4) kept between frames, w: weight, ground: height of the floor, hk: 0 = the head may be touched by the arm, cl: extra lift of the collar bone, M: measures}
export function arm(g,right,x,y,z,o){const Y=g.lay||lay0(g),[a,b,c,cv]=J.A[right],p=g.gp,s=g.s,la=Y[a][4]*s,lb=Y[b][4]*s,w=o.w??1,M=o.M||STD,G=rest.G;torsoFrames(g);g0=g;M0=M;rt=right;gy=o.ground??-99;fg=null;
  if(w<1){const C=c*3;x=p[C]+(x-p[C])*w;y=p[C+1]+(y-p[C+1])*w;z=p[C+2]+(z-p[C+2])*w}
  if(o.f&&w>.5){let l=Math.hypot(o.f[0],o.f[1],o.f[2])||1;for(let i=0;i<3;i++)FG[i]=o.f[i]/l;l=Math.hypot(o.n[0],o.n[1],o.n[2])||1;for(let i=0;i<3;i++)FG[3+i]=o.n[i]/l;fg=FG}
  hd=null;if(o.hk!==0){const h=IX.Head,i=h*4;iq[0]=-G[i];iq[1]=-G[i+1];iq[2]=-G[i+2];iq[3]=G[i+3];qm(iq,4,g.gq,i,iq,0);rot(H4,0,iq,4,M.head[0]*s,M.head[1]*s,M.head[2]*s);H4[0]+=p[h*3];H4[1]+=p[h*3+1];H4[2]+=p[h*3+2];H4[3]=M.head[3]*s*(o.hk??.85);hd=H4}
  let k0=0,k1=0,k2=0;for(let it=0;it<2;it++){const A=a*3,ax=p[A],ay=p[A+1],az=p[A+2];let nx=x-ax,ny=y-ay,nz=z-az,d=Math.sqrt(nx*nx+ny*ny+nz*nz)||1e-6;nx/=d;ny/=d;nz/=d;d=cl(d,Math.sqrt(la*la+lb*lb-2*la*lb*SMAX),(la+lb)*.9985);const ca=cl((la*la+d*d-lb*lb)/(2*la*d),-1,1),sa=Math.sqrt(1-ca*ca);
    let u0=o.pole[0],u1=o.pole[1],u2=o.pole[2],e=u0*nx+u1*ny+u2*nz;u0-=nx*e;u1-=ny*e;u2-=nz*e;let l=Math.sqrt(u0*u0+u1*u1+u2*u2);if(l<.05){u0=ny*nx;u1=ny*ny-1;u2=ny*nz;l=Math.sqrt(u0*u0+u1*u1+u2*u2)||1}u0/=l;u1/=l;u2/=l;const v0=ny*u2-nz*u1,v1=nz*u0-nx*u2,v2=nx*u1-ny*u0;PK[0]=u0;PK[1]=u1;PK[2]=u2;
    hasP=0;const V=o.prev;if(V&&V[3]){rot(T3,0,g.rq,0,V[0],V[1],V[2]);const e=T3[0]*nx+T3[1]*ny+T3[2]*nz,q0=T3[0]-nx*e,q1=T3[1]-ny*e,q2=T3[2]-nz*e,l=Math.sqrt(q0*q0+q1*q1+q2*q2);if(l>.2){PV[0]=q0/l;PV[1]=q1/l;PV[2]=q2/l;hasP=1}}
    const at=t=>{const cs=Math.cos(t),sn=Math.sin(t),kx=u0*cs+v0*sn,ky=u1*cs+v1*sn,kz=u2*cs+v2*sn,ux=nx*ca+kx*sa,uy=ny*ca+ky*sa,uz=nz*ca+kz*sa;return cost(ux,uy,uz,(nx*d-ux*la)/lb,(ny*d-uy*la)/lb,(nz*d-uz*la)/lb,ky*nz-kz*ny,kz*nx-kx*nz,kx*ny-ky*nx,kx,ky,kz,ax,ay,az,la,lb)};
    let best=1e9,ba=0;if(it){ba=lastA;best=at(ba)}else for(let i=0;i<14;i++){const t=(i-6)*Math.PI/7,c=at(t);if(c<best){best=c;ba=t}}for(let h=it?.1:.22;h>.012;h*=.5){const l1=at(ba-h),l2=at(ba+h);if(l1<best&&l1<=l2){best=l1;ba-=h}else if(l2<best){best=l2;ba+=h}}
    lastA=ba;why[5]=best;const cs=Math.cos(ba),sn=Math.sin(ba);k0=u0*cs+v0*sn;k1=u1*cs+v1*sn;k2=u2*cs+v2*sn;if(it)break;
    // the collar bone goes along: up as the arm rises past 45 degrees, forward as it reaches ahead or across
    rot(T3,0,SQ,12,nx*ca+k0*sa,ny*ca+k1*sa,nz*ca+k2*sa);const el=Math.acos(cl(-T3[1],-1,1))*R2,sg=right?-1:1,up=cl((el-45)*.3,0,28)/R2+(o.cl||0),fw=cl(T3[2]*14+Math.max(0,-T3[0]*sg)*14,-10,20)/R2,C4=cv*4,S3=IX.spine_03*4;
    iq[0]=-G[S3];iq[1]=-G[S3+1];iq[2]=-G[S3+2];iq[3]=G[S3+3];qm(iq,4,g.gq,S3,iq,0);qax(iq,0,0,0,1,up*sg);qm(bq,8,iq,4,iq,0);qax(iq,0,0,1,0,-fw*sg);qm(bq,4,bq,8,iq,0);qm(bq,8,bq,4,G,C4);g.setG(cv,bq,8,w);g.fk(cv+1,END[cv])}
  if(o.prev){iq[0]=-g.rq[0];iq[1]=-g.rq[1];iq[2]=-g.rq[2];iq[3]=g.rq[3];rot(o.prev,0,iq,0,k0,k1,k2);o.prev[3]=1} // remembered in the axes of the person
  hinge(g,a,b,c,x,y,z,k0,k1,k2,o.q||null,w)}
// ---- a leg: ankle to x,y,z, knee toward k ----
export function leg(g,right,x,y,z,kx,ky,kz,tip,w=1){if(!J)init();const[a,b,c]=J.L[right],p=g.gp,C=c*3;if(w<1){x=p[C]+(x-p[C])*w;y=p[C+1]+(y-p[C+1])*w;z=p[C+2]+(z-p[C+2])*w}hinge(g,a,b,c,x,y,z,kx,ky,kz,tip,w)}
// which way the knee must point so that it lies on the ground at height y (both bones keep their length). k = the side it would like, is written over. Returns how far the leg falls short: > 1 = the hips are too high
export const kneeOut=new Float64Array(1);
export function kneeDown(g,right,x,y,z,yk,k){if(!J)init();const Y=g.lay||lay0(g),[a,b]=J.L[right],p=g.gp,A=a*3,s=g.s,la=Y[a][4]*s,lb=Y[b][4]*s;let nx=x-p[A],ny=y-p[A+1],nz=z-p[A+2],d=Math.sqrt(nx*nx+ny*ny+nz*nz)||1e-6;nx/=d;ny/=d;nz/=d;d=cl(d,Math.sqrt(la*la+lb*lb-2*la*lb*SMAX),(la+lb)*.9985);const c=(la*la+d*d-lb*lb)/(2*d),rho=Math.sqrt(Math.max(1e-6,la*la-c*c)),h=Math.sqrt(1-ny*ny);if(h<.05)return 1;
  // u = straight down in the plane of the knee's circle, v = level
  const u0=ny*nx/h,u1=(ny*ny-1)/h,u2=ny*nz/h,v0=ny*u2-nz*u1,v2=nx*u1-ny*u0,q=(yk-p[A+1]-ny*c)/(rho*u1),cs=cl(q,-1,1),sn=Math.sqrt(1-cs*cs)*(k[0]*v0+k[2]*v2<0?-1:1);k[0]=u0*cs+v0*sn;k[1]=u1*cs;k[2]=u2*cs+v2*sn;kneeOut[0]=h*rho;return q}
// ---- the same limits for the checker: degrees and metres of one limb as it stands. off = how far the joint bends away from its hinge ----
const dirs=(g,i,j)=>{const p=g.gp,x=p[j*3]-p[i*3],y=p[j*3+1]-p[i*3+1],z=p[j*3+2]-p[i*3+2],l=Math.hypot(x,y,z);return[x/l,y/l,z/l,l]},axis=(g,j,v)=>{const G=rest.G,o=j*4;iq[0]=-G[o];iq[1]=-G[o+1];iq[2]=-G[o+2];iq[3]=G[o+3];qm(iq,4,g.gq,o,iq,0);const r=[0,0,0];rot(r,0,iq,4,...v);return r},cr=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dt=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const joint=(u,f,h)=>{const fl=Math.acos(cl(dt(u,f),-1,1))*R2,x=cr(u,f),l=Math.hypot(...x)||1,al=dt(x,h)/l;return{flex:fl*(al<0?-1:1),off:fl>12?Math.acos(cl(al,-1,1))*R2:0}};
export function armFacts(g,right,M=STD){if(!J)init();torsoFrames(g);g0=g;M0=M;rt=right;fg=null;hd=null;gy=-99;hasP=0;PK.fill(0);const[a,b,c]=J.A[right],p=g.gp,sg=right?1:-1,u=dirs(g,a,b),f=dirs(g,b,c),h=axis(g,a,[0,sg,0]),r=joint(u,f,h);cost(u[0],u[1],u[2],f[0],f[1],f[2],h[0],h[1],h[2],0,0,0,p[a*3],p[a*3+1],p[a*3+2],u[3],f[3]);
  const hf=axis(g,c,[-sg,0,0]),hp=axis(g,c,[0,-1,0]),fn=axis(g,b,[0,-1,0]),bend=Math.acos(cl(dt(hf,f),-1,1))*R2;
  return{...r,twist:why[0],chest:why[1],fore:why[2],bend,roll:(()=>{const a=cr(f,fn),b=cr(hf,hp);return Math.atan2(dt(cr(a,b),f),dt(a,b)-dt(a,f)*dt(b,f))*R2})()}}
export function legFacts(g,right){if(!J)init();const[a,b,c]=J.L[right];return joint(dirs(g,a,b),dirs(g,b,c),axis(g,a,[1,0,0]))}

// captured arms whose elbow bends beside its hinge: wrist, elbow point and hand stay, the two bones turn about their length until the hinge is right
let hgR=null;const h4=new Float64Array(4),hs=new Float64Array(12);
export function rehinge(c){if(!J)init();hgR??=new Rig();const g=hgR,p=g.gp;g.rq[3]=1;for(let f=0;f<c.F;f++){const o=f*NB*4;for(let j=0;j<NB;j++)for(let e=0;e<4;e++)g.lq[BX[j]*4+e]=c.b[o+j*4+e]/32767;g.pp.set([c.p[f*3],c.p[f*3+1],c.p[f*3+2]]);g.has.fill(0);g.fk();
    for(const right of[0,1]){const[a,b,h]=J.A[right],A=a*3,B=b*3,C=h*3,fl=armFacts(g,right).flex,w=cl((fl-8)/16,0,1);if(w<=0)continue;[a,b,h].forEach((j,i)=>{for(let e=0;e<4;e++)hs[i*4+e]=g.lq[j*4+e]});for(let e=0;e<4;e++)h4[e]=g.gq[h*4+e];
      hinge(g,a,b,h,p[C],p[C+1],p[C+2],p[B]-(p[A]+p[C])/2,p[B+1]-(p[A+1]+p[C+1])/2,p[B+2]-(p[A+2]+p[C+2])/2,h4,1);
      [a,b,h].forEach((j,i)=>{let d=0,l=0;for(let e=0;e<4;e++)d+=hs[i*4+e]*g.lq[j*4+e];const v=new Float64Array(4);for(let e=0;e<4;e++){v[e]=hs[i*4+e]*(1-w)+g.lq[j*4+e]*(d<0?-w:w);l+=v[e]*v[e]}l=Math.sqrt(l);const k=BXI(j);for(let e=0;e<4;e++)c.b[o+k*4+e]=Math.round(v[e]/l*32767)})}}}
const BXI=j=>{for(let i=0;i<NB;i++)if(BX[i]===j)return i;return 0};
for(const n of['Interact','Fixing_Kneeling','Roll','i_folded','i_pockets','i_hips','w_throw','torch_hold','torch_signal','cold_hands'])fixers.set(n,rehinge);
