// Wrecks of the breaker's yard, made from the real cars (tools/veh_wreck.py): whole on their rims, stripped shells, cars pressed flat for
// stacks, and loose goods. Everything is one draw call (BatchedMesh) with three distances. Sizes in WRECKS are measured from the models.
import * as THREE from 'three';import {G} from '../core/game.js';import {A,model,tex} from '../core/assets.js';import {metres,noise,base,flip} from '../vehicles/body.js';
/** kind: w across, l along the yaw direction, h highest point, top where the next car rests, door how far an open door reaches to that side. All in metres, origin in the middle of the footprint at the lowest point */
export const WRECKS={
 estate:{w:1.75,h:1.37,l:4.92,top:1.31,door:1.48},
 estate_shell:{w:1.75,h:1.27,l:4.74,top:1.21},
 estate_flat:{w:1.96,h:0.6,l:4.78,top:0.57},
 sedan:{w:1.85,h:1.33,l:4.72,top:1.27,door:-1.53},
 sedan_shell:{w:1.85,h:1.26,l:4.73,top:1.2},
 sedan_flat:{w:2.03,h:0.56,l:4.75,top:0.53},
 van:{w:2.13,h:2.24,l:6.22,top:2.18,door:1.33},
 van_shell:{w:2.13,h:2.11,l:5.55,top:2.05},
 van_flat:{w:2.27,h:0.68,l:5.58,top:0.65},
 pickup:{w:2.02,h:1.72,l:5.21,top:1.66,door:1.9},
 pickup_shell:{w:2.02,h:1.52,l:5.24,top:1.46},
 pickup_flat:{w:2.18,h:0.58,l:5.26,top:0.55},
 patrol:{w:2.05,h:1.79,l:4.77,top:1.73,door:1.52},
 patrol_shell:{w:2.05,h:1.5,l:4.96,top:1.44},
 patrol_flat:{w:2.25,h:0.62,l:4.97,top:0.59},
 bus:{w:2.63,h:2.99,l:4.75,top:2.93,door:-1.69},
 bus_shell:{w:2.63,h:2.74,l:4.78,top:2.68},
 bus_flat:{w:2.78,h:0.7,l:4.83,top:0.67},
 tyres:{w:2.73,h:1.2,l:2.19,top:1.18},
 doors:{w:2.8,h:1.53,l:1.88,top:1.51},
 engines:{w:2.5,h:0.78,l:1.54,top:0.76},
 bumpers:{w:3.66,h:0.97,l:1.58,top:0.95},
 exhausts:{w:3.36,h:0.75,l:1.89,top:0.73},
 batteries:{w:1.2,h:0.59,l:0.8,top:0.57},
 rims:{w:2.25,h:1.27,l:1.11,top:1.25},
 cube:{w:1.14,h:0.92,l:1.26,top:0.9},
 cube2:{w:1.13,h:0.91,l:1.26,top:0.89}
};
const CARS=['estate','sedan','van','pickup','patrol','bus'],split=k=>{const[c,s]=k.split('_');return CARS.includes(c)?['wreck_'+c,s||'whole']:['wreck_bits',c]};
// faded paint: brick, dull blue, cream, fir green, ochre, navy, silver, dark red, white, brown
const PAINT=['#8a4636','#5d7486','#b3ab94','#4a6a58','#b79a56','#39465e','#a3a8a9','#772c28','#c9c9c2','#6a5040'],OWN={patrol:'#2a3442',bus:'#c7b98e'};
const R=(s,k)=>{const x=Math.sin(s*127.1+k*311.7)*43758.5453;return x-Math.floor(x)};
const wait=[],list=[],MAX=260,v=new THREE.Vector3(),m4=new THREE.Matrix4(),q=new THREE.Quaternion(),up=new THREE.Vector3(0,1,0),one=new THREE.Vector3(1,1,1);
function material(){flip();const r=tex('veh_rust.jpg',false,true),orm=tex('veh_orm.jpg',false,false);r.wrapS=r.wrapT=THREE.RepeatWrapping;r.anisotropy=4;
  const U={uRust:{value:r},uOrm:{value:orm},uNz:{value:noise()}},m=base({normalMap:null});m.name='wreck';m.onBeforeCompile=s=>{Object.assign(s.uniforms,U);
    s.vertexShader='attribute vec4 _m;varying vec4 vM,vT;varying vec3 vL,vLN;varying float vR;\n'+s.vertexShader.replace('#include <color_vertex>','vColor=vec4(color.rgb,1.);float bi=getIndirectIndex(gl_DrawID);vT=getBatchingColor(bi);vR=bi;').replace('#include <begin_vertex>','#include <begin_vertex>\nvM=_m;vL=position;vLN=normal;');
    s.fragmentShader='uniform sampler2D uRust,uOrm,uNz;varying vec4 vM,vT;varying vec3 vL,vLN;varying float vR;float rst,snw;vec3 orm,r1,r2;\n'+s.fragmentShader.replace('#include <color_fragment>',`
orm=texture2D(uOrm,vMapUv).rgb;vec3 ln=abs(vLN),dx=dFdx(vL),dy=dFdy(vL);float so=floor(vR+.5)*.377;vec2 ru,gx,gy;
if(ln.x>ln.y&&ln.x>ln.z){ru=vec2(vL.z,-vL.y);gx=vec2(dx.z,-dx.y);gy=vec2(dy.z,-dy.y);}else if(ln.y>ln.z){ru=vL.xz;gx=dx.xz;gy=dy.xz;}else{ru=vec2(vL.x,-vL.y);gx=vec2(dx.x,-dx.y);gy=vec2(dy.x,-dy.y);}
r1=textureGrad(uRust,ru*.42+so,gx*.42,gy*.42).rgb;r2=textureGrad(uRust,ru*1.7+so*1.7,gx*1.7,gy*1.7).rgb;
float pt=step(.65,vM.z),tnt=step(.9,vM.z),gls=step(.12,vM.z)*step(vM.z,.38),blk=step(.4,vM.z)*step(vM.z,.6),k=r1.r*.62+r2.r*.38+vM.w*.85;
if(blk>.5&&vM.w>r2.g*.55+r1.g*.45+.12)discard;
float ok=(1.-gls)*(1.-blk);rst=clamp((k-.84)/.13+.5,0.,1.)*mix(.35,1.,max(pt,step(.4,vM.y)))*ok;float w2=clamp((k-.77)/.05+.5,0.,1.)*pt*ok;
vec3 pc=vec3(1.);if(tnt>.5){float g=dot(vT.rgb,vec3(.33));pc=mix(vT.rgb,vec3(g),.30)*(.75+.5*r1.b);}
diffuseColor.rgb*=pc*orm.r;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.10,.07,.05),.35*w2);
vec3 rc=mix(vec3(.085,.036,.020),vec3(.34,.135,.052),r2.b)*(.55+.75*r1.b)*(.6+.6*r2.g);diffuseColor.rgb=mix(diffuseColor.rgb,rc,rst);
diffuseColor.rgb*=vColor.rgb*vColor.rgb;
if(gls>.5){vec2 cu=ru*9.;vec2 ci=floor(cu);float a=9.,b=9.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 c=ci+vec2(x,y),h=fract(sin(vec2(dot(c,vec2(127.1,311.7)),dot(c,vec2(269.5,183.3))))*43758.5);float d=length(c+h-cu);if(d<a){b=a;a=d;}else if(d<b)b=d;}float e=1.-smoothstep(.02,.09,b-a);diffuseColor.rgb=mix(vec3(.10,.13,.13),vec3(.62,.70,.70),e*.85+.10*r2.g);}
snw=vT.a*ok*smoothstep(.62,.86,vLN.y+(r2.g-.5)*.4)*smoothstep(.30,.42,r1.g+.10);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.80,.85,.91),snw);if(blk>.5)diffuseColor.rgb*=.92+.12*r2.g;`)
    .replace('#include <roughnessmap_fragment>','float roughnessFactor=clamp(2.*orm.g*vM.x,.05,1.);if(blk>.5)roughnessFactor=.95;else{roughnessFactor=max(roughnessFactor,mix(.30,.46,pt));roughnessFactor=mix(roughnessFactor,.94,max(rst,snw));}')
    .replace('#include <metalnessmap_fragment>','float metalnessFactor=max(orm.b,vM.y)*(1.-max(rst,snw))*ok;')
    .replace('#include <normal_fragment_maps>',`{float nr=1.-smoothstep(3.,9.,vViewPosition.z);if(nr>0.&&gls<.5){float hh=r2.g*mix(.0012,.0045,rst)+r1.g*blk*.02;vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition),a=cross(py,normal),b=cross(normal,px);float dt=dot(px,a);vec3 gr=sign(dt)*(dFdx(hh)*a+dFdy(hh)*b);normal=normalize(mix(normal,normalize(abs(dt)*normal-gr),nr));}}`)};
  m.customProgramCacheKey=()=>'veh_wreck';return m}
