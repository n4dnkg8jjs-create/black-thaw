// The human face is pulled on: plays the rubber simulated by tools/mask/bake.mjs (assets/films/mask_on.bin) on his real mask, at any frame rate.
//   const d=await loadMask();  const m=new MaskOn(ch,d);  m.set('a'|'b',seconds) after ch.update, every frame;  m.off() = the ordinary worn mask, without a jump.
// The film holds 48 shapes of a net of 1509 points and how much of each there is in every frame; the 6600 points of the visible mask hang on the triangles of that net.
import * as THREE from 'three';
export const PLACE=[0,1.65,0],SC=16000; // coordinates in the file: (v-PLACE)*SC as int16. Bind pose of char_player.glb, metres
export const CUT=[1.557,-.234],inEye=(x,y,z)=>Math.hypot(Math.abs(x)-.0364,y-1.6958,z-.0574)<.0160; // lower edge y=a+b*z; what is inside the eyeball is the back of the socket: cut out while he does not wear it
// ---- where the fingers are. Simulation (tools/mask/takes.mjs) and film read the same tables. Bind pose, left hand; the right one is its mirror.
// HOLD.., RIM.., CHIN, JAW, EYES, BROW: [seconds, x, y, z of the pinched place, turned about x, y, z in degrees]
// first take: it hangs from his right hand by the hair over the forehead, limp. HOLDR = that hand (written for a left one, like all tables here), HOLDL = the left one, which takes the edge at the neck and pulls it out straight
export const HOLDR=[[0,.012,1.560,.236,8,0,4],[.22,.012,1.606,.262,8,0,3],[.46,.010,1.652,.288,6,-2,0],[.62,.010,1.656,.290,5,-3,-2],[.95,.012,1.650,.288,5,-2,-3],[1.30,.016,1.662,.292,2,3,-2],[1.62,.016,1.668,.300,0,5,0],[1.95,.012,1.640,.335,26,2,0],[2.35,.006,1.565,.385,66,0,0]];
export const HOLDL=[[.86,.060,1.415,.300,0,0,0],[1.0,.066,1.408,.302,0,4,0],[1.30,.098,1.392,.300,-6,14,8],[1.62,.104,1.396,.292,-8,16,8],[1.95,.104,1.432,.225,22,8,4],[2.35,.098,1.520,.145,64,0,0]];
// second take, the back edge over his head: the right hand (RIMR) goes ahead, it sticks at the crown, he pulls again; the left one (RIML) comes after it and is the last at the nape
export const RIMR=[[0,.098,1.700,.184,86,0,0],[.34,.104,1.708,.150,86,0,0],[.66,.119,1.756,.138,78,0,0],[.98,.116,1.826,.088,56,0,0],[1.22,.112,1.845,.032,38,0,0],[1.42,.110,1.844,.018,32,0,0],[1.55,.110,1.839,.023,34,0,0],[1.86,.108,1.806,-.066,8,0,0],[2.14,.100,1.712,-.104,-4,0,0],[2.46,.084,1.600,-.090,-4,0,0],[2.80,.064,1.560,-.068,0,0,0]];
export const RIML=[[0,.098,1.708,.178,86,0,0],[.42,.104,1.706,.154,86,0,0],[.80,.116,1.742,.143,80,0,0],[1.17,.114,1.808,.102,60,0,0],[1.42,.111,1.834,.054,44,0,0],[1.66,.110,1.840,.028,35,0,0],[1.82,.109,1.834,.002,28,0,0],[2.12,.106,1.786,-.072,8,0,0],[2.48,.096,1.688,-.102,-4,0,0],[2.88,.080,1.584,-.086,-4,0,0],[3.24,.060,1.556,-.066,0,0,0]];
// the chin sits in its pocket from the first touch: no hand, the pocket itself holds it
export const CUP=[[0,0,1.560,.118,82],[.36,0,1.574,.074,70],[.8,0,1.577,.0655,34],[1.3,0,1.577,.0640,6],[1.7,0,1.577,.0635,0]];
// the right hand alone at the chin: one long pull, a short one after it
export const CHIN=[[3.06,.030,1.560,.022,-6,0,0],[3.24,.032,1.546,.034,-8,0,0],[3.40,.031,1.538,.036,-6,0,0],[3.52,.029,1.555,.024,0,0,0],[3.64,.030,1.549,.026,0,0,0],[3.78,.029,1.556,.016,0,0,0]];
// two fingertips of the left hand along the edge under the ear and the jaw; then beside the nose, under the eye, outwards. The skin goes with them a little (…S = how the skin is taken along)
export const JAW=[[3.62,.070,1.592,-.030],[3.80,.0735,1.602,-.008],[4.02,.066,1.603,.018],[4.22,.050,1.600,.045]];
export const JAWS=[[3.70,.066,1.600,.004],[3.95,.0635,1.594,.010],[4.15,.062,1.594,.013]];
export const EYES=[[4.60,.0255,1.668,.0875],[4.78,.033,1.676,.0815],[5.02,.053,1.682,.0755],[5.18,.067,1.694,.063]];
export const EYEL=[[4.62,.043,1.672,.079],[4.80,.046,1.673,.0785],[5.05,.052,1.677,.075]];
// and what he sees in the glass is not quite right yet: the right temple, a push upwards and back
export const BROW=[[5.62,.058,1.722,.072],[5.80,.060,1.727,.069],[6.02,.066,1.737,.060],[6.16,.069,1.741,.055]];
export const BROWS=[[5.64,.058,1.722,.066],[5.82,.0595,1.726,.065],[6.05,.0635,1.734,.060]];
// a track of keys [t, ...numbers], smooth through the keys (monotone)
export const track=ks=>t=>{const n=ks.length;if(t<=ks[0][0])return ks[0].slice(1);if(t>=ks[n-1][0])return ks[n-1].slice(1);let i=0;while(ks[i+1][0]<t)i++;const a=ks[i],b=ks[i+1],h=b[0]-a[0],x=(t-a[0])/h,o=[];for(let e=1;e<a.length;e++){const s=j=>{if(j<=0||j>=n-1)return 0;const d0=(ks[j][e]-ks[j-1][e])/(ks[j][0]-ks[j-1][0]),d1=(ks[j+1][e]-ks[j][e])/(ks[j+1][0]-ks[j][0]);return d0*d1<=0?0:2*d0*d1/(d0+d1)};const x2=x*x,x3=x2*x;o.push((2*x3-3*x2+1)*a[e]+(x3-2*x2+x)*h*s(i)+(3*x2-2*x3)*b[e]+(x3-x2)*h*s(i+1))}return o};
const sp=(...k)=>track(k);
// what each hand does, in order. Everything is written for a left hand; the right one mirrors it. grip = it holds the rubber where the simulation says the rubber is;
// at = the place the finger pads touch, or with free = where the middle of the palm is; f = where the fingers point, n = where the palm looks. Between two of them the hand travels in one breath, in a small bow away from the face
const c=(...v)=>()=>v,go=ks=>track(ks);
export const HANDS={
  a:{r:[{from:-1,to:9,grip:1,shape:'sheet',at:track(HOLDR),f:sp([0,-.80,.30,.25],[.5,-.86,.08,.34],[1.6,-.86,.10,.34],[2.3,-.80,-.30,.45]),n:sp([0,-.10,-.45,-.88],[1.6,-.12,-.50,-.85],[2.3,-.20,-.86,-.44])}],
    l:[{from:-1,to:.20,free:1,shape:'cup',at:go([[0,.200,1.180,.250],[.20,.195,1.205,.262]]),f:c(-.45,.62,.62),n:c(-.75,.10,-.62)},{from:.90,to:9,grip:1,shape:'sheet',at:track(HOLDL),f:sp([.9,-.56,.70,.42],[1.6,-.62,.66,.36],[2.3,-.50,.80,.05]),n:sp([.9,-.62,-.12,-.76],[1.6,-.66,-.22,-.70],[2.3,-.85,-.22,-.45])}]},
  b:{r:[{from:-1,to:2.64,grip:1,shape:'sheet',at:track(RIMR),f:sp([0,-.15,.92,-.30],[.66,-.20,.95,-.25],[1.2,-.25,.85,-.50],[1.86,-.25,.40,-.88],[2.2,-.34,.06,-.92],[2.8,-.42,-.04,-.88]),n:sp([0,-1,-.1,0],[2.1,-1,-.1,.1])},
      {from:3.15,to:3.80,grip:2,shape:'sheet',at:track(CHIN),f:sp([3.0,-.74,.58,-.30],[3.3,-.78,.44,-.36],[3.8,-.74,.56,-.36]),n:sp([3.0,-.44,-.10,-.90],[3.8,-.46,-.06,-.89])},
      {from:4.35,to:5.18,free:1,shape:'relax2',at:go([[4.35,.150,1.330,.205],[4.8,.156,1.316,.200],[5.18,.150,1.345,.205]]),f:c(-.62,.50,.60),n:c(-.62,-.35,-.70)},
      {from:5.62,to:6.16,shape:'press',at:track(BROW),f:sp([5.6,-.66,.70,-.26],[6.16,-.56,.76,-.32]),n:sp([5.6,-.50,-.12,-.86],[6.16,-.74,-.18,-.64])},
      {from:6.78,to:99,free:1,shape:'relax',at:c(.235,1.090,.170),f:c(-.22,-.50,.84),n:c(-.92,-.22,-.30)}],
    l:[{from:-1,to:3.24,grip:1,shape:'sheet',at:track(RIML),f:sp([0,-.15,.92,-.30],[.8,-.20,.95,-.25],[1.4,-.25,.85,-.50],[2.1,-.25,.45,-.85],[2.5,-.34,.08,-.92],[3.2,-.42,-.04,-.88]),n:sp([0,-1,-.1,0],[2.4,-1,-.1,.1])},
      {from:3.62,to:4.22,shape:'press',at:track(JAW),f:sp([3.6,-.42,.66,-.62],[4.22,-.74,.46,-.48]),n:sp([3.6,-.88,-.28,-.36],[4.22,-.56,-.10,-.82])},
      {from:4.60,to:5.18,shape:'press',at:track(EYES),f:sp([4.6,-.80,.55,-.24],[4.8,-.77,.59,-.25],[5.18,-.64,.70,-.30]),n:sp([4.6,-.35,-.12,-.93],[5.18,-.60,-.24,-.76])},
      {from:5.86,to:99,free:1,shape:'relax2',at:c(.225,1.110,.180),f:c(-.28,-.42,.86),n:c(-.90,-.30,-.30)}]}};
