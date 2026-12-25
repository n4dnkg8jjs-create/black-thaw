// What a vehicle looks like. Close by, a car is two draws: bodywork and glass, with every door, wheel and lid moved in the vertex
// shader by its own matrix. Everything further off, and every shadow, is one single draw for the whole street (BatchedMesh),
// which reads the state of each car (paint, dirt, snow, lamps, wheels, missing parts) from one row of a small texture.
import * as THREE from 'three';import {G} from '../core/game.js';import {A,model,tex} from '../core/assets.js';import {damp,clamp} from '../core/util.js';import {carGlass,RU} from '../world/materials.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),M4=()=>new THREE.Matrix4();
export const PART={body:0,bonnet:1,bumper_f:2,bumper_r:3,mirror_l:4,mirror_r:5,boot:6,door0:7,door1:8,door2:9,door3:10,wheel0:11,wheel1:12,wheel2:13,wheel3:14,steer:15,door4:16,door5:17,boot2:20,aux:21,aux2:22,rider:23},NP=24;
const WH=['wheel_fl','wheel_fr','wheel_rl','wheel_rr'],MAX=320;
// ---------- models ----------
const plain=(a,k=a.itemSize)=>{const n=a.count,il=a.isInterleavedBufferAttribute,src=il?a.data.array:a.array,st=il?a.data.stride:a.itemSize,off=il?a.offset:0,o=new src.constructor(n*k);for(let i=0;i<n;i++)for(let j=0;j<k;j++)o[i*k+j]=j<a.itemSize?src[i*st+off+j]:0;return new THREE.BufferAttribute(o,k,a.normalized)};
export function metres(m){const g=m.geometry,P=g.attributes.position,s=m.scale.x,n=P.count,a=new Float32Array(n*3);for(let i=0;i<n;i++){a[i*3]=P.getX(i)*s;a[i*3+1]=P.getY(i)*s;a[i*3+2]=P.getZ(i)*s}const o=new THREE.BufferGeometry();o.setAttribute('position',new THREE.BufferAttribute(a,3));o.setAttribute('normal',plain(g.attributes.normal,4));o.setAttribute('uv',plain(g.attributes.uv));o.setAttribute('color',plain(g.attributes.color));o.setAttribute('_m',plain(g.attributes._m));o.setIndex(new THREE.BufferAttribute(new Uint32Array(g.index.array),1));o.computeBoundingBox();o.computeBoundingSphere();return o}
const KITS=new Map(),NEAR=new Map();
/** the light side of a vehicle: distances, hinges, wheels. null until its file is here */
export function kit(id){let k=KITS.get(id);if(k)return k;const g=A.models['veh_'+id+'_lod'];if(!g){model('veh_'+id+'_lod');return null}k={id,at:{},g:{}};if(g.scene.userData.missing){k.missing=1;k.x={doors:[],parts:{}};KITS.set(id,k);return k}
  g.scene.traverse(o=>{if(o.userData?.doors||o.userData?.parts||o.userData?.R)k.x=o.userData;if(o.isMesh)k.g[o.name]=metres(o);else if(o.name)k.at[o.name]=o.position.clone()});k.x??={};k.x.doors??=[];k.x.parts??={};KITS.set(id,k);return k}
/** the near model: {list:[{at:node name or null, body, glass}]} */
export function near(id){let r=NEAR.get(id);if(r)return r;const g=A.models['veh_'+id];if(!g){model('veh_'+id);return null}r=[];if(!g.scene.userData.missing)g.scene.traverse(o=>{if(!o.isMesh)return;let p=o.parent,sub=null;while(p){if(/^(turret|barrel|rotor|tailrotor)$/.test(p.name)){sub=p.name;break}p=p.parent}const e=metres(o),gl=o.material.name==='glass';let q=r.find(q=>q.at===sub);if(!q)r.push(q={at:sub});q[gl?'glass':'body']=e});
  const b=r.find(q=>!q.at);if(b?.glass){r.box=b.glass.boundingBox}NEAR.set(id,r);return r}
