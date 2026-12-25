// Work done with the hands: one step made of several short jobs, each on its own object, with its own movement, sound and result. What people say is said while he works.
// {t:'work',items:[{do,at,what,label,time?,say?,who?,char?,look?}],order?,obj}   {t:'use',do,at,prop,label,time,obj} is the same with one job.
import * as THREE from 'three';
import {G} from '../core/game.js';import {rand} from '../core/util.js';import {SPEAKERS} from '../../data/story.js';import {thing} from './things.js';import {looks,who} from './cast.js';import {quiet} from './craft.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
// what a verb is: movement of the body, seconds, sound, and what becomes of the object (gone: he has it; show: it is there afterwards; turn/pull/lift/sink: it moves while he works)
export const DO={
  feel:['Interact',1.1,'cloth'],read:['Interact',1.4,'paper'],take:['PickUp_Table',.9,'cloth','gone'],open:['Interact',1.1,'door_open','open'],close:['Interact',1.1,'door_close'],pry:['kneel_work',2.2,'impact_wood','lift'],dig:['search_body',4,'debris','sink'],search:['search_body',2.2,'cloth'],
  push:['Push_Loop',2,'scrape','slide'],turn:['Push_Loop',4,'door_metal','turn'],turnsign:['Push_Loop',2,'door_metal','half'],pull:['Interact',1.2,'mech_bolt','pull'],serve:['serve',1.2,'tray','show'],pour:['pour',1.8,'step_water'],give:['serve',1,'cloth'],write:['write',2,'paper'],type:['Interact',5,'mech_empty'],
  place:['PickUp_Table',1.1,'cloth','show'],hang:['Interact',1.3,'paper','show'],tie:['kneel_work',2.2,'cloth','show'],clamp:['Interact',2.4,'mech_bolt','show'],wire:['kneel_work',2,'mech_bolt','show'],bandage:['Interact',2.4,'cloth'],clean:['Interact',1.8,'step_water'],burn:['Interact',1.4,'toxin_sizzle','burn'],burnpapers:['kneel_work',3,'fire_whoosh'],light:['Interact',1.4,'fire_whoosh','lit'],
  tear:['Interact',1.2,'paper','gone'],cover:['Interact',2.4,'cloth'],ring:['Interact',1,'bell_church','half'],sit:['Interact',.6,'cloth'],mask:['Interact',2.4,'glove_on'],lift:['pull_heavy',1.6,'cloth','gone'],wrap:['kneel_work',2.4,'cloth','show'],turnover:['pull_heavy',1.6,'cloth'],throw:['bag_throw',1,'cloth','gone'],hold:['Interact',2,'cloth'],fill:['kneel_work',2,'debris'],talk_radio:['Interact',2,'radio_on'],signal:['Interact',1.6,'ui_click'],cut:['kneel_work',2.4,'mech_bolt','gone'],knock:['Punch_Cross',.35,'punch'],smash:['Punch_Cross',.5,'glass_break'],pick:['kneel_work',3,'lockpick']};
