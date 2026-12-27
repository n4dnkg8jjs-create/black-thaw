// Steam in the air of a room: soft puffs that turn to the camera and drift. One draw call for a whole building.
// haze(it, [[x0,z0,x1,z1,y0,y1,count,size,strength],..]) in kit metres; it = what k.finish() gave back.
import * as THREE from 'three';
let geo=null;
const V=`attribute vec4 aP;attribute vec4 aQ;uniform float t;varying vec2 u;varying float k;void main(){u=uv*2.-1.;vec3 p=aP.xyz;p.x+=sin(t*.11+aQ.x*6.28)*.55;p.z+=cos(t*.09+aQ.x*9.4)*.55;p.y+=sin(t*.13+aQ.x*4.)*.16;vec4 m=viewMatrix*modelMatrix*vec4(p,1.);float c=cos(aQ.x*6.28+t*.03),s=sin(aQ.x*6.28+t*.03);m.xy+=mat2(c,s,-s,c)*u*aP.w;k=aQ.y*smoothstep(.35,2.2,-m.z)*(.8+.2*sin(t*.4+aQ.x*11.));gl_Position=projectionMatrix*m;}`,
  F=`varying vec2 u;varying float k;uniform vec3 c;float n(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}float N(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(n(i),n(i+vec2(1,0)),f.x),mix(n(i+vec2(0,1)),n(i+1.),f.x),f.y);}void main(){float d=1.-smoothstep(.1,1.,length(u));float q=.55+.45*N(u*2.3+3.);gl_FragColor=vec4(c,d*d*q*k);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;
export function haze(it,boxes,color=0x9fa39c){if(!it?.kit)return it;const k=it.kit,A=[],B=[];for(const[x0,z0,x1,z1,y0,y1,n,s,a]of boxes)for(let i=0;i<n;i++){const p=k.P(x0+(x1-x0)*k.R(),y0+(y1-y0)*k.R(),z0+(z1-z0)*k.R());A.push(...p,s*(.75+.5*k.R()));B.push(k.R(),a*(.7+.6*k.R()),0,0)}
  geo??=new THREE.PlaneGeometry(2,2);const g=new THREE.InstancedBufferGeometry();g.index=geo.index;g.setAttribute('position',geo.attributes.position);g.setAttribute('uv',geo.attributes.uv);g.setAttribute('aP',new THREE.InstancedBufferAttribute(new Float32Array(A),4));g.setAttribute('aQ',new THREE.InstancedBufferAttribute(new Float32Array(B),4));g.instanceCount=A.length/4;
  const u={t:{value:0},c:{value:new THREE.Color(color)}},m=new THREE.ShaderMaterial({uniforms:u,vertexShader:V,fragmentShader:F,transparent:true,depthWrite:false}),me=new THREE.Mesh(g,m);me.frustumCulled=false;me.renderOrder=5;me.name='steam';it.group.add(me);const o=it.update;it.steam=me;it.update=dt=>{o?.(dt);u.t.value+=dt};const d=it.dispose;it.dispose=()=>{d?.();g.dispose();m.dispose()};return it}
