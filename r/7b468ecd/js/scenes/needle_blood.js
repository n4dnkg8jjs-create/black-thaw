// Blood for the needle room, worked out and not painted on by hand. Three small solvers that hand their liquid to each other:
//   Skin  drops on the surface of head, neck and collar. They hang on until they are heavy enough, run along the skin by its real slope and the real
//         direction of gravity, follow older wet paths, take each other in, lose what they leave behind, and let go where the skin turns under.
//   Air   what leaves the skin: a jet that starts as a thread, is held together by its own surface, breaks into drops, falls and lands.
//   Pool  liquid on the floor: a height field that creeps outwards only where it stands higher than the edge can hold.
// Drops on the skin live on a map wrapped round the body in bind-pose space (angle round the neck's axis, height), so they stay on the skin however the head moves,
// and the same map colours skin, hair and collar. Every bit carries the time it was last wet: it dries from the edges inwards, darker and dull.
// Red: deep where it stands, bright where it is thin.
import * as THREE from 'three';
import {G} from '../core/game.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),PI2=Math.PI*2,clamp=(x,a,b)=>x<a?a:x>b?b:x,ss=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
let sd=7;const R=(a=1,b)=>{sd=(sd*16807)%2147483647;const k=sd/2147483647;return b===undefined?k*a:a+(b-a)*k};
const NU=320,NV=256,ZC=-.02,Y0R=1.26,HR=.58,TS=36,MAXD=120; // map: centre line z, lowest height, height, seconds the clock of the map can hold
const DEEP=new THREE.Color(.085,.0020,.0017);
export const GLSL=`uniform sampler2D uBT,uBL;uniform vec2 uBC;float uBG=0.;vec2 uBD=vec2(0.);
vec2 bMap(vec3 p){return vec2(atan(p.x,p.z-(${ZC.toFixed(3)}))*.159154943+.5,(p.y-${Y0R.toFixed(3)})/${HR.toFixed(3)});}
vec3 bAt(vec2 q){vec4 a=textureLod(uBT,q,0.);float l=textureLod(uBL,q,0.).r,age=max(0.,uBC.x-a.g*${TS.toFixed(1)}),L=smoothstep(.10,.80,l);return vec3(max(a.r*(.42+.58*exp(-age*.16)),L),age*(1.-L),L);}
void bloodOn(vec3 p,inout vec3 c,inout float ro,inout float bump,float k){vec3 px=dFdx(p),py=dFdy(p);if(uBC.y<.5)return;float rad=length(vec2(p.x,p.z-(${ZC.toFixed(3)})));vec2 q=bMap(p);if(rad>.25||q.y<.002||q.y>.998)return;
 vec3 a=bAt(q);float hx=bAt(bMap(p+px)).x-a.x,hy=bAt(bMap(p+py)).x-a.x;float al=smoothstep(.035,.15,a.x)*smoothstep(.25,.21,rad),dr=1.-exp(-a.y*.085);
 vec3 bc=mix(vec3(.175,.0100,.0075),vec3(.058,.0020,.0017),smoothstep(.07,.42,a.x));bc=mix(bc,bc*vec3(.62,.62,.60)+vec3(.0050,.0016,.0010),dr);
 c=mix(c,bc+c*.12*(1.-smoothstep(.08,.35,a.x)),al*mix(.90,.98,k));ro=mix(ro,mix(mix(.34,.07,k),.50,dr),al);uBG=al;uBD=vec2(hx,hy)*.0013*k*(1.-.6*dr);}
`;
// ---------------------------------------------------------------- the skin as a map
class Skin{
  constructor(ch){this.ch=ch;const r=this.r=new Float32Array(NU*NV);const q=[V(),V(),V()];for(const m of ch.meshes){if(!m.isSkinnedMesh||!m.visible||/hair|mask|face_|glove|hand|feet|shoe/.test(m.name+[].concat(m.material)[0].name))continue;const g=m.geometry,P=g.attributes.position,W=g.attributes.aW,I=g.index,n=I?I.count:P.count;
      for(let t=0;t<n;t+=3){let bad=false;const u=[],v=[],d=[];for(let j=0;j<3;j++){const i=I?I.getX(t+j):t+j;if(W&&W.getX(i)>0){bad=true;break}q[j].fromBufferAttribute(P,i);const x=q[j].x,z=q[j].z-ZC;d[j]=Math.hypot(x,z);if(d[j]>.26||d[j]<.004){bad=true;break}u[j]=(Math.atan2(x,z)/PI2+.5)*NU;v[j]=(q[j].y-Y0R)/HR*NV;if(j){while(u[j]-u[0]>NU/2)u[j]-=NU;while(u[j]-u[0]<-NU/2)u[j]+=NU}}if(bad)continue;
        const a=Math.max(0,Math.ceil(Math.min(...v)-.5)),b=Math.min(NV-1,Math.floor(Math.max(...v)+.5)),c0=Math.ceil(Math.min(...u)-.5),c1=Math.floor(Math.max(...u)+.5),D=(v[1]-v[2])*(u[0]-u[2])+(u[2]-u[1])*(v[0]-v[2]);if(Math.abs(D)<1e-9||c1-c0>NU/3)continue;
        for(let y=a;y<=b;y++)for(let x=c0;x<=c1;x++){const w0=((v[1]-v[2])*(x-u[2])+(u[2]-u[1])*(y-v[2]))/D,w1=((v[2]-v[0])*(x-u[2])+(u[0]-u[2])*(y-v[2]))/D,w2=1-w0-w1;if(w0<-.15||w1<-.15||w2<-.15)continue;const k=y*NU+((x%NU)+NU)%NU,h=w0*d[0]+w1*d[1]+w2*d[2];if(h>r[k])r[k]=h}}}
    for(let k=0;k<6;k++){const o=r.slice();for(let y=0;y<NV;y++)for(let x=0;x<NU;x++)if(!o[y*NU+x]){let s=0,n=0;for(const[a,b]of[[1,0],[NU-1,0],[0,1],[0,-1]]){const w=y+b;if(w<0||w>=NV)continue;const h=o[w*NU+(x+a)%NU];if(h){s+=h;n++}}if(n)r[y*NU+x]=s/n}}
    // the grain of the skin: how hard a place holds on to a drop
    this.hold=new Float32Array(NU*NV);for(let i=0;i<NU*NV;i++)this.hold[i]=.55+R(.9);this.wet=new Float32Array(NU*NV);
    this.bone=['Head','neck_01','spine_03'].map(n=>{const m=ch.meshes.find(m=>m.isSkinnedMesh&&m.skeleton.bones.includes(ch.b[n])),i=m.skeleton.bones.indexOf(ch.b[n]);return{b:ch.b[n],I:m.skeleton.boneInverses[i].clone().multiply(m.bindMatrix),M:new THREE.Matrix4(),Q:new THREE.Matrix4(),g:V()}})}
  frame(){for(const k of this.bone){k.M.multiplyMatrices(k.b.matrixWorld,k.I);k.Q.copy(k.M).invert();const e=k.M.elements,s=Math.hypot(e[4],e[5],e[6])||1;k.g.set(-e[1]/s,-e[5]/s,-e[9]/s)}} // gravity as the bind pose sees it
  of(y){return this.bone[y>1.565?0:y>1.525?1:2]}
  at(u,y){u=(u%1+1)%1*NU;const v=clamp((y-Y0R)/HR*NV,0,NV-1.01),x=Math.floor(u),j=Math.floor(v),a=u-x,b=v-j,r=this.r,x1=(x+1)%NU,x0=x%NU,k=j*NU;return(r[k+x0]*(1-a)+r[k+x1]*a)*(1-b)+(r[k+NU+x0]*(1-a)+r[k+NU+x1]*a)*b}
  cell(u,y){return Math.floor(clamp((y-Y0R)/HR*NV,0,NV-1))*NU+Math.floor((u%1+1)%1*NU)%NU}
  point(u,y,o,h=0){const a=(u-.5)*PI2,r=this.at(u,y)+h;return o.set(Math.sin(a)*r,y,ZC+Math.cos(a)*r)}
  coord(p){return[Math.atan2(p.x,p.z-ZC)/PI2+.5,p.y]}
  world(p,o,y=p.y){return o.copy(p).applyMatrix4(this.of(y).M)}}
