// Search lights: one system for towers, the harbour, boats and the helicopter. Every beam is one instance of the same cone,
// ends where it meets something, and lays a bright pool there that follows the ground.
// G.search.lights [{id,on,p,dir,hit}] · lit(pos) 0..1 · aim(id,pos|null) · add({id,x,y,z,…}) · remove(id)
import * as THREE from 'three';
import {G} from '../core/game.js';import {model,A} from '../core/assets.js';import {GR} from '../core/physics.js';import {clamp,damp,rand,wrapPi,lerp} from '../core/util.js';import * as L from './layout.js';import {waterAt} from './water.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),MAX=20,PN=9,HALFA=.052,Y=new THREE.Vector3(0,1,0),Z=new THREE.Vector3(0,0,1);
let S=null;const a=V(),b=V(),q=new THREE.Quaternion(),M=new THREE.Matrix4(),one=V(1,1,1);
// ---------- drawing ----------
function beamMesh(){const R=20,H=8,P=[],T=[],I=[];for(let j=0;j<=H;j++)for(let i=0;i<=R;i++){const t=(j/H)**1.6,an=i/R*6.28318;P.push(Math.cos(an),Math.sin(an),0);T.push(t)}for(let j=0;j<H;j++)for(let i=0;i<R;i++){const k=j*(R+1)+i;I.push(k,k+1,k+R+1,k+1,k+R+2,k+R+1)}
  const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('t',new THREE.Float32BufferAttribute(T,1));g.setIndex(I);const at=(n,s)=>{const x=new THREE.InstancedBufferAttribute(new Float32Array(MAX*s),s);x.setUsage(THREE.DynamicDrawUsage);g.setAttribute(n,x);return x};const o=at('iO',4),d=at('iD',4),c=at('iC',4);g.instanceCount=0;
  const U={uT:{value:0},fd:{value:0},sn:{value:0}};const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:U,
   vertexShader:`attribute float t;attribute vec4 iO,iD,iC;varying vec3 w,n,ax,o;varying vec4 k;varying float s,vz;void main(){vec3 d=iD.xyz,x=normalize(cross(d,abs(d.y)>.95?vec3(1.,0.,0.):vec3(0.,1.,0.))),y=cross(d,x);float z=t*iD.w,r=iO.w+z*iC.w;vec3 rd=x*position.x+y*position.y;w=iO.xyz+d*z+rd*r;n=rd;ax=d;o=iO.xyz;s=z;k=vec4(iC.xyz,iD.w);vec4 p=viewMatrix*vec4(w,1.);vz=-p.z;gl_Position=projectionMatrix*p;}`,
   fragmentShader:`uniform float uT,fd,sn;varying vec3 w,n,ax,o;varying vec4 k;varying float s,vz;
    float h(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}float ns(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
    void main(){vec3 v=normalize(cameraPosition-w);vec3 vp=normalize(v-ax*dot(v,ax)+1e-5);float e=abs(dot(normalize(n),vp));
     float core=pow(e,2.6)*.75+pow(e,9.)*.6;                         // thick in the middle, nothing at the rim
     float f=1./(1.+s*.030+s*s*.00028),end=smoothstep(k.w,k.w*.90-1.,s)*.85+.15*smoothstep(k.w,k.w-.6,s);
     float d=.62+.75*ns(w*.10+vec3(uT*.12,-uT*.05,uT*.07))*ns(w*.31+vec3(-uT*.2,uT*.1,0.));
     vec3 g=w*vec3(3.6,2.6,3.6)+vec3(uT*.7,uT*3.2,uT*.4);float fl=smoothstep(.955,1.,h(floor(g)))*smoothstep(.5,.12,length(fract(g)-.5))*sn*smoothstep(46.,6.,vz);
     float along=pow(max(0.,dot(v,ax)),6.)*1.6;                      // brighter when it looks at you
     float c=core*f*end*d*(1.+along)*smoothstep(.4,6.,vz)*exp(-fd*vz*.55);gl_FragColor=vec4(k.rgb*(c+fl*core*f*2.2*end),1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}`});
  const mesh=new THREE.Mesh(g,m);mesh.frustumCulled=false;mesh.renderOrder=6;mesh.visible=false;G.scene.add(mesh);return{mesh,o,d,c,g,U}}