const PARTS=new Map(),tv=V();
/** triangles and bounds of each loose part of a mesh, worked out once */
export function partsOf(geo){let r=PARTS.get(geo);if(r)return r;r={};const M=geo.attributes._m,I=geo.index,P=geo.attributes.position;if(M&&I)for(let t=0;t<I.count;t+=3){const p=M.array[I.getX(t)*4+3]>>3;if(!p)continue;const e=r[p]??={i:[],box:new THREE.Box3()};for(let k=0;k<3;k++){const j=I.getX(t+k);e.i.push(j);e.box.expandByPoint(tv.fromBufferAttribute(P,j))}}PARTS.set(geo,r);return r}
export const forget=g=>PARTS.delete(g);
// ---------- one shader ----------
let ST_=null;
const state=()=>ST_??=(()=>{const d=new Float32Array(MAX*8*4),t=new THREE.DataTexture(d,8,MAX,THREE.RGBAFormat,THREE.FloatType);t.needsUpdate=true;return{d,t}})();
let NZ=null;
export function noise(){if(NZ)return NZ;const N=128,d=new Uint8Array(N*N*4),f=(n,seed)=>{let s=seed;const r=new Float32Array(n*n).map(()=>(s=(s*16807)%2147483647)/2147483647);return(u,v)=>{const x=u*n,y=v*n,i=x|0,j=y|0,a=x-i,b=y-j,p=a*a*(3-2*a),q=b*b*(3-2*b),g=(i,j)=>r[(j%n)*n+i%n];return(g(i,j)*(1-p)+g(i+1,j)*p)*(1-q)+(g(i,j+1)*(1-p)+g(i+1,j+1)*p)*q}},a=[f(6,7),f(13,91),f(29,313),f(61,77)],b=[f(24,5),f(51,17)],c=f(128,33),e=[f(4,3),f(90,8)];
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){const u=x/N,v=y/N,o=(y*N+x)*4;d[o]=255*(a[0](u,v)*.5+a[1](u,v)*.27+a[2](u,v)*.15+a[3](u,v)*.08);d[o+1]=255*(b[0](u,v)*.6+b[1](u,v)*.4);d[o+2]=255*c(u,v);d[o+3]=255*(e[0](u,v)*.3+e[1](u,v)*.7)}
  const t=NZ=new THREE.DataTexture(d,N,N);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t}