// ---------------------------------------------------------------- the two pictures of it: what is left behind, what is there right now
const QV=`attribute vec4 iA;attribute vec4 iB;varying vec2 vL;varying vec3 vR;varying float vK;uniform vec2 uS;
void main(){vec2 s=vec2(iB.z,${HR.toFixed(3)}),a=iA.xy*s,b=iA.zw*s,d=b-a;float l=length(d);vec2 t=l>1e-7?d/l:vec2(0.,1.),n=vec2(-t.y,t.x);float R=max(iB.x,iB.y)*1.25;vec2 q=position.xy;vec2 p=(q.x<0.?a:b)+t*q.x*R+n*q.y*R;vL=vec2(dot(p-a,t),dot(p-a,n));vR=vec3(iB.xy,l);vK=iB.w;gl_Position=vec4(p/s*2.-1.,0.,1.);}`;
const QF=`varying vec2 vL;varying vec3 vR;varying float vK;uniform float uT;uniform float uLive;void main(){float t=vR.z>1e-7?clamp(vL.x/vR.z,0.,1.):0.,r=mix(vR.x,vR.y,t),d=length(vec2(vL.x-t*vR.z,vL.y))/max(r,1e-6);if(d>1.25)discard;
 float h=uLive>.5?max(0.,1.-d*d*.70):sqrt(max(0.,1.-d*d))*.9;gl_FragColor=vec4(h*vK,d<1.?uT:0.,0.,1.);}`;
