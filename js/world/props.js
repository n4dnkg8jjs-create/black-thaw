// Street furniture and planting. Every prop is one entry in a big multi-draw "swarm" that picks its own level of detail;
// when something hits it hard it leaves the swarm and becomes a real rigid body.
import * as THREE from 'three';
import {updateKit,Swarm,simplify,bufFrom,carve} from './kit.js';import {A,inst} from '../core/assets.js';import {G} from '../core/game.js';import {GR,mask} from '../core/physics.js';import {foliage,ALIAS} from './foliage.js';import {BUCKET} from './materials.js';import {kinds,updateStreet} from './street.js';
// for js/world/ambient.js: trees that still carry leaves, and good places for a bird to sit
export const LEAFY=[],PERCH=[];
export const LISTS=new Map();const lists=LISTS,grid=new Map(),m=new THREE.Matrix4(),q=new THREE.Quaternion(),p=new THREE.Vector3(),s=new THREE.Vector3(),UP=new THREE.Vector3(0,1,0);
// half extents, mass, breakaway speed (0 = never)
const PH={streetlight:[.12,3,.12,160,9],trafficlight:[.12,2,.12,120,8],bench:[.85,.4,.3,60,5],bin:[.3,.5,.3,25,3],barrel:[.3,.45,.3,45,3],crate:[.5,.5,.5,40,3],pallet:[.6,.08,.5,15,2],dumpster:[.95,.65,.55,220,7],barrier:[1,.4,.25,500,9],fence_panel:[1.25,1,.05,60,7],hydrant:[.18,.4,.18,60,7],bollard:[.12,.5,.12,80,9],roadblock:[1,.5,.3,50,5],container:[1.22,1.3,3.03,0,0],pine_snow:[.25,2,.25,0,0],pine:[.25,2,.25,0,0],tree_bare:[.2,2,.2,0,0],crane:null,phonebox:[.5,1.1,.5,140,8],generator:[.9,.7,.5,0,0],floodlight:[.4,1.4,.4,90,6],sign_jay:[.6,1,.08,60,6],flag_jay:[.1,3,.1,0,0],camera:null,hedge:[1.2,.55,.38,0,0],hedge_low:[1.2,.32,.32,0,0]};
const TREE=/^(spruce|pine|birch|linden|oak)/,SOFT=/^(shrub|grass|reed|climber|leaves|fallen)/;
const FAR={container:380,streetlight:300,trafficlight:210,crane:900,flag_jay:280,phonebox:170,floodlight:230,fence_panel:190,generator:170,dumpster:150,grass_a:42,grass_b:48,reed_a:80,reed_b:80,leaves:30,fallen:70,shrub_a:95,shrub_b:85,hedge:190,hedge_low:150,climber_a:110,climber_b:130};
export function place(id,x,y,z,yaw=0,sc=1,o={}){const al=ALIAS[id];if(al){const h=Math.abs(Math.sin(x*12.99+z*78.2)*43758.5);id=al[Math.floor((h%1)*al.length)]}let l=lists.get(id);if(!l)lists.set(id,l=[]);const t={id,x,y,z,yaw,sc,...o};l.push(t);return t}
let SWP,SWL,SWG,SWN;const FLAT=/^(manhole|drain|grate|vent|shovel|sled|meter|bags|cone|pallet|rack|hydrant|dumppile|newsbox)$/; // too low or too small for a shadow map to show
const LODS={};
export function buildProps(parent){const F=foliage(),X=kinds();SWP=new Swarm('props',BUCKET.paint);SWN=new Swarm('props_low',BUCKET.paint,false);SWL=new Swarm('foliage',BUCKET.leaf);SWG=new Swarm('props_glass',BUCKET.dgl,false);
  // leaves on the ground under every tree that still sheds them
  for(const id of['birch_b','linden_leaf','oak_leaf'])for(const t of lists.get(id)||[]){LEAFY.push({x:t.x,y:t.y+F[id].cy*t.sc,z:t.z,r:F[id].r*t.sc});if(Math.abs(t.x)<430)place('leaves',t.x,t.y,t.z,t.yaw,t.sc*(1+(t.x*7%1)*.3))}
  for(const[id,all]of lists){let sw=FLAT.test(id)?SWN:SWP,L=null,gl=null;if(F[id]){sw=SWL;L=F[id].lods.map(([b,d])=>[b,d]);L[L.length-1][1]=FAR[id]||1e9}else if(X[id])L=X[id].lods;else{const mod=A.models['prop_'+id];if(!mod||mod.scene.userData.missing)continue;const[o,g]=bufFrom(mod.scene);load(o,id);const far=FAR[id]||105;L=[[o,24],[simplify(o,.075),62],[simplify(o,.17),far]].filter(e=>e[0].k);if(L.length<3)L.at(-1)[1]=far;if(g.k){gl=g;SWG.kind(id,[[g,Math.min(90,far)]])}}
    if(!L)continue;LODS[id]=L;sw.kind(id,L);const h=PH[id]||(TREE.test(id)?[id[0]==='o'?.38:.2,2,id[0]==='o'?.38:.2,0,0]:X[id]?.ph);
    for(const t of all){m.compose(p.set(t.x,t.y,t.z),q.setFromAxisAngle(UP,t.yaw),s.setScalar(t.sc));t.sw=sw;t.it=sw.add(id,m,Math.sqrt(t.sc));if(gl)t.ig=SWG.add(id,m,1);
      if(h&&!t.nocol)t.col=G.phys.box(t.x,t.y+h[1]*t.sc,t.z,h[0]*t.sc,h[1]*t.sc,h[2]*t.sc,t.yaw,{mat:TREE.test(id)||id==='crate'||id==='bench'||id==='pallet'||id.startsWith('hedge')?'wood':'metal',prop:t},{g:GR.PROP});
      if(!SOFT.test(id)){const gk=Math.floor(t.x/8)+','+Math.floor(t.z/8);(grid.get(gk)||grid.set(gk,[]).get(gk)).push(t)}
      const hs=Math.abs(Math.sin(t.x*3.1+t.z*7.7)*999)%1;if(id==='streetlight'&&hs<.16)PERCH.push({x:t.x+Math.sin(t.yaw)*.9,y:t.y+LAMP_Y,z:t.z+Math.cos(t.yaw)*.9});else if(id==='bench'&&hs<.3)PERCH.push({x:t.x-Math.sin(t.yaw)*BENCH.b,y:t.y+BENCH.y,z:t.z-Math.cos(t.yaw)*BENCH.b})}}
  for(const w of[SWP,SWN,SWL,SWG])w.build(parent)}
