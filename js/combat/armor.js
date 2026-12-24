// Armour: soft vest, plate carrier, helmet, for the player and for the people of J.A.Y. Every plate covers one side of the body, takes a number of hits and breaks.
import * as THREE from 'three';
import {G} from '../core/game.js';import {clamp,wrapPi} from '../core/util.js';
// level: 1 stops pistol rounds and buckshot, 2 stops rifle rounds as well. sus: how much it stands out on somebody who has no business wearing it
export const ARMOR={
 vest_soft:{name:'Soft vest',slot:'torso',level:1,hp:{chest:70,back:70},slow:.99,sus:.05,weight:2.4,price:900,desc:'Stops pistol rounds and buckshot. Goes under a coat.'},
 carrier:{name:'Plate carrier',slot:'torso',level:2,hp:{chest:150,back:150,side:60},slow:.94,sus:.6,weight:8.5,price:3400,desc:'Steel plates front and back. Stops rifle rounds until a plate cracks. Everybody can see it.'},
 carrier_jay:{name:'J.A.Y. carrier',slot:'torso',level:2,jay:true,hp:{chest:130,back:130,side:60},slow:.95,sus:.8,weight:8,price:0,desc:'Taken from a trooper. Fits their uniform and nobody else.'},
 helmet:{name:'Helmet',slot:'head',level:1,hp:{head:75},slow:.985,sus:.35,weight:1.6,price:700,desc:'Turns a pistol round once or twice.'},
 helmet_jay:{name:'J.A.Y. helmet',slot:'head',level:2,jay:true,hp:{head:90},slow:.985,sus:.6,weight:1.7,price:0,desc:'Taken from a trooper. Fits their uniform and nobody else.'}};
const POWER={pistol:1,shotgun:1,blade:1,fist:0,rifle:2,sniper:3};
const make=id=>{const D=ARMOR[id];return D?{id,hp:{...D.hp}}:null};
// which plate a hit meets. dir = the way the round flies, yaw = where the person faces
const plate=(zone,dir,yaw)=>{if(zone==='head')return'head';if(zone!=='torso'&&zone!=='waist'&&zone!=='neck'||zone==='neck')return null;if(!dir)return'chest';const a=Math.abs(wrapPi(Math.atan2(dir.x,dir.z)-yaw));return a>2.25?'chest':a<.9?'back':'side'};
// what one plate does to one hit
function take(set,zone,dmg,kind,dir,yaw){const z=plate(zone,dir,yaw),slot=z==='head'?'head':'torso',w=z&&set?.[slot];if(!w)return null;const D=ARMOR[w.id],hp=w.hp[z];if(!(hp>0))return null;const max=D.hp[z];
  if(kind==='toxin'||kind==='fire'||kind==='foam')return null;if(kind==='fist'||kind==='car')return{dmg:dmg*(z==='head'?.45:.6),stopped:false,broke:false,z,soft:true};if(kind==='blast'||kind==='boom'){w.hp[z]=Math.max(0,hp-dmg*.5);return{dmg:dmg*.6,stopped:false,broke:w.hp[z]<=0,z}}
  const p=POWER[kind]??1,ok=D.level>=p,pass=ok?.1+.18*(1-hp/max):p-D.level>1?.8:.55;w.hp[z]=Math.max(0,hp-dmg*(ok?.7:1.1));return{dmg:dmg*pass,stopped:ok,broke:w.hp[z]<=0,z}}