class Paint{
  constructor(size){const o={type:THREE.UnsignedByteType,format:THREE.RGBAFormat,depthBuffer:false,stencilBuffer:false,generateMipmaps:false,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,wrapS:THREE.RepeatWrapping,colorSpace:THREE.NoColorSpace};this.trail=new THREE.WebGLRenderTarget(size,size,o);this.live=new THREE.WebGLRenderTarget(size,size,o);
    const mk=(n,live)=>{const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3]);const a=new THREE.InstancedBufferAttribute(new Float32Array(n*4),4),b=new THREE.InstancedBufferAttribute(new Float32Array(n*4),4);a.setUsage(THREE.DynamicDrawUsage);b.setUsage(THREE.DynamicDrawUsage);g.setAttribute('iA',a);g.setAttribute('iB',b);g.instanceCount=0;
      const m=new THREE.ShaderMaterial({vertexShader:QV,fragmentShader:QF,uniforms:{uT:{value:0},uLive:{value:live?1:0},uS:{value:new THREE.Vector2()}},depthTest:false,depthWrite:false,side:THREE.DoubleSide,blending:THREE.CustomBlending,blendEquation:live?THREE.AddEquation:THREE.MaxEquation,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor}),o=new THREE.Mesh(g,m);o.frustumCulled=false;const s=new THREE.Scene();s.add(o);return{g,a,b,m,s,n,k:0}};this.t=mk(420,false);this.l=mk(MAXD*2,true);this.cam=new THREE.OrthographicCamera(-1,1,1,-1,0,1);this.first=true}
  // a stroke from u,y to u,y (metres round the body: w)
  put(L,u0,y0,u1,y1,r0,r1,w,k=1){while(u1-u0>.5)u1-=1;while(u1-u0<-.5)u1+=1;const one=(a,b)=>{if(L.k>=L.n)return;L.a.setXYZW(L.k,a,(y0-Y0R)/HR,b,(y1-Y0R)/HR);L.b.setXYZW(L.k,r0,r1,w,k);L.k++};one(u0,u1);const lo=Math.min(u0,u1),hi=Math.max(u0,u1);if(lo<.02)one(u0+1,u1+1);else if(hi>.98)one(u0-1,u1-1)}
  flush(t){const r=G.engine.r||G.engine.renderer,o=r.getRenderTarget(),ac=r.autoClear,al=r.getClearAlpha(),cc=r.getClearColor(new THREE.Color()),x=r.xr.enabled,sh=r.shadowMap.autoUpdate;r.autoClear=false;r.shadowMap.autoUpdate=false;r.setClearColor(0,0);
    for(const[L,T,clr]of[[this.t,this.trail,this.first],[this.l,this.live,true]]){if(!L.k&&!clr&&!0)continue;r.setRenderTarget(T);if(clr)r.clear(true,false,false);if(L.k){L.g.instanceCount=L.k;L.a.needsUpdate=L.b.needsUpdate=true;L.m.uniforms.uT.value=clamp(t/TS,0,1);r.render(L.s,this.cam)}L.k=0}
    this.first=false;r.setRenderTarget(o);r.autoClear=ac;r.shadowMap.autoUpdate=sh;r.setClearColor(cc,al)}
  dispose(){this.trail.dispose();this.live.dispose();for(const L of[this.t,this.l]){L.g.dispose();L.m.dispose()}}}