// the pool: one merged set of small grids, laid over ground, snow banks and walls
function poolMesh(){const N=PN*PN,P=new Float32Array(MAX*N*3),K=new Float32Array(MAX*N*3),I=[];for(let m=0;m<MAX;m++)for(let j=0;j<PN;j++)for(let i=0;i<PN;i++){const o=(m*N+j*PN+i)*3;K[o]=i/(PN-1)*2-1;K[o+1]=j/(PN-1)*2-1;if(i<PN-1&&j<PN-1){const k=m*N+j*PN+i;I.push(k,k+PN,k+1,k+1,k+PN,k+PN+1)}}
  const g=new THREE.BufferGeometry(),p=new THREE.BufferAttribute(P,3).setUsage(THREE.DynamicDrawUsage),k=new THREE.BufferAttribute(K,3).setUsage(THREE.DynamicDrawUsage);g.setAttribute('position',p);g.setAttribute('k',k);g.setIndex(I);const U={col:{value:new THREE.Color(1,1,1)},fd:{value:0}};
  const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.CustomBlending,blendSrc:THREE.DstColorFactor,blendDst:THREE.OneFactor,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-10,uniforms:U,vertexShader:'attribute vec3 k;varying vec3 v;varying float z;void main(){v=k;vec4 p=modelViewMatrix*vec4(position,1.);z=-p.z;gl_Position=projectionMatrix*p;}',
   // multiplies what is already there, so asphalt, snow and paint keep their own look, plus a breath of glare
   fragmentShader:'uniform vec3 col;uniform float fd;varying vec3 v;varying float z;void main(){float r=length(v.xy);float c=smoothstep(1.,.80,r)*(.72+.28*smoothstep(.75,0.,r))+.10*smoothstep(.99,.90,r)*smoothstep(.80,.92,r);gl_FragColor=vec4(col*c*v.z*exp(-fd*fd*z*z),1.);}'});
  const mesh=new THREE.Mesh(g,m);mesh.frustumCulled=false;mesh.renderOrder=3;mesh.visible=false;G.scene.add(mesh);return{mesh,p,k,P,K,g,U}}
// ---------- where they stand ----------
const roof=(x,z,y0=90)=>{const h=G.phys.ray({x,y:y0,z},{x:0,y:-1,z:0},y0+4,GR.WORLD);return h?h.y:null};
function sites(){const l=[],put=(id,x,z,yaw,o={})=>l.push({id,x,z,yaw,...o}),B=n=>L.BUILDINGS.filter(b=>b.style===n);
  for(const h of B('hq')){const w=h.w/2-1.2,d=h.d/2-1.2;put('hq_a',h.x+w,h.z+d,.6,{far:120});put('hq_b',h.x-w,h.z+d,-.7,{far:120});put('hq_c',h.x+w,h.z-d,2.3,{far:120})}
  for(const h of B('embassy'))put('embassy',h.x+h.w/2-1.2,h.z+h.d/2-1.2,.5,{far:80});
  const J=B('jay');for(const h of J){const k=h.h>20?'police':h.x>270&&h.z<-190?'barracks'+(h.z|0):h.z>250?'dock':h.x>340?'helipad':null;if(k&&!(k.startsWith('barracks')&&h.z<-220))put(k,h.x+h.w/2-1.2,h.z+h.d/2-1.2,h.z>250?0:.8,{far:85})}
  // harbour: one on each long pier, looking over the water
  for(const p of L.PIERS.slice(0,2))put('pier'+(p.x0|0),(p.x0+p.x1)/2+2,(p.z1??L.SEA+(p.len||60))-1.6,0,{far:95,near:14,sea:1});return l}
