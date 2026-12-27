// The army generator beside the church: it stands there from the night of "The Ward" to the end of the third act. The cable goes in at the wall; later four blankets hang over it.
import * as THREE from 'three';
import {G} from '../core/game.js';import {inst} from '../core/assets.js';import {groundAt} from './layout.js';
export const GEN={x:-200.15,z:65.2,yaw:Math.PI/2};
const has=id=>(G.state?.done||[]).includes(id);let g=null,cable=null,cloth=null,snd=null,col=null,t=0,phase=0;
// one blanket over the top and down both long sides, with folds that get deeper towards the hem
function blanket(x,w,c,q){const N=10,M=22,p=[],ix=[],D=.62,TOP=1.47,HEM=.32;for(let i=0;i<=M;i++){const s=i/M*2-1,a=Math.abs(s),e=Math.sign(s);let y,z;if(a<.3){z=s/.3*D;y=TOP+.05*(1-(a/.3)**2)}else{const k=(a-.3)/.7;z=e*(D+.05+k*.10);y=TOP-.02-(TOP-HEM-.06*Math.sin(q*3))*k}
  for(let j=0;j<=N;j++){const u=j/N-.5,k=Math.max(0,(a-.3)/.7);p.push(x+u*w*(1+.05*k),y+Math.sin(u*9+q)*.012,z+e*Math.sin(u*17+q*2)*.045*k+q*.006)}}
  for(let i=0;i<M;i++)for(let j=0;j<N;j++){const a=i*(N+1)+j,b=a+N+1;ix.push(a,b,a+1,a+1,b,b+1)}const o=new THREE.BufferGeometry();o.setAttribute('position',new THREE.Float32BufferAttribute(p,3));o.setIndex(ix);o.computeVertexNormals();
  const m=new THREE.Mesh(o,new THREE.MeshStandardMaterial({color:c,roughness:1,side:THREE.DoubleSide}));m.castShadow=m.receiveShadow=true;return m}
function build(){const y=groundAt(GEN.x,GEN.z);g=new THREE.Group();g.name='ward_generator';g.position.set(GEN.x,y,GEN.z);const b=new THREE.Group();b.rotation.y=GEN.yaw;g.add(b);const m=inst('prop_generator');b.add(m);g.body=m;
  // out of the far end, along the ground, up the wall and in
  const c=new THREE.CatmullRomCurve3([[.1,.5,-.95],[-.05,.12,-1.35],[-.8,.05,-1.7],[-1.5,.04,-1.5],[-1.78,.3,-1.45],[-1.80,1.4,-1.42],[-1.84,2.35,-1.40],[-2.1,2.45,-1.38]].map(q=>new THREE.Vector3(...q)));
  cable=new THREE.Mesh(new THREE.TubeGeometry(c,40,.022,7),new THREE.MeshStandardMaterial({color:0x15171a,roughness:.7}));cable.castShadow=true;g.add(cable);
  cloth=new THREE.Group();[0x6d6a5c,0x34435a,0x7a3b34,0x565b4c].forEach((c,i)=>cloth.add(blanket(-.72+i*.48,.60,c,i*1.7+.4)));b.add(cloth);G.scene.add(g);col=G.phys.box(GEN.x,y+.7,GEN.z,.5,.7,.9,0,{mat:'metal'})}
function drop(){G.scene.remove(g);if(col)G.phys.drop(col);snd?.stop?.(.2);g.traverse(o=>{if(o.parent===cloth||o===cable){o.geometry.dispose();o.material.dispose()}});g=cable=cloth=snd=col=null}
export function updateWardGen(dt){phase+=dt;if(g&&snd&&g.body)g.body.position.y=Math.sin(phase*61)*.0025;if((t-=dt)>0)return;t=.3;const f=G.state?.flags||{},m=G.runner?.m?.id,on=m==='m21'?!!f.gen_out:has('m21')&&!has('m30');
  if(on&&!g)build();else if(!on&&g)drop();if(!g)return;const run=m!=='m21'||!!f.ward_lit;cable.visible=run||!!f.gen_wire;cloth.visible=m!=='m21'||!!f.gen_warm;const p=G.player?.ch?.pos,near=run&&p&&!G.inside&&Math.hypot(p.x-GEN.x,p.z-GEN.z)<60;
  if(near&&!snd&&G.audio?.ok!==false)snd=G.audio.play('generator',{pos:{x:GEN.x,y:1,z:GEN.z},loop:true,vol:cloth.visible?.22:.6});else if(!near&&snd){snd.stop?.(.3);snd=null}
  if(snd&&snd.soft!==cloth.visible){if(snd.soft!==undefined)snd.set?.({vol:cloth.visible?.22:.6});snd.soft=cloth.visible}}
