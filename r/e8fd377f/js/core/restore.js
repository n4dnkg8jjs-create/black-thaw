// Going back to the last save without reloading the page: after a death the world is as it was, nobody is still looking for you.
import {G} from './game.js';import * as L from '../world/layout.js';import * as SAVE from './save.js';import {leaveInterior} from '../world/interior.js';import {startAtHome} from '../world/rooms.js';
// Puts saved values into the player. Used by a loaded game and by restore().
export function apply(d){const pl=G.player,s=G.state,n=structuredClone(d.state||{});for(const k in s)if(!(k in n)&&!['paint'].includes(k))delete s[k];Object.assign(s,n);s.flags??={};s.done??=[];s.perks??=[];s.safehouses??=['hideout'];
  pl.guns={};pl.cur=null;pl.weaponOut=false;pl.slot='hands';for(const k in d.guns||{}){pl.give(k,0);if(pl.guns[k]){pl.guns[k].ammo=d.guns[k][0];pl.guns[k].res=d.guns[k][1]}}
  pl.throwables={...(d.thr||{})};pl.thr=Object.keys(pl.throwables).find(k=>pl.throwables[k]>0)||null;Object.assign(pl.stats,d.stats);G.mask?.load?.(d.mask);G.inv?.load?.(d.inv);G.armor?.load?.(d.armor);G.addSafe?.();G.bus.emit('inventory')}
export function place(d){const pl=G.player,p=d.pos;if(p&&p.every(Number.isFinite)){pl.teleport(p[0],p[1]+.05,p[2],p[3]||0);return false}if((d.at||'hideout')==='hideout'&&startAtHome())return true;const q=L.POI[d.at]||L.POI.shed_safe;pl.teleport(q.x,q.y+.05,q.z,0);return false}
// Everything that remembers what just happened
export function calm(){G.heat?.clear?.();G.law?.reset?.();G.heat?.clear?.();for(const n of[...G.npcs])if(!n.scripted)n.remove();for(const v of[...G.vehicles])if(!v.scripted&&!v.owned)v.remove();G.gore?.clear?.();G.blood?.clear?.();G.events?.clear?.();G.timeScale=1;G.voice?.stop?.()}
export async function restore(text='You are back where you last saved.'){const pl=G.player,d=SAVE.load();await G.ui.fade(1);try{if(pl.vehicle)pl.exit(true);if(pl.dead)pl.revive();pl.surrender=0;pl.cuffed=false;pl.poseLock=false;pl.blood=0;if(G.inside)leaveInterior();calm();
    if(d){apply(d);pl.dress?.(d.outfit||'coat');G.weather.time(d.hour??9,true);place(d)}else{const q=L.POI.drain;pl.teleport(q.x+6,.05,q.z-3,Math.PI)}
    pl.hp=pl.maxHp;pl.meshes();pl.snap=true;G.cine=false;G.cineCam=null;G.focus=pl.ch.pos;G.phys.w.step();if(!G.inside){G.spawner.fill(pl.ch.pos);G.traffic.fill(pl.ch.pos)}}finally{await G.ui.fade(0)}G.ui.toast(text);G.bus.emit('restored')}
// A quiet moment is a good moment to save: outside, on your feet, nobody after you, no job running.
let t=60;export function autosave(dt){if((t-=dt)>0)return;const p=G.player;if(p.dead||G.cine||G.runner?.m||G.heat?.lvl>0||(G.law?.info?.().state||'clear')!=='clear'||p.vehicle||p.swim||p.climb||!p.grounded||G.talk?.on){t=4;return}t=90;G.save()}
G.bus?.on?.('mission',()=>{t=6});