const HEAD=1.24;
function lamp(o){return{id:o.id,x:o.x,y:o.y,z:o.z,home:o.yaw||0,yaw:o.yaw||0,pit:-.35,vy:0,vp:0,on:false,k:0,far:o.far||90,near:o.near||22,span:o.span??1.25,sea:!!o.sea,r0:o.r0??.42,ha:o.ha||HALFA,p:V(o.x,o.y+HEAD,o.z),dir:V(0,-.3,1).normalize(),hit:{x:0,y:0,z:0,t:60,n:V(0,1,0),ok:false},target:null,go:null,wait:rand(0,3),ht:Math.random()*.2,err:V(),et:0,seed:Math.random()*99,flick:1,follow:o.follow||null,model:o.model!==false&&!o.follow,force:o.force||null,power:o.power||1,turn:o.turn||0,m:null,d:1e9}}
export function initSearch(){S=G.search={lights:[],on:false,
    /** 0..1 how brightly a spot is lit by any beam */
    lit(p){let r=0;if(!S.on)return 0;const px=p.x,py=(p.y||0)+.9,pz=p.z;for(const l of S.lights){if(l.k<.05)continue;const dx=px-l.p.x,dy=py-l.p.y,dz=pz-l.p.z,t=dx*l.dir.x+dy*l.dir.y+dz*l.dir.z;if(t<1||t>l.hit.t+3.5)continue;const R=l.r0+t*l.ha,d2=dx*dx+dy*dy+dz*dz-t*t,R1=R+.55;if(d2>R1*R1)continue;const e=clamp((R1-Math.sqrt(Math.max(0,d2)))/.9,0,1)*l.k;if(e>r)r=e}return r},
    /** point a light at a place, or give it back to its operator */
    aim(id,p){for(const l of S.lights)if(l.id===id){if(p)(l.target??=V()).set(p.x,p.y||0,p.z);else l.target=null;return l}return null},
    get(id){return S.lights.find(l=>l.id===id)},add(o){if(S.lights.length>=MAX)return null;const l=lamp(o);S.lights.push(l);if(l.model)dress(l);return l},remove(id){const i=S.lights.findIndex(l=>l.id===id);if(i>=0){const l=S.lights[i];l.m?.removeFromParent();if(l.pt)G.lights.remove(l.pt);S.lights.splice(i,1)}},
    nearest(p,r=160){let b=null,bd=r*r;for(const l of S.lights){const d=(l.p.x-p.x)**2+(l.p.z-p.z)**2;if(d<bd){bd=d;b=l}}return b}};model('prop_searchlight')}
function dress(l){const src=A.models.prop_searchlight;if(!src||src.scene.userData.missing||l.m)return;const m=l.m=src.scene.clone();m.position.set(l.x,l.y,l.z);l.pan=m.getObjectByName('pan');l.head=m.getObjectByName('head');m.traverse(o=>{if(o.isMesh){o.castShadow=false;const f=k=>k.name==='light_f'?(l.lens??=k.clone()):k;o.material=Array.isArray(o.material)?o.material.map(f):f(o.material)}});G.scene.add(m)}
// ---------- running ----------
let made=false,B=null,P=null;
function build(){made=true;B=beamMesh();P=poolMesh();for(const s of sites()){const y=roof(s.x,s.z);if(y===null)continue;S.add({...s,y})}}
// a place worth looking at: along the street in front, not the sky
function choose(l){const t=l.go??=V();for(let k=0;k<4;k++){const an=l.home+rand(-1,1)*l.span,r=lerp(l.near,l.far,Math.sqrt(Math.random()));t.set(l.p.x+Math.sin(an)*r,0,l.p.z+Math.cos(an)*r);if(l.sea&&t.z<L.SEA+6)t.z=L.SEA+rand(8,50);t.y=t.z>L.SEA?-2.4:Math.max(-2.4,L.groundAt(t.x,t.z));const dx=t.x-l.p.x,dy=t.y-l.p.y,dz=t.z-l.p.z,d=Math.hypot(dx,dy,dz),h=G.phys.ray(l.p,{x:dx/d,y:dy/d,z:dz/d},d,GR.WORLD);if(!h||h.t>d*.72)break}l.wait=0;l.nudge=0}
function drive(l,dt){let T=l.target,sp=.30,ac=1.1;if(l.follow){const f=l.follow(l);if(f===false){l.want=0}else{l.want=1;if(f)T=f}sp=l.turn||1.1;ac=l.turn?l.turn*4:3}
  if(T){ // somebody is being followed: a hand on the wheel, a little behind and never quite steady
    if((l.et-=dt)<0){l.et=rand(.5,1.3);const d=l.p.distanceTo(T)*.018;l.err.set(rand(-d,d),0,rand(-d,d))}a.copy(T).add(l.err);sp=Math.max(sp,.75);ac=Math.max(ac,2.2)}
  else{if(!l.go)choose(l);a.copy(l.go);const w=G.time*.7+l.seed;a.x+=Math.sin(w)*.5+Math.sin(w*2.7)*.18;a.z+=Math.cos(w*.83)*.5}
  const dx=a.x-l.p.x,dy=a.y-l.p.y,dz=a.z-l.p.z,yw=Math.atan2(dx,dz),pt=Math.atan2(dy,Math.hypot(dx,dz)),ey=wrapPi(yw-l.yaw),ep=pt-l.pit;
  // speeds up, slows down, slightly overshoots
  const wy=clamp(ey*1.9,-sp,sp),wp=clamp(ep*2.0,-sp*.6,sp*.6);l.vy+=clamp(wy-l.vy,-ac*dt,ac*dt);l.vp+=clamp(wp-l.vp,-ac*dt,ac*dt);l.yaw=wrapPi(l.yaw+l.vy*dt);l.pit=clamp(l.pit+l.vp*dt,-1.5,.35);
  if(!T&&Math.abs(ey)<.012&&Math.abs(ep)<.012){l.wait+=dt;if(!l.nudge&&l.wait>.9){l.nudge=1;if(Math.random()<.55){l.go.x+=rand(-4,4);l.go.z+=rand(-4,4)}}if(l.wait>(l.hold??=rand(1.8,5))){l.hold=undefined;choose(l)}}
  const c=Math.cos(l.pit);l.dir.set(Math.sin(l.yaw)*c,Math.sin(l.pit),Math.cos(l.yaw)*c)}
