// Gestures for people on duty. The named poses come from js/actors/clips.md; an unknown one simply leaves the body as it is.
import {G} from '../core/game.js';
export function gest(n,name,o){const g=name||null;n.gst??=null;if(n.gst===g&&(!g||n.ch.full||G.time-n.gstT<.6))return;n.gst=g;n.gstT=G.time;if(!n.ch.pose)return;try{if(g)n.ch.pose(g,o);else n.ch.pose(null)}catch(e){G.oops?.(e)}}
export const speak=(n,t,gap)=>{if(!n||n.dead)return false;n.mute=0;return n.speak(t,gap)};
// a line that must be heard, whoever talked last
export const shout=(n,k)=>{if(!n||n.dead)return false;n.mute=0;return n.say(k,true)};