// snow that settles on the imported props: [x,y,z,rx,ry,rz]
const LOAD={bin:[[0,1.06,0,.25,.16,.25]],barrel:[[0,.88,0,.27,.15,.27]],bollard:[[0,.99,0,.12,.1,.12]],dumpster:[[-.45,1.24,0,.52,.2,.52],[.45,1.24,0,.5,.17,.52]],container:[[0,2.56,-1.5,1.15,.2,1.5],[0,2.56,1.4,1.15,.24,1.55]],crate:[[0,.96,0,.47,.17,.47]],phonebox:[[0,2.25,0,.5,.2,.5]],barrier:[[-.45,.78,0,.52,.12,.12],[.45,.78,0,.5,.1,.12]],hydrant:[[0,.79,0,.15,.12,.15]],generator:[[0,1.36,0,.85,.18,.42]],bench:[[-.4,.44,.05,.44,.11,.22],[.4,.44,.05,.42,.13,.22]],pallet:[[0,.14,0,.55,.12,.45]],trafficlight:[[0,3.93,0,.17,.1,.17]],roadblock:[[0,1.12,0,.9,.1,.1]],streetlight:[[0,6.5,1.35,.15,.09,.42]]};
function load(o,id){const l=LOAD[id];if(!l)return o;const b=carve(K=>{K.paint([.74,.80,.88]);l.forEach((e,i)=>{K.blob('white',...e,i+3,9);const q=a=>[e[0]+Math.cos(a)*e[3]*.98,e[1]-.01,e[2]+Math.sin(a)*e[5]*.98];for(let a=0;a<9;a++)K.tri('white',[e[0],e[1]-.01,e[2]],q(a*.698),q((a+1)*.698),[0,-1,0])})}),s=o.v;o.need(b.v,b.k);for(const[k,n]of[['p',3],['n',4],['u',2],['t',4],['x',4]])o[k].set(b[k].subarray(0,b.v*n),s*n);for(let i=0;i<b.k;i++)o.i[o.k+i]=b.i[i]+s;o.v+=b.v;o.k+=b.k;return o}
const LAMP_Y=6.42,BENCH={b:.28,y:.86};
export function updateProps(dt){updateKit(dt);updateStreet(dt)}
export const boxOf=id=>PH[id]||kinds()[id]?.ph; // half sizes, mass, breaking speed
// is anything placed within r metres? For builders, before the grid exists
export function placedNear(x,z,r){for(const l of lists.values())for(const t of l)if(Math.abs(t.x-x)<r&&Math.abs(t.z-z)<r&&!/^(drain|manhole|grate|vent)$/.test(t.id)&&Math.hypot(t.x-x,t.z-z)<r)return true;return false}
export function near(x,z,r,f){const a=Math.floor((x-r)/8),b=Math.floor((x+r)/8),c=Math.floor((z-r)/8),d=Math.floor((z+r)/8);for(let i=a;i<=b;i++)for(let j=c;j<=d;j++){const l=grid.get(i+','+j);if(l)for(const t of l)if(!t.gone&&Math.hypot(t.x-x,t.z-z)<r)f(t)}}
export function knock(t,vx,vy,vz){const h=PH[t.id]||kinds()[t.id]?.ph;if(!h||!h[3]||t.gone)return;const P=G.phys,R=P.R;t.gone=true;P.drop(t.col);t.sw.hide(t.it,true);if(t.ig)SWG.hide(t.ig,true);
  const o=A.models['prop_'+t.id]?inst('prop_'+t.id):carved(t.id),w=new THREE.Group();o.scale.setScalar(t.sc);w.add(o);o.position.y=-h[1]*t.sc;G.scene.add(w);const y=t.y+h[1]*t.sc+.05;
  const e=P.body(w,R.RigidBodyDesc.dynamic().setTranslation(t.x,y,t.z).setRotation({x:0,y:Math.sin(t.yaw/2),z:0,w:Math.cos(t.yaw/2)}).setLinvel(vx,vy,vz).setAngvel({x:vz*.25,y:(Math.random()-.5)*2,z:-vx*.25}).setAngularDamping(.6).setLinearDamping(.15),[R.ColliderDesc.cuboid(h[0]*t.sc,h[1]*t.sc,h[2]*t.sc).setMass(h[3]).setFriction(.7).setRestitution(.15).setCollisionGroups(mask(GR.PROP,0xffff))],{mat:'metal',loose:1});
  G.audio.play(t.id==='crate'||t.id==='pallet'?'impact_concrete':'impact_metal',{pos:{x:t.x,y,z:t.z}});if(t.lamp!=null)t.broken=true;loose.push(e);if(loose.length>50){const x=loose.shift();P.remove(x);G.scene.remove(x.obj)}return e}
const geos={};function carved(id){const g=geos[id]??=LODS[id][0][0].geo(),o=new THREE.Mesh(g,BUCKET.paint);o.castShadow=o.receiveShadow=true;return o}
const loose=[];
// thing moving through props: break anything it is fast enough to break. box = {x,z (unit heading), l, w (half length and width)}: only what the body really touches
export function sweep(x,z,r,vx,vz,mass=1000,box){const sp=Math.hypot(vx,vz);let hit=0;near(x,z,r,t=>{const h=PH[t.id]||kinds()[t.id]?.ph;if(box&&h){const dx=t.x-x,dz=t.z-z,q=Math.min(h[0],h[2])*t.sc*.8;if(Math.abs(dx*box.x+dz*box.z)>box.l+q||Math.abs(dx*box.z-dz*box.x)>box.w+q)return}if(h&&h[3]&&sp>h[4]*Math.min(1,700/mass)+1){knock(t,vx*.85,1.5+sp*.12,vz*.85);hit+=h[3]}});return hit}
