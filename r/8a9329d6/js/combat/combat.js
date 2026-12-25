// Starts and updates everything of the fighting and carrying: Second Heart, thrown things, armour, the bag, tools, the torch. Called once per frame with real time.
import {G} from '../core/game.js';
import * as Sense from './sense.js';import * as Throw from './throw.js';import * as Armor from './armor.js';import * as Loot from './loot.js';import * as Tools from './tools.js';import * as Torch from './torchlight.js';import * as Kill from './killcam.js';
const safe=(f,...a)=>{try{f?.(...a)}catch(e){G.oops?.(e)}};
export function initCombat(){safe(Armor['initArmor']);safe(Loot['initLoot']);safe(Tools['initTools']);safe(Sense['initSense']);safe(Kill['initKillcam']);safe(Throw['initThrow']);safe(Torch['initTorchlight'])}
export function updateCombat(rd){const dt=G.dt||0;safe(Sense['updateSense'],rd);safe(Throw['updateThrow'],dt);safe(Armor['updateArmor'],dt);safe(Loot['updateLoot'],dt);safe(Tools['updateTools'],dt);safe(Torch['updateTorchlight'],rd)}
