// The five hundred and more metres of railway bridge at the eastern edge, and the two spans over the third pier, which can fall (m26).
// Those two hang on groups of their own, so that they can be tipped off their pier; everything else is part of the merged city.
import * as THREE from 'three';
import {G} from '../core/game.js';import {GR,mask} from '../core/physics.js';import {Kit} from './kit.js';import {PERCH} from './props.js';import {groundAt} from './layout.js';
export const PIER=157,Z0=136,Z1=178,DROP=.302;const X=427;
export const pier=(B,z,solid)=>{B.at(419,z);solid('concrete',X,z>340?2.4:4,z,2.4,z>340?11.2:8,1.6);B.bb('stoneP',X,7.7,z,3.4,.8,1.9,{b:.12});B.box('stone',X,8.1,z,6,.5,2.2)};
// deck, rails, sleepers and railings from z to z+21. oy, oz: where its own origin is
export const span=(B,z,oy=0,oz=0)=>{const a=z-oz;B.box('concrete',X,8.9-oy,a+10.5,6.4,1,21,0,3,oz?'':'fb');for(const q of[-1.9,-.5,.5,1.9])B.box('steel',X+q,9.5-oy,a+10.5,.08,.16,21,0,3,oz?'u':'fbu');for(let k=0;k<21;k+=.9)B.box('woodP',X,9.42-oy,a+k+(oz?.1:0),5.2,.1,.24,0,3,'ulr');
  for(const e of[-3.1,3.1]){B.box('gmetal',X+e,10-oy,a+10.5,.08,1.1,21,0,3,'fb');B.lip([X+e*1.03,9.4-oy,a+(e>0?21:0)],[X+e*1.03,9.4-oy,a+(e>0?0:21)],[-Math.sign(e),0],.7,.2,z);B.box('stone',X+e*.98,8.45-oy,a+10.5,.3,.3,21,0,3,'fb')}};
const S={a:null,b:null,p:null,r:null,cols:[],down:false,ok:false};
const PY=8.4; // the edge they turn on: top of the piers left and right
export const railing=(P,z0,z1,x)=>z1>z0&&P.box(x,9.42+.5,(z0+z1)/2,.05,.52,(z1-z0)/2,0,{mat:'metal'},{g:GR.PROP});
// what stands: called once while the city is built
export function buildSplit(parent,solid0){const P=G.phys,mk=(z,oz)=>{const K=new Kit('via');K.at(419,oz);span(K,z,PY,oz);const g=new THREE.Group();K.group(g);g.position.set(0,PY,oz);g.name='viaduct';parent.add(g);return g};S.a=mk(Z0,Z0);S.b=mk(PIER,Z1);
  const K=new Kit('via');K.at(419,PIER);pier(K,PIER,(k,x,y,z,w,h,d)=>K.box(k,x,y,z,w,h,d,0,3));S.p=new THREE.Group();K.group(S.p);parent.add(S.p);
  P.box(X,8.9,(-421+Z0)/2,3.2,.5,(Z0+421)/2,0,{mat:'concrete'});P.box(X,8.9,(Z1+429)/2,3.2,.5,(429-Z1)/2,0,{mat:'concrete'});S.ok=true;stand()}
function clear(){for(const c of S.cols)G.phys.drop(c);S.cols=[]}
function stand(){const P=G.phys;clear();S.down=false;S.a.rotation.x=S.b.rotation.x=0;S.a.rotation.z=S.b.rotation.z=0;S.a.position.y=S.b.position.y=PY;S.p.visible=true;if(S.r)S.r.visible=false;
  S.cols.push(P.box(X,8.9,PIER,3.2,.5,21,0,{mat:'concrete'}),P.box(X,4,PIER,1.2,4,.8,0,{mat:'concrete'}),railing(P,Z0,Z1,430.14),railing(P,Z0,Z1,423.86))}
