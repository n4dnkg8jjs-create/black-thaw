// The street side of a shop that can be walked into. What closes its ground floor (the painted panes, the door leaf, the dark core, half curtains) is
// drawn apart, one piece per house, and taken away as soon as the real room stands behind it (streetrooms.js). From afar nothing changes.
import * as THREE from 'three';
import {G} from '../core/game.js';import {M,BUCKET} from './materials.js';import {Kit,CELLS,LOD,slim} from './kit.js';
/** a shop with a front of its own: windows, a door and a sign */
export const streetShop=b=>!!b.hall||!!b.shop&&!b.special&&!/^(panel|glass|hq|ind|shed|garage|house)$/.test(b.style);
/** b -> {b,f,door:{u,w,y0,y1,rv},wins:[{u,w,y0,y1,rv}],u0,u1 (the bays that belong to the shop),g,col,cm}; u runs along the front, seen from the street from left to right */
export const FRONTS=new Map();
export function frontOf(b,f,S,doors,o){const last=doors.length>1?f.bays-2:f.bays-1;return{b,f,wins:[],door:null,i0:doors[0],bays:last+1,bw:f.bw,u0:f.u0-f.bw/2,u1:f.u0+(last+.5)*f.bw,g:S.g,dep:f.n<2?b.d:b.w,style:b.style,...(b.hall?{u0:f.u0+(b.hall[0]-.5)*f.bw,u1:f.u0+(b.hall[1]+.5)*f.bw}:{}),...o}}
const ID=new THREE.Matrix4(),PIECES=new Map();
export class Plug extends Kit{
  constructor(name,far){super(name,{far});this.far=far;this.bl=[]}
  at(b){let i=this.bl.indexOf(b);if(i<0)i=this.bl.push(b)-1;const k=i+',0';if(k!==this.key){this.key=k;this.lk=null}return this}
  build(parent){const by=new Map(),out=[];for(const[id,o]of this.b){if(!o.k)continue;const[m,c]=id.split('|');(by.get(m)||by.set(m,[]).get(m)).push([parseInt(c),o])}
    for(const[m,l]of by){let v=0,k=0;for(const[,o]of l){v+=o.v;k+=o.k}const mat=BUCKET[m]||M[m],bm=new THREE.BatchedMesh(l.length,v,k,mat);Object.assign(bm,{sortObjects:false,frustumCulled:false,castShadow:false,receiveShadow:true,matrixAutoUpdate:false,name:this.name+'_'+m});bm.userData.still=true;
      for(const[c,o]of l){const b=this.bl[c],g=o.geo(),id=bm.addInstance(bm.addGeometry(g)),i=Math.floor((b.x+420)/84),j=Math.floor((b.z+420)/84),e={bm,id,x:(i+.5)*84-420,z:(j+.5)*84-420,r:42,far:this.far,near:0,on:true,far0:this.far,m};g.dispose();bm.setMatrixAt(id,ID);if(this.far<LOD){e.x=b.x;e.z=b.z;e.r=8}CELLS.push(e);(PIECES.get(b)||PIECES.set(b,[]).get(b)).push(e)}
      slim(bm);parent.add(bm);out.push(bm)}this.b.clear();this.last=this.lk=null;return out}}
/** take the closed ground floor of house b away (on) or put it back */
export function unplug(b,on){for(const e of PIECES.get(b)||[]){e.far=on?-1:e.far0;if(on&&e.on){e.on=false;e.bm.setVisibleAt(e.id,false)}}}
/** the panes of house b, for the clear glass that stands in for them: [{bm,start,count}] */
export const panes=b=>(PIECES.get(b)||[]).filter(e=>e.m==='win').map(e=>{const g=e.bm._geometryInfo[e.bm._instanceInfo[e.id].geometryIndex];return{bm:e.bm,start:g.vertexStart,count:g.vertexCount}});
