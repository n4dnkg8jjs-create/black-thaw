// What he carries (G.inv), what others carry, drawers and car boots, and bodies on the shoulder: picking up, putting down, hiding.
import * as THREE from 'three';
import {G} from '../core/game.js';import {WEAPONS} from '../../data/weapons.js';import {ARMOR} from './armor.js';import {ragdoll,freeze} from '../actors/ragdoll.js';import {near as propsNear} from '../world/props.js';import {GR} from '../core/physics.js';import {rand,clamp} from '../core/util.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),TMP=V(),Cap=s=>s.charAt(0).toUpperCase()+s.slice(1);
const T=(name,kind,weight,price,desc,o)=>({name,kind,weight,price,desc,...o});
export const ITEMS={
 lockpicks:T('Lock picks','tool',.1,60,'Opens simple locks. Hold and wait for the last pin.'),
 carkey:T('Car keys','tool',.05,0,'Jonas\'s old estate car. The keys tell you where it is parked.',{use:'car'}),
 camera:T('Small camera','tool',.4,0,'Fits in a palm. Raise it with the aim button, take the picture with the trigger.'),
 bug:T('Microphone','tool',.05,180,'Hears a room for days. Press it under something.'),
 tracker:T('Tracker','tool',.1,160,'Sticks to a car. You see on the map where it goes.'),
 charge:T('Timed charge','tool',.8,650,'Sticks to walls, doors and cars. Set it, walk away, set it off.'),
 suppressor:T('Suppressor','tool',.2,700,'For the Service 9. Hold the reload key to screw it on or off.'),
 radio:T('J.A.Y. radio','tool',.5,0,'You hear what the patrols near you are told.'),
 pad:T('Officer\'s notebook','paper',.1,0,'Shifts, names, a drawing of a dog.'),film:T('Film roll','paper',.05,0,'Exposed. Somebody should see this.'),
 medkit:T('First aid box','med',.8,220,'Closes wounds and stops the bleeding. Needs two quiet seconds.',{use:'med',heal:70,t:2.2}),bandage:T('Bandage','med',.1,45,'Quick and good enough.',{use:'med',heal:28,t:1.1}),
 plate:T('Spare plate','armour',2.6,420,'Replaces the most broken plate of a carrier.',{use:'plate'}),
 solvent:T('Solvent','misc',.5,40,'Takes toxin off floors and blood off a coat.',{use:'solvent'}),cigarettes:T('Cigarettes','misc',.05,12,'Your hands stop shaking for a while.',{use:'smoke'}),
 watch:T('Wrist watch','misc',.1,0,'Somebody engraved a date on the back.',{sell:90}),briefcase:T('Briefcase','misc',2,0,'Locked.')};