// broken pier, blocks and bent iron on the ground
function rubble(){const K=new Kit('viar'),y=groundAt(X,PIER);let s=7;const R=()=>(s=s*16807%2147483647)/2147483647;K.at(419,PIER);
  for(const[x,z,w,d,h]of[[-.62,-.36,1.14,.86,1.9],[.55,.3,1.26,.98,2.35],[-.5,.42,1.3,.74,1.5],[.62,-.45,1.1,.68,2.0]])K.bb('concrete',X+x,y+h/2,PIER+z,w,h,d,{b:.09,yaw:(R()-.5)*.12});
  for(let i=0;i<34;i++){const a=R()*6.283,r=1.5+R()*3.6,w=.25+R()*R()*1.2,h=w*(.4+R()*.5),x=X+Math.cos(a)*r*1.1,z=PIER+Math.sin(a)*r*.9;K.bb('concrete',x,groundAt(x,z)+h*.38,z,w,h,w*(.6+R()*.6),{b:.05,yaw:R()*3.1})}
  for(let i=0;i<15;i++){const x=X+(R()-.5)*2.1,z=PIER+(R()-.5)*1.3,h=1.6+R()*.9,q=[x+(R()-.5)*.6,y+h+.5+R()*.4,z+(R()-.5)*.6];K.rod('rust',[x,y+h-.5,z],q,.014,4);K.rod('rust',q,[q[0]+(R()-.5)*.7,q[1]+.1+R()*.3,q[2]+(R()-.5)*.7],.014,4)}
  const g=new THREE.Group();K.group(g);G.scene.add(g);return g}
const slope=(z,oz,s)=>{const R=G.phys.R,w=G.phys.w,m=(z-oz+10.5),a=s*DROP,c=Math.cos(a),n=Math.sin(a),ly=.5;const col=w.createCollider(R.ColliderDesc.cuboid(3.2,.5,10.5).setTranslation(X,PY+ly*c-m*n,oz+ly*n+m*c).setRotation({x:Math.sin(a/2),y:0,z:0,w:Math.cos(a/2)}).setFriction(.9).setCollisionGroups(mask(GR.WORLD,0xffff)));G.phys.tag.set(col.handle,{mat:'concrete'});return col};
export function fall(on=true){if(!S.ok||S.down===on)return;if(!on){stand();return}const P=G.phys;clear();S.down=true;S.a.rotation.x=DROP;S.b.rotation.x=-DROP*1.03;S.a.rotation.z=.018;S.b.rotation.z=-.026;S.p.visible=false;S.r??=rubble();S.r.visible=true;
  S.cols.push(slope(Z0,Z0,1),slope(PIER,Z1,-1),P.box(X,1,PIER,1.4,1.1,1,0,{mat:'concrete'}));
  // nothing sits in the air where the railing was
  for(let i=PERCH.length;i--;)if(Math.abs(PERCH[i].x-423.9)<.3&&PERCH[i].z>Z0&&PERCH[i].z<Z1)PERCH.splice(i,1)}
// one second and a half from the bang to the ground
let run=null;export function breakIt(){if(!S.ok||S.down||run)return;run={t:0};G.scenery?.viaduct?.(false)}
export const isDown=()=>S.down;
export function viaductTick(dt){if(!S.ok)return;if(run){run.t+=dt;const t=run.t,k=Math.min(1,Math.max(0,t-.25)/1.25),a=DROP*k*k;S.a.rotation.x=a;S.b.rotation.x=-a*1.03;if(t>.25)S.p.visible=false;if(k>=1){run=null;fall(true);const p=new THREE.Vector3(X,1.5,PIER);G.audio.play('explosion',{pos:p,vol:.7,rate:.6});G.fx?.burst?.(p,60,{sp:7,spread:1.6,life:3.4,s0:1.2,s1:4.2,c:0xb9b6ae,a:.5,d:1.2,up:.6});if(G.player)G.player.shakeV=.9}return}
  // the bridge is as the story left it: standing before m26, down afterwards
  const m=G.runner?.m?.id,want=!!(G.state?.done?.includes('m26')&&m!=='m26'||G.state?.flags?.bridge_down);if(want===S.down)return;if(want&&m==='m26'&&!G.inside){for(const[x,y,z]of[[X-1.6,2,PIER],[X+1.6,4,PIER-.6],[X,7.6,PIER+.6]])G.fx?.explode?.(new THREE.Vector3(x,y,z),9,120,G.player,{});breakIt()}else fall(want)}
