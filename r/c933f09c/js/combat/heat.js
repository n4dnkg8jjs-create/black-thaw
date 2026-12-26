// How badly J.A.Y. wants you. The numbers live here because the whole game reads them; what moves them is in js/law/.
import * as THREE from 'three';
import {G} from '../core/game.js';import * as L from '../world/layout.js';
export const LEVELS=['Clear','Suspicion','Alert','Green alert','Manhunt','Lockdown','Military response'];
// restricted ground: who belongs there
import {ground,groundAt,groundTick} from '../missions/ground.js';import {stageTick} from '../missions/stage.js';
export const ZONES=[['hq',46,['jay']],['embassy',44,['jay','official']],['barracks',40,['jay']],['lab',42,['jay','lab']],['plant',40,['jay','lab']],['depot',36,['jay']],['police_hq',22,['jay']],['prison',64,['jay']],['airfield',52,['jay']],['container_yard',30,['jay','dock']],['crane_dock',30,['jay','dock']],['customs',24,['jay','dock']],['substation1',29,['jay','dock']],['fuel1',28,['jay']],['fuel2',28,['jay']],['fuel3',28,['jay']],['crash_site',30,['jay']],['helipad',26,['jay']]];
export function initHeat(){const H={v:0,lvl:0,seen:0,last:new THREE.Vector3(),area:0,lost:0,cool:0,susp:0,zone:null,ZONES,LEVELS};
  H.add=(n,p,min=0)=>G.law?.add?.(n,p,min);H.set=(n,p)=>{if(G.law?.set)G.law.set(n,p);else{H.v=n;H.lvl=Math.floor(n)}};H.clear=()=>{if(G.law?.clear)G.law.clear();else H.v=H.lvl=0};
  // something happened at p. Whether it matters depends on who saw and what they do about it
  H.crime=(kind,p,o)=>!!G.law?.crime?.(kind,p,o);
  H.face=()=>{const p=G.player;return p.jayGear||p.masked?Math.max(p.jayGear?.9:0,G.mask?.value(4)??.9):0};
  H.exposed=()=>{const p=G.player;return!p.jayGear&&(!p.gloved||p.shoes===false||!p.masked)};
  // 0..1 how well you pass for somebody who belongs here
  H.cover=()=>{const p=G.player;if(H.exposed())return 0;let c=H.face();if(p.outfit==='jay')c=Math.min(.97,c+.2);if(p.weaponOut&&p.outfit!=='jay')c=.1;if(H.zone&&!H.zone[2].includes(p.outfit))c=Math.min(c,.15);return c};
  let zt=0;H.update=dt=>{const pl=G.player;if(!pl||pl.dead||(zt-=dt)>0)return;zt=.2;stageTick(.2);const p=pl.vehicle?pl.vehicle.pos:pl.ch.pos;H.zone=null;if(!G.inside)for(const z of ZONES){const q=L.POI[z[0]];if(q&&Math.hypot(q.x-p.x,q.z-p.z)<z[1]){H.zone=z;break}}const gz=groundAt(p);if(gz)H.zone=gz;else if(ground.inside&&ground.ok&&!G.inside)H.zone=null;groundTick(.2);
    let s=0;for(const n of G.npcs)if(!n.dead&&n.jay&&n.alert>s&&n.sees>0)s=n.alert;H.susp=s};
  H.pay=k=>{};G.heat=H;
  // his lamp in a dark street: a patrol that has the light in view walks over to see who it is
  G.bus.on('torch',(p,r)=>{if(G.inside||H.lvl)return;let b=null,d=r;for(const n of G.npcs)if(n.jay&&!n.dead&&!n.out&&!n.wnd&&!n.vehicle&&!n.scripted&&!n.keep&&/patrol|life|idle|wander/.test(n.state)&&!(n.lampT>G.time)){const e=n.ch.pos.distanceTo(p);if(e<d&&e>6&&n.canSee(p,r)){d=e;b=n}}if(b){b.lampT=G.time+70;if(Math.random()<.5)b.hear(p.clone(),r,G.player,{kind:'distract'})}});
  G.bus.on('noise',(p,r,src,o)=>{if(o?.kind==='distract'){/* a coin, a bottle, a knock: the two nearest go and look */const l=G.npcs.filter(n=>n.jay&&!n.dead&&!n.out&&!n.wnd&&n.ch.pos.distanceTo(p)<r).sort((a,b)=>a.ch.pos.distanceTo(p)-b.ch.pos.distanceTo(p));for(let i=0;i<Math.min(2,l.length);i++)l[i].hear(p,Math.min(r,39),src,o);return}if(src===G.player&&(r>=90||r>26&&src.weaponOut&&src.ch.pos.distanceTo(p)<6))H.crime('shot',p,{r});/* a window put in by hand or foot; breakin.js reports cars itself */else if(src===G.player&&r===28&&!G.vehicles.some(v=>(v.pos.x-p.x)**2+(v.pos.z-p.z)**2<9))H.crime('vandal',p);for(const n of G.npcs)if(!n.dead&&n!==src&&n.ch.pos.distanceTo(p)<r)n.hear(p,r,src,o)});
  G.bus.on('toxin',(k,p)=>{if(k!=='trail')H.crime(k==='palm'?'melt':'toxin',p)});G.bus.on('explosion',(p,r,d,src)=>{if(src===G.player)H.crime('explosion',p)});return H}