for(const k in ARMOR)ITEMS[k]=T(ARMOR[k].name,'armour',ARMOR[k].weight,ARMOR[k].price,ARMOR[k].desc,{use:'wear'});
const PRE={keycard:['Key card','tool','Opens doors with a reader.'],papers:['Papers','paper','Somebody else\'s name and photograph.'],doc:['Document','paper','Worth reading.'],key:['Key','tool','Opens one door somewhere.']};
const THROW=k=>!!WEAPONS[k]?.thrown;
export const def=(id,names)=>{if(ITEMS[id])return ITEMS[id];if(WEAPONS[id])return{name:WEAPONS[id].name,kind:THROW(id)?'throw':'weapon',weight:THROW(id)?.4:WEAPONS[id].hold==='pistol'?1.1:3.6,price:WEAPONS[id].price,desc:''};if(id==='cash')return{name:'Kronor',kind:'misc',weight:0};const[p,n]=id.split(':');if(p==='ammo')return{name:(WEAPONS[n]?.ammo||'')+' rounds',kind:'ammo',weight:0};const q=PRE[p],o=names?.[id];return{name:o?.name||(q?q[0]+(n?': '+Cap(n.replace(/_/g,' ')):''):Cap(id.replace(/[_:]/g,' '))),kind:o?.kind||q?.[1]||'misc',weight:.05,desc:o?.desc||q?.[2]||''}};
export function initLoot(){const S={it:{},names:{},ITEMS,def:id=>def(id,S.names)};
  S.isThrow=THROW;
  S.has=(id,n=1)=>id==='cash'?G.state.cash>=n:THROW(id)?(G.player.throwables[id]||0)>=n:WEAPONS[id]?!!G.player.guns[id]:(S.it[id]||0)>=n;
  S.count=id=>THROW(id)?G.player.throwables[id]||0:S.it[id]||0;
  S.add=(id,n=1,o={})=>{if(!id||!(n>0))return false;if(o.name||o.desc)S.names[id]={name:o.name,desc:o.desc,kind:o.kind};if(id==='cash'){G.state.cash+=n;G.ui?.cash?.(n);return true}
    if(id.startsWith('ammo:')){const a=WEAPONS[id.slice(5)]?.ammo,g=Object.values(G.player.guns).find(g=>g.id===id.slice(5))||Object.values(G.player.guns).find(g=>g.def.ammo===a);if(!g)return false;g.res+=n;G.bus.emit('inventory');return true}
    if(WEAPONS[id]){G.player.give(id,THROW(id)?n:undefined)}else{S.it[id]=(S.it[id]||0)+n;if(id==='camera'&&!S.told)S.told=1}G.bus.emit('inventory');G.bus.emit('item',id,n);return true};
  S.take=(id,n=1)=>{if(id==='cash'){if(G.state.cash<n)return false;G.state.cash-=n;return true}if(THROW(id)){const q=G.player.throwables;if(!(q[id]>=n))return false;q[id]-=n}else if(WEAPONS[id]){if(!G.player.guns[id])return false;G.player.take(id)}else{if(!(S.it[id]>=n))return false;if((S.it[id]-=n)<=0)delete S.it[id]}G.bus.emit('inventory');return true};
  S.weight=()=>{let w=0;for(const k in S.it)w+=(S.def(k).weight||0)*S.it[k];for(const k in G.player.guns)w+=S.def(k).weight;for(const k in G.player.throwables)w+=.4*G.player.throwables[k];for(const s in G.armor?.worn||{})if(G.armor.worn[s])w+=ARMOR[G.armor.worn[s].id].weight;return Math.round(w*10)/10};
  S.max=()=>Math.round(24*(G.stats?.carry?.()||1)*(G.perk?.('strongback')?1.25:1));S.slow=()=>{const k=S.weight()/S.max();return k<=1?1:clamp(1-(k-1)*.6,.6,1)};
  S.list=()=>{const P=G.player,out=[];for(const k in P.guns){const g=P.guns[k];out.push({id:k,n:1,name:g.def.name,desc:g.def.melee?'':`${g.def.ammo}, ${g.ammo} loaded, ${g.res} spare`,kind:'weapon',weight:S.def(k).weight,equipped:P.slot===k,usable:true,dropable:true})}
    for(const k in P.throwables)if(P.throwables[k]>0)out.push({id:k,n:P.throwables[k],name:S.def(k).name,desc:WEAPONS[k].note||'',kind:'throw',weight:.4,equipped:P.thr===k,usable:true,dropable:true});
    for(const s in G.armor?.worn||{}){const w=G.armor.worn[s];if(w)out.push({id:w.id,n:1,name:ARMOR[w.id].name,desc:ARMOR[w.id].desc,kind:'armour',weight:ARMOR[w.id].weight,equipped:true,usable:true,dropable:false})}
    for(const k in S.it){const D=S.def(k);out.push({id:k,n:S.it[k],name:D.name,desc:D.desc||'',kind:D.kind,weight:D.weight||0,equipped:G.kit?.held===k,usable:!!D.use||D.kind==='tool'&&!!G.kit?.can?.(k)||/^(doc|papers|pad)/.test(k),dropable:!/^(doc|key|keycard|film|briefcase)/.test(k)})}return out};
  const quiet=t=>G.ui?.toast?.(t);
  S.use=id=>{const P=G.player,D=S.def(id);if(P.dead||G.cine)return false;if(WEAPONS[id]){P.choose(id);return true}if(ARMOR[id])return G.armor.wear(id);if(!S.has(id))return false;if(id==='carkey'){G.ui.close?.();G.mycar?.call?.();return true}
    if(D.use==='med'){if(P.hp>=P.maxHp-1&&!Object.values(P.ch.wounds).some(v=>v>.05)){quiet('You are not hurt');return false}if(P.busy>0||P.vehicle&&id==='medkit')return false;const t=D.t*(G.perk?.('fieldmedic')?.6:1);P.setBusy(t);P.ch.pose(P.ch.has('clutch_arm')?'clutch_arm':'Interact',{fade:.15,loop:true});G.audio.play('cloth',{pos:P.ch.pos});P.after(t,()=>{if(P.dead)return;P.ch.stop(.2);if(!S.take(id))return;P.heal(D.heal);for(const z in P.ch.wounds)P.ch.wounds[z]*=id==='medkit'?0:.45;G.audio.play('cloth',{pos:P.ch.pos})});return true}
    if(D.use==='plate'){if(G.armor.repair()){S.take(id);return true}return false}
    if(D.use==='solvent'){const near=G.residue?.near(P.ch.pos.x,P.ch.pos.z,4)?.length;if(!near&&!(P.blood>0)){quiet('Nothing to clean here');return false}S.take(id);P.blood=0;P.ch.washed?.();if(near)P.clean();return true}
    if(D.use==='smoke'){S.take(id);G.sense&&(G.sense.shake=0);G.audio.play('gasp',{vol:.3});quiet('Your hands are calm');return true}
    if(/^(doc|papers|pad)/.test(id)){G.bus.emit('read',{id,name:D.name,desc:D.desc});return true}if(G.kit?.can?.(id))return G.kit.select(id);return false};
  S.drop=(id,n=1)=>{const P=G.player;if(G.armor?.TYPES?.[id])return G.armor.drop(id);if(WEAPONS[id]&&!THROW(id)){const g=P.guns[id];if(!g)return false;const p=P.ch.pos;g.obj.position.set(p.x+Math.sin(P.ch.yaw)*.5,p.y+1,p.z+Math.cos(P.ch.yaw)*.5);if(P.cur===g)P.equip('hands');P.sw=null;P.ch.setWeapon(P.cur);delete P.guns[id];const am=g.res;const w=G.pickups.weapon(g,g.obj.position,V(Math.sin(P.ch.yaw)*1.4,.6,Math.cos(P.ch.yaw)*1.4));if(w)w.ammo=am;G.bus.emit('inventory');return true}return S.take(id,n)};
  S.save=()=>({it:S.it,names:S.names});S.load=d=>{S.it={...(d?.it||{})};S.names={...(d?.names||{})};G.bus.emit('inventory')};G.inv=S;
  carry();G.loot={open,roll,place};pr=[body,boot];return S}
