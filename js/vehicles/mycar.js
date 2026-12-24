// Elias's own car. His keys (0, the telephone, or the keys in the bag) say where it stands. When it is too far away it is waiting
// round the corner: at a kerb out of his sight, never closer than a short walk. A car sign floats over it until he drives.
import * as THREE from 'three';import {G} from '../core/game.js';import * as ST from '../world/streets.js';import {Vehicle,VEH} from './vehicle.js';
const NEAR=95,MIN=48,MAX=95,FAR=170;let sign=0,wait=0,wreck=0;const v0=new THREE.Vector3();
const here=()=>{const D=G.inside?.door;return D?v0.set(D.x,D.y||0,D.z):v0.copy(G.player.ch.pos)};
const rec=()=>G.state.mycar;
export const owns=()=>!!(G.state.flags?.car_key||G.state.done?.length);
const live=()=>{const v=G.mycar?.v;return v&&!v.gone?v:null};
const far=(v,p)=>Math.hypot(v.pos.x-p.x,v.pos.z-p.z);
function put(x,z,yaw){const R=G.state.mycar??={id:'estate'},v=new Vehicle(VEH[R.id]?R.id:'estate',x,z,yaw);v.owned=v.keep=v.mine=true;v.locked=false;if(R.hp&&R.hp<v.max)v.hp=Math.max(R.hp,v.max*.35);G.mycar.v=v;G.mycar.r=R;return v}
// a kerb he cannot see: first at walking distance, then further off
function kerb(p){const T=G.traffic,ok=(x,z)=>Math.hypot(x-p.x,z-p.z)>MIN*.85&&(G.inside||T.hidden(x,z))&&!G.vehicles.some(o=>!o.gone&&Math.hypot(o.pos.x-x,o.pos.z-z)<6);const free=(ST.kerbNear?.(p.x,p.z,FAR)||[]).map(q=>({...q,d:Math.hypot(q.x-p.x,q.z-p.z)})).filter(q=>q.d>MIN&&ok(q.x,q.z)).sort((a,b)=>Math.max(0,a.d-MAX)-Math.max(0,b.d-MAX)||Math.random()-.5);if(free[0])return free[0];
  for(const[a,b]of[[MIN,MAX],[MIN,MAX],[MAX*.8,FAR],[FAR*.7,FAR*1.6]]){const s=T.spot(p.x,p.z,a,b,ok);if(s)return s}return null}
const step=(m)=>`${Math.round(m/10)*10} m`;
export function call(){const U=G.ui,p=here(),pl=G.player;if(G.cine||pl.dead)return;if(!owns())return U.toast('You have no car yet');if(pl.vehicle?.mine)return U.toast('You are sitting in it');
  if(G.time<wreck)return U.toast('Tomas is still putting it back together');G.audio.play('key_turn',{vol:.6});sign=1e9;
  let v=live();if(v?.dead||v&&v.wet){if(far(v,p)<60)return U.toast('That is a wreck now. Call again further away');v.remove();v=null;rec().hp=0}
  if(v&&far(v,p)<NEAR)return U.toast(`Your car is where you left it, ${step(far(v,p))} away`);
  if((G.heat?.lvl||0)>1)return v?U.toast(`Your car is ${step(far(v,p))} away, and they are looking for you`):U.toast('Lose them first');
  const s=kerb(p);if(!s)return U.toast(v?`Your car is ${step(far(v,p))} away`:'There is no street near enough here');
  if(v)v.remove();v=put(s.x,s.z,s.yaw);save();U.toast(`Your car is parked nearby, ${step(far(v,p))} away`)}
function save(){const v=live(),R=G.state.mycar;if(v&&R){R.x=+v.pos.x.toFixed(1);R.z=+v.pos.z.toFixed(1);R.yaw=+(v.yaw||0).toFixed(2);R.hp=Math.round(v.hp)}}
// where the sign hangs: null while he drives, in films, and indoors
export function mark(){const v=live();if(!v||sign<=0||G.inside||G.player.vehicle||v.dead)return null;const d=far(v,G.player.ch.pos);return d<4?null:{x:v.pos.x,y:v.obj.position.y+1.95,z:v.pos.z,d}}
export function initMycar(){G.mycar={v:null,call,mark,owns};G.bus.on('vehDead',v=>{if(v?.mine){wreck=G.time+150;sign=0}});G.bus.on('exited',v=>{if(v?.mine){sign=1e9;save()}});
}
export function updateMycar(dt){const I=G.input;if(!G.started||!I)return;if(I.hit.has('car')&&!G.ui.modal&&!G.ui.layer){I.hit.delete('car');call()}
  if((wait-=dt)>0)return;wait=1.5;if(!owns())return;const pl=G.player,R=G.state.mycar;let v=live();if(v&&G.mycar.r!==R&&pl.vehicle!==v){v.remove();v=null}G.mycar.r=R;if(!G.inv?.has?.('carkey'))G.inv?.add?.('carkey',1,{quiet:true});
  if(v){if(pl.vehicle===v)save();return}if(G.cine||G.inside||pl.dead||G.time<wreck)return;const p=pl.ch.pos;
  // it comes back into the world where he left it, or somewhere near home at the start
  if(R?.x!==undefined){if(Math.hypot(R.x-p.x,R.z-p.z)<190&&(G.traffic.hidden(R.x,R.z)||G.time<8)){for(const o of[...G.vehicles])if(!o.keep&&o!==pl.vehicle&&Math.hypot(o.pos.x-R.x,o.pos.z-R.z)<4.5)o.remove();put(R.x,R.z,R.yaw);sign=1e9}}
  else if(!G.runner.m&&!(G.heat?.lvl>0)){const h=ST.HOME_KERB,s=h&&Math.hypot(h.x-p.x,h.z-p.z)<190?(G.traffic.hidden(h.x,h.z)?h:null):kerb(p);if(s){put(s.x,s.z,s.yaw);save();sign=1e9}}}