function feel(l){const m=l.far*1.9,H=l.hit;let h=G.phys.ray(l.p,l.dir,m,GR.WORLD),t=h?h.t:m;H.top=1e9;
  // a bank or a low wall: how high is it? Something thin (a post, a rail) does not stop the beam
  if(h&&Math.abs(h.n.y)<=.6&&l.d<120){const x=l.p.x+l.dir.x*t,y=l.p.y+l.dir.y*t,z=l.p.z+l.dir.z*t,q=Math.hypot(h.n.x,h.n.z)||1,d=G.phys.ray({x:x-h.n.x/q*.25,y:y+2.5,z:z-h.n.z/q*.25},{x:0,y:-1,z:0},4.5,GR.WORLD);if(d&&d.t>.05){const top=y+2.5-d.t;if(top>y-.1){H.top=top;const u=l.dir.y<-.02?(top-l.p.y)/l.dir.y:-1;if(top<L.groundAt(x,z)+.4&&u>0&&u<m){h={n:{x:0,y:1,z:0}};t=u}} // a kerb or a low edge of snow: the pool lies on top of it
    else{const o={x:l.p.x+l.dir.x*(t+.5),y:l.p.y+l.dir.y*(t+.5),z:l.p.z+l.dir.z*(t+.5)},g=G.phys.ray(o,l.dir,m-t-.5,GR.WORLD);if(g&&g.t>.02){h=g;t+=.5+g.t}else if(!g){h=null;t=m}}}}
  let ok=!!h;if(h)H.n.set(h.n.x,h.n.y,h.n.z);
  // the sea has no collider worth lighting
  if(l.dir.y<-.01){const s=(-2.4-l.p.y)/l.dir.y;if(s<t){const x=l.p.x+l.dir.x*s,z=l.p.z+l.dir.z*s;if(waterAt(x,z)){t=s;ok=true;H.n.set(0,1,0);H.sea=true}else H.sea=false}else H.sea=false}else H.sea=false;H.want=t;H.ok=ok;if(H.t>t||l.k<.05)H.t=t}
