// Every room that has a back way has a real door for it on the outside of the house, from the start and for good: it can be seen, and it leads in again.
// The place is the one wayOut() in rooms.js finds (behind or beside the house, on ground from which the street can be reached). Worked out one door at a
// time while the player is near, drawn only within SEE metres.
import {G} from '../core/game.js';import {facade,backDoor} from './buildings.js';import {PLANS} from './roomplans.js';
const PI=Math.PI,NEAR=85,SEE=55,list=[],KIND=['yard','kitchen','service'];let H=null,t=0,cur=0;
// which back ways a room has: every shop that stands in the street has one, for the others the plan says so
const has=new Map();
export function exitsOf(D){if(D.st)return['back'];if(!has.has(D.tpl)){const s=String(PLANS[D.tpl]?.src||PLANS[D.tpl]||'');has.set(D.tpl,[/\bback\(k|exit\('back'/.test(s)&&'back',/\bhatch\(k|exit\('cellar'/.test(s)&&'cellar'].filter(Boolean))}return has.get(D.tpl)}
const sideOf=a=>{const x=Math.round(Math.sin(a)),z=Math.round(Math.cos(a));return z>0?0:z<0?1:x>0?2:3};
function make(D,kind){const w=H.wayOut(D,kind);if(!w||w.roof||w.yaw==null)return;const r=H.wayBack(D,w,w.yaw,kind);if(!r)return;const b=D.b,s=sideOf(w.yaw),f=facade(b,s),m=f.len/2-1.15;let u=s<2?(w.x-f.ox)*f.nz:-(w.z-f.oz)*f.nx;if(!Number.isFinite(u)||Math.abs(u)>f.len/2+2.4)return;u=Math.max(-m,Math.min(m,u));
  r.dx=f.ox+u*f.nz+f.nx*.2;r.dz=f.oz-u*f.nx+f.nz*.2;list.push({r,b,s,u,kind:KIND[Math.abs(Math.round(w.x*7+w.z*3))%3],x:r.dx,z:r.dz,g:null})}
/** h: {doors, wayOut, wayBack} of rooms.js */
export function initBackDoors(h){H=h;G.backDoors=list}
export function updateBackDoors(dt){if(!H||!G.nav||(t-=dt)>0)return;t=.12;const p=G.player.ch.pos;if(p.y<-20)return;
  // one room at a time: the way to the street is searched for
  const n=H.doors.length;for(let i=0;i<40&&n;i++){const D=H.doors[cur=(cur+1)%n];if(D.bk||D.main||D.own||D.shut||!D.b)continue;if(Math.hypot(D.x-p.x,D.z-p.z)>NEAR)continue;D.bk=true;try{for(const k of exitsOf(D))make(D,k)}catch(e){console.error('back door of',D.id,e)}break}
  for(const q of list){const d=Math.hypot(q.x-p.x,q.z-p.z);if(!q.g&&d<SEE){try{q.g=backDoor(q.b,q.s,q.u,q.kind);q.g.name='backdoor';G.scene.add(q.g)}catch(e){console.error(e);q.g={off:1}}}else if(q.g&&!q.g.off&&d>SEE+15){G.scene.remove(q.g);q.g.traverse(o=>o.geometry?.dispose());q.g=null}else if(q.g&&!q.g.off)q.g.visible=!G.inside}}
