// One shader for everything a person is made of. Two kinds of mesh use it:
//   merged people (vertex attribute _zone): one mesh, one material. The low 3 bits of _zone pick the colour in uTint and what the pixel is
//     (0 as painted, 1 coat, 2 trousers, 3 hat and scarf, 4 shirt, 5 hair, 6 skin, 7 eyes and teeth), the rest is the part number (hat, gloves, hair ...): uOff hides parts.
//   single pieces (conversation heads, masks, old files): the material's name says what it is: skin* mask* hair* eye*, the rest is cloth.
// Light goes a little way into skin and comes out red (olive for a Bheem). Vertex attribute _layer picks the weave (js/world/detail.js).
import * as THREE from 'three';
import {detail} from '../world/materials.js';
import {HEAD_V,HEAD_N,HEAD_F,HEAD_SKIN,HEAD_EYE,headMove} from './heads.js';
import {woundUniforms,woundShader} from '../combat/facehit.js';
const LIGHT=THREE.ShaderChunk.lights_physical_pars_fragment.replace('vec3 irradiance = dotNL * directLight.color;',`vec3 irradiance = dotNL * directLight.color;vec3 irrD=irradiance;
	if(gKind>.5&&gKind<2.5){float nl=dot(geometryNormal,directLight.direction);vec3 w=uSss;vec3 k=max((vec3(nl)+w)/(1.+w),0.);irrD=k*k*(1.+w*.6)*directLight.color;}`).replace('reflectedLight.directDiffuse += irradiance * BRDF_Lambert','reflectedLight.directDiffuse += irrD * BRDF_Lambert');
