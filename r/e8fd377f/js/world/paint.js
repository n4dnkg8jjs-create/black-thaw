// The painted look of people (never of streets or things): broad even roughness, light that wraps softly round the form, no sharp shine on skin,
// a soft edge of sky light, and colours that stay as they were painted when the light is blue.
//   painted(s, o)     last call inside the onBeforeCompile of js/actors/skin.js. It relies on what that shader sets: gKind (0 cloth, 1 skin, 2 mask, 3 hair, 4 eyes), uSss, uWet, uBld
//   PAINT             uniforms shared by everybody, live: wrap, rim, spec, hold
export const PAINT={uPaint:{value:[1,1,1,1]}}; // wrap, rim, shine on skin and hair, how far the painted colour is held against coloured light
const once=(s,a,b)=>{if(!s.includes(a)){console.warn('paint: shader text not found:',a.slice(0,60));return s}return s.replace(a,()=>b)};
export function painted(s,o={}){s.uniforms.uPaint=PAINT.uPaint;let f=s.fragmentShader;
  f=once(f,'#include <common>','#include <common>\nuniform float uPaint[4];');
  // light: the lit side is broad and calm, the edge of the shadow is soft and has the colour of what is under the surface
  const old=/if\(gKind>\.5&&gKind<2\.5\)\{float nl=dot\(geometryNormal,directLight\.direction\);[^}]*\}/,wrap=`if(gKind<3.5){float nl=dot(geometryNormal,directLight.direction);bool sk=gKind>.5&&gKind<2.5;vec3 w=(sk?uSss*.95+.12:vec3(gKind>2.5?.30:.20))*uPaint[0];vec3 k=clamp((vec3(nl)+w)/(1.+w),0.,1.);
	  k=mix(k,k*k*(3.-2.*k),.38);if(sk){float e=max(dot(k,vec3(.333)),0.);k+=uSss*e*(1.-e)*(1.-e)*.50*uPaint[0];}vec3 lc=directLight.color;irrD=k*mix(lc,vec3(dot(lc,vec3(.2126,.7152,.0722))),(sk?.32:.14)*uPaint[3]);
	  float rv=1.-max(dot(geometryNormal,geometryViewDir),0.),bk=max(-dot(geometryViewDir,directLight.direction),0.);reflectedLight.directSpecular+=directLight.color*material.diffuseColor*smoothstep(.45,1.,rv)*bk*bk*max(nl+.25,0.)*.55*uPaint[1];}`;
  if(old.test(f))f=f.replace(old,()=>wrap);else f=once(f,'#include <lights_physical_pars_fragment>','#include <lights_physical_pars_fragment>');
  // roughness: one broad value per stuff, a little of the painted map on top. Wet, blood and wounds come later and may shine
  f=once(f,'#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
  {float q=roughnessFactor;if(gKind<.5)roughnessFactor=clamp(mix(.86,q,.45),.42,1.);else if(gKind<2.5)roughnessFactor=mix(.66,clamp(q,.5,.85),.25);else if(gKind<3.5)roughnessFactor=mix(.60,clamp(q,.45,.8),.3);}`);
  f=once(f,'#include <lights_fragment_end>',`#include <lights_fragment_end>
  if(gKind>.5&&gKind<3.5){float dry=1.-clamp(uWet+uBld.x*.6,0.,1.);float c=mix(1.,gKind>2.5?.55:.38,dry*uPaint[2]);reflectedLight.directSpecular*=c;reflectedLight.indirectSpecular*=mix(1.,.5,dry*uPaint[2]);}
  #if NUM_HEMI_LIGHTS>0
  {vec3 t=hemisphereLights[0].skyColor;float tl=dot(t,vec3(.2126,.7152,.0722));reflectedLight.indirectDiffuse*=mix(vec3(1.),vec3(tl)/max(t,vec3(1e-3)),(gKind>.5&&gKind<2.5?.26:.22)*uPaint[3]);
   float rv=1.-max(dot(normal,geometryViewDir),0.);reflectedLight.indirectDiffuse+=t*material.diffuseColor*smoothstep(.35,1.,rv)*(.6+.4*dot(normal,hemisphereLights[0].direction))*.46*uPaint[1];}
  #endif`);
  s.fragmentShader=f;return s}
