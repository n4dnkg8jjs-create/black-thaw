// The chase by car. One car follows and asks him to stop; when he does not, they work together: one presses from behind, one draws level, one gets in front.
// They ram one at a time, never all at once. Whoever keeps it up long enough meets a street shut ahead of him: cars across the road, a strip of spikes, men behind the bonnets.
// The shut street always has a gap, and is far enough ahead to be seen in time. Called from vehicles/driver.js (steer), actors/ai.js (gunner) and law.js (tick).
import * as THREE from 'three';
import {G} from '../core/game.js';import {GR} from '../core/physics.js';import {clamp,rand,wrapPi,pick,lerp} from '../core/util.js';import * as L from '../world/layout.js';import {inst} from '../core/assets.js';
import {Vehicle} from '../vehicles/vehicle.js';import {nearestRoad,NODES,route} from '../world/roads.js';import {cast,muzzleLight} from '../combat/guns.js';import {W} from './state.js';import {want,kick} from '../combat/carfire.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),hy=Math.hypot;
const C={list:[],aT:0,ramT:0,ram:null,t:0,cool:0,blocks:[],n:0,stats:{ram:0,hit:0,block:0,spiked:0,shots:0}};
const units=()=>G.spawner?.units||[],on=v=>!v.dead&&!v.gone&&v.driver?.chase===G.player&&v.occ[0]&&!v.occ[0].dead;
const DIFF=()=>({easy:1.35,normal:1,hard:.8}[G.settings.difficulty]||1);
// which way he is really going, and how fast
const way=c=>{const h=hy(c.lv.x,c.lv.z);if(h>4)return{x:c.lv.x/h,z:c.lv.z/h,h};const f=c.fwd(),l=hy(f.x,f.z)||1;return{x:f.x/l,z:f.z/l,h}};
// who does what: re-dealt a little more than once a second, by distance; the first stays behind him whatever happens
function assign(){const c=G.player.vehicle;C.list=c?units().filter(on).sort((a,b)=>a.pos.distanceToSquared(c.pos)-b.pos.distanceToSquared(c.pos)):[];const lv=G.heat.lvl,hot=W.force>=1||lv>=3;let side=0;
  C.list.forEach((v,i)=>{const d=v.driver;if(!hot){d.role=i?'second':'tail';return}if(v.d.turret||v.d.track){d.role='press';return}
    const r=i===0?'press':i===1?(C.list.length>2?'side':'front'):i===2?'front':'second';if(d.role!==r){d.role=r;d.rSide=0}if(!d.rSide){const w=way(c),l=(v.pos.x-c.pos.x)*w.z-(v.pos.z-c.pos.z)*w.x;d.rSide=side?-side:l>=0?1:-1}if(r==='side'||r==='front')side=d.rSide})}