export function initArmor(){const S={worn:{torso:null,head:null},plates:{},TYPES:ARMOR};
  const say=t=>G.ui?.toast?.(t);
  S.zones=()=>{const out=[],t=S.worn.torso,h=S.worn.head;for(const w of[t,h])if(w)for(const z in w.hp)out.push({id:z,name:{chest:'Chest',back:'Back',side:'Sides',head:'Head'}[z],hp:Math.round(w.hp[z]),max:ARMOR[w.id].hp[z],level:ARMOR[w.id].level});return out};
  S.show=(pl=G.player)=>{const ch=pl?.ch;if(!ch?.wear)return;for(const s of['torso','head']){const w=S.worn[s];const hide=pl.jayGear&&s==='head';ch.wear(s,w&&!hide?w.id:null,w?{broken:Object.values(w.hp).some(v=>v<=0),under:w.id==='vest_soft'}:{})}};
  // putting it on takes a moment; what he wore before goes back into the bag, with its cracks
  S.wear=(id,o={})=>{const D=ARMOR[id];if(!D)return false;const old=S.worn[D.slot];if(old?.id===id&&!o.set)return S.off(D.slot);if(old)S.off(D.slot,{quiet:true});const kept=(S.bag??={})[id];const w=o.set||kept?.pop()||make(id);if(!o.free)G.inv?.take?.(id,1);S.worn[D.slot]=w;S.show();if(!o.quiet){G.audio.play('coat',{});const p=G.player;if(p&&!p.vehicle&&!G.cine&&G.started&&!(p.busy>0)&&p.ch.has('mask_on')&&D.slot==='head')p.ch.pose('mask_on',{rate:1.4})}G.bus.emit('armor',S.worn);G.bus.emit('inventory');return true};
  S.off=(slot,o={})=>{const w=S.worn[slot];if(!w)return false;S.worn[slot]=null;((S.bag??={})[w.id]??=[]).push(w);G.inv?.add?.(w.id,1,{quiet:true});S.show();if(!o.quiet)G.audio.play('coat',{});G.bus.emit('armor',S.worn);G.bus.emit('inventory');return true};
  // a spare plate goes where it is needed most
  S.repair=()=>{const w=S.worn.torso;if(!w||ARMOR[w.id].level<2){say('You are not wearing a carrier');return false}const D=ARMOR[w.id].hp;let b=null,k=.95;for(const z in w.hp)if(w.hp[z]/D[z]<k){k=w.hp[z]/D[z];b=z}if(!b){say('The plates are whole');return false}w.hp[b]=D[b];S.show();G.audio.play('mag_in',{});G.bus.emit('armor',S.worn);return true};
  S.hit=(zone,dmg,kind,dir)=>{const pl=G.player,r=take(S.worn,zone,dmg,kind,dir,pl.ch.yaw);if(!r)return null;if(r.soft)return r;G.bus.emit('armorHit',{zone:r.z,stopped:r.stopped,broke:r.broke,who:pl});if(r.broke){G.audio.play('bone_snap',{vol:.7,rate:.7});say(r.z==='head'?'The helmet is gone':`The ${r.z==='side'?'side':r.z} plate is broken`);S.show()}return r};
  // ---- other people ----
  S.dress=(n,o)=>{n.armor={torso:o.torso?make(o.torso):null,head:o.head?make(o.head):null};n.ch.wear?.('torso',o.torso||null);n.ch.wear?.('head',o.head||null);return n.armor};
  S.soak=(n,zone,dmg,kind,p,dir)=>{const r=take(n.armor,zone,dmg,kind,dir,n.ch.yaw);if(!r)return{dmg,stopped:false,broke:false};if(!r.soft){G.bus.emit('armorHit',{zone:r.z,stopped:r.stopped,broke:r.broke,who:n,npc:n,point:p});if(r.stopped&&p)G.fx.burst(p,5,{dir:dir?new THREE.Vector3(-dir.x,.3,-dir.z):undefined,sp:3.4,spread:.8,life:.24,s0:.018,s1:.008,c:0xffc070,k:2,g:9});if(r.broke){G.audio.play('bone_snap',{pos:n.ch.pos,vol:.7,rate:.7});n.ch.wear?.(r.z==='head'?'head':'torso',n.armor[r.z==='head'?'head':'torso'].id,{broken:true})}}return r};
  S.slow=()=>{let k=1;for(const s in S.worn)if(S.worn[s])k*=ARMOR[S.worn[s].id].slow;return G.perk?.('strongback')?1-(1-k)*.4:k};
  // 0..1: how much people wonder about it. In their uniform their own gear is only right
  S.suspicion=()=>{const pl=G.player;let k=0;for(const s in S.worn){const D=S.worn[s]&&ARMOR[S.worn[s].id];if(D)k=Math.max(k,pl.outfit==='jay'?(D.jay?0:D.sus*.5):D.sus)}return k};
  S.save=()=>({w:S.worn,b:S.bag||{}});S.load=d=>{const ok=w=>w&&ARMOR[w.id]&&w.hp?{id:w.id,hp:{...ARMOR[w.id].hp,...w.hp}}:null;S.worn={torso:ok(d?.w?.torso),head:ok(d?.w?.head)};S.bag={};for(const k in d?.b||{})if(ARMOR[k])S.bag[k]=d.b[k].map(ok).filter(Boolean);S.show();G.bus.emit('armor',S.worn)};
  G.armor=S;return S}
export function updateArmor(){}
