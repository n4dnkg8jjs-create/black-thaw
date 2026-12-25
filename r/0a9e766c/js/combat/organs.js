// What is inside people: brain, skull, hearts, lungs, guts, ribs, bone, glands. All pieces of all bodies are one batch (one draw):
// they fly, bounce with weight and lie still, or hang on a bone and swing. Models and paint: tools/gore_models.py
import * as THREE from 'three';
import {G} from '../core/game.js';import {A,model} from '../core/assets.js';import {GR} from '../core/physics.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),MAXI=120,MAXT=26000;let B=null,ids={},size={},busy=false;const L=[],free=[],col=new THREE.Color();
const mx=new THREE.Matrix4(),q1=new THREE.Quaternion(),q2=new THREE.Quaternion(),v1=V(),v2=V(),s1=V(),Y=V(0,1,0),AX=V(),DN={x:0,y:-1,z:0};
// tone of each kind for a human and for a Bheem: denser, darker, olive
const TONE=(k,bh)=>bh?/skull|rib|bone|spine|jaw/.test(k)?0x8f8a62:/brain/.test(k)?0x6d6a4a:/gland/.test(k)?0xd8d0a0:/gut|stomach|throat/.test(k)?0x6a5f36:0x5d4a34:/skull|bone|rib|spine|jaw/.test(k)?0xb0a8ac:/brain/.test(k)?0x9c8078:/gut|stomach/.test(k)?0x9a7a74:0x8d8080;
export function initOrgans(){if(B||busy)return;busy=true;const go=()=>{const s=A.models.prop_gore?.scene;if(!s||s.userData.missing)return;const ms=[];s.traverse(o=>{if(o.isMesh)ms.push(o)});if(!ms.length)return;let nv=0,ni=0;for(const m of ms){nv+=m.geometry.attributes.position.count;ni+=m.geometry.index.count}
    const mat=ms[0].material.clone();mat.roughness=.27;mat.name='gore';mat.envMapIntensity=.7;B=new THREE.BatchedMesh(MAXI,nv,ni,mat);B.name='organs';B.castShadow=false;B.receiveShadow=true;B.frustumCulled=false;B.sortObjects=false;for(const m of ms){m.geometry.computeBoundingBox();const id=B.addGeometry(m.geometry);ids[m.name]=id;const b=m.geometry.boundingBox;size[m.name]={r:Math.min(b.max.x-b.min.x,b.max.y-b.min.y,b.max.z-b.min.z)*.5,h:-b.min.y}}
    // every slot exists from the start, so nothing is built during a fight
    for(let i=0;i<MAXI;i++){const k=B.addInstance(ids.bone);B.setMatrixAt(k,mx.identity());B.setColorAt(k,col.set(0xffffff));B.setVisibleAt(k,false);free.push(k)}G.scene.add(B)};if(A.models.prop_gore)go();else model('prop_gore').then(go)}
