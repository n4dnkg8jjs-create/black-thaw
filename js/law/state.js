// The current case, shared by the files in this folder.
import * as THREE from 'three';
import {blank} from './look.js';
export const W={};
export function reset(){for(const c of W.calls||[])c.off=true;Object.assign(W,{desc:blank(),place:W.place||new THREE.Vector3(),known:{place:null,x:0,z:0,r:20},dir:null,calls:[],silent:[],units:W.units||[],inc:null,ids:W.ids||0,ch:null,q:null,grab:null,search:null,
  bheem:false,sus:0,violent:false,force:0,forceT:-99,warned:0,cops:0,dead:0,t3:0,killT:-999,t0:0,contactT:-99,seenBy:null,nextT:1e9,sent:0,onScene:0,sceneT:0,overT:0,sig:'',cleared:null,mission:false,hits:0,pts:0});return W}
reset();