let pr=[],near=null,bt=0;
// ---- a small window with what was found, or straight into the pockets when nobody draws one ----
export function open(name,items,o={}){const L={name,items:items.filter(q=>q.n>0),close(){if(L.done)return;L.done=true;o.close?.(L);G.bus.emit('lootClosed',L)},take(id){const i=L.items.findIndex(q=>q.id===id);if(i<0)return false;const q=L.items[i];if(!G.inv.add(q.id,q.n,{quiet:true,name:q.own?q.name:undefined,desc:q.desc})){G.ui?.toast?.('No gun for these rounds');return false}L.items.splice(i,1);G.audio.play('cloth',{vol:.6});if(!L.items.length)L.close();return true},takeAll(){for(const q of[...L.items])if(!(q.id.startsWith('ammo:')&&!G.inv.add(q.id,q.n)||!q.id.startsWith('ammo:')&&!G.inv.add(q.id,q.n,{quiet:true,name:q.own?q.name:undefined,desc:q.desc})))L.items.splice(L.items.indexOf(q),1);G.audio.play('cloth',{vol:.7});L.close()}};
  for(const q of L.items)q.name??=G.inv.def(q.id).name;if(!L.items.length){G.ui?.toast?.('Nothing of use');L.close();return L}
  if(G.bus.h?.loot?.length){G.bus.emit('loot',L)}else{const t=L.items.map(q=>q.id==='cash'?q.n+' kr':q.n>1?`${q.name} x${q.n}`:q.name).join(', ');L.takeAll();G.ui?.toast?.(t)}return L}
