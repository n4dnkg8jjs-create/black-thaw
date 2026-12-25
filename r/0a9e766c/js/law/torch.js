// Hand torches. After dark an officer who is looking for somebody carries one in the left hand and works it over the snow.
// The beam, the pool on the ground and the glow belong to G.search (js/world/searchlight.js); here is only who holds one and where it points.
import * as THREE from 'three';
import {G} from '../core/game.js';import * as L from '../world/layout.js';import {W} from './state.js';import {ppos} from './look.js';import {off} from './police.js';
const MAXT=6,NEAR=85,JOB={search:1,askw:1,watch:1,chal:1,cover:1},V=()=>new THREE.Vector3();
const list=[],aim=V(),q=new THREE.Quaternion(),Y=new THREE.Vector3(0,1,0),M=new THREE.Matrix4(),one=new THREE.Vector3(1,1,1),at=V();
const POSE=n=>n.ch.has?.('torch')?'torch':'point~',ours=g=>g==='torch'||g==='point~';
// from the solved pose: asking the bone would work its matrix out again from parts that can be a moment older
// the middle of the closed hand: between the first and the last joint of the middle finger
const b1=V(),hand=(n,v)=>{const c=n.ch,s=c.sv;c.bone('middle_01_l',v).lerp(c.bone('middle_03_l',b1),.5);if(s&&!c.stale&&!c.ext){v.x+=c.pos.x-s[0];v.y+=c.pos.y-s[1];v.z+=c.pos.z-s[2]}return v};
let body=null,lens=null,tk=0,no=0;
const meshes=()=>{const g=new THREE.CylinderGeometry(.021,.016,.2,8),l=new THREE.SphereGeometry(.024,8,6);body=new THREE.InstancedMesh(g,new THREE.MeshStandardMaterial({color:0x15181a,roughness:.55,metalness:.4}),MAXT);lens=new THREE.InstancedMesh(l,new THREE.MeshBasicMaterial({color:0xf2f7ff}),MAXT);for(const m of[body,lens]){m.frustumCulled=false;m.castShadow=false;m.count=0;m.visible=false;G.scene.add(m)}};
export const dark=()=>!G.inside&&(G.weather.lights>.35||G.weather.day<.22);
const wants=n=>W.q?.n!==n&&!n.dead&&!n.gone&&!n.vehicle&&!n.hop&&n.ch.root.visible!==false&&(n.state==='law'&&!!JOB[n.law?.k]||n.state==='investigate'||n.lamp);
// where the hand points: on the person if he is in sight, otherwise along the ground ahead, from side to side
function point(t){const n=t.n,p=n.ch.pos;if(n.vis&&n.alert>.2&&!G.player.dead){const P=ppos();return aim.set(P.x,P.y+1.05,P.z)}
  const a=n.ch.yaw+(n.ch.look||0)*.7+Math.sin(G.time*1.15+t.s)*.34,r=8.5+Math.sin(G.time*.63+t.s*2)*3.2;aim.set(p.x+Math.sin(a)*r,0,p.z+Math.cos(a)*r);aim.y=Math.max(p.y-2,L.groundAt(aim.x,aim.z))+.1;return aim}
function give(n){const id='torch'+(++no),t={n,id,s:Math.random()*20,l:null};hand(n,at);
  t.l=G.search?.add?.({id,x:at.x,y:at.y,z:at.z,yaw:n.ch.yaw,far:9,near:3,r0:.03,ha:.13,power:.5,turn:3.2,model:false,follow:l=>{if(t.off)return false;hand(n,l.p);l.p.addScaledVector(l.dir,.13);return point(t)}});if(!t.l)return;
  n.torch=t;list.push(t);G.audio.play('mech_empty',{pos:n.ch.pos,vol:.18,rate:1.5})}
function drop(i){const t=list[i];t.off=true;t.t=(t.t||0)+1;if(ours(t.n.gst)&&!t.n.dead){t.n.ch.pose?.(null);t.n.gst=null}G.search.remove(t.id);t.n.torch=null;list.splice(i,1)}
export function torches(dt){const S=G.search;if(!S?.add)return;if((tk-=dt)<0){tk=.3;const on=dark(),c=G.camera.position;
    for(let i=list.length;i--;){const n=list[i].n;if(!on||!wants(n)||(n.ch.pos.x-c.x)**2+(n.ch.pos.z-c.z)**2>(NEAR+15)**2)drop(i)}
    if(on)for(const n of off){if(list.length>=MAXT)break;if(!n.torch&&n.ch.b?.hand_l&&wants(n)&&(n.ch.pos.x-c.x)**2+(n.ch.pos.z-c.z)**2<NEAR*NEAR)give(n)}
    // an arm held out with the light, unless both hands are on a gun or busy with something else
    for(const t of list){const n=t.n,busy=n.gst&&!ours(n.gst)||n.ch.aimT>.2;if(!busy&&!n.ch.full){n.gst=POSE(n);n.ch.pose?.(n.gst);n.gstT=G.time}else if(ours(n.gst)&&n.ch.aimT>.2){n.ch.pose?.(null);n.gst=null}}}
  if(!list.length){if(body?.visible)body.visible=lens.visible=false;return}if(!body)meshes();let k=0;for(const t of list){const l=t.l;q.setFromUnitVectors(Y,l.dir);M.compose(at.copy(l.p).addScaledVector(l.dir,-.09),q,one);body.setMatrixAt(k,M);M.compose(at.copy(l.p).addScaledVector(l.dir,.012),q,one);lens.setMatrixAt(k,M);k++}body.count=lens.count=k;body.visible=lens.visible=true;body.instanceMatrix.needsUpdate=lens.instanceMatrix.needsUpdate=true}
