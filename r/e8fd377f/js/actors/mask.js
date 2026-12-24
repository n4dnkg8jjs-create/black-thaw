// Human faces, worn over the head like a balaclava. Each has a look other people remember; wear shows at the seams, close up first.
// State lives in G.state.mask, so it is saved with everything else.
import * as THREE from 'three';
import {G} from '../core/game.js';import {clamp,lerp} from '../core/util.js';
// q = how well it was made. words = what a witness would say about the man
export const FACES={
  anders:{name:'Anders',tint:'#cfa283',q:.9,price:0,words:'fair, about forty, a tired face',note:'The one you came with. Matvei cut it himself. It has fooled two checkpoints.'},
  emil:{name:'Emil',tint:'#dcb79f',q:.92,price:650,words:'pale, not thirty, clean shaven',note:'A clerk\u2019s face. Nobody looks at it twice.'},
  viktor:{name:'Viktor',tint:'#a27452',q:.95,price:1400,words:'dark, fifties, heavy in the jaw',note:'Heavier work around the mouth. Holds up when you talk.'},
  josip:{name:'Josip',tint:'#6f4a34',q:.98,price:2600,words:'brown skinned, lean, grey at the temples',note:'The best of the four. The seams sit under the jaw, where only a doctor would look.'}};
const WORN=[[.6,'The seam behind your jaw is lifting'],[.35,'Your mask is torn. Up close it will not pass'],[.12,'Your mask is coming apart']];
let M=null,at=-9,hp=null,wearT=0;
export function initMask(){if(M)return M;
  const st=()=>{const s=G.state.mask??={};if(!FACES[s.face])s.face='anders';if(!Array.isArray(s.own)||!s.own.length)s.own=['anders'];if(typeof s.cond!=='number')s.cond=1;return s};
  M={FACES,get face(){return st().face},set face(v){if(FACES[v])st().face=v},get own(){return st().own},get cond(){return st().cond},set cond(v){st().cond=clamp(v,0,1)},
    // 0..1: how human you look from this many metres away. Damage shows at arm's length long before it shows across a street
    value(d=4){const s=st(),q=FACES[s.face].q,c=s.cond,k=clamp((d-1)/11,0,1);return clamp(lerp(q*(.4+.6*c),.88+.1*c-(c<.25?(.25-c)*1.6:0),k),0,1)},
    // put a different face on. Takes effect at once; whoever is watching sees it happen
    wear(id){const s=st();if(!FACES[id]||!s.own.includes(id))return false;if(s.face!==id){s.face=id;G.bus.emit('face',id)}G.player?.setMask?.(true);paint();return true},
    buy(id){const s=st(),f=FACES[id];if(!f||s.own.includes(id)||(G.state.cash||0)<f.price)return false;G.state.cash-=f.price;s.own.push(id);G.bus.emit('inventory');return true},
    // n is damage taken, in health points
    hurt(n){const p=G.player;if(!p||!p.masked||p.jayGear||!(n>0))return;at=G.time;const s=st(),o=s.cond;s.cond=clamp(o-Math.min(.22,n*.0055),0,1);for(const[k,t]of WORN)if(o>=k&&s.cond<k){G.ui?.toast(t);break}paint()},
    repair(n=1){const s=st();s.cond=clamp(s.cond+n,0,1);paint()},
    save(){const s=st();return{face:s.face,own:[...s.own],cond:+s.cond.toFixed(3)}},
    load(d){const s=G.state.mask={};if(d&&FACES[d.face])s.face=d.face;if(Array.isArray(d?.own))s.own=[...new Set(['anders',...d.own.filter(k=>FACES[k])])];if(typeof d?.cond==='number')s.cond=clamp(d.cond,0,1);st();paint()},
    update(dt){const p=G.player;if(!p)return;
      // damage the player code did not report itself
      if(hp!==null&&p.hp<hp-3&&G.time-at>.12&&!p.dead&&!p.swim)M.hurt(hp-p.hp);hp=p.hp;
      if((wearT-=dt)<0){wearT=5;if(p.masked&&!p.jayGear&&!G.inside&&G.started){const s=st(),o=s.cond;s.cond=Math.max(0,o-5/3000*(1+(p.sprinting?1:0)+(p.swim?6:0)));for(const[k,t]of WORN)if(o>=k&&s.cond<k)G.ui?.toast(t)}paint()}}};
  // skin tone and grime on the model's mask node
  let sig='';const C=new THREE.Color(),D=new THREE.Color('#6a5a4a');
  const paint=()=>{const p=G.player;if(!p?.ch||p.jayGear)return;const s=st(),k=s.face+(s.cond*20|0)+p.ch.root.id+(p.ch.maskId||'');if(k===sig)return;const n=p.ch.body.getObjectByName('mask');if(!n)return;sig=k;C.set(FACES[s.face].tint);const base=st.base??=new THREE.Color(FACES.anders.tint);n.traverse(o=>{if(o.isMesh)for(const m of[].concat(o.material)){if(!/skin|mask/i.test(m.name))continue;m.userData.c0??=m.color.clone();m.color.copy(m.userData.c0);if(!p.ch.pk){m.color.r*=C.r/base.r;m.color.g*=C.g/base.g;m.color.b*=C.b/base.b}m.color.lerp(D,(1-s.cond)*.35)}})};
  M.paint=paint;G.mask=M;G.bus.on('outfit',()=>{sig='';paint()});paint();return M}