export const SSS={human:[.34,.13,.07],dark:[.26,.10,.05],bheem:[.20,.17,.07]};
const white=()=>new THREE.Color(1,1,1);
/** uniforms shared by all materials of one person */
export const personUniforms=ch=>({uWet:{value:0},uBld:{value:new THREE.Vector2()},uTint:{value:[1,1,1,1,1,1,1].map(white)},uSss:{value:new THREE.Vector3(...SSS.human)},uOff:{value:0},uCap:{value:0},uSkn:{value:new THREE.Vector4(1,1,1,0)},uFat:{value:0},...woundUniforms(ch)});
const kind=n=>/^mask_hair/.test(n)?3:/^mask/.test(n)?2:/skin/.test(n)?1:/hair/.test(n)?3:/^(eye|teeth|tongue)/.test(n)?4:0;
const NOISE=`float hh(vec3 p){return fract(sin(dot(p,vec3(12.7,78.2,37.7)))*43758.5);}float nn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(hh(i),hh(i+vec3(1,0,0)),f.x),mix(hh(i+vec3(0,1,0)),hh(i+vec3(1,1,0)),f.x),f.y),mix(mix(hh(i+vec3(0,0,1)),hh(i+vec3(1,0,1)),f.x),mix(hh(i+vec3(0,1,1)),hh(i+1.),f.x),f.y),f.z);}\n`;
// the false hands use the picture of the real ones: in silicone the folds are shallow, only a little darker and redder than the rest
const SILICONE=`\n#ifdef USE_MAP\n{float q=dot(sampledDiffuseColor.rgb,vec3(.3,.59,.11)),m=.42;if(q<m){float w=m*(.68+.32*smoothstep(0.,m,q))/max(q,.004);diffuseColor.rgb=mix(diffuseColor.rgb*w,diffuse*vec3(1.05,.93,.88)*m*(.68+.32*q/m),1.-smoothstep(.1,.7,q/m));}}\n#endif`;
export function skinShader(m,u,o={}){const K=kind(m.name),FH=/^mask_skin_hand/.test(m.name),zone=!!o.zone,HD=!!(o.head&&u.uHd&&!o.zone),FT=o.fit,ft=FT&&{a:{value:new THREE.Color(FT.coat)},b:{value:new THREE.Color(FT.trousers||'#23262c')},c:{value:new THREE.Color(FT.scarf||FT.coat)},d:{value:new THREE.Color(FT.band||'#000')},e:{value:new THREE.Vector3(FT.hem||0,FT.band?1:0,FT.part||0)}},uk={value:K},tone={value:o.tone??0}; // tone: single pieces that follow uTint (hair 5, skin 6)
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,u);s.uniforms.uKind=uk;s.uniforms.uTone=tone;if(ft){m.side=THREE.DoubleSide;for(const k in ft)s.uniforms['uF'+k]=ft[k]}
    s.vertexShader=s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>\n if(uFat!=0.){/* thin or stout: the trunk, not the arms */vec2 c0=vec2(0.,-.02);float y0=(position.y-1.07)/.19,fb=exp(-y0*y0)*(1.-smoothstep(.22,.34,abs(position.x)));transformed.xz=c0+(transformed.xz-c0)*(1.+uFat*fb*vec2(.8,1.25));}`).replace('#include <common>',`#include <common>\nvarying vec3 vRest;uniform float uCap,uFat;${HD?HEAD_V:''}${zone?'attribute float _zone;varying float vZone;uniform int uOff;':''}`).replace('#include <skinning_vertex>',`#include <skinning_vertex>\n vRest=position;${zone?'int zz=int(_zone+.5);vZone=float(zz&7);':''}`).replace('#include <morphtarget_vertex>',`#include <morphtarget_vertex>${HD?'\n'+headMove(K===1)+'\n':''}${K>=1&&K<=3&&!zone?` /* hair lies flat under a cap that was made for another head (uCap = height of its band) */
 if(uCap>0.){float cy=transformed.y-uCap,ck=smoothstep(-.012,.022,cy);transformed.xz=vec2(0.,-.028)+(transformed.xz-vec2(0.,-.028))*(1.-${K>2?'.13':'.07'}*ck);if(cy>.03)transformed.y=uCap+.03+(cy-.03)*${K>2?'.35':'.45'};}`:''}`);
    if(HD&&K===1)s.vertexShader=s.vertexShader.replace('#include <fog_vertex>','#include <fog_vertex>\n if(uHd[5].w>.5&&abs(position.x)>.4)gl_Position=vec4(0.,0.,-2.,1.);');
    if(HD)s.vertexShader=s.vertexShader.replace('#include <morphnormal_vertex>','#include <morphnormal_vertex>\n'+HEAD_N);
    if(zone)s.vertexShader=s.vertexShader.replace('#include <fog_vertex>',`#include <fog_vertex>\n if(((uOff>>(zz>>3))&1)==1)gl_Position=vec4(0.,0.,-2.,1.);`);
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>\nvarying vec3 vRest;uniform float uKind,uWet;uniform int uTone;uniform vec2 uBld;uniform vec3 uSss,uTint[7];float gKind;${zone?'varying float vZone;':''}\n${NOISE}${HD?HEAD_F+'float hBe=0.;':''}`)
      .replace('#include <lights_physical_pars_fragment>',LIGHT)
      .replace('#include <map_fragment>',`#include <map_fragment>\n${zone?'{int z=int(vZone+.5);gKind=z==5?3.:z==6?1.:z==7?4.:0.;if(z>0)diffuseColor.rgb*=uTint[z-1];}':'gKind=uKind;if(uTone>0)diffuseColor.rgb*=uTint[uTone-1];'}${HD?K===1?HEAD_SKIN:K===0?HEAD_EYE:'':''}${FH?SILICONE:''}`)
      .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>${HD&&K===1?'\n  roughnessFactor=mix(roughnessFactor,.92,hBe);':''}
  if(gKind>3.5){roughnessFactor=min(roughnessFactor,.14);diffuseColor.rgb*=.70;}
  if(uWet>0.){float w=clamp(uWet*1.5-nn(vRest*7.)*.5,0.,1.);diffuseColor.rgb*=1.-(gKind<.5?.42:.12)*w;roughnessFactor=mix(roughnessFactor,.2,w*.8);}
  if(uBld.x>0.){float hgt=smoothstep(.55,1.,vRest.y)*smoothstep(1.85,1.45,vRest.y)*smoothstep(-.12,.1,vRest.z+uBld.y);float big=nn(vRest*11.+3.),sm=nn(vRest*48.);float k=smoothstep(1.02-uBld.x*.62,1.1-uBld.x*.55,big*.72+hgt*.42)*step(.02,hgt)+smoothstep(.9-uBld.x*.2,.94,sm)*hgt*uBld.x;k=clamp(k,0.,1.);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.05,.006,.005),k*.9);roughnessFactor=mix(roughnessFactor,.34,k*.7);}`)
      // people with the low sun behind them stay readable: more light from the sky and a soft cool edge on what faces up
      .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
  reflectedLight.indirectDiffuse*=1.28;
  #if NUM_HEMI_LIGHTS>0
  {float nv=dot(normal,geometryViewDir),rm=pow(1.-max(nv,0.),3.)*smoothstep(-.02,.10,nv)*(1.-smoothstep(.25,.7,length(fwidth(geometryNormal))));/* no single white dots along thin edges */reflectedLight.indirectDiffuse+=hemisphereLights[0].skyColor*rm*(.45+.55*dot(normal,hemisphereLights[0].direction))*(gKind<.5?.10:.06);}
  #endif
  if(gKind<3.5){/* a lamp behind the edge of cloth or skin makes no row of white dots */float nv=dot(normal,geometryViewDir);reflectedLight.directSpecular*=smoothstep(0.,.18,nv)*(1.-.8*smoothstep(.25,.7,length(fwidth(geometryNormal))));}
  if(gKind>2.5&&gKind<3.5){/* hair shines in its own colour, a lamp over the head makes no bald spot */vec3 hi=reflectedLight.directDiffuse/max(diffuseColor.rgb,vec3(.002));reflectedLight.directDiffuse*=1./(1.+.38*max(max(hi.r,hi.g),hi.b));vec3 hs=diffuseColor.rgb*2.2+.010;reflectedLight.directSpecular=min(reflectedLight.directSpecular*.45,hs);reflectedLight.indirectSpecular=min(reflectedLight.indirectSpecular*.6,hs);}`);
    // another coat on the same body: its colour, its length, bands that throw the light back. The painted folds stay
    if(ft)s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform vec3 uFa,uFb,uFc,uFd,uFe;').replace(/* the far model carries its shade in the corners, not in a picture: after those */m.vertexColors?'#include <color_fragment>':'#include <map_fragment>',`#include <${m.vertexColors?'color':'map'}_fragment>
  {float y=vRest.y,ax=abs(vRest.x);bool arm=y>1.3&&ax>.24;if(uFe.x>0.&&uFe.z<.5&&y<uFe.x&&!arm)discard;float l=clamp(dot(diffuseColor.rgb,vec3(.3,.6,.1))/.040,.45,1.8);
   if(uFe.z>1.5)diffuseColor.rgb=uFc*l;/* the scarf is a piece of its own */else if(uFe.z>.5){if(y<.97&&l<3.)diffuseColor.rgb=uFb*l;}else{diffuseColor.rgb=uFa*l;if(uFe.x>0.&&y<uFe.x+.022&&!arm)diffuseColor.rgb*=.7;
    if(uFe.y>.5){float b=arm?step(.40,ax)*step(ax,.455):step(1.075,y)*step(y,1.13);float g=arm?step(.418,ax)*step(ax,.437):step(1.094,y)*step(y,1.111);if(b>.5){diffuseColor.rgb=mix(uFd*l,vec3(.62,.64,.66),g);}}}}`);
    /* the far model is one painted piece: the skin of a head (and of bare hands) is known by its place and its hue, and takes the tone of the man */if(m.vertexColors&&!zone&&!ft)s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform vec4 uSkn;').replace('#include <color_fragment>',`#include <color_fragment>
    {vec3 c=diffuseColor.rgb;float q=smoothstep(1.32,1.50,c.r/max(c.g,.001))*smoothstep(1.03,1.15,c.g/max(c.b,.001))*smoothstep(.035,.07,dot(c,vec3(.3,.6,.1)));/* w: 1 = bare hands, 2 = a hat, whose wool may have the hue of skin */bool ht=uSkn.w>1.5;q*=max(step(1.56,vRest.y)*step(abs(vRest.x),.13)*(ht?1.-smoothstep(1.728,1.742,vRest.y):1.),(ht?uSkn.w-2.:uSkn.w)*step(.70,abs(vRest.x)));diffuseColor.rgb*=mix(vec3(1.),uSkn.rgb,q);}`);
    woundShader(s,{skin:K===1});if(zone){delete s.uniforms.uGK;s.fragmentShader=s.fragmentShader.replace('uniform float uGK;','float uGK;').replace('gKind=z==5?','uGK=z==6?1.:0.;gKind=z==5?')}
    if(m.defines?.GW_REST){s.vertexShader=s.vertexShader.replace('vRest=position;','vRest=aRest;');if(HD)/* a piece lies in a space of its own: only the offsets are taken from the head it was */s.vertexShader=s.vertexShader.replace(HEAD_N,'').replace('vec3 h1=hW(position);vec3 hm=transformed-position;transformed=h1+hm;','transformed+=hW(aRest)-aRest;').replace('vec3 hd=position-','vec3 hd=aRest-').replace('abs(position.x)>.4','abs(aRest.x)>.4')}};
  const base0=m.vertexColors&&!zone&&!FT?'v':'';
  const base='person'+base0+(K>=1&&K<=3&&!zone?K>2?'h':'s':'')+(HD?'H'+K:'')+(zone?'z':'')+(ft?'f':'')+(FH?'n':'');m.customProgramCacheKey=()=>base+(m.defines?.GW_REST?'g':'');
  // a piece of this person that came off (gore): the same look with its own bind-pose attribute
  m.piece=v=>{const c=m.clone();c.defines={...c.defines,GW_REST:1};return skinShader(c,v||u,{...o,layer:false})};
  if(o.layer)detail(m,{layer:'attr',k:o.k??.9});return m}
