// The country roads: gravel under packed snow, two wheel tracks, the ridge the plough leaves, and mouths where one road runs into the next.
// Every point of the surface knows how far it is from the middle of its own road and of every other one. Where two roads are close, both draw the same
// trodden snow and neither draws a bank, so that they run into each other without a seam. Along them: plough markers, signs at the forks, culverts, timber.
import {rng,noise2,clamp,lerp,smooth} from '../core/util.js';import * as L from './layout.js';import {place} from './props.js';import {printQuad,ART} from './print.js';import {BUCKET,KEYS,surf as skin} from './materials.js';import * as THREE from 'three';import {At} from './harbour.js';import {G} from '../core/game.js';
const by=v=>v<=0?0:v>=1?255:v*255,HC=24;
// lateral points of the near and the plain far surface
const OFF=[-7.4,-6.5,-5.7,-5.0,-4.3,-3.5,-2.75,-2.1,-1.55,-1.0,-.45,.45,1.0,1.55,2.1,2.75,3.5,4.3,5.0,5.7,6.5,7.4],WIDE=[-6.6,-4.6,-2,2,4.6,6.6];
const TRACK=1.62;                                                  // the wheels run this far from the middle, on both sides
export function hillRoads(K,KL,F){const P=L.roadPaths(),SEG=new Map(),R=rng(2207),key=(x,z)=>Math.floor(x/HC)+','+Math.floor(z/HC),hy=L.heightAt;
  P.forEach((p,r)=>{for(let i=0;i<p.length-1;i++){const s=[p[i][0],p[i][1],p[i+1][0],p[i+1][1],r],n=Math.ceil(Math.hypot(s[2]-s[0],s[3]-s[1])/6)+1,seen=new Set();for(let q=0;q<=n;q++){const k=key(lerp(s[0],s[2],q/n),lerp(s[1],s[3],q/n));if(!seen.has(k)){seen.add(k);(SEG.get(k)||SEG.set(k,[]).get(k)).push(s)}}}});
  // distance to the middle of the nearest other road, and which one it is
  const O={d:99,r:-1},other=(x,z,r)=>{O.d=99;O.r=-1;const a=Math.floor(x/HC),b=Math.floor(z/HC);for(let j=-1;j<2;j++)for(let i=-1;i<2;i++){const l=SEG.get((a+i)+','+(b+j));if(l)for(const s of l){if(s[4]===r)continue;const dx=s[2]-s[0],dz=s[3]-s[1],t=clamp(((x-s[0])*dx+(z-s[1])*dz)/(dx*dx+dz*dz),0,1),d=Math.hypot(x-s[0]-dx*t,z-s[1]-dz*t);if(d<O.d){O.d=d;O.r=s[4]}}}return O.d};
  // how far outside the streets of the town: 0 on the ring road and inside
  const town=(x,z)=>z>L.SEA?99:Math.hypot(Math.max(Math.abs(x)-426.5,0),Math.max(-z-426.5,0)),beck=(x,z)=>Math.abs(x-L.BECK.x)<6&&Math.abs(z-L.BECK.z)<11.4;
  // the surface at a point that lies f metres beside the middle of road r, u metres from its loose end
  const S={y:0,cov:0,wet:0,tr:0,dirt:0},surf=(x,z,f,r,end)=>{const a=Math.abs(f),d=other(x,z,r),t=town(x,z),n=noise2(x*.13+3,z*.13),n2=noise2(x*.55,z*.55+7),n3=noise2(x*1.7+1,z*1.7);
    // the corner between two roads is rounded off by everybody who cuts it
    const near=Math.min(d,t+1.5),ju=1-smooth(2.0,5.2,Math.max(0,a-3.4)+Math.max(0,near-3.4)),tw=1-smooth(2,16,t),fil=Math.max(ju,tw*(1-smooth(4.6,7.2,a))*.9),edge=3.95+(n-.5)*.9,rut=Math.min(1,Math.abs(a-TRACK+(n2-.5)*.22)/.62),worn=1-smooth(.15,1,rut),bank=smooth(edge,edge+1.05,a)*(1-smooth(edge+1.5,7.3,a))*(1-ju)*(1-tw),in2=1-smooth(edge-.5,edge+.7,a);
    let cov=lerp(.86+.2*(n-.5),.16+.34*n2,worn*(.55+.45*n));cov=lerp(1.06,cov,Math.max(in2,0));cov=lerp(cov,.44+.34*(n2-.5)+.22*(n-.5),fil);cov=lerp(cov,1.04,end*(.4+.6*smooth(1,3,a)));
    S.y=.075+(in2*(1-fil)*(.035*(1-a/4)-.045*worn))+bank*(.30+.34*n+.10*n3)*(1-.75*end)-smooth(6.2,7.4,a)*(1-fil)*.16-(t<.2?.16:0)-(n3-.5)*.012;S.cov=cov;S.wet=.24+.36*worn*(1-fil)+.2*fil;S.tr=in2*.75+fil*.3;S.dirt=.16+.42*worn+.38*fil*n2;return S};
  P.forEach((p,r)=>{
    // points every two metres or so
    const pts=[];for(let i=0;i<p.length-1;i++){const n=Math.max(1,Math.round(Math.hypot(p[i+1][0]-p[i][0],p[i+1][1]-p[i][1])/2.1));for(let k=0;k<n;k++)pts.push([lerp(p[i][0],p[i+1][0],k/n),lerp(p[i][1],p[i+1][1],k/n)])}pts.push([p.at(-1)[0],p.at(-1)[1]]);
    const N=pts.length,loose=[0,1].map(e=>{const q=e?pts[N-1]:pts[0];return other(q[0],q[1],r)>9&&town(q[0],q[1])>12}),nrm=i=>{const a=pts[Math.max(0,i-2)],b=pts[Math.min(N-1,i+2)],dx=b[0]-a[0],dz=b[1]-a[1],q=Math.hypot(dx,dz)||1;return[-dz/q,dx/q]};
    const row=(i,off)=>{const q=pts[i],[nx,nz]=nrm(i),h=hy(q[0],q[1])-.35,e=Math.max(loose[0]?smooth(14,2,i*2.1):0,loose[1]?smooth(14,2,(N-1-i)*2.1):0);return off.map(f=>{const x=q[0]+nx*f,z=q[1]+nz*f;surf(x,z,f,r,e);return{x,z,f,y:Math.max(hy(x,z),h)+S.y,cov:S.cov,wet:S.wet,tr:S.tr,dirt:S.dirt,o:O.d,or:O.r}})};
    const strip=(kit,off,step)=>{const C=off.length,rows=[];for(let i=0;i<N;i+=step)rows.push(row(i,off));if((N-1)%step)rows.push(row(N-1,off));const id=i=>Math.min(N-1,i*step);
      for(let i=0;i<rows.length-1;i++){const a=pts[id(i)],b=pts[id(i+1)];if(beck(a[0],(a[1]+b[1])/2))continue;kit.at((a[0]+b[0])/2,(a[1]+b[1])/2);const o=kit._('groundO'),s=o.v;o.need(C*2,(C-1)*6);
        for(const t of[0,1])for(let c=0;c<C;c++){const q=rows[i+t][c],l=rows[i+t][Math.max(0,c-1)],g=rows[i+t][Math.min(C-1,c+1)],d=rows[Math.max(0,i+t-1)][c],u=rows[Math.min(rows.length-1,i+t+1)][c],v=o.v++,w=v*4;let ax=g.x-l.x,ay=g.y-l.y,az=g.z-l.z,bx=u.x-d.x,by_=u.y-d.y,bz=u.z-d.z,nx=ay*bz-az*by_,ny=az*bx-ax*bz,nz=ax*by_-ay*bx;const m=Math.hypot(nx,ny,nz)||1,k=ny<0?-1/m:1/m;
          o.p[v*3]=q.x;o.p[v*3+1]=q.y;o.p[v*3+2]=q.z;o.n[w]=nx*k*127;o.n[w+1]=ny*k*127;o.n[w+2]=nz*k*127;o.t[w]=255;o.t[w+3]=255;o.x[w]=by(q.cov);o.x[w+1]=by(q.wet);o.x[w+2]=by(q.tr);o.x[w+3]=by(q.dirt)}
        let k=o.k;for(let c=0;c<C-1;c++){const q=[rows[i][c],rows[i][c+1],rows[i+1][c],rows[i+1][c+1]];
          // what lies well inside the other road is drawn by that road alone; under the streets of the town nothing is drawn
          if(q.every(v=>v.or>=0&&v.o<3.1&&(v.or<r))||q.every(v=>town(v.x,v.z)<=0))continue;const A=s+c,B=A+1,T=A+C,U=T+1;o.i.set([A,B,U,A,U,T],k);k+=6}o.k=k}
      if(step===1)for(let i=0;i<rows.length-1;i++)for(const c of rows[i].keys())for(let g=0;g<1;g+=.5){const q=rows[i][c],u=rows[i+1][c];L.stampHill(lerp(q.x,u.x,g),lerp(q.y,u.y,g),lerp(q.z,u.z,g))}};
    strip(K,OFF,1);if(KL)strip(KL,WIDE,5);
    // ---- what stands beside it ----
    const free=(x,z,m)=>{const[d]=L.roadNear(x,z);return d>m&&town(x,z)>6&&!beck(x,z)&&!L.inSub(x,z)&&!L.PADS.some(q=>Math.hypot(q[0]-x,q[1]-z)<q[2]+2)&&hy(x,z)>-1};
    for(let i=6,k=0;i<N-6;i+=14,k++){const[nx,nz]=nrm(i),q=pts[i];if(L.inSub(q[0],q[1]))continue;for(const e of[1,-1]){const x=q[0]+nx*e*5.55,z=q[1]+nz*e*5.55;if(!free(x,z,5.2))continue;const y=hy(x,z),t=(R()-.5)*.22,t2=(R()-.5)*.22;F.at(x,z);
        // a plough marker: a cane with an orange head and a strip that throws the light back
        F.paint(0x9a7a4a);F.rod('woodP',[x,y-.2,z],[x+t,y+1.35,z+t2],.017,5);F.paint(0xc8562a);F.rod('white',[x+t*.72,y+.97,z+t2*.72],[x+t*1.02,y+1.38,z+t2*1.02],.024,6);F.paint(0xe9ece8);F.rod('white',[x+t*.84,y+1.13,z+t2*.84],[x+t*.90,y+1.21,z+t2*.90],.0275,6);F.paint(null)}
      // reeds, brush and stones in the ditch
      for(let g=0;g<5;g++){const j=clamp(i+(R()*14|0),0,N-1),e=R()<.5?-1:1,[mx,mz]=nrm(j),f=(6.3+R()*3.2)*e,x=pts[j][0]+mx*f,z=pts[j][1]+mz*f;if(!free(x,z,5.9))continue;const w=R();place(w<.42?'grass_b':w<.64?'grass_a':w<.86?'shrub_a':'reed_a',x,hy(x,z)-.06,z,R()*6,.6+R()*.55)}
      if(R()<.22){const e=R()<.5?-1:1,f=(6.4+R()*2)*e,x=q[0]+nx*f,z=q[1]+nz*f;if(free(x,z,6)){F.at(x,z);const s=.35+R()*.5;F.blob('stone',x,hy(x,z)-.1,z,s,s*.7,s*.9,k,8,.35);F.blob('snowg',x,hy(x,z)+s*.42,z,s*.78,s*.3,s*.7,k+1,8)}}}
    // timber stacked for the winter, and a culvert here and there
    for(let i=30+(R()*20|0);i<N-24;i+=110+(R()*70|0)){const e=R()<.5?-1:1,[nx,nz]=nrm(i),q=pts[i],x=q[0]+nx*e*10.2,z=q[1]+nz*e*10.2,yaw=Math.atan2(pts[i+1][0]-q[0],pts[i+1][1]-q[1]);if(!free(x,z,8.6)||!free(x+Math.sin(yaw)*4,z+Math.cos(yaw)*4,8.4)||!free(x-Math.sin(yaw)*4,z-Math.cos(yaw)*4,8.4))continue;const y=Math.min(...[-3,0,3].map(s=>hy(x+Math.sin(yaw)*s,z+Math.cos(yaw)*s)));if(Math.max(...[-3,0,3].map(s=>hy(x+Math.sin(yaw)*s,z+Math.cos(yaw)*s)))-y>1.3)continue;
      K.at(x,z);F.at(x,z);const v=new At(x,y,z,yaw),r0=.21;for(const b of[-1.9,1.9])v.box(K,'woodP',0,.08,b,3.2,.18,.2,2,'');for(let l=0;l<4;l++)for(let c=0;c<7-l;c++){const a=(c-(6-l)/2)*r0*2.04,yy=.38+l*r0*1.76,len=5.1+R()*.7,off=(R()-.5)*.45,s=r0*(.86+R()*.24);const A=v.p(a,yy,-len/2+off),B=v.p(a,yy,len/2+off);K.rod('barkP',A,B,s,9);for(const w of[A,B]){const d=w===A?-1:1;F.cyl('woodL',w[0],w[1],w[2],s*.97,s*.97,.02,12,{axis:[Math.sin(yaw)*d,0,Math.cos(yaw)*d]})}}
      for(let c=0;c<4;c++)v.blob(F,'snowg',(c-1.5)*.42,.38+3*r0*1.76+.16,(R()-.5)*.6,.3,.13,2.3,c,10);for(const a of[-1.62,1.62])for(const b of[-1.9,1.9])v.rod(K,'woodP',[a,-.2,b],[a*1.04,1.35,b],.045,5);v.col(0,.8,0,3,1.7,5.4,'wood');for(let c=0;c<5;c++)F.blob('woodL',x+(R()-.5)*4,y+.02,z+(R()-.5)*7,.28+R()*.3,.03,.2+R()*.2,c,7)}});
}
// signs where roads meet: at = the fork, to = [what, towards x, z]
export const FORKS=[
  {x:60,z:-600,s:[7.6,8.4],to:[['Flygfältet',210,-640],['Björkhagen',210,-640],['Radiomasten',40,-700]]},{x:0,z:-520,s:[7.5,-8],to:[['Skogsgården',-160,-560],['Varnholm',0,-420],['Flygfältet',60,-600]]},
  {x:520,z:-110,s:[-7,8.5],to:[['Stenbrottet',640,-70],['Kronofängelset',590,-220],['Varnholm',420,-84]]},{x:-540,z:20,s:[8,8],to:[['Varnholm',-420,0],['Koloniområdet',-556,60],['Jaktstugan',-660,-60]]},
  {x:-660,z:-60,s:[8.5,-7],to:[['Jaktstugan',-740,-180],['Stugorna',-700,60],['Varnholm',-540,20]]},{x:-470,z:-545,s:[-8,9],to:[['Skogsgården',-330,-600],['Jaktstugan',-548,-520]]},{x:520,z:-560,s:[8.5,8],to:[['Björkhagen',380,-620],['Kronofängelset',596,-552]]},{x:590,z:-220,s:[-9,7],to:[['Varnholm',520,-110],['Kronofängelset',600,-320],['Flygfältet',650,-240]]}];