// what is in somebody's pockets
export function roll(n){const R=Math.random,o=[],p=(k,id,c=1)=>{if(R()<k)o.push({id,n:c})},luck=G.perk?.('pockets')?1.5:1;const W=n.gun||n.dropped;if(W&&W.def?.mag&&!W.def.melee)o.push({id:'ammo:'+W.id,n:Math.round(W.def.mag*rand(.6,1.6))});
  if(n.armor){for(const s in n.armor){const a=n.armor[s];if(a&&Object.values(a.hp).some(v=>v>0))o.push({id:a.id,n:1})}}else if(n.kind==='trooper'||n.kind==='heavy'||n.kind==='tracker'){p(.4,'carrier_jay');p(.35,'helmet_jay')}else if(n.kind==='police')p(.25,'vest_soft');
  if(n.jay){p(.8,'cash',rand(20,90)|0);p(.45*luck,'radio');p(.35*luck,'keycard:patrol');p(.2*luck,'bandage');if(n.kind!=='police'){p(.4*luck,'plate');p(.3*luck,'grenade');p(.22*luck,'smoke');p(.15*luck,'medkit')}if(n.kind==='officer'){p(.7,'keycard:office');p(.5,'pad')}}
  else{p(.85,'cash',rand(12,140)*luck|0);p(.3,'coin',rand(2,6)|0);p(.18,'cigarettes');p(.12,'bottle');p(.1*luck,'watch');p(.08*luck,'bandage');p(.4,'papers:'+(n.name||'stranger').toLowerCase().replace(/[^a-z]+/g,'_'));p(.04*luck,'lockpicks')}
  return[...(n.o?.loot||n.loot||[]).map(q=>typeof q==='string'?{id:q,n:1}:{n:1,own:!!q.name,...q}),...o]}
