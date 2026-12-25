// Everything that is thrown: grenades, smoke, fire bottles, bottles, coins. Hold T to aim (the arc shows where it lands), let go to throw; a short press throws at once.
// Mixed into Player (Throwing) and used by the police for their own grenades: G.throwItem(src,id,from,velocity).
import * as THREE from 'three';
import {G} from '../core/game.js';import {inst} from '../core/assets.js';import {WEAPONS} from '../../data/weapons.js';import {GR,mask} from '../core/physics.js';import {clamp,lerp,rand,smooth} from '../core/util.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),GRAV=9.81,live=G.grenades=[],STEP=1/40;
// ---- in the air and on the ground ----
export function throwItem(src,id,p,vel,o={}){const D=WEAPONS[id];if(!D)return null;const m=inst(D.model),R=G.phys.R;m.traverse(q=>{if(q.isMesh)q.castShadow=true});G.scene.add(m);const long=D.fire||D.bottle,sm=D.coin;
  const e=G.phys.body(m,R.RigidBodyDesc.dynamic().setTranslation(p.x,p.y,p.z).setLinvel(vel.x,vel.y,vel.z).setAngvel({x:rand(-9,9),y:rand(-4,4),z:rand(-9,9)}).setAngularDamping(sm?.4:1.1).setLinearDamping(.05).setCcdEnabled(true),[R.ColliderDesc.capsule(sm?.004:long?.07:.02,sm?.012:.034).setMass(sm?.03:.45).setRestitution(sm?.45:.36).setFriction(sm?.35:.7).setCollisionGroups(mask(GR.PROP,GR.WORLD|GR.VEH|GR.PROP))],{mat:sm?'metal':'metal'});
  const q={id,e,D,src,m,t:0,pos:m.position,fuse:o.fuse??D.fuse??99,enemy:src!==G.player,lp:p.clone(),n:0,warn:0};live.push(q);if(D.fire)q.wick=G.lights.add({x:p.x,y:p.y,z:p.z,c:0xff9a40,i:14,r:7,fire:1});G.bus.emit('thrown',q);return q}