export const ready=()=>!!B;export const organMaterial=()=>B?.material;
const take=(kind,bh)=>{if(!B||ids[kind]===undefined)return null;let i=free.pop();if(i===undefined){const o=L.findIndex(p=>!p.ch)>=0?L.findIndex(p=>!p.ch):0;const p=L.splice(o,1)[0];i=p.i}B.setGeometryIdAt(i,ids[kind]);B.setColorAt(i,col.set(TONE(kind,bh)));B.setVisibleAt(i,true);return i};
const drop=p=>{B.setVisibleAt(p.i,false);free.push(p.i)};
// a loose piece. v = speed, o: s size, bh Bheem, wet = leaves marks
export function piece(kind,p,v,o={}){if(G.settings.gore!=='full')return null;const i=take(kind,o.bh);if(i===null)return null;const s=o.s||1,e={i,kind,x:p.x,y:p.y,z:p.z,vx:v.x,vy:v.y,vz:v.z,s,q:new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.random()*6,Math.random()*6,Math.random()*6)),wx:(Math.random()-.5)*16,wy:(Math.random()-.5)*10,wz:(Math.random()-.5)*16,t:0,n:0,r:size[kind].r*s*.8,bh:o.bh,gy:null,rest:false};if(o.q)e.q.copy(o.q);L.push(e);put(e);return e}
// a piece on a bone. pos, quat in the bone's space. hang: swings from its top and lies down when it reaches the floor
export function attach(kind,ch,bone,pos,quat,o={}){if(G.settings.gore!=='full')return null;const i=take(kind,o.bh);if(i===null)return null;const e={i,kind,ch,b:ch.b[bone],p:pos.clone(),q:quat?quat.clone():new THREE.Quaternion(),s:o.s||1,hang:!!o.hang,len:(size[kind].h||.1)*(o.s||1),d:V(0,-1,0),w:V(),t:0,bh:o.bh,life:o.life,yaw:Math.random()*6.28};L.push(e);return e}
export const loosen=(e,v)=>{const i=L.indexOf(e);if(i<0)return;const m=e.m||mx;L.splice(i,1);const n={i:e.i,kind:e.kind,x:e.x,y:e.y,z:e.z,vx:v.x,vy:v.y,vz:v.z,s:e.s,q:(e.wq||e.q).clone(),wx:2,wy:1,wz:-2,t:0,n:0,r:size[e.kind].r*e.s*.8,bh:e.bh,rest:false};L.push(n);return n};
export function dropAll(ch){for(let i=L.length;i--;)if(L[i].ch===ch){drop(L[i]);L.splice(i,1)}}
// loose pieces below a height, for scope.js
export function takePieces(low){const r=[];for(let i=L.length;i--;){const e=L[i];if(e.ch||!(e.y<low))continue;r.push({kind:e.kind,x:e.x,y:e.y,z:e.z,q:e.q.clone(),s:e.s,bh:e.bh,t:e.t,gy:e.gy});drop(e);L.splice(i,1)}return r}
export function putPieces(r){for(const p of r||[]){const e=piece(p.kind,p,{x:0,y:0,z:0},{s:p.s,bh:p.bh,q:p.q});if(e){e.rest=true;e.t=Math.min(p.t,20)}}}
const put=e=>{B.setMatrixAt(e.i,mx.compose(v1.set(e.x,e.y,e.z),e.q,s1.setScalar(e.s)))};
export function updateOrgans(dt){if(!B)return;const cam=G.camera.position;for(let j=L.length;j--;){const e=L[j];e.t+=dt;
    if(e.ch){if(!e.ch.root.parent||!e.b||e.life&&e.t>e.life){drop(e);L.splice(j,1);continue}const vis=e.ch.root.visible&&e.ch.body.visible;if(vis!==e.v){e.v=vis;B.setVisibleAt(e.i,vis)}if(!vis)continue;const M=e.b.matrixWorld;v1.copy(e.p).applyMatrix4(M);
      if(e.hang){// a heavy rope of tissue: gravity pulls, the body's movement throws it about
        const px=e.x??v1.x,py=e.y??v1.y,pz=e.z??v1.z,k=1/Math.max(dt,.004);v2.set((px-v1.x)*k,(py-v1.y)*k-4,(pz-v1.z)*k).multiplyScalar(.10/Math.max(.1,e.len));e.w.addScaledVector(v2.set(v2.x-e.d.x*0,v2.y,v2.z),dt*9).multiplyScalar(Math.exp(-3.2*dt));e.d.addScaledVector(e.w,dt*4);if((e.gt=(e.gt||0)-dt)<0){e.gt=.25;const h=G.phys.ray({x:v1.x,y:v1.y+.05,z:v1.z},DN,1.6,GR.WORLD);e.gy=h?h.y+.018:-1e3}
        e.d.normalize();const lim=(v1.y-e.gy)/e.len;if(lim<1){const y=-Math.max(.02,Math.min(1,lim)),h=Math.hypot(e.d.x,e.d.z);if(e.d.y<y||h<.05){let hx=e.d.x,hz=e.d.z;if(h<.05){hx=Math.sin(e.yaw);hz=Math.cos(e.yaw)}const l=Math.hypot(hx,hz),r=Math.sqrt(1-y*y);e.d.set(hx/l*r,y,hz/l*r);e.w.multiplyScalar(.6)}}
        q1.setFromAxisAngle(Y,e.yaw);e.wq=(e.wq||new THREE.Quaternion()).setFromUnitVectors(v2.set(0,-1,0),e.d).multiply(q1)}
      else{e.wq=(e.wq||new THREE.Quaternion()).setFromRotationMatrix(mx.extractRotation(M)).multiply(e.q)}
      e.x=v1.x;e.y=v1.y;e.z=v1.z;B.setMatrixAt(e.i,mx.compose(v1,e.wq,s1.setScalar(e.s)));continue}
    if(e.rest){if(e.t>70||e.t>25&&L.length>MAXI-14){drop(e);L.splice(j,1)}continue}
    const st=Math.min(dt,.033);e.vy-=11*st;const nx=e.x+e.vx*st,ny=e.y+e.vy*st,nz=e.z+e.vz*st,l=Math.hypot(nx-e.x,ny-e.y,nz-e.z);
    if(l>1e-4){v2.set((nx-e.x)/l,(ny-e.y)/l,(nz-e.z)/l);v1.set(e.x,e.y,e.z);const h=G.phys.ray(v1,v2,l+e.r,GR.WORLD);if(h){const n=h.n,vn=e.vx*n.x+e.vy*n.y+e.vz*n.z;e.x=h.x+n.x*e.r;e.y=h.y+n.y*e.r;e.z=h.z+n.z*e.r;const hard=Math.abs(vn);const re=/skull|bone|jaw/.test(e.kind)?.36:.10;e.vx=(e.vx-vn*n.x)*.55-vn*n.x*re;e.vy=(e.vy-vn*n.y)*.55-vn*n.y*re;e.vz=(e.vz-vn*n.z)*.55-vn*n.z*re;e.wx*=.5;e.wy*=.5;e.wz*=.5;
        if(hard>1.2&&e.n<2){e.n++;G.blood?.mark?.(h,n,Math.min(.34,e.r*(4+hard*.6)),{bh:e.bh,dir:hard<3?undefined:v2});if(hard>2.5)G.audio.play('blood_spat',{pos:v1,vol:.2})}
        if(n.y>.55&&hard<1.1){e.rest=true;e.t=Math.random()*6;// lie on the flat side
          if(/skull/.test(e.kind)){AX.set(0,1,0).applyQuaternion(e.q);q2.setFromUnitVectors(AX,v2.set(n.x,n.y,n.z).multiplyScalar(AX.y>0?1:-1));e.q.premultiply(q2)}else if(/rib|gut_hang|bone|gland|shred|throat/.test(e.kind)){AX.set(0,1,0).applyQuaternion(e.q);v2.copy(AX).addScaledVector(v1.set(n.x,n.y,n.z),-AX.dot(v1));if(v2.lengthSq()<.01)v2.set(1,0,0);e.q.premultiply(q2.setFromUnitVectors(AX,v2.normalize()))}put(e);continue}}
      else{e.x=nx;e.y=ny;e.z=nz}}
    const w=Math.hypot(e.wx,e.wy,e.wz);if(w>.01)e.q.premultiply(q1.setFromAxisAngle(AX.set(e.wx/w,e.wy/w,e.wz/w),w*st));put(e);if(e.y<(G.inside?-96:-60)){drop(e);L.splice(j,1)}}
  B.visible=L.length>0}

export const dbg=()=>L.map(e=>[e.kind,e.b?.name||'',+e.x?.toFixed(2),+e.y?.toFixed(2),+e.z?.toFixed(2)].join(' '));
