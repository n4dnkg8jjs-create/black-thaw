// How light it is somewhere in a mission building, and the switches: a room can be made dark, on the screen as well as for the eyes of the guards.
// The rooms' baked light is dimmed by the shader (ROOMU.dk in js/world/roomkit.js), the live lamps are switched off with `off`.
import {G} from '../../core/game.js';import {ROOMU} from '../../world/roomkit.js';import {clamp} from '../../core/util.js';
export function initLight(site){const I=G.inside,k=I?.kit||I?.lit,R=k?.rooms||[],lb=(k?.lb||[]).filter(l=>l.i>0),off=new Set(),W=[1.06,1.3,.9];
  const at=(x,z)=>k?.roomAt?k.roomAt(x,z):-1,idx=id=>typeof id==='number'?id:R.findIndex(r=>r.o?.id===id),name=(x,z)=>R[at(x,z)]?.o?.id||null;
  const day=()=>clamp(ROOMU.day.value.g*1.1,0,1);
  const paint=()=>{const l=[...off].slice(0,6);ROOMU.dk.value.forEach((v,i)=>{const r=R[l[i]];r?v.set(r.wx0-.07,r.wz0-.07,r.wx1+.07,r.wz1+.07):v.set(1,1,0,0)});for(const q of I?.lamps||[]){const a=at(q.x,q.z);if(off.has(a)){q.off=true;q.dk=1}else if(q.dk){q.off=false;q.dk=0}}};
  // 0 black, 1 fully lit. A window counts by day; light falls in through open doors a little (never fully dark beside a lit corridor)
  const level=(x,y,z)=>{if(!R.length)return I?.dark?.5:.8;const a=at(x,z),r=R[a],o=r?.o||{};let s=0;const lit=!off.has(a);if(lit){for(const l of lb)if(l.room===a){const d=Math.hypot(l.x-x,l.y-y-1,l.z-z);s+=l.i*Math.max(0,1-d/(l.r*1.05))**1.5*W[0]}s=s*.62+(o.amb??k.amb??.3)*.3}else s=.05;
    if(o.sun!==0){let w=0;for(const q of k.ops)if(q.kind==='win'){const p=k.P(q.x,0,q.z);if(at(p[0],p[2]+(q.z>=k.D-.3?-.5:q.z<=.3?.5:0))===a||q.ax==='z'&&(at(p[0]+.5,p[2])===a||at(p[0]-.5,p[2])===a)){w=Math.max(w,1-Math.hypot(p[0]-x,p[2]-z)/9)}}s+=Math.max(0,w)*day()*.8}return clamp(s,.03,1)};
  const set=(id,on)=>{const i=idx(id);if(i<0||on===!off.has(i))return false;on?off.delete(i):off.add(i);paint();return true};
  return{level,set,at,name,idx,isOff:id=>off.has(idx(id)),rooms:R,room:id=>R[idx(id)],dark:()=>[...off].map(i=>R[i]?.o?.id),clear(){off.clear();paint()},paint}}
