// The back of the neck, corrected once per loaded model (people, their far versions, face files).
// 1. shape: the back half may not reach outside a neck-shaped oval (older heads are up to 2 cm too full there: a hump)
// 2. hold: its foot, inside the collar, stays with the shoulders, its top goes with the head, the neck bone carries the middle,
//    and the hair lying on it is held the same way. Otherwise the foot swings out over the collar in a turn or a nod.
import * as THREE from 'three';
const sm=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)};
// height above the head joint -> half depth behind the joint, half width (metres at scale 1)
const Y=[-.04,.0,.025,.05,.075,.1,.13],D=[.086,.082,.080,.079,.081,.087,.1],X=[.074,.067,.064,.063,.065,.070,.08];
const at=(T,u)=>{if(u<=Y[0])return T[0];for(let i=1;i<Y.length;i++)if(u<=Y[i]){const f=(u-Y[i-1])/(Y[i]-Y[i-1]);return T[i-1]+(T[i]-T[i-1])*f}return T[T.length-1]};
const P=new THREE.Vector3(),J=new THREE.Vector3(),K=new THREE.Vector3(),M=new THREE.Matrix4(),Q=new THREE.Matrix4();
export function nape(scene){const done=new Set();scene.traverse(o=>{if(!o.isSkinnedMesh)return;const g=o.geometry,n0=(Array.isArray(o.material)?o.material[0]:o.material)?.name||'',hair=/hair/i.test(n0);if(!hair&&!/skin/i.test(n0)||done.has(g)||g.userData.nape)return;done.add(g);g.userData.nape=1;
  const bi={};o.skeleton.bones.forEach((b,i)=>bi[b.name]=i);const h=bi.Head,n=bi.neck_01,s=bi.spine_03;if(h===undefined||n===undefined||s===undefined)return;
  const inv=o.skeleton.boneInverses;J.setFromMatrixPosition(M.copy(inv[h]).invert());K.setFromMatrixPosition(M.copy(inv[n]).invert());const sc=J.distanceTo(K)/.0783||1;if(J.y-K.y<.03*sc)return;
  const p=g.attributes.position,si=g.attributes.skinIndex,sw=g.attributes.skinWeight;if(!p||!si||!sw)return;M.copy(o.bindMatrix);Q.copy(M).invert();let ch=0;
  for(let i=0;i<p.count;i++){P.fromBufferAttribute(p,i).applyMatrix4(M);const u=(P.y-J.y)/sc,d=(J.z-P.z)/sc,x=(P.x-J.x)/sc;if(u<-.09||u>.15||d<.0||Math.abs(x)>.1||d>.16)continue;
    const back=sm(.0,.045,d),off=hair?.009:0/* hair keeps its thickness */,dl=at(D,u)+off,xl=at(X,u)+off,r=Math.hypot(d/dl,x/xl),near=hair?1-sm(1.35,1.75,r):1;// hair hanging free of the neck keeps its own shape and hold
    const ear=1-sm(.058,.07,Math.abs(x))*sm(.055,.08,u);// leave the ears alone
    const f=back*near*ear*(1-sm(.045,.10,u))*sm(-.09,-.04,u);
    if(r>1&&f>0){const k=1+(((1+(r-1)*.12)/r)-1)*f;P.x=J.x+x*k*sc;P.z=J.z-d*k*sc;P.applyMatrix4(Q);p.setXYZ(i,P.x,P.y,P.z)}
    const w=sm(.01,.05,d)*near*ear*(1-sm(.085,.115,u));if(w<=0)continue;ch=1;
    const S=1-sm(-.065,.012,u),H=sm(.0,.10,u)/* the skull itself never bends */,m=new Map();
    for(let j=0;j<4;j++){const v=sw.getComponent(i,j);if(v>0){const b=si.getComponent(i,j);m.set(b,(m.get(b)||0)+v*(1-w))}}
    for(const[b,v]of[[s,S],[n,Math.max(0,1-S-H)],[h,H]])if(v>0)m.set(b,(m.get(b)||0)+v*w);
    const t=[...m].sort((a,b)=>b[1]-a[1]).slice(0,4);let sum=0,left=1;for(const e of t)sum+=e[1];
    for(let j=3;j>=0;j--){let v=j<t.length?t[j][1]/sum:0;if(sw.normalized)v=Math.round(v*255)/255;if(j)left-=v;else v=Math.max(0,left);si.setComponent(i,j,j<t.length?t[j][0]:0);sw.setComponent(i,j,v)}}
  if(ch)p.needsUpdate=si.needsUpdate=sw.needsUpdate=true})}