// where this car wants to be right now. +side is to his left
const R={tx:0,tz:0,sp:0};
export function steer(D,dt){const v=D.v,c=G.player.vehicle;if(!c||c.d.heli||c.d.boat)return null;const p=v.pos,q=c.pos,w=way(c),h=w.h,hl=c.d.s[2],hw=c.d.s[0],ml=v.d.s[2],mw=v.d.s[0],dx=q.x-p.x,dz=q.z-p.z,d=hy(dx,dz),ahead=-(dx*w.x+dz*w.z),lat=-(dx*w.z-dz*w.x),lv=G.heat.lvl,role=D.role||'tail',big=v.d.mass>4000;
  let sp=h,to=0,off=0,lead=clamp(d*.03,.15,.7),hit=false;const gap=-ahead-hl-ml;/* metres between his tail and my nose */
  if(role==='tail'||role==='second'){to=-(hl+ml+(role==='tail'?6+h*.28:15+h*.4));off=role==='second'?2.2*(D.rSide||1):0;sp=h+(-ahead+to)*.55}
  else if(role==='press'){to=-(hl+ml+2.2+h*.12);sp=h+(-ahead+to)*.75;hit=C.ram===v}
  else if(role==='side'){const s=D.rSide||1;to=-.6;off=s*(hw+mw+(C.ram===v?-.5:1.05));sp=h+(to-ahead)*.55;hit=C.ram===v}
  else{const s=D.rSide||1,past=ahead>hl+ml+2.5;to=past?hl+ml+6.5:hl+ml+4;off=past?0:s*(hw+mw+1.1);sp=past?Math.max(3,h*.72-(ahead-to)*.25):h+(to-ahead)*.5;hit=past}
  if(hit&&role==='press'){/* into the corner of his tail, not square into the boot: that turns him */const s=D.pit||(D.pit=lat>=0?1:-1);to=-hl*.55;off=s*(gap>1.5?hw*.95:hw*.2);sp=h+clamp(3.2+gap*.5,3.2,8)}else if(!hit)D.pit=0;
  const slow=h<3;if(slow&&role!=='tail'&&role!=='second'){/* he stands: they close him in, front and back */const k=C.list.indexOf(v);to=k===1?hl+ml+1.2:-(hl+ml+1.4);off=k===1?(D.rSide||1)*1.2:k>1?(k%2?1:-1)*2.4:0;sp=clamp(hy(q.x+w.x*to-p.x,q.z+w.z*to-p.z)*.8-1,0,9)}
  const X=w.x*to+w.z*off,Z=w.z*to-w.x*off;R.tx=q.x+c.lv.x*lead+X;R.tz=q.z+c.lv.z*lead+Z;/* far away: straight for him; close behind the wanted spot he looks further up the road, or he would turn on it */
  const f=v.fwd(),a=(R.tx-p.x)*f.x+(R.tz-p.z)*f.z,need=5+Math.abs(v.spd)*.45;if(!slow&&a<need){const k=need-a;R.tx+=w.x*k;R.tz+=w.z*k}
  R.sp=clamp(sp,slow?0:4,big?17:h+(d>45?13:9));if(!big)R.sp=Math.min(R.sp,lv>=3?41:36);
  {/* no faster into the corner than the snow lets him round it */const A=Math.abs(wrapPi(Math.atan2(R.tx-p.x,R.tz-p.z)-Math.atan2(f.x,f.z))),L_=hy(R.tx-p.x,R.tz-p.z);if(A>.22&&L_>5)R.sp=Math.min(R.sp,Math.max(6.5,Math.sqrt(9.2*(v.grip||.66)*Math.max(6,L_/(2*Math.sin(Math.min(1.57,A)))))))}
  D.tgt=hit||role==='side'||role==='front'&&ahead>-hl-ml-3?c:null;
  // a parked or stopped car in the way: past it, on the side with more room
  const o=D.by;if(o&&o!==c&&o.d&&D.clear<9+v.spd*.9&&!(o.lv.x*f.x+o.lv.z*f.z>v.spd*.7)){const ox=o.pos.x-p.x,oz=o.pos.z-p.z,l=ox*f.z-oz*f.x;if(!D.dod||D.dodO!==o){D.dodO=o;D.dod=l>0?-1:1}const m=o.d.s[0]+mw+1.0,g=o.fwd(),br=Math.abs(g.x*f.z-g.z*f.x)>.6?o.d.s[2]-o.d.s[0]:0,k=D.dod*(m+br);R.tx=o.pos.x+f.z*k+f.x*3;R.tz=o.pos.z-f.x*k+f.z*3;R.sp=Math.min(R.sp,17);R.dodge=true}else{D.dod=0;R.dodge=false}
  return R}
