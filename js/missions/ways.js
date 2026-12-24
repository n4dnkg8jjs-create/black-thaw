// Steps of the first act that need more than one answer: several ways to do one thing, a blast that takes the light with it, a boat that comes in, two men who have to be got rid of.
// ways(H) gets the helpers of steps.js and returns step handlers of the usual shape {update(dt),marks(),prog(),note}.
import * as THREE from 'three';
import {G} from '../core/game.js';import {rand} from '../core/util.js';import {Rig} from '../scenes/cine.js';import {SPOTS} from '../world/setpieces.js';import {near as propsNear,knock} from '../world/props.js';import {looks,who} from './cast.js';import {cranes} from './crane.js';import {roads} from './road.js';import {table} from './dinner.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),hy=Math.hypot;
const ppos=()=>G.player.vehicle?G.player.vehicle.pos:G.player.ch.pos;
// a picture of something that happens far away, cut in for a few seconds: shots [{p:[x,y,z],l:[x,y,z],to?:[x,y,z],fov?,t,on?}]. Not while he is being shot at
export async function aside(shots){if(G.cine||G.heat.lvl>=2||G.player.dead)return false;const P=G.player,v=P.vehicle,f0=G.focus,rig=new Rig();G.cine=true;P.god0=P.god;P.god=true;if(v?.b)v.b.setLinvel({x:0,y:0,z:0},true);if(v){v.in.t=0;v.in.b=1}
  try{for(const s of shots){const p=V(...s.p),l=V(...s.l);rig.cut({p,l,fov:s.fov||46,to:{p:s.to?V(...s.to):p.clone().lerp(l,.03),fov:s.fov2||s.fov||44},time:s.t+.8,ease:false});G.focus=V(...(s.focus||s.l));G.cineCam=dt=>rig.apply(dt);G.cineCam(0);s.on?.();await G.ui.wait(s.t)}}
  finally{G.cineCam=null;G.cine=false;P.god=P.god0;G.focus=f0;P.snap=true}return true}
