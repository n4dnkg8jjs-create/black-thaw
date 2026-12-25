// A body held in the chair. The clip only gives the way he lies; everything that lives is made here, with weight: breath, a pull that starts in the arm and reaches the
// chest later and the head last, the shake of a muscle that has pulled too long, fingers one by one, and what happens when the strength goes out of all of it.
// The head: free between the rolls at first; once the clamp is on, the point where the needle will meet the skin is held exactly on the needle's axis and
// neck and back take up whatever the rest of the body does (hold()). Used by the needle room and by the film in which Misha is taken out of it.
import * as THREE from 'three';
import {cupAt} from './chamber.js';import {G} from '../core/game.js';import {V,head,turn,foot,clamp,damp,lerp,smooth} from './cine.js';import {Y0} from '../world/interior.js';import {strapIn} from './straps.js';import {HAND,mix} from '../actors/hands.js';import {nlerp} from '../actors/anim.js';
const X=V(1,0,0),Y=V(0,1,0),Z=V(0,0,1),PI=Math.PI,q1=new THREE.Quaternion(),q2=new THREE.Quaternion(),q3=new THREE.Quaternion(),a1=V(),a2=V(),a3=V(),b1=V(),b2=V(),m1=new THREE.Matrix4();
const n1=(t,s)=>Math.sin(t*2.3+s)*.5+Math.sin(t*5.1+s*2)*.3+Math.sin(t*9.7+s*3)*.2;
let sd=11;const R=(a=1,b)=>{sd=(sd*16807)%2147483647;const k=sd/2147483647;return b===undefined?k*a:a+(b-a)*k};
// a limb on a spring: where it is, how fast, where it wants to be
class Spr{constructor(k=60,c=9){this.x=0;this.v=0;this.t=0;this.k=k;this.c=c}step(dt){this.v+=((this.t-this.x)*this.k-this.v*this.c)*dt;this.x+=this.v*dt;return this.x}}
export class Strapped{
  constructor(a){this.a=a;this.ch=a.ch;a.lvl=0;this.f=0;this.hy=0;this.hp=0;this.hyT=0;this.hpT=0;this.clamped=0;this.cl=0;this.t=0;this.str=0;this.strT=0;this.beat=0;this.pat=null;a.ch.groundY=()=>Y0;
    // the model file carries a scale of its own (.958) that the flat pose leaves out: without this every bone turned by hand here would jump by four per cent
    for(let o=a.ch.b.pelvis.parent;o&&o!==a.ch.root;o=o.parent)o.scale.set(1,1,1);a.ch.body.updateMatrix?.();
    a.ch.pose('strapped',{fade:0});this.now='strapped';
    const S=(k,c)=>new Spr(k,c);this.s={pl:S(70,8),pr:S(70,8),ul:S(90,10),ur:S(90,10),el:S(45,7),er:S(45,7),tw:S(38,6.5),ar:S(34,7),hy:S(60,9),hr:S(40,7),kl:S(55,8),kr:S(55,8),px:S(30,7),fl:S(120,14),fr:S(120,14)};this.e=0;this.eT=0;this.next=0;this.tired=0;this.br=0;this.rate=.32;this.hold_=0;this.deep=1;this.tone=1;this.toneT=1;this.stiff=0;this.stiffT=0;this.tw=[];this.err=0;this.errMax=0;this.curl={l:[.4,.4,.42,.45,.5],r:[.4,.4,.42,.45,.5]};this.q0=null;this.on=0}
  set(){} // the clip stays; kept for older callers
  // one arm out of its straps: wrist, direction of the fingers, direction of the palm, elbow, seconds. Called again it goes on from where it is
  arm(q,p,f,n,o={}){const L=this.fr??={},was=L[q]?.now,z=v=>v.clone();L[q]={k:0,time:o.time||.5,p:z(p),f:z(f).normalize(),n:z(n).normalize(),e:z(o.pole||V(q==='l'?.8:-.8,-.6,.1)),bow:o.bow||V(),curl:o.curl,o:was&&{p:z(was.p),f:z(was.f),n:z(was.n),e:z(was.e)}}}
  // how hard he fights, 0..1
  fight(f){this.f=f}
  // the head lies where it lies: from here on the machine goes round it, or it goes to the machine (nh: the head made for the needle, axis: {y, z} of the machine)
  settle(C,nh,axis){for(let i=0;i<16;i++)this.a.update(.05);this.C=C;const c=this.ch,H=c.b.Head;c.root.updateMatrixWorld(true);const m=(nh?.mesh||c.meshes.find(m=>m.isSkinnedMesh)),I=m.skeleton.boneInverses[m.skeleton.bones.indexOf(H)].clone().multiply(m.bindMatrix);this.rq=new THREE.Quaternion().setFromRotationMatrix(m1.copy(I).invert());this.ro=V().setFromMatrixPosition(m1);
    this.nh=nh;if(nh){this.pt=nh.A.clone();this.off=nh.A.clone().sub(this.ro)}else this.off=V(.074,.125,.03);
    this.pitch=axis?.pitch??-.10;q1.setFromAxisAngle(X,this.pitch);this.q0=q1.clone().multiply(this.rq);a1.setFromMatrixPosition(H.matrixWorld).add(a2.copy(this.off).applyQuaternion(q1));this.free=a1.clone();
    const y=axis?.y??clamp(a1.y,Y0+1.08,Y0+1.32),z=axis?.z??-.38;this.ax=V(this.off.x,y,z);this.th=this.ax.clone().sub(a2);this.h0=V(0,y,z);
    // the machine takes the measure of this head
    this.hold(1);c.root.updateMatrixWorld(true);const p=skinSpan(c,y,z);C.seat({y:y-Y0,z,lo:p[0],hi:nh?this.ax.x:p[1],cup:skinSpan(c,...cupAt(y,z))[0]-.0045});
    const rl=V(0,y-.006+.02,z-.10-C.back);const mid=V(0,y+.0375,z-.035);this.st=strapIn(c,axis?.brow?{head:{c:mid,ax:V(0,1,.04),box:[[V(0,y+.0375,rl.z-.012),[.075,.012,.020]]]}}:{});this.st.skin();this.hold(0);console.log('needle seat',this.free.clone().sub(this.ax).toArray().map(v=>(v*1000|0)).join(' '),'span',p.map(v=>(v*1000|0)).join(' '))}
  // neck and back move until the head bone is where it has to be; the head itself stands exactly as wanted. w: 0 free .. 1 held
  hold(w){const c=this.ch,b=c.b,H=b.Head;if(w<.002)return;const T=a3.setFromMatrixPosition(H.matrixWorld).lerp(this.th,w);H.getWorldQuaternion(q3).slerp(this.q0,w);
    for(let i=0;i<7;i++){for(const[n,k]of[['neck_01',1],['spine_03',.55],['spine_02',.35]]){const B=b[n];a1.setFromMatrixPosition(B.matrixWorld);b1.setFromMatrixPosition(H.matrixWorld).sub(a1);b2.copy(T).sub(a1);if(b1.lengthSq()<1e-8)continue;q1.setFromUnitVectors(b1.normalize(),b2.normalize());if(k<1)q1.slerp(q2.identity(),1-k);B.getWorldQuaternion(q2);c.wset(B,q2.premultiply(q1))}if(b1.setFromMatrixPosition(H.matrixWorld).distanceToSquared(T)<1e-9)break}
    // what turning cannot reach (a fraction of a millimetre, or a stretched neck): the last bit is a shift of the whole trunk
    if(w>.98){b1.setFromMatrixPosition(H.matrixWorld);const d=b2.copy(T).sub(b1);if(d.lengthSq()>1e-10){const P=b.pelvis,pm=m1.copy(P.parent.matrixWorld).invert();a1.setFromMatrixPosition(P.matrixWorld).add(d).applyMatrix4(pm);P.position.copy(a1);c.ext=true;P.updateMatrixWorld(true)}}
    c.wset(H,q3)}
  // the whole body, after the clip
  pose(dt){const c=this.ch,s=this.s,t=this.t+=dt,T=this.tone=damp(this.tone,this.toneT,this.toneT<this.tone?3.4:6,dt),alive=T;this.stiff=damp(this.stiff,this.stiffT,this.stiffT>this.stiff?20:5,dt);const K=this.stiff;
    if(this.dead){this.toneT=0;this.f=0}
    // ---- wanting: bursts, one side at a time, each a little different; between them he hangs in the straps and gets his breath ----
    this.tired=clamp(this.tired+(this.e*.11-.05)*dt,0,.75);const f=this.f*(1-this.tired*.5);if((this.next-=dt)<0){let k=0;if(f<=.03){this.next=.25;this.beat=0;this.strT=0;this.pat=null}else if(this.beat>0){/* the same pull again, a little weaker, now and then to the other side */this.beat--;this.next=R(.20,.33);k=f*R(.7,1.1);if(R()<.4)this.sd_=-this.sd_}else if(this.pat){/* back into the seat, breath */this.pat=null;this.next=R(.28,.75)*(1.35-f*.7);this.strT=0;k=f*.10}else{this.pat=PULL[R()*PULL.length|0];this.sd_=R()<.5?-1:1;k=f*R(.8,1.15);if(R()<.5){this.next=R(.75,1.5);this.strT=k}else{this.next=R(.20,.30);this.beat=1+(R()*3|0);this.strT=0}}
      const side=this.sd_||1,p=this.pat||PULL[0],v=()=>k*R(.75,1.1),L=side>0?p.a:p.b,Q=side>0?p.b:p.a;this.eT=k;s.pl.t=L*v();s.pr.t=Q*v();s.ul.t=p.u*v();s.ur.t=p.u*v();s.el.t=k*R(-.3,1);s.er.t=k*R(-.3,1);s.tw.t=side*p.t*v();s.ar.t=p.r*v();s.hr.t=-side*(p.t*.7+.2)*v();s.kl.t=(side<0?p.l:p.m)*v();s.kr.t=(side>0?p.l:p.m)*v();s.px.t=side*p.t*k;s.fl.t=k;s.fr.t=k;if(k>.5&&this.onpull&&t-(this.op||0)>1.1){this.op=t;this.onpull(k)}}
    this.e=damp(this.e,this.eT,this.eT>this.e?9:2.4,dt);const e=this.e*T;for(const k in s)s[k].step(dt);this.str=damp(this.str,this.strT,this.strT>this.str?1.6:7,dt);const tr=(e*e*.55+this.str*.75*T+(this.shake||0)*T+K*.7),tm=(i)=>(Math.sin(t*52+i*1.7)*.6+Math.sin(t*67+i*3.1)*.4)*tr;
    // ---- breath: quick and high when he is afraid, held when it matters, and at the end let out ----
    this.rate=damp(this.rate,(this.pant??.55)+e*.5,1.2,dt);this.hold_=damp(this.hold_,this.held?1:0,4,dt);this.br+=dt*this.rate*(1-this.hold_*.97)*(alive>.25?1:alive*2);const ph=this.br%1,air=ph<.42?smooth(0,1,ph/.42):1-smooth(0,1,(ph-.42)/.58),A=(air*(1-this.hold_*.5)+this.hold_*.45)*this.deep*lerp(.0,1,Math.min(1,alive*1.4)),sag=1-T;
    // ---- trunk ----
    const P=c.b.pelvis;a1.setFromMatrixPosition(P.matrixWorld);a1.x+=s.px.x*.010*T;a1.y+=Math.max(0,s.ar.x)*.017*T+K*.005-sag*.006;a1.z+=PEL+sag*.012+s.ar.x*.006*T;P.position.copy(a1.applyMatrix4(m1.copy(P.parent.matrixWorld).invert()));c.ext=true;P.updateMatrixWorld(true);
    turn(c,'spine_01',X,LEAN[0]+s.ar.x*.075*T+K*.02);turn(c,'spine_02',X,LEAN[1]+(s.ar.x*.075*T+K*.025)-A*.018+sag*.05);turn(c,'spine_02',Y,s.tw.x*.11*T);turn(c,'spine_03',X,LEAN[2]-A*.030+s.ar.x*.070*T+K*.015+sag*.07+tm(1)*.006);turn(c,'spine_03',Y,s.tw.x*.13*T);turn(c,'spine_03',Z,s.tw.x*.04*T);
    for(const[q,g,p]of[['l',1,s.pl],['r',-1,s.pr]])turn(c,'clavicle_'+q,Z,g*(A*.05+Math.max(0,p.x)*.17*T+K*.035-sag*.07));
    // ---- head ----
    this.hy=damp(this.hy,this.hyT,6,dt);this.hp=damp(this.hp,this.hpT,6,dt);this.cl=damp(this.cl,this.clamped,this.clamped?7:3.2,dt);if(this.clamped&&this.cl>.995)this.cl=1;const w=1-this.cl;
    if(w>.001){const yw=this.hy*T+s.hy.x*.1,rl=s.hr.x*.10*T;turn(c,'neck_01',Y,yw*.35*w);turn(c,'Head',Y,yw*.65*w);turn(c,'neck_01',X,(NECK[0]+this.hp*.3-A*.012)*w);turn(c,'Head',X,(NECK[1]+this.hp*.7+tm(3)*.012)*w);turn(c,'Head',Z,rl*w)}
    // out of the clamp and without strength the head sinks, as far as the strap round the brow lets it
    this.lay=damp(this.lay||0,this.dead&&!this.clamped?1:0,2.1,dt);if(this.nh)this.nh.slack=damp(this.nh.slack||0,this.dead?1:0,1.5,dt);
    if(this.q0){const L=this.lay;if(L>.001){q3.copy(this.q0);const y0=this.q0.clone(),t0=this.th.clone();this.q0.premultiply(q1.setFromAxisAngle(X,.17*L)).premultiply(q1.setFromAxisAngle(Z,.13*L)).premultiply(q1.setFromAxisAngle(Y,.10*L));this.th.x-=.012*L;this.th.y-=.014*L;this.th.z+=.004*L;this.hold(Math.max(this.cl,.92*L));this.q0.copy(y0);this.th.copy(t0)}else if(this.cl>.002)this.hold(this.cl);
      if(this.cl>.05&&this.clamped){/* skin and cushion give a little: he still pushes, by less than a millimetre along the axis */}}
    // ---- arms: two straps on each forearm. It lies on the rest and can only turn in the leather and strain a few millimetres against it; shoulder, hand and fingers do the rest ----
    c.readBack();c.solve();c.ext=false;
    for(const[q,g,p,u,el,fi]of[['l',1,s.pl,s.ul,s.el,s.fl],['r',-1,s.pr,s.ur,s.er,s.fr]]){const pull=p.x*T,up=Math.max(0,u.x)*T;a1.set(g*(WR[0]-.004*up-.004*pull),Y0+WR[1]+.0035*up+K*.003-sag*.004+tm(g+4)*.0011,WR[2]-.007*pull+K*.004+tm(g+5)*.0009);
      const yaw=g*(.10-pull*.045-K*.03+sag*.05),roll=g*(.10-up*.26+pull*.16-sag*.22);a2.set(-Math.sin(yaw),.04+.035*up-.05*sag+K*.03,Math.cos(yaw)).normalize();a3.set(Math.sin(roll),-Math.cos(roll),0);{/* the second strap holds the arm just under the elbow: the elbow stays where it was when he was strapped in */const U=c.b['upperarm_'+q],W_=c.b['lowerarm_'+q],n=this['n'+q]=(this['n'+q]||0)+1;if(n<14)b1.set(g*.75,-.65,-.35);else{const E0=this['E'+q]??=a3.setFromMatrixPosition(W_.matrixWorld).clone();a3.setFromMatrixPosition(U.matrixWorld);b1.set(E0.x+g*.006*Math.max(0,el.x)*T,E0.y+.006*up-.004*sag,E0.z-.005*pull).sub(a3.lerp(a1,.5));a3.set(Math.sin(roll),-Math.cos(roll),0)}}/* an arm that is out of its straps goes where the scene sends it (arm()), in a bow and not straight through the body */const fr=this.fr?.[q];if(fr){fr.k=Math.min(1,fr.k+dt/fr.time);const k=fr.k*fr.k*(3-2*fr.k),o=fr.o;if(o){a1.copy(o.p);a2.copy(o.f);a3.copy(o.n);b1.copy(o.e)}a1.lerp(fr.p,k).addScaledVector(fr.bow,Math.sin(k*PI));a2.lerp(fr.f,k).normalize();a3.lerp(fr.n,k).normalize();b1.lerp(fr.e,k);(fr.now??={p:V(),f:V(),n:V(),e:V()}).p.copy(a1);fr.now.f.copy(a2);fr.now.n.copy(a3);fr.now.e.copy(b1)}
      c.handTo?.(q,a1,a2,a3,{pole:b1,w:1});
      this.fingers(q,g,dt,e,K,sag,fi)}
    // ---- legs ----
    for(const[q,g,k]of[['l',1,s.kl],['r',-1,s.kr]]){const b=c.b['foot_'+q];b.getWorldQuaternion(q3);a1.setFromMatrixPosition(b.matrixWorld);const p=this['f'+q]??=a1.clone().sub(c.root.position);p.set(g*.112,Y0+.252,.552);/* on the leg rest, where the strap holds it */const x=k.x*T;b1.copy(p);b1.y+=Math.max(0,x)*.004+K*.003;b1.z+=x*.005+K*.005;b1.x+=g*(x*.003+sag*.006);q3.premultiply(q1.setFromAxisAngle(X,(-x*.16+K*.34+sag*.10+tm(g+7)*.03))).premultiply(q1.setFromAxisAngle(Y,g*(sag*.22)));foot(c,q,b1,q3.clone(),a2.set(g*(.10+.25*x+.35*sag),.6,.9));const tb=c.b['ball_'+q];if(tb)turn(c,'ball_'+q,X,-.10-x*.25+K*.5+n1(t*.5,g*4)*.05*T)}
    this.ftn=(this.ftn||0)+1;
    // ---- is the needle's place on the needle's axis? measured on the finished pose ----
    if(this.nh){a1.copy(this.pt).applyMatrix4(m1.multiplyMatrices(c.b.Head.matrixWorld,this.nh.inv));this.entry=(this.entry||V()).copy(a1);const N=this.C?.N?.ram;if(N&&this.cl===1){N.updateWorldMatrix(true,false);a2.setFromMatrixPosition(N.matrixWorld);this.err=Math.hypot(a1.y-a2.y,a1.z-a2.z)*1000;const gap=N.matrixWorld.elements[12]-1.0325-this.ax.x;/* counted from the moment the point is within 30 cm of him */if(gap<.30&&this.C.h===this.C.hT&&Math.abs(this.C.hT-(this.ax.y-Y0))<.001){this.errMax=Math.max(this.errMax,this.err);(this.log??=[]).push(+this.err.toFixed(4))}}}
    this.st?.update(dt)}
  // each finger has its own idea: clawing one after the other, a fist, spread stiff, and at last open and heavy
  fingers(q,g,dt,e,K,sag,fi){const c=this.ch,C=this.curl[q],t=this.t+g*3.1,F=(this.F??={})[q]??=mix(HAND.relax,HAND.relax,0),i=g>0?0:1,o=i*60;for(let k=0;k<5;k++){const claw=Math.max(0,Math.sin(t*(2.4+e*3.2)-k*.75+g)),idle=.40+.10*n1(t*.33,k*1.7+g*5)+k*.018;let w=lerp(idle,.50+.42*claw*Math.min(1,.4+fi.x)+.14*Math.max(0,fi.x),clamp(e*1.5,0,1));w=lerp(w,.93-k*.012+(k===4?-.10:0),clamp(this.str*1.25,0,.95));w=lerp(w,.02+(k===4?.12:0),clamp(K*1.15,0,1));w=lerp(w,.50+k*.022,smooth(0,1,sag));
      for(const x of this.tw)if(x[0]===q&&x[1]===k){const d=this.t-x[2];if(d>0&&d<.5)w+=Math.sin(d*PI/.5)*x[3]*Math.exp(-d*3)}
      const fc=this.fr?.[q]?.curl;if(fc!=null)w=fc+(k===4?-.08:k*.015);C[k]+=(clamp(w,0,1)-C[k])*(1-Math.exp(-dt*(K>.4?26:sag>.3?3.6:11)));const v=C[k],a=v<.5?HAND.open:HAND.relax,b=v<.5?HAND.relax:HAND.fist,x=v<.5?v*2:v*2-1;for(let z=o+k*12;z<o+k*12+12;z+=4){for(let y=0;y<4;y++)F[z+y]=a[z+y];nlerp(F,z,b,z,x)}}
    c.fingers(i,F,1);c.write();c.root.updateMatrixWorld(true);
    // a fingertip that would go through the arm rest is opened until it lies on it
    const cap=(this.cap??={})[q]??=[0,0,0,0,0];for(let r=0;r<3;r++){let ch=false;for(let k=0;k<5;k++){const n=FN[k],b3=c.b[n+'_03_'+q],b2_=c.b[n+'_02_'+q];if(!b3)continue;a1.setFromMatrixPosition(b3.matrixWorld);b1.setFromMatrixPosition(b2_.matrixWorld);a2.copy(a1).sub(b1).normalize();const y=a1.y+a2.y*.022-Math.abs(a2.y)*0,lo=Y0+REST+.007,m=Math.min(y,a1.y)-lo;if(m<-.0006&&C[k]>.01){C[k]=Math.max(0,C[k]+m*7);ch=true;const v=C[k],a=v<.5?HAND.open:HAND.relax,b=v<.5?HAND.relax:HAND.fist,x=v<.5?v*2:v*2-1;for(let z=o+k*12;z<o+k*12+12;z+=4){for(let y_=0;y_<4;y_++)F[z+y_]=a[z+y_];nlerp(F,z,b,z,x)}}}if(!ch)break;c.fingers(i,F,1);c.write()}
    c.ext=true}
  // the last small movements: hand, finger, seconds from now, how much
  twitch(q,k,at,v=.35){this.tw.push([q,k,this.t+at,v])}
  dispose(){this.st?.dispose()}}
