// St. Birgitta: brick Gothic. Pointed windows with coloured glass that glows at night, stepped gables, a belfry with a clock, an apse, a small churchyard.
import * as THREE from 'three';
const T=(x,y,z)=>new THREE.Matrix4().makeTranslation(x,y,z),flat=g=>{const q=g.toNonIndexed();q.computeVertexNormals();return q};
const GLASS=[0x3a66a0,0x2f5590,0x9a3f36,0xc08a38,0x3f7a62,0x4f7da6,0x82486c,0xc9ab68];
export function church(B,cx,cz,g,{solid,col,place,R}){
  // a wall to work on: u along it, y up, d out of it
  const wall=(ox,oz,yaw)=>{const c=Math.cos(yaw),s=Math.sin(yaw);return{yaw,n:[s,0,c],P:(u,y,d=0)=>[ox+c*u+s*d,y,oz-s*u+c*d],
    box(k,u,y,d,w,h,t,r=3){const p=this.P(u,y,d);B.box(k,p[0],p[1],p[2],w,h,t,yaw,r)}}};
  const quad=(k,W,a,b,c,d,n=W.n,ao)=>B.quad(k,W.P(...a),W.P(...b),W.P(...c),W.P(...d),n,[a[0]/3,a[1]/3,b[0]/3,b[1]/3,c[0]/3,c[1]/3,d[0]/3,d[1]/3],ao);
  const half=(y,w,sp)=>y<=sp?w/2:Math.max(0,Math.sqrt(Math.max(0,w*w-(y-sp)*(y-sp)))-w/2);
  // the outline of a pointed arch from the left foot over the top to the right foot
  const arch=(u,y0,w,h,n=6)=>{const sp=y0+h-w*.866,l=[[u-w/2,y0]];for(let i=0;i<=n;i++){const y=sp+(h+y0-sp)*Math.sin(i/n*Math.PI/2);l.push([u-half(y,w,sp),y])}const r=l.slice(0,-1).reverse().map(([x,y])=>[2*u-x,y]);return[...l,...r]};
  const frame=(W,k,u,y0,w,h,f,out,inn)=>{const a=arch(u,y0,w,h),b=arch(u,y0-.001,w+f*2,h+f*1.5);for(let i=0;i+1<a.length;i++){const p=a[i],q=a[i+1],r=b[i],s=b[i+1],dx=q[0]-p[0],dy=q[1]-p[1],l=Math.hypot(dx,dy)||1,nx=dy/l,ny=-dx/l,N=(x,y)=>[W.P(1,0,0)[0]*x-W.P(0,0,0)[0]*x,y,W.P(1,0,0)[2]*x-W.P(0,0,0)[2]*x];
      quad(k,W,[p[0],p[1],out],[q[0],q[1],out],[s[0],s[1],out],[r[0],r[1],out].slice(),W.n);quad(k,W,[s[0],s[1],out],[s[0],s[1],0],[r[0],r[1],0],[r[0],r[1],out],N(-nx,-ny),[.8,.62,.62,.8]);quad(k,W,[p[0],p[1],out],[p[0],p[1],inn],[q[0],q[1],inn],[q[0],q[1],out],N(nx,ny),[.8,.45,.45,.8])}};
  const glass=(W,u,y0,w,h,d,seed=0,cols=4)=>{const sp=y0+h-w*.866,n=Math.max(4,Math.round(h/.62));for(let r=0;r<n;r++){const a=y0+h*r/n,b=y0+h*(r+1)/n,ha=half(a,w,sp),hb=half(b,w,sp);for(let c=0;c<cols;c++){const f=c/cols*2-1,e=(c+1)/cols*2-1,v=Math.sin((r*3.7+Math.abs(c-(cols-1)/2)*5.3+seed)*12.9898)*43758.5;B.paint(GLASS[Math.floor((v-Math.floor(v))*GLASS.length)]);quad('glow',W,[u+f*ha,a,d],[u+e*ha,a,d],[u+e*hb,b,d],[u+f*hb,b,d])}}B.paint(null);
    for(let y=y0+.95;y<sp;y+=.95)W.box('dark',u,y,d+.02,w,.035,.03)};
  const window_=(W,u,y0,w,h,seed,two=true)=>{glass(W,u,y0,w,h,.02,seed,two?4:3);frame(W,'stone',u,y0,w,h,.2,.2,.02);const sp=y0+h-w*.866;if(two){W.box('stone',u,(y0+sp)/2,.09,.11,sp-y0,.12);const p=W.P(u,sp+w*.26,.09);B.geo('stone',new THREE.TorusGeometry(w*.2,.05,5,14),new THREE.Matrix4().makeRotationY(W.yaw).setPosition(...p));for(const e of[-1,1]){const a=W.P(u,sp-.1,.09),b=W.P(u+e*w*.25,sp+w*.12,.09),c=W.P(u+e*w*.47,sp-.1,.09);B.rod('stone',a,b,.045,4);B.rod('stone',b,c,.045,4)}}
    W.box('stone',u,y0-.12,.16,w+.6,.2,.4);B.lip(W.P(u-w/2-.28,y0-.02,.02),W.P(u+w/2+.28,y0-.02,.02),W.n,.3,.09,seed)};
  const niche=(W,u,y0,w,h)=>{const sp=y0+h-w*.866,n=5;for(let r=0;r<n;r++){const a=y0+h*r/n,b=y0+h*(r+1)/n;quad('plaster',W,[u-half(a,w,sp),a,.02],[u+half(a,w,sp),a,.02],[u+half(b,w,sp),b,.02],[u-half(b,w,sp),b,.02],W.n,[.8,.8,.8,.8])}frame(W,'brick2',u,y0,w,h,.14,.13,.02)};
  const dent=(W,u0,u1,y,k='brick2')=>{const n=Math.round((u1-u0)/.62);for(let i=0;i<n;i++)W.box(k,u0+(i+.5)*(u1-u0)/n,y,.11,.3,.42,.22);W.box('stone',(u0+u1)/2,y+.31,.15,u1-u0+.3,.2,.34)};
  // a sloped stone weathering with snow on it
  const slope=(W,u,y,d0,d1,w,h)=>{quad('stone',W,[u-w/2,y,d1],[u+w/2,y,d1],[u+w/2,y+h,d0],[u-w/2,y+h,d0],[W.n[0]*.6,.8,W.n[2]*.6]);quad('stone',W,[u-w/2,y,d0],[u+w/2,y,d0],[u+w/2,y,d1],[u-w/2,y,d1],[0,-1,0],[.6,.6,.8,.8]);for(const e of[-1,1]){const a=[u+e*w/2,y,d1],b=[u+e*w/2,y,d0],c=[u+e*w/2,y+h,d0],n=W.P(e,0,0).map((v,i)=>v-W.P(0,0,0)[i]);e>0?quad('stone',W,a,b,c,c,n):quad('stone',W,b,a,c,c,n)}const p=W.P(u,y+h*.42,(d0+d1)/2);B.blob('snowg',p[0],p[1],p[2],W.n[0]?(d1-d0)*.62:w*.5,.16,W.n[0]?w*.5:(d1-d0)*.62,u+y,8)};

  // nave
  // It ends at the back of the tower (z+17), so that the tower's sides with their windows, niches and clock stand free.
  const nz=cz,NH=17,RY=19.5,EX=8.75,EY=12+g-.12,ry_=x=>EY+(EX-Math.abs(x))*(RY-EY)/EX;solid('brick2',cx,6+g,nz,16,12,34);col(cx,.7,nz,16.56,1.2,34.5);col(cx,.7,cz+21,9.5,1.2,9.4);
  for(const e of[1,-1]){const W=wall(cx+e*8,nz,e*Math.PI/2),z=o=>e>0?-o:o;W.box('stone',0,.55,.12,34.2,1.1,.3);W.box('stone',0,1.15,.115,34.19,.12,.3);W.box('stone',0,3.05,.06,34.1,.16,.22);dent(W,-16.6,16.6,11.45);
    // the wall goes on up behind the gutter to the rafters, boards close the eaves from below
    W.box('brick2',0,12.3,-.12,33.4,.7,.26);{const n=14;for(let i=0;i<n;i++){const a=-16.5+33*i/n,b=a+33/n;quad('woodP',W,[a,12.0,.0],[b,12.0,.0],[b,EY-.02,.76],[a,EY-.02,.76],[W.n[0]*.05,-1,W.n[2]*.05],[.55,.55,.7,.7])}for(let i=0;i<=27;i++)W.box('woodP',-16.2+i*1.2,12.0,.36,.12,.13,.68)}
    for(let k=0;k<6;k++){const u=z(-15.6+k*6.24);W.box('brick2',u,3.2,.72,1.05,6.4,1.44);W.box('stone',u,.5,.76,1.2,1,1.6);slope(W,u,6.4,.85,1.52,1.13,.75);W.box('brick2',u,7.6,.42,.95,4.6,.86);slope(W,u,9.9,.02,.92,1.03,.95);const p=W.P(u,3,.7);{const p=W.P(u,3,.76);col(p[0],3,p[2],1.62,6,1.24);}
      if(k<5)window_(W,z(-12.48+k*6.24),3.55,1.95,6.6,k*2+e)}}
  // roof with ridge and snow
  {const z0=cz-16.5,z1=cz+16.55,l=Math.hypot(RY-EY,EX),N=[(RY-EY)/l,EX/l];for(const sg of[1,-1]){const a=[cx+sg*EX,EY],b=[cx,RY];B.quad('roof',...(sg>0?[[a[0],a[1],z1],[a[0],a[1],z0],[b[0],b[1],z0],[b[0],b[1],z1]]:[[a[0],a[1],z0],[a[0],a[1],z1],[b[0],b[1],z1],[b[0],b[1],z0]]),[sg*N[0],N[1],0],[0,0,10,0,10,3,0,3]);
    // half-round gutter on hooks, a down pipe in each corner, the snow that stays above it
    B.rod('gmetal',[a[0]+sg*.05,a[1]-.05,z0],[a[0]+sg*.05,a[1]-.05,z1],.11,7);B.box('gmetal',a[0]-sg*.03,a[1]-.0,(z0+z1)/2,.05,.12,z1-z0);for(const Z of[z0+.55,z1-.9]){B.rod('gmetal',[a[0]+sg*.02,a[1]-.12,Z],[cx+sg*8.14,a[1]-.85,Z],.06,6);B.cyl('gmetal',cx+sg*8.14,g,Z,.06,.06,a[1]-1.0,7,{cap:false});for(const y of[2.2,5.2,8.2])B.box('iron',cx+sg*8.1,y,Z,.2,.05,.16)}}
  B.box('copper',cx,RY+.02,(z0+z1)/2,.36,.2,z1-z0)}
  // stepped gables. The one behind the tower shows only its two shoulders
  for(const e of[-1,1]){const z=cz+e*NH,W=wall(cx,z,e>0?0:Math.PI),n=8,dy=1.04;for(let i=0;i<n;i++){const w=17.08*(1-i/n)+.9,y=12.1+i*dy;if(e<0)W.box('brick2',0,y+dy/2,-.3,w,dy,.8);else if(w/2>4.7)for(const s of[-1,1])W.box('brick2',s*(w/2+4.4)/2,y+dy/2,-.3,w/2-4.4,dy,.8);else break;for(const s of[-1,1]){const u=s*(w/2-.5);W.box('stone',u,y+dy+.06,-.3,1.16,.14,.98);const p=W.P(u,y+dy+.12,-.3);B.blob('snowg',p[0],p[1],p[2],.62,.24,.5,i*3+s+e*7,8)}}
    // the lowest step stands out over the wall: two corbel stones carry it
    for(const s of[-1,1])for(const[h,o]of[[11.95,.98],[11.68,.62],[11.42,.3]])W.box('stone',s*(8+o/2),h,-.3,o,.27,.8);
    if(e<0)W.box('stone',0,12.19,.12,16.4,.2,.3);else for(const s of[-1,1])W.box('stone',s*6.6,12.19,.12,3.6,.2,.3);
    if(e<0){W.box('brick2',0,20.42+.35,-.3,1.9,.9,.8);W.box('stone',0,21.28,-.3,2.1,.14,.98);for(const[u,h]of[[-4.4,1.9],[-2.5,3.2],[2.5,3.2],[4.4,1.9]])niche(W,u,13.0,1.1,h);window_(W,0,14.75,1.5,3.9,31)}else for(const[u,h]of[[-6.1,1.2],[6.1,1.2]])niche(W,u,12.7,.8,h)}
  // apse
  {const oz=cz-17,r=5.7,H=9.4;for(let i=0;i<5;i++){const a=Math.PI+(i-2)*Math.PI/4.6,W=wall(cx+Math.sin(a)*r*.93,oz+Math.cos(a)*r*.93,a),w=2*r*.93*Math.tan(Math.PI/9.2)+.04;W.box('brick2',0,H/2+g,-1,w,H,2);W.box('stone',0,.55,.1,w+.1,1.1,.26);dent(W,-w/2,w/2,H-.35);window_(W,0,2.9,1.25,4.9,40+i,false);W.box('copper',0,H+.085-i*.003,.17,w+.3,.2,.38);
      const L=[W.P(-w/2-.1,H+.1,.35),W.P(w/2+.1,H+.1,.35),[cx,14,oz]],n=[Math.sin(a)*.62,.78,Math.cos(a)*.62];B.tri('copper',L[0],L[1],L[2],n);const up=(p,q)=>[p[0]+n[0]*q,p[1]+n[1]*q,p[2]+n[2]*q],mix=(p,q,t)=>p.map((v,k)=>v+(q[k]-v)*t);B.quad('snowg',up(mix(L[0],L[2],.04),.13),up(mix(L[1],L[2],.04),.13),up(mix(L[1],L[2],.86),.12),up(mix(L[0],L[2],.86),.12),n,[0,0,1.2,0,.7,1.6,.5,1.6])}
    col(cx,4.7,cz-19.6,9.4,9.4,5.4);col(cx,.7,cz-18,10.9,1.2,4.4);col(cx,.7,cz-20.4,7.8,1.2,4.6)}

  // tower
  const tz=cz+21,h=4.5;solid('brick2',cx,13,tz,9,26,9);
  for(const a of[-1,1])for(const b of[-1,1])col(cx+a*4.2,5,tz+b*4.2,1.9,10,1.9);
  for(let q=0;q<4;q++){const a=q*Math.PI/2,W=wall(cx+Math.sin(a)*h,tz+Math.cos(a)*h,a),back=q===2;
    if(!back){W.box('stone',0,.55,.12,9.2,1.1,.3);W.box('stone',0,1.15,.115,9.19,.12,.3)}
    for(const y of[7.6,13.4,18.9])if(!back||y>18)W.box('stone',0,y,.08,9.1,.2,.26);
    for(const s of[-1,1])for(const[y0,y1,w,d]of[[0,9.6,1.35,.62],[9.6,17.6,1.1,.42],[17.6,24.4,.85,.26]])if(!back||y0>10){W.box('brick2',s*(h-w/2+d*.5),(y0+y1)/2,d/2,w+d,y1-y0,d);slope(W,s*(h-w/2+d*.5),y1-.012,.02,d+.05,w+d+.06,.6)}
    dent(W,-4.4,4.4,25.3);W.box('brick2',0,26.3,-.18,9.2,1.4,.42);W.box('stone',0,27.06,-.18,9.5,.16,.62);const e=W.P(-4.6,27.14,-.4),f=W.P(4.6,27.14,-.4);B.lip(e,f,W.n,.44,.16,q);
    // belfry: two louvred openings
    for(const s of[-1,1]){const u=s*1.45,sp=20+3.9-1.5*.866;for(let r=0;r<10;r++){const y=20.05+r*.37,w=half(y+.1,1.5,sp)*2;if(w>.2){quad('jayD',W,[u-w/2,y,.13],[u+w/2,y,.13],[u+w/2,y+.33,.03],[u-w/2,y+.33,.03],[W.n[0]*.8,-.4,W.n[2]*.8],[.8,.8,.35,.35])}}const w=1.5;quad('dark',W,[u-w/2,20,.012],[u+w/2,20,.012],[u+w/2,sp,.012],[u-w/2,sp,.012]);frame(W,'stone',u,20,1.5,3.9,.2,.2,.02);W.box('stone',u,19.9,.16,2,.18,.36)}
    if(!back){const p=W.P(0,16.1,.12),m=new THREE.Matrix4().makeRotationY(a).setPosition(...p);B.geo('white',new THREE.CircleGeometry(1.32,28),new THREE.Matrix4().makeRotationY(a).setPosition(...W.P(0,16.1,.16)));B.geo('stone',new THREE.TorusGeometry(1.44,.15,6,28),m);for(let i=0;i<12;i++){const t=i*Math.PI/6,l=i%3?.16:.28;B.rod('dark',W.P(Math.sin(t)*(1.2-l),16.1+Math.cos(t)*(1.2-l),.175),W.P(Math.sin(t)*1.2,16.1+Math.cos(t)*1.2,.175),i%3?.02:.035,4)}B.rod('dark',W.P(0,16.1,.2),W.P(.52,16.58,.2),.05,4);B.rod('dark',W.P(0,16.1,.22),W.P(-.42,17.1,.22),.035,4);B.cyl('brass',...W.P(0,16.1,.2),.07,.07,.06,8,{axis:W.n})}
    if(q&&!back)window_(W,0,8.3,1.5,4.4,60+q);
    if(q!==2)for(const s of[-1,1])niche(W,s*2.55,8.6,.8,3.6);if(q&&!back)for(const u of[-1.95,0,1.95])niche(W,u,2.5,1.25,4.4)}
  // front: portal with stepped arches, rose window above
  {const W=wall(cx,tz+h,0),y0=g;for(let j=2;j>=0;j--)frame(W,j===1?'brick2':'stone',0,y0,2.7+j*.52,4.9+j*.46,.27,.2+j*.17,.05+j*.1);
    for(const e of[-1,1]){quad('wood',W,[e<0?-1.35:.02,y0,.06],[e<0?-.02:1.35,y0,.06],[e<0?-.02:1.35,3.15,.06],[e<0?-1.35:.02,3.15,.06]);for(let i=0;i<4;i++)W.box('woodP',e*(.2+i*.33),1.65,.085,.05,2.95,.03);for(const y of[.75,2.45])W.box('iron',e*.72,y,.105,1.05,.09,.03);W.box('iron',e*.18,1.35,.13,.07,.34,.06);
      const p=W.P(e*2.95,3.05,.3);B.box('iron',p[0],p[1]+.32,p[2],.3,.06,.3);B.box('lamp',p[0],p[1],p[2],.2,.46,.2);B.box('iron',p[0],p[1]-.28,p[2],.26,.06,.26);B.rod('iron',W.P(e*2.95,3.45,.02),W.P(e*2.95,3.45,.32),.03,5)}
    W.box('stone',0,3.24,.1,2.75,.2,.16);{const sp=y0+4.9-2.7*.866;for(let r=0;r<6;r++){const a=3.34+(y0+4.9-3.34)*r/6,b=3.34+(y0+4.9-3.34)*(r+1)/6;quad('plaster',W,[-half(a,2.7,sp),a,.055],[half(a,2.7,sp),a,.055],[half(b,2.7,sp),b,.055],[-half(b,2.7,sp),b,.055],W.n,[.85,.85,.85,.85])}}W.box('stone',0,3.95,.1,.12,.95,.09);W.box('stone',0,4.12,.1,.56,.12,.09);
    W.box('stoneP',0,.1,.8,5,.24,1.7);W.box('stoneP',0,.06,1.15,5.7,.16,1.9);
    const ry=10.6,rr=1.55;for(let k=0;k<3;k++)for(let i=0;i<16;i++){const a=i/16*6.2832,b=(i+1)/16*6.2832,r0=rr*k/3,r1=rr*(k+1)/3;B.paint(GLASS[(i%2*3+k*2+(i%4?0:1))%8]);quad('glow',W,[Math.sin(a)*r0,ry+Math.cos(a)*r0,.02],[Math.sin(b)*r0,ry+Math.cos(b)*r0,.02],[Math.sin(b)*r1,ry+Math.cos(b)*r1,.02],[Math.sin(a)*r1,ry+Math.cos(a)*r1,.02])}B.paint(null);
    for(const[r,t]of[[rr+.1,.17],[rr*.62,.045],[rr*.26,.05]])B.geo('stone',new THREE.TorusGeometry(r,t,6,28),T(...W.P(0,ry,.08)));for(let i=0;i<8;i++){const a=i*Math.PI/4;B.rod('stone',W.P(Math.sin(a)*rr*.26,ry+Math.cos(a)*rr*.26,.08),W.P(Math.sin(a)*rr,ry+Math.cos(a)*rr,.08),.04,4)}}
  // spire, small spires on the corners, cross and weathercock
  {const y=26,r=3.98,H=20.5,s=flat(new THREE.ConeGeometry(r/Math.cos(Math.PI/8),H,8).rotateY(Math.PI/8));B.geo('copper',s,T(cx,y+H/2,tz));for(let i=0;i<8;i++){const a=i*Math.PI/4+Math.PI/8,q=r/Math.cos(Math.PI/8)+.02;B.rod('copper',[cx+Math.sin(a)*q,y,tz+Math.cos(a)*q],[cx,y+H,tz],.07,4,.03)}
    for(let q=0;q<4;q++){const a=q*Math.PI/2,W=wall(cx+Math.sin(a)*2.55,tz+Math.cos(a)*2.55,a);W.box('copper',0,y+4.3,.1,1.1,1.7,1);W.box('dark',0,y+4.3,.62,.6,1.1,.03);const A=W.P(-.7,y+5.1,.72),C=W.P(.7,y+5.1,.72),D=W.P(0,y+6.5,.72),E0=W.P(0,y+6.5,-1);B.tri('copper',A,C,D,W.n);for(const e of[-1,1]){const p=e<0?A:C,o=W.P(e*.7,y+5.1,-.6),n=W.P(e*.8,.55,0).map((v,i)=>i===1?.55:v-W.P(0,0,0)[i]);e<0?B.quad('copper',o,p,D,E0,n,[0,0,1,0,1,1,0,1]):B.quad('copper',p,o,E0,D,n,[0,0,1,0,1,1,0,1])}
      const x=cx+Math.sin(a+Math.PI/4)*5.75,z=tz+Math.cos(a+Math.PI/4)*5.75;B.box('brick2',x,27.2,z,1.05,2.6,1.05);B.box('stone',x,28.55,z,1.3,.16,1.3);B.geo('copper',flat(new THREE.ConeGeometry(.78,3.2,4).rotateY(Math.PI/4)),T(x,30.2,z));B.geo('brass',new THREE.SphereGeometry(.12,8,6),T(x,31.85,z))}
    const t=y+H;B.geo('brass',new THREE.SphereGeometry(.32,12,8),T(cx,t+.1,tz));B.rod('iron',[cx,t,tz],[cx,t+2.6,tz],.05,6);B.box('iron',cx,t+1.75,tz,1.1,.09,.09);B.box('brass',cx+.1,t+2.75,tz,.75,.3,.04);B.tri('brass',[cx-.55,t+3.15,tz+.03],[cx-.2,t+2.6,tz+.03],[cx-.15,t+3,tz+.03],[0,0,1]);B.tri('brass',[cx-.15,t+3,tz-.03],[cx-.2,t+2.6,tz-.03],[cx-.55,t+3.15,tz-.03],[0,0,-1])}
  // churchyard: old stones along the walls, bare trees
  for(const e of[-1,1])for(let k=0;k<9;k++){if(R()<.18)continue;const x=cx+e*(12.6+R()*.7),z=cz-15+k*3.3+R()*.5,w=.55+R()*.25,H=.75+R()*.5,a=(R()-.5)*.24+(e>0?-Math.PI/2:Math.PI/2),W=wall(x,z,a);B.paint([0xb4b6b2,0x8d9290,0xa39c90][R()*3|0]);W.box('stoneP',0,g+H/2-.05,0,w,H,.14);W.box('stoneP',0,g+.06,0,w+.2,.2,.34);if(R()<.35){W.box('stoneP',0,g+H+.25,0,.12,.7,.12);W.box('stoneP',0,g+H+.32,0,.46,.12,.12)}else{B.geo('stoneP',new THREE.CylinderGeometry(w/2,w/2,.14,14,1,false,0,Math.PI).rotateZ(Math.PI/2).rotateX(-Math.PI/2).rotateY(Math.PI/2),new THREE.Matrix4().makeRotationY(a).setPosition(x,g+H-.06,z));const p=W.P(0,g+H+w/2-.1,0);B.blob('snowg',p[0],p[1],p[2],.2,.09,.12,k,7)}B.paint(null);B.blob('snowg',x+e*.35,g-.02,z,.42,.2,.5,k+e*3,8);col(x,g+.5,z,.35,1,w,0)}
  for(let k=0;k<16;k++)place('tree_bare',cx+(k%2?1:-1)*(16.5+R()*11.5),g,cz-26+k*3.3,R()*6,.8+R()*.4)}
