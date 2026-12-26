// What happens in a room stays in that room. All rooms are built at the same place under the map, one at a time, so blood, holes, shells, bodies and
// dropped things have to be put away when he leaves and come back only when the same room is entered again. Kept for the running mission, for the last few rooms.
import {G} from '../core/game.js';import {freeze,push} from '../actors/ragdoll.js';
let street=null;const LOW=-20,MAXR=6,MAXB=14,store=new Map(),inn=p=>!!p&&p.y<LOW,job=()=>G.runner?.m?.id||'';
const SYS=()=>[['blood',G.blood],['fx',G.fx],['gore',G.gore]];
const seen=(n,on)=>{if(n.ch?.root){n.ch.root.visible=on;n.ch.away=!on}const w=n.ch?.weapon?.obj;if(w)w.visible=on};
const undo=r=>{for(const n of r.men)if(!n.gone)n.remove();for(const q of r.things)q.obj&&G.scene.remove(q.obj);for(const e of r.gear){e.gone=e.g.dead=true;G.scene.remove(e.g)}r.sys.gore&&G.gore?.toss?.(r.sys.gore)};
const forget=()=>{const m=job();for(const[k,r]of store)if(r.m!==m){undo(r);store.delete(k)}};
function take(){const r={m:job(),sys:{},men:[],things:[],gear:[],laid:[],plants:[]},C=G.carry?.n,S0=G.inside;
  for(const n of[...G.npcs]){if(!(n.dead||n.out)||n===C||n.carried||n.boot||n.vehicle||n.ally&&!n.dead||!inn(n.ch?.pos))continue;if(n.ch.rd||n.ch.dying){n.fell=true;freeze(n.ch)}G.npcs.splice(G.npcs.indexOf(n),1);seen(n,false);if(S0?.wait?.includes(n))n.keep=n.was;r.men.push(n)}
  while(r.men.length>MAXB)r.men.shift().remove();
  for(const[k,s]of SYS())if(s?.take)r.sys[k]=s.take(LOW);
  const P=G.pickups;if(P)for(let i=P.list.length;i--;){const q=P.list[i],p=q.obj?q.obj.position:q.p;if(!inn(p))continue;P.list.splice(i,1);if(P.near===q)P.near=null;if(q.e){G.phys.remove(q.e);q.e=null}if(q.obj)q.obj.visible=false;q.left=G.time-q.at;r.things.push(q)}
  for(const e of[...G.armor?.down||[]])if(inn(e.g.position)){G.armor.down.splice(G.armor.down.indexOf(e),1);const i=G.prompts.indexOf(e.q);if(i>=0)G.prompts.splice(i,1);e.g.visible=false;r.gear.push(e)}
  for(const q of G.runner?.laid||[])if(inn(q.g?.position)&&q.g.visible&&q.g.parent){q.g.visible=false;const on=q.c?.isEnabled?.();if(on)q.c.setEnabled(false);r.laid.push([q,on])}
  for(const d of G.tools?.list||[])if(d.m?.parent===G.scene&&inn(d.pos)){d.m.visible=false;r.plants.push(d)}
  const p=G.player?.ch;if(p?.footB)p.footB=Math.min(p.footB,.24);return r}
function put(r){for(const k in r.sys){const s=G[k];s?.put?.(r.sys[k])}
  for(const q of r.things){if(q.obj)q.obj.visible=true;q.at=G.time-q.left;G.pickups.list.push(q)}
  for(const e of r.gear)if(!e.gone){e.g.visible=true;G.armor.down.push(e);G.prompts.push(e.q)}
  for(const[q,on]of r.laid)if(q.g.parent){q.g.visible=true;if(on)q.c.setEnabled(true)}for(const d of r.plants)if(!d.gone&&d.m.parent)d.m.visible=true;
  for(const n of r.men)if(!n.gone){seen(n,true);n.d=0;n.was=n.keep;n.keep=true;G.npcs.push(n)}}
// called by interior.js, before anything of the old room is taken away
function leave(S){forget();const film=S.film||/^film_/.test(S.id),r=take(),k=S.id;if(street){G.blood?.put?.(street);street=null}if(film){undo(r);return}const o=store.get(k);if(o)undo(o);store.delete(k);store.set(k,r);while(store.size>MAXR){const f=store.keys().next().value;undo(store.get(f));store.delete(f)}}
// called by interior.js when the new room stands. Whatever is still lying about down here belongs to nobody
function enter(S){forget();const k=S.id,r=store.get(k);undo(take());if(!street)street=G.blood?.take?.(LOW,true)||null;if(G.player?.ch)G.player.ch.footB=0;if(!r)return;store.delete(k);put(r);S.wait=r.men;S.waitT=G.time+1}
export function initScope(){if(G.scope)return;const clear=()=>{for(const r of store.values())undo(r);store.clear()};
  G.scope={leave,enter,store,clear,
    // the same try again: the rooms are as they were before
    wipe(){clear();if(G.inside)undo(take())},
    // whoever was still falling when he went out falls the rest of the way
    tick(){const S=G.inside;if(!S?.wait)return;for(const n of S.wait)if(n.fell&&!n.gone&&n.dead){n.fell=false;push(n.ch,{x:0,y:0,z:0},0)}
      // his distance is measured from the street until the picture has moved in: nobody is cleared away for that
      if(G.time>S.waitT){for(const n of S.wait){n.keep=n.was;n.was=undefined}S.wait=null}}};
  G.bus.on('restored',()=>{street=null;clear()})}
