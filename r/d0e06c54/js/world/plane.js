// The two transports on the airfield: high wing, two engines, a ramp at the back. The nose looks along +z. Nothing of them exists until somebody asks for it.
import * as THREE from 'three';
import {G} from '../core/game.js';import {Kit} from './kit.js';import {At} from './harbour.js';import {printQuad} from './print.js';import {groundAt} from './layout.js';import * as L from './layout.js';
const PI=Math.PI,cl=(v,a,b)=>Math.max(a,Math.min(b,v));
// a wing: the same profile at the root and at the tip, smooth in between. a,b = [x,y,z of the leading edge, chord, thickness]
function wing(a,b,{up=false}={}){const N=16,P=[],I=[],pt=(q,t)=>{const u=t*2,back=u>1,k=back?2-u:u,c=Math.pow(k,1.6),h=(2.97*Math.sqrt(c)-1.26*c-3.516*c*c+2.843*c*c*c-1.036*c*c*c*c)*.5*(back?-.55:1);return up?[q[0]+h*q[4]*2,q[1],q[2]-c*q[3]]:[q[0],q[1]+h*q[4]*2,q[2]-c*q[3]]};
  for(const q of[a,b])for(let i=0;i<=N;i++)P.push(...pt(q,i/N));for(let i=0;i<N;i++){const s=i,t=i+1,u=i+N+1,v=i+N+2;I.push(s,u,t,t,u,v)}const c=P.length/3;P.push(b[0],b[1],b[2]-b[3]*.4);for(let i=0;i<N;i++)I.push(N+1+i,c,N+2+i);
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(P.flatMap((_,i)=>i%3?[]:[P[i+2]/3,(P[i]+P[i+1])/3]),2));g.setIndex(I);
  // the outside is where the middle of the profile is not
  const m=[(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2-(a[3]+b[3])*.2],A=new THREE.Vector3(...P.slice(9,12)),B=new THREE.Vector3(...P.slice((N+4)*3,(N+4)*3+3)),C=new THREE.Vector3(...P.slice(12,15)),n=B.clone().sub(A).cross(C.clone().sub(A));if(n.dot(A.sub(new THREE.Vector3(up?m[0]:A.x,up?A.y:m[1],A.z)))<0)for(let i=0;i<I.length;i+=3){const t=I[i];I[i]=I[i+1];I[i+1]=t}g.setIndex(I);g.computeVertexNormals();return g}