const gone=(q,i)=>{if(q.wick)G.lights.remove(q.wick);G.phys.remove(q.e);G.scene.remove(q.m);live.splice(i,1)};
const shards=(p,c=0x5a7a58)=>{G.audio.play('glass_break',{pos:p,vol:.9});G.fx.burst(p,14,{sp:3.2,spread:1,life:.7,s0:.02,s1:.012,c,k:1,g:10})};
export function updateThrow(dt){for(let i=live.length;i--;){const q=live[i],b=q.e.b,p=q.m.position,D=q.D;q.t+=dt;q.fuse-=dt;const v=b.linvel(),sp=Math.hypot(v.x,v.y,v.z),hit=q.lv!==undefined&&q.lv-sp>Math.max(1.1,q.lv*.25)&&q.t>.05;q.lv=sp;
    // bottles stop at people
    let man=null;if((D.fire||D.bottle||D.coin)&&sp>3&&!q.done){const d=V().subVectors(p,q.lp),l=d.length();if(l>.001){d.divideScalar(l);for(const n of G.npcs){if(n===q.src||n.gone||n.ch.isMelted||n.carried||!n.ch.sv)continue;const h=n.ch.ray(q.lp,d,l+.12);if(h){man={n,h,d};break}}}}q.lp.copy(p);
    if(q.wick){q.wick.x=p.x;q.wick.y=p.y+.1;q.wick.z=p.z;if(Math.random()<dt*50)G.fx.p(p.x,p.y+.1,p.z,rand(-.2,.2),.6,rand(-.2,.2),.35,.09,.02,0xffa040,1,2)}
    if(D.smoke&&q.t>.5&&q.fuse>0&&Math.random()<dt*20)G.fx.p(p.x,p.y+.05,p.z,rand(-.4,.4),.8,rand(-.4,.4),1.4,.08,.6,0xbcc2c8,.4,0);
    if(D.fire){if(man||hit||q.t>6){shards(p);G.fx.fire(p.clone().setY(p.y+.05),2.6*(G.perk?.('powder')?1.25:1),10);if(man){man.n.ignite?.(q.src)||G.fire?.ignite?.(man.n,q.src);man.n.hurt(18,man.h,man.d,q.src,1,'fire')}G.bus.emit('noise',p.clone(),45,q.src);gone(q,i);continue}}
    else if(D.bottle){if(man||hit&&(q.n>0||q.lv>=0)){shards(p,D.glass||0x6a8a68);if(man){man.n.hurt(man.h.zone==='head'?26:12,man.h,man.d,q.src,2,man.n.hitV===3?{kind:'fist',dist:3,heavy:true,point:V(man.h.x,man.h.y,man.h.z)}:'fist');man.n.stagger?.(1.2)}G.bus.emit('noise',p.clone(),20,q.src,{kind:'distract'});gone(q,i);continue}}
    else if(D.coin){if(man&&!q.done){q.done=1;b.setLinvel({x:v.x*-.2,y:1,z:v.z*-.2},true)}else if(hit){G.audio.play('shell_drop',{pos:p,vol:1,rate:.8});if(!q.rang){q.rang=1;G.bus.emit('noise',p.clone(),15,q.src,{kind:'distract'})}}if(q.t>12){gone(q,i);continue}}
    else{if(hit)G.audio.play('impact_metal',{pos:p,vol:.45,rate:1.25});
      // people see it lying there and run, or throw themselves down
      if(!D.smoke&&(q.warn-=dt)<0&&q.t>.35){q.warn=.25;for(const n of G.npcs){if(n.dead||n.gone)continue;const d=n.ch.pos.distanceTo(p);if(d<9)n.danger?n.danger(p,8,Math.max(0,q.fuse),q.src):n.dodgeBlast?.(p)}if(!q.told){q.told=1;G.bus.emit('grenade',q)}}
      if(q.fuse<=0){if(D.smoke){G.audio.play('steam',{pos:p,vol:.8});G.fx.smoke(p.clone());G.bus.emit('noise',p.clone(),20,q.src);const n=q.m;gone(q,i);continue}G.fx.explode(p.clone(),7*(q.src===G.player&&G.perk?.('powder')?1.2:1),D.dmg,q.src);G.bus.emit('noise',p.clone(),110,q.src);gone(q,i);continue}}
    if(p.y<(G.inside?-96:-40))gone(q,i)}}
// ---- the arc: a dotted line, the bounce, and a ring where it comes to rest ----
let arc=null;
const makeArc=()=>{const n=64,g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(n*3),3).setUsage(THREE.DynamicDrawUsage));g.setAttribute('a',new THREE.BufferAttribute(new Float32Array(n),1).setUsage(THREE.DynamicDrawUsage));const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{c:{value:new THREE.Color(0xff7a2a)},h:{value:innerHeight}},vertexShader:'attribute float a;varying float v;uniform float h;void main(){v=a;vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=clamp(h*.055/max(.6,-p.z),5.,13.)*max(1.,h/900.);}',fragmentShader:'uniform vec3 c;varying float v;void main(){float d=length(gl_PointCoord-.5);if(d>.5)discard;gl_FragColor=vec4(mix(c*1.7,vec3(.03),smoothstep(.27,.36,d)),v*smoothstep(.5,.44,d));}'});
  const pts=new THREE.Points(g,m);pts.frustumCulled=false;pts.renderOrder=7;const ring=new THREE.Mesh(new THREE.RingGeometry(.86,1,40),new THREE.MeshBasicMaterial({color:0xff7a2a,transparent:true,opacity:.85,depthWrite:false,side:THREE.DoubleSide}));ring.renderOrder=7;G.scene.add(pts,ring);arc={n,g,m,pts,ring}};