// the names on them, blue plates with a white rim, one row each
function plates(){if(BUCKET.forks)return;const n=[...new Set(FORKS.flatMap(f=>f.to.map(t=>t[0])))],c=document.createElement('canvas');c.width=512;c.height=1024;const x=c.getContext('2d'),H=92;x.fillStyle='#1f4468';x.fillRect(0,0,512,1024);n.forEach((t,i)=>{const y=i*H;x.strokeStyle='#e6eaea';x.lineWidth=5;x.strokeRect(8,y+8,496,H-16);x.font='600 58px "Barlow Condensed","Avenir Next Condensed","Arial Narrow",system-ui,sans-serif';x.fillStyle='#eef1f1';x.textAlign='center';x.textBaseline='middle';x.fillText(t,256,y+H*.54,450);
    // weather: rust at the screws, a few chips
    for(const a of[60,452]){x.fillStyle='rgba(96,58,36,.75)';x.beginPath();x.arc(a,y+17,4,0,7);x.fill();x.fillStyle='rgba(96,58,36,.25)';x.fillRect(a-2,y+18,3,16+(i*7)%18)}ART['fk:'+t]=[4/512,1-(y+H-3)/1024,508/512,1-(y+3)/1024]});
  const t=new THREE.CanvasTexture(c);t.userData.once=true;t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;BUCKET.forks=skin('forks',{map:t},false);KEYS.forks={m:'forks',c:[1,1,1],r:.5*255,me:0,e:0}}