// ---- the officer beside the driver ----
const g0=V(),g1=V();
export function gunner(v,dt,dd){const pl=G.player,c=pl.vehicle,n=v.occ[1];if(!c||!n||n.dead||v.d.armor){return}if(n.cg)n.cg.on=false;if(dd>46||W.force<1&&G.heat.lvl<3)return;const o=v.seatWorld(1,g0)||g0;if(o!==g0)g0.copy(o);g0.y+=.95;const f=v.fwd(),dx=c.pos.x-g0.x,dz=c.pos.z-g0.z,l=hy(dx,dz)||1,fr=(dx*f.x+dz*f.z)/l,sd=(dx*f.z-dz*f.x)/l;/* +: left. he sits on the right and cannot shoot across the driver or straight back */
  if(fr<-.35||sd>.62){v.pt=Math.max(v.pt||0,.5);return}if(n.gun){g1.set(dx/l,(c.pos.y+c.d.y-g0.y)/l,dz/l);want(n,true,g1,n.gun)}if(v.see===0)return;v.pt=(v.pt??1.2)-dt;if(v.pt>0)return;
  if(!(v.br>0)){v.br=2+(Math.random()*3|0);v.tyre=G.heat.lvl>=3&&dd<20&&Math.random()<.28}v.br--;v.pt=v.br>0?rand(.2,.34):rand(1.5,2.9)*DIFF();
  const w=v.r_??=V();w.set(-f.z,0,f.x);g0.addScaledVector(w,.42);const T=c.pos,lead=l/300,ty=v.tyre?T.y+c.r:T.y+c.d.y+.35;g1.set(T.x+c.lv.x*lead,ty,T.z+c.lv.z*lead);if(v.tyre){const k=c.wh?.[fr>0&&(c.fwd().x*f.x+c.fwd().z*f.z)>0?2+(sd>0?0:1):0];if(k){k.getWorldPosition(g1)}}
  g1.sub(g0).normalize();const a=(.022+Math.min(.05,(Math.abs(v.spd)+c.lv.length())*.0011))*DIFF();g1.x+=rand(-1,1)*a;g1.y+=rand(-1,1)*a*.55;g1.z+=rand(-1,1)*a;g1.normalize();const m=g0.clone().addScaledVector(g1,.75);C.stats.shots++;if(n.cg?.w>.6&&n.gun?.obj?.visible){m.copy(n.gun.muzzleP());kick(n)}
  G.audio.shot(n.gun?.def.snd||'shot_pistol',m);muzzleLight(m,26);G.fx.flash?.(m,g1,.5);const hit=cast(m,g1.clone(),85,n,11,false,2);G.fx.tracer(m,hit?V(hit.x,hit.y,hit.z):m.clone().addScaledVector(g1,70))}
// ---- a street shut ahead ----
let spikeG=null,spikeM=null;const strip=()=>{if(!spikeG){const P=[],box=(x,y,z,a,b,c)=>{const g=new THREE.BoxGeometry(a,b,c);g.translate(x,y,z);P.push(g)};const n=15,W_=6.2;for(let i=0;i<n;i++){const x=-W_/2+(i+.5)*W_/n;const g=new THREE.BoxGeometry(.05,.022,.56);g.rotateY(i%2?.72:-.72);g.translate(x,.03,0);P.push(g);for(const z of[-.19,.02,.2]){const c=new THREE.ConeGeometry(.017,.085,4,1,true);c.rotateX((i%2?1:-1)*.22);c.translate(x+(z*(i%2?.8:-.8)),.08,z);P.push(c)}}box(-W_/2-.1,.05,0,.2,.1,.5);box(W_/2+.1,.05,0,.2,.1,.5);
    let nv=0;const all=P.map(g=>g.index?g.toNonIndexed():g);for(const g of all)nv+=g.attributes.position.count;const p=new Float32Array(nv*3),m=new Float32Array(nv*3);let k=0;for(const g of all){p.set(g.attributes.position.array,k);m.set(g.attributes.normal.array,k);k+=g.attributes.position.array.length;g.dispose()}spikeG=new THREE.BufferGeometry();spikeG.setAttribute('position',new THREE.BufferAttribute(p,3));spikeG.setAttribute('normal',new THREE.BufferAttribute(m,3));spikeM=new THREE.MeshStandardMaterial({color:0x3b3a37,metalness:.75,roughness:.48})}
  const o=new THREE.Mesh(spikeG,spikeM);o.receiveShadow=true;return o};
