// Modules of overhaul 3: started once, updated every tick, each safe on its own. A missing export is simply skipped. LEAD.
import {G} from './game.js';
import * as Events from '../world/events.js';
import * as Organs from '../combat/organs.js';
import * as FaceHit from '../combat/facehit.js';
import * as Hands from '../actors/hands.js';
import * as Fate from '../missions/fate.js';
import * as MyCar from '../vehicles/mycar.js';
import * as Combat from '../combat/combat.js';
const M=[[Events['initEvents'],Events['updateEvents']],[Organs['initOrgans'],Organs['updateOrgans']],[FaceHit['initFaceHit'],FaceHit['updateFaceHit']],[Hands['initHands'],Hands['updateHands']],[Fate['initFate'],Fate['updateFate']],[MyCar.initMycar,MyCar.updateMycar]],run=(f,dt)=>{try{f?.(dt)}catch(e){G.oops?.(e)}};
export const initMore=()=>{for(const [i] of M)run(i)},updateMore=dt=>{for(const [,u] of M)run(u,dt)},initCombat=()=>run(Combat.initCombat),updateCombat=dt=>run(Combat.updateCombat,dt);
