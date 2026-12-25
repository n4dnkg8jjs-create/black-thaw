// What makes Elias's old estate car his: its own look (veh_mycar), dents and lost parts that stay on it, never locked, and a boot
// that keeps what he puts in. mycar.js says where the car stands; this file only looks after a car that has v.mine set.
import * as THREE from 'three';import {G} from '../core/game.js';
const rec=()=>G.state.mycar??={id:'estate'};
export const lookOf=v=>v.mine&&v.id==='estate'?'mycar':v.id;
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),r2=x=>Math.round(x*100)/100;
/** vehicle.js tells about every dent */
export function scar(v,c,dir,depth,rad,ph){if(!v.mk||v.mk.busy)return;const d=(rec().scar??={}).d??=[];d.push([c.x,c.y,c.z,dir.x,dir.y,dir.z,depth,rad,ph].map(r2));if(d.length>36){let k=0;for(let i=1;i<d.length;i++)if(d[i][6]<d[k][6])k=i;d.splice(k,1)}}
// put the old damage back on without noise or splinters
function wear(v){const s=rec().scar;if(!s)return;const a=G.audio.play,p=G.fx?.p;v.mk.busy=true;G.audio.play=()=>null;if(p)G.fx.p=()=>{};
  try{for(const q of s.d||[])v.dent(V(q[0],q[1],q[2]),V(q[3],q[4],q[5]),q[6],q[7],q[8]);for(const k of s.off||[])v.lose(k);for(const i of s.win||[])v.breakWindow?.(i)}catch(e){G.oops?.(e)}finally{G.audio.play=a;if(p)G.fx.p=p;v.mk.busy=false}}
const STUFF=()=>[{id:'medkit',n:1},{id:'bandage',n:2},{id:'solvent',n:1},{id:'crowbar',n:1}];
/** once a frame while the car is in the world */
export function mine(v,dt){if(!v.mk){const R=rec();if(!R.hp)delete R.scar;else if(R.hp<v.hp)v.hp=Math.max(R.hp,v.max*.35);v.mk={t:0,worn:!R.scar};v.locked=false;v.S[26]=.62;v.dirt=Math.max(v.dirt,.55);v.dirty=true;v.bootDone=true;if(v.sec)v.sec.open=v.sec.keys=true;boot(v)}
  const k=v.mk;if((k.t-=dt)>0)return;k.t=.6;const s=v.sec;if(s){s.open=s.keys=true;s.alarm=0}v.locked=false;if(v.dead)return;
  if(!k.worn){if(v.near<44&&v.dress()){k.worn=true;wear(v)}return}
  const off=Object.keys(v.gone_).filter(n=>v.gone_[n]),win=[0,1,2,3].filter(i=>v.gl&&v.windowGone(i));if(off.length||win.length){const S=rec().scar??={};S.off=off;S.win=win}}
// ---- the boot ----
const back=v=>{const f=v.fwd(),k=v.d.s[2]+.55;return[v.pos.x-f.x*k,v.pos.z-f.z*k]};
function boot(v){const pl=G.player,still=()=>Math.hypot(v.lv.x,v.lv.z)<.5;
  const q={r:1.05,pri:.3,label:'Open the boot',hold:.35,anim:'Interact',get x(){return back(v)[0]},get y(){return pl.ch.pos.y},get z(){return back(v)[1]},off:()=>v.gone||v.dead||!!pl.vehicle||!!pl.carrying||!!G.cine||!!G.inside||!still()||!!G.ui?.lootOpen?.()||Math.abs(v.pos.y-pl.ch.pos.y)>1.6,fn:()=>look(v,false)};
  (G.prompts??=[]).push(q);v.mk.q=q}
export function unmine(v){const i=G.prompts?.indexOf(v.mk?.q);if(i>=0)G.prompts.splice(i,1)}
function look(v,put){if(v.body_)return G.ui?.toast?.('There is somebody in there');const I=G.inv,R=rec(),B=R.boot??=STUFF(),pl=G.player;let again=false;pl.ch.stop?.(.2);v.openBoot(true);
  const name=q=>I.def(q.id).name,own=()=>I.list().filter(q=>q.dropable&&!q.equipped&&q.id!=='carkey'&&!pl.guns[q.id]?.def?.fixed).slice(0,8);
  const rows=()=>put?[...own().map(q=>({id:'in:'+q.id,n:q.n,name:q.name})),{id:'turn',n:1,name:'Take something out'}]:[...B.slice(0,8).map((q,i)=>({id:'out:'+i,n:q.n,name:name(q)})),{id:'turn',n:1,name:'Put something in'}];
  const get=i=>{const q=B[i];if(!q)return;if(!I.add(q.id,q.n,{quiet:true}))return G.ui?.toast?.('No gun for these rounds');const g=pl.guns[q.id];if(g&&q.ammo!==undefined){g.ammo=q.ammo;g.res=q.res}B.splice(i,1);G.bus.emit('inventory')};
  const L={name:put?'Into the boot':'Boot',items:rows(),
    take(id){if(id==='turn'){again=true;return setTimeout(()=>look(v,!put),0)}const[a,b]=[id.slice(0,id.indexOf(':')),id.slice(id.indexOf(':')+1)];if(a==='out')get(+b);else{const g=pl.guns[b],n=g?1:I.count(b),e={id:b,n};if(g){e.ammo=g.ammo;e.res=g.res}if(I.take(b,n)){const o=!g&&B.find(q=>q.id===b);o?o.n+=n:B.push(e)}}L.items=rows()},
    takeAll(){if(!put)while(B.length){const n=B.length;get(0);if(B.length===n)break}},close(){if(L.done)return;L.done=true;if(!again&&!v.gone)v.openBoot(false)}};
  G.bus.emit('loot',L)}