// ---------------------------------------------------------------- the floor
class Pool{
  constructor(x,z,y,size=.95,n=112,dr=null){this.n=n;this.size=size;this.x=x;this.z=z;this.y=y;this.h=new Float32Array(n*n);this.e=new Float32Array(n*n);for(let i=0;i<n*n;i++)this.e[i]=.55+R(.55);for(let k=0;k<2;k++){const o=this.e.slice();for(let j=1;j<n-1;j++)for(let i=1;i<n-1;i++){const q=j*n+i;this.e[q]=(o[q]*2+o[q-1]+o[q+1]+o[q-n]+o[q+n])/6}}
    // the floor falls towards the drain, and the joints between the tiles lie a little lower: it finds its way along them, and is gone where the grate is
    if(dr){const b=this.b=new Float32Array(n*n),s=this.sk=new Uint8Array(n*n),c=size/n;for(let j=0;j<n;j++)for(let i=0;i<n;i++){const q=j*n+i,X=x+(i+.5-n/2)*c,Z=z+(j+.5-n/2)*c,g=v=>{const k=Math.abs(((v/dr.tile)%1+1)%1-.5)*2;return Math.max(0,(k-(1-.016/dr.tile))/(.016/dr.tile))},w=Math.max(g(X-dr.ox),g(Z-dr.oz)),D=Math.abs(X-dr.x)-dr.w/2;b[q]=Math.max(0,D)*dr.fall-w*.30+(this.e[q]-.8)*.25;this.e[q]*=1-.60*w;if(D<0&&Math.abs(Z-dr.z)<dr.l/2)s[q]=1}}
    this.box=[n,0,n,0];const D=this.d=new Uint8Array(n*n);this.tx=new THREE.DataTexture(D,n,n,THREE.RedFormat);this.tx.magFilter=this.tx.minFilter=THREE.LinearFilter;this.tx.unpackAlignment=1;this.tx.needsUpdate=true;
    const m=new THREE.MeshStandardMaterial({color:DEEP,roughness:.06,metalness:0,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-6}),tx={value:this.tx};m.onBeforeCompile=s=>{s.uniforms.uH=tx;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vQ;').replace('#include <begin_vertex>','#include <begin_vertex>\nvQ=uv;');s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>\nuniform sampler2D uH;varying vec2 vQ;float hh(vec2 q){const float e=.75/${n.toFixed(1)};return(texture2D(uH,q).r*2.+texture2D(uH,q+vec2(e,e)).r+texture2D(uH,q+vec2(-e,e)).r+texture2D(uH,q+vec2(e,-e)).r+texture2D(uH,q-e).r)/6.;}float gH;`).replace('#include <map_fragment>',`gH=hh(vQ);float al=smoothstep(.055,.085,gH);if(al<.01)discard;diffuseColor.rgb=mix(vec3(.150,.0080,.0062),diffuseColor.rgb,smoothstep(.07,.20,gH));diffuseColor.a=al;`)
        .replace('#include <normal_fragment_maps>',`{float H=smoothstep(.05,.24,gH)*.0022;vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx);float dt=dot(sx,r1),l=abs(dt);if(l>1e-12){vec3 q=sign(dt)*(dFdx(H)*r1+dFdy(H)*r2)/l;q*=min(1.,.8/max(1e-4,length(q)));normal=normalize(normal-q);}}`)};
    this.o=new THREE.Mesh(new THREE.PlaneGeometry(size,size).rotateX(-Math.PI/2),m);this.o.position.set(x,y+.0125,z);this.o.receiveShadow=true;this.o.renderOrder=2;this.o.visible=false;G.scene.add(this.o);this.vol=0}
  has(x,z){return Math.abs(x-this.x)<this.size*.46&&Math.abs(z-this.z)<this.size*.46}
  add(x,z,v,r=.006){const n=this.n,c=this.size/n,i0=(x-this.x)/c+n/2,j0=(z-this.z)/c+n/2,k=Math.max(1,r/c),L=[];let s=0;for(let j=Math.floor(j0-k);j<=j0+k;j++)for(let i=Math.floor(i0-k);i<=i0+k;i++){if(i<2||j<2||i>n-3||j>n-3)continue;const w=Math.max(0,1-((i+.5-i0)**2+(j+.5-j0)**2)/(k*k+.4));if(w>0){L.push([j*n+i,w]);s+=w}this.box[0]=Math.min(this.box[0],i-2);this.box[1]=Math.max(this.box[1],i+2);this.box[2]=Math.min(this.box[2],j-2);this.box[3]=Math.max(this.box[3],j+2)}for(const[q,w]of L)this.h[q]+=v*w/s;this.vol+=v;this.live=1.5;this.o.visible=true}
  update(dt){if(!(this.live>0))return;this.live-=dt;const n=this.n,h=this.h,e=this.e,b=this.box,B=this.b;let mv=0;for(let it=0;it<3;it++){for(let j=Math.max(2,b[2]);j<=Math.min(n-3,b[3]);j++)for(let i=Math.max(2,b[0]);i<=Math.min(n-3,b[1]);i++){const q=j*n+i,a=h[q];if(a<.02)continue;for(const o of[1,-1,n,-n]){const sl=B?B[q]-B[q+o]:0,d=h[q]-h[q+o]+sl;if(d<=0)continue;if(h[q+o]<.02&&h[q]+sl*1.6<e[q+o]*(B?.62:1))continue;const f=Math.min(d*.5,d*.17,B?Math.max(0,h[q]-.11):9);if(f<=0)continue;h[q]-=f;if(B&&this.sk[q+o]){this.gone=(this.gone||0)+f;h[q+o]=Math.max(h[q+o],.075);continue}h[q+o]+=f;mv+=f}}}
    if(mv>.002){this.live=Math.max(this.live,.3);if(b[0]>2){b[0]--}if(b[1]<n-3)b[1]++;if(b[2]>2)b[2]--;if(b[3]<n-3)b[3]++}
    const D=this.d;for(let i=0;i<n*n;i++)D[i]=Math.min(255,h[i]*75);this.tx.needsUpdate=true}
  dispose(){G.scene.remove(this.o);this.o.geometry.dispose();this.o.material.dispose();this.tx.dispose()}}
