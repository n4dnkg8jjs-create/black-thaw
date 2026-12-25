// Shared game context. Systems register themselves here so modules never import each other in circles.
import {Emitter} from './util.js';
export const G={bus:new Emitter(),time:0,dt:0,paused:true,npcs:[],vehicles:[],settings:{quality:'medium',gore:'full',sens:1,volume:.8,music:.5,invertY:false,shake:1},flags:{},inside:null};
if(typeof window!=='undefined')window.G=G;
