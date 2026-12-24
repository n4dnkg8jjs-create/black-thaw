// Film sets whose light is painted in beforehand (Blender, tools/scenes). A set is one GLB (UV0 in metres, UV1 for the light map, vertex tint),
// small tiling textures (<name>_c colour, <name>_n: normal x, y and roughness) and one or two light maps.
// Real lamps of the game do not light the painted parts a second time; spot lights with shadows (torch, search light) do.
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';import {bytes} from '../core/files.js';
const GL=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const TL=new THREE.TextureLoader(),cache=new Map();
export const img=(url,srgb=false,o={})=>{let p=cache.get(url);if(!p){p=new Promise((res,rej)=>TL.load(url,t=>{if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.flipY=!!o.flip;if(!o.clamp)t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=o.aniso??4;if(o.nomip){t.generateMipmaps=false;t.minFilter=THREE.LinearFilter}t.channel=o.channel||0;res(t)},undefined,()=>rej(new Error('picture missing '+url))));cache.set(url,p)}return p};
const spec=`
 {vec3 Pw=vWP;vec3 Lr=lightMapIrradiance;float lmL=dot(Lr,vec3(.3333)),oc=clamp(lmL*uOcc,0.,1.);vec3 Vn=normalize(vViewPosition),dirS=vec3(0.);float ws=0.;
  for(int i=0;i<NL;i++){vec3 d=uLp[i]-Pw;float r2=dot(d,d);vec3 l=normalize((viewMatrix*vec4(d,0.)).xyz);float w=dot(uLc[i],vec3(.333))/(r2+.02);dirS+=l*w;ws+=w;float nl=clamp(dot(normal,l),0.,1.);
   if(nl>0.)reflectedLight.directSpecular+=uLc[i]/(r2+.03)*nl*oc*BRDF_GGX(l,Vn,normal,material);}
  // relief: the painted light knows nothing of the grain of a surface, so lean it towards the lamps
  if(ws>0.){dirS=normalize(dirS);irradiance*=clamp(1.+uRel*(dot(normal,dirS)-dot(nonPerturbedNormal,dirS)),.25,1.9);}
  {vec3 q=(Pw-uF.xyz)/max(uFr,.01);irradiance*=1.+uF.w*exp(-dot(q,q));}
  irradiance+=uAmb*(.75+.25*normal.y);
  radiance*=mix(.12,1.,oc);}`;
let WP='\nvarying vec3 vWP;\n';
const GLB=async id=>GL.parseAsync(await bytes(`assets/models/${id}.glb`),'');
// o: {lm,lmK, lm2, map,normalMap,packed, ...standard parameters}, S: shared uniforms of the set
export function bakedMaterial(o,S){const {lm,lm2,packed,...p}=o,m=new THREE.MeshStandardMaterial({vertexColors:true,shadowSide:THREE.DoubleSide,...p});if(lm){m.lightMap=lm;m.lightMapIntensity=S.range*Math.PI}
  if(packed&&m.normalMap)m.roughnessMap=m.normalMap;const NL=S.uLp.value.length;
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,{uLp:S.uLp,uLc:S.uLc,uOcc:S.uOcc,uRel:S.uRel,uF:S.uF,uFr:S.uFr,uK1:S.uK1,uK2:S.uK2,uAmb:S.uAmb,uLm2:{value:lm2||null}});
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>'+WP).replace('#include <project_vertex>','#include <project_vertex>\nvWP=(modelMatrix*vec4(transformed,1.)).xyz;');
    let f=s.fragmentShader.replace('#include <common>',`#include <common>${WP}uniform vec3 uLp[NL],uLc[NL];uniform float uOcc,uRel,uK1,uK2,uFr;uniform vec3 uAmb;uniform vec4 uF;${lm2?'uniform sampler2D uLm2;':''}`);
    if(packed)f=f.replace('#include <roughnessmap_fragment>',THREE.ShaderChunk.roughnessmap_fragment.replace('texelRoughness.g','texelRoughness.b')).replace('#include <normal_fragment_maps>',THREE.ShaderChunk.normal_fragment_maps.replace('mapN.xy *= normalScale;','mapN.z=sqrt(max(0.,1.-dot(mapN.xy,mapN.xy)));mapN.xy*=normalScale;'));
    if(lm){let b=THREE.ShaderChunk.lights_fragment_begin.replace('#if ( NUM_POINT_LIGHTS > 0 ) && defined( RE_Direct )','#if 0').replace(/#if \( NUM_DIR_LIGHTS > 0 \) && defined\( RE_Direct \)/,'#if 0').replace('irradiance += getLightProbeIrradiance( lightProbe, geometryNormal );','').replace(/vec3 irradiance = getAmbientLightIrradiance\( ambientLightColor \);/,'vec3 irradiance=vec3(0.);').replace(/#if \( NUM_HEMI_LIGHTS > 0 \)/,'#if 0');
      f=f.replace('#include <lights_fragment_begin>',b).replace('#include <lights_fragment_maps>',THREE.ShaderChunk.lights_fragment_maps.replace('* lightMapIntensity;',`* lightMapIntensity*uK1;${lm2?'lightMapIrradiance+=texture2D(uLm2,vLightMapUv).rgb*lightMapIntensity*uK2;':''}`).replace('iblIrradiance += getIBLIrradiance( geometryNormal );','')+spec)}
    s.fragmentShader='#define NL '+NL+'\n'+f};m.customProgramCacheKey=()=>`baked${lm?1:0}${lm2?1:0}${packed?1:0}${NL}`;return m}
