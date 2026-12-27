// What stands behind houses is not drawn. Every house is a plain box; round the camera there is a ring of 720 directions, and for each of them
// how high the houses in the way reach, once for every distance in RINGS. A thing is left out only if it lies wholly behind and below that line in all
// directions it covers, so nothing that can be seen is ever missing. Shadows and other cameras (mirrors, scopes) see everything in their own view.
//   sight.hidden(x0,z0,x1,z1,top)   is that box out of sight from where the camera stands now
//   sight.on = false                draws it all (for comparing)
import * as THREE from 'three';import {G} from '../core/game.js';import {BUILDINGS} from './layout.js';
const NB=720,RINGS=[18,28,40,56,76,100,130,170,230,320],NR=RINGS.length,H=new Float32Array(NB*NR),TAU=Math.PI*2,BIN=NB/TAU,IN=.35;
export const sight={on:true,drawn:0,behind:0,aside:0,ms:0,hidden:()=>false};
let ox=1e9,oy=0,oz=0,live=false,occ=null,lo=0,hi=0;const cs=new Float32Array(NB+1),sn=new Float32Array(NB+1);for(let i=0;i<=NB;i++){cs[i]=Math.cos(i/BIN);sn[i]=Math.sin(i/BIN)}
// the directions a box covers, as [lo,hi] in bins (hi may run past the end)
function span(x0,z0,x1,z1){const m=Math.atan2((z0+z1)/2-oz,(x0+x1)/2-ox);let a=0,b=0;for(let k=0;k<4;k++){let d=Math.atan2((k&2?z1:z0)-oz,(k&1?x1:x0)-ox)-m;if(d>Math.PI)d-=TAU;else if(d<-Math.PI)d+=TAU;if(d<a)a=d;if(d>b)b=d}const c=m<0?m+TAU:m;lo=(c+a)*BIN;hi=(c+b)*BIN;if(lo<0){lo+=NB;hi+=NB}}
const enter=(k,x0,z0,x1,z1)=>{const c=cs[k],s=sn[k];let a=0,b=1e9;if(Math.abs(c)>1e-6){const p=(x0-ox)/c,q=(x1-ox)/c;a=Math.max(a,Math.min(p,q));b=Math.min(b,Math.max(p,q))}else if(ox<x0||ox>x1)return-1;if(Math.abs(s)>1e-6){const p=(z0-oz)/s,q=(z1-oz)/s;a=Math.max(a,Math.min(p,q));b=Math.min(b,Math.max(p,q))}else if(oz<z0||oz>z1)return-1;return a<=b?a:-1};
function stand(c){if(Math.abs(c.x-ox)+Math.abs(c.y-oy)+Math.abs(c.z-oz)<.004)return;ox=c.x;oy=c.y;oz=c.z;live=oy>.35;if(!live)return;
  occ??=BUILDINGS.filter(b=>b.w>4&&b.d>4&&b.h>3&&!b.hall&&!b.yaw).map(b=>[b.x-b.w/2+IN,b.z-b.d/2+IN,b.x+b.w/2-IN,b.z+b.d/2-IN,b.h-.4]);H.fill(-1e9);
  for(const[x0,z0,x1,z1,top]of occ){const nx=Math.max(x0-ox,ox-x1,0),nz=Math.max(z0-oz,oz-z1,0);if(nx+nz<1)/* inside it, or at its wall */continue;const fx=Math.max(ox-x0,x1-ox),fz=Math.max(oz-z0,z1-oz),far=Math.hypot(fx,fz);let r=0;while(r<NR&&RINGS[r]<far)r++;if(r===NR)continue;
    span(x0,z0,x1,z1);const a=Math.ceil(lo),b=Math.floor(hi),up=top-oy;let t0=-1;for(let k=a;k<=b;k++){const t=enter(k%NB,x0,z0,x1,z1);if(k>a&&t>0&&t0>0){const v=up>0?up/Math.max(t,t0):up/(Math.min(t,t0)*.99),i=r*NB+(k-1)%NB;if(v>H[i])H[i]=v}t0=t}}
  for(let i=NB;i<NB*NR;i++)if(H[i-NB]>H[i])H[i]=H[i-NB]}
