// The big mission rooms hold hundreds of thousands of triangles in two or three meshes. Here such a mesh is cut into pieces of 12 m that lie in one
// room of the plan each. A piece is drawn when a straight line over open floor leads from the camera into its room; what is too small to be seen from
// far away is left out (the parts of a piece are sorted by size, so only the number of drawn triangles changes). Nothing is stored twice but the index.
import * as THREE from 'three';import {G} from '../core/game.js';
// a part of this size (half its length) is left out from r/k metres on: about 4, 3 and 2 pixels wide on a full screen
const K={low:.0040,medium:.0022,high:.0012};
export class Cull{
  constructor(at,W,D,ox,oz){Object.assign(this,{at,W,D,ox,oz,list:[],last:null,on:true});const R=this.reg=new Int16Array(W*D).fill(-1);this.cells=[];
    const free=(i,j)=>{const c=at(i,j);return c!=='#'&&c!==' '},room=(i,j)=>free(i,j)&&!/[DGS]/.test(at(i,j));this.free=free;
    for(let j=0;j<D;j++)for(let i=0;i<W;i++)if(room(i,j)&&R[j*W+i]<0){const id=this.cells.length,q=[[i,j]],l=[];R[j*W+i]=id;while(q.length){const[a,b]=q.pop();l.push([a,b]);for(const[u,v]of[[1,0],[-1,0],[0,1],[0,-1]]){const x=a+u,y=b+v;if(x>=0&&y>=0&&x<W&&y<D&&room(x,y)&&R[y*W+x]<0){R[y*W+x]=id;q.push([x,y])}}}this.cells.push(l)}
    this.seen=new Uint8Array(this.cells.length)}
  regAt(x,z){const i=Math.floor((x+this.ox)/2),j=Math.floor((z+this.oz)/2);return i<0||j<0||i>=this.W||j>=this.D?-1:this.reg[j*this.W+i]}
  // cuts the finished geometry q (parts of B lie in it one after the other) and hangs the pieces into `parent`
  cut(q,B,mat,name,order,parent){const n=B.p.length/3,of=new Int32Array(n).fill(-1),I=B.inst,M=new Map(),tr=I.map(()=>[]),rest=[];I.forEach((m,j)=>{for(let v=m[0];v<m[1];v++)of[v]=j});for(let t=0;t<B.i.length;t+=3){const j=of[B.i[t]];(j<0?rest:tr[j]).push(B.i[t],B.i[t+1],B.i[t+2])}
    I.forEach((m,j)=>{if(!tr[j].length)return;let g=this.regAt(m[2],m[4]);/* a long thing that reaches through a door belongs to no room */if(m[5]>1)for(let v=m[0];v<m[1]&&g>=0;v++){const h=this.regAt(B.p[v*3],B.p[v*3+2]);if(h>=0&&h!==g)g=-1}const c=g<0?24:12,k=g+'|'+Math.floor(m[2]/c)+'|'+Math.floor(m[4]/c);let l=M.get(k);if(!l)M.set(k,l={g,p:[]});l.p.push(j)});if(rest.length)M.set('rest',{g:-1,p:[],rest});
    for(const l of M.values()){const a=[1e9,1e9,1e9],b=[-1e9,-1e9,-1e9],ix=[],R=[],N=[];for(const j of l.p.sort((x,y)=>I[y][5]-I[x][5])){for(const v of tr[j]){ix.push(v);for(let e=0;e<3;e++){const w=B.p[v*3+e];if(w<a[e])a[e]=w;if(w>b[e])b[e]=w}}R.push(I[j][5]);N.push(ix.length)}if(l.rest)for(const v of l.rest){ix.push(v);for(let e=0;e<3;e++){a[e]=Math.min(a[e],B.p[v*3+e]);b[e]=Math.max(b[e],B.p[v*3+e])}}
      const o=new THREE.BufferGeometry();for(const k in q.attributes)o.setAttribute(k,q.attributes[k]);o.setIndex(new THREE.BufferAttribute(n>65535?new Uint32Array(ix):new Uint16Array(ix),1));o.boundingBox=new THREE.Box3(new THREE.Vector3(...a),new THREE.Vector3(...b));o.boundingSphere=o.boundingBox.getBoundingSphere(new THREE.Sphere());
      const me=new THREE.Mesh(o,mat);me.matrixAutoUpdate=false;me.name=name;me.renderOrder=order;parent.add(me);this.list.push({me,g:l.g,R,N,all:ix.length,box:o.boundingBox})}}
  // which rooms can be looked into from here: lines over the plan to five points of every cell; walls are the only thing that stops them
  look(x,z){const u=(x+this.ox)/2,v=(z+this.oz)/2,S=this.seen;S.fill(0);if(!this.free(Math.floor(u),Math.floor(v))){S.fill(1);return}
    const clear=(a,b)=>{const dx=a-u,dz=b-v,n=Math.ceil(Math.hypot(dx,dz)*5);let li=1e9,lj=1e9;for(let s=1;s<n;s++){const i=Math.floor(u+dx*s/n),j=Math.floor(v+dz*s/n);if(i===li&&j===lj)continue;li=i;lj=j;if(!this.free(i,j))return false}return true};
    this.cells.forEach((l,g)=>{for(const[i,j]of l)if(clear(i+.5,j+.5)||clear(i+.04,j+.04)||clear(i+.96,j+.04)||clear(i+.04,j+.96)||clear(i+.96,j+.96)){S[g]=1;return}})}
  // the renderer calls this for each camera before it collects what is to be drawn
  hook(){const o=new THREE.Object3D(),p=new THREE.Vector3();o.isLOD=true;o.autoUpdate=true;o.matrixAutoUpdate=false;o.name='cull';o.update=cam=>{p.setFromMatrixPosition(cam.matrixWorld);const L=this.last,k=this.on&&this.lod!==false?K[G.engine?.name]??K.medium:0;if(!L||Math.abs(L[0]-p.x)+Math.abs(L[1]-p.z)>.05){this.look(p.x,p.z);this.last=[p.x,p.z]}
      for(const c of this.list){if(!(c.me.visible=!this.on||c.g<0||!!this.seen[c.g]))continue;let n=c.all;if(k&&c.N.length){const r=c.box.distanceToPoint(p)*k;if(c.R[c.R.length-1]<r){let a=0,b=c.R.length;while(a<b){const m=a+b>>1;c.R[m]>=r?a=m+1:b=m}n=a?c.N[a-1]:0}}c.me.geometry.setDrawRange(0,n)}};return o}}