export function forkSigns(K,F){plates();for(const f of FORKS){let bx=f.x+f.s[0],bz=f.z+f.s[1];for(let q=0;q<14&&L.roadNear(bx,bz)[0]<6.4;q++){bx+=Math.sign(f.s[0])*.6;bz+=Math.sign(f.s[1])*.6}const y=L.heightAt(bx,bz);K.at(bx,bz);F.at(bx,bz);K.cyl('iron',bx,y-.4,bz,.048,.044,3.35,8);F.cyl('iron',bx,y+2.95,bz,.052,.03,.05,8);F.blob('snowg',bx,y+2.99,bz,.07,.06,.07,3,6);F.blob('snowg',bx,y-.02,bz,.5,.2,.45,2,8);
    f.to.forEach(([t,tx,tz],i)=>{const d=Math.hypot(tx-f.x,tz-f.z),ux=(tx-f.x)/d,uz=(tz-f.z)/d,w=1.5,h=.27,cy=y+2.76-i*.33,cx=bx+ux*w*.46,cz=bz+uz*w*.46,yaw=Math.atan2(-uz,ux),v=new At(cx,cy,cz,yaw);K.paint(0xd9dcd9);v.bb(K,'white',0,0,0,w,h,.028,{b:.008,skip:''});K.paint(null);
      // both faces read towards the end that points the way
      printQuad(F,'fk:'+t,cx,cy,cz,w-.02,h-.02,[-uz,ux],{off:.017,key:'forks'});printQuad(F,'fk:'+t,cx,cy,cz,w-.02,h-.02,[uz,-ux],{off:.017,key:'forks'});F.blob('snowg',cx,cy+h/2+.015,cz,w*(Math.abs(ux)>.7?.4:.12),.03,w*(Math.abs(ux)>.7?.05:.35),i,8)});G.phys.box(bx,y+1.4,bz,.07,1.5,.07,0,{mat:'metal'})}}