const hidden=(x0,z0,x1,z1,top)=>{const nx=Math.max(x0-ox,ox-x1,0),nz=Math.max(z0-oz,oz-z1,0),near=Math.hypot(nx,nz);if(near<RINGS[0])return false;let r=NR-1;while(RINGS[r]>near)r--;const up=top-oy,v=up>0?up/near:up/Math.hypot(Math.max(ox-x0,x1-ox),Math.max(oz-z0,z1-oz));span(x0,z0,x1,z1);const R=r*NB;for(let k=Math.floor(lo),e=Math.floor(hi);k<=e;k++)if(H[R+k%NB]<v)return false;return true};
sight.hidden=(x0,z0,x1,z1,top)=>sight.on&&live&&hidden(x0,z0,x1,z1,top);
/** once a frame, before the picture: from where is it seen */
sight.stand=c=>{sight.drawn=sight.behind=sight.aside=0;sight.ms=0;if(!sight.on)return;const t=performance.now();stand(c);sight.ms=performance.now()-t};
// ---- the batches of the town: their own quick pass over boxes instead of three's pass over spheres ----
const pm=new THREE.Matrix4(),fr=new THREE.Frustum(),bx=new THREE.Box3(),mt=new THREE.Matrix4(),P=new Float32Array(24);
function draw(_r,_s,cam,geometry){const T0=performance.now(),S=this.seen,info=this._instanceInfo,gi=this._geometryInfo,n=info.length;if(S.n<n){const o=S;this.seen=null;const b=new Float32Array(n*8),g=new Int32Array(n).fill(-1);b.set(o.b);g.set(o.g);this.seen={b,g,n};return draw.call(this,_r,_s,cam,geometry)}
  const B=S.b,GI=S.g,st=this._multiDrawStarts,ct=this._multiDrawCounts,tx=this._indirectTexture,ix=tx.image.data,by=geometry.getIndex()?.array.BYTES_PER_ELEMENT||1;
  pm.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);fr.setFromProjectionMatrix(pm,cam.coordinateSystem,cam.reversedDepth);for(let i=0;i<6;i++){const p=fr.planes[i];P[i*4]=p.normal.x;P[i*4+1]=p.normal.y;P[i*4+2]=p.normal.z;P[i*4+3]=p.constant}
  const oc=cam===G.camera&&sight.on&&live;let c=0,ch=false,bh=0,as=0;
  for(let i=0;i<n;i++){const I=info[i];if(!I.visible||!I.active)continue;const g=I.geometryIndex,k=i*8;if(GI[i]!==g){this.getBoundingBoxAt(g,bx);this.getMatrixAt(i,mt);bx.applyMatrix4(mt);B[k]=bx.min.x;B[k+1]=bx.min.y;B[k+2]=bx.min.z;B[k+3]=bx.max.x;B[k+4]=bx.max.y;B[k+5]=bx.max.z;GI[i]=g}
    let out=false;for(let q=0;q<24;q+=4)if(P[q]*(P[q]>0?B[k+3]:B[k])+P[q+1]*(P[q+1]>0?B[k+4]:B[k+1])+P[q+2]*(P[q+2]>0?B[k+5]:B[k+2])+P[q+3]<0){out=true;break}if(out){as++;continue}
    if(oc&&hidden(B[k],B[k+2],B[k+3],B[k+5],B[k+4])){bh++;continue}
    const e=gi[g];st[c]=e.start*by;ct[c]=e.count;if(ix[c]!==i){ix[c]=i;ch=true}c++}
  if(ch||!tx.version)tx.needsUpdate=true;/* the first list may be the one that is there already: it still has to be sent once */this._multiDrawCount=c;this._multiDrawBytesPerElement=by;this._visibilityChanged=false;if(cam===G.camera){sight.drawn+=c;sight.behind+=bh;sight.aside+=as;sight.ms+=performance.now()-T0}}
function move(i,m){if(this.seen.g.length>i)this.seen.g[i]=-1;return THREE.BatchedMesh.prototype.setMatrixAt.call(this,i,m)}
export function initSight(scene){const I=new THREE.Matrix4();let n=0;scene.updateMatrixWorld(true);scene.traverse(o=>{if(!o.isBatchedMesh||o.constructor!==THREE.BatchedMesh||o.sortObjects||Object.hasOwn(o,'onBeforeRender')||Object.hasOwn(o,'setMatrixAt')||!o.matrixWorld.equals(I))return;const m=o._instanceInfo.length;o.seen={b:new Float32Array(m*8),g:new Int32Array(m).fill(-1),n:m};o.onBeforeRender=draw;o.setMatrixAt=move;n++});G.sight=sight;return n}