// the pinched place at a moment as it came out of the simulation, s = 0 left, 1 right (turned over to the left side like the tables)
export const gripAt=(D,take,s,t,second)=>{const g=D?.grip?.[second?'chin':take]?.[s];if(!g)return null;const n=g.length/3,f=Math.max(0,Math.min(n-1.001,t*D.fps)),i=f|0,w=f-i;return[0,1,2].map(e=>(g[i*3+e]*(1-w)+g[i*3+3+e]*w)/1e5*(e===0&&s?-1:1))};
const clamp=(x,a,b)=>x<a?a:x>b?b:x,sm=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
// smooth normals of the net
export function netNormals(X,T,O){O.fill(0);for(let i=0;i<T.length;i+=3){const a=T[i]*3,b=T[i+1]*3,c=T[i+2]*3,x1=X[b]-X[a],y1=X[b+1]-X[a+1],z1=X[b+2]-X[a+2],x2=X[c]-X[a],y2=X[c+1]-X[a+1],z2=X[c+2]-X[a+2],x=y1*z2-z1*y2,y=z1*x2-x1*z2,z=x1*y2-y1*x2;for(const q of[a,b,c]){O[q]+=x;O[q+1]+=y;O[q+2]+=z}}for(let i=0;i<O.length;i+=3){const l=1/(Math.hypot(O[i],O[i+1],O[i+2])||1);O[i]*=l;O[i+1]*=l;O[i+2]*=l}return O}
// where the points V sit on the net: triangle, two weights, height above it. -> {t:Uint16Array,u:Float32Array,v,h}
export function bind(V,P,T){const n=V.length/3,B={t:new Uint16Array(n),u:new Float32Array(n),v:new Float32Array(n),h:new Float32Array(n)},N=netNormals(P,T,new Float32Array(P.length)),nT=T.length/3,cx=new Float32Array(nT*3);for(let t=0;t<nT;t++)for(let e=0;e<3;e++)cx[t*3+e]=(P[T[t*3]*3+e]+P[T[t*3+1]*3+e]+P[T[t*3+2]*3+e])/3;
  for(let i=0;i<n;i++){const x=V[i*3],y=V[i*3+1],z=V[i*3+2];let best=1e9;for(let t=0;t<nT;t++){const q=t*3,dc=(cx[q]-x)**2+(cx[q+1]-y)**2+(cx[q+2]-z)**2;if(dc>best+.0007&&dc>.0009)continue;const a=T[q]*3,b=T[q+1]*3,c=T[q+2]*3,x1=P[b]-P[a],y1=P[b+1]-P[a+1],z1=P[b+2]-P[a+2],x2=P[c]-P[a],y2=P[c+1]-P[a+1],z2=P[c+2]-P[a+2],px=x-P[a],py=y-P[a+1],pz=z-P[a+2],d11=x1*x1+y1*y1+z1*z1,d12=x1*x2+y1*y2+z1*z2,d22=x2*x2+y2*y2+z2*z2,p1=px*x1+py*y1+pz*z1,p2=px*x2+py*y2+pz*z2,den=d11*d22-d12*d12||1e-12;let u=(d22*p1-d12*p2)/den,v=(d11*p2-d12*p1)/den;/* a little outside is allowed: the open edges */const o=Math.max(0,-u,-v,u+v-1);u=clamp(u,-.08,1.08);v=clamp(v,-.08,1.08);if(u+v>1.08){const k=1.08/(u+v);u*=k;v*=k}
      const w=1-u-v,qx=P[a]*w+P[b]*u+P[c]*v,qy=P[a+1]*w+P[b+1]*u+P[c+1]*v,qz=P[a+2]*w+P[b+2]*u+P[c+2]*v,d=(qx-x)**2+(qy-y)**2+(qz-z)**2+o*o*4e-5;if(d<best){best=d;B.t[i]=t;B.u[i]=u;B.v[i]=v;let nx=N[a]*w+N[b]*u+N[c]*v,ny=N[a+1]*w+N[b+1]*u+N[c+1]*v,nz=N[a+2]*w+N[b+2]*u+N[c+2]*v;const l=1/(Math.hypot(nx,ny,nz)||1);B.h[i]=((x-qx)*nx+(y-qy)*ny+(z-qz)*nz)*l}}}
  return B}
