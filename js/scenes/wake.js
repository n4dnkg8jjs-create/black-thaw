// How a new game begins: Elias sits in the armchair by the stove in the shelter, gets up, and the player has him. No film, no words, under three seconds.
import {G} from '../core/game.js';import {Y0} from '../world/interior.js';import {hideout} from '../world/hideout.js';import {startAtHome} from '../world/rooms.js';
const zz=s=>new Promise(r=>{const t=G.time;const f=()=>G.time-t>=s?r():setTimeout(f,window.manual?0:12);f()});
const AT=[3.75,3.25],YAW=Math.PI-.55,OUT=.62; // room metres: the armchair, the way it faces, how far in front of it he stands
export async function wake(){const p=G.player,ch=p.ch,F=document.querySelector('#fade');if(!startAtHome())return false;const black=(v,ms)=>{if(!F)return;F.style.transition=ms?`opacity ${ms}ms linear`:'none';void F.offsetWidth;F.style.opacity=v};
  const sx=Math.sin(YAW),cz=Math.cos(YAW),x=AT[0]-hideout.size[0]/2,z=AT[1]-hideout.size[1]/2,a=[x+sx*.02,z+cz*.02],b=[x+sx*OUT,z+cz*OUT];
  black(1,0);p.poseLock=true;try{p.teleport(a[0],Y0,a[1],YAW);p.yaw=YAW;p.pitch=-.10;p.snap=true;ch.pose('sit',{fade:0});await zz(.35);black(0,650);await zz(.95);
    ch.pose('stand_up',{fade:.01});G.audio.play('chair_creak',{vol:.3});const t0=G.time;for(let k=0;k<1;){await zz(.001);k=Math.min(1,(G.time-t0)/.85);const e=k*k*(3-2*k);ch.pos.x=a[0]+(b[0]-a[0])*e;ch.pos.z=a[1]+(b[1]-a[1])*e}p.teleport(b[0],Y0+.02,b[1],p.yaw)}
  finally{ch.pose(null,{fade:.25});p.poseLock=false;black(0,0);if(F)F.style.transition=''}return true}
