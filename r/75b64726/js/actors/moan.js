// The sounds a body makes by itself while it is in a pose: whimpering, sobbing, pain, panting, shivering, the effort of lifting and dragging.
// Called by move.js for people with a full-body or upper-body action; ragdoll.js asks for the last breaths. Quiet while that person is speaking.
import {G} from '../core/game.js';
// [pose names, sound for men, for women, shortest pause, longest pause, volume, delay of the first one]
const T=[
  [/^(cower|hug_wall|hands_shield|duck_cover|freeze_fear|fend)/,'whimper_m','whimper_f',4,10,.6,.8],
  [/^(beg_knees|plead|kneel_hands_out)/,'whimper_m','whimper_f',3.5,8,.75,.4],
  [/^(sob|despair)/,'sob_m','sob_f',3.4,7,.8,.3],
  [/^(crawl_back|trip_fall|stumble)/,'gasp_m','gasp_f',1.8,4.5,.8,.15],
  [/^(writhe|strapped_struggle|strapped_convulse)/,'pain_agony','pain_f',3.6,7,.9,.2],
  [/^bleed_out/,'dying_breath','dying_breath',3.2,7,.8,.8],
  [/^(wounded|clutch|crawl$|drag_self)/,'pain_m','pain_f',4,10,.7,.5],
  [/^choked/,'gasp_m','gasp_f',.8,1.4,.8,.3],
  [/^(pick_body|put_body|lift_box|push_heavy|pull_heavy|bag_throw|pull_up)/,'grunt_effort','grunt_female',2.4,5,.6,.35],
  [/^(drag_walk|drag_body)/,'drag_body','drag_body',2.4,3,.7,.1],
  [/^search_body/,'search_body','search_body',1.9,2.4,.7,.2],
  [/^cold(2|_hug)/,'shiver','shiver',6,14,.5,1]];
const R=new Map(),rule=n=>{let r=R.get(n);if(r===undefined)R.set(n,r=T.find(t=>t[0].test(n))||null);return r};
export const isF=S=>S.female??(S.female=/_f\d*$|_f_/.test(String(S.id||'')));
export function moan(S,dt){const F=S.full||S.over||S.idl,n=F&&(F.name||F.P?.as||F.P?.c);if(!n){S.moN=null;return}if(n!==S.moN){S.moN=n;const r=S.moR=rule(n);S.moT=r?r[6]*(.7+Math.random()*.9):0}const r=S.moR;if(!r||S.dead&&!S.dying||(S.moT-=dt)>0)return;
  const c=G.camera?.position;if(c&&c.distanceToSquared(S.pos)>900||G.voice?.mouth&&G.voice.mouth(G.npcs?.find(x=>x.ch===S))){S.moT=1;return}
  if(/^drag_(walk|body)/.test(n)&&S.vel.x*S.vel.x+S.vel.z*S.vel.z<.02){S.moT=.3;return}
  S.moT=r[3]+Math.random()*(r[4]-r[3]);G.audio?.play?.(isF(S)?r[2]:r[1],{pos:S.pos,vol:r[5]})}
// the last breaths of somebody lying on the ground
export const lastBreath=S=>{if(Math.random()<.4)G.audio?.play?.(Math.random()<.55?'dying_breath':'death_rattle',{pos:S.pos,vol:.7})};