export function hideArc(){if(arc)arc.pts.visible=arc.ring.visible=false}
function showArc(p0,v0,D,fuse){arc||makeArc();const A=arc.g.attributes,P=A.position.array,W=A.a.array,p=p0.clone(),v=v0.clone(),d=V(),n0=V(0,1,0);let k=0,b=0,t=0,rest=null;const stop=D.fire||D.bottle,tm=stop?4:Math.min(3.4,D.coin?3:fuse),man=n=>0;P[0]=p.x;P[1]=p.y;P[2]=p.z;W[k++]=0;
  for(let s=0;s<140&&t<tm&&k<arc.n;s++){t+=STEP;v.y-=GRAV*STEP;d.copy(v).multiplyScalar(STEP);const l=d.length();if(l<.004){rest=p.clone();break}d.divideScalar(l);const h=G.phys.ray(p,d,l+.035,GR.WORLD|GR.VEH|GR.PROP);
    if(h){p.set(h.x+h.n.x*.036,h.y+h.n.y*.036,h.z+h.n.z*.036);n0.set(h.n.x,h.n.y,h.n.z);b++;if(stop){rest=p.clone();break}const vn=v.dot(n0),f=.36;v.addScaledVector(n0,-vn*(1+f));const m=1-(b>1?.42:.3);v.x*=m;v.z*=m;if(v.length()<1.1&&h.n.y>.6){rest=p.clone();break}}else p.addScaledVector(d,l);
    if(s%2===0){P[k*3]=p.x;P[k*3+1]=p.y;P[k*3+2]=p.z;W[k]=clamp(k/5,0,1)*(b?.4:.95)*(1-k/arc.n*.4);k++}}
  arc.g.setDrawRange(0,k);A.position.needsUpdate=A.a.needsUpdate=true;arc.m.uniforms.h.value=innerHeight;arc.pts.visible=true;rest??=p.clone();const r=D.coin||D.bottle?.35:D.fire?2.4:D.smoke?2.2:1;arc.ring.visible=true;arc.ring.position.copy(rest).addScaledVector(n0,.02);arc.ring.scale.setScalar(r);arc.ring.quaternion.setFromUnitVectors(V(0,0,1),n0)}
