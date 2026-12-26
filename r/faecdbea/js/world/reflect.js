// What glass mirrors: the sky, the row of houses across the street with their windows, and the snow on the ground, worked out from the
// place and the direction of the reflected ray. Nothing is rendered twice, and the picture slides correctly as you walk past.
import * as THREE from 'three';
export const RU={skyT:{value:new THREE.Color(.2,.3,.45)},skyH:{value:new THREE.Color(.5,.58,.68)},uNightR:{value:0}};
export const REFL=`uniform vec3 skyT,skyH;uniform float uNightR;
 float rh(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
 vec3 street(vec3 P,vec3 R){float l=max(length(R.xz),.05),t=15./l,gr=R.y<0.?max(P.y,.4)/-R.y:1e4;vec3 sky=mix(skyH*1.05,skyT,smoothstep(0.,.75,R.y));
  // out on the water there are no houses across the street: open sky over a dark sea
  if(P.z+R.z*min(gr,t)>436.){vec3 sea=mix(skyH*vec3(.16,.20,.23),skyH*.8,pow(1.-clamp(-R.y,0.,1.),6.));return mix(sea,sky,smoothstep(-.015,.03,R.y));}
  if(gr<t){vec2 g=P.xz+R.xz*gr;float k=.72+.28*rh(floor(g*.5));return skyH*mix(vec3(.42,.45,.50),vec3(.72,.75,.80),k)*mix(1.,.55,uNightR)+vec3(1.,.62,.30)*uNightR*.05;}
  vec3 h=P+R*t;vec2 d=R.xz/l;float al=dot(h.xz,vec2(-d.y,d.x)),c=floor(al/11.),s=rh(vec2(c,floor(P.x*.02)+floor(P.z*.02)*7.)),roof=6.5+9.*s,w=max(fwidth(h.y),.02)*1.5;
  vec3 wall=mix(mix(vec3(.46,.40,.33),vec3(.36,.40,.43),step(.5,s)),vec3(.50,.36,.28),step(.8,s))*(skyH*.62+vec3(.02))*(.8+.2*rh(vec2(c,3.)));
  vec2 q=vec2(al/1.9,h.y/3.1),f=fract(q);float in1=smoothstep(.22,.28,f.x)*smoothstep(.78,.72,f.x)*smoothstep(.26,.32,f.y)*smoothstep(.84,.78,f.y),blur=clamp(fwidth(q.x)*1.6,0.,1.);in1=mix(in1,.28,blur);
  float lit=step(.62,rh(floor(q)+s*31.))*uNightR;wall=mix(wall,skyH*.22,in1);wall+=vec3(1.,.66,.34)*in1*lit*.75;wall=mix(wall,skyH*.85,smoothstep(roof-.35-w,roof-.25,h.y));return mix(wall,sky,smoothstep(roof-w,roof+w,h.y));}
`;
/** car windows: slightly see-through, tinted, mirroring the street. One program for all; o.tint/o.see are uniforms. The vertex chunks stay untouched, so onBeforeCompile can be chained */
export function carGlass(o={}){const m=new THREE.MeshStandardMaterial({name:'glass',color:0xffffff,roughness:.06,metalness:0,transparent:true,depthWrite:false,premultipliedAlpha:true,side:THREE.FrontSide});
  const u=m.userData.U={uTint:{value:new THREE.Color(o.tint??0x1a2422)},uSee:{value:o.see??.56},uFilm:{value:o.film??.5}};m.clone=()=>{const c=carGlass();c.onBeforeCompile=m.onBeforeCompile;return c};
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,RU,u);s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vGP,vGL;').replace('#include <project_vertex>','#include <project_vertex>\n vGP=(modelMatrix*vec4(transformed,1.)).xyz;vGL=position;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vGP,vGL;uniform vec3 uTint;uniform float uSee,uFilm;'+REFL)
     .replace('#include <map_fragment>',`float gF,gA;{vec3 n=normalize((vec4(normalize(vNormal),0.)*viewMatrix).xyz),v=normalize(vGP-cameraPosition);float cs=clamp(-dot(n,v),0.,1.);gF=.05+.95*pow(1.-cs,5.);gF=max(gF,.17);
      // dried road spray along the lower edge, a wiped haze above
      float fl=rh(floor(vGL.zy*vec2(90.,60.))),film=uFilm*(.05+.10*fl);gA=1.-uSee*(1.-film);gA=clamp(gA,.2,.96);diffuseColor.rgb=mix(uTint,vec3(.55,.57,.58),film*1.2);}`)
     .replace('#include <opaque_fragment>',`{vec3 v=normalize(vGP-cameraPosition),n=normalize((vec4(normal,0.)*viewMatrix).xyz);vec3 r=street(vGP,reflect(v,n));gl_FragColor=vec4((totalDiffuse*gA+totalEmissiveRadiance)*(1.-gF)+reflectedLight.directSpecular+r*gF*1.35,gA+(1.-gA)*gF);}`)
     .replace('#include <premultiplied_alpha_fragment>','').replace('#include <fog_fragment>',THREE.ShaderChunk.fog_fragment.replace('gl_FragColor.rgb=mix(gl_FragColor.rgb,fc,fogFactor);','gl_FragColor.rgb=mix(gl_FragColor.rgb,fc*gl_FragColor.a,fogFactor);'))};
  m.customProgramCacheKey=()=>'carglass';return m}