// the middle of the block he will drive through after the next crossing, 85 to 200 m ahead
function ahead(c,ok){const p=c.pos,w=way(c),s=nearestRoad(p.x,p.z);if(!s||s.d>9)return null;const sg=s.dx*w.x+s.dz*w.z;if(Math.abs(sg)<.75)return null;let way_=[NODES[sg>0?s.b:s.a]];const goal=G.waypoint;if(goal){const r=route(p.x,p.z,goal.x,goal.z);if(r.length>1&&hy(r[0][0]-way_[0].x,r[0][1]-way_[0].z)<4)for(let i=1;i<Math.min(4,r.length);i++){const n=NODES.find(n=>hy(n.x-r[i][0],n.z-r[i][1])<4);if(!n)break;way_.push(n)}}
  // otherwise straight on for as long as the street goes straight on
  let prev={x:p.x,z:p.z};if(way_.length<4){let a=way_.at(-1),b=way_.length>1?way_.at(-2):prev;for(let k=way_.length;k<5;k++){const l=hy(a.x-b.x,a.z-b.z)||1,ux=(a.x-b.x)/l,uz=(a.z-b.z)/l;let n=null;for(const e of a.e){const m=NODES[e.n],L_=hy(m.x-a.x,m.z-a.z);if(((m.x-a.x)*ux+(m.z-a.z)*uz)/L_>.93)n=m}if(!n)break;way_.push(n);b=a;a=n}}
  let dist=0,a=prev;for(let i=0;i<way_.length;i++){const n=way_[i],l=hy(n.x-a.x,n.z-a.z);if(i&&n.city&&a.city&&l>60){const x=(a.x+n.x)/2,z=(a.z+n.z)/2,D=dist+l/2,air=hy(x-p.x,z-p.z);if(D>105&&D<330&&air>88&&Math.abs(x)<425&&Math.abs(z)<425){const q={x,z,dx:(n.x-a.x)/l,dz:(n.z-a.z)/l,D,air};if(!ok||ok(q))return q}}dist+=l;a=n}return null}
