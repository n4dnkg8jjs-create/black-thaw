// Blood: drops that fly and land where they should, marks that grow, run and dry, pools that spread from the wound and stop at a kerb
// or a wall, prints of soles and tyres that went through them. A human's is dark venous red, a Bheem's nearly black with an olive edge.
// Everything is pooled: one draw for flying drops, one for crumbs of tissue, one for all marks on walls and floors.
import * as THREE from 'three';
import {G} from '../core/game.js';import {tex} from '../core/assets.js';import {GR} from '../core/physics.js';import {clamp,sat,damp} from '../core/util.js';import {strikeBody,burst} from './gore.js';import {piece,ready} from './organs.js';import {isBheem} from './facehit.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),R=(a,b)=>a+Math.random()*(b-a),GV=9.8,DN={x:0,y:-1,z:0};
const amt=()=>G.settings.gore==='off'?0:G.settings.gore==='reduced'?.35:1;
// ---------- marks. sheet gore_marks.png: 0-3 splat, 4-7 thrown, 8-11 pool, 12 boot, 13 bare foot, 14 fine drops, 15 drag, 16 tyre, 17 hand, 18 pulse, 19 smear ----------
const NM=700;let marks=null,flyers=null;const uT={value:0};
function makeMarks(){const g=new THREE.InstancedBufferGeometry(),q=new THREE.PlaneGeometry(1,1);g.index=q.index;g.attributes.position=q.attributes.position;g.attributes.normal=q.attributes.normal;g.attributes.uv=q.attributes.uv;
  const a=new THREE.InstancedBufferAttribute(new Float32Array(NM*4),4),b=new THREE.InstancedBufferAttribute(new Float32Array(NM*4),4);a.setUsage(THREE.DynamicDrawUsage);b.setUsage(THREE.DynamicDrawUsage);g.setAttribute('aA',a);g.setAttribute('aB',b);
  const m=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.2,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-6}),at={value:tex('gore_marks.png',false,false)};
  // aA = cell, birth time, seconds to grow, kind (0 mark, 1 pool, 2 running drip, 3 print) · aB = snow + 2 for a Bheem, strength, mirrored, seed
  m.onBeforeCompile=s=>{s.uniforms.uBT=uT;s.uniforms.uAt=at;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 aA,aB;varying vec4 vA,vB;varying vec2 vQ;').replace('#include <begin_vertex>','#include <begin_vertex>\nvA=aA;vB=aB;vQ=uv;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
uniform float uBT;uniform sampler2D uAt;varying vec4 vA,vB;varying vec2 vQ;float bWet,bH;`).replace('#include <map_fragment>',`
 float cl=floor(vA.x+.5),fl=floor(vB.x+.5);float age=max(0.,uBT-vA.y),gr=clamp(age/max(vA.z,.01),0.,1.),e=1.-(1.-gr)*(1.-gr),dep,al;bWet=exp(-age*.009);bool bh=fl>1.5,sn=mod(fl,2.)>.5;
 if(vA.w>1.5&&vA.w<2.5){float y=1.-vQ.y,L=.06+.94*e,x=(vQ.x-.5)*2.+(sin(y*9.+vB.w)*.13+sin(y*23.+vB.w*3.)*.05)*smoothstep(0.,.2,y);float w=mix(.36,.17,smoothstep(0.,.25,y))*(1.+.18*sin(y*31.+vB.w*5.))+.34*smoothstep(L-.06,L-.015,y);dep=min((w-abs(x))*.6,(L-y)*7.);al=smoothstep(0.,.07,dep);dep*=1.2;}
 else{vec2 c=vec2(mod(cl,4.),floor(cl/4.+.01));vec2 q=clamp(vQ,.01,.99);if(vB.z>.5)q.x=1.-q.x;float f=texture2D(uAt,(c+q)*vec2(.25,.2)).r;
  if(vA.w>2.5){dep=f*.30;al=smoothstep(.06,.42,f)*.92;}
  else{float th=vA.w>.5?mix(.90,.12,e):mix(.62,.40,e);dep=f-th;al=smoothstep(0.,.035,dep);if(sn&&vA.w>.5){float hl=smoothstep(-.15,0.,dep)*.42*e;al=max(al,hl);}}}
 if(al*vB.y<.02)discard;
 vec3 thin=bh?vec3(.034,.033,.0125):vec3(.082,.0062,.0050),deep=bh?vec3(.0052,.0056,.0030):vec3(.0125,.0011,.0011);vec3 bc=mix(thin,deep,smoothstep(.01,vA.w>.5?.20:.13,dep));
 // it dries from the edge inwards: a dark rim, then a dull brown
 float rim=smoothstep(.07,.01,dep)*smoothstep(6.,50.,age);bc*=1.-.5*rim;bc=mix(bc,bc*vec3(.62,.55,.55)+(bh?vec3(.002,.002,.001):vec3(.0045,.0013,.0008)),1.-bWet);if(sn)bc=mix(bh?vec3(.13,.13,.07):vec3(.23,.030,.027),bc,smoothstep(-.02,.06,dep));
 bH=(vA.w>2.5?.0004:.0022)*smoothstep(0.,.16,dep)*(.35+.65*bWet);diffuseColor=vec4(bc,al*vB.y);`).replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(.58,mod(fl,2.)>.5?.34:(vA.w>2.5?.42:.09),bWet*smoothstep(.0,.05,dep));')
     .replace('#include <normal_fragment_maps>',`{vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx);float dt=dot(sx,r1);vec3 g=sign(dt)*(dFdx(bH)*r1+dFdy(bH)*r2);float l=abs(dt);if(l>1e-12){vec3 q=g/l;q*=min(1.,.9/max(1e-4,length(q)));normal=normalize(normal-q);}}`)};m.customProgramCacheKey=()=>'bloodmark';
  const im=new THREE.InstancedMesh(g,m,NM);im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);im.count=0;im.frustumCulled=false;im.receiveShadow=true;im.renderOrder=2;im.name='blood_marks';G.scene.add(im);return{im,a,b,h:0}}
const mx=new THREE.Matrix4(),ex=V(),ey=V(),ez=V();
// o: {cell,kind,grow,dir (up of the picture),snow,k,mirror,sy,bh,wait}
function mark(p,n,size,o={}){if(!marks||!amt())return;const M=marks,i=M.h;M.h=(i+1)%NM;M.im.count=Math.max(M.im.count,i+1);ez.set(n.x,n.y,n.z).normalize();if(o.dir)ey.set(o.dir.x,o.dir.y,o.dir.z);else{const a=Math.random()*6.283;if(Math.abs(ez.y)>.7)ey.set(Math.sin(a),0,Math.cos(a));else ey.set(Math.cos(a)*ez.z,Math.sin(a),-Math.cos(a)*ez.x)}ey.addScaledVector(ez,-ey.dot(ez));if(ey.lengthSq()<1e-6)ey.set(ez.y,ez.z,ez.x).addScaledVector(ez,-(ez.y*ez.x+ez.z*ez.y+ez.x*ez.z));ey.normalize();ex.crossVectors(ey,ez);const s=size,sy=size*(o.sy||1),f=.006+(i%23)*.0004;const e=mx.elements;e[0]=ex.x*s;e[1]=ex.y*s;e[2]=ex.z*s;e[3]=0;e[4]=ey.x*sy;e[5]=ey.y*sy;e[6]=ey.z*sy;e[7]=0;e[8]=ez.x;e[9]=ez.y;e[10]=ez.z;e[11]=0;e[12]=p.x+ez.x*f;e[13]=p.y+ez.y*f;e[14]=p.z+ez.z*f;e[15]=1;if(o.kind===2){e[12]-=ey.x*sy*.5;e[13]-=ey.y*sy*.5;e[14]-=ey.z*sy*.5}M.im.setMatrixAt(i,mx);M.a.setXYZW(i,o.cell??(Math.random()*4|0),uT.value+(o.wait||0),o.grow??.12,o.kind||0);M.b.setXYZW(i,(o.snow?1:0)+(o.bh?2:0),o.k??1,o.mirror?1:0,Math.random()*6);
  for(const x of[M.im.instanceMatrix,M.a,M.b]){x.addUpdateRange(i*x.itemSize,x.itemSize);x.needsUpdate=true}return i}
const snowy=(n,p)=>!G.inside&&n.y>.75&&!(p?.data?.mat&&p.data.mat!=='snow');
const still=h=>!h.data?.veh&&!h.data?.prop&&!(h.body&&h.body.isDynamic?.());
// a splash against a surface: drawn out along the flight, and it runs when the wall is steep
function splash(h,dir,size,bh){if(!still(h))return;const n=h.n,dn=dir.x*n.x+dir.y*n.y+dir.z*n.z,ob=1-Math.abs(dn);mark(h,n,size,{cell:ob>.45?4+(Math.random()*4|0):Math.random()*4|0,dir,sy:1+ob*.9,snow:snowy(n,h),bh});if(Math.random()<.6)mark(h,n,size*1.7,{cell:14,snow:snowy(n,h),bh});if(Math.abs(n.y)<.45&&size>.16){const m=Math.min(4,1+size*5*Math.random()|0),tx=n.z,tz=-n.x;for(let i=0;i<m;i++){const o=(Math.random()-.5)*size*.5,q={x:h.x+tx*o,y:h.y+(Math.random()-.5)*size*.25,z:h.z+tz*o},l=R(.18,.75)*Math.min(1.3,.5+size);mark(q,n,R(.013,.028),{kind:2,dir:UPY,sy:l/.022,grow:l*R(7,15),wait:R(.1,.6),bh})}}}
const UPY={x:0,y:1,z:0};
// ---------- things that fly ----------
const NF=420,D0=V(),O0=V(),cH=new THREE.Color(0x2b0303),cB=new THREE.Color(0x0d0e08),cT=new THREE.Color(0x4a1512),cU=new THREE.Color(0x2a2616);
function makeFlyers(){const mk=(g,mat,n)=>{const im=new THREE.InstancedMesh(g,mat,n);im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);im.count=0;im.frustumCulled=false;im.castShadow=false;for(let i=0;i<n;i++)im.setColorAt(i,cH);G.scene.add(im);return im},lump=(g,k)=>{const p=g.attributes.position;for(let i=0;i<p.count;i++){const s=1+k*Math.sin(p.getX(i)*7+p.getY(i)*5)*Math.cos(p.getZ(i)*6+p.getX(i)*3);p.setXYZ(i,p.getX(i)*s,p.getY(i)*s,p.getZ(i)*s)}g.computeVertexNormals();return g};
  return{im:[mk(new THREE.OctahedronGeometry(1,1),new THREE.MeshStandardMaterial({roughness:.10}),NF),mk(lump(new THREE.IcosahedronGeometry(1,1),.35),new THREE.MeshStandardMaterial({roughness:.28}),60)],l:[[],[]],free:[]}}
// follow the arc of a drop in a few straight pieces and find out where it will land
function aim(f,rays){f.th=9;let px=f.x,py=f.y,pz=f.z,t0=0;const T=rays===1?A1:A3;for(let i=0;i<rays;i++){const t=T[i],x=f.x+f.vx*t,y=f.y+f.vy*t-GV*.5*t*t,z=f.z+f.vz*t;D0.set(x-px,y-py,z-pz);const l=D0.length();if(l<1e-3)continue;D0.multiplyScalar(1/l);O0.set(px,py,pz);const h=G.phys.ray(O0,D0,l,GR.WORLD|GR.VEH);if(h){f.th=t0+(t-t0)*h.t/l;f.hx=h.x;f.hy=h.y;f.hz=h.z;f.nx=h.n.x;f.ny=h.n.y;f.nz=h.n.z;f.ok=still(h);f.sn=snowy(h.n,h);return}px=x;py=y;pz=z;t0=t}}
const A1=[.9],A3=[.16,.42,1.05];
function fly(k,p,vx,vy,vz,s,rays,bh,life=.6){const L=flyers.l[k];if(L.length>=(k?60:NF)){if(k)flyers.free.push(L.shift());else return}const f=flyers.free.pop()||{};f.x=p.x;f.y=p.y;f.z=p.z;f.vx=vx;f.vy=vy;f.vz=vz;f.s=s;f.t=0;f.life=life;f.th=9;f.ok=false;f.rest=false;f.bh=!!bh;f.a=Math.random()*6;f.b=Math.random()*6;f.w=R(-14,14);if(rays){aim(f,rays);f.life=rays===1?.9:1.05}L.push(f)}
// k: how much. o: {sp speed, spread, up, mist, bh}
export function spray(p,dir,k=1,o={}){const g=amt();if(!g||!flyers)return;k*=g;const n=Math.min(46,Math.round(13*k)),sp=o.sp||4.6,sd=o.spread??.34;for(let i=0;i<n;i++){const s=sp*R(.25,1.15),a=sd*(i%3?1:1.9);fly(0,p,dir.x*s+R(-1,1)*s*a,dir.y*s+R(-.55,1)*s*a+(o.up||.5),dir.z*s+R(-1,1)*s*a,R(.0028,.0075)*(i%5?1:1.5),i%3===0?3:0,o.bh,R(.3,.6))}
  if(o.mist!==0)G.fx?.burst(p,Math.max(1,Math.round(2.4*k)),{dir,sp:sp*.35,spread:.6,life:.38,s0:.05,s1:.30,c:o.bh?0x1e2014:0x340a09,a:.36*(o.mist??1),d:3.2});
  // whoever stands close gets some of it
  const pl=G.player;if(pl&&!pl.dead&&!pl.vehicle){const q=pl.ch.pos,dx=q.x-p.x,dz=q.z-p.z,d=Math.hypot(dx,dz);if(d<1.7&&Math.abs(q.y+1.1-p.y)<1.2){const to=(dx*dir.x+dz*dir.z)/(d||1);pl.blood=Math.min(1,(pl.blood||0)+k*.05*(1.7-d)*(to>.2?2.2:.8))}}}
// toxin that comes off a hand or a foot burns up in the air: sparks and a thread of smoke, nothing that stays
export function ichor(p,dir,n=10,o={}){const F=G.fx;if(!F)return;const v=o.v,sp=(o.sp??3)*.8;n=Math.min(12,Math.ceil(n*.45));for(let i=0;i<n;i++){const s=sp*R(.2,1);F.p(p.x,p.y,p.z,dir.x*s+R(-1,1)*s*.5+(v?v.x*.3:0),dir.y*s+R(-.2,1)*s*.4+(v?v.y*.3:0),dir.z*s+R(-1,1)*s*.5+(v?v.z*.3:0),R(.15,.42),.010,.004,Math.random()<.4?0xffb050:0xff6a20,1.2,2,9,.8,.026)}if(Math.random()<.7)F.p(p.x,p.y,p.z,R(-.1,.1),R(.3,.7),R(-.1,.1),1,.03,.26,0x8d8a84,.18,0)}
export function drip(p,s=.009,bh){if(amt()&&flyers)fly(0,p,R(-.1,.1),0,R(-.1,.1),s,1,bh)}
export function chunk(p,v,s,bone,bh){if(!amt()||!flyers)return;if(ready()&&G.settings.gore==='full'&&s>.02){piece(bone?s>.04?'skull_b':'skull_c':'meat_b',p,v,{s:bone?clamp(s/.035,.6,1.3):clamp(s/.022,.5,1.4),bh});return}fly(1,p,v.x,v.y,v.z,s*.55,3,bh,3)}
// ---------- pools: start at the wound, creep downhill, stop at walls and kerbs ----------
const pools=[],eA=V(),eB=V(),eP=V();
const reach=(h,dx,dz,r)=>{const n=h.n,dy=-(n.x*dx+n.z*dz)/n.y,l=Math.hypot(1,dy);eA.set(h.x+n.x*.05,h.y+n.y*.05,h.z+n.z*.05);eB.set(dx/l,dy/l,dz/l);const w=G.phys.ray(eA,eB,r,GR.WORLD);if(w)r=Math.max(.05,w.t-.01);let lo=0,hi=r;const ok=q=>{eP.set(h.x+dx*q,h.y+dy*q+.12,h.z+dz*q);const g=G.phys.ray(eP,DN,.17,GR.WORLD);return!!g};if(ok(r))return r;for(let i=0;i<4;i++){const m=(lo+hi)/2;if(ok(m))lo=m;else hi=m}return Math.max(.05,lo)};
// p: the wound in the world. k: radius in metres when it has stopped growing
export function pool(p,k=.45,grow,bh){if(!amt())return;const h=G.phys.ray({x:p.x,y:p.y+.12,z:p.z},DN,2.6,GR.WORLD);if(!h||h.n.y<.6||!still(h))return;const r=R(.88,1.12)*Math.min(.85,k)*(G.settings.gore==='reduced'?.6:1),near=pools.find(q=>Math.hypot(q.x-h.x,q.z-h.z)<.36&&Math.abs(q.y-h.y)<.3&&uT.value-q.t<40);if(near&&near.r>r*.7)return h;
  const n=h.n,sl=Math.hypot(n.x,n.z),a=Math.random()*6.283,dx=sl>.02?n.x/sl:Math.sin(a),dz=sl>.02?n.z/sl:Math.cos(a),dn=1+Math.min(.9,sl*4);// longer downhill
  const f=reach(h,dx,dz,r*dn),b=reach(h,-dx,-dz,r*(2-dn)),l=reach(h,dz,-dx,r),q=reach(h,-dz,dx,r),sy=f+b,sx=l+q,ox=(f-b)/2,oy=(l-q)/2,cx=dx*ox+dz*oy,cz=dz*ox-dx*oy,c={x:h.x+cx,y:h.y-(n.x*cx+n.z*cz)/n.y,z:h.z+cz},sn=snowy(n,h),g=grow??18+r*50;
  mark(c,n,sx*1.12,{cell:8+(Math.random()*4|0),kind:1,grow:g,snow:sn,dir:{x:dx,y:0,z:dz},sy:sy/sx,bh});pools.push({x:c.x,y:c.y,z:c.z,r:Math.min(sx,sy)*.42,t:uT.value,g,s:sn,bh:!!bh});if(pools.length>24)pools.shift();return h}
export const wetAt=(x,y,z)=>{for(const q of pools){const a=uT.value-q.t;if(a<80&&Math.abs(q.y-y)<.45&&(x-q.x)**2+(z-q.z)**2<(q.r*Math.sqrt(Math.min(1,a/q.g+.03)))**2)return q}return null};
// ---------- soaking, trails, prints ----------
const trail=[];
export function stain(ch,p,bone,r=.06,grow=1.9,dur=9){return amt()&&G.gore?G.gore.wound(ch,p,bone,{r:Math.min(.24,r*grow),dur}):null}
export const track=ch=>{if(!trail.includes(ch))trail.push(ch)};
const FD={x:0,y:0,z:0};
// a foot comes down: a print in the snow, or in blood once the sole is wet
export function step(ch,i){const f=ch.ft?.[i];if(!f)return;const w=wetAt(f.px,ch.pos.y,f.pz),me=ch===G.player?.ch;if(w){ch.footB=1;ch.footBh=w.bh;if(me||ch.dist<14)G.audio.play('blood_spat',{pos:ch.pos,vol:.12})}const out=!G.inside&&!me&&(ch.lodD??ch.d??0)<26;if(!(ch.footB>.05)&&!out)return;if(out&&!(ch.footB>.05)&&G.focus&&(f.px-G.focus.x)**2+(f.pz-G.focus.z)**2>500)return;
  const h=G.phys.ray({x:f.px,y:ch.pos.y+.4,z:f.pz},DN,1,GR.WORLD);if(!h||h.n.y<.7)return;const y=(f.pyw??ch.yaw)+(i?-.12:.12),bare=me?G.player.shoes===false:!!ch.barefoot;
  if(out&&G.fx?.depth&&snowy(h.n,h)){const o=G.fx.decal(bare?'footbare':'foot',h,h.n,.44,-y,.012);if(o)G.fx.depth(o,.7,i===0)}
  if(ch.footB>.05){FD.x=Math.sin(y);FD.z=Math.cos(y);mark({x:h.x,y:h.y+.004,z:h.z},h.n,.33,{cell:bare?13:12,kind:3,dir:FD,mirror:i===0,k:Math.min(1,ch.footB*1.1),snow:snowy(h.n,h),bh:ch.footBh});ch.footB*=w?1:.74}}
// tyres that went through a pool print their tread for a few turns of the wheel
const wp=V();
function tyres(){for(const v of G.vehicles||[]){if(!v.wh||v.d?.heli||v.d?.boat||!v.pos||!G.focus||(v.pos.x-G.focus.x)**2+(v.pos.z-G.focus.z)**2>3600)continue;const sp=Math.abs(v.spd||0);if(sp<.4)continue;const T=v.bloodT??=[0,0,0,0].map(()=>({k:0,x:0,z:0,bh:false}));for(let i=0;i<4;i++){const w=v.wh[i],t=T[i];if(!w)continue;w.getWorldPosition(wp);wp.y-=v.r||.33;const q=wetAt(wp.x,wp.y,wp.z);if(q){t.k=1;t.bh=q.bh}if(t.k<.07)continue;const dx=wp.x-t.x,dz=wp.z-t.z,l=Math.hypot(dx,dz);if(l<.5)continue;if(l<1.6){const h=G.phys.ray({x:wp.x-dx/2,y:wp.y+.4,z:wp.z-dz/2},DN,.9,GR.WORLD);if(h&&h.n.y>.7){FD.x=dx/l;FD.z=dz/l;mark(h,h.n,(v.d?.mass>4000?.30:.22),{cell:16,kind:3,dir:FD,sy:l/(v.d?.mass>4000?.30:.22)*1.02,k:t.k,snow:snowy(h.n,h),bh:t.bh});t.k*=.86}}t.x=wp.x;t.z=wp.z}}}
// ---------- older names: a bullet or a blade goes in, a head bursts ----------
export function hitBlood(h,d,dmg,src){if(!h?.ch||!amt())return;const kind=src==='blade'?'blade':null;h.ch._h=(h.ch._h||0)+1;h.ch._ht=G.time;strikeBody({ch:h.ch,npc:h.npc,part:h.zone,kind:kind||gunKind(src),dmg,dir:d,point:h,dist:h.t,src})}
const gunKind=s=>{const D=s?.cur?.def||s?.gun?.def;return!D||D.melee?'pistol':D.pel>1?'shotgun':D.scope?'sniper':D.hold==='pistol'?'pistol':'rifle'};
export function burstHead(ch,dir){burst(ch,dir)}
// ---------- every frame ----------
const qq=new THREE.Quaternion(),YY=V(0,1,0),sc=V(),pp=V(),SM={x:0,y:0,z:1},N1={x:0,y:1,z:0},P1={x:0,y:0,z:0};
const out=(L,i)=>{flyers.free.push(L[i]);L[i]=L[L.length-1];L.pop()};
export function updateBlood(dt){uT.value+=dt;if(!marks)return;
  for(let k=0;k<2;k++){const L=flyers.l[k],im=flyers.im[k];let moved=im.count!==L.length;for(let i=0;i<L.length;i++){const f=L[i];if(f.rest){if((f.t+=dt)>40){out(L,i--);moved=true}continue}moved=true;f.t+=dt;if(f.t>=f.th){N1.x=f.nx;N1.y=f.ny;N1.z=f.nz;P1.x=f.hx;P1.y=f.hy;P1.z=f.hz;if(k===0){if(f.ok){pp.set(f.vx,f.vy-GV*f.t,f.vz).normalize();mark(P1,N1,f.s*R(6,15),{cell:Math.abs(pp.dot(sc.set(f.nx,f.ny,f.nz)))<.6?4+(Math.random()*4|0):Math.random()<.4?14:Math.random()*4|0,dir:pp,snow:f.sn,bh:f.bh})}out(L,i--)}else{f.rest=true;f.x=f.hx+f.nx*f.s*.3;f.y=f.hy+f.ny*f.s*.3;f.z=f.hz+f.nz*f.s*.3;f.vx=f.vy=f.vz=0;f.t=0;if(f.ok)mark(P1,N1,f.s*R(3,5),{snow:f.sn,bh:f.bh})}continue}
      if(f.t>f.life&&f.th>8)out(L,i--)}
    if(!moved)continue;const a=im.instanceMatrix,c=im.instanceColor;for(let i=0;i<L.length;i++){const f=L[i],t=f.rest?0:f.t,vy=f.vy-GV*t;pp.set(f.x+f.vx*t,f.y+f.vy*t-GV*.5*t*t,f.z+f.vz*t);if(k===0){const v=Math.hypot(f.vx,vy,f.vz)||1;qq.setFromUnitVectors(YY,sc.set(f.vx/v,vy/v,f.vz/v));const l=1+Math.min(3.2,v*.42),e=1-.4*Math.min(1,f.t);sc.set(f.s*e,f.s*l*e,f.s*e)}else{if(!f.rest)f.a+=f.w*dt;qq.setFromAxisAngle(sc.set(Math.sin(f.b),.4,Math.cos(f.b)).normalize(),f.a);sc.setScalar(f.s)}mx.compose(pp,qq,sc);mx.toArray(a.array,i*16);(k?f.bh?cU:cT:f.bh?cB:cH).toArray(c.array,i*3)}im.count=L.length;if(L.length){a.clearUpdateRanges();a.addUpdateRange(0,L.length*16);a.needsUpdate=true;c.clearUpdateRanges();c.addUpdateRange(0,L.length*3);c.needsUpdate=true}}
  for(let i=trail.length;i--;){const c=trail[i];c.bleedK=(c.bleedK||0)-dt*(c.dead?.2:c.bandaged?.10:.010);if(c.bleedK<=.03||!c.root.parent){c.bleedK=0;trail.splice(i,1);continue}if(c.dead)continue;const p=c.pos,q=c.lastB??=V(1e5,0,0),bh=isBheem(c),cr=/crawl|drag/.test(c.full?.name||'');if((p.x-q.x)**2+(p.z-q.z)**2>(cr?.42:1.05-c.bleedK*.7)**2){q.copy(p);const n=c.bleedK>.6?3:1;if(cr){SM.x=Math.sin(c.yaw);SM.z=Math.cos(c.yaw);P1.x=p.x-SM.x*.35;P1.y=p.y+.3;P1.z=p.z-SM.z*.35;const h=G.phys.ray(P1,DN,1,GR.WORLD);if(h&&h.n.y>.6)mark(h,h.n,R(.26,.36),{cell:15,kind:3,dir:SM,sy:2,k:.5+.4*c.bleedK,snow:snowy(h.n,h),bh})}for(let k=0;k<n;k++){pp.set(p.x+R(-.16,.16),p.y+R(.5,.95),p.z+R(-.16,.16));drip(pp,R(.006,.012),bh)}}else if(Math.random()<dt*c.bleedK*2.2){pp.set(p.x+R(-.12,.12),p.y+.8,p.z+R(-.12,.12));drip(pp,.009,bh)}}
  if(pools.length){tyres();// fresh pools steam in the cold
   if(!G.inside&&Math.random()<dt*7){const q=pools[Math.random()*pools.length|0],a=uT.value-q.t;if(q.s&&a<40&&G.focus&&(q.x-G.focus.x)**2+(q.z-G.focus.z)**2<500)G.fx.p(q.x+R(-q.r,q.r)*.5,q.y+.03,q.z+R(-q.r,q.r)*.5,R(-.05,.05),R(.18,.36),R(-.05,.05),R(1.2,2),.1,.42,0xb9b4b2,.10*(1-a/40),0)}}
  const pl=G.player;if(pl?.ch.u?.uBld){if(pl.swim)pl.blood=Math.max(0,pl.blood-dt*.22);const u=pl.ch.u.uBld.value;u.x=damp(u.x,amt()?pl.blood||0:0,3,dt)}}
export {splash,mark};
export function initBlood(){if(marks)return;marks=makeMarks();flyers=makeFlyers();const clear=()=>{marks.im.count=0;marks.h=0;pools.length=trail.length=0;for(let k=0;k<2;k++)while(flyers.l[k].length)out(flyers.l[k],0)};G.blood={clear,ichor,spray,burstHead,pool,drip,stain,step,track,splash,mark,chunk,wetAt};
  if(G.fx)G.fx.blood=(p,n,s=.5)=>{if(!amt())return null;if(s>1.05&&n.y>.7){pool(p,s*.38);return null}mark(p,n,s,{snow:snowy(n,p)});return null}}
