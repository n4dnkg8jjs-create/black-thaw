// Sitting at a table with several people who all talk. He eats with them, answers, asks, and is believed or not.
// {t:'dinner', at:'room:seat_me', along?, guests:[{who,char,at,stand?}], rounds:[{say:[lines], text, options:[{id,label,say,set?,sus?,needs?}]}], after?}
// Every answer that does not fit the man he says he is costs trust. At three the captain asks him to come outside. ways.js adds this to the other steps.
import * as THREE from 'three';
import {G} from '../core/game.js';import {Rig,face,head} from '../scenes/cine.js';import {looks,who} from './cast.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
export function table(H){const{place,ok,settleAt}=H,T={};
  T.dinner=(S,s)=>{const p=place(s.at),P=G.player,tok=S.tok,F=()=>G.state.flags,L=[];let done=false,run=false,st=0;const chair=o=>({x:o.thing?.x??o.x,y:o.y,z:o.thing?.z??o.z,yaw:(o.yaw||0)+(s.along?0:Math.PI)});/* along: chairs that look at the wall, as at the barber's; stand: {x,z} from his place, on his feet */
    for(const g of s.guests){const q=chair(place(g.at));let n=G.npcs.find(n=>n.nm===who(g.who)?.key&&!n.dead&&!n.gone&&!S.crew.includes(n));if(!n)n=G.spawner.make(g.char,q,{state:'hold',hostile:false,brave:true,god:true,weapon:null,...looks(g.who,g.char)});n.nm=who(g.who)?.key||g.who;n.keep=n.scripted=n.jayTalk=true;n.path=null;n.state='hold';if(g.stand){q.x+=g.stand[0];q.z+=g.stand[1];q.yaw=g.stand[2]??q.yaw;n.pin=true;n.up=true}n.ch.pos.set(q.x,q.y,q.z);settleAt(n,{...q,sit:!g.stand});S.own(n);L.push(n)}
    const mine=chair(p),rig=new Rig();let speaker=null,wide=0,last='';
    const cam=(ch,kind)=>{const h=head(ch,V()),y=ch.yaw,f=V(Math.sin(y),0,Math.cos(y)),r=V(-f.z,0,f.x),k=(ch===P.ch?1:-1)*(kind==='alt'?-1:1);
      if(kind==='wide'){const c=V((mine.x+L[0].ch.pos.x)/2,p.y+1.02,(mine.z+L[0].ch.pos.z)/2),m=V(Math.sin(mine.yaw),0,Math.cos(mine.yaw)),e=c.clone().addScaledVector(m,-2.3).addScaledVector(V(-m.z,0,m.x),1.9).add(V(0,.95,0));rig.cut({p:e,l:c,fov:46,to:{p:e.clone().lerp(c,.08),fov:44},time:9,hand:.4});return}
      const e=h.clone().addScaledVector(f,1.22).addScaledVector(r,.42*k).add(V(0,.05,0)),l=h.clone().add(V(0,-.07,0));rig.cut({p:e,l,fov:31,to:{p:e.clone().lerp(l,.06),fov:30},time:8,hand:.5})};
    const GES=['talk1','talk2','explain','hand_chest','shrug'];
    const say=async l=>{for(const[w,t,c]of l||[]){if(S.tok!==tok)return false;if(!ok(c,F()))continue;const n=w==='Elias'?null:L.find(n=>n.nm===(who(w)?.key||w)),ch=w==='Elias'?P.ch:n?.ch;if(ch){if(w!==last)cam(ch,++wide%6===0?'wide':wide%2?'':'alt');last=w;const v=G.voice?.line?.(w,t,{npc:n,pos:ch.pos})||0,sec=v||1.1+t.length*.052;try{face(ch)?.hi?.(true);face(ch)?.say?.(sec)}catch{}if(ch.has?.(GES[0])&&t.length>34)ch.gesture?.(GES[Math.random()*GES.length|0],{k:.6});for(const o of[P,...L]){if(o.ch!==ch)o.ch.lookAt?.(head(ch,V()))}ch.lookAt?.(head(ch===P.ch?L[0].ch:P.ch,V()))}
        await G.ui.line(w,t)}return S.tok===tok};
    const off=()=>{if(!st)return;st=0;G.cineCam=null;G.cine=false;P.poseLock=false;P.ch.seated=false;P.ch.stop?.(.3);P.ch.lookAt?.(null);P.teleport(p.x,p.y+.02,p.z,p.yaw);P.snap=true};S.clean(()=>{off()});
    const go=async()=>{run=true;await G.ui.fade?.(1);if(S.tok!==tok)return;st=1;P.equip?.('hands');P.poseLock=true;G.cine=true;P.teleport(mine.x,mine.y+.01,mine.z,mine.yaw);P.ch.yaw=mine.yaw;P.ch.seated=true;P.ch.play('Sitting_Idle_Loop',{loop:true,fade:.05});G.cineCam=dt=>rig.apply(dt);cam(P.ch,'wide');await G.ui.fade?.(0);
      for(const r of s.rounds){if(!ok(r.needs,F()))continue;if(!await say(r.say))return;if(r.options){const l=r.options.filter(o=>ok(o.needs,F()));cam(P.ch,'');last='';const o=await G.ui.choice(r.text,l);if(S.tok!==tok)return;if(!o)continue;if(r.flag)F()[r.flag]=o.id;if(o.set)F()[o.set]=true;if(!await say(o.say))return;if(o.sus){F().trust=(F().trust||0)+o.sus;if(F().trust>=(s.limit||3)){await say(s.caught||[]);off();S.fail('They did not believe you');return}}}}
      await G.ui.fade?.(1);off();await G.ui.fade?.(0);done=true};
    S.prompt({x:p.x,y:p.y,z:p.z,r:1.9,hold:.4,pri:1,label:s.label||'Sit down',fn(me){me.dead=true;go().catch(e=>{G.oops?.(e);off();done=true})}});
    return{at:p,update(){for(const n of L)if(!n.up&&!n.gone&&!n.ch.full&&!n.dead)n.ch.play('Sitting_Idle_Loop',{loop:true});return done},marks:()=>run?[]:[{x:p.x,y:p.y,z:p.z,r:1.2}],prog:()=>run&&s.rounds.some(r=>r.options?.some(o=>o.sus))?['They believe you','They are not quite sure about you','They do not believe you'][Math.min(2,F().trust||0)]:null}};
  return T}
