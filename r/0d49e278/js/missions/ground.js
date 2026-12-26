// The closed ground of a mission. What clears him there is how he got in, not the coat he wears: a man in a fitter's
// jacket whom nobody let through the gate is a stranger. A mission says so with ground:{c:[x,z],half,flag,ok:[ways]}.
// Guards also find what he leaves behind here: the hole in the fence, a man lying on the ground.
import * as THREE from 'three';
import {G} from '../core/game.js';import {markerPos} from '../world/interior.js';import {groundAt as gy} from '../world/layout.js';
const V=(x,y,z)=>new THREE.Vector3(x,y,z),hy=Math.hypot,TAGS=[];
export const ground={g:null,inside:false,ok:true,zone:['ground',0,TAGS]};
// where he stands and whether he may be there. Returns the zone for heat.js, or null
export function groundAt(p){const S=G.runner,g=S?.m?.ground,o=ground;o.g=null;o.inside=false;o.ok=true;if(!g||S.failed||(G.inside?g.room!==G.inside.id:!g.c))return null;/* hot: it counts only in the steps marked hot. only: just these corners of the room are closed, [[place, metres]] */if(G.inside&&g.hot&&!S.m.steps[S.i]?.hot)return null;if(G.inside&&g.only&&!g.only.some(([a,r])=>{const q=S.placeOf?.(a);return q&&hy(q.x-p.x,q.z-p.z)<r}))return null;const at=S.m.steps.findIndex(s=>s.flag===g.flag);
  if(G.inside){o.g=g;o.inside=true;o.ok=(g.in||g.ok).includes(G.state.flags[g.flag])||!!g.coat?.includes(G.player.outfitId);return o.ok?null:o.zone}
  const[hx,hz]=Array.isArray(g.half)?g.half:[g.half,g.half];if(Math.abs(p.x-g.c[0])>hx||Math.abs(p.z-g.c[1])>hz||p.y-gy(p.x,p.z)>4/* up in a crane nobody calls to him */)return null;o.g=g;o.inside=true;
  o.ok=S.i>at&&g.ok.includes(G.state.flags[g.flag])||!!g.street?.includes(G.player.outfitId)/* in these clothes nobody minds him out here */;return o.ok?null:o.zone}
// a guard who goes from place to place and looks about at each. He is a real one: what he sees, he acts on
export function rounds(S,n,l,wait=4){const far=()=>{const c=n.ch.pos,q=G.player.vehicle?G.player.vehicle.pos:G.player.ch.pos;return hy(c.x-q.x,c.z-q.z)>70};n.scripted=n.jayTalk=false;n.keep=far()/* far away he is kept, or the street clears him off before anybody gets there */;n.hostile=true;n.o.brave=false;n.job='round';let i=0,w=.5,t=0,hunt=null;const room=G.inside?.id;S.near??=[];S.near.push(()=>{if(n.gone||n.dead||n.out)return true;if(!G.inside)n.keep=far();if(n.law?.k==='chal'&&!ground.ok){const P=G.player.ch.pos;hunt={x:P.x,z:P.z,t:0}}if(n.called||G.cine||n.law||n.wnd||n.fight||/combat|investigate|flee/.test(n.state)||G.inside?.id!==room)return false;/* he called out to somebody and lost sight of him on the way round: he goes to the place all the same */if(hunt){const h=hunt,c=n.ch.pos;if(ground.ok||(h.t+=G.dt)>26||hy(c.x-h.x,c.z-h.z)<1.6){hunt=null;t=0}else{if(!n.path||n.arr||Math.abs(n.gs-3)>.1)n.goal(h.x,h.z,3);return false}}
  const at=k=>Array.isArray(l[k])?{x:l[k][0],z:l[k][1]}:S.placeOf(l[k]),q=at(i);if(!q)return true;const c=n.ch.pos,d=hy(c.x-q.x,c.z-q.z);n.state='hold';if(d<1.1||(t+=G.dt)>(n.lim||30)){if(d<1.1)n.ch.look=Math.sin(G.time*.8+n.side)*.9;if((w-=G.dt)<0){i=(i+1)%l.length;w=wait;t=0;n.ch.look=0;const z=at(i);n.lim=hy(z.x-c.x,z.z-c.z)*1.6+8;n.goal(z.x,z.z,1.4)}}else if(!n.path||n.arr)n.goal(q.x,q.z,1.35);return false})}
// the men who walk round on it: guards:[[kind,[[x,z],...],seconds at each place]]. They are police like those in the street: they
// look, come nearer, ask, call it in. They do not shoot at a man because he stands there
function post(S){const g=S.m.ground;if(!g.guards||G.inside||hy(G.player.ch.pos.x-g.c[0],G.player.ch.pos.z-g.c[1])>150)return;const D=S.gd?.m===S.m&&S.gd.tok===S.tok?S.gd:S.gd={m:S.m,tok:S.tok,l:[]};
  g.guards.forEach(([k,l,w],i)=>{const o=D.l[i];if(o&&(o.fell||!o.gone)){if(o.dead||o.out)o.fell=true;return}
    let b=0,d=-1;l.forEach((q,j)=>{const e=hy(q[0]-G.player.ch.pos.x,q[1]-G.player.ch.pos.z);if(e>d){d=e;b=j}});const r=[...l.slice(b),...l.slice(0,b)],n=G.spawner.make(k,{x:r[0][0],y:gy(...r[0]),z:r[0][1]},{state:'hold',hostile:true});S.own(n);rounds(S,n,r,w);D.l[i]=n})}
// ---- what the guards come across ----
const awake=n=>n.jay&&n.tac&&!n.dead&&!n.gone&&!n.out&&!n.wnd&&!n.vehicle&&!n.scripted&&!n.ally;
export function tell(n,k,p){n.alert=Math.max(n.alert,.7);n.say?.('suspicious',true);if(n.state!=='combat')G.law?.duty?.(n,'search',{to:V(p.x,p.y,p.z),solo:24});/* it is on the radio when he has said it: four seconds to stop him */G.law?.radio?.(n,null,null,{kind:k,p:V(p.x,p.y,p.z),t:4})}
export function groundTick(dt){const S=G.runner;if(!S?.m||S.failed||G.cine||G.heat.lvl>=2)return;if(G.inside)return staff(S,dt);if(S.m.ground)post(S);const o=ground;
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
      const d=G.inside.kit?.spots.in||markerPos(G.inside.id,'@');if(d)for(let i=0;i<2;i++){const x=d.x??d[0],z=d.z??d[1]??d[2],n=G.spawner.make('police',{x:x+i*.6-.3,y:P.ch.pos.y,z},{state:'patrol',range:5,hostile:true});S.own(n);G.law?.duty?.(n,'search',{to:P.ch.pos.clone(),solo:40})}G.audio.play('door_open',{vol:.7})}return}
  let see=null;for(const n of G.npcs)if(!n.jay&&!n.dead&&!n.gone&&!n.out&&!n.asleep&&(n.staff||!n.scripted&&!n.keep)&&!n.ally&&n.d<9&&n.canSee(P.ch.pos,9)){see=n;break}
  if(!see){R.k=Math.max(0,R.k-dt*.2);return}see.glance?.(P.ch.pos,1.5);R.k+=dt*(see.d<4?1.4:1)*(P.crouching?1.3:1);if(R.k>4.5){R.n=see;R.t=o.g.shout?5:8;R.told=false;if(!o.g.shout&&!see.pin)see.ch.play?.('Idle_TalkingPhone_Loop',{loop:true,fade:.25});}}
