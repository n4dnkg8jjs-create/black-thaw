// What his jobs leave behind in the town, read from the story, so that a loaded game is always right:
// the fuel depot goes on smoking until the lorries run again, and the mast on the north road has lost its red lamp.
import * as THREE from 'three';
import {G} from '../core/game.js';import {POI} from './layout.js';
const hy=Math.hypot;let t=0,cap=null;
export function afterTick(dt){const F=G.state?.flags,p=G.focus;if(!F||!p||G.inside||(t-=dt)>0)return;t=.45;
  // a fence he has cut is mended once he is out of sight for good
  if(G.holes?.length&&!G.runner?.m){const i=G.holes.findIndex(h=>hy(h.x-p.x,h.z-p.z)>230);if(i>=0)G.holes.splice(i,1)[0].mend()}
  const f=POI.fuel2;if(F.done_m06&&!F.done_m09){const d=hy(p.x-f.x,p.z-f.z);if(d<420){const q={x:f.x+(Math.random()-.5)*7,y:2.4,z:f.z-14+(Math.random()-.5)*7};G.fx?.burst(q,d<160?2:1,{dir:{x:.35,y:1,z:-.12},sp:2.2,spread:.16,life:11,s0:2.2,s1:12,c:0x15161a,a:.42,d:.05,up:.4})}}
  const m=POI.radio1,near=hy(p.x-m.x,p.z-m.z)<700;if(F.done_m09&&near&&!cap){cap=new THREE.Mesh(new THREE.BoxGeometry(.46,.56,.46),new THREE.MeshStandardMaterial({color:0x101214,roughness:.6}));cap.position.set(m.x+5,(m.y||0)+42.2,m.z-5);G.scene.add(cap)}else if(cap&&(!F.done_m09||!near)){G.scene.remove(cap);cap.geometry.dispose();cap.material.dispose();cap=null}}