// ---- drawers, tills, cupboards: whoever builds a room says where they are and what kind of place it is ----
const PLACES={home:[['cash',.35,10,90],['bandage',.2],['cigarettes',.12],['bottle',.15],['watch',.08],['medkit',.05],['solvent',.12]],kitchen:[['bottle',.45,1,2],['knife',.1],['solvent',.3],['cash',.1,5,30]],office:[['cash',.25,20,140],['pad',.1],['cigarettes',.15],['keycard:office',.08],['lockpicks',.04]],shop:[['cash',.7,60,320],['cigarettes',.3],['bottle',.2]],bar:[['cash',.5,40,200],['bottle',.6,1,3],['cigarettes',.3]],clinic:[['medkit',.45],['bandage',.7,1,3],['solvent',.3]],jay:[['ammo:pistol',.5,10,24],['ammo:rifle',.3,15,30],['plate',.25],['bandage',.3],['smoke',.2],['grenade',.12],['radio',.15],['keycard:patrol',.1]],workshop:[['solvent',.4],['crowbar',.1],['bottle',.3],['lockpicks',.06],['charge',.03]]};
// o: {x,y,z,r?,kind?,name?,label?,items?:[{id,n}],owned?} → off()
export function place(o){const q={x:o.x,y:(o.y??0),z:o.z,r:o.r??1.15,pri:.2,label:o.label||'Look in the drawers',hold:.7,anim:'Interact',off:()=>o.done||!!G.player?.carrying,fn:()=>{if(o.done)return;o.done=true;G.player.ch.stop(.2);G.audio.play('drawer',{pos:G.player.ch.pos});const l=(o.items||[]).map(i=>({...i})),k=G.perk?.('pockets')?1.35:1;if(!o.items)for(const[id,p,a,b]of PLACES[o.kind]||PLACES.home)if(Math.random()<p*k)l.push({id,n:a?Math.round(rand(a,b)):1});if(!o.owned)G.heat?.crime?.('theft',G.player.ch.pos);open(o.name||'Drawers',l);o.fn?.()}};G.prompts?.push(q);return()=>{o.done=true;const i=G.prompts?.indexOf(q);if(i>=0)G.prompts.splice(i,1)}}
const down=n=>n&&!n.gone&&!n.hidden&&!n.carried&&!n.ch.dying&&(n.dead||n.out||n.wnd)&&!n.ch.isMelted&&!n.vehicle;
// a lying body's place is its hips
const spine=(n,v=V())=>n.ch.rd||n.ch.fz||n.dead?v.copy(n.ch.pos):n.ch.bone('pelvis',v);
// ---- searching and lifting ----
const body={off:()=>!body.n||body.n.gone,r:2,x:0,y:0,z:0,label:'',hold:.75,pri:-.35};
body.fn=()=>{const n=body.n,P=G.player;if(!n)return;if(!n.searched){n.searched=true;if(!n.jay&&!n.dead)G.mind?.add(n,'robbed',.9);P.ch.stop(.2);if(!n.jay&&!n.dead)G.heat?.crime?.('robbery',n.ch.pos);open(n.jay?'His pockets':n.female||n.ch.female?'Her pockets':'His pockets',roll(n));bt=0}else G.carry.start(n)};
function findBody(p){let b=null,bd=1.75;for(const n of G.npcs){if(!down(n)||n.scripted&&n.noLoot)continue;if(n.searched&&(n.wnd&&!n.dead||n.ch.halved||n.noCarry))continue;spine(n,TMP);const d=Math.hypot(TMP.x-p.x,TMP.z-p.z);if(d<bd&&Math.abs(TMP.y-p.y)<1.2){bd=d;b=n}}return b}
// ---- car boots ----
const rear=(v,o=.55)=>{const f=v.fwd();return V(v.pos.x-f.x*(v.d.s[2]+o),v.pos.y,v.pos.z-f.z*(v.d.s[2]+o))};
const hasBoot=v=>!v.gone&&!v.dead&&!v.d.heli&&!v.d.boat&&!v.d.track&&!v.d.noBoot&&v.d.s[2]<3.6&&Math.hypot(v.lv.x,v.lv.z)<.6&&!v.auto;
const boot={off:()=>!boot.v||boot.v.gone,r:1.1,x:0,y:0,z:0,label:'Look in the boot',hold:.9,anim:'Interact'};
boot.fn=()=>{const v=boot.v;if(!v)return;G.player.ch.stop(.2);v.bootDone=true;v.openBoot?.(true);G.audio.play('car_door',{pos:v.pos,vol:.7,rate:.8});if(!v.owned)G.heat?.crime?.('theft',v.pos);const R=Math.random,o=[],p=(k,id,n=1)=>{if(R()<k)o.push({id,n})},jay=/patrol|jay|police|armou?r|truck_j/.test(v.id)||v.jay;
  if(v.body_){o.length=0;G.ui?.toast?.('There is somebody in there');return}if(jay){p(.6,'ammo:'+(R()<.5?'shotgun':'rifle'),24);p(.45,'medkit');p(.35,'plate');p(.3,'carrier_jay');p(.25,'smoke',2);p(.12,'shotgun')}else{p(.35,'crowbar');p(.35,'bottle',2);p(.25,'bandage');p(.2,'solvent');p(.15,'cash',rand(20,220)|0);p(.08,'charge');p(.1,'medkit')}open('Boot',o,{close:()=>v.openBoot?.(false)});boot.v=null};