let DATA=null;export const loadMask=()=>DATA??=fetch('assets/films/mask_on.bin').then(r=>{if(!r.ok)throw Error('mask_on.bin '+r.status);return r.arrayBuffer()}).then(unpack).catch(e=>{console.warn(e);DATA=null;return null});
export function unpack(b){const hl=new DataView(b).getUint32(0,true),H=JSON.parse(new TextDecoder().decode(new Uint8Array(b,4,hl)));let o=4+hl;const take=(K,n)=>{o=(o+3)&~3;const a=new K(b,o,n);o+=a.byteLength;return a};
  const p=take(Int16Array,H.N*3),D={...H,P0:new Float32Array(H.N*3),T:take(Uint16Array,H.nT*3)};for(let i=0;i<p.length;i++)D.P0[i]=p[i]/SC+PLACE[i%3];D.B=[];for(let k=0;k<H.K;k++)D.B.push(take(k<H.K16?Int16Array:Int8Array,H.N*3));D.C=take(Int16Array,H.frames*H.K);D.bd=H.bind.map(n=>{const t=take(Uint16Array,n),u=take(Int16Array,n),v=take(Int16Array,n),h=take(Int16Array,n);return{t,u:Float32Array.from(u,x=>x/12000),v:Float32Array.from(v,x=>x/12000),h:Float32Array.from(h,x=>x/6e5)}});D.cover=take(Uint8Array,H.cover);return D}