// ---------------------------------------------------------------- in the air
const NA=240;
class Air{
  constructor(){const s=new THREE.SphereGeometry(1,10,8),p=s.attributes.position,e=new Float32Array(p.count);for(let i=0;i<p.count;i++)e[i]=p.getY(i)>1e-4?1:0;const g=this.g=new THREE.InstancedBufferGeometry();g.index=s.index;g.setAttribute('position',p);g.setAttribute('normal',s.attributes.normal);g.setAttribute('aE',new THREE.BufferAttribute(e,1));this.a=new THREE.InstancedBufferAttribute(new Float32Array(NA*4),4);this.b=new THREE.InstancedBufferAttribute(new Float32Array(NA*4),4);this.a.setUsage(THREE.DynamicDrawUsage);this.b.setUsage(THREE.DynamicDrawUsage);g.setAttribute('iA',this.a);g.setAttribute('iB',this.b);g.instanceCount=0;
    const m=this.m=new THREE.MeshStandardMaterial({color:DEEP,roughness:.07,metalness:0});m.onBeforeCompile=q=>{q.vertexShader=q.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 iA,iB;attribute float aE;').replace('#include <beginnormal_vertex>',`vec3 dD=iB.xyz-iA.xyz;float dL=length(dD);vec3 dY=dL>1e-6?dD/dL:vec3(0.,1.,0.),dX=normalize(abs(dY.y)<.9?cross(dY,vec3(0.,1.,0.)):cross(dY,vec3(1.,0.,0.))),dZ=cross(dX,dY);vec3 objectNormal=dX*normal.x+dY*normal.y+dZ*normal.z;`).replace('#include <begin_vertex>','vec3 transformed=mix(iA.xyz,iB.xyz,aE)+objectNormal*mix(iA.w,iB.w,aE);')};
    this.o=new THREE.Mesh(g,m);this.o.frustumCulled=false;this.o.castShadow=false;G.scene.add(this.o);this.L=[]}
  add(p,v,r,link=null,k=0){if(this.L.length>=NA)return null;const d={p:p.clone(),v:v.clone(),r,t:0,to:link&&!link.dead?link:null,k,dead:false};this.L.push(d);return d}
  update(dt,land){const L=this.L;for(const d of L){d.t+=dt;d.v.y-=9.81*dt;d.v.multiplyScalar(1-Math.min(.5,dt*(.0011/d.r)*.8));if(d.hang){d.v.set(0,0,0);if((d.hang-=dt)<=0)d.hang=0}}
    // the thread: neighbours pull each other along until they are too far apart
    for(const d of L){const o=d.to;if(!o)continue;if(o.dead){d.to=null;continue}const x=o.p.x-d.p.x,y=o.p.y-d.p.y,z=o.p.z-d.p.z,l=Math.hypot(x,y,z),m=(d.r+o.r);if(l>m*5.2||d.t>.16){d.to=null;continue}const f=Math.min(.5,dt*9);for(const a of['x','y','z']){const q=(o.v[a]-d.v[a])*f*.5;d.v[a]+=q;o.v[a]-=q}}
    for(const d of L){const q=d.v.length()*dt;d.p.addScaledVector(d.v,dt);if(d.t>2.2||land(d,q))d.dead=true}
    let n=0;for(let i=0;i<L.length;i++){const d=L[i];if(d.dead)continue;L[n++]=d}L.length=n;
    for(let i=0;i<n;i++){const d=L[i],o=d.to;this.a.setXYZW(i,d.p.x,d.p.y,d.p.z,d.r);if(o)this.b.setXYZW(i,o.p.x,o.p.y,o.p.z,o.r*.8);else{const s=Math.min(.016,d.v.length()*.0075),l=d.v.length()||1;this.b.setXYZW(i,d.p.x-d.v.x/l*s,d.p.y-d.v.y/l*s,d.p.z-d.v.z/l*s,d.r*(s>.003?.45:.8))}}this.g.instanceCount=n;this.a.needsUpdate=this.b.needsUpdate=true;this.o.visible=n>0}
  dispose(){G.scene.remove(this.o);this.g.dispose();this.m.dispose()}}
// ---------------------------------------------------------------- all of it
const p0=V(),p1=V(),p2=V(),tu=V(),ty=V(),nn=V(),v0=V(),g0=V();
export class NeedleBlood{
  // o: {pool:{x,z}, y0: floor, bodies(): [[a, b, radius, bone], ...] things under him that catch drops, size: map}
  constructor(ch,o={}){this.ch=ch;this.o=o;this.S=new Skin(ch);this.P=new Paint(o.size||1024);this.A=new Air();this.F=o.pool?new Pool(o.pool.x,o.pool.z,o.y0||0,o.pool.size,o.pool.n,o.pool.drain):null;this.D=[];this.t=0;this.u={uBT:{value:this.P.trail.texture},uBL:{value:this.P.live.texture},uBC:{value:new THREE.Vector2(0,0)}};this.GLSL=GLSL;this.ms=0;this.marks=0;this.soak=0;this.late=[]}
  // the clothes and the hair take the same map
  hook(ms){for(const mesh of ms)for(const m of[].concat(mesh.material)){if(m.userData.nb)continue;m.userData.nb=1;const f=m.onBeforeCompile,k=m.customProgramCacheKey,hair=/hair/.test(m.name),u=this.u;m.onBeforeCompile=(s,r)=>{f.call(m,s,r);Object.assign(s.uniforms,u);s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\n'+GLSL).replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>\n{float nb=0.;bloodOn(vRest,diffuseColor.rgb,roughnessFactor,nb,${hair?'.35':'.12'});}`)};m.customProgramCacheKey=()=>k.call(m)+'|nblood'+(hair?1:0);m.needsUpdate=true}}
  // ---- a drop on the skin at a place in bind-pose space. m in cubic millimetres ----
  drop(u,y,m){const D=this.D;for(const d of D){const w=(this.S.at(d.u,d.y)||.08)*PI2;let du=Math.abs(d.u-u);if(du>.5)du=1-du;if(Math.hypot(du*w,d.y-y)<(rad(d.m)+rad(m))*.8){d.m+=m;return d}}if(D.length>=MAXD){let k=D[0];for(const d of D)if(d.m<k.m)k=d;k.m=0}const d={u,y,m,vu:0,vy:0,pu:u,py:y,h:0,t:0};D.push(d);return d}
  // everything the wound gives this frame. E: point of the edge in bind-pose space as a function of the angle; Q: mm3 a second that well over the edge; jet: 0..1 pressure
  wound(dt,E,Q,jet){this.acc=(this.acc||0)+Q*dt;const g=this.S.bone[0].g;let lo=Math.atan2(g.z,g.y);while(this.acc>1.1){const m=Math.min(this.acc,1.1+R(1.6));this.acc-=m;const a=lo+(R()+R()-1)*1.15,p=E(a,p0,.0009),[u,y]=this.S.coord(p);this.drop(u,y,m)}
    if(jet>.02){this.jc=(this.jc||0)+dt*jet*190;const J=this.J??=[{a:.9,w:.62},{a:-.55,w:.5},{a:2.7,w:.28}].map(j=>({...j,l:null,s:R(9)}));while(this.jc>1){this.jc--;let q=R(),j=J[0];for(const x of J){q-=x.w/1.4;if(q<=0){j=x;break}}
        const T=this.t,a=j.a+.16*Math.sin(T*23+j.s)+.05*Math.sin(T*71+j.s*2);E(a,p0,0);const k=this.S.bone[0];p1.set(.62+.12*Math.sin(T*31+j.s),Math.cos(a)*.80,Math.sin(a)*.80).normalize().transformDirection(k.M);const fine=R()<.34,sp=(fine?R(.7,1.7):1.55)*Math.sqrt(jet)*(1+.10*Math.sin(T*47+j.s));p2.copy(p0).applyMatrix4(k.M);p1.multiplyScalar(sp);if(fine){p1.x+=R(-.35,.35);p1.y+=R(-.3,.35);p1.z+=R(-.35,.35)}const r=fine?R(.00022,.0005):R(.0005,.00095)*(.7+.5*jet),d=this.A.add(p2,p1,r,fine?null:j.l,0);if(!fine)j.l=d}}}
  // the solver on the skin
  run(dt){const S=this.S,D=this.D,W=this.S.wet;const sub=2,h=dt/sub;for(let k=0;k<sub;k++)for(const d of D){if(d.m<=0)continue;d.t+=h;const w=(S.at(d.u,d.y)||.08)*PI2,e=.0032,eu=e/w,r=rad(d.m);
        // slope of the skin here, over about the size of the drop
        S.point(d.u,d.y,p0);S.point(d.u+eu,d.y,p1).sub(S.point(d.u-eu,d.y,p2));tu.copy(p1).normalize();S.point(d.u,d.y+e,p1).sub(S.point(d.u,d.y-e,p2));const jump=p1.length();ty.copy(p1).normalize();nn.crossVectors(ty,tu).normalize();if(nn.x*p0.x+nn.z*(p0.z-ZC)<0)nn.negate();const g=S.of(d.y).g,under=nn.dot(g);let gu=g.dot(tu),gy=g.dot(ty);
        const c=S.cell(d.u,d.y),wet=W[c],fg=Math.hypot(gu,gy)*d.m,hold=(wet>0?1.6:4.6)*S.hold[c]*Math.pow(d.m,.34);
        // where the skin turns under, a drop gathers until it is too heavy
        if(under>.62){d.h+=h;const lim=26+18*S.hold[c];if(d.m>lim){this.let(d,.72);continue}}
        // an edge it cannot follow (jaw, chin, collar): it hangs there and goes along the edge
        const edge=jump>.0165&&gy<0;if(edge){gy*=.12;d.h+=h;if(d.m>20+16*S.hold[c]){this.let(d,.75);continue}}
        const run=fg>hold,sp=run?Math.min(.26,.0125*Math.pow(r*1000,1.7)*(wet>0?1.5:1)*(1-hold/fg*.6)):0;
        // older wet paths draw it in
        let ax=0;if(run){const a=S.cell(d.u-.0040/w,d.y-.004),b=S.cell(d.u+.0040/w,d.y-.004);ax=(W[b]>0?1:0)-(W[a]>0?1:0)}
        const q=1/(Math.hypot(gu,gy)||1),kk=1-Math.exp(-h*11);d.wa=(d.wa||0)*(1-2*h)+R(-1,1)*3*h;d.vu+=((gu*q+ax*.30+d.wa*.35)*sp-d.vu)*kk;d.vy+=(gy*q*sp-d.vy)*kk;
        const du=d.vu*h/w,dy=d.vy*h;d.u=((d.u+du)%1+1)%1;d.y+=dy;const ds=Math.hypot(d.vu,d.vy)*h;if(ds>0){const lost=ds*1000*r*1000*(wet>0?.075:.21);d.m-=lost;W[c]=1}if(d.y<Y0R+.02||d.m<.35){/* below the map the coat takes over (Flow) */if(this.flow&&d.m>1.5){S.point(d.u,d.y,p0,.004);S.world(p0,p2,d.y);this.A.add(p2,v0.set(0,-.12,0),rad(d.m)*.80)}d.m=0}}
    for(let i=0;i<D.length;i++){const a=D[i];if(a.m<=0)continue;const ra=rad(a.m),w=(S.at(a.u,a.y)||.08)*PI2;for(let j=i+1;j<D.length;j++){const b=D[j];if(b.m<=0)continue;let du=b.u-a.u;if(du>.5)du-=1;if(du<-.5)du+=1;const dx=du*w,dy=b.y-a.y,l=dx*dx+dy*dy,z=(ra+rad(b.m))*.62;if(l<z*z){const m=a.m+b.m,k=b.m/m;a.u+=du*k;a.y+=dy*k;a.vu=a.vu*(1-k)+b.vu*k;a.vy=a.vy*(1-k)+b.vy*k;a.m=m;b.m=0;/* the neck between them closes, no jump */this.P.put(this.P.t,a.u,a.y,b.u,b.y,ra*.7,rad(b.m)*.7,w,.6)}}}
    const P=this.P;let n=0;for(const d of D){if(d.m<=0)continue;D[n++]=d;const w=(S.at(d.u,d.y)||.08)*PI2,r=rad(d.m),sp=Math.hypot(d.vu,d.vy);d.rs=d.rs?d.rs+(r-d.rs)*Math.min(1,dt*16):r*.4;const q=d.rs;P.put(P.t,d.pu,d.py,d.u,d.y,q*.62,q*.62,w,.52+.16*Math.min(1,q/.002));const tl=Math.min(.012,sp*.075);P.put(P.l,d.u-(sp>1e-5?d.vu/sp*tl/w:0),d.y-(sp>1e-5?d.vy/sp*tl:0),d.u,d.y,q*.55,q,w,1);d.pu=d.u;d.py=d.y}D.length=n}
  // it lets go: most of it falls, some stays
  let(d,k){const S=this.S,r=rad(d.m*k)*.80;S.point(d.u,d.y,p0,.0015);S.world(p0,p2,d.y);const a=this.A.add(p2,v0.set(R(-.02,.02),-.04,R(-.02,.02)),r);if(a){/* the neck of the drop as it leaves */const b=this.A.add(p2.clone().setY(p2.y+.004),v0.set(0,-.01,0),r*.42);if(b)a.to=b}d.m*=1-k;d.vu=d.vy=0;d.h=0;return}
  splat(u,y,r,n=5,k=.6){const w=(this.S.at(u,y)||.1)*PI2;this.P.put(this.P.t,u,y,u,y,r,r,w,k);for(let i=0;i<n;i++){const a=R(PI2),l=r*R(1.1,2.8),q=r*R(.10,.32),x=u+Math.cos(a)*l/w,z=y+Math.sin(a)*l;this.P.put(this.P.t,x,z,x,z,q,q,w,k)}}
  land(d,l){const S=this.S,y0=this.o.y0||0;if(d.t<.012)return false;
    // his own head, neck and chest
    if(d.t>.035||d.v.y<0){for(const k of S.bone){p0.copy(d.p).applyMatrix4(k.Q);if(p0.y<Y0R+.03||p0.y>Y0R+HR-.02||S.of(p0.y)!==k)continue;const a=Math.hypot(p0.x,p0.z-ZC),u=Math.atan2(p0.x,p0.z-ZC)/PI2+.5,h=S.at(u,p0.y);if(h>.02&&a<h+d.r&&a>h-.045&&a<.235){const m=vol(d.r);if(p0.y>1.53){if(m<.4)this.splat(u,p0.y,d.r*1.3,0,.45);else this.drop(u,p0.y,m)}else{this.splat(u,p0.y,d.r*1.9,m>3?4:1,.55);this.over(m)}return true}}}
    const FL=this.flow;if(FL){if(d.t>.02&&FL.hit(d,l/(d.v.length()||1)))return true}else for(const[a,b,r,bone]of this.o.bodies?.()||[]){p1.subVectors(b,a);const t=clamp(p2.subVectors(d.p,a).dot(p1)/p1.lengthSq(),0,1);p2.copy(a).addScaledVector(p1,t);const q=d.p.distanceTo(p2);if(q<r+d.r){if(d.r>.0012&&this.soak<5){this.soak++;this.ch.wound?.(d.p,bone,.016+d.r*4)}this.over(vol(d.r)*.6);return true}}
    if(d.p.y<=y0+.004){this.ground(d);return true}
    const w=this.o.wall?.(d.p,l);if(w){if(this.marks<90){this.marks++;G.blood?.mark?.(w.p,w.n,Math.max(.006,d.r*R(8,14)),{k:.95});if(d.r>.0010&&R()<.4)G.blood?.mark?.(w.p,w.n,R(.006,.011),{kind:2,dir:{x:0,y:1,z:0},sy:R(5,16),grow:R(1.2,3),wait:R(.05,.3)})}return true}
    return false}
  // a drop arrives on the floor
  ground(d){const y0=this.o.y0||0;{const m=vol(d.r);if(this.F?.has(d.p.x,d.p.z)&&m>(this.flow?2:6))this.F.add(d.p.x,d.p.z,m*.05*(this.o.more||1),d.r*2.6);else if(this.marks<90){this.marks++;p0.copy(d.p).setY(y0);G.blood?.mark?.(p0,{x:0,y:1,z:0},Math.max(.008,d.r*R(9,15)),{cell:Math.random()*4|0,k:.95})}if(d.r>.0018&&(this.pt||0)<this.t){this.pt=this.t+.12;G.audio.play('blood_drip',{pos:d.p,vol:.22})}}}
  // the first moment: what stood under pressure comes back along the steel, a ring that opens towards the machine
  burst(E,n=64){const k=this.S.bone[0];for(let i=0;i<n;i++){const a=R(PI2),big=R()<.35;E(a,p0,.0005);p1.set(R(.55,1.5),Math.cos(a),Math.sin(a)).normalize().transformDirection(k.M);p2.copy(p0).applyMatrix4(k.M);this.A.add(p2,p1.multiplyScalar(big?R(1.4,3.4):R(2.2,5.6)),big?R(.0008,.0017):R(.00025,.0007))}}
  // what the clothes have taken comes out again lower down, a little later
  over(m){if(this.flow)return;this.late.push([this.t+.9+R(.7),m*2.6])}
  update(dt,{E,Q=0,jet=0}={}){const a=performance.now();dt=Math.min(dt,.05);this.t+=dt;this.u.uBC.value.set(this.t,1);this.S.frame();if(E)this.wound(dt,E,Q,jet);this.run(dt);this.A.update(dt,(d,l)=>this.land(d,l));
    if(this.flow){const s=this.flow.soaked,k=s-(this.sk0||0);if(k>8){this.sk0=s;this.late.push([this.t+.7+R(.6),k*2.2])}}/* and what the coat has drunk comes out under it, at the edge of the seat */
    if(this.o.out){let k=0;for(const x of this.late){if(x[0]>this.t){this.late[k++]=x}else this.full=(this.full||0)+x[1]}this.late.length=k;if(this.full>30&&(this.ot=(this.ot||0)-dt)<0){this.ot=R(.07,.20);const q=Math.min(this.full,R(26,48));this.full-=q;this.o.out(p0);p0.x+=R(-.006,.006);p0.z+=R(-.010,.010);this.A.add(p0,v0.set(0,-.05,0),rad(q)*.8)}}
    this.F?.update(dt);const b=performance.now();this.cpu=b-a;this.P.flush(this.t);this.gpu=performance.now()-b;this.ms+=(this.cpu+this.gpu-this.ms)*.05;this.top=Math.max(this.top||0,this.cpu+this.gpu)}
  dispose(){this.P.dispose();this.A.dispose();this.F?.dispose()}
}
// a drop on skin lies flatter than a ball: radius of its foot from its volume, and the other way for one in the air
const rad=m=>Math.cbrt(Math.max(m,0)/1.25)*.001,vol=r=>4.19*Math.pow(r*1000,3);
// ---------------------------------------------------------------- what the steel brings back with it
// a skin of blood on the needle, as far as it has been inside: thin on top, gathered along the underside, broken where it has run off
import {PROFILE} from './needle_head.js';
export class Steel{
  constructor(ram){const p=[];for(const[z,r]of[[0,.0002],[.002,.0006],...Array.from({length:30},(_,i)=>[.006+i*.0062,0])]){let q=r;if(!q){let i=1;while(PROFILE[i][0]<z)i++;const a=PROFILE[i-1],b=PROFILE[i];q=a[1]+(b[1]-a[1])*(z-a[0])/(b[0]-a[0])+.00022}p.push(new THREE.Vector2(q,z))}
    const g=new THREE.LatheGeometry(p,28).rotateZ(-Math.PI/2).translate(-1.0325,0,0),u=this.u={uW:{value:0},uR:{value:0}},m=new THREE.MeshStandardMaterial({color:DEEP,roughness:.08,metalness:0,transparent:true,depthWrite:false});
    m.onBeforeCompile=s=>{Object.assign(s.uniforms,u);s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vO;').replace('#include <begin_vertex>','#include <begin_vertex>\nvO=vec3(position.x+1.0325,position.yz);');s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>\nvarying vec3 vO;uniform float uW,uR;float h1(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+1.),f.x),f.y);}`).replace('#include <map_fragment>',`float an=atan(vO.z,-vO.y),z=vO.x;float nz=n2(vec2(an*2.2,z*95.))*.6+n2(vec2(an*5.,z*260.))*.4,un=exp(-an*an*.9);float th=(1.-uR*.45)*(.42+.50*nz)+un*(.35+.5*uR)*n2(vec2(z*70.,3.));float al=smoothstep(.34,.52,th)*smoothstep(uW+.0005,uW-.004-.010*nz,z);if(al<.02)discard;diffuseColor.rgb=mix(vec3(.160,.0085,.0065),diffuseColor.rgb,smoothstep(.40,.75,th));diffuseColor.a=al*mix(.80,1.,smoothstep(.45,.7,th));`)};
    this.o=new THREE.Mesh(g,m);this.o.visible=false;this.o.renderOrder=1;ram.add(this.o);this.r=0}
  update(dt,max,s,K){this.o.visible=max>.009;this.u.uW.value=max;if(s<max-.01){this.r=Math.min(1,this.r+dt*.35);/* outside again it drips: from the lower side, more near the point, less and less */if(K){this.a=(this.a||0)+dt*44*Math.exp(-this.r*7);const e=this.o.parent.matrixWorld.elements;while(this.a>1){this.a--;const z=R()*R()*Math.min(max,.13);p0.set(e[12]-1.0325+z,e[13]-.0036-z*.03,e[14]);K.A.add(p0,v0.set(R(-.01,.01),-.03,0),R(.0011,.0021))}}}this.u.uR.value=this.r}
  dispose(){this.o.removeFromParent();this.o.geometry.dispose();this.o.material.dispose()}}