const clearAt=(q)=>{for(const n of ['BECK'])if(L[n]&&hy(L[n].x-q.x,L[n].z-q.z)<60)return false;if(G.life?.checks?.some?.(k=>hy(k.x-q.x,k.z-q.z)<45))return false;for(const v of G.vehicles){const d=hy(v.pos.x-q.x,v.pos.z-q.z);if(d<17&&(v.keep||v.owned||v.unit||v===G.player.vehicle))return false;if(d<17&&!v.parked&&q.air<168&&!G.traffic.hidden(v.pos.x,v.pos.z))return false}return!G.npcs.some(n=>n.keep&&hy(n.ch.pos.x-q.x,n.ch.pos.z-q.z)<16)};
export function block(q,lv=G.heat.lvl){const S=G.spawner,f={x:q.dx,z:q.dz},r={x:-f.z,z:f.x}/* his right */,at=(u,v)=>({x:q.x+f.x*u+r.x*v,z:q.z+f.z*u+r.z*v}),y0=Math.atan2(f.x,f.z),B={x:q.x,z:q.z,f,r,cars:[],men:[],obj:[],col:[],t:G.time,strip:null,passed:0};
  for(const v of[...G.vehicles])if(!v.keep&&!v.unit&&v!==G.player.vehicle&&hy(v.pos.x-q.x,v.pos.z-q.z)<(v.parked?13:17))v.remove();
  const open=Math.random()<.5?1:-1,car=(u,v,yw)=>{const s=at(u,v),c=new Vehicle('patrol',s.x,s.z,yw);c.siren=true;c.rb_=B;c.guard=true;B.cars.push(c);return c};
  // the first one leaves half the street open, with the spikes across the open half; with more men the second car closes it and only the kerb is left
  car(0,-open*3.35,y0+Math.PI/2+open*.42);if(lv>=3)car(3.4,open*2.5,y0-Math.PI/2+open*.38);
  const put=(id,u,v,yaw,h)=>{const s=at(u,v),o=inst('prop_'+id),y=L.groundAt(s.x,s.z);if(!o.children.length&&!o.isMesh)return;o.position.set(s.x,y,s.z);o.rotation.y=yaw;G.scene.add(o);B.obj.push(o);B.col.push(G.phys.box(s.x,y+h[1],s.z,h[0],h[1],h[2],yaw,{mat:'metal'}))};
  if(lv<3)put('barrier',.6,open*5.4,y0+Math.PI/2,[1,.4,.28]);
  const sv=lv>=3?-open*3.2:open*2.2,sp=at(-19,sv),o=strip();o.position.set(sp.x,L.groundAt(sp.x,sp.z)+.005,sp.z);o.rotation.y=y0;G.scene.add(o);B.obj.push(o);B.strip={x:sp.x,z:sp.z,hw:3.2};
  const men=lv>=4?4:lv>=3?3:2,sw=[[2.6,-open*4.6],[2.8,-open*1.9],[6,open*3.8],[6.2,open*1.4]];for(let i=0;i<men;i++){const s=at(...sw[i]),k=lv>=4&&i%2?'trooper':'police',n=S.make(k,{x:s.x,y:L.groundAt(s.x,s.z),z:s.z},{state:'life'});n.heatUnit=true;n.hostile=true;n.myCar=B.cars[Math.min(B.cars.length-1,i>1?1:0)];n.o.leash=9;n.home?.set?.(s.x,L.groundAt(s.x,s.z),s.z);n.ch.yaw=y0+Math.PI;n.last=G.player.vehicle.pos.clone();n.lastT=G.time;n.state='combat';n.roles?.();n.react=rand(.6,1.4);n.cover={x:s.x,z:s.z,low:true};n.ct=rand(9,16);n.alert=1;n.post_=B;B.men.push(n)}
  C.blocks.push(B);C.stats.block++;G.audio.play('radio_on',{vol:.3});G.bus.emit('roadblock',B);return B}