const FIT=['','_mid','_far'];
class Yard extends THREE.BatchedMesh{
  constructor(geo){let V=0,I=0;for(const g of geo.values())for(const e of Object.values(g)){V+=e.attributes.position.count;I+=e.index.count}super(MAX*2,V,I,material());this.name='wrecks';this.frustumCulled=false;this.castShadow=this.receiveShadow=true;this.sortObjects=false;this.perObjectFrustumCulled=true;this.raycast=()=>{};this.on=true;
    this.ids=new Map();for(const[k,g]of geo){const r={};for(const n in g){r[n]=this.addGeometry(g[n]);g[n].dispose()}this.ids.set(k,r)}}
  put(o){const g=this.ids.get(o.key);if(!g)return;m4.compose(v.set(o.x,o.y,o.z),q.setFromAxisAngle(up,o.yaw),one);o.g=[g.near,g.mid,g.far];o.id=this.addInstance(g.near);this.setMatrixAt(o.id,m4);const c=new THREE.Color(o.tint??OWN[o.kind.split('_')[0]]??PAINT[R(o.seed,1)*PAINT.length|0]);o.f=.82+.3*R(o.seed,2);this.setColorAt(o.id,new THREE.Vector4(c.r*o.f,c.g*o.f,c.b*o.f,o.snow?1:0));
    if(o.snow&&g.snow!==undefined){o.sid=this.addInstance(g.snow);this.setMatrixAt(o.sid,m4);this.setColorAt(o.sid,new THREE.Vector4(1,1,1,0))}o.lod=0;list.push(o)}
  sort(cam,sh){const s=G.settings?.quality,h=s==='low'?.55:s==='high'?1.5:1,a=11*h,b=34*h,p=cam.position;let n=0;for(const o of list){const d=Math.max(0,Math.hypot(o.x-p.x,o.y-p.y,o.z-p.z)-o.r),k=d>250?3:d<a+(o.lod===0?1:0)?0:d<b+(o.lod<=1?2:0)?1:2;o.lod=k;const on=k<3&&!(sh&&d>90);this.setVisibleAt(o.id,on);if(on){n++;this.setGeometryIdAt(o.id,o.g[sh?2:k])}if(o.sid!==undefined)this.setVisibleAt(o.sid,on&&!sh&&k<2)}return n}
  onBeforeRender(r,s,cam,g,m){this.sort(cam,false);super.onBeforeRender(r,s,cam,g,m)}
  onBeforeShadow(r,o,cam,sc,g,dm){this.sort(G.camera||cam,true);super.onBeforeRender(r,null,sc,g,dm)}
}
let Y=null,busy=false;
async function build(){busy=true;const ids=[...CARS.map(c=>'wreck_'+c),'wreck_bits'];await Promise.all(ids.map(model));const geo=new Map();
  for(const id of ids){const s=A.models[id]?.scene;if(!s||s.userData.missing)continue;s.updateMatrixWorld(true);s.traverse(o=>{if(!o.isMesh)return;const[n,t]=o.name.split('_'),k=id+'/'+n;let g=geo.get(k);if(!g)geo.set(k,g={});g[t||'near']=metres(o)})}
  for(const id of ids)delete A.models[id];if(!geo.size){busy=false;return}Y=new Yard(geo);G.scene.add(Y);for(const o of wait.splice(0))Y.put(o);busy=false;G.bus.emit('wrecks',Y)}
/** Puts one wreck down, its lowest point at y. Returns the height where the next one can rest. o: seed, snow (default true), solid (makes a collision box), tint */
export function place(kind,x,y,z,yaw=0,{seed=x*7+z*3,snow=true,solid=false,tint}={}){const d=WRECKS[kind];if(!d){console.warn('no such wreck',kind);return y}const[id,n]=split(kind);const o={kind,key:id+'/'+n,x,y,z,yaw,seed,snow,tint,r:Math.hypot(d.w,d.l)/2};
  if(solid)G.phys.box(x,y+d.h*.48,z,d.w*.47,d.h*.48,d.l*.48,yaw,{mat:'metal'});
  if(Y)Y.put(o);else{wait.push(o);if(!busy&&typeof document!=='undefined'){busy=true;const go=()=>build().catch(e=>{busy=false;console.warn('wrecks',e)});G.bus?setTimeout(go,0):go()}}return y+d.top}
/** the same for builders that hand in their kits; the kits are not used */
export const wreck=(K,F,x,y,z,yaw,kind,seed,o={})=>place(kind,x,y,z,yaw,{seed,...o});
export const wreckCount=()=>({n:list.length,waiting:wait.length,mesh:Y});
