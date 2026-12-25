// The guard of a closed ground is sent to look for him, just when he has done what nobody may see: closecall(H,S,o,q).
// o: the thing he worked on {x,y,z,use}. q: {who, ask, come, call, gone, seen, who2, bad, back, answer:[good,bad], strange:[good,bad]}, all of it what the guard says.
// Behind the thing is a dark place. Who stands still there is never found: that is a promise, not a matter of luck. Stepping out or answering is quicker, and can go wrong.
import * as THREE from 'three';
import {G} from '../core/game.js';import {GR} from '../core/physics.js';import {ground,tell} from './ground.js';
import {thing} from './things.js';
const V=(x,y,z)=>new THREE.Vector3(x,y,z),hy=Math.hypot,RADIO=7;
// the charge on its place, running: a small red light, and close by one hears it. a:{x,y,z,ry}. It stays until it goes off, and is there again when he tries once more
export function arm(S,a){S.armed=a;a.m=S.m;a.on=true;const b=thing('charge',{table:false}),e=new THREE.Mesh(new THREE.SphereGeometry(.014,8,6),new THREE.MeshBasicMaterial({color:0xff2a18}));b.g.position.set(a.x,a.y,a.z);b.g.rotation.y=a.ry;G.scene.add(b.g);b.settle?.();e.position.set(0,.13,0);b.g.add(e);
  const tk=G.audio.play('timer',{pos:V(a.x,a.y,a.z),loop:true,vol:.45}),m=S.m;let had=false;const off=()=>{if(!a.on)return;a.on=false;tk?.stop?.();G.scene.remove(b.g)};S.bag.push(off);
  (S.near??=[]).push(()=>{if(S.fuses?.length)had=true;if(S.m!==m||had&&!S.fuses?.length){off();return true}e.visible=G.time%1<.16;return false})}
export function closecall(H,S,o,q){const P=G.player,n=S.gd?.l.find(n=>n&&!n.dead&&!n.out&&!n.gone&&!n.wnd&&!n.fight&&!n.law&&n.state!=='combat');if(!n||G.heat.lvl>=1)return null;
  // which way is behind it: away from the side the guard is on
  const ux=o.use.x-o.x,uz=o.use.z-o.z,ul=hy(ux,uz)||1,side=(n.ch.pos.x-o.x)*ux+(n.ch.pos.z-o.z)*uz>=0?1:-1/* he comes from this side and stays on it: the thing is always between the two */,fx=ux/ul*side,fz=uz/ul*side,r=G.phys.ray({x:o.x-fx*7,y:P.ch.pos.y+1,z:o.z-fz*7},{x:fx,y:0,z:fz},7.5,GR.WORLD),b=r?.d??r?.t??4.2,k=7-b+.85;
  const y=P.ch.pos.y,hide={x:o.x-fx*k,y,z:o.z-fz*k},stop={x:o.x+fx*7.5+fz*1.2,z:o.z+fz*7.5-fx*1.2},say=(a,l)=>a&&S.say([[l||q.who||'Policeman',a]]);
  let st='come',t=0,T=0,seen=0,done=false,busy=false;n.called=true;n.lamp=true;n.nm=q.who||n.nm;n.path=null;n.state='hold';const f=S.fuses?.at(-1);
  const free=()=>{P.shade=false;n.called=n.lamp=n.scripted=false;n.look=null;n.path=null};S.bag.push(free);
  const end=()=>{if(done)return;done=true;free();for(const p of S.spots||[]);};
  const answer=async()=>{if(busy||done)return;busy=true;st='talk';P.shade=false;n.scripted=true;n.look=P.ch.pos;const tok=S.tok,known=ground.ok,A=known?q.answer:q.strange;n.goal(P.ch.pos.x+(n.ch.pos.x-P.ch.pos.x)*.25,P.ch.pos.z+(n.ch.pos.z-P.ch.pos.z)*.25,1.5);
    const off=()=>S.tok!==tok||done||n.dead||n.out||n.wnd;await G.ui.idle();const text=known?q.seen:q.who2;await G.ui.line(q.who||'Policeman',text);if(off())return end();
    const c=await G.ui.choice(text,A.map((label,i)=>({id:i?'bad':'good',label})));if(off())return end();
    if(c.id==='good'){G.state.flags[ground.g?.flag||S.m.ground.flag]=S.m.ground.ok[0];await G.ui.line(q.who||'Policeman',q.fine);return end()}
    if(known){/* he comes round and looks */n.goal(o.use.x+fx*.9,o.use.z+fz*.9,2.2);const t1=G.time+9;while(!off()&&G.time<t1&&hy(n.ch.pos.x-o.use.x,n.ch.pos.z-o.use.z)>2.4)await new Promise(r=>setTimeout(r,120));if(off())return end();n.look=V(o.x,y,o.z);await G.ui.line(q.who||'Policeman',q.bad);if(off())return end();delete G.state.flags[S.m.ground.flag];end();tell(n,'trespass',P.ch.pos);return}
    await G.ui.line(q.who||'Policeman',q.back);end();const t2=G.time+22;(S.near??=[]).push(()=>{if(n.dead||n.out||n.gone||S.tok!==tok)return true;if(G.time<t2)return false;tell(n,'trespass',P.ch.pos);return true})};
  S.prompt({x:hide.x,y,z:hide.z,r:2.2,hold:.25,pri:2,label:'Answer him',off:()=>done||busy||st==='leave'||hy(n.ch.pos.x-P.ch.pos.x,n.ch.pos.z-P.ch.pos.z)>16,fn(){answer()}});
  say(q.ask,'Dispatch');say(q.come);
  return{hide,n,update(dt){if(done)return true;t+=dt;T+=dt;if(f&&f.t<G.time+100)f.t=G.time+100;/* the clock is no part of this */if(n.dead||n.out||n.wnd||n.gone||n.fight||n.law||n.state==='combat'||G.heat.lvl>=2){end();return true}
      const p=P.ch.pos,c=n.ch.pos,h=hy(p.x-hide.x,p.z-hide.z);P.shade=!busy&&(T<RADIO||h<1.9&&!P.torchOwn&&hy(P.ch.vel.x,P.ch.vel.z)<1.1);if(busy)return done;/* he hears them out first, and looks at nothing meanwhile */if(T<RADIO){n.state='hold';n.path=null;return false}
      if(!P.shade&&hy(p.x-c.x,p.z-c.z)<15&&n.canSee(p,15)){if((seen+=dt)>.5&&ground.ok){answer();return false}}else seen=0;
      if(st==='come'){n.state='hold';if(!n.path||n.arr)n.goal(stop.x,stop.z,1.75);if(hy(c.x-stop.x,c.z-stop.z)<1.3||T>38){st='look';t=0;n.path=null;say(q.call)}}
      else if(st==='look'){n.state='hold';const a=Math.sin(t*.95)*4.6;n.look=V(o.x-fx*2+fz*a,y,o.z-fz*2-fx*a);if(t>8.5){st='leave';t=0;say(q.gone);n.look=null;n.goal(stop.x+fx*14,stop.z+fz*14,1.4)}}
      else if(t>2.6)end();return done},
    marks:()=>busy?[]:[{x:hide.x,y:hide.y,z:hide.z,r:1.5},{x:n.ch.pos.x,y:n.ch.pos.y+2,z:n.ch.pos.z,foe:1}],prog:()=>null,
    get obj(){return q.obj},get note(){return busy?null:hy(P.ch.pos.x-hide.x,P.ch.pos.z-hide.z)<1.9?P.torchOwn?'Put your torch out':'He cannot see you here. Stand still':'Get behind the transformer and stand still'}}}