export function ways(H){const{place,spot,squad,farSpot,unseen,dist,near,alive,lm,mmss,ok,stand,later,STEPS,bring}=H,T={};
  // ---- one thing, several ways. {ways:[{id,t,...a step of its own,obj?,done?,quiet?}],flag}. The first one that is finished counts, and the others close ----
  T.any=(S,s)=>{const F=G.state.flags,l=s.ways.filter(w=>ok(w.needs,F)).map(w=>{const ps=[],arr=S.m.steps.slice();arr[S.i]=w;const m=Object.create(S.m,{steps:{value:arr}});
      const q=new Proxy(S,{get:(o,k)=>k==='prompt'?p=>{ps.push(p);return S.prompt(p)}:k==='m'?m:o[k],set:(o,k,v)=>{o[k]=v;return true}});return{w,ps,h:STEPS[w.t](q,w),shut:false}});
    if(s.squad)squad(S,place(s.squadAt||s.at),s.squad,{range:s.range||9,min:3});
    const p0=o=>{const a=o.h.at||o.h.marks?.()[0];return a?dist(a):1e9},shut=o=>{o.shut=true;for(const p of o.ps)p.dead=true;o.h.end?.()};let cur=null,t=0;
    const S1={update(dt){if((t-=dt)<0){t=.3;const c=l.filter(o=>!o.shut&&!o.w.quiet&&o.w.obj&&p0(o)<(o.w.near||16)).sort((a,b)=>p0(a)-p0(b))[0]||null;if(c!==cur){cur=c;G.ui.objective(c?c.w.obj:s.obj)}}
        for(const o of l){if(o.shut)continue;let d=false;d=o.h.update(dt);if(o.h.shut){shut(o);if(o.w.shut)S.say(o.w.shut);cur=null;t=0;G.ui.objective(s.obj);if(!l.some(q=>!q.shut&&!q.w.quiet)){S.fail(s.none||'There is no other way');return false}continue}
          if(d){if(s.flag)F0()[s.flag]=o.w.id;G.bus.emit('way',s.flag,o.w.id);for(const q of l)if(q!==o&&!q.shut)shut(q);if(o.w.done)S.say(o.w.done);S1.took=o.w.id;return true}}return false},
      marks:()=>l.filter(o=>!o.shut&&!o.w.quiet).flatMap(o=>o.h.marks?.()||[]),prog:()=>(cur||l.find(o=>!o.shut))?.h.prog?.()||null,get note(){return cur?.h.note||null},end(){for(const o of l)if(!o.shut)o.h.end?.()},allies:()=>l.flatMap(o=>o.h.allies?.()||[]),ways:l};
    return S1};
  const F0=()=>G.state.flags;
  // ---- a real panel of a fence, cut through and pushed over ----
  T.cutfence=(S,s)=>{const p=place(s.at);let b=null,bd=1e9;propsNear(p.x,p.z,s.r||14,t=>{if(t.id!=='fence_panel')return;const d=hy(t.x-p.x,t.z-p.z);if(d<bd){bd=d;b=t}});if(!b){G.oops?.(new Error('no fence at '+JSON.stringify(s.at)));return{at:p,update:()=>true,marks:()=>[]}}
    const n=[Math.sin(b.yaw),Math.cos(b.yaw)],k=(p.x-b.x)*n[0]+(p.z-b.z)*n[1]>=0?1:-1,at={x:b.x+n[0]*k*.7,y:p.y,z:b.z+n[1]*k*.7},o={at,done:false,cut:false,update(){if(o.cut&&!o.done){const c=ppos(),i=((c.x-b.x)*n[0]+(c.z-b.z)*n[1])*k;if(i<-.9&&hy(c.x-b.x,c.z-b.z)<7)o.done=true}return o.done},marks:()=>[{x:b.x,y:p.y,z:b.z,r:1.3}],get note(){return o.cut?'Go through the gap':null}};
    H.quiet(S,at,s.label||'Cut the fence',s.time||3.4,()=>{o.cut=true;G.audio.play('mech_bolt',{pos:V(b.x,1,b.z),vol:.5,rate:1.4});if(!b.gone)knock(b,-n[0]*k*.7,.1,-n[1]*k*.7);G.toxin?.meltables&&0},{anim:'Fixing_Kneeling',r:2,see:12});return o};
  // ---- get clear of something that is about to go up. The clock is the one that was set with the charge; once he is far enough it does not make him wait ----
  T.blast=(S,s)=>{const p=place(s.at),r=s.r||48,Z=s.power,W=(SPOTS[String(s.at).replace('spot.','').split('/')[0]]||[])[+String(s.at).split('/')[1]||0],c=W?V(W[0],W[1]+.6,W[2]):V(p.x,p.y+1,p.z);let st=0;
    if(!S.fuses?.length)later(S,[stand(S,p,s.what||'transformer',0,1)],p,s.time||120);const f=S.fuses.at(-1),go0=f.go0=f.go0||f.go;f.go=()=>{};// it goes when the picture is ready
    const watch=n=>n&&!n.gone&&!n.dead&&hy((n.root?.x??n.ch.pos.x)-c.x,(n.root?.z??n.ch.pos.z)-c.z)<13;
    const boom=async()=>{st=1;const down=S.down;S.fuses=(S.fuses||[]).filter(q=>q!==f);const bang=()=>{go0();G.fx.explode(V(c.x,c.y+1.4,c.z),7,140,G.player);G.fire?.pool?.(V(c.x,p.y+.1,c.z+.4),2.2,70,{h:2.4});G.audio.play('explosion',{vol:.7});G.shake?.(.5);if(down&&s.kills){const w=watch(down);G.state.flags[w?s.kills:s.saves||'bystander_saved']=true;if(w)down.hurt?.(999,'torso',null,null)}
        for(const n of G.npcs)if(n.jay&&n.hostile&&!n.dead&&!n.out&&hy(n.ch.pos.x-c.x,n.ch.pos.z-c.z)<60&&n.state!=='combat'){n.state='investigate';n.heard=V(c.x,p.y,c.z+6);n.invT=0;n.alert=.7}};
      const hy0=[0,0,0];const seen=await aside([{p:[c.x+13,p.y+3.2,c.z+21],l:[c.x,c.y+1.2,c.z],t:2.1,fov:50,on:()=>setTimeout(bang,420)},...(Z?[{p:[34,8.5,612],l:[52,9,400],to:[38,7.6,604],fov:50,t:6.4,on:()=>{G.power.show(Z);setTimeout(()=>{G.power.cut(Z)},1500)}}]:[])]).catch(e=>{G.oops?.(e);return true});
      G.power?.hide?.();if(!seen){bang();if(Z)G.power.cut(Z)}if(Z&&!G.state.flags['power_'+Z])G.power.cut(Z);if(s.after)S.say(s.after);S.fuses=[];st=2};
    return{at:p,get left(){return f.t-G.time},update(){if(st===0){const d=dist(p);if(d>r&&f.t-G.time>4)f.t=G.time+4;if(G.time>=f.t&&!G.cine)boom().catch(e=>{G.oops?.(e);st=2})}return st===2},marks:()=>[],prog:()=>st?null:mmss(f.t-G.time),get note(){return st?null:dist(p)<r?`${Math.max(0,Math.round(r-dist(p)))} m to go`:null}}};
  // ---- men who stand where he wants to be: put them out, or make them walk off. {at,squad,r,lures:[{do,at,what,label}]} ----
  T.unwatch=(S,s)=>{const p=place(s.at),r=s.r||26,l=squad(S,p,s.squad,{range:5,r:4,min:1}),L=(s.lures||[]).map(q=>({q,p:place(q.at),done:false}));let calm=0,far=false;
    for(const o of L){const w={do:q0(o.q.do),at:o.q.at,what:o.q.what,label:o.q.label};const h=STEPS.work(S,{t:'work',items:[w],obj:s.obj,rules:{}});o.h=h}
    const pull=o=>{G.bus.emit('noise',V(o.p.x,o.p.y+1,o.p.z),70,G.player);for(const n of alive(l))if(n.state!=='combat'){n.scripted=false;n.state='investigate';n.heard=V(o.p.x+rand(-2,2),o.p.y,o.p.z+rand(-2,2));n.invT=0;n.alert=.8;n.home?.set?.(o.p.x,o.p.y,o.p.z)}if(o.q.said)G.ui.line(o.q.said[0],o.q.said[1])};
    function q0(d){return d||'push'}
    return{at:p,squad:l,update(dt){for(const o of L)if(!o.done&&o.h.update(dt)){o.done=true;pull(o)}const a=alive(l).filter(n=>!n.out&&!n.wnd),here=a.filter(n=>hy(n.ch.pos.x-p.x,n.ch.pos.z-p.z)<r);if(here.length||G.heat.lvl>=2){calm=0;return false}calm+=dt;return calm>1.6},
      marks:()=>[...lm(l.filter(n=>!n.out&&!n.wnd&&hy(n.ch.pos.x-p.x,n.ch.pos.z-p.z)<r)),...L.filter(o=>!o.done).flatMap(o=>o.h.marks())],prog:()=>{const n=alive(l).filter(n=>!n.out&&!n.wnd&&hy(n.ch.pos.x-p.x,n.ch.pos.z-p.z)<r).length;return n?`${n} at the landing`:G.heat.lvl>=2?'Lose the police first':null}}};
  // ---- a boat comes in without lights and lets people off. {at,who:[...],char?,berth?:{x,z,yaw}} He has to take the line ----
  T.land=(S,s)=>{const p=place(s.at),b=s.berth||{x:p.x,z:p.z+6,yaw:Math.PI/2},a={x:b.x-62,z:b.z+120},Vh=H.Vehicle;let k=0,v=null,st=0,t=0,l=[],i=0,pr=null;
    v=new Vh('boat',a.x,a.z,Math.atan2(b.x-a.x,b.z-a.z));v.keep=v.mission=true;v.sl='dark';S.ownV(v);const mk=(w,c)=>{const n=G.spawner.make(c,v.pos,{hostile:false,weapon:null,god:true,brave:true,...looks(w,c)});n.nm=who(w)?.key||w;n.keep=n.scripted=n.jayTalk=true;S.own(n);return n};
    const drv=mk('Gunnar','civ_m5');v.put(drv,0);l=s.who.map((w,i)=>{const n=mk(w,who(w)?.char||'civ_m1');v.put(n,i+1);return n});
    const steer=(x,z,yw)=>{v.b.setLinvel({x:0,y:v.lv.y,z:0},true);v.b.setTranslation({x,y:v.pos.y,z},true);v.b.setRotation({x:0,y:Math.sin(yw/2),z:0,w:Math.cos(yw/2)},true)};
    return{at:p,update(dt){if(st===0){k=Math.min(1,k+dt/(s.time||16));const e=1-(1-k)**1.8,x=a.x+(b.x-a.x)*e,z=a.z+(b.z-a.z)*e,y0=Math.atan2(b.x-a.x,b.z-a.z);steer(x,z,k<.8?y0:y0+(b.yaw-y0)*((k-.8)/.2));if(k>=1&&!pr)pr=S.prompt({x:p.x,y:p.y,z:p.z,r:4.5,hold:1.2,pri:-1,anim:'pull_heavy',label:'Take the line and pull them in',fn(me){me.dead=true;st=1;G.audio.play('cloth',{vol:.8})}});return false}
        steer(b.x,b.z,b.yaw);t-=dt;if(st===1){if(t<0){t=.9;const n=l[i];if(!n){st=2;t=2.4;return false}i++;v.take?.(n);const q=spot(p,2.6,.7);n.ch.pos.set(q.x,q.y??p.y,q.z);n.ch.yaw=Math.atan2(G.player.ch.pos.x-q.x,G.player.ch.pos.z-q.z);n.scripted=false;n.ally=n.o.ally=n.o.follow=true;n.o.god=true;n.state='idle';n.maxHp=n.hp=170;n.o.idx=S.crew.length;S.crew.push(n);G.audio.play('step_wood',{pos:n.ch.pos,vol:.8})}return false}
        if(st===2&&t<0){st=3;S.near??=[];let q=0;const v1=v;S.near.push(()=>{if(v1.gone)return true;q+=G.dt;const u=Math.min(1,q/14);const e=u*u;v1.b.setTranslation({x:b.x-70*e,y:v1.pos.y,z:b.z+130*e},true);if(u>=1||q>16){v1.remove();return true}return false})}return st===3},
      marks:()=>[{...p,r:1.4}],prog:()=>st===0&&k<1?`The boat is ${Math.round(Math.hypot(v.pos.x-p.x,v.pos.z-p.z))} m away`:null,allies:()=>S.crew,get note(){return k<1?'They are coming in':null}}};
  // ---- on a bus as one of the passengers, with the man one is following on board. {at,to,with:{who,char},hear:[lines]} ----
  T.ride=(S,s)=>{const p=place(s.at),e=place(s.to),P=G.player,r=H.roadside(p),v=new H.Vehicle('bus',r.x,r.z,r.yaw);v.keep=v.mission=true;v.locked=false;S.ownV(v);const dr=G.spawner.make('worker',v.pos,{hostile:false,weapon:null,god:true});dr.keep=dr.scripted=true;v.put(dr,0);S.own(dr);
    const mk=(c,o)=>{const n=G.spawner.make(c,spot(p,3,.5),{state:'hold',hostile:false,weapon:null,god:true,brave:true,...o});n.keep=n.scripted=true;S.own(n);return n},n=mk(s.with.char,looks(s.with.who,s.with.char));n.nm=who(s.with.who)?.key||s.with.who;const more=(s.others||[]).map(c=>mk(c,{}));let st=0,t=0,d=null,wait=26,told=false,far=0;
    const door=()=>{const f=v.fwd(),L=v.d.s;return{x:v.pos.x-f.z*(L[0]+.7)+f.x*L[2]*.55,y:0,z:v.pos.z+f.x*(L[0]+.7)+f.z*L[2]*.55}},get=()=>{more.forEach((m,i)=>!m.vehicle&&v.put(m,3+i));if(!n.vehicle)v.put(n,1)};
    const pr=S.prompt({get x(){return door().x},get y(){return P.ch.pos.y},get z(){return door().z},r:2.6,hold:.3,pri:1,label:'Get on the bus',off:()=>st!==1,fn(me){me.dead=true;P.preEnter?.(v);v.put(P,s.seat||4);P.vseat=s.seat||4;P.col.setEnabled(false);P.ch.play?.('Sitting_Idle_Loop',{loop:true});st=2;t=0;d=new H.Driver(v,{speed:s.speed||12.5});d.go(e.x,e.z);S.say(s.hear||[])}});void pr;
    S.clean(()=>{if(P.vehicle===v)P.exit(true)});
    return{at:p,update(dt){t+=dt;if(v.dead)S.fail('The bus was destroyed');if(st===0){v.in.t=0;v.in.b=1;if(dist(v.pos)<22||t>7){const q=door();n.goal(q.x,q.z,1.7);more.forEach(m=>m.goal(q.x,q.z,1.6));if(t>6){get();st=1;t=0}}return false}
        if(st===1){v.in.t=0;v.in.b=1;if(t>wait){S.fail('The bus left without you')}return false}
        if(P.vehicle!==v){far+=dt;G.ui.warn('Stay on the bus');if(far>4)S.fail('You got off too early');return false}
        const L=hy(v.pos.x-e.x,v.pos.z-e.z);if(L<(s.r||26)||d.done&&!d.queue?.length&&L<60||t>(s.max||95)){d.off=true;v.in.t=0;v.in.b=1;if(Math.abs(v.spd)<.6||t>(s.max||95)+3){P.exit(true);const f=v.fwd(),q={x:v.pos.x+f.x*8,z:v.pos.z+f.z*8};v.take(n);const w=H.nearestWalk?.(q.x,q.z)||q;n.ch.pos.set(w.x??w[0],0,w.z??w[1]);n.ch.stop?.(.1);n.o.still=false;S.hand=n;setTimeout(()=>{if(!v.gone){d.off=false;v.keep=false;d.go(e.x+(e.x>0?-200:200),e.z)}},6000);return true}}return false},
      marks:()=>st<2?[{...door(),y:.4,r:1.4}]:[{x:e.x,y:1,z:e.z,r:0,tgt:1}],prog:()=>st===1?`It leaves in ${Math.ceil(wait-t)} s`:null,note:null,allies:()=>[]}};
  return Object.assign(T,cranes(H),roads(H),table(H))}