export const initThrow=()=>{G.throwItem=throwItem;G.guns&&(G.guns.throwItem=throwItem)};
const NAME=id=>WEAPONS[id]?.name||id;
export const Throwing={
  // where it leaves the hand and how fast. Under the arm when he sits low or looks down
  throwFrom(){const ch=this.ch,d=this.aimDir(),D=WEAPONS[this.thr],under=this.crouching&&!this.peek||this.cp<-.5,s=(this.lamp?-1:1),r=V(-Math.cos(this.cy),0,Math.sin(this.cy)),k=(D.coin?1.1:D.bottle?1.05:1)*(G.stats?Math.min(1.25,.94+.03*G.stats.get('strength')):1);const p=V(ch.pos.x,ch.pos.y+(under?.95:1.72),ch.pos.z).addScaledVector(r,.22).addScaledVector(d.clone().setY(0).normalize(),.35);
    const sp=(under?9:16)*k,v=d.clone().multiplyScalar(sp);v.y+=under?2.2:3.1;v.x+=ch.vel.x*.7;v.z+=ch.vel.z*.7;const e=V(ch.pos.x,ch.pos.y+1.2,ch.pos.z);if(!G.phys.clear(e,p,GR.WORLD|GR.VEH))p.copy(e);return{p,v,under}},
  nextThrow(d=1){const l=Object.keys(this.throwables).filter(k=>this.throwables[k]>0&&WEAPONS[k]);if(!l.length){this.thr=null;return}const i=l.indexOf(this.thr);this.thr=l[(i+d+l.length)%l.length];G.bus.emit('inventory');return this.thr},
  // another thing in the hand while he is still holding on: the wheel, two fingers, or the reload key
  otherThrow(d){this.nextThrow(d);if(this.thr)this.why(NAME(this.thr))},
  // returns true while the hands are taken up by it
  throwTick(dt,I,busy){const ch=this.ch,ok=!busy&&!this.climb&&!this.swim&&!(this.rolling>0)&&!this.kk&&!this.carrying&&!(this.gearT>0);if(I.hit.has('throw')&&!this.lobT){if(!(this.throwables[this.thr]>0))this.nextThrow();if(!this.thr){this.why('Nothing to throw');return false}this.thB=this.now}
    if(this.thB!=null&&!this.lobT){if(this.now-this.thB>.4)this.thB=null;else if(ok||this.isSoft()&&!this.kk&&!this.climb&&!this.swim){this.thB=null;this.lobT=.001;this.lobK=false;this.cook=null;this.cancelReload();this.lobUp=!I.down.has('throw')}}
    // a pull of the trigger while the arm is still busy is kept for the gun
    if(I.hit.has('fire')&&this.cur&&!this.cur.def.melee&&(this.lobT?this.lobT<.16:this.now<(this.lobE||0)))this.trg=this.held=G.rt??G.time;
    if(!this.lobT)return this.now<(this.lobE||0);if(!ok&&!this.isSoft()){this.lobEnd();return false}const D=WEAPONS[this.thr];if(!D||!(this.throwables[this.thr]>0)){this.lobEnd();return false}this.lobT+=dt;const held=I.down.has('throw'),show=this.lobT>.16;
    if(I.wheel&&!this.lobK){this.otherThrow(Math.sign(I.wheel));this.cook=null}
    // the pin comes out when he pulls the trigger while still holding on: cooking it is his own risk
    if(show){if(ch.has('throw_ready')&&!this.thP){this.thP=true;ch.pose('throw_ready',{fade:.14,loop:true})}if(!this.hObj||this.hId!==this.thr)this.showHand(this.thr);if(D.fuse&&!D.smoke&&I.hit.has('fire')&&this.cook==null){this.cook=D.fuse;G.audio.play('gun_cock',{pos:ch.pos,vol:.7,rate:1.5});this.why('Fuse is burning')}
      if(I.hit.has('fire')&&(!D.fuse||D.smoke)){this.release();return true}
      if(I.hit.has('aim')&&this.cook==null){this.lobEnd();this.why('Put away');return true}const a=this.throwFrom();showArc(a.p,a.v,D,this.cook??D.fuse??3)}
    if(this.cook!=null){this.cook-=dt;if((this.tick_=(this.tick_||0)-dt)<0){this.tick_=clamp(this.cook*.22,.08,.5);G.audio.play('ui_click',{vol:.5,rate:1.6})}if(this.cook<=0){const p=ch.bone('hand_r',V());this.throwables[this.thr]--;this.lobEnd();G.fx.explode(p,7,D.dmg,this);return true}}
    if(!held){this.release();return true}return true},
  release(){const ch=this.ch,id=this.thr,a=this.throwFrom(),fuse=this.cook,over=ch.has('throw_over'),c=a.under&&ch.has('throw_under')?'throw_under':over?'throw_over':'OverhandThrow',at=over?(a.under?.36:.33)/1.5:.26,rate=over?1.5:1.6;this.throwables[id]--;hideArc();this.lobT=0;this.cook=null;this.thP=false;this.lobE=this.now+at+.22;this.setBusy(at+.12);ch.yaw=this.cy;ch.pose(c,{fade:.07,rate});G.audio.play('melee_swing',{pos:ch.pos});if(!this.hObj)this.showHand(id);
    this.kq.push({t:at,keep:1,f:()=>{this.hideHand();if(this.dead)return;const b=this.throwFrom();throwItem(this,id,b.p,b.v,fuse!=null?{fuse:Math.max(.05,fuse-at)}:{});if(!(this.throwables[id]>0))this.nextThrow();G.bus.emit('inventory')}});G.bus.emit('inventory')},
  lobEnd(){if(this.thP)this.ch.stop(.15);this.lobT=0;this.cook=null;this.thP=false;hideArc();this.hideHand()},
  showHand(id){this.hideHand();const D=WEAPONS[id];if(!D)return;const m=inst(D.model);m.traverse(o=>{if(o.isMesh)o.castShadow=true});this.hId=id;this.hObj=m;const h=this.ch.b.hand_r;m.position.set(0,.085,.035);h.add(m);if(this.cur)this.cur.obj.visible=false},
  hideHand(){if(this.hObj){this.hObj.parent?.remove(this.hObj);this.hObj=null;if(this.cur&&!this.vehicle)this.cur.obj.visible=true}}
};