function lay(l,i){const fine=(l.hit.x-G.camera.position.x)**2+(l.hit.z-G.camera.position.z)**2<140*140,gh=(x,z,y)=>fine?L.groundAt(x,z):y;const N=PN*PN,o0=i*N*3,H=l.hit,K=P.K,A_=P.P;const cx=l.p.x+l.dir.x*H.t,cy=l.p.y+l.dir.y*H.t,cz=l.p.z+l.dir.z*H.t,flat=H.n.y>.6,up=flat&&cy>L.groundAt(cx,cz)+1.6,R=(l.r0+H.t*l.ha)*1.02,x=a.crossVectors(l.dir,Math.abs(l.dir.y)>.97?Z:Y).normalize(),y=b.crossVectors(x,l.dir).normalize(),dn=l.dir.dot(H.n),pw=l.k*Math.min(1,l.power)*(1.15+18/(12+H.t))*Math.min(1,-dn*2.2+.25);
  // the ground is read at every point close by, at nine points further off
  const num=(cx-l.p.x)*H.n.x+(cy-l.p.y)*H.n.y+(cz-l.p.z)*H.n.z,near=(cx-G.camera.position.x)**2+(cz-G.camera.position.z)**2<45*45,wet=H.sea||cz>L.SEA&&H.n.y>.9&&cy<-1;
  const at=(u,v)=>{const dx=l.dir.x*H.t+(x.x*u+y.x*v)*R,dy=l.dir.y*H.t+(x.y*u+y.y*v)*R,dz=l.dir.z*H.t+(x.z*u+y.z*v)*R,den=dx*H.n.x+dy*H.n.y+dz*H.n.z;let s=den<-1e-3?num/den:9;W=1;if(s>1.6||s<0){s=1.6;W=0}X=l.p.x+dx*s;Yy=l.p.y+dy*s;Zz=l.p.z+dz*s};
  const rough=flat&&!up&&!wet&&fine&&!near;if(rough)for(let q=0;q<9;q++){at(q%3-1,(q/3|0)-1);H9[q]=L.groundAt(X,Zz)}
  for(let j=0;j<PN;j++)for(let k=0;k<PN;k++){const o=o0+(j*PN+k)*3,u=K[o],v=K[o+1];at(u,v);let px=X,py=Yy,pz=Zz,w=pw*W;
    if(flat){let g;if(wet)g=waterAt(px,pz)?.y??-2.4;else if(up)g=cy;else if(rough){const a_=u+1,b_=v+1,i0=Math.min(1,a_|0),j0=Math.min(1,b_|0),f=a_-i0,h=b_-j0,q=j0*3+i0;g=(H9[q]*(1-f)+H9[q+1]*f)*(1-h)+(H9[q+3]*(1-f)+H9[q+4]*f)*h}else g=gh(px,pz,cy);if(Math.abs(g-cy)>2.2)w=0;else py=g;py+=near?.07:.11}else if(py>H.top){ // over the edge: the light goes on along the top, or away into the air
      const e=(H.top-l.p.y)/(py-l.p.y);if(e>1&&e<1.7){px=l.p.x+(px-l.p.x)*e;pz=l.p.z+(pz-l.p.z)*e}else w=0;if((px-cx)*H.n.x+(pz-cz)*H.n.z<-1.2)w=0;py=H.top+.05}else{px+=H.n.x*.05;py+=H.n.y*.05;pz+=H.n.z*.05;if(near&&py<L.groundAt(px,pz))w=0}
    A_[o]=px;A_[o+1]=py;A_[o+2]=pz;K[o+2]=w}}