export function updateLoot(dt){const P=G.player;if(!P||P.dead)return;const p=P.ch.pos;if(G.prompts)for(const q of pr)if(!G.prompts.includes(q))G.prompts.push(q);
  if((bt-=dt)<0){bt=.15;const no=P.vehicle||G.cine||P.swim||P.climb||P.carrying;const n=body.n=no?null:findBody(p);if(n){body.pri=n.searched?.25:-.35;spine(n,TMP);body.x=TMP.x;body.y=TMP.y-.1;body.z=TMP.z;body.label=!n.searched?(n.jay?'Search him':n.ch.female||n.female?'Search her':'Search him'):n.ch.female||n.female?'Lift her up':'Lift him up';body.anim=P.ch.has('search_body')?'search_body':'Fixing_Kneeling';body.hold=n.searched?.35:.75}
    boot.v=null;if(!no&&!n&&!G.inside){for(const v of G.vehicles||[]){if(v.bootDone||!hasBoot(v)||v.occ?.some(Boolean))continue;const r=rear(v);if(Math.hypot(r.x-p.x,r.z-p.z)<1&&Math.abs(v.pos.y-p.y)<1.6){boot.v=v;boot.x=r.x;boot.y=p.y;boot.z=r.z;break}}}}
  G.carry?.update(dt)}
