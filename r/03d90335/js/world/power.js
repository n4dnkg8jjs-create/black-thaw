// The electricity of the town. A district that has lost its supply is dark: street lamps, lamps on buildings, lit windows, searchlights.
// What is off follows from the story (WHEN), so a loaded game and a mission that starts again are always right.
//   G.power.cut(id)   goes off now, block by block, with the sound of it   ·   G.power.off(x,z)   is it dark there
import * as THREE from 'three';
import {G} from '../core/game.js';import {U} from './materials.js';import {LAMPS} from './landmarks.js';
// the port and everything built round it: the quay, the sheds, the cannery, the fish market
export const ZONES={harbour:{x0:-430,z0:236,x1:430,z1:600}};
// flag that switches it off, and the job after which it is on again: the railway brings a new transformer in three days
const WHEN=[['harbour','power_harbour','done_m03']];
// From far away the real lamps are not lit (only the nearest few cast light). For the one look at the whole harbour each of them gets its glow, a pool on
// the ground and a streak on the water, and loses it when its block goes. show(id) before the cut, hide() afterwards.
function glow(q){const l=LAMPS.filter(a=>a.x>q.x0&&a.x<q.x1&&a.z>q.z0-6&&a.z<q.z1+150),c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(.18,'rgba(255,255,255,.55)');r.addColorStop(.5,'rgba(255,255,255,.13)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,64,64);
  const tx=new THREE.CanvasTexture(c),o={map:tx,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,fog:false,toneMapped:true},grp=new THREE.Group(),D=new THREE.Object3D(),flat=new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2);
  const pool=new THREE.InstancedMesh(flat,new THREE.MeshBasicMaterial({...o,color:new THREE.Color(1.0,.62,.30).multiplyScalar(.85)}),l.length),pos=new Float32Array(l.length*3),pt=new THREE.BufferGeometry();
  l.forEach((a,i)=>{pos.set([a.x,a.y,a.z],i*3);D.position.set(a.x,Math.max(.32,a.y-6)+.05,a.z);D.scale.set(22,1,22);D.updateMatrix();pool.setMatrixAt(i,D.matrix)});pt.setAttribute('position',new THREE.BufferAttribute(pos,3));
  const dots=new THREE.Points(pt,new THREE.PointsMaterial({...o,color:new THREE.Color(1.9,1.35,.8),size:7,sizeAttenuation:true}));pool.frustumCulled=dots.frustumCulled=false;grp.add(pool,dots);G.scene.add(grp);
  return{at(k){l.forEach((a,i)=>{if((Math.floor((q.x1-a.x)/84)+.5)*84/(q.x1-q.x0)<=k&&pos[i*3+1]>-900){pos[i*3+1]=-999;D.position.set(0,-999,0);D.updateMatrix();pool.setMatrixAt(i,D.matrix);pool.instanceMatrix.needsUpdate=true;pt.attributes.position.needsUpdate=true}})},
    end(){G.scene.remove(grp);tx.dispose();flat.dispose();pool.material.dispose();pool.dispose();pt.dispose();dots.material.dispose()}}}
export function initPower(){let gl=null;let on=null,k=0,want=0,s=0,cutLamps=[];
  const S={get zone(){return on},
    off:(x,z)=>{const q=on&&k>.99&&ZONES[on];return!!q&&x>q.x0&&x<q.x1&&z>q.z0&&z<q.z1},
    cut(id){if(on===id&&want)return;set(id,0);want=1;s=0;G.state.flags['power_'+id]=true;G.bus.emit('power',id,false)},
    show(id){if(!gl&&ZONES[id])gl=glow(ZONES[id])},hide(){gl?.end();gl=null},
    get level(){return k}};
  const set=(id,to)=>{if(on!==id){lamps(1,true);on=id;const q=ZONES[id];if(q)U.dk.value.set(q.x0,q.z0,q.x1,q.z1)}k=want=to;U.dkK.value=k;lamps(k)};
  // block by block from the east, in step with the shader
  const lamps=(k,back)=>{const q=ZONES[on];if(back||!q){for(const l of cutLamps)l.off=false;cutLamps=[];for(const l of G.search?.lights||[])if(l.powerCut){l.force=undefined;l.powerCut=false}return}
    const gone=x=>Math.min(.98,(Math.floor((q.x1-x)/84)+.5)*84/(q.x1-q.x0))<=k;for(const l of LAMPS)if(!l.off&&l.x>q.x0&&l.x<q.x1&&l.z>q.z0&&l.z<q.z1&&gone(l.x)){l.off=true;cutLamps.push(l)}
    for(const l of G.search?.lights||[])if(!l.powerCut&&!/^boat/.test(l.id)&&l.p.x>q.x0&&l.p.x<q.x1&&l.p.z>q.z0&&l.p.z<q.z1&&gone(l.p.x)){l.force=0;l.powerCut=true}};
  let t=0;S.update=dt=>{if(on&&k<want){const b=Math.floor(k*10);s+=dt;k=Math.min(1,s/3.2);U.dkK.value=k;gl?.at(k);if(Math.floor(k*10)!==b){lamps(k);G.audio?.play('mech_bolt',{vol:.5*(1-k*.6),rate:.5});if(k>=1)lamps(1)}return}
    if((t-=dt)>0)return;t=.6;const f=G.state?.flags;if(!f)return;const w=WHEN.find(q=>f[q[1]]&&!f[q[2]]);if((w?.[0]||null)!==on){if(w)set(w[0],1);else{lamps(1,true);on=null;k=want=0;U.dkK.value=0;U.dk.value.set(1,1,-1,-1)}}else if(on)lamps(k)};
  G.power=S;return S}