// the body: round sections, the tail lifts from behind the wheels on
const SEC=[[-11.4,.10],[-11.1,.32],[-10,.62],[-8,1.02],[-6,1.30],[-4,1.40],[0,1.42],[5.6,1.42],[7.2,1.38],[8.6,1.22],[9.8,.94],[10.7,.58],[11.2,.24],[11.3,.02]];
const lift=z=>z<-4?Math.pow((-4-z)/7.4,1.5)*1.35:z>7?-Math.pow((z-7)/4.3,2)*.28:0;
function body(){const g=new THREE.LatheGeometry(SEC.map(([z,r])=>new THREE.Vector2(r,z)),22);g.rotateX(PI/2);g.scale(1,1.06,1);const p=g.attributes.position;for(let i=0;i<p.count;i++)p.setY(i,p.getY(i)+2.32+lift(p.getZ(i)));g.computeVertexNormals();return g}
const I4=new THREE.Matrix4(),IDN=()=>I4.clone();
function build(K,F,no,burnt){const v=new At(0,0,0);K.at(0,0);F.at(0,0);const c=burnt?0x1b1a19:0x7d8a93,lo=burnt?0x141312:0x9aa5ab,w=burnt?0x100f0f:0x6c7982;K.paint(c);F.paint(c);
  K.geo('white',body(),IDN());K.paint(w);
  for(const s of[-1,1]){K.geo('white',wing([s*1.0,3.78,2.6,3.5,.40],[s*13.6,4.10,1.35,1.75,.17]),IDN());K.geo('white',wing([s*.3,4.0,-8.4,2.1,.20],[s*4.6,4.14,-9.1,1.15,.10]),IDN());
    // flaps and ailerons: a dark line where they meet the wing
    F.paint(0x2a2f33);for(const[a,b]of[[1.6,6.6],[7.2,12.4]]){const y=t=>3.80+.32*(t-1)/12.6;F.rod('white',[s*a,y(a)+.035,-.18+.018*a],[s*b,y(b)+.02,-.10+.026*b],.018,4)}
    // engine
    K.paint(c);const e=new THREE.LatheGeometry([[-2.2,.16],[-1.6,.42],[-.4,.60],[1.0,.62],[1.7,.55],[2.0,.40],[2.05,.02]].map(([z,r])=>new THREE.Vector2(r,z)),16);e.rotateX(PI/2);e.scale(1,1.12,1);K.geo('white',e,new THREE.Matrix4().makeTranslation(s*4.35,3.45,2.7));F.paint(0x17181a);v.box(F,'dark',s*4.35,2.98,4.42,.5,.22,.12,3,'');v.cyl(F,'iron',s*4.35-s*.52,3.3,1.6,.13,.16,.7,9,{axis:[s*-.5,0,-1]});
    // main wheels under a pod at the side of the body
    K.paint(lo);const p=new THREE.SphereGeometry(1,14,9);p.scale(.46,.52,2.1);K.geo('white',p,new THREE.Matrix4().makeTranslation(s*1.42,1.28,.2));for(const z of[-.62,.92]){v.rod(F,'gmetal',[s*1.55,1.15,z],[s*1.6,.46,z],.07,6);const t=new THREE.CylinderGeometry(.46,.46,.28,18);t.rotateZ(PI/2);K.geo('rubber',t,new THREE.Matrix4().makeTranslation(s*1.66,.46,z));const h=new THREE.CylinderGeometry(.2,.2,.3,10);h.rotateZ(PI/2);F.geo('zinc',h,new THREE.Matrix4().makeTranslation(s*1.66,.46,z))}
    // windows, door, number
    F.paint(null);for(let q=0;q<7;q++)if(q!==5)v.box(F,'dgl',s*1.405,2.72,6-q*1.35,.03,.34,.27,1,'');F.paint(0x3b444a);const D=(y0,y1,z0,z1)=>{for(const z of[z0,z1])v.rod(F,'white',[s*1.43,y0,z],[s*1.40,y1,z],.014,4);for(const y of[y0,y1])v.rod(F,'white',[s*1.415,y,z0],[s*1.415,y,z1],.014,4)};D(1.55,3.05,7.0,7.95);F.paint(null);
    if(!burnt){printQuad(F,'jay',s*1.36,3.0,-3.6,.95,.95,[s,0],{key:'print',off:.09});printQuad(F,'n:'+no,s*.16,6.2,-9.75,.9,.9,[s,0],{key:'print',off:.03});printQuad(F,'jay',s*8.6,4.28,.6,1,1,[0,1],{key:'print',off:-90})}
    // light at the tip
    F.box(s<0?'redL':'lamp',s*13.62,4.1,1.0,.12,.08,.2)}
  K.paint(c);K.geo('white',wing([0,3.4,-7.4,3.4,.24],[0,8.0,-9.7,1.5,.13],{up:true}),IDN());K.geo('white',wing([0,3.5,-5.2,3.2,.16],[0,4.6,-7.6,1.2,.08],{up:true}),IDN());
  // cockpit panes in two rows
  F.paint(null);for(const[a,y,z,W]of[[0,3.16,9.03,.74],[-.70,3.10,8.72,.62],[.70,3.10,8.72,.62]]){const g=new THREE.PlaneGeometry(W,.46);F.geo('dgl',g,new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(-.62,a*.95,0,'YXZ')).setPosition(a*.98,y+.05,z+.13))}for(const s of[-1,1])v.box(F,'dgl',s*1.245,2.96,8.1,.03,.42,.62,1,'');
  v.rod(F,'gmetal',[0,1.3,8.6],[0,.4,8.8],.07,6);for(const s of[-1,1]){const t=new THREE.CylinderGeometry(.34,.34,.18,16);t.rotateZ(PI/2);K.geo('rubber',t,new THREE.Matrix4().makeTranslation(s*.17,.34,8.8))}
  // ramp seam, aerial, beacon
  F.paint(0x2f363b);v.box(F,'white',0,1.48,-6.2,1.7,.02,.04,3,'');v.rod(F,'white',[0,3.85,5],[0,4.35,4.6],.02,4);F.paint(null);F.box('redL',0,4.06,-1.2,.14,.12,.14);
  if(!burnt){v.blob(F,'snowg',0,3.83,3.6,.8,.07,2.4,no,12);for(const s of[-1,1])v.blob(F,'snowg',s*8.4,4.06,.5,4,.05,.7,no+s,12)}}
