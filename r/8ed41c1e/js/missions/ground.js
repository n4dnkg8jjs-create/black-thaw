// The closed ground of a mission. What clears him there is how he got in, not the coat he wears: a man in a fitter's
// jacket whom nobody let through the gate is a stranger. A mission says so with ground:{c:[x,z],half,flag,ok:[ways]}.
// Guards also find what he leaves behind here: the hole in the fence, a man lying on the ground.
import * as THREE from 'three';
import {G} from '../core/game.js';import {markerPos} from '../world/interior.js';
const V=(x,y,z)=>new THREE.Vector3(x,y,z),hy=Math.hypot,TAGS=[];
export const ground={g:null,inside:false,ok:true,zone:['ground',0,TAGS]};
// where he stands and whether he may be there. Returns the zone for heat.js, or null
export function groundAt(p){const S=G.runner,g=S?.m?.ground,o=ground;o.g=null;o.inside=false;o.ok=true;if(!g||S.failed||(G.inside?g.room!==G.inside.id:!g.c))return null;const at=S.m.steps.findIndex(s=>s.flag===g.flag);
  if(G.inside){o.g=g;o.inside=true;o.ok=g.ok.includes(G.state.flags[g.flag])||!!g.coat?.includes(G.player.outfit);return o.ok?null:o.zone}
  if(Math.abs(p.x-g.c[0])>g.half||Math.abs(p.z-g.c[1])>g.half)return null;o.g=g;o.inside=true;
  o.ok=S.i>at&&g.ok.includes(G.state.flags[g.flag]);return o.ok?null:o.zone}
// ---- what the guards come across ----
const awake=n=>n.jay&&n.tac&&!n.dead&&!n.gone&&!n.out&&!n.wnd&&!n.vehicle&&!n.scripted&&!n.ally;
function tell(n,k,p){n.alert=Math.max(n.alert,.7);n.say?.('suspicious',true);if(n.state!=='combat')G.law?.duty?.(n,'search',{to:V(p.x,p.y,p.z),solo:24});/* it is on the radio when he has said it: four seconds to stop him */G.law?.radio?.(n,null,null,{kind:k,p:V(p.x,p.y,p.z),t:4})}
export function groundTick(dt){const S=G.runner;if(!S?.m||S.failed||G.cine||G.heat.lvl>=2)return;if(G.inside)return staff(S,dt);const o=ground;
  // the man at the gate has a part to play and does not look about like the others. If somebody walks past him he still says something
  const P=G.player;for(const n of G.npcs){if(!n.jay||!n.scripted||n.dead||n.gone||n.out)continue;if(o.g&&!o.ok&&n.d<16&&!n.law&&n.canSee(P.ch.pos,16,n.d>7)){n.alert=Math.min(1,(n.alert||0)+dt*(P.crouching?.35:.8));if(n.alert>=1&&!(n.caughtT>G.time)){n.post??=n.ch.pos.clone();n.caughtT=G.time+4;G.law?.challenge?.(n,'zone')}}
    else if(n.post&&!n.law&&n.ch.pos.distanceTo(n.post)>1.2&&(!n.path||n.arr))n.goal(n.post.x,n.post.z,1.6)}
  const l=G.npcs.filter(awake);if(!l.length)return;
  for(const h of G.holes||[]){if(h.found)continue;for(const n of l){const q=n.ch.pos;if(hy(q.x-h.x,q.z-h.z)<15&&n.canSee({x:h.x,y:.2,z:h.z},15)){h.look=(h.look||0)+dt;if(h.look>1.1){h.found=true;tell(n,'trespass',{x:h.x,y:.2,z:h.z})}break}}}
  for(const b of G.npcs){if(!b.jay||b.gone||b.bodyFound||!(b.dead||b.out)||b.ch?.isMelted)continue;const p=b.ch.pos;for(const n of l){if(n===b)continue;const q=n.ch.pos;if(hy(q.x-p.x,q.z-p.z)<20&&n.canSee({x:p.x,y:p.y-.6,z:p.z},20)){b.lookT=(b.lookT||0)+dt;if(b.lookT>.8){b.bodyFound=true;tell(n,'body',p)}break}}}}
// in a room: whoever works there sees that he does not. He is looked at, then somebody goes to the telephone
function staff(S,dt){const o=ground,P=G.player;if(!o.inside||o.ok||P.dead)return;const R=S.strange?.m===S.m?S.strange:S.strange={m:S.m,k:0,n:null,t:0};
  if(R.n){if(R.n.dead||R.n.out||R.n.gone){R.n=null;R.k=0;return}if((R.t-=dt)<0&&!R.told){R.told=true;G.law?.report?.({kind:'trespass',p:P.ch.pos.clone(),how:'phone',by:R.n,lvl:1});
      // the patrol from the street comes in at the front and looks through the rooms
      const d=G.inside.kit?.spots.in||markerPos(G.inside.id,'@');if(d)for(let i=0;i<2;i++){const x=d.x??d[0],z=d.z??d[1]??d[2],n=G.spawner.make('police',{x:x+i*.6-.3,y:P.ch.pos.y,z},{state:'patrol',range:5,hostile:true});n.keep=true;S.own(n);G.law?.duty?.(n,'search',{to:P.ch.pos.clone(),solo:40})}G.audio.play('door_open',{vol:.7})}return}
  let see=null;for(const n of G.npcs)if(!n.jay&&!n.dead&&!n.gone&&!n.out&&!n.asleep&&(n.staff||!n.scripted&&!n.keep)&&!n.ally&&n.d<9&&n.canSee(P.ch.pos,9)){see=n;break}
  if(!see){R.k=Math.max(0,R.k-dt*.2);return}see.glance?.(P.ch.pos,1.5);R.k+=dt*(see.d<4?1.4:1)*(P.crouching?1.3:1);if(R.k>4.5){R.n=see;R.t=o.g.shout?5:8;R.told=false;if(!o.g.shout&&!see.pin)see.ch.play?.('Idle_TalkingPhone_Loop',{loop:true,fade:.25});}}
