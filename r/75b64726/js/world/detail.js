// Detail set: one pair of texture arrays with 36 small tiles (cloth, leather, wood, metal, food ...) laid over any model.
//   mat('leather',{tint:0x3a2418})            ready material, shared: ask twice, get the same one
//   detail(material,{layer:'wool'})           adds the detail to a material that already exists (atlas, skinned, batched: all fine)
//   detail(material,{layer:'attr'})           the layer comes from the vertex attribute _layer (0 = nothing, 1 = wool, 2 = tweed ... see layerOf())
//   dress(root)                               every material named m_<id> (or m_<id>.001) in a loaded model becomes the shared one
// No UVs are needed: the pattern is laid on from the sides at true size in the model's own space (rest pose for people).
import * as THREE from 'three';
import {DET} from './detailset.js';import {gpuArray} from '../core/texgpu.js';
export {DET};
const ids=Object.keys(DET),N=ids.length;
export const layerOf=id=>DET[id]?DET[id][0]+1:0;
/** code for the glow byte of the painted street material: 201 + layer */
export const glowOf=id=>DET[id]?201+DET[id][0]:0;
export const DU={dC:{value:null},dN:{value:null},dOn:{value:0}};
let started=false;
export function loadDetail(){if(started)return;started=true;let k=0;const u=t=>ids.map(i=>`assets/textures/detail/${i}_${t}.jpg`),done=()=>{if(++k===2)DU.dOn.value=1};DU.dC.value=gpuArray(512,u('c'),{kind:'c',aniso:4,done});DU.dN.value=gpuArray(512,u('n'),{kind:'n',aniso:2,done})}
// ---- shader parts, also used by the street materials ----
export const D_PARS=`uniform mediump sampler2DArray dC,dN;uniform float dOn;const float DT[${N}]=float[${N}](${ids.map(i=>(1/DET[i][1]).toFixed(4)).join()});
 // l = layer, p = place in the model's own metres, n = its own normal, v = towards the eye (view space), vn = view normal
 // out: c colour factor, r roughness offset; returns the bent view normal
 vec3 detailMap(float l,vec3 p,vec3 n,vec3 eye,vec3 vn,float k,out vec3 c,out float r){c=vec3(1.);r=0.;int L=int(l+.5);float t=DT[L];float px=length(fwidth(p))*t;float fd=k*dOn*(1.-smoothstep(.02,.10,px));
  vec3 a=abs(n);vec3 dx=dFdx(p)*t,dy=dFdy(p)*t,q0=dFdx(eye),q1=dFdy(eye);p*=t;if(fd<.01&&px>.6)return vn;
  int M=a.x>a.y&&a.x>a.z?0:a.y>a.z?1:2;
  vec2 u=M==0?p.zy:M==1?p.xz:p.xy,ux=M==0?dx.zy:M==1?dx.xz:dx.xy,uy=M==0?dy.zy:M==1?dy.xz:dy.xy;vec3 w=vec3(u,float(L));
  vec3 cc=textureGrad(dC,w,ux,uy).rgb;vec3 m=textureGrad(dN,w,ux,uy).agr;vec3 q1p=cross(q1,vn),q0p=cross(vn,q0);vec3 T=q1p*ux.x+q0p*uy.x,B=q1p*ux.y+q0p*uy.y;float dt=max(dot(T,T),dot(B,B));float s=dt>0.?inversesqrt(dt):0.;vec3 g=(T*(m.x*2.-1.)+B*(m.y*2.-1.))*s;
#ifdef DETAIL_SOFT
  // the second best side fades in where the surface turns, so the weave has no seam on round things
  float am=max(a.x,max(a.y,a.z));int M2=M==0?(a.y>a.z?1:2):M==1?(a.x>a.z?0:2):(a.x>a.y?0:1);float a2=M2==0?a.x:M2==1?a.y:a.z;float w2=smoothstep(.55,1.,a2/am)*.5;
  if(w2>.01){u=M2==0?p.zy:M2==1?p.xz:p.xy;ux=M2==0?dx.zy:M2==1?dx.xz:dx.xy;uy=M2==0?dy.zy:M2==1?dy.xz:dy.xy;w.xy=u;vec3 m2=textureGrad(dN,w,ux,uy).agr;cc=mix(cc,textureGrad(dC,w,ux,uy).rgb,w2);m.z=mix(m.z,m2.z,w2);T=q1p*ux.x+q0p*uy.x;B=q1p*ux.y+q0p*uy.y;dt=max(dot(T,T),dot(B,B));s=dt>0.?inversesqrt(dt):0.;g=g*(1.-w2)+(T*(m2.x*2.-1.)+B*(m2.y*2.-1.))*s*w2;}
#endif
  cc*=2.;float fc=k*dOn;c=mix(vec3(1.),cc*cc,fc);r=(m.z-.5)*fc;return normalize(vn+g*1.35*fd);}`;
