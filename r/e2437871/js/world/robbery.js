// What the person behind the counter does when somebody comes for the till: hands up, the drawer, and afterwards what kind of person it is decides.
// n.hup={st:'up'|'give'|'after', t, plan, free}. rooms.js calls threat() when a weapon or green hands are seen, take() at the till, tick() every frame.
import {G} from '../core/game.js';import {rand,pick} from '../core/util.js';import {gest} from '../law/act.js';import {LINES} from '../../data/rooms.js';
const hyp=Math.hypot,far=(n,p)=>hyp(n.ch.pos.x-p.x,n.ch.pos.z-p.z);
export const isKeeper=n=>/^(keeper|cashier)$/.test(n?.role||'');
/** pure: what they do once the pressure is off. o={bold 0..1,side,wired (an alarm button under the counter),took,x 0..1} */
export function plan(o){if(o.side==='sympathetic'&&o.x<.8)return'quiet';if(o.wired&&(o.bold>.35||o.side==='loyal')&&o.x<.75)return'button';if(o.bold<.33)return'cower';return'ring'}
export function initRobbery(H){
  const up=n=>gest(n,n.hup?.low?'kneel_surrender':'surrender'),say=(n,l)=>{n.mute=0;n.speak(pick(l))};
  const begin=(S,n)=>{const I=G.react?.id?.(n)||{bold:.5},D=S.door||{};n.hup={st:'up',t:0,free:0,low:I.bold<.22,I,wired:!!(D.opt?.jay||D.police)||(D.seed||0)%5<2,x:Math.random()};n.sat&&H.stand(S,n);n.ch.stop?.(.12);n.act=null;n.actOff=0;n.state='idle';n.path=null;n.duck=n.cower=false;n.ringT=0;n.saw=true;if(G.player.weaponOut)n.armedBy=1;n.scaredT=0;n.doubt=0;S.robT=G.time;up(n)};
  const press=n=>{const p=G.player;return p.weaponOut||!p.gloved};
  return{
    /** a weapon or green hands before the counter. true: dealt with here */
    threat(S,n){if(!isKeeper(n)||n.friend||n.shoot||n.fight||n.leaving||S.known&&!S.street&&n.rang)return false;const p=G.player.ch.pos;if(far(n,p)>8.5||n.hup)return!!n.hup;begin(S,n);say(n,press(n)&&!G.player.weaponOut?LINES.keeper.green:LINES.keeper.armed);return true},
    /** hand over what is in the till. done(sum) when the money is on the counter */
    take(S,n,till,done){if(!n.hup)begin(S,n);const h=n.hup;h.st='give';h.t=0;h.till=till;h.done=done;say(n,LINES.keeper.rob);gest(n,null)},
    tick(S,n,dt){const h=n.hup,p=G.player,q=p.ch.pos,d=far(n,q);if(n.shoot||n.fight||n.out||n.wnd){gest(n,null);n.hup=null;return}h.t+=dt;n.path=null;n.duck=false;n.cower=h.st!=='give';
      if(h.st==='give'){n.face=h.till;if(h.t>.45&&!h.g){h.g=1;n.ch.gesture?.('use');G.audio.play('cash',{pos:n.ch.pos,vol:.5})}
        if(h.t>1.5){if(d<7&&!p.dead){const f=h.done;h.done=null;f?.();h.took=1}h.st='after';h.t=0;h.free=0;n.face=q;
          // one in four has something under the counter: that comes while the robber looks at the money
          if(h.took&&G.mind)G.mind.keeper(n,'rob');h.plan=plan({bold:h.I.bold,side:h.I.side,wired:h.wired,x:h.x});if(h.plan==='button'){setTimeout(()=>G.audio.play('ui_click',{pos:n.ch.pos,vol:.25}),500);h.due=rand(5,9)}up(n)}return}
      n.face=q;if(h.due>0&&(h.due-=dt)<=0){h.due=0;H.told(S,n,1.3)}
      // hands stay up as long as he stands there with it in his hand
      const held=press(p)&&d<9&&(G.room===S||G.inside===S)&&!p.dead;h.free=held?0:h.free+dt;if(h.t<2.2||h.free<(h.took?1.1:2.4))return;
      const pl=h.plan||(h.took?'ring':h.I.side==='sympathetic'?'quiet':h.I.bold<.3?'cower':'ring');gest(n,null);
      if(pl==='cower'&&!h.cw){h.cw=1;h.t=-rand(5,9);h.free=0;gest(n,'cower_kneel');return}
      n.hup=null;n.cower=false;if(h.due>0){setTimeout(()=>!n.dead&&!n.out&&H.told(S,n,1.3),h.due*1000)}
      if(pl==='quiet'){say(n,LINES.keeper.quiet||LINES.keeper.armed);n.rang=true;return}
      if(pl!=='button'&&!S.known&&!n.gone)H.phone(S,n);else n.face=null}}}