let X=0,Yy=0,Zz=0,W=1;const H9=new Float32Array(9);
export function updateSearch(dt){if(!S||!G.camera)return;if(!made){if(!A.models.prop_searchlight||!G.started&&!G.player)return;build()}const cam=G.camera.position,night=clamp(Math.max(G.weather.lights*1.4,1-G.weather.day*2.2),0,1),dull=(G.weather.kind==='blizzard'||G.weather.kind==='fog')?.45:0,want=G.inside?0:Math.max(night,dull);
  attachments();let n=0,m=0,laid=false;const O=B.o.array,D=B.d.array,C=B.c.array;S.on=false;
  for(const l of S.lights){const d=l.d=Math.hypot(cam.x-l.p.x,cam.z-l.p.z);const far=d>330+l.far;const w=far?0:(l.want===0?0:1)*(l.force??want);l.k=damp(l.k,w,w>l.k?1.6:4,dt);l.on=l.k>.05;if(l.m)l.m.visible=d<170;if(!l.on&&d>200)continue;
    if(l.follow||d<330)drive(l,dt);if(l.pan&&d<170){l.pan.rotation.y=l.yaw;l.head.rotation.x=-l.pit;if(l.lens){l.lens.emissive.setRGB(1,.95,.84);l.lens.emissiveIntensity=.1+l.k*14}}
    if(!l.on){l.slot=-1;if(l.pt)l.pt.off=true;continue}S.on=true;if((l.ht-=dt)<0){l.ht=d<90?.06:d<170?.12:.24;feel(l)}const H=l.hit;H.t=damp(H.t,H.want??H.t,9,dt);H.x=l.p.x+l.dir.x*H.t;H.y=l.p.y+l.dir.y*H.t;H.z=l.p.z+l.dir.z*H.t;
    const o=n*4,k=l.k*l.power*.17*(1+(G.scene.fog?.density||0)*28);O[o]=l.p.x+l.dir.x*.34;O[o+1]=l.p.y+l.dir.y*.34;O[o+2]=l.p.z+l.dir.z*.34;O[o+3]=l.r0;D[o]=l.dir.x;D[o+1]=l.dir.y;D[o+2]=l.dir.z;D[o+3]=H.t;C[o]=.80*k;C[o+1]=.92*k;C[o+2]=1.0*k;C[o+3]=l.ha;n++;
    if(H.ok&&(H.x-cam.x)**2+(H.z-cam.z)**2<240*240){const qd=(H.x-cam.x)**2+(H.z-cam.z)**2;l.age=(l.age||0)+1;if(l.slot!==m||qd<70*70||l.age>(qd<140*140?1:3)){lay(l,m);l.slot=m;l.age=0;laid=true}m++;
      // the snow throws the light back on whoever stands in it. High and weak: on the ground it is multiplied by the pool, and more than this burns the snow white
      const near=qd<80*80;if(near){l.pt??=G.lights.add({x:0,y:0,z:0,c:0xdfeaff,i:0,r:16,pri:.5});l.pt.off=false;l.pt.x=H.x-l.dir.x*2.2;l.pt.y=H.y+3.7;l.pt.z=H.z-l.dir.z*2.2;l.pt.i=l.k*(l.lift??14)*Math.min(1,l.power)*clamp((80-Math.sqrt(qd))/18,0,1)}else if(l.pt)l.pt.off=true}else{l.slot=-1;if(l.pt)l.pt.off=true}}
  B.g.instanceCount=n;B.mesh.visible=n>0;P.mesh.visible=m>0;P.g.setDrawRange(0,m*(PN-1)*(PN-1)*6);if(n){B.o.needsUpdate=B.d.needsUpdate=B.c.needsUpdate=true;B.U.uT.value=G.time%900;B.U.fd.value=G.scene.fog?.density||0;B.U.sn.value=/snow|blizzard/.test(G.weather.kind)?1:.12;const v=G.weather.day;P.U.col.value.setRGB(...(S.pool||[1.9,2.1,2.3])).multiplyScalar(1-.75*v);P.U.fd.value=G.scene.fog?.density||0}if(laid){P.p.needsUpdate=P.k.needsUpdate=true}}
// lights that ride on something
const boatF=v=>l=>{if(v.gone||v.dead)return false;const f=v.fwd();l.p.copy(v.obj.localToWorld(a.set(0,2.75,.45)));l.home=Math.atan2(f.x,f.z);const w=G.time*.35+l.seed,an=l.home+Math.sin(w)*.6+Math.sin(w*2.3)*.12,r=26+9*Math.sin(w*.6);return b.set(l.p.x+Math.sin(an)*r,-2.4,l.p.z+Math.cos(an)*r)};
function attachments(){const h=G.life?.heli&&typeof G.life.heli==='object'?G.life.heli:null;if(h&&h.p&&h.s){if(h.cone)h.cone.visible=false;if(h.disc)h.disc.visible=false;if(!S.get('heli'))S.add({id:'heli',x:h.p.x,y:h.p.y,z:h.p.z,far:130,r0:.3,ha:.062,power:1.25,follow:l=>{const H=G.life?.heli;if(!H||!H.p)return false;l.p.copy(H.p);l.p.y-=1.1;return b.copy(l.target||H.s)}})}else if(S.get('heli'))S.remove('heli');
  for(const v of G.vehicles)if(v.id==='boat'&&!v.sl&&(v.auto||v.unit||v.occ[0]&&v.occ[0]!==G.player)&&S.lights.length<12){v.sl='boat'+v.n;S.add({id:v.sl,x:v.pos.x,y:v.pos.y+2,z:v.pos.z,far:60,r0:.14,ha:.06,power:.8,follow:boatF(v)})}for(const l of[...S.lights])if(l.id.startsWith('boat')&&!G.vehicles.some(v=>v.sl===l.id))S.remove(l.id)}