let soft=true;
/** adds the detail layer to a standard material. o: layer id or 'attr', k strength 0..2, space 'local' | 'uv' (uv in metres) | 'uv1' */
export function detail(m,o={}){loadDetail();const at=o.layer==='attr',sp=o.space||'local',old=m.onBeforeCompile,key=m.customProgramCacheKey?.bind(m)||(()=>''),uL={value:at?0:DET[o.layer]?.[0]??0},uK={value:o.k??1};m.userData.detail={uL,uK};
  m.onBeforeCompile=(s,r)=>{old?.call(m,s,r);Object.assign(s.uniforms,{dC:DU.dC,dN:DU.dN,dOn:DU.dOn,uDL:uL,uDK:uK});
    s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>\nvarying vec3 vDP,vDN;${at?'attribute float _layer;varying float vDL;':''}`).replace('#include <begin_vertex>',`#include <begin_vertex>\n vDP=${sp==='local'?'position':sp==='uv'?'vec3(uv,0.)':'vec3(uv1,0.)'};vDN=${sp==='local'?'normal':'vec3(0.,0.,1.)'};${at?'vDL=_layer;':''}`);
    s.fragmentShader=(soft?'#define DETAIL_SOFT\n':'')+s.fragmentShader.replace('#include <common>',`#include <common>\nvarying vec3 vDP,vDN;uniform float uDL,uDK;${at?'varying float vDL;':''}\n${D_PARS}\nvec3 dNrm;float dRgh;`)
      .replace('#include <map_fragment>',`#include <map_fragment>\n{vec3 c=vec3(1.);dNrm=normalize(vNormal)*(${m.side===THREE.DoubleSide?'gl_FrontFacing?1.:-1.':'1.'});dRgh=0.;${at?'float L=floor(vDL+.5);if(L>.5)dNrm=detailMap(L-1.,vDP,vDN,-vViewPosition,dNrm,uDK,c,dRgh);':'dNrm=detailMap(uDL,vDP,vDN,-vViewPosition,dNrm,uDK,c,dRgh);'}diffuseColor.rgb*=c;}`)
      .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n roughnessFactor=clamp(roughnessFactor+dRgh,.04,1.);')
      .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n normal=normalize(normal+dNrm-normalize(vNormal)*(gl_FrontFacing||'+(m.side===THREE.DoubleSide?'false':'true')+'?1.:-1.));')};
  m.customProgramCacheKey=()=>key()+'|det'+(at?'a':'')+sp+(soft?1:0)+(m.side===THREE.DoubleSide?'d':'');return m}
const made=new Map();
/** shared material from the detail set. o: tint, rough, metal, k, side, vertexColors, space, name */
export function mat(id,o={}){const d=DET[id];if(!d){console.warn('mat: unknown',id);return mat('plastic',o)}const key=id+JSON.stringify(o);let m=made.get(key);if(m)return m;
  m=new THREE.MeshStandardMaterial({color:o.tint??d[4],roughness:o.rough??d[2],metalness:o.metal??d[3],vertexColors:!!o.vertexColors,side:o.side??THREE.FrontSide});m.name=o.name||'m_'+id;detail(m,{layer:id,k:o.k,space:o.space});made.set(key,m);return m}
/** swap materials named m_<id> in a loaded model. The colour, roughness and metal set in Blender win over the defaults */
export function dress(root){root.traverse(q=>{if(!q.isMesh)return;const f=m=>{const id=/^m_([a-z_]+?)(?:[._]?\d+)?$/.exec(m.name||'')?.[1];if(!id||!DET[id]||m.map||m.userData.detail)return m;return mat(id,{tint:m.color.getHex(),rough:+m.roughness.toFixed(2),metal:+m.metalness.toFixed(2),vertexColors:!!q.geometry.attributes.color,side:m.side,name:m.name})};q.material=Array.isArray(q.material)?q.material.map(f):f(q.material)});return root}