// the net at a moment of a take -> X
export function net(D,take,t,X){const k=D.takes[take],f=clamp(t*D.fps,0,k.n-1),a=Math.min(k.n-1,Math.floor(f)),b=Math.min(k.n-1,a+1),w=f-a,z=Math.max(0,a-1),y=Math.min(k.n-1,b+1),w2=w*w,w3=w2*w,c0=(-w3+2*w2-w)/2,c1=(3*w3-5*w2+2)/2,c2=(-3*w3+4*w2+w)/2,c3=(w3-w2)/2,K=D.K,C=D.C,F=k.from;X.set(D.P0);
  for(let q=0;q<K;q++){const g=(C[(F+z)*K+q]*c0+C[(F+a)*K+q]*c1+C[(F+b)*K+q]*c2+C[(F+y)*K+q]*c3)*D.scale[q],B=D.B[q];if(Math.abs(g)*(q<D.K16?32767:127)<2e-5)continue;for(let i=0;i<X.length;i++)X[i]+=B[i]*g}return X}

const weld=P=>{const m=new Map(),id=new Uint16Array(P.length/3);let n=0;for(let i=0;i<id.length;i++){const k=Math.round(P[i*3]*5e4)+'_'+Math.round(P[i*3+1]*5e4)+'_'+Math.round(P[i*3+2]*5e4);let q=m.get(k);if(q===undefined)m.set(k,q=n++);id[i]=q}return{id,n}};
const array=(a,n)=>{const o=new Float32Array(a.count*n);for(let i=0;i<a.count;i++)for(let e=0;e<n;e++)o[i*n+e]=a.getComponent(i,e);return o};
// his real mask, drawn while it is on the way: soft where it is stretched, darker in the folds, plain rubber on the inside, a clean lower edge
function rubber(ch,m0,mesh){const c=m0.clone();c.name=m0.name;c.owner=null;const m=ch.mat(c,mesh),f=m.onBeforeCompile;m.side=THREE.DoubleSide;const hair=/hair/.test(m0.name);m.onBeforeCompile=s=>{f(s);s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 aDon;varying vec3 vDon;').replace('#include <begin_vertex>','#include <begin_vertex>\n vDon=aDon;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vDon;').replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
  if(vDon.z<0.)discard;
  {float p=clamp(vDon.x,0.,1.),c=clamp(vDon.y,0.,1.),lip=1.-smoothstep(.0,.0022,vDon.z);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.5,.35,.15)))*vec3(1.32,1.08,.94)+.035,p*${hair?'.25':'.62'});diffuseColor.rgb*=1.-c*.34;roughnessFactor=mix(roughnessFactor,${hair?'.6':'.30'},p*.8);diffuseColor.rgb*=1.+lip*.22;
  if(!gl_FrontFacing){diffuseColor.rgb=vec3(.42,.235,.165)*(1.-c*.3);roughnessFactor=.62;}}`)};const key=m.customProgramCacheKey();m.customProgramCacheKey=()=>key+'rubber'+(hair?1:0);return m}
export class MaskOn{
  // ch: Elias (char_player.glb) with his own face showing. From here on the mask belongs to this object until off()
  constructor(ch,D){this.ch=ch;this.D=D;this.X=new Float32Array(D.N*3);this.N=new Float32Array(D.N*3);this.R=new Float32Array(D.N);this.A0=new Float32Array(D.N);this.area(D.P0,this.A0);this.ms=[];this.take=null;const node=m=>m.parent?.name||m.name.replace(/_\d+$/,''),W=ch.meshes.filter(m=>node(m)==='mask'),hd=ch.b.Head;
    for(const mesh of W){const hair=/hair/.test(mesh.material.name),g0=mesh.geometry,n=g0.attributes.position.count,P=array(g0.attributes.position,3),B=D.bd[hair?1:0];let bd=B;if(!B||B.t.length!==n)bd=bind(P,D.P0,D.T);/* another export of the model */
      const g=new THREE.BufferGeometry();for(const k in g0.attributes)g.setAttribute(k,g0.attributes[k]);g.morphAttributes=g0.morphAttributes;g.morphTargetsRelative=g0.morphTargetsRelative;const I=g0.index.array;let ix=I;if(!hair){const q=[];for(let i=0;i<I.length;i+=3){let e=0;for(let k=0;k<3;k++){const v=I[i+k]*3;if(inEye(P[v],P[v+1],P[v+2]))e=1}if(!e)q.push(I[i],I[i+1],I[i+2])}ix=new Uint16Array(q)}g.setIndex(new THREE.BufferAttribute(ix,1));
      const N0=array(g0.attributes.normal,3),dyn=(k,a,c)=>{const b=new THREE.BufferAttribute(a,c);b.setUsage(THREE.DynamicDrawUsage);g.setAttribute(k,b);return b},SI=new Uint16Array(n*4),S0=array(g0.attributes.skinWeight,4),hi=mesh.skeleton.bones.indexOf(hd),slot=new Uint8Array(n);for(let i=0;i<n;i++){let s=-1,lo=0;for(let e=0;e<4;e++){SI[i*4+e]=g0.attributes.skinIndex.getComponent(i,e);if(SI[i*4+e]===hi&&S0[i*4+e]>0)s=e;if(S0[i*4+e]<S0[i*4+lo])lo=e}if(s<0){s=lo;SI[i*4+s]=hi;S0[i*4+s]=0}slot[i]=s}g.setAttribute('skinIndex',new THREE.BufferAttribute(SI,4));
      const RS=P.slice();{const NN=netNormals(D.P0,D.T,this.N),X=D.P0,T=D.T;for(let i=0;i<n;i++){const t=bd.t[i]*3,a=T[t]*3,b=T[t+1]*3,c=T[t+2]*3,u=bd.u[i],v=bd.v[i],k=1-u-v;for(let e=0;e<3;e++)RS[i*3+e]-=X[a+e]*k+X[b+e]*u+X[c+e]*v+(NN[a+e]*k+NN[b+e]*u+NN[c+e]*v)*bd.h[i]}}const don=new Float32Array(n*3);for(let i=0;i<n;i++)don[i*3+2]=P[i*3+1]-CUT[0]-CUT[1]*P[i*3+2];const w=weld(P),T=new Uint16Array(ix.length);for(let i=0;i<T.length;i++)T[i]=w.id[ix[i]];
      this.ms.push({RS,mesh,g0,m0:mesh.material,g,P,N0,S0,slot,bd,n,w,T,WN:new Float32Array(w.n*3),p:dyn('position',P.slice(),3),nn:dyn('normal',N0.slice(),3),sw:dyn('skinWeight',S0.slice(),4),don:dyn('aDon',don,3)})}
    // his own hair goes flat under it
    this.own=ch.meshes.filter(m=>node(m)==='head'&&m.material.name==='hair').map(mesh=>{const g0=mesh.geometry,g=new THREE.BufferGeometry();for(const k in g0.attributes)g.setAttribute(k,g0.attributes[k]);g.setIndex(g0.index);g.morphAttributes=g0.morphAttributes;g.morphTargetsRelative=g0.morphTargetsRelative;const P=array(g0.attributes.position,3),p=new THREE.BufferAttribute(P.slice(),3);p.setUsage(THREE.DynamicDrawUsage);g.setAttribute('position',p);return{mesh,g0,g,P,p}});
    this.wire=ch.meshes.filter(m=>node(m)==='hair');
    for(const q of this.ms)q.m=rubber(ch,q.m0,q.mesh);this.take_()}
  // from now on he wears this one (it may have been made long before)
  take_(){for(const q of this.ms){q.m0=q.mesh.material===q.m?q.m0:q.mesh.material;q.mesh.geometry=q.g;q.mesh.material=q.m}for(const o of this.own)o.mesh.geometry=o.g}
  area(X,O){O.fill(0);const T=this.D.T;for(let i=0;i<T.length;i+=3){const a=T[i]*3,b=T[i+1]*3,c=T[i+2]*3,x1=X[b]-X[a],y1=X[b+1]-X[a+1],z1=X[b+2]-X[a+2],x2=X[c]-X[a],y2=X[c+1]-X[a+1],z2=X[c+2]-X[a+2],s=Math.hypot(y1*z2-z1*y2,z1*x2-x1*z2,x1*y2-y1*x2);O[T[i]]+=s;O[T[i+1]]+=s;O[T[i+2]]+=s}return O}
  /** the place of the bind pose head in the world -> m (Matrix4) */
  place(m){const k=this.ms[0].mesh.skeleton,b=this.ch.b.Head;return m.copy(b.matrixWorld).multiply(k.boneInverses[k.bones.indexOf(b)])}
  length(take){return(this.D.takes[take].n-1)/this.D.fps}
  // on: 0 .. 1 how far it has become his face (colour of the skin under it, lids and lips move with him)
  set(take,t,on=0,rel=null){if(this.gone)return;const{D,X,N,R,A0,ch}=this,T=D.T;net(D,take,t,X);/* rel: he only holds it, so it hangs in the room and does not turn with his head */if(rel){const e=rel.elements;for(let i=0;i<X.length;i+=3){const x=X[i],y=X[i+1],z=X[i+2];X[i]=e[0]*x+e[4]*y+e[8]*z+e[12];X[i+1]=e[1]*x+e[5]*y+e[9]*z+e[13];X[i+2]=e[2]*x+e[6]*y+e[10]*z+e[14]}}netNormals(X,T,N);this.area(X,R);for(let i=0;i<D.N;i++)R[i]/=A0[i]||1;const end=take==='b'?sm(this.length('b')-.55,this.length('b')-.05,t):0;this.take=take;
    for(const q of this.ms){const{bd,n,P,N0,S0,slot,w,WN,RS}=q,p=q.p.array,nn=q.nn.array,sw=q.sw.array,dn=q.don.array;for(let i=0;i<n;i++){const t3=bd.t[i]*3,a=T[t3]*3,b=T[t3+1]*3,c=T[t3+2]*3,u=bd.u[i],v=bd.v[i],k=1-u-v,j=i*3;let s=R[T[t3]]*k+R[T[t3+1]]*u+R[T[t3+2]]*v;s=clamp(s,.1,6);const h=bd.h[i]/Math.sqrt(Math.max(.7,s));let dd=0;for(let e=0;e<3;e++){const y=X[a+e]*k+X[b+e]*u+X[c+e]*v+(N[a+e]*k+N[b+e]*u+N[c+e]*v)*h;p[j+e]=y;dd+=(y-P[j+e])**2}/* what the net does not carry (the edge inside the lips) comes back when it sits */const rs=1-sm(.004,.02,Math.sqrt(dd));for(let e=0;e<3;e++){const y=p[j+e]+RS[j+e]*rs;p[j+e]=y+(P[j+e]-y)*end}
        dn[j]=clamp((s-1.12)/1.1,0,1)*(1-end);dn[j+1]=clamp((.92-s)/.6,0,1)*(1-end);
        const d=Math.hypot(p[j]-P[j],p[j+1]-P[j+1],p[j+2]-P[j+2]),z=sm(.012,.075,d),o=i*4;for(let e=0;e<4;e++)sw[o+e]=S0[o+e]*(1-z);sw[o+slot[i]]+=z;nn[j]=d}
      WN.fill(0);const I=q.T,id=w.id,ix=q.g.index.array;for(let i=0;i<I.length;i+=3){const a=ix[i]*3,b=ix[i+1]*3,c=ix[i+2]*3,x1=p[b]-p[a],y1=p[b+1]-p[a+1],z1=p[b+2]-p[a+2],x2=p[c]-p[a],y2=p[c+1]-p[a+1],z2=p[c+2]-p[a+2],x=y1*z2-z1*y2,y=z1*x2-x1*z2,z=x1*y2-y1*x2;for(let k=0;k<3;k++){const g=I[i+k]*3;WN[g]+=x;WN[g+1]+=y;WN[g+2]+=z}}
      for(let i=0;i<n;i++){const j=i*3,g=id[i]*3,l=1/(Math.hypot(WN[g],WN[g+1],WN[g+2])||1),r=1-sm(.0005,.007,nn[j]);for(let e=0;e<3;e++)nn[j+e]=WN[g+e]*l*(1-r)+N0[j+e]*r}
      q.p.needsUpdate=q.nn.needsUpdate=q.sw.needsUpdate=q.don.needsUpdate=true}
    const f=t*D.fps;for(const o of this.own){o.mesh.visible=o.mesh.material.visible=true;const p=o.p.array,P=o.P,C=D.cover;if(take==='a'){p.set(P)}else for(let i=0;i<P.length/3;i++){const k=C.length===P.length/3?sm(0,5,f-C[i]):sm(.5,1.2,t),j=i*3,x=P[j],y=P[j+1]-1.70,z=P[j+2]+.015,l=Math.hypot(x,y,z),m=1-k*Math.min(.026,l*.3)/l;p[j]=x*m;p[j+1]=1.70+y*m;p[j+2]=z*m-.015}o.p.needsUpdate=true;if(take==='b'&&t>2.2)o.mesh.material.visible=false}
    for(const m of this.wire)m.visible=take==='a'||t<1.15;const F=this.face;if(F)F.on=on}
  // the ordinary worn mask again
  off(){if(this.gone)return;this.gone=true;for(const q of this.ms){q.mesh.geometry=q.g0;q.mesh.material=q.m0;q.g.dispose();q.m.dispose()}for(const o of this.own){o.mesh.geometry=o.g0;o.mesh.material.visible=false;o.g.dispose()}for(const m of this.wire)m.visible=false;if(this.face)this.face.on=undefined}
}