const HV=`attribute vec4 _m;varying vec4 vM;varying vec3 vL,vLN;
#ifdef FLEET
uniform highp sampler2D uSt;flat varying int vRow;
#define ST(k) texelFetch(uSt,ivec2(k,vRow),0)
#else
uniform mat4 uPart[24];
#endif
`,NV=`#include <beginnormal_vertex>
int pid=int(_m.w*31.875+.02);vLN=objectNormal;
#ifdef FLEET
vRow=int(getIndirectIndex(gl_DrawID));vec4 s6=ST(6);bool gone=((int(s6.x)>>pid)&1)==1,whl=pid>=11&&pid<=14;mat2 wr=mat2(cos(s6.y),sin(s6.y),-sin(s6.y),cos(s6.y));if(whl)objectNormal.yz=wr*objectNormal.yz;
#else
mat4 pm=uPart[pid];objectNormal=mat3(pm)*objectNormal;
#endif
`,PV=`#include <begin_vertex>
vM=_m;vL=position;
#ifdef FLEET
if(whl){vec4 w=ST(7);vec2 c=vec2(w.w,pid<13?w.y:w.z);transformed.yz=wr*(transformed.yz-c)+c;}if(gone)transformed=vec3(0.);
#else
transformed=(pm*vec4(transformed,1.)).xyz;
#endif
`;
function shade(s){s.vertexShader=HV+s.vertexShader.replace('#include <beginnormal_vertex>',NV).replace('#include <begin_vertex>',PV);
  s.fragmentShader=`#ifdef FLEET
uniform highp sampler2D uSt;uniform vec3 uSkyH,uSkyT;flat varying int vRow;
#define ST(k) texelFetch(uSt,ivec2(k,vRow),0)
#else
uniform vec4 uS[8];uniform vec4 uIn;
#define ST(k) uS[k]
#endif
uniform sampler2D uOrm,uNz;varying vec4 vM;varying vec3 vL,vLN;float sno,slt,brn,wetn;vec4 nz;vec3 orm;
`+s.fragmentShader.replace('#include <color_fragment>',`
vec4 s0=ST(0),s1=ST(1);vec3 lens=diffuseColor.rgb;orm=texture2D(uOrm,vMapUv).rgb;int lid=int(vM.w*255.+.5)&7;float pnt=step(.5,vM.z),lamp=lid>0?1.:0.;
diffuseColor.rgb*=vColor.rgb*vColor.rgb*mix(vec3(1.),s0.rgb,pnt)*orm.r;
vec3 tw=abs(vLN);tw=max(tw-.25,0.);tw/=tw.x+tw.y+tw.z+1e-4;vec2 so=vec2(s0.w*.37,s0.w*.61);nz=texture2D(uNz,vL.zy*.31+so)*tw.x+texture2D(uNz,vL.xz*.31+so)*tw.y+texture2D(uNz,vL.xy*.31+so)*tw.z;
float cab=0.;
#ifndef FLEET
cab=step(abs(vL.x),uIn.x)*step(uIn.y,vL.z)*step(vL.z,uIn.z)*step(vL.y,uIn.w);
#endif
float low=smoothstep(1.02,.18,vL.y+(nz.r-.5)*.9),bk=smoothstep(-.35,-.85,vLN.z)*.55;
slt=(1.-cab)*s1.x*clamp(low*(.45+.9*nz.r)+bk*smoothstep(.25,.7,nz.r)*.7+smoothstep(.70,.80,nz.a)*.30,0.,1.)*(1.-.62*lamp);
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.235,.225,.21)*(.62+.75*nz.g),slt*mix(.40,.74,pnt));
sno=(1.-cab)*s1.y*smoothstep(.50,.84,vLN.y+(nz.g-.5)*.4)*smoothstep(.62,.74,vL.y)*smoothstep(1.-s1.y*.98,1.10-s1.y*.98,nz.r+.30);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.80,.85,.91)*(.93+.1*nz.b),sno);
wetn=s1.w;diffuseColor.rgb*=1.-.4*wetn;brn=s1.z*smoothstep(-.2,.5,s1.z*1.6-nz.r*.6);diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.012,.011,.011),vec3(.105,.075,.058),smoothstep(.45,.75,nz.r)),brn);`)
 .replace('#include <roughnessmap_fragment>','float roughnessFactor=clamp(2.*orm.g*vM.x,.05,1.);roughnessFactor=mix(roughnessFactor,.92,max(slt*.8,max(sno,brn*.8)));roughnessFactor=mix(roughnessFactor,.12,wetn*.8);')
 .replace('#include <metalnessmap_fragment>','float metalnessFactor=max(orm.b,vM.y)*(1.-max(slt*.8,max(sno,brn*.6)));')
 .replace('#include <emissivemap_fragment>',`
{vec4 s2=ST(2),s3=ST(3),s4=ST(4),s5=ST(5);float sd=step(0.,vL.x);vec3 em=vec3(0.);float bl=mod(s4.w,2.)>.5?1.:0.,br=s4.w>1.5?1.:0.;
if(lid==1)em=s2.rgb*mix(s5.y,s5.x,sd)*(.18+1.1*lens);else if(lid==2)em=s3.rgb*mix(s5.w,s5.z,sd)*(.12+1.2*lens);else if(lid==3)em=s4.rgb*(.15+lens);else if(lid==4)em=vec3(1.,.93,.78)*s2.w*lens;else if(lid==5)em=vec3(3.2,1.1,.06)*bl*(.2+lens);else if(lid==6)em=vec3(3.2,1.1,.06)*br*(.2+lens);else if(lid==7)em=lens*lens*(.35+s2.w)*step(.02,s2.w)*1.6;
totalEmissiveRadiance+=em*(1.-brn)*(1.-.45*slt)*(1.-.8*sno);totalEmissiveRadiance+=vec3(1.9,.36,.03)*s3.w*smoothstep(.55,.80,nz.r)*brn;}
#ifdef FLEET
// windows of the distant versions: they mirror the sky above and the darker street below, as the real panes do close by
if(lid==0&&vM.x<.13&&pnt<.5&&vColor.r<.1){vec3 vd=normalize(vViewPosition),rw=inverseTransformDirection(reflect(-vd,normal),viewMatrix);float fz=.10+.90*pow(1.-clamp(dot(vd,normal),0.,1.),4.);totalEmissiveRadiance+=mix(uSkyH*.30,mix(uSkyH,uSkyT,smoothstep(.1,.8,rw.y)),smoothstep(-.06,.14,rw.y))*fz*(1.-brn)*(1.-.6*slt)+uSkyH*.035;}
#endif`)}
export const base=o=>new THREE.MeshStandardMaterial({name:'body',vertexColors:true,map:tex('veh_c.jpg',true,false),normalMap:tex('veh_n.jpg',false,false),normalScale:new THREE.Vector2(1,1),envMapIntensity:1.15,...o});
export const flip=()=>{for(const k of['veh_c.jpg','veh_n.jpg','veh_orm.jpg']){const t=tex(k,k==='veh_c.jpg',false);if(t.flipY){t.flipY=false;t.anisotropy=8;if(t.image)t.needsUpdate=true}}};
export const IDENT=(()=>{const a=new Float32Array(NP*16);for(let i=0;i<NP;i++)a[i*16]=a[i*16+5]=a[i*16+10]=a[i*16+15]=1;return a})();
/** bodywork material of one near car: S its 32 state numbers, P its part matrices */
export function bodyMat(S,P=IDENT,box=null){flip();const U={uS:{value:S},uPart:{value:P},uIn:{value:box||new THREE.Vector4(-1,0,0,0)},uOrm:{value:tex('veh_orm.jpg',false,false)},uNz:{value:noise()}},m=base();m.userData.U=U;m.onBeforeCompile=s=>{Object.assign(s.uniforms,U);shade(s)};m.customProgramCacheKey=()=>'veh_near';return m}
/** car glass: dark tint, sky in it, clearer when one looks straight through */
export function glassMat(P=IDENT){const m=carGlass({tint:0x18211f,see:.60,film:.45}),was=m.onBeforeCompile,U={uPart:{value:P}};m.onBeforeCompile=s=>{was(s);Object.assign(s.uniforms,U);s.vertexShader='attribute vec4 _m;uniform mat4 uPart[24];\n'+s.vertexShader.replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\nmat4 pm=uPart[int(_m.w*31.875+.02)];objectNormal=mat3(pm)*objectNormal;').replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed=(pm*vec4(transformed,1.)).xyz;')};m.customProgramCacheKey=()=>'veh_glass';return m}
// ---------- the whole street in one draw ----------
class Fleet extends THREE.BatchedMesh{
  constructor(){const s=state();const U={uSkyH:RU.skyH,uSkyT:RU.skyT,uSt:{value:s.t},uOrm:{value:tex('veh_orm.jpg',false,false)},uNz:{value:noise()}},m=base({normalMap:null});m.defines={...m.defines,FLEET:''};m.onBeforeCompile=q=>{Object.assign(q.uniforms,U);shade(q)};m.customProgramCacheKey=()=>'veh_fleet';super(MAX,126000,330000,m);this.userData.keep=true;this.name='veh_fleet';this.frustumCulled=false;this.castShadow=this.receiveShadow=true;this.sortObjects=false;this.perObjectFrustumCulled=true;this.ids=new Map();this.list=[];this.raycast=()=>{}}
  geo(id){let r=this.ids.get(id);if(r!==undefined)return r;const k=kit(id);if(!k||!k.g.mid)return null;r={};for(const n of['mid','far','shade'])if(k.g[n]){const q=k.g[n],V=this._nextVertexStart+q.attributes.position.count,I=this._nextIndexStart+q.index.count;
      // the street keeps room for new kinds of vehicle: it grows when one comes that does not fit
      if(V>this._maxVertexCount||I>this._maxIndexCount)this.setGeometrySize(Math.max(this._maxVertexCount,Math.ceil(V*1.25)),Math.max(this._maxIndexCount,Math.ceil(I*1.25)));r[n]=this.addGeometry(q)}r.far??=r.mid;r.shade??=r.far;this.ids.set(id,r);for(const n of['mid','far','shade'])if(k.g[n]){k.g[n].dispose();k.g[n]=1}return r}
  add(v){const id=v.mine&&v.id==='estate'?'mycar':v.id;let g=null;try{g=this.geo(id)}catch(e){this.ids.set(id,null);G.oops?.(e)}if(!g||v.fi!==undefined||this.list.length>=MAX)return;v.fi=this.addInstance(g.mid);v.fg=g;this.list.push(v)}
  del(v){if(v.fi===undefined)return;this.deleteInstance(v.fi);v.fi=undefined;const i=this.list.indexOf(v);if(i>=0)this.list.splice(i,1)}
  write(){const s=state();for(const v of this.list)s.d.set(v.S,v.fi*32);s.t.needsUpdate=true}
  sync(){const t=G.frame_??G.time;for(const v of this.list)this.setMatrixAt(v.fi,v.obj.matrixWorld)}
  onBeforeRender(r,s,cam,g,m){this.sync();for(const v of this.list){const k=v.lodK,on=v.obj.visible&&(k===1||k===2);this.setVisibleAt(v.fi,on);if(on)this.setGeometryIdAt(v.fi,k===1?v.fg.mid:v.fg.far)}super.onBeforeRender(r,s,cam,g,m)}
  onBeforeShadow(r,o,cam,sc,g,dm){this.sync();for(const v of this.list){const on=v.obj.visible&&v.lodK<3&&!v.sunk&&(v.near??0)<95;this.setVisibleAt(v.fi,on);if(on)this.setGeometryIdAt(v.fi,v.fg.shade)}super.onBeforeRender(r,null,sc,g,dm)}
}
let F=null;export const fleet=()=>{if(!F){flip();F=new Fleet();G.scene.add(F)}return F};
const order=[],fw=V();
/** once a frame: who is drawn how */
export function sortFleet(dt){const f=fleet(),q=G.settings.quality,R=q==='low'?9:q==='high'?17:13,N=q==='low'?2:q==='high'?6:4,cam=G.camera,fd=(G.scene.fog?.density||0);order.length=0;if(cam)cam.getWorldDirection(fw);const cp=cam?.position||G.focus;
  for(const v of G.vehicles){if(v.gone)continue;if(v.fi===undefined&&!v.nofleet)f.add(v);const p=v.obj.position,dx=p.x-cp.x,dy=p.y-cp.y,dz=p.z-cp.z,d=Math.sqrt(dx*dx+dy*dy+dz*dz)-Math.max(0,v.d.s[2]-2.4);v.cd=d;const own=v===G.player?.vehicle,far=v.subs?170:v.tail?60/* an ambulance with its crew out: its back doors stand open, which only the near model shows */:v.owned_||v.glass||v.dead?42:v.doorsOpen?34:R,on=d<far+(v.lodK===0?2:0);
    if(own||on)order.push(v),v.lodS=own?-99:v.subs?-50:v.tail?-40:d+(dx*fw.x+dz*fw.z<-3?25:0);else v.lodW=d<(q==='low'?34:46)?1:d*fd>3.2||d>420?3:2}
  order.sort((a,b)=>a.lodS-b.lodS);for(let i=0;i<order.length;i++){const v=order[i];v.lodW=i<N||v.lodS<0?0:1}
  for(const v of G.vehicles){let k=v.lodW??1;if(k===0&&!v.dress())k=1;if(v.fi===undefined&&k===1)k=v.dress()?0:3;if(k!==v.lodK){v.lodK=k;v.model.visible=k===0}}f.write()}
/** the 32 numbers of one vehicle. They are its own; every frame they are written where the graphics card looks for them: at the number the
    vehicle has in the big mesh. (A row given out once and for all did not stay in step with that number: cars far off wore the paint, the
    damage and the wheel places of others.) */
export const row=()=>new Float32Array(32);
export const unrow=()=>{};