// ways to pull, for one side (a: that arm, b: the other, u: up, t: twist, r: arch of the back, below 0 he throws himself forward, l and m: legs)
const PULL=[{a:1,b:-.25,u:.5,t:.9,r:.35,l:.8,m:.1},{a:.9,b:.9,u:.8,t:.12,r:1,l:.7,m:.7},{a:.55,b:.45,u:.2,t:.25,r:-.95,l:.3,m:.5},{a:.2,b:.9,u:.9,t:.6,r:.6,l:1,m:-.2},{a:.7,b:.2,u:.35,t:-.7,r:.2,l:.2,m:1}];
// places on the chair, in metres: wrist (out, up, forward), how the back is laid against the rest, neck
const FN=['index','middle','ring','pinky','thumb'],REST=.614;
const WR=[.335,.664,.015],LEAN=[-.17,-.09,-.05],NECK=[0,0];let PEL=-.10;export const TUNE={WR,LEAN,NECK,set PEL(v){PEL=v},get PEL(){return PEL}};
// left and right side of the head at the height of the clamp
function skinSpan(ch,y,z){let a=-.074,b=.074;const v=V(),L=[9,-9];for(const m of ch.meshes){if(!m.isSkinnedMesh||!m.visible||m.morphTargetDictionary?.blink===undefined)continue;const W=m.geometry.attributes.aW,n=m.geometry.attributes.position.count;for(let i=0;i<n;i++){if(W&&W.getX(i)>0)continue;m.getVertexPosition(i,v).applyMatrix4(m.matrixWorld);if(Math.abs(v.y-y)<.016&&Math.abs(v.z-z)<.022&&Math.abs(v.x)<.13){L[0]=Math.min(L[0],v.x);L[1]=Math.max(L[1],v.x)}}}if(L[0]<-.04)a=L[0];if(L[1]>.04)b=L[1];return[a,b]}