// ---- a body on the shoulder ----
function carry(){const C={n:null,t:0};const P=()=>G.player;
  const lay=(n,at,vel)=>{const ch=n.ch;ch.fz=false;ch.dead=false;ragdoll(ch,vel,null,null,{alive:!n.dead,pose:null,hold:0});n.carried=false};
  C.start=n=>{const p=P();if(p.carrying||p.vehicle||p.swim||!down(n)||n.wnd&&!n.dead)return false;if(n.ch.halved){p.why('There is not enough left');return false}p.cancelReload();G.kit?.stow?.();if(p.cur)p.equip('hands');p.sw=null;p.ch.setWeapon(null);C.n=n;C.t=0;C.st='up';p.carrying=n;p.carryPrompt=null;const at=spine(n);p.ch.yaw=Math.atan2(at.x-p.ch.pos.x,at.z-p.ch.pos.z);const own=p.ch.has('pick_body');C.d=own?p.ch.pose('pick_body',{fade:.15,rate:1.45})||1.6:.7;C.at=own?.85/1.45:.3;p.busy=C.d*.92;G.audio.play('cloth',{pos:p.ch.pos});return true};
  // onto the shoulder: from here on his bones follow ours
  const lift=()=>{const n=C.n,ch=n.ch;if(ch.rd)freeze(ch);n.carried=true;ch.stop?.(0);ch.fz=false;ch.dead=true;ch.rdAlive=false;ch.seated=false;ch.vel.set(0,0,0);C.from=spine(n);if(ch.has('carried'))ch.pose('carried',{fade:0,loop:true});C.k=0;G.audio.play('coat',{pos:ch.pos})};
  C.drop=force=>{const p=P(),n=C.n;if(!n)return;if(force||C.st==='up'&&!n.carried){if(n.carried)lay(n,null,V(p.ch.vel.x*.5,0,p.ch.vel.z*.5));p.carrying=null;p.carryPrompt=null;C.n=null;p.ch.over=null;return}if(C.st==='down')return;C.st='down';C.t=0;const own=p.ch.has('put_body');C.d=own?p.ch.pose('put_body',{fade:.15,rate:1.45})||1.5:.6;C.at=own?C.d*.55:.25;p.busy=C.d*.9;G.audio.play('cloth',{pos:p.ch.pos})};
  C.hide=(kind,v)=>{const p=P(),n=C.n;if(!n)return;p.carrying=null;p.carryPrompt=null;C.n=null;n.carried=false;n.hidden=true;n.ch.root.visible=false;n.ch.dead=n.ch.fz=true;if(n.out)n.out.dur=1e9;p.setBusy(.6);p.ch.pose(p.ch.has('put_body')?'put_body':'Interact',{fade:.12,rate:2});G.audio.play(kind==='boot'?'car_door':'door_metal',{pos:p.ch.pos,vol:.8});G.audio.play('body_fall',{pos:p.ch.pos,vol:.5});if(v){v.body_=n;n.boot=v}n.hideAt=n.ch.pos.clone();G.bus.emit('bodyHidden',n,kind);G.stats?.xp?.('strength',2);p.blood=Math.min(1,(p.blood||0)+(n.dead?.2:0))};
  const place=()=>{const p=P().ch.pos;let r=null;propsNear(p.x,p.z,2.1,q=>{if(!r&&/dumpster|container_open|skip/.test(q.id)&&!q.gone)r={x:q.x,y:q.y,z:q.z,kind:'dumpster',label:'Hide him in the dumpster'}});if(r)return r;const Rm=G.inside||G.room;if(Rm)for(const h of Rm.hides||[])if(Math.hypot(h.x-p.x,h.z-p.z)<1.5)return{...h,kind:'locker',label:h.label||'Hide him in there'};for(const v of G.vehicles||[]){if(!hasBoot(v)||v.body_)continue;const q=rear(v);if(Math.hypot(q.x-p.x,q.z-p.z)<1.25)return{x:q.x,y:p.y,z:q.z,kind:'boot',v,label:'Put him in the boot'}}return null};
  let pt=0;const Q={r:9,hold:0,fn:()=>{const h=Q.h;h?C.hide(h.kind,h.v):C.drop()}};
  C.update=dt=>{const p=P();for(const n of G.npcs)if(n.boot&&!n.boot.gone)n.ch.pos.copy(n.boot.pos);if(!C.n)return;const n=C.n,ch=n.ch;if(n.gone||p.dead||p.vehicle){C.drop(true);return}C.t+=dt;
    if(C.st==='up'){if(!n.carried&&C.t>=C.at)lift();if(C.t>=C.d){C.st='on';p.ch.stop(.2)}}
    if(n.carried){C.k=Math.min(1,(C.k||0)+dt/.45);ch.pos.copy(p.ch.pos);if(p.ch.dy)ch.pos.y+=0;ch.yaw=p.ch.yaw;ch.vel.set(0,0,0);ch.body.visible=true;ch.root.visible=p.ch.root.visible;
      if(C.k<1){const k=C.k*C.k*(3-2*C.k);ch.pos.x+=(C.from.x-p.ch.pos.x)*(1-k)*.6;ch.pos.z+=(C.from.z-p.ch.pos.z)*(1-k)*.6;ch.pos.y-=.55*(1-k)}ch.update(dt)}
    if(C.st==='down'&&C.t>=C.at){const f=V(Math.sin(p.ch.yaw)*.55,0,Math.cos(p.ch.yaw)*.55);ch.pos.addScaledVector(f,1);ch.pos.y-=.45;ch.update(0);lay(n,null,f.multiplyScalar(.8));p.carrying=null;p.carryPrompt=null;C.n=null;p.ch.over=null;return}
    if(C.st==='on'){const mv=Math.hypot(p.ch.vel.x,p.ch.vel.z)>.4,c=mv?'carry_walk':'carry_idle';const o=C.ov??={c,w:1};o.c=p.ch.has(c)?c:'surrender';if(p.ch.has(c)){p.ch.over=o}if((pt-=dt)<0){pt=.15;const h=Q.h=place();Q.x=h?h.x:p.ch.pos.x;Q.y=p.ch.pos.y;Q.z=h?h.z:p.ch.pos.z;Q.label=h?(n.ch.female||n.female?h.label.replace('him','her'):h.label):n.ch.female||n.female?'Put her down':'Put him down';p.carryPrompt=Q}}};
  G.carry=C}
