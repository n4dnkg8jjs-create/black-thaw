// The far side of the needle room's stroke: the point comes out of the other temple by a finger's breadth, and what it pushes before it flies to the white sheet.
//   hole    a small torn star on the skin, laid on the real surface of the head; it opens outwards in the moment the point comes through
//   spray   drops drawn long by their own speed, thrown in three quick beats; they fall, slow down, and stay on the sheet as ellipses with a tail, then run down
//   bits    brown fragments: they turn in the air, most stick to the cloth and slide a little, some fall to the floor
import * as THREE from 'three';
import {G} from '../core/game.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),clamp=(x,a,b)=>x<a?a:x>b?b:x,PI2=Math.PI*2,NA=36,RR=[0,.0016,.0032,.0052,.0080,.0118,.0165];
let sd=23;const R=(a=1,b)=>{sd=(sd*16807)%2147483647;const k=sd/2147483647;return b===undefined?k*a:a+(b-a)*k};
const N=420,NB=44,PX=1024; // drops, bits, picture of the sheet
const a1=V(),a2=V(),m1=new THREE.Matrix4(),q1=new THREE.Quaternion(),X=V(1,0,0);
export class NeedleExit{
  // H: NeedleHead · sheet: {o: middle, n: normal, w, h} · y0 floor · K: NeedleBlood, takes what runs down his face
  constructor(ch,H,{sheet,y0,K}){this.ch=ch;this.H=H;this.K=K;this.y0=y0;this.S=sheet;this.t=0;this.e=0;this.eT=0;this.on=-1;this.D=[];this.B=[];this.runs=[];this.q=[];
    // ---- the hole ----
    const g=H.geo,P=g.attributes.position,W=g.attributes.aW,I=g.index.array,A=H.A,T=[];for(let t=0;t<I.length;t+=3){const i=I[t];if(W.getX(i)>0||P.getX(i)>-.01||Math.hypot(P.getY(i)-A.y,P.getZ(i)-A.z)>.035)continue;T.push(t)}
    const hit=(y,z)=>{let b=9;for(const t of T){const a=I[t],c=I[t+1],d=I[t+2],ay=P.getY(a)-y,az=P.getZ(a)-z,by=P.getY(c)-y,bz=P.getZ(c)-z,cy=P.getY(d)-y,cz=P.getZ(d)-z,d1=ay*bz-az*by,d2=by*cz-bz*cy,d3=cy*az-cz*ay;if(!(d1>=0&&d2>=0&&d3>=0||d1<=0&&d2<=0&&d3<=0))continue;const s=d1+d2+d3;if(Math.abs(s)<1e-14)continue;b=Math.min(b,(P.getX(a)*d2+P.getX(c)*d3+P.getX(d)*d1)/s)}return b};
    this.x=hit(A.y,A.z);if(this.x>8)throw new Error('needle: no skin on the far side');this.P0=V(this.x,A.y,A.z);this.through=A.x-this.x;
    const n=RR.length,p0=[],p1=[],col=[],ix=[];for(let k=0;k<n;k++)for(let j=0;j<NA;j++){const a=j/NA*PI2,pet=Math.pow(Math.abs(Math.cos(a*2.5+.6)),.7),r=RR[k]*(k===n-1?1:.86+.28*pet*(k>1?1:.3)),y=A.y+Math.cos(a)*r,z=A.z+Math.sin(a)*r;let x=hit(y,z);if(x>8)x=this.x;x-=.0005;p0.push(x,y,z);
      // open: the lips stand out and lean back, the middle is a hole
      const f=RR[k],lip=Math.exp(-(((f-.0052)/.0026)**2))*(.0036*pet*(.55+.45*Math.sin(j*2.7+k))+.0008),back=1+.55*Math.exp(-(((f-.0045)/.0028)**2))*pet;p1.push(f<.002?x+.006:x-lip,A.y+Math.cos(a)*(f<.002?r*1.5:r*back),A.z+Math.sin(a)*(f<.002?r*1.5:r*back));
      const w=.75+R(.5);if(f<.002)col.push(.006,.0006,.0005,1);else if(f<.004)col.push(.040*w,.003*w,.003*w,1);else if(f<.006)col.push(.085*w,.011*w,.008*w,1);else if(f<.009)col.push(.050*w,.005*w,.004*w,.96);else if(f<.013)col.push(.050,.012,.007,.42);else col.push(.05,.014,.008,0)}
    for(let k=0;k<n-1;k++)for(let j=0;j<NA;j++){const a=k*NA+j,b=k*NA+(j+1)%NA;ix.push(a,a+NA,b,b,a+NA,b+NA)}
    const G_=this.g=new THREE.BufferGeometry();this.p0=p0;this.p1=p1;this.pos=new THREE.Float32BufferAttribute(p0.slice(),3);G_.setAttribute('position',this.pos);G_.setAttribute('color',new THREE.Float32BufferAttribute(col,4));G_.setIndex(ix);G_.computeVertexNormals();
    const m=this.hole=new THREE.Mesh(G_,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.38,transparent:true,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-4}));m.matrixAutoUpdate=false;m.matrix.copy(H.inv);m.visible=false;m.frustumCulled=false;ch.b.Head.add(m);
    // ---- drops ----
    this.red=new THREE.MeshStandardMaterial({color:new THREE.Color(.105,.0026,.0020),roughness:.16});const dm=this.dm=new THREE.InstancedMesh(new THREE.SphereGeometry(1,8,6),this.red,N);dm.frustumCulled=false;dm.count=0;G.scene.add(dm);
    // a breath of red in front of the hole
    {const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),q=x.createRadialGradient(32,32,0,32,32,32);q.addColorStop(0,'rgba(255,255,255,.9)');q.addColorStop(.4,'rgba(255,255,255,.35)');q.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=q;x.fillRect(0,0,64,64);this.fogT=new THREE.CanvasTexture(c);this.fog=[]}
    // ---- bits ----
    const bg=new THREE.IcosahedronGeometry(1,1),bp=bg.attributes.position,h=new Map();for(let i=0;i<bp.count;i++){const k=[0,1,2].map(q=>Math.round(bp.array[i*3+q]*50)).join();let s=h.get(k);if(!s)h.set(k,s=.55+R(.75));bp.setXYZ(i,bp.getX(i)*s*1.25,bp.getY(i)*s*.62,bp.getZ(i)*s)}bg.computeVertexNormals();
    const bm=this.bm=new THREE.InstancedMesh(bg,new THREE.MeshStandardMaterial({roughness:.34}),NB);bm.count=0;bm.frustumCulled=false;bm.castShadow=true;G.scene.add(bm);const C=[[.120,.056,.030],[.165,.085,.048],[.085,.036,.020],[.215,.125,.078],[.13,.030,.017]];for(let i=0;i<NB;i++)bm.setColorAt(i,new THREE.Color(...C[i%5]).multiplyScalar(R(.68,1.02)));
    // ---- the sheet ----
    const cv=this.cv=document.createElement('canvas');cv.width=cv.height=PX;this.cx=cv.getContext('2d');this.ct=new THREE.CanvasTexture(cv);this.ct.colorSpace=THREE.SRGBColorSpace;this.ct.anisotropy=4;const sm=this.sm=new THREE.Mesh(new THREE.PlaneGeometry(sheet.w,sheet.h),new THREE.MeshStandardMaterial({map:this.ct,transparent:true,depthWrite:false,roughness:.42,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4}));sm.position.copy(sheet.o).addScaledVector(sheet.n,.004);sm.quaternion.setFromUnitVectors(V(0,0,1),sheet.n);sm.receiveShadow=true;sm.visible=false;G.scene.add(sm);sm.updateMatrixWorld();this.im=sm.matrixWorld.clone().invert()}
  // the place of the hole in the world, and the way out of it
  at(o){return o.copy(this.P0).applyMatrix4(m1.multiplyMatrices(this.ch.b.Head.matrixWorld,this.H.inv))}
  burst(){if(this.on>=0)return;this.on=this.t;this.eT=1;this.hole.visible=true;
    // three beats: the first carries nearly everything
    for(let i=0;i<N;i++){const b=i<290?R(0,.055):i<370?R(.075,.14):R(.19,.29);this.q.push([this.t+b,0,i<290?1:i<370?.62:.36])}for(let i=0;i<NB;i++)this.q.push([this.t+R(0,.07),1,1]);this.q.sort((a,b)=>a[0]-b[0]);
    for(let i=0;i<9;i++){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:this.fogT,color:new THREE.Color(.20,.008,.006),transparent:true,depthWrite:false,opacity:0,rotation:R(PI2)}));G.scene.add(s);this.fog.push({s,t:-R(.03),v:V(-R(1.2,3.6),R(-.3,.5),R(-.5,.5)),l:R(.28,.5),k:R(.05,.11),a:R(.22,.42)})}this.at(a1);for(const f of this.fog)f.s.position.copy(a1)}
  // one drop or bit leaves
  leave(kind,k){this.at(a1);const wide=Math.pow(R(),1.9)*(kind?.24:.38),an=R(PI2),sp=(kind?R(3.4,6.6):R(4.2,10.5))*(.45+.55*k),v=V(-1,Math.cos(an)*wide+.045,Math.sin(an)*wide).normalize().multiplyScalar(sp);a1.x-=.004;
    if(kind)this.B.push({p:a1.clone(),v,q:new THREE.Quaternion().setFromEuler(new THREE.Euler(R(6),R(6),R(6))),w:V(R(-1,1),R(-1,1),R(-1,1)).normalize(),ws:R(10,40),r:.0030+.0085*Math.pow(R(),1.6)+(this.B.length<5?.0035:0),st:0});else this.D.push({p:a1.clone(),v,r:.0007+.0044*Math.pow(R(),3.0),t:0})}
  // canvas place of a world point on the sheet, or null
  uv(p){a2.copy(p).applyMatrix4(this.im);const u=a2.x/this.S.w+.5,v=.5-a2.y/this.S.h;return u>.005&&u<.995&&v>.005&&v<.995?[u*PX,v*PX]:null}
  stain(p,v,r){const c=this.uv(p);if(!c)return;const x=this.cx,pm=PX/this.S.w,sp=v.length(),rr=Math.max(.8,r*pm*R(1.7,2.7));/* which way it went over the cloth */a2.copy(v).transformDirection(this.im);const an=Math.atan2(-a2.y,a2.x),st=1+Math.min(2.2,Math.hypot(a2.x,a2.y)/(Math.abs(a2.z)+.08))*R(.7,1.2),th=R();
    x.save();x.translate(c[0],c[1]);x.rotate(an);const thick=r>.0014;x.fillStyle=thick?`rgba(${108+R(26)|0},${3+R(5)|0},${4+R(5)|0},.97)`:`rgba(${150+R(36)|0},${12+R(10)|0},${10+R(8)|0},${R(.72,.95)})`;/* a round drop with a soft uneven edge; flat hits run out into a point and throw small ones ahead */const n=thick?40:12,ob=Math.max(0,st-1.15),A1=thick?.10:.05,f1=3+(R(3)|0),f2=7+(R(4)|0);x.beginPath();for(let i=0;i<=n;i++){const a=i/n*PI2,c=Math.cos(a),w=1+A1*Math.sin(a*f1+th*9)+(thick?.045*Math.sin(a*f2+th*31):0),px=c*rr*w*(c>0?st+ob*.9*Math.pow(c,9):1),py=Math.sin(a)*rr*w;i?x.lineTo(px,py):x.moveTo(px,py)}x.fill();
    if(thick){for(let i=0;i<4+rr*.45;i++){const fw=R()<.35+.4*Math.min(1,ob),a=fw?R(-.5,.5):R(PI2),l=rr*(1.25+Math.pow(R(),1.8)*3.2),q=Math.max(.6,rr*(.03+.13*Math.pow(R(),2)));x.beginPath();x.ellipse(Math.cos(a)*l*(fw?st:1),Math.sin(a)*l,q*(1.1+.5*R()),q,a,0,PI2);x.fill()}
      x.fillStyle='rgba(66,2,3,.55)';x.beginPath();x.ellipse(rr*.12,0,rr*.55*st,rr*.5,0,0,PI2);x.fill()}
    x.restore();const nr=this.runs.reduce((n,q)=>n+(Math.abs(q.x-c[0])<16&&Math.abs(q.y-c[1])<90?1:0),0);if(r>.0015&&this.runs.length<46&&nr<2&&R()<.7)this.runs.push({x:c[0]+R(-1,1)*rr*.4,y:c[1]+rr*.4,w:Math.max(1.3,rr*R(.24,.40)),v:R(30,150)*(r/.003),l:R(14,60)+r*pm*Math.pow(R(),1.6)*70,wait:R(.05,.5),s:R(9)});this.dirty=true;this.sm.visible=true}
  sheetHit(p){return a2.copy(p).sub(this.S.o).dot(this.S.n)}
  update(dt,s){dt=Math.min(dt,.04);this.t+=dt;if(this.on<0){if(s>=this.through-.0015)this.burst();else return}const t=this.t-this.on;
    // the hole: pushed out by the steel, falls back a little when it is gone
    const want=this.eT*(s>this.through-.004?1:.80);this.e+=(want-this.e)*(1-Math.exp(-dt*(t<.2?70:6)));if(Math.abs(want-this.e)>.002||t<.3){const P=this.pos.array,a=this.p0,b=this.p1,e=this.e;for(let i=0;i<P.length;i++)P[i]=a[i]+(b[i]-a[i])*e;this.pos.needsUpdate=true;this.g.computeVertexNormals()}
    while(this.q.length&&this.q[0][0]<=this.t){const x=this.q.shift();this.leave(x[1],x[2])}
    // what runs down his cheek on this side
    if(this.K){this.ac=(this.ac||0)+dt*(t<.4?210:t<3?70*Math.exp(-(t-.4)/1.4)+14:s>.02?8:22*Math.exp(-Math.max(0,t-3.4)/2.5));while(this.ac>2.2){this.ac-=2.2;a1.copy(this.P0);a1.y-=R(.004,.0085);a1.z+=R(-.005,.005);const[u,y]=this.K.S.coord(a1);this.K.drop(u,y,2.2)}}
    let n=0,di=0;for(const d of this.D){di++;d.t+=dt;d.v.y-=9.81*dt;d.v.multiplyScalar(1-Math.min(.4,dt*.0012/d.r*1.1));d.p.addScaledVector(d.v,dt);const h=this.sheetHit(d.p);if(h<=0){/* back to the cloth along its own way */const k=h/(d.v.dot(this.S.n)||-1);d.p.addScaledVector(d.v,-k);if(this.uv(d.p)){this.stain(d.p,d.v,d.r);continue}}
      if(this.K?.flow&&d.t>.01&&(di%4===0||d.v.lengthSq()<9)&&this.K.flow.hit(d,dt))continue;
      if(d.p.y<=this.y0+.004){if(this.K?.F?.has(d.p.x,d.p.z)&&d.r>.0008){this.K.ground(d);continue}if((this.fl=(this.fl||0)+1)<60)G.blood?.mark?.(a1.copy(d.p).setY(this.y0),{x:0,y:1,z:0},Math.max(.008,d.r*R(8,14)),{k:.95});continue}if(d.t>1.6)continue;this.D[n]=d;const l=d.v.length(),st=Math.min(9,1+l*.55);m1.makeScale(d.r*st,d.r,d.r);q1.setFromUnitVectors(X,a1.copy(d.v).divideScalar(l||1));this.dm.setMatrixAt(n,m1.premultiply(M2.makeRotationFromQuaternion(q1)).setPosition(d.p));n++}
    this.D.length=n;this.dm.count=n;this.dm.instanceMatrix.needsUpdate=true;
    for(let i=0;i<this.B.length;i++){const b=this.B[i];if(b.st===0){b.v.y-=9.81*dt;b.v.multiplyScalar(1-dt*.9);b.p.addScaledVector(b.v,dt);b.q.premultiply(q1.setFromAxisAngle(b.w,b.ws*dt));const h=this.sheetHit(b.p);if(h<b.r*.5&&this.uv(b.p)){b.p.addScaledVector(this.S.n,b.r*.5-h);this.stain(b.p,b.v,b.r*.42);if(i%10<7){b.st=1;b.sl=R(.02,.11);b.t=0}else{b.v.addScaledVector(this.S.n,-1.12*b.v.dot(this.S.n)).multiplyScalar(.22);b.ws*=.4}}else if(b.p.y<this.y0+b.r*.5){b.p.y=this.y0+b.r*.5;b.st=2}}
      else if(b.st===1){/* it slides and leaves a smear, then the cloth holds it */b.t+=dt;b.sl*=Math.exp(-dt*(b.t>.5?2.4:.9));if(b.sl>.002){const o=this.uv(b.p);b.p.y-=b.sl*dt;const c=this.uv(b.p);if(o&&c){const x=this.cx;x.strokeStyle='rgba(120,26,14,.5)';x.lineWidth=b.r*PX/this.S.w*1.1;x.lineCap='round';x.beginPath();x.moveTo(o[0],o[1]);x.lineTo(c[0],c[1]);x.stroke();this.dirty=true}}}
      this.bm.setMatrixAt(i,m1.compose(b.p,b.q,a1.setScalar(b.r)))}this.bm.count=this.B.length;this.bm.instanceMatrix.needsUpdate=true;
    for(const r of this.runs){if((r.wait-=dt)>0||r.l<=0)continue;const x=this.cx,d=Math.min(r.l,r.v*dt*(.55+.45*Math.sin(this.t*3+r.s)));r.l-=d;const nx=r.x+Math.sin(r.y*.045+r.s)*.10;x.strokeStyle='rgba(112,5,5,.93)';x.lineCap='round';x.lineWidth=r.w*2*(.6+.4*Math.min(1,r.l/40));x.beginPath();x.moveTo(r.x,r.y);x.lineTo(nx,r.y+d);x.stroke();r.x=nx;r.y+=d;if(r.l<=.5){x.fillStyle='rgba(84,3,4,.95)';x.beginPath();x.ellipse(r.x,r.y,r.w*1.15,r.w*1.7,0,0,PI2);x.fill();r.l=0}this.dirty=true}
    for(const f of this.fog){f.t+=dt;const k=f.t/f.l;if(k<0||k>1){f.s.visible=false;continue}f.s.visible=true;f.v.multiplyScalar(Math.exp(-dt*5));f.s.position.addScaledVector(f.v,dt);f.s.scale.setScalar(f.k*(.35+2.2*Math.sqrt(k)));f.s.material.opacity=f.a*(1-k)*(1-k)}
    if(this.dirty&&(this.up=(this.up||0)-dt)<=0){this.up=1/24;this.ct.needsUpdate=true;this.dirty=false}}
  dispose(){this.hole.removeFromParent();this.g.dispose();this.hole.material.dispose();for(const o of[this.dm,this.bm,this.sm]){o.removeFromParent();o.geometry.dispose();o.material.dispose();o.dispose?.()}this.ct.dispose();for(const f of this.fog){f.s.removeFromParent();f.s.material.dispose()}this.fogT.dispose()}}
const M2=new THREE.Matrix4();
