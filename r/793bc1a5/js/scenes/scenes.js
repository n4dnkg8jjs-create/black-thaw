// Cutscene player: one at a time, always skippable by holding a key, always leaves the game in a clean state.
import {G} from '../core/game.js';import {initTalk,updateTalk} from './talk.js';
// a scene is listed here once its file is finished, so G.scenes.has(id) can be trusted
const LOAD={opening:()=>import('./films/opening.js'),booked:()=>import('./booked.js'),press:()=>import('./press.js'),misha:()=>import('./films/misha.js'),strapped20:()=>import('./films/strapped20.js'),cell:()=>import('./films/cell.js'),sergei:()=>import('./films/sergei.js'),anton:()=>import('./films/anton.js'),shed:()=>import('./films/shed.js'),reyes:()=>import('./films/reyes.js'),onair:()=>import('./films/onair.js'),embassy:()=>import('./films/embassy.js'),blackthaw:()=>import('./films/blackthaw.js'),ice:()=>import('./films/ice.js'),end_water:()=>import('./films/end_water.js'),end_thaw:()=>import('./films/end_thaw.js')};
let cur=null,held=0,rest=0; // rest: the scene is over, but what it leads to (the last save, the safehouse) is still being set up
export function initScenes(){initTalk();const S=G.scenes={on:false,canSkip:true,id:null,k:0,has:id=>!!LOAD[id],get run(){return cur?.run},
  async play(id,opts={}){if(cur||rest||!LOAD[id])return false;const pl=G.player,seen=G.state.seen??={},tok=cur={id,dead:false,skip:false};S.on=true;S.id=id;S.canSkip=id!=='press'||!!seen[id]||!!opts.skippable;S.k=held=0;G.talk?.close?.();G.ui.close?.();G.ui.clearTalk?.();G.audio.mood?.({press:'tense',booked:'question',misha:'sorrow',strapped20:'tense',cell:'question',sergei:'question',anton:'tense',reyes:'sorrow',onair:'tense',embassy:'tense',blackthaw:'tense',ice:'tense',end_water:'sorrow',end_thaw:'sorrow'}[id]||null);G.cine=true;const zone=G.ui.zone;G.ui.zone=()=>{};
    let r=true;try{const m=await LOAD[id]();const run=m.default(tok,opts);tok.run=run;if(tok.skip)run.skip();r=await run.done}catch(e){G.oops?.(e)}
    finally{try{tok.run?.clean?.()}catch(e){G.oops?.(e)}tok.dead=true;cur=null;G.ui.clearTalk?.();G.audio.mood?.(null);G.ui.zone=zone;S.on=false;S.id=null;G.cine=false;G.cineCam=null;seen[id]=(seen[id]||0)+1;pl.snap=true;pl.fov=62;G.camera.fov=62;G.camera.up.set(0,1,0);G.camera.updateProjectionMatrix()}
    rest++;try{await tok.run?.after?.()}catch(e){G.oops?.(e)}finally{rest--}return r},
  skip(){if(cur&&S.canSkip){cur.skip=true;cur.run?.skip?.()}}};
  return S}
export function updateScenes(dt){updateTalk(dt);G.stats?.update?.(dt);const S=G.scenes;if(!cur)return;
  if(cur.run)cur.run.update(dt);
  // hold E, Enter or the left button for a second to skip. The interface shows the ring when it is there
  if(S.canSkip&&!G.ui.talk){const d=G.input.down;held=d.has('use')||d.has('Enter')||d.has('jump')?held+dt:0;S.k=Math.min(1,held/1.1);if(held>1.1){held=0;S.skip()}}}
