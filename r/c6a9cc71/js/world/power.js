// The electricity of the town. A district that has lost its supply is dark: street lamps, lamps on buildings, lit windows, searchlights.
// What is off follows from the story (WHEN), so a loaded game and a mission that starts again are always right.
//   G.power.cut(id)   goes off now, district after district, with the sound of it   ·   G.power.off(x,z)   is it dark there   ·   G.power.dark   0..1, how dark it is where he is
import * as THREE from 'three';
import {G} from '../core/game.js';import {U} from './materials.js';import {LAMPS} from './landmarks.js';import {groundAt} from './layout.js';
// what hangs on the harbour's transformer, in the order it fails: [x0,z0,x1,z1, second at which its first block goes, then block after block]. First the streets round the substation, then the port from east to west.
export const ZONES={harbour:[[168,-168,430,246,.3],[168,246,430,600,1.2],[0,246,168,600,4.1],[-168,246,0,600,5.8],[-430,246,-168,600,8.0]]};
const END=11;
// flag that switches it off, and the job after which it is on again: the railway brings a new transformer in three days
const WHEN=[['harbour','power_harbour','done_m03']];
const inR=(q,x,z)=>x>q[0]&&x<q[2]&&z>q[1]&&z<q[3];
// a district does not go all at once: block after block, from the side of the fire, each with its own small delay. The same sum stands in the shader (POWER in materials.js)
const fr=v=>v-Math.floor(v),order=(q,x,z)=>{const cx=Math.floor((x+420)/84)*84-378,cz=Math.floor((z+420)/84)*84-378;return(q[2]-Math.min(q[2],Math.max(q[0],cx)))*.0062+fr(cx*.0137+cz*.0071+.5)*.55};
// how far the light at (x,z) is gone at second s (0 on, 1 off): it sinks once and comes back before it stays away
const gone=(q,s,x,z)=>{const u=s-q[4]-order(q,x,z);return u>=0?1:u>-.42&&u<-.29?.8:0};
const all=(q,s)=>s>=q[4]+(q[2]-q[0])*.0062+.6;
// the switches of the district in the order they fall: [second, x, z]
const relays=Z=>{const l=[];for(const q of Z)for(let x=-378;x<420;x+=84)for(let z=-378;z<460;z+=84)if(inR(q,x,z))l.push([q[4]+order(q,x,z),x,z]);return l.sort((a,b)=>a[0]-b[0])};
const soft=()=>{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(.18,'rgba(255,255,255,.55)');r.addColorStop(.5,'rgba(255,255,255,.13)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,64,64);return new THREE.CanvasTexture(c)};
// From far away the real lamps are not lit (only the nearest few cast light). For the one look at the whole harbour each of them gets its glow and a pool on the
// ground, and loses it with its district. When all is dark other lights come out: cars, torches, the lamps that have a battery, the fire at the substation.
function glow(Z){const l=LAMPS.filter(a=>Z.some(q=>inR(q,a.x,a.z))||a.z>236&&a.z<750&&Math.abs(a.x)<430),of=l.map(a=>Z.findIndex(q=>inR(q,a.x,a.z))),tx=soft(),o={map:tx,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,fog:false,toneMapped:true},grp=new THREE.Group(),D=new THREE.Object3D(),flat=new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),N=l.length,C=new THREE.Color();
  const pools=(n,c)=>{const m=new THREE.InstancedMesh(flat,new THREE.MeshBasicMaterial({...o,color:c}),n);m.frustumCulled=false;for(let i=0;i<n;i++)m.setColorAt(i,C.setRGB(0,0,0));grp.add(m);return m},dots=(n,size)=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(n*3),3));g.setAttribute('color',new THREE.BufferAttribute(new Float32Array(n*3),3));const m=new THREE.Points(g,new THREE.PointsMaterial({...o,vertexColors:true,size,sizeAttenuation:true}));m.material.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <logdepthbuf_vertex>','#include <logdepthbuf_vertex>\n gl_PointSize*=smoothstep(38.,120.,-mvPosition.z);')};/* near ones have a real lamp */m.frustumCulled=false;grp.add(m);return m};
  const lay=(m,i,x,z,sx,sz,yaw,r,g,b)=>{D.position.set(x,Math.max(.32,groundAt(x,z)+.2),z);D.rotation.set(0,yaw,0);D.scale.set(sx,1,sz);D.updateMatrix();m.setMatrixAt(i,D.matrix);m.setColorAt(i,C.setRGB(r,g,b))},dot=(m,i,x,y,z,r,g,b)=>{m.geometry.attributes.position.setXYZ(i,x,y,z);m.geometry.attributes.color.setXYZ(i,r,g,b)},dirty=m=>{if(m.isPoints)m.geometry.attributes.position.needsUpdate=m.geometry.attributes.color.needsUpdate=true;else m.instanceMatrix.needsUpdate=m.instanceColor.needsUpdate=true};
  const P=pools(N,new THREE.Color(1.1,.68,.33)),Q=dots(N,8);l.forEach((a,i)=>{lay(P,i,a.x,a.z,22,22,0,1,1,1);dot(Q,i,a.x,a.y,a.z,1.9,1.35,.8)});
  // second set: [kind, x, z, ...]. Cars turn their lights on or were driving; men come out with torches; a few doors have a lamp with a battery
  const R=k=>{const v=Math.sin(k*78.233)*43758.5453;return v-Math.floor(v)},cars=[[-300,415,7],[-120,417,-9],[46,415,8],[150,417,-7],[262,415,6],[-30,331,9],[210,331,-8]],men=[[-205,452],[-196,500],[-330,470],[20,424],[72,426],[163,470],[172,520],[178,560],[110,398],[-70,424],[238,420],[310,470]],lamps=[[-60,402],[36,405],[118,392],[206,404],[-240,408],[-352,402],[300,402]],M=cars.length*2+men.length+lamps.length,P2=pools(cars.length+men.length+lamps.length,new THREE.Color(1,1,1)),Q2=dots(M,6);
  const fires=[[260,110,30,.30],[120,46,14,.7],[46,22,9,1.5]].map(([w,h,y,k])=>{const f=new THREE.Sprite(new THREE.SpriteMaterial({...o,color:new THREE.Color(0,0,0),depthTest:true/* the glow stands behind the houses, never on them */}));f.scale.set(w,h,1);f.position.set(385,y,-52);f.kk=k;grp.add(f);return f});
  let lit=true;const draw=s=>{let ch=false;l.forEach((a,i)=>{const z=of[i];if(z<0)return;const q=Z[z],k=1-gone(q,s,a.x,a.z);if(a.gk===k)return;a.gk=k;ch=true;C.setRGB(k,k,k);P.setColorAt(i,C);Q.geometry.attributes.color.setXYZ(i,1.9*k,1.35*k,.8*k)});if(ch){P.instanceColor.needsUpdate=true;Q.geometry.attributes.color.needsUpdate=true}
    const t=G.time;let n=0,d=0;cars.forEach(([x,z,v],i)=>{const on=s>9+R(i+3)*1.5||Math.abs(v)>8.5?1:0,X=x+v*Math.max(0,s-3),e=Math.sign(v);lay(P2,n++,X+e*13,z,26,9,0,1.0*on,.95*on,.8*on);for(const w of[-.7,.7])dot(Q2,d++,X+e*2.2,1.1,z+w,1.7*on,1.6*on,1.35*on)});
    men.forEach(([x,z],i)=>{const on=s>9.2+R(i+9)*2.2?1:0,a=t*(.7+R(i))+i*2,X=x+Math.sin(t*.23+i)*2.5,w=Math.sin(a)*1.1+i,f=on*(.7+.3*Math.sin(t*9+i));lay(P2,n++,X+Math.cos(w)*4,z+Math.sin(w)*3,7,5,0,.7*f,.74*f,.74*f);dot(Q2,d++,X,1.3,z,1.0*f,1.1*f,1.15*f)});
    lamps.forEach(([x,z],i)=>{const on=s>8.6+i*.21?1:0;lay(P2,n++,x,z,12,9,0,.16*on,.42*on,.30*on);dot(Q2,d++,x,3.1,z,.45*on,1.25*on,.9*on)});dirty(P2);dirty(Q2);
    const f=s>.2?(.8+.12*Math.sin(t*11)+.08*Math.sin(t*23.7))*Math.min(1,s*1.4):0;for(const q of fires)q.material.color.setRGB(.62*f*q.kk,.25*f*q.kk,.065*f*q.kk)};
  G.scene.add(grp);draw(-9);
  return{draw,end(){for(const a of l)delete a.gk;G.scene.remove(grp);tx.dispose();flat.dispose();grp.traverse(m=>{m.material?.dispose?.();if(m.isPoints)m.geometry.dispose();m.dispose?.()})}}}