// def: {glb, dir, range, lms:[url,url2], lamps:[[x,y,z,r,g,b]], occ, mats:{name:{t:'texture name',rough,metal,...} | (S)=>Material}}
export async function loadSet(def){const lamps=def.lamps||[],S={range:def.range||4,uLp:{value:lamps.map(l=>new THREE.Vector3(l[0],l[1],l[2]))},uLc:{value:lamps.map(l=>new THREE.Color(l[3],l[4],l[5]))},uOcc:{value:def.occ??3},uRel:{value:def.relief??1.1},uF:{value:new THREE.Vector4(0,0,0,0)},uFr:{value:.3},uK1:{value:1},uK2:{value:1},uAmb:{value:new THREE.Color(...(def.amb||[0,0,0]))}};
  const D=def.dir||'assets/textures/set/';
  const [O,[lm,lm2]]=await Promise.all([GLB(def.glb),Promise.all((def.lms||[]).map(u=>img(u,true,{clamp:1,channel:1,aniso:2})))]);const M={};
  await Promise.all(Object.entries(def.mats).map(async([k,d])=>{if(typeof d==='function'){M[k]=d(S);return}const {t,sheet,arm,free,...p}=d;if(t)[p.map,p.normalMap]=await Promise.all([img(D+t+'_c.webp',true),img(D+t+'_n.webp')]);if(sheet)p.map=await img(D+sheet+'.webp',true,{clamp:1,aniso:8});
    if(arm){[p.map,p.normalMap,p.roughnessMap]=await Promise.all([img(D+arm+'_c.webp',true),img(D+arm+'_n.webp'),img(D+arm+'_r.webp')]);p.metalnessMap=p.roughnessMap}
    M[k]=bakedMaterial({...p,packed:!!t,lm:free?null:lm,lm2:free?null:lm2},S);M[k].name=k}));
  // moving parts come as one mesh per material: gather them in a group that sits on their pivot
  const root=O.scene,N={},L=[];root.traverse(o=>o.isMesh&&L.push(o));for(const o of L){const[p,k0]=o.name.split('__'),k=k0||(o.material.name||'');o.material=M[k]||(console.warn('set',def.glb,'no material',k),o.material);o.castShadow=!/glass|bulb|screen|ember|glow|print/.test(k);o.receiveShadow=true;if(p==='static')continue;
    let g=N[p];if(!g){g=N[p]=new THREE.Group();g.name=p;g.position.copy(o.position);g.quaternion.copy(o.quaternion);root.add(g)}o.position.set(0,0,0);o.quaternion.identity();o.scale.set(1,1,1);g.add(o)}
  return{root,N,M,S,dispose(){root.traverse(o=>o.isMesh&&o.geometry.dispose());for(const k in M)M[k].dispose();for(const t of[lm,lm2])t?.dispose();for(const[u,p]of[...cache])if(Object.values(M).some(m=>true)&&u.startsWith(D)){p.then(t=>t.dispose());cache.delete(u)}for(const u of def.lms||[])cache.delete(u)}}}
