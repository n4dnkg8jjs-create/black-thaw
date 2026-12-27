// The picture of the harbour losing its light (m01, and whenever G.power.cut happens with a film): first a street of workshops near the fire, seen from its far end:
// the light goes on one side and then on the other; then the Customs house on the quay with the offices behind it that keep their light; the pier; and the cannery, until nothing is left but torches.
// Each view stands close enough for the real houses to be there, with their rooms, sills and snow. s = seconds since the cut (ZONES in power.js).
import * as THREE from 'three';import {G} from '../core/game.js';import {groundAt} from './layout.js';
const PI=Math.PI,at=(x,z)=>({x,y:groundAt(x,z),z});
// [who, x, z, yaw, pose]. They stop in the street and look at where the light goes
const FOLK={street:[['worker',246.2,326.6,2.9,'cold2'],['worker',245.6,325.4,2.7,'smoke'],['civ_f1',258.8,317.2,3.0,'cold1'],['civ_m4',245.9,304.4,2.6,'cold2']],pier:[['worker',-146.4,413.5,1.5,'cold1'],['civ_f4',-134.2,411.6,1.4,'cold2'],['civ_m1',-133.3,412.4,1.8,'cold1']],quay:[['worker',74.5,421.4,1.9,'cold1'],['worker',75.8,420.5,1.7,'smoke'],['civ_f3',52.2,398.6,1.4,'cold2'],['civ_m3',33.6,394.8,1.2,'cold1'],['civ_m5',96.4,419.2,1.5,'cold2']]};
export function blackout(Vehicle,zone){const mine=[],cars=[],late=[],soon=(s,f)=>late.push(setTimeout(()=>{try{f()}catch(e){G.oops?.(e)}},s*1000));
  const folk=l=>{for(const[k,x,z,yaw,pose]of l){const n=G.spawner.make(k,at(x,z),{hostile:false,weapon:null,state:'life'});n.scripted=n.keep=true;n.ch.yaw=yaw;try{n.ch.pose(pose,{fade:0})}catch(e){n.ch.pose('cold1',{fade:0})}n.ch.update(.2+mine.length*.37);mine.push(n)}},
    car=(id,x,z,yaw,v,on=true)=>{const c=new Vehicle(id,x,z,yaw);c.keep=c.locked=true;c.lightsOn=on;if(v)c.b?.setLinvel?.({x:Math.sin(yaw)*v,y:0,z:Math.cos(yaw)*v},true);cars.push(c);return c},
    clear=()=>{for(const n of mine.splice(0))n.remove?.();for(const c of cars.splice(0))c.remove?.()},
    warm=()=>{for(let i=0;i<8;i++)G.lights?.update?.(.3)};
  const shots=[
    {p:[249.2,4.6,341],l:[254,5.6,276],to:[249.4,4.4,338.6],fov:48,fov2:46,t:2.5,on(){G.power.show(zone);folk(FOLK.street);warm()}},
    {p:[-13,10.5,449],l:[34,6.6,376],to:[-9,10,446.5],fov:46,fov2:43,t:2.5,on(){clear();folk(FOLK.quay);warm()}},
    {p:[-162,8.6,452],l:[-137,5.4,396],to:[-158,8.2,449.5],fov:47,fov2:45,t:2,on(){clear();folk(FOLK.pier);warm()}},
    {p:[-240,10,446],l:[-300,5.2,392],to:[-226,12.5,455],fov:47,fov2:52,t:6.4,on(){clear();warm();
      // the last street goes, and for a second there is nothing to hear
      soon(2.6,()=>G.audio.duck?.(1));soon(3.6,()=>G.audio.duck?.(0));soon(3.7,()=>G.audio.play('dog_far',{vol:.6}));soon(4.5,()=>G.audio.play('ship_horn',{pos:new THREE.Vector3(-60,8,700),vol:.6}));soon(6,()=>G.audio.play('siren_far',{pos:new THREE.Vector3(118,8,-172),vol:.9}));soon(9.2,()=>G.audio.play('siren_far',{pos:new THREE.Vector3(418,8,-352),vol:.9}))}}];
  return{shots,end(){clear();G.power?.hide?.()}}}