export function initPower(){let gl=null,rel=[];let on=null,run=false,s=0,cutLamps=[],dark=0;
  const L=(id=on)=>ZONES[id]||[],S={get zone(){return on},get dark(){return dark},
    off:(x,z)=>!!on&&L().some(q=>inR(q,x,z)&&gone(q,s,x,z)===1),
    cut(id){if(on===id)return;set(id,0);rel=relays(L());run=true;G.state.flags['power_'+id]=true;G.bus.emit('power',id,false)},
    show(id){if(!gl&&ZONES[id]){gl=glow(ZONES[id]);if(on===id)gl.draw(s)}},hide(){gl?.end();gl=null},
    get level(){return on?Math.min(1,s/END):0}};
  const paint=()=>{const Z=L();for(let i=0;i<5;i++){const q=Z[i];if(q)U.dk.value[i].set(q[0],q[1],q[2],q[3]);U.dkS.value[i]=q?s-q[4]:-9}U.dkK.value=on?1:0};
  const set=(id,t)=>{lamps(true);on=id;s=t;paint();if(id)lamps()};
  const lamps=back=>{if(back){for(const l of cutLamps)l.off=false;cutLamps=[];for(const l of G.search?.lights||[])if(l.powerCut){l.force=undefined;l.powerCut=false}return}
    for(const l of LAMPS)if(!l.off&&!l.own/* on a generator */&&S.off(l.x,l.z)){l.off=true;cutLamps.push(l)}
    for(const l of G.search?.lights||[])if(!l.powerCut&&!/^boat/.test(l.id)&&S.off(l.p.x,l.p.z)){l.force=0;l.powerCut=true}};
  let t=0;S.update=dt=>{const f=G.focus,here=on&&f&&!G.inside?(S.off(f.x,f.z)?1:.4)*L().filter(q=>all(q,s)).length/L().length:0;dark+=(here-dark)*Math.min(1,dt*2.2);
    if(run){const s0=s;s+=dt;paint();gl?.draw(s);let hit=0;for(const[a,x,z]of rel)if(a>s0&&a<=s){hit++;const p={x,y:5,z};G.audio?.play('mech_bolt',{pos:p,vol:1,rate:.36+fr(x*.031+z*.017)*.16,dist:120});if(hit<3)G.audio?.play('impact_metal',{vol:.13,rate:.32+fr(x*.013)*.08});S.onRelay?.(x,z)}if(hit)lamps();if(s>=END+6)run=false;return}
    gl?.draw(s);if((t-=dt)>0)return;t=.6;const F=G.state?.flags;if(!F)return;const w=WHEN.find(q=>F[q[1]]&&!F[q[2]]);if((w?.[0]||null)!==on)set(w?.[0]||null,w?END+9:0);else if(on)lamps()};
  G.power=S;return S}