const blade=()=>{const g=new THREE.BoxGeometry(.24,1.75,.05,1,4,1),p=g.attributes.position;for(let i=0;i<p.count;i++){const y=(p.getY(i)+.875)/1.75,a=.9-.6*y,x=p.getX(i)*(1-.35*Math.abs(y-.5)*2),z=p.getZ(i);p.setXYZ(i,x*Math.cos(a)-z*Math.sin(a),p.getY(i)+1.0,x*Math.sin(a)+z*Math.cos(a))}g.computeVertexNormals();return g};
let PM=null;const mats=()=>PM??={b:new THREE.MeshStandardMaterial({color:0x23272a,roughness:.55,metalness:.3}),t:new THREE.MeshStandardMaterial({color:0xc9a227,roughness:.6}),d:new THREE.MeshBasicMaterial({color:0x4a5258,transparent:true,opacity:0,depthWrite:false,side:THREE.DoubleSide})};
export class Plane{
  constructor(x,z,yaw,{no=1,burnt=false}={}){Object.assign(this,{x,z,yaw,no,burnt,pitch:0,roll:0,y:groundAt(x,z),spin:0,v:0,gone:false,solids:[]});const g=this.g=new THREE.Group();g.name='plane';const K=new Kit('pl'),F=new Kit('pld',{shadow:false});build(K,F,no,burnt);K.group(g);F.group(g);
    const M=mats(),bg=blade();this.props=[-1,1].map(s=>{const p=new THREE.Group();p.position.set(s*4.35,3.45,4.86);for(let i=0;i<4;i++){const m=new THREE.Mesh(bg,M.b);m.rotation.z=i*PI/2+.4;m.castShadow=true;p.add(m)}const h=new THREE.Mesh(new THREE.SphereGeometry(.24,12,8).scale(1,1,1.5),burnt?M.b:M.t);p.add(h);p.disc=new THREE.Mesh(new THREE.CircleGeometry(1.86,28),M.d.clone());p.disc.position.z=.02;p.add(p.disc);p.rotation.z=no+s;g.add(p);return p});
    this.place();G.scene.add(g)}
  place(){this.g.position.set(this.x,this.y,this.z);this.g.rotation.set(this.pitch,this.yaw,this.roll,'YXZ')}
  // a place beside or under it: a across, b along
  at(a,b){const c=Math.cos(this.yaw),s=Math.sin(this.yaw);return{x:this.x+a*c+b*s,z:this.z-a*s+b*c}}
  set(x,z,yaw,o={}){Object.assign(this,{x,z,yaw,y:groundAt(x,z)},o);this.place()}
  update(dt,rev){this.spin+=((rev??0)-this.spin)*Math.min(1,dt*.55);for(const p of this.props){p.rotation.z+=this.spin*dt*26;p.disc.material.opacity=cl(this.spin-.35,0,1)*.32}}
  solid(on){if(on===!!this.solids.length)return;if(!on){for(const c of this.solids)G.phys.drop(c);this.solids=[];return}const B=(a,b,y,w,h,d)=>{const p=this.at(a,b);this.solids.push(G.phys.box(p.x,this.y+y,p.z,w,h,d,this.yaw,{mat:'metal'}))};B(0,3,2.4,1.35,1.4,7.6);B(0,-7,3.1,.9,1.0,2.8);for(const s of[-1,1]){B(s*1.6,.2,.8,.3,.8,1.4);B(s*7.4,1,3.95,6.3,.2,1.3);B(s*4.35,2.8,3.4,.55,.6,2.1)}}
  remove(){if(this.gone)return;this.gone=true;this.solid(false);this.snd?.stop?.(.5);this.g.removeFromParent();this.g.traverse(o=>o.geometry?.dispose())}}
// ---- where they are when no job has them: parked, or what is left of them ----
export const STANDS=[[552,-578,-.35,3],[551,-531,3.35,7]],WRECKS=[[589,-551,1.62,3],[571,-543,1.42,7]];
let S=null;
// flags.planes: 'lamps' both went into the wood, 'one' only the first did and the other burned, 'fire' both burned, 'half' one is burning now
const mode=()=>{const F=G.state?.flags||{},m=F.planes||'';return m+(F.plane_0?'0':'')+(F.plane_1?'1':'')};
export function put(){drop();const F=G.state?.flags||{},m=F.planes,l=STANDS.map(([x,z,y,no],i)=>{if(m==='lamps'||m==='one'&&!i){const w=WRECKS[i],p=new Plane(w[0],w[1],w[2],{no});p.set(w[0],w[1],w[2],i?{pitch:.035,roll:-.06}:{pitch:.16,roll:.10,y:groundAt(w[0],w[1])-.35});return p}return new Plane(x,z,y,{no,burnt:m==='fire'||!!F['plane_'+i]})});for(const p of l)p.solid(true);S={m:mode(),l};return l}
export function burnt(p){const q=new Plane(p.x,p.z,p.yaw,{no:p.no,burnt:true});q.solid(true);p.remove();if(S){const i=S.l.indexOf(p);if(i>=0)S.l[i]=q;S.m=mode()}return q}
export function drop(){if(S)for(const p of S.l)p.remove();S=null}
export function hold(on){busy=on}let busy=false;
export function planeTick(){if(busy)return;const p=G.focus,on=p&&!G.inside&&Math.hypot(p.x-545,p.z+550)<330;if(on&&(!S||S.m!==mode()))put();else if(!on&&S)drop()}
