// People who only sit there: families behind the glass of the detention block.
import {W,PI,V} from './acts.js';
export function crowdSeated(F){const L=[['civ_m1',-.2],['civ_f1',.55],['civ_m4',1.4],['civ_f3',2.0]];L.forEach(([id,x],i)=>{const a=F.add(id,x,W(0,0,0).y+.12,4.55,PI+(i%2?.08:-.06));a.ch.groundY=()=>a.ch.pos.y;a.ch.pose(i%2?'sit':'sit_slump',{fade:0});a.ch.update(.7*i)})}
