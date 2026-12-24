// Waking up in the last safehouse after something went wrong: what it cost, and a clean street outside.
import {G} from '../core/game.js';import {POI} from '../world/layout.js';import {leaveInterior} from '../world/interior.js';import {startAtHome} from '../world/rooms.js';import {restore} from '../core/restore.js';
// cash: share of the money lost. guns: carried weapons are gone (the wall in the flat gives a pistol and a knife again)
export async function toSafe({cash=.3,min=0,max=1e9,fine=null,guns=true,line='',at,hours=0,why='Elias was taken'}={}){const p=G.player,s=G.state;await G.ui.fade(1);p.surrender=0;p.cuffed=false;p.poseLock=false;
  if(G.runner?.m){G.heat.clear();G.cine=false;G.cineCam=null;p.meshes();await G.ui.fade(0);return G.runner.fail(why)}
  const lost=Math.min(s.cash||0,fine??Math.round(Math.min(max,Math.max(min,(s.cash||0)*cash))/10)*10);s.cash=Math.max(0,(s.cash||0)-lost);const n=Object.keys(p.guns||{}).length;if(p.vehicle)p.exit(true);p.revive();p.blood=0;if(G.mask){if((G.mask.cond??1)<.55)G.mask.cond=.55}
  if(guns){p.guns={};p.cur=null;p.slot='hands';p.weaponOut=false;p.throwables={};p.thr=null;s.flags.rm_wall=false;s.flags.rm_gun=true;G.bus.emit('inventory')}
  if(G.inside)leaveInterior();G.heat.clear();G.law?.reset?.();if(hours)G.weather.time((G.weather.hour+hours)%24);let k=at||(s.safehouses?.includes(G.lastSafe)?G.lastSafe:'hideout');if(!POI[k])k='hideout';for(const n of[...G.npcs])if(n.heatUnit||n.jay&&!n.scripted)n.remove();
  if(k==='hideout'&&startAtHome());else{const q=POI[k]||POI.shed_safe;p.teleport(q.x,q.y+.05,q.z);G.spawner.fill(p.ch.pos)}p.meshes();p.snap=true;G.cine=false;G.cineCam=null;await G.ui.fade(0);G.save?.(k);
  const what=[lost?`${lost} kr`:'',guns&&n?'what you were carrying':''].filter(Boolean).join(' and ');const t=[line,what?`Lost: ${what}. What is kept at home is safe.`:''].filter(Boolean).join(' ');if(t)G.ui.toast(t)}
// The Press is a death: outside a mission everything goes back to the last save, inside one the mission starts again. No bill for it.
export async function toSave(why='Elias was taken alive'){const p=G.player;p.surrender=0;p.cuffed=false;p.poseLock=false;if(G.runner?.m){await G.ui.fade(1);G.heat.clear();G.cine=false;G.cineCam=null;p.meshes();await G.ui.fade(0);return G.runner.fail(why)}return restore()}
