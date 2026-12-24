// What the people of each district think of him: G.state.goodwill, -100..100. Above 25 they warn and hide him, below -25 they inform.
import {G} from '../core/game.js';import * as L from '../world/layout.js';
export const DISTRICTS=['Old Town','Centre','Northgate','Foundry','Harbour','Research','Outskirts'];
const at=d=>d&&DISTRICTS.includes(d)?d:(()=>{const p=G.player?.vehicle?.pos||G.player?.ch?.pos,q=p?L.district(p.x,p.z):'Old Town';return DISTRICTS.includes(q)?q:'Outskirts'})();
const book=()=>{const g=G.state.goodwill??={};for(const d of DISTRICTS)if(typeof g[d]!=='number')g[d]=0;return g};
export function initGoodwill(){if(G.goodwill?.add)return G.goodwill;
  const A={districts:DISTRICTS,get:d=>book()[at(d)],
    add(d,n,why=''){const g=book(),k=at(d),o=g[k];g[k]=Math.max(-100,Math.min(100,Math.round((o+n)*10)/10));if(g[k]!==o)G.bus.emit('goodwill',k,g[k],n,why);return g[k]},
    // 1 = they look after him, -1 = they would hand him over
    mood(d){const v=book()[at(d)];return v>=25?1:v<=-25?-1:0}};G.goodwill=A;
  const near=(n,why,v)=>{const p=n.ch?.pos;A.add(p?L.district(p.x,p.z):null,v,why)};
  // hurting ordinary people costs; what is done to J.A.Y. does not
  G.bus.on('hit',o=>{const n=o?.npc;if(!n||o.src!==G.player||n.jay||n.ally||n.gwH||n.foul)return;n.gwH=1;near(n,'hurt',-2)});
  G.bus.on('npcOut',(n,src)=>{if(src===G.player&&!n.jay&&!n.ally&&!n.foul)near(n,'hurt',-3)});
  G.bus.on('npcDead',(n,src)=>{if(src===G.player&&!n.jay&&!n.ally&&!n.foul)near(n,'hurt',-9)});
  // a car taken from somebody at the wheel. Parked cars are nobody's grief for long, J.A.Y. cars nobody's at all
  G.bus.on('pulled',(n,pl)=>{if(n&&!n.jay)near(n,'driver',-3)});
  G.bus.on('carjack',v=>{if(v?.d?.jay)A.add(null,1.5,'rob_jay');else if(v?.pos&&!v.occ?.[0])A.add(null,-.5,'driver')});
  // a till emptied: licensed J.A.Y. shops, tax offices and pay vans cost nothing with the neighbours, a small owner does
  G.bus.on('robbed',o=>A.add(o?.district,o?.jay?2:-10,o?.jay?'rob_jay':'rob_small'));
  return A}
