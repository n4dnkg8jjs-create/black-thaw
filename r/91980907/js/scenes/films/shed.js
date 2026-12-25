// m01. Twelve seconds inside Jonas's shed: two frozen cups, then what else the room says.
// The real room is used when the player stands in it (markers cups, coat, stove, back). Without it a small one is built.
import {film} from '../film.js';import {G,V,THREE,W,PI,mood,hi,dressed,view,fresh,on,look,mesh,always} from './acts.js';import {people} from './kit.js';import {boards,cup,spoon,hungCoat,stuff,lantern} from './small.js';import {markerPos} from '../../world/interior.js';
const iron=()=>new THREE.MeshStandardMaterial({color:0x24272a,roughness:.62,metalness:.6});
export function own(F){boards(F,{id:'shed',w:3.4,d:3.0,h:2.35,gap:[-.03,.87,2.03]});const wood=stuff('wood',1.4,{roughness:.9,color:0x9a8c78}),put=(g,x,y,z,r=0,m=wood)=>F.put(mesh(g,m),x,W(0,y,0).y,z,r);
  // the small table, four legs and a rail
  put(new THREE.BoxGeometry(.74,.03,.52),0,.665,-.56);for(const x of[-.32,.32])for(const z of[-.21,.21])put(new THREE.BoxGeometry(.045,.65,.045),x,.325,-.56+z);for(const z of[-.21,.21])put(new THREE.BoxGeometry(.60,.07,.022),0,.612,-.56+z);
  const a=cup(0xd9d5c8,.7),b=cup(0x5d7480,.7),s=spoon();F.put(a,-.13,W(0,.68,0).y,-.50);F.put(b,.13,W(0,.68,0).y,-.58,1.9);F.put(s,.13,W(0,.763,0).y,-.58,.5);
  const l=lantern(.8);F.put(l,-.27,W(0,.68,0).y,-.70,.6);F.shine(0xffb060,.35,-.27,W(0,.775,0).y,-.70,{a:.55});const L=F.light(-.27,W(0,.80,0).y,-.70,0xffa24e,2.2,4.5);always(F,(d,t)=>{L.i=2.2*(.80+.12*Math.sin(t*9.1)*Math.sin(t*2.7)+.08*Math.sin(t*17+1))});
  // the bunk under the wall
  put(new THREE.BoxGeometry(.72,.05,1.8),-1.28,.42,.30);put(new THREE.BoxGeometry(.66,.10,1.74),-1.28,.495,.30,0,stuff('wool',2,{color:0x5b5f57}));for(const z of[-.52,1.12])put(new THREE.BoxGeometry(.70,.40,.05),-1.28,.20,z);
  // the stove, door shut, no light in it
  const I=iron();put(new THREE.CylinderGeometry(.19,.20,.56,22),1.32,.40,-1.05,0,I);put(new THREE.CylinderGeometry(.215,.215,.03,22),1.32,.695,-1.05,0,I);put(new THREE.CylinderGeometry(.055,.055,1.68,14),1.32,1.55,-1.05,0,I);put(new THREE.BoxGeometry(.17,.15,.03),1.18,.42,-.90,-PI/4,I);for(const q of[-1,1])put(new THREE.BoxGeometry(.05,.13,.30),1.32+q*.11,.065,-1.05,0,I);
  // coat on its hook
  const c=hungCoat(0x2d3a45,3);F.put(c,-.55,W(0,1.72,0).y,-1.44);
  // back door in the right wall, open a hand; snow over the step
  const dz=.42;for(const q of[-1,1])put(new THREE.BoxGeometry(.05,2.02,.07),1.665,1.01,dz+q*.44);put(new THREE.BoxGeometry(.05,.08,.95),1.665,2.05,dz);put(new THREE.PlaneGeometry(9,3.2),4.2,1.55,dz,-PI/2,new THREE.MeshBasicMaterial({color:0x5f7690}));put(new THREE.BoxGeometry(2.6,.30,9),3.02,-.11,dz,0,new THREE.MeshStandardMaterial({color:0xdfe8f2,roughness:.95,emissive:0x5a6b80}));
  const h=new THREE.Group();for(let i=0;i<5;i++){const m=mesh(new THREE.BoxGeometry(.03,1.97,.158),wood);m.position.set(0,.985,.08+i*.162);h.add(m)}for(const y of[.35,1.6]){const m=mesh(new THREE.BoxGeometry(.028,.10,.78),wood);m.position.set(-.028,y,.40);h.add(m)}h.rotation.y=.72;F.put(h,1.70,W(0,.02,0).y,dz-.41);
  const g=new THREE.PlaneGeometry(.75,.80,24,20).rotateX(-PI/2),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),k=Math.max(0,(x+.375)/.75),e=1-Math.min(1,Math.abs(z-.06)/.36)**2;p.setY(i,.055*k*k*e+.004*Math.sin(x*31+z*17)*k*k-.008)}g.computeVertexNormals();put(g,1.31,0,dz+.12,0,new THREE.MeshStandardMaterial({color:0xdfe8f2,roughness:.95}));
  return{cups:W(0,.70,-.56),coat:W(-.55,1.30,-1.40),stove:W(1.32,.55,-1.05),back:W(1.62,1.0,dz),el:W(-.42,0,.55)}}