const LOUD=/^(ring)$/;
export function work(H){const{place,spot,put,litter,dist,near,ride,shortest}=H,T={};
  // somebody who lies there and does not get up
  const lie=(S,p,look)=>{const c=who(look),char=c?c.char:/^(civ|bheem|worker|suit|police|trooper|officer)_?/.test(look||'')?look:'civ_m1',n=G.spawner.make(char,p,{state:'hold',god:true,weapon:null,hostile:false,...looks(look||char,char)});n.keep=n.scripted=n.jayTalk=n.corpse=true;n.ch.yaw=p.yaw??rand(0,6.28);n.ch.pose('lie_back',{fade:0});n.ch.look=0;n.o.still=true;S.own(n);S.lain=n;return n};
  T.work=(S,s)=>{const l=[],P=G.player,order=s.order!==false&&s.items.length>1&&s.order,said=[];
    const talk=L=>L?.length&&S.say(L,q=>!!SPEAKERS[q[0]]?.radio&&q[0]!=='Elias');
    s.items.forEach((q,i)=>{const D=DO[q.do]||DO.feel,o={q,i,done:false,D};l.push(o);const here=q.at==='here',p=here?{...pos(),y:P.ch.pos.y}:place(q.at);o.p=p;const w=q.what;let t=null,n=null;
      if(w==='person'){const prev=l.find(k=>k!==o&&k.q.what==='person'&&k.q.who===q.who),key=who(q.who)?.key||q.who;n=prev?.n||[S.with?.n,...(S.crew||[])].find(n=>n&&!n.dead&&!n.gone&&(n.nm===key))||null;if(!n){const f=p.in?H.facing(p,1.4):p.roof||H.unseen(p,18)?p:H.farSpot(p,24,false,14)||p;n=G.spawner.make(q.char||'civ_m1',f,{state:'hold',god:true,brave:true,weapon:null,hostile:false,...looks(q.who,q.char)});n.nm=key;n.keep=n.scripted=n.jayTalk=true;if(p.roof)n.flY=p.y;S.own(n);if(p.in&&f.yaw!==undefined)H.settleAt(n,f);else{if(f!==p)n.goal(p.x,p.z,2);n.ch.yaw=p.yaw!==undefined&&!p.in?p.yaw:Math.atan2(P.ch.pos.x-p.x,P.ch.pos.z-p.z)}}if(q.keep){S.marked=n;n.nm=q.keep}o.n=n}
      else if(w==='body'){const D0=l.find(k=>k.q.what==='drift'&&k.t),prev=S.lain&&!S.lain.gone&&dist2(S.lain.ch.pos,p)<4?S.lain:null;o.n=n=prev||lie(S,D0?{...D0.t.at,yaw:Math.atan2(Math.cos(D0.t.yaw),-Math.sin(D0.t.yaw))}:p,q.look||s.look||'Jonas 1820');/* under the snow until he is dug out */if(D0&&!D0.done){n.ch.root.visible=false;n.covered=D0}}
      else if(w==='down'){o.n=n=S.down&&!S.down.gone?S.down:null}
      else if(w==='wreck'){const v0=S.veh,v=G.vehicles.find(v=>v.wreckOf===s&&!v.gone)||ride(S,'sedan',p);S.veh=v0;v.wreckOf=s;v.locked=true;S.ownV(v);o.car=v}
      else if(w!=='room'&&w!=='ground'){const same=l.find(k=>k!==o&&k.t&&k.q.what===w&&JSON.stringify(k.q.at)===JSON.stringify(q.at)&&D[3]!=='show');const under=/:board$/.test(q.at)&&place(q.at.replace(':board',':hollow'));if(under?.thing)o.under=1;t=same?same.t:put(S,under?.thing?{...under,x:p.x,z:p.z,y:p.y}:p,w,{i});if(D[3]==='show'&&t.g)t.g.visible=false;if(D[3]==='lit'&&t.part)t.part.visible=false}
      // the man on the table in the cold store, under the sheet
      if(w==='autopsy'&&q.look&&t?.g&&!S.lain){const n=lie(S,{x:t.at.x+Math.cos(t.yaw)*.02,y:p.y+.93,z:t.at.z,yaw:t.yaw+Math.PI/2},q.look);const X=t.at.x+Math.cos(t.yaw)*.02,Z=t.at.z;n.gy=()=>p.y+.88;(S.near??=[]).push(()=>{if(n.gone)return true;n.ch.pos.set(X,p.y+.88,Z);n.ch.vel?.set?.(0,0,0);return false})}
      o.t=t;
      const at=o.car?{get x(){return o.car.pos.x+Math.cos(o.car.yaw)*(o.car.d.s[0]+.6)},get z(){return o.car.pos.z-Math.sin(o.car.yaw)*(o.car.d.s[0]+.6)},get y(){return o.car.pos.y-.5}}:n&&w==='person'?{get x(){return n.ch.pos.x},get y(){return n.ch.pos.y},get z(){return n.ch.pos.z}}:n?{get x(){return(n.root?.x??n.ch.pos.x)},get y(){return p.y},get z(){return n.ch.pos.z}}:here?{get x(){return pos().x},get y(){return P.ch.pos.y},get z(){return pos().z}}:t?t.use:p;o.at=at;
      const hidden=(s.rules?.noAlarm||S.m?.rules?.noAlarm)&&!s.rules?.keepDisguise&&!S.m?.rules?.keepDisguise,off=()=>o.done||order&&l.some(k=>k.i<i&&!k.done),r=q.r||(w==='person'||n?2.1:o.car?3:1.9),hold=q.time||D[1];
      const fin=()=>{if(o.done)return;o.done=true;if(q.set)G.state.flags[q.set]=true;if(q.lit)G.roomLight?.(q.lit,true);if(q.do==='talk_radio')G.roomLight?.('radio',false);if(q.wear==='mask')P.setMask(true);if(q.wear==='gloves')P.setGloves(true);if(q.gun){P.give(q.gun,q.ammo||15);P.equip(q.gun)}after(S,o,s);talk(q.say)};
      const pr={get x(){return at.x},get y(){return at.y},get z(){return at.z},r,hold,anim:D[0],pri:.6-(i*.01),off,get label(){return hidden&&seen(s)?'Somebody is looking this way':q.label},fn(me){if(hidden&&seen(s))return G.ui.toast('Not while he is looking');me.dead=true;fin()}};o.pr=S.prompt(pr)});
    if(s.squad)H.squad(S,place(s.squadAt||s.items[0].at),s.squad,{range:8});
    return{at:l[0].p,items:l,update(dt){for(const o of l)if(o.n?.covered){const k=o.n.covered;o.n.ch.root.visible=k.done||P.prompt===k.pr&&P.useT>.6;if(k.done)o.n.covered=null}for(const o of l){if(o.done||P.prompt!==o.pr||!(P.useT>0))continue;during(o,Math.min(1,P.useT/(o.pr.hold||1)),dt)}return l.every(o=>o.done)},
      marks:()=>(order?l.filter(o=>!o.done).slice(0,1):l.filter(o=>!o.done)).map(o=>({x:o.at.x,y:o.at.y,z:o.at.z,r:1.2})),prog:()=>l.length>1?`${l.filter(o=>o.done).length} / ${l.length}`:null,
      get note(){const o=l.find(o=>!o.done);return o&&(order||l.length===1)?o.q.label:null}}};
  T.use=(S,s)=>T.work(S,{...s,t:'work',items:[{do:s.do,at:s.at,what:s.prop||'room',label:s.label,time:s.time&&Math.min(8,s.time),who:s.who,char:s.char}]});
  const pos=()=>G.player.vehicle?.pos||G.player.ch.pos,dist2=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),seen=s=>H.watcher(s.see);
  const during=(o,k,dt)=>{const t=o.t,f=o.D[3],g=t?.g,q=t?.part;if(!t)return;if(f==='turn'&&q)q.rotation[/winch/.test(o.q.what)?'x':'z']+=dt*2.4;else if(f==='sink'&&g){const c=q||g;c.scale.y=Math.max(.04,1-k*.96);c.scale.x=1+k*.18;if((o.fx=(o.fx||0)-dt)<0){o.fx=.22;G.fx?.burst(V(t.at.x,t.at.y+.3,t.at.z),5,{sp:1.3,life:.7,s0:.03,s1:.05,c:0xe8eef4,a:.8,g:6})}}else if(f==='lift'&&!o.under&&(q||g))(q||g).rotation.x=-k*1.2;else if(f==='slide'&&g){o.g0??=g.position.clone();const a=t.yaw;g.position.set(o.g0.x+Math.sin(a+Math.PI)*k*.5,o.g0.y,o.g0.z+Math.cos(a+Math.PI)*k*.5)}};
  const after=(S,o,s)=>{const{t,D,q}=o,f=D[3],P=o.at;G.audio.play(D[2],{pos:V(P.x,P.y+1,P.z),vol:.7});const it=t&&(t.g?.userData.item||t.part||t.g);
    if(f==='gone'){if(it)it.visible=false;if(o.n&&q.do==='lift')o.n.ch.root&&(o.n.keep=false)}
    else if(f==='show'){if(t?.g)t.g.visible=true}
    else if(f==='pull'&&t?.part)t.part.rotation[/fuse/.test(q.what)?'y':'x']=/fuse/.test(q.what)?-2:1.1;
    else if(f==='half'&&t?.part)t.part.rotation.y=/bell/.test(q.what)?.3:Math.PI;
    else if(f==='open'&&t?.part)t.part.rotation.x=-1.9;
    else if(f==='lit'&&t?.part)t.part.visible=true;
    else if(f==='sink'&&it)it.visible=false;
    else if(f==='burn'){const x=o.car?o.car.pos:t?t.at:P;G.fx?.burst(V(x.x,x.y+1,x.z),8,{sp:.7,life:1.2,s0:.06,s1:.4,c:0x9a988c,a:.3,up:.7});if(o.car)G.fire?.on?.(o.car,18)??o.car.damage?.(o.car.hp*.8)}
    if(q.do==='knock'&&o.n){const n=o.n;n.o.god=false;n.keep=true;n.scripted=false;n.die('ko',G.player);S.down=n;S.with=null}if(q.do==='cover'&&S.veh&&H.cover)H.cover(S,S.veh);if(q.do==='turnover'&&o.n)o.n.ch.play('ko',{loop:true,rate:0,fade:.4});if(LOUD.test(q.do))G.bus.emit('noise',V(P.x,P.y,P.z),70,G.player);
    if(o.under){G.inside?.lift?.('board');setTimeout(()=>{if(it)it.visible=false},1500)}if(q.do==='push'&&q.what==='room'&&S.cut&&!o.t)S.cut.close();if(q.do==='sit'||q.do==='mask')G.player.busy=.6};
  return T}