function drop(B){for(const o of B.obj)G.scene.remove(o);for(const c of B.col)G.phys.drop(c);B.obj.length=B.col.length=0;for(const v of B.cars)if(v!==G.player.vehicle&&!v.gone){v.guard=false;v.siren=false;v.remove()}for(const n of B.men)if(!n.dead&&!n.gone&&!n.vehicle){n.remove()}B.gone=true}
// a car over the strip loses the tyres that cross it
function spikes(B,dt){const s=B.strip;if(!s||G.time<(B.sT||0))return;for(const v of G.vehicles){if(v.d.track||v.d.heli||v.unit||v.guard||!v.wh||hy(v.pos.x-s.x,v.pos.z-s.z)>9||hy(v.lv.x,v.lv.z)<1.5)continue;for(let k=0;k<4;k++){const w=v.wh[k];if(!w||v.flat[k])continue;w.getWorldPosition(g0);const X=g0.x-s.x,Z=g0.z-s.z,a=X*B.f.x+Z*B.f.z,b=X*B.r.x+Z*B.r.z,st=Math.max(.45,hy(v.lv.x,v.lv.z)*dt*.6);if(Math.abs(b)<s.hw&&Math.abs(a)<st&&g0.y-v.pos.y<v.r*1.6){v.pop?.(k,g0);C.stats.spiked++;if(v===G.player.vehicle)G.shake?.(.16)}}}}
export function tick(dt){const pl=G.player,c=pl?.vehicle,H=G.heat;for(let i=C.blocks.length;i--;){const B=C.blocks[i];spikes(B,dt);const P=c?c.pos:pl.ch.pos,X=P.x-B.x,Z=P.z-B.z,d=hy(X,Z),a=X*B.f.x+Z*B.f.z;if(a>9&&!B.passed){B.passed=G.time;/* he is through: those with a car give chase */const v=B.cars.find(v=>!v.dead&&hy(v.lv.x,v.lv.z)<.5);C.cool=Math.max(C.cool,G.time+38)}const old=G.time-B.t;if((B.passed&&G.time-B.passed>7||old>45||H.lvl<1)&&(d>150||d>55&&G.traffic.hidden(B.x,B.z))||d>330){drop(B);C.blocks.splice(i,1);C.cool=Math.max(C.cool,G.time+30)}}
  if(!c||pl.dead||G.inside||H.lvl<1||c.d.heli||c.d.boat){C.t=Math.max(0,C.t-dt*2);C.ram=null;return}
  if((C.aT-=dt)<0){C.aT=1.3;assign()}const h=hy(c.lv.x,c.lv.z),seen=C.list.some(v=>v.see);if(seen&&h>6)C.t+=dt;else if(G.time-W.contactT>10)C.t=Math.max(0,C.t-dt*.5);
  // out of their sight a wanted car is still seen: a man on a corner, a post at a crossing. Now and then one of them calls it in, for about a minute; another car, or a quiet lane, ends that
  if(!seen&&H.lvl>=2&&W.desc?.cv===c&&H.lost>3&&H.lost<(H.lvl>=3?75:50)&&h>5){const s=nearestRoad(c.pos.x,c.pos.z),n=s&&[NODES[s.a],NODES[s.b]].find(n=>hy(n.x-c.pos.x,n.z-c.pos.z)<13);if(n&&n!==C.node){C.node=n;if(G.time>(C.tipN||0)&&Math.random()<(H.lvl>=3?.7:.5)){C.tipN=G.time+7;W.tipT=G.time;W.place.copy(c.pos);W.known.r=12;W.dir={x:c.lv.x/h,z:c.lv.z/h};H.last.copy(c.pos);H.lost=Math.min(H.lost,8);for(const v of units())if(!v.see){v.to=null;v.gT=0;v.empty=false}G.bus.emit('tip',c.pos)}}else if(!n)C.node=null}
  // one ram at a time, with a pause he can use
  if(C.ram){const v=C.ram,d=v.pos.distanceTo(c.pos);if(d<6.2&&C.px!==undefined&&hy(c.lv.x-C.px,c.lv.z-C.pz)>1)C.hitN=1;if(!on(v)||G.time>C.ramE||d>32){if(C.hitN)C.stats.hit++;C.ram=null;C.ramT=G.time+rand(3.2,5.5)*DIFF()*(H.lvl>=4?.7:1)}}
  else if(seen&&h>7&&(W.force>=2||H.lvl>=3)&&C.t>9&&G.time>C.ramT){const l=C.list.filter(v=>(v.driver.role==='press'||v.driver.role==='side')&&v.see&&v.pos.distanceTo(c.pos)<17);if(l.length){C.ram=pick(l);C.ram.driver.pit=0;C.ramE=G.time+2.6;C.hitN=0;C.stats.ram++}}
  C.px=c.lv.x;C.pz=c.lv.z;
  // the street ahead is shut: after a good while, not again at once, and never in a mission that forbids it
  if(H.lvl>=2&&C.t>(H.lvl>=4?24:H.lvl>=3?36:58)&&h>9&&!C.blocks.length&&G.time>C.cool&&!G.noDispatch&&!G.rules?.noBlock&&W.force>=1&&G.spawner?.on&&!W.q){C.cool=G.time+1.2;/* out of his sight, or so far down the street that nobody can tell when they came */const q=ahead(c,q=>(q.air>168||G.traffic.hidden(q.x,q.z)&&G.traffic.hidden(q.x-q.dx*20,q.z-q.dz*20))&&clearAt(q));if(q)block(q)}}
export const clear=()=>{for(const B of C.blocks)drop(B);C.blocks.length=0;C.t=0;C.cool=0;C.ram=null;C.list.length=0};
G.pursuit={C,steer,gunner,tick,block,clear,ahead};