function real(F){const id='in_net_shed',P={};for(const k of['cups','coat','stove','back','bunk']){const p=markerPos(id,k);if(!p)return null;P[k]=V(p.x,Y(p),p.z)}const top=G.phys?.ray?.(P.cups.clone().add(V(0,1.7,0)),V(0,-1,0),1.7,1);const c=P.cups;P.cy=c.y;c.y=top?top.y+.03:c.y+.78;P.coat.y+=1.3;P.stove.y+=.5;P.back.y+=1.0;
  const m=V();for(const k of['cups','coat','stove','back','bunk'])m.add(P[k]);m.multiplyScalar(.2);P.mid=m;const d=m.clone().sub(c).setY(0).normalize();P.el=c.clone().addScaledVector(d,1.15).setY(P.cy);F.S=G.inside;return P}
const Y=p=>p.y??W(0,0,0).y;
// look at a thing from the middle of the room
const at=(F,t,d,h,fov,m)=>{const c=(m||W(-.1,0,.35)).clone(),q=t.clone().sub(c).setY(0).normalize(),p=t.clone().addScaledVector(q,-d);p.y=t.y+h;const e=p.clone().addScaledVector(q,.10);view(F,p,t,fov,e,t,fov-1.5,3,.3)};
export default film('shed',{stages:{shed:{load:()=>people('player'),show(F,D){const P=D.P=(G.inside?.id==='in_net_shed'&&real(F))||own(F);
      const c=P.cups,e=D.e=dressed(F,P.el.x,P.el.y,P.el.z,Math.atan2(c.x-P.el.x,c.z-P.el.z));hi(e);if(!P.mid)F.light(.6,W(0,1.9,0).y,.9,0x9db4d8,2.4,6);const q=P.mid?P.mid.clone().setY(c.y+1.1):W(1.35,1.75,.9);F.key(q,c,0xb9cdf0,14,{angle:.5,r:6,soft:3})}}},
  shots:{cups:{stage:'shed',len:14,lines:[4.6,10.4],tail:1.1,enter(F){fresh(F);const D=F.D,P=D.P,c=P.cups;look(D.e,c);const d=P.el.clone().sub(c).setY(0).normalize(),r=V(d.z,0,-d.x);
        view(F,c.clone().addScaledVector(d,.42).addScaledVector(r,.58).add(V(0,.32,0)),c,30,c.clone().addScaledVector(d,.24).addScaledVector(r,.38).add(V(0,.17,0)),c.clone().add(V(0,.01,0)),23,5.4,.25)},
    marks:F=>[[4.3,()=>{const{e,P}=F.D;on(F,e,P.coat,{side:1,d:.85,deg:22,kc:0xb9cdf0,ki:4,look:0});look(e,P.coat)}],[6.6,()=>at(F,F.D.P.coat,1.35,.05,36,F.D.P.mid)],[8.1,()=>{at(F,F.D.P.stove,1.75,.45,40,F.D.P.mid)}],[9.5,()=>{at(F,F.D.P.back.clone().add(V(0,-.35,0)),2.0,.75,50,F.D.P.mid);look(F.D.e,F.D.P.back)}],[11.9,()=>{const{e,P}=F.D;on(F,e,P.back,{side:-1,d:.9,deg:26,kc:0xb9cdf0,ki:4,look:0});mood(e,'sad')}]]}}});
