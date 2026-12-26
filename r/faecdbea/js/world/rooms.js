// Doors that lead somewhere. Decides which street doors open, what lies behind them, who is home, what can be taken and how you get out again.
// Rooms are drawn by roomplans.js / hideout.js, shown by interior.js; this file is the game around them. Free roam only: missions use their own interiors.
import * as THREE from 'three';
import {G} from '../core/game.js';import {GR} from '../core/physics.js';import {rng,clamp,lerp,rand,pick,damp} from '../core/util.js';
import {inst} from '../core/assets.js';import {LABEL} from '../core/input.js';import * as L from './layout.js';import {updateWardGen} from './wardgen.js';import {DOORS} from './buildings.js';import {BUILDERS,Y0,enterInterior,leaveInterior,markerPos} from './interior.js';import {Kit,ROOMU} from './roomkit.js';import {PLANS} from './roomplans.js';import {wardOn,patients} from './ward.js';import {hideout,SPOTS,WALL,hangs} from './hideout.js';import './roomvenues.js';import './roomhomes.js';import {hospitalRoom} from './roomhospital.js';import {ROOM_AS} from './roomsites.js';
import {SITES,BACK,SHUT,SIGN_ROOM,POI_ROOM,ROOM_SHOPS,NOTES,RADIO,ANTON,LINES} from '../../data/rooms.js';import {NEWS} from '../../data/story.js';import {WEAPONS} from '../../data/weapons.js';import {SHOPS} from '../ui/ui.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),PI=Math.PI,hyp=Math.hypot;
const H0=hideout.size,hw=(x,z,y=0)=>({x:x-H0[0]/2,y:Y0+y,z:z-H0[1]/2});
// ---- the shelter under Klockgränd: the iron door in the lane, and where things are inside (world coordinates of the room, below the map) ----
export const HIDEOUT={id:'hideout',door:{x:-140.95,y:0,z:133.4,yaw:-PI/2},spots:Object.fromEntries(Object.entries(SPOTS).map(([n,[x,z,yaw]])=>[n,{...hw(x,z),yaw}]))};
PLANS.hideout??=Object.assign(k=>hideout(k),{size:hideout.size});
// every enterable door: {id,x,z,y (standing point outside),dx,dz (the door itself),yaw (outwards),b,tpl,opt,name,district,lock,hours,police,home}
export const ROOM_DOORS=[];
const flag=()=>G.state.flags,hour=()=>G.weather.hour,between=(a,b)=>a<b?hour()>=a&&hour()<b:hour()>=a||hour()<b;
const FLAT=/^(flat|house)/,PRIVATE=/^(flat|house|alley|office|warehouse|garage|newsroom|court|phone_exchange)/,BAR=/^(bar|fyren|norrsken|alley_cards)$/,EAT=/^(gyllene|fiske|lucia|grill24|folkkoket|stella)$/,OFFICE=/^(office|newsroom|court|phone_exchange|bank)$/,FLATROOF=/^(hospital|panel|office|glass|civic|ind|garage|lab|jay|hq)$/;
const say=t=>G.ui?.toast(t);
// whose money it was: J.A.Y.-licensed shops and pay offices belong to the occupation, the rest to people of the street
const robbed=D=>G.bus?.emit('robbed',{district:D.district,jay:!!(D.opt.jay||D.police)});
// ================= which doors open =================
const inB=(x,z,m=0,skip)=>L.BUILDINGS.some(b=>b!==skip&&Math.abs(x-b.x)<b.w/2+m&&Math.abs(z-b.z)<b.d/2+m);
const {POI_DOOR={}}=L;
function assign(){const near=(p,r,ok=()=>true)=>{let b=null,bd=r;for(const d of DOORS){if(d.used||!ok(d))continue;const e=hyp(d.x-p.x,d.z-p.z);if(e<bd){bd=e;b=d}}return b};
  const add=(d,tpl,opt,name,o={})=>{const nx=Math.sin(d.yaw),nz=Math.cos(d.yaw),x=d.x+nx*1.05,z=d.z+nz*1.05,D={id:`rm_${Math.round(d.x)}_${Math.round(d.z)}`,x,z,y:d.y??L.groundAt(x,z),dx:d.x,dz:d.z,yaw:d.yaw,b:d.b,tpl,opt:{...opt},name,district:L.district(x,z),seed:1+((Math.round(d.x)*7919+Math.round(d.z)*104729)&0x7fffff),lock:0,...o};d.used=true;ROOM_DOORS.push(D);return D};
  // Elias's home: the shelter door in Klockgränd (before the lane was built: the nearest door to the old place), and its coal hatch on Birgittagatan
  let hd=POI_DOOR.hideout||null,b0=1e9;if(!hd)for(const d of DOORS){const e=hyp(d.x+149,d.z-94.7);if(e<b0){b0=e;hd=d}}
  if(hd){const out=d=>{const x=d.x+Math.sin(d.yaw)*1.05,z=d.z+Math.cos(d.yaw)*1.05;return{x,z,y:d.y??L.groundAt(x,z),yaw:d.yaw}},D=HIDEOUT.door,H={id:'hideout',dx:hd.x,dz:hd.z,b:hd.b,tpl:'hideout',opt:{},name:'The cellar in Klockgränd',district:'Old Town',seed:1,lock:0,own:true,...Object.assign(D,out(hd))};hd.used=true;HIDEOUT.rec=H;ROOM_DOORS.push(H);L.POI.hideout={...L.POI.hideout,id:'hideout',x:D.x,y:D.y,z:D.z,name:'The cellar in Klockgränd'};
    const bk=POI_DOOR.hideout_back;if(bk){const q=out(bk);bk.used=true;ROOM_DOORS.push({...H,...q,dx:bk.x,dz:bk.z,b:bk.b,main:H,name:'Coal hatch',ex:'cellar'});H.ways={cellar:{...q,label:'Climb out through the coal chute'}}}}
  // St. Birgitta is a landmark, not a plain building, so its door is given here
  {const c=L.POI.church;const D=add({x:c.x,z:CHURCH_Z,yaw:0,b:null},'church',{},'St. Birgitta church',{open:true});D.b={x:c.x,z:CHURCH_Z-14,w:16,d:28,h:9,i:2,j:5,style:'church'}}
  // the doors the city gives a name: mission places with their own room, a second door to it, and doors that stay shut
  const named=(k,...a)=>{const d=POI_DOOR[k];return d&&!d.used?add(d,...a):null};
  for(const k in SITES){const[t,o,n]=SITES[k];named(k,t,o,n,{poi:k,site:true})}
  for(const k in POI_ROOM){const p=L.POI[k],[tpl,opt,name]=POI_ROOM[k];if(!p)continue;const i=Math.floor((p.x-L.O)/L.PITCH),j=Math.floor((p.z-L.O)/L.PITCH);const own=POI_DOOR[k],d=own&&!own.used?own:near(p,60,d=>!d.poi&&d.b.i===i&&d.b.j===j&&!d.b.metro)||near(p,60,d=>!d.poi);if(d)add(d,tpl,opt,name,{poi:k,open:!OFFICE.test(tpl),hours:OFFICE.test(tpl)?[8,18]:null,police:tpl==='police'})}
  {const d=POI_DOOR.market&&!POI_DOOR.market.used?POI_DOOR.market:near(L.POI.market,60);if(d)add(d,'market',{},'Market hall',{open:true})}
  for(const k in BACK){const M=ROOM_DOORS.find(d=>d.poi===k),D=M&&named(BACK[k],M.tpl,M.opt,M.name,{});if(D){D.main=M;D.id=M.id;D.name=M.name+', back door'}}
  for(const k in SHUT)named(k,'shut',{},SHUT[k][0],{shut:SHUT[k][1]});
  // one small police post in each outer district
  for(const[D,p]of[['Northgate',{x:-150,z:-250}],['Harbour',{x:-40,z:330}],['Foundry',{x:330,z:120}],['Research',{x:180,z:-250}]]){const d=near(p,400,d=>L.district(d.x,d.z)===D&&!d.b.special&&!d.shop&&!d.b.shop);if(d)add(d,'police',{open:0,prisoner:1},'J.A.Y. police post',{police:true})}
  for(const d of DOORS){if(d.used)continue;const b=d.b,R=rng(1+((Math.round(d.x)*31+Math.round(d.z)*17)&0xffffff)),r=R(),q=R(),k=R(),s=b.style,D=L.district(d.x,d.z);R();
    if(b.special&&!/^(panel|office|shed)$/.test(s)||s==='jay')continue;
    const nx=Math.sin(d.yaw),nz=Math.cos(d.yaw);if(inB(d.x+nx*1.3,d.z+nz*1.3,.1,b))continue;
    if(d.shop&&SIGN_ROOM[b.sign]&&!b.special){const[t,o,n]=SIGN_ROOM[b.sign],own=BAR.test(t)||EAT.test(t);add(d,t,o,n,{hours:t==='grill24'?null:OFFICE.test(t)?[9,16]:BAR.test(t)?[14,3]:EAT.test(t)&&t!=='stella'?[11,24]:[7,20],lock:0});continue}
    if(d.alley){const[n,h,l]=ALLEY[d.alley]||ALLEY.store;add(d,PLANS['alley_'+d.alley]?'alley_'+d.alley:'alley_store',{},n,{hours:h,lock:k<l?1:0});continue}
    if(s==='house'){add(d,PLANS['house_'+b.houseKind]?'house_'+b.houseKind:'house_wood',{},'House',{lock:k<.34?1:0});continue}
    let t,o={},n,lock=k<.22?1:0,hours=null;
    const flat=(rich,poor)=>{if(q<rich){t='flat_rich';n='Apartment'}else if(q<poor){t='flat_poor';n='Flat';o.bheem=R()<.14;if(o.bheem)lock=1}else{t='flat_empty';n='Empty flat';o.squat=R()<.5;lock=k<.15?1:0}};
    if(/^(ind|shed|garage)$/.test(s)){t=q<.62?'warehouse':'garage';n=t==='garage'?'Garage':'Warehouse';hours=[6,18]}
    else if(/^(office|glass|civic|lab)$/.test(s)){if(D==='Centre'&&q>.8){t='flat_rich';n='Apartment'}else{t='office';n=D==='Research'?'Research offices':'Offices';hours=[7,19]}}
    else if(D==='Northgate')flat(.08,.68);else if(D==='Harbour'||D==='Foundry')flat(.05,.6);else flat(.22,.7);
    add(d,t,o,n,{lock,hours})}
  for(const d of DOORS)delete d.used}
const CHURCH_Z=67.55;
// doors off the back lanes: name, hours, how often locked
const ALLEY={kitchen:['Kitchen door',[9,23],.2],cards:['Back room',[18,5],.55],store:['Storeroom',null,.7],still:['Cellar door',null,.6],den:['Boarded door',null,.35]};
// ---- the other ways out: worked out once per door ----
function free2(x,z){if(Math.abs(x)>425||z<-425||z>425||inB(x,z,.55))return null;const g=G.nav;if(!g)return[x,z];const i=g.i(x,z);if(i>=0&&g.b[i]!==1)return[x,z];const k=g.free(x,z,2);if(k<0)return null;const p=g.pos(k);return inB(p[0],p[1],.4)?null:p}
// He comes out behind or beside the same house, in its own block, never in front of another door. Where there is no such place the room has only the one way
const doorAt=(D,x,z,r)=>ROOM_DOORS.some(d=>d!==D&&hyp(d.x-x,d.z-z)<r)||DOORS.some(d=>hyp(d.x+Math.sin(d.yaw)-x,d.z+Math.cos(d.yaw)-z)<r);
const toStreet=(p,D)=>{const q=G.nav?.path?.(p[0],p[1],D.x,D.z,60000),e=q?.at?.(-1);return!G.nav||!!e&&hyp(e[0]-D.x,e[1]-D.z)<4};
function wayOut(D,kind){const c=D.ways??={};if(kind in c)return c[kind];const b=D.b;let r=null;
  const own=kind==='back'&&ROOM_DOORS.find(d=>d.main===D);if(own)return c[kind]={x:own.x,y:own.y,z:own.z,yaw:own.yaw,label:'Leave by the back door'};
  if(kind==='roof'&&FLATROOF.test(b.style))r={x:b.x,z:b.z,y:b.h+.06,yaw:D.yaw,roof:true,label:'Go up to the roof'};
  else{const f=D.yaw;for(const a of[f+PI,f+PI/2,f-PI/2]){const x=Math.sin(a),z=Math.cos(a),h=Math.abs(x)*b.w/2+Math.abs(z)*b.d/2+1.3,half=Math.abs(z)*b.w/2+Math.abs(x)*b.d/2-.9;
      for(const u of kind==='cellar'?[6,-6,9,-9,3,-3,12,-12,0]:[0,3,-3,6,-6,9,-9,12,-12]){if(Math.abs(u)>half)continue;const p=free2(b.x+x*h+z*u,b.z+z*h-x*u);
        if(!p||hyp(p[0]-D.x,p[1]-D.z)<6||doorAt(D,p[0],p[1],4)||Object.values(c).some(q=>q&&!q.roof&&hyp(q.x-p[0],q.z-p[1])<4)||!toStreet(p,D))continue;
        r={x:p[0],z:p[1],yaw:a,label:kind==='cellar'?'Go out through the cellar':kind==='roof'?'Go down the back stairs':'Leave by the back door'};break}if(r)break}}
  if(r)r.y??=L.groundAt(r.x,r.z);return c[kind]=r}
// a standing point that is not inside a parked car or a snow bank
function clearSpot(p,yaw){const f=[Math.sin(yaw||0),Math.cos(yaw||0)];for(const[a,s]of[[0,0],[.5,0],[.4,.7],[.4,-.7],[1.1,0],[1,1.2],[1,-1.2],[1.9,0],[1.6,2],[1.6,-2],[2.6,1]]){const x=p.x+f[0]*a+f[1]*s,z=p.z+f[1]*a-f[0]*s;let ok=true;for(const h of[.45,1.25])for(let k=0;k<4&&ok;k++){const c=Math.cos(k*PI/4)*.36,q=Math.sin(k*PI/4)*.36;ok=G.phys.clear({x:x-c,y:p.y+h,z:z-q},{x:x+c,y:p.y+h,z:z+q})&&G.phys.clear({x:x+c,y:p.y+h,z:z+q},{x:x-c,y:p.y+h,z:z-q})}if(!ok)continue;const g=G.phys.ray({x,y:p.y+1.6,z},{x:0,y:-1,z:0},2.6,GR.WORLD);if(g)return{x,y:g.y+.03,z}}return{x:p.x,y:p.y+.05,z:p.z}}
// ================= the room as a place in the game =================
let cur=null,busy=false,parked=[],pending=[],chasers=[],roofed=null;const memo={};// memo: what the session remembers about a door
const mem=D=>memo[D.id]??={};
const isOpenHours=D=>!D.hours||between(...D.hours);
function locked(D){if(D.shut)return false;if(D.main)D=D.main;if(D.open||D.own||D.police||D.safe||flag()[D.id+'_open'])return false;return!!D.lock||!isOpenHours(D)}
const seenBy=(r=60)=>G.npcs.some(n=>n.jay&&!n.dead&&!n.gone&&n.state==='combat'&&n.los&&n.d<r);
function build(id){const D=cur;if(!D)return null;const night=!between(7,19),sleep=!between(6.5,22.5);let k,S;if(D.tpl==='hideout'){k=new Kit(id,...H0,7);S=hideout(k)}else{const fn=PLANS[D.tpl];k=new Kit(id,...fn.size,D.seed);S=fn(k,{...D.opt,sleep,day:night?0:1})}
  S.name=D.name;S.door=D;if(D.tpl==='church'&&wardOn())patients(S);S.theme=/^(warehouse|garage|police|market|church|launderette|gym)/.test(D.tpl)?'concrete':'office';S.dark=!isOpenHours(D)&&!D.open&&/^(shop|bakery|barber|clinic|bar|fyren|norrsken|gyllene|fiske|lucia|folkkoket|stella|office|newsroom|court|phone_exchange|bank|garage|warehouse|alley_kitchen|alley_cards)$/.test(D.tpl);return S}
// a room used by a mission: in_<plan>. No keeper, no tills, no doors of its own; the mission says who is there
function site(id){const n=id.slice(3),fn=PLANS[ROOM_AS[n]||n];if(!fn){console.error('there is no room '+id);return null}const k=new Kit(id,...fn.size,n.length*7+n.charCodeAt(0)),S=fn(k,{day:between(7,19)?1:0,sleep:false});S.staged=true;S.lit=k;if(n==='church'&&wardOn())patients(S);S.dark=false;ROOMU.lamp.value.copy(LIT);if(k.unlit&&!flag().car_key&&!lampOn.has(k.unlit))gloom(S,true);if(!S.theme||S.theme==='office')S.theme='room';S.at=ch=>markerPos(id,ch)||(ch==='@'&&k.spots.in?new THREE.Vector3(k.spots.in.x,Y0,k.spots.in.z):null);S.hides=(k.stores||[]).filter(q=>q.hide).map(q=>({x:q.x,y:q.y,z:q.z,label:q.hide}));return S}
// people outside wait where they are while the player is indoors
function park(keep){for(const n of[...G.npcs]){if(keep.has(n)||G.inside?.wait?.includes(n)/* lies in here since last time */)continue;n.sees=0;n._v=n.ch.root.visible;n.ch.root.visible=false;const w=n.ch.weapon?.obj;if(w)w.visible=false;const i=G.npcs.indexOf(n);G.npcs.splice(i,1);parked.push(n)}}
function show(n){n.ch.root.visible=n._v??true;const w=n.ch.weapon?.obj;if(w)w.visible=true}
function unpark(){for(const n of parked)if(!n.gone&&!G.npcs.includes(n)){show(n);G.npcs.push(n)}parked=[]}
const proxy={vehicle:null,dead:false,ch:{pos:V(),vel:V()}};
function cars(inn){for(const v of G.vehicles){const d=v.driver;if(!d)continue;if(inn&&d.chase===G.player)d.chase=proxy;else if(!inn&&d.chase===proxy)d.chase=G.player}}
async function enter(D0){const D=D0.main||D0;if(busy||G.inside)return;const p=G.player;if(p.vehicle||p.dead)return;if((D.own||D.safe)&&(seenBy()||G.heat.lvl>1&&G.heat.lost<3)){say('Not while they can see you');return}
  busy=true;p.busy=.6;G.audio.play(D.tpl==='warehouse'||D.police?'door_metal':'door_open',{pos:p.ch.pos,vol:.7});await G.ui.fade(1);
  if(p.dead||p.vehicle||!G.runner.free(28)){busy=false;await G.ui.fade(0);return}
  try{cur=D;const from=p.ch.pos.clone(),keep=new Set(),mates=G.npcs.filter(n=>n.ally&&n.o.follow&&!n.dead&&!n.vehicle&&n.ch.pos.distanceTo(from)<26),after=[];
    if(!D.own&&!D.safe)for(const n of G.npcs){if(!n.jay||n.dead||n.vehicle||n.state!=='combat'||n.keep)continue;const d=n.ch.pos.distanceTo(from);if(d<46&&G.time-(n.lastT||0)<5)after.push([d/4.2+2.6,n])}
    after.sort((a,b)=>a[0]-b[0]);after.length=Math.min(after.length,4);mates.forEach(n=>keep.add(n));if(G.carry?.n)keep.add(G.carry.n);
    proxy.ch.pos.copy(from);D.from={x:from.x,y:from.y,z:from.z};const S=enterInterior(D.id);if(!S){cur=null;return}S.visit=!!G.runner.m;cars(true);park(keep);G.phys.w.step();const s=D0.main&&S.kit.exits.find(e=>e.kind===(D0.ex||'back'))||S.kit.spots.in;p.teleport(s.x,Y0+.03,s.z,s.yaw);p.weaponOut&&0;
    mates.forEach((n,i)=>{n.ch.pos.set(s.x+(i%2?.8:-.8),Y0,s.z-.7-(i>>1)*.8);n.path=null});
    S.t=0;S.known=after.length>0;S.lvl0=G.heat.lvl;S.waves=0;S.waveT=15;after.forEach(([t,n],i)=>pending.push({n,t:Math.max(2.8+i*.7,t)}));if(S.known)G.heat.last.copy(p.ch.pos);
    furnish(S,D);G.focus=p.ch.pos}catch(e){console.error(e)}finally{busy=false}
  await G.ui.fade(0)}
async function leave(ex){const S=G.inside,D=S?.door;if(!D||busy)return;const p=G.player;busy=true;p.busy=.6;G.audio.play(ex.kind==='roof'||ex.kind==='cellar'?'door_metal':'door_open',{vol:.6});await G.ui.fade(1);
  try{if(G.inside===S){const w=ex.kind==='front'?{x:D.x,y:D.y,z:D.z,yaw:D.yaw}:wayOut(D,ex.kind)||{x:D.x,y:D.y,z:D.z,yaw:D.yaw},from=p.ch.pos.clone();goOut(S,w,from,ex.kind!=='front',ex.kind)}}catch(e){console.error(e)}finally{busy=false}
  await G.ui.fade(0)}
// a back way he has used once is known to him, and leads into the same room again
const known=[];function wayBack(D,c,yaw,kind){if(known.some(k=>k.main===D&&k.ex===kind)||ROOM_DOORS.some(d=>hyp(d.x-c.x,d.z-c.z)<2.6))return;known.push({...D,x:c.x,y:c.y,z:c.z,dx:c.x-Math.sin(yaw)*1.05,dz:c.z-Math.cos(yaw)*1.05,yaw,main:D,ex:kind,poi:null,name:D.name+(kind==='cellar'?', by the cellars':kind==='roof'?', by the attics':', back door')});if(known.length>12)known.shift()}
function goOut(S,w,from,second,kind){const D=S.door,p=G.player,mates=G.npcs.filter(n=>n.ally&&n.o.follow&&!n.dead),run=[];for(const n of[...G.npcs])if(n.jay&&!n.dead&&n.state==='combat'&&G.time-(n.lastT||0)<6){const d=n.ch.pos.distanceTo(from);run.push({n,t:d/4+1.2,via:n.los||G.time-n.lastT<2.5})}
  for(const q of[...run.map(q=>q.n),...mates]){const i=G.npcs.indexOf(q);if(i>=0)G.npcs.splice(i,1)}S.done=true;leaveInterior();G.phys.w.step();const c=clearSpot(w,w.yaw);p.teleport(c.x,c.y,c.z,w.yaw);if(w.roof)roofed={D,w,y:c.y};else{roofed=null;if(kind&&kind!=='front')wayBack(D,c,w.yaw,kind)}
  if(G.heat.last.y<-40)G.heat.last.set(D.x,D.y,D.z);mates.forEach((n,i)=>{G.npcs.push(n);n.path=null;n.ch.pos.set(c.x+(i%2?1:-1),c.y,c.z+.6);if(w.roof)n.flY=c.y});
  // whoever was close comes through the same door; the rest go back round to the front
  for(const q of run){const at=q.via&&!w.roof?w:D;q.n.ch.root.visible=false;q.n.ch.weapon&&(q.n.ch.weapon.obj.visible=false);chasers.push({n:q.n,t:q.t+(second&&!q.via?3:0),x:at.x,y:at.y,z:at.z})}
  G.focus=p.ch.pos;if(G.npcs.filter(n=>n.amb).length<6)G.spawner.fill(p.ch.pos);G.traffic.fill?.(p.ch.pos);G.save?.()}
// however the room is left (door, death, travel, a mission), put the street back as it was
function onLeave(S){if(!S.door)return;if(Number.isFinite(S.door.x))G.lastDoor=last=S.door;S.off?.forEach(f=>f());for(const n of[...G.npcs])if(!(n.ally&&n.o.follow)&&n!==G.carry?.n)n.remove();unpark();for(const q of pending)if(!q.n.gone&&!G.npcs.includes(q.n)){show(q.n);G.npcs.push(q.n)}pending=[];cars(false);dim(S,false);S.own.forEach(q=>q.dead=true);G.prompts=G.prompts.filter(q=>!q.rm);if(!S.done){const p=G.player;if(p.ch.pos.y<-20)p.teleport(S.door.x,S.door.y+.05,S.door.z,S.door.yaw)}if(G.heat.last.y<-40)G.heat.last.set(S.door.x,S.door.y,S.door.z);cur=null}
const DIM=new THREE.Color(.16,.18,.23),LIT=new THREE.Color(1,1,1),MOON=new THREE.Color(.36,.43,.55);
// a mission room whose lamp nobody has lit yet: grey light from the window, dead lamps, until G.roomLight(name,true)
const lampOn=new Set();
function gloom(S,on){ROOMU.lamp.value.copy(on?MOON:LIT);S.group.traverse(o=>{if(o.isMesh&&(o.name==='glow'||o.name==='pixG'))o.material.color.setScalar(on?.02:1)});for(const l of S.lamps)l.off=on&&!l.fire;S.amb0??=S.amb;S.amb=on?S.amb0*.5:S.amb0;S.gloom=on}
function dim(S,on){ROOMU.lamp.value.copy(on?DIM:LIT);S.group.traverse(o=>{if(o.isMesh&&(o.name==='glow'||o.name==='pixG'))o.material.color.copy(on?DIM:LIT)});for(const l of S.lamps)l.off=on&&!l.fire;if(on)S.amb*=.35}
// widen a prompt just enough that it can be used from the nearest floor someone can stand on
function reach(S,q,r){const n=S.nav,s=S.kit.spots.in,g=n.free(q.x,q.z,4);if(g<0)return r;const[x,z]=n.pos(g),l=n.path(s.x,s.z,x,z,9000),e=l?.length?hyp(l.at(-1)[0]-q.x,l.at(-1)[1]-q.z):99;return e<2.8?Math.max(r,e+.2):r}
// ---- prompts, takings and people for a freshly built room ----
function furnish(S,D){const k=S.kit,F=flag(),R=rng(D.seed+77),M=mem(D);S.own=[];S.folk=[];S.hush=0;const at=(q,label,fn,o={})=>{const pr={x:q.x,y:Y0+.05,z:q.z,r:o.fit?reach(S,q,o.r||1.35):o.r||1.35,label,fn,rm:true,...o,pri:-(o.pri||0),off:()=>pr.dead||busy||o.off?.()};if(typeof label==='function')Object.defineProperty(pr,'label',{get:label});S.own.push(pr);G.prompts.push(pr);return pr};S.at2=at;if(S.dark)dim(S,true);
  if(D.tpl==='hideout')home(S,D,at);else if(D.tpl==='safehouse'||D.safe)safe(S,D,at);else generic(S,D,at,k,F,R,M);
  stores(S,D,k,M);
  // things to pick up, once
  k.takes.forEach(t=>{const key=`${D.id}_t${t.id}`,note=t.kind==='note'?noteFor(D):null;if(F[key]||t.kind==='note'&&!note){t.sub.g.visible=false;return}const L0={cash:'Take the cash',ammo:'Take the ammunition',med:'Take the dressings',key:'Take the key',note:'Read'}[t.kind];
    at(t,L0,q=>{if(t.kind==='med'&&G.player.hp>=G.player.maxHp-4){say('You are not hurt. Leave it for someone who is');return}if(t.kind==='ammo'&&!ammo(R))return;F[key]=true;q.dead=true;if(t.kind!=='note')t.sub.g.visible=false;G.player.ch.play('PickUp_Table',{rate:1.6});took(S,D,t.kind);
      if(t.kind==='cash'){const n=Math.round((40+R()*110)*(D.tpl==='flat_rich'||D.tpl==='casino'?2.1:1)/5)*5;G.state.cash+=n;G.ui.cash(n)}else if(t.kind==='med'){G.player.heal(45);say('You dress the worst of it')}else if(t.kind==='key')key(D);else if(t.kind==='note'){F['rm_n_'+note.k]=true;paper(note)}},{r:1.15,hold:.2,pri:.25,fit:1})})
  for(const e of k.exits){const w=e.kind==='front'?null:wayOut(D,e.kind);if(e.kind!=='front'&&!w)continue;at(e,e.kind==='front'?(D.own?'Go up to the lane':'Go out'):w.label,()=>leave(e),{r:1.3,pri:-.3,door:1})}}
// drawers, cupboards, lockers: what COMBAT's loot table holds, what has been emptied stays empty; the tall ones hide a body
const STORE={police:'jay',clinic:'clinic',hospital:'clinic',bakery:'shop',shop:'shop',gunsmith:'workshop',barber:'shop',launderette:'shop',garage:'workshop',warehouse:'workshop',alley_still:'workshop',alley_store:'workshop'};
function stores(S,D,k,M){const all=k.stores||[];S.hides=all.filter(q=>q.hide).map(q=>({x:q.x,y:q.y,z:q.z,label:q.hide}));if(!G.loot?.place)return;const own=!!(D.own||D.safe||flag()[D.id+'_friend']),done=M.stores??=new Set(),nav=S.nav,got=[];let seed=D.seed;
  for(const[i,q]of all.map((q,i)=>[i,q]).sort((a,b)=>((a[0]*7+seed)%11)-((b[0]*7+seed)%11))){if(got.length>=(k.W*k.D>150?6:4))break;if(got.some(p=>hyp(p.x-q.x,p.z-q.z)<1.7)||S.own.some(p=>hyp(p.x-q.x,p.z-q.z)<.7))continue;const g=nav.free(q.x,q.z,3);if(g<0)continue;const[x,z]=nav.pos(g);if(hyp(x-q.x,z-q.z)>.8)continue;got.push(q);if(done.has(i))continue;
    const kind=BAR.test(D.tpl)&&q.kind!=='office'?'bar':EAT.test(D.tpl)?'kitchen':q.kind==='home'?STORE[D.tpl]||'home':q.kind==='workshop'&&D.tpl==='police'?'jay':q.kind;(S.off??=[]).push(G.loot.place({x,y:Y0+.05,z,kind,name:q.name,label:q.label,r:1.05,owned:own,fn:()=>{done.add(i);if(!own)took(S,D,'store')}}))}}
const noteFor=D=>{const F=flag(),l=NOTES.filter(n=>!F['rm_n_'+n.k]),fit=l.filter(n=>n.at.includes(D.tpl));return fit.length?fit[D.seed%fit.length]:l.length&&FLAT.test(D.tpl)?l[D.seed%l.length]:null};
function paper(n){const e=document.createElement('div');e.className='panel';const h=document.createElement('h2'),p=document.createElement('p'),b=document.createElement('button');h.textContent=n.t;p.textContent=n.b;p.style.cssText='max-width:34em;line-height:1.55;font-size:1.08em';b.className='b';b.textContent='Put it back';b.style.marginTop='16px';b.onclick=()=>G.ui.close();e.append(h,p,b);G.audio.play('cloth',{vol:.4});G.ui.open(e)}
function ammo(R){const g=G.player.guns,l=Object.keys(g).filter(k=>g[k].def.mag&&g[k].res<(g[k].def.reserve||0)*3);if(!l.length){if(Object.keys(g).some(k=>g[k].def.mag))say('You cannot carry more of it');else say('It fits nothing you own');return false}const k=l.includes(G.player.slot)?G.player.slot:l[0],n=g[k].def.mag*2;g[k].res+=n;say(`${g[k].def.name} ammunition +${n}`);G.audio.play('mech_reload_mag',{vol:.5});G.bus.emit('inventory');return true}
function key(D){const F=flag(),l=ROOM_DOORS.filter(d=>d!==D&&d.lock&&!F[d.id+'_open']&&!F[d.id+'_key']).sort((a,b)=>hyp(a.x-D.x,a.z-D.z)-hyp(b.x-D.x,b.z-D.z)),d=l[0];if(!d){say('A key to nothing you have found yet');return}F[d.id+'_key']=true;const dx=d.x-D.x,dz=d.z-D.z,w=Math.abs(dx)>Math.abs(dz)?(dx>0?'east':'west'):dz>0?'south':'north';G.waypoint={x:d.x,z:d.z,y:0};say(`The tag gives a door ${Math.round(hyp(dx,dz)/10)*10} metres ${w}. It is marked on your map`)}
// helping yourself in front of the owner is theft
function took(S,D,kind){if(kind==='note'||flag()[D.id+'_friend'])return;const w=S.folk.find(n=>!n.dead&&!n.asleep&&!n.friend&&n.owner&&n.canSee(G.player.ch.pos,14));if(!w)return;alarm(S,w,'rob')}
// ---------- home ----------
function home(S,D,at){const s=HIDEOUT.spots,U=G.ui,p=G.player,hid=()=>!S.slide.open;
  at(HIDEOUT.spots.in,'Go up to the lane',()=>leave({kind:'front'}),{r:1.2,pri:-.1,door:1});const w=wayOut(D,'cellar');at(HIDEOUT.spots.shaft,w.label,()=>leave({kind:'cellar'}),{r:1.2,off:hid,pri:.15,door:1});
  at(s.bed,'Rest, save and change',()=>U.safe('hideout'),{r:1.5});at(s.mirror,'Sit at the mirror',()=>U.mirror?.(),{r:1.3,off:()=>!U.mirror});at(s.wardrobe,'Open the wardrobe',()=>(U.wardrobe||(()=>U.safe('hideout')))(),{r:1.1});/* on the first evening the work order lies uppermost */const first1=()=>G.runner?.m?.id==='m01'&&!G.state.flags.order_read;at(s.map,'Look over the map',()=>U.menu?.('Map'),{r:1.4,off:first1});
  at(s.radio,'Call Anton',()=>{if(G.runner?.radio?.())return;const F=flag();if(U.talking?.())return;const q=ANTON.find(r=>!F['rm_'+r.k])||ANTON.at(-1);F['rm_'+q.k]=true;U.line('Anton',q.t,true)},{r:1.3});
  // the starter weapon lies in plain sight on the map table until it is taken
  if(!flag().rm_gun&&!p.guns.pistol&&!p.guns.pistol_s){const q=hw(SPOTS.gun[0],SPOTS.gun[1]),g=new THREE.Group(),lay=(o,x,z,y,a)=>{o.traverse(m=>{if(m.isMesh){m.castShadow=m.receiveShadow=true}});const t=new THREE.Group();o.rotation.z=Math.PI/2;t.add(o);t.rotation.y=a;t.position.set(x,y,z);g.add(t)};lay(inst('wpn_pistol'),0,0,.822,1.05);const mag=inst('wpn_pistol').getObjectByName('mag');if(mag){const m=mag.clone(),b=new THREE.Box3().setFromObject(m);m.position.sub(b.getCenter(new THREE.Vector3()));lay(m,.27,.06,.815,.5)}g.position.set(q.x,Y0-.02,q.z);S.group.add(g);
    at(s.map,'Take the pistol',me=>{me.dead=true;flag().rm_gun=true;g.visible=false;p.ch.play('PickUp_Table',{rate:1.5});p.give('pistol',WEAPONS.pistol.mag*3);p.equip?.('pistol');G.audio.play('mech_reload_mag',{vol:.6});say('Service 9. Hold right mouse to aim, left mouse to fire, '+LABEL('reload')+' to reload');G.bus.emit('inventory')},{r:1.5,pri:.5,off:first1})}
  // one thing after the other off the wall, then his magazines are filled there
  const NAMES={shotgun:'shotgun',pistol:'pistol',knife:'knife'},next=()=>WALL.find(hangs),short=()=>Object.values(p.guns).some(g=>g.def.mag&&g.res<(g.def.reserve||0));
  at(s.weapons,()=>{const w=next();return w?'Take the '+NAMES[w]:short()?'Fill your magazines':'Nothing more to take'},()=>{const w=next(),F=flag();if(w){F['rm_wall_'+w]=true;p.give(w,w==='shotgun'?18:w==='pistol'?WEAPONS.pistol.mag*3:0);if(!F.rm_smoke){F.rm_smoke=true;p.give('smoke',2)}p.ch.play('PickUp_Table',{rate:1.5});p.equip?.(w);say(w==='shotgun'?'Doorman 12, eighteen shells. It is loud':w==='pistol'?'Service 9 and three magazines':'A knife. Nobody hears it')}
    else if(short()){for(const k in p.guns){const g=p.guns[k],n=g.def.reserve||0;if(g.def.mag&&g.res<n)g.res=n}say('Every magazine filled')}else{say('You have all you can carry');return}G.audio.play('mech_reload_mag',{vol:.6});G.bus.emit('inventory')},{r:1.6,off:hid});
  at(s.wash,'Wash off the toxin',()=>{p.busy=1.6;p.ch.play('Interact',{loop:true,rate:.8});setTimeout(()=>{p.ch.stop();G.toxin.reset();if(p.hp<p.maxHp)p.heal(100);G.residue.clean(D.x,D.z,40);say('Clean hands, clean coat. The step outside is clean too')},1500)},{r:1.1});
  for(const q of[s.panel,s.inside])at(q,()=>S.slide.open?'Close the brick panel':'Slide the bricks aside',()=>S.slide.toggle(),{r:1.0,pri:-.1})
}
function safe(S,D,at){const U=G.ui,id=D.safe;for(const u of S.kit.uses){if(u.kind==='bed')at(u,'Rest, save and change',()=>U.safe(id),{r:1.6});else if(u.kind==='wardrobe')at(u,'Change clothes',()=>U.safe(id),{r:1.4});else if(u.kind==='mirror')at(u,'Sit at the mirror',()=>U.mirror?.(),{r:1.3,off:()=>!U.mirror});else if(u.kind==='radio')at(u,'Listen to the radio',radio,{r:1.2})}}
let rn=0;function radio(){const U=G.ui;if(U.talking?.())return;const st=G.state,F=flag(),last=[...(st.done||[])].reverse().find(m=>NEWS[m]);const l=[];if(last){const n=NEWS[last];if(n.jay&&n.jay!=='...')l.push({s:'Novak',t:n.jay});if(n.six)l.push({s:'Station Six',t:n.six})}else l.push({s:'Novak',t:NEWS.start.jay});l.push(...RADIO.filter(r=>!r.six||F.done_s19||(st.done||[]).includes('s19')||!between(6,21)));const q=l[rn++%l.length];U.line(q.s,q.t,true)}
// ---------- everyone else's rooms ----------
const SITS={1:0,stool:.3,low:-.04,pew:0};
function generic(S,D,at,k,F,R,M){const closed=S.dark,p=G.player,spots={};for(const u of k.uses)(spots[u.kind]??=[]).push(u);
  const flat=FLAT.test(D.tpl),hr=hour();S.zone=D.police?['room',0,['jay']]:PRIVATE.test(D.tpl)?['room',0,['jay','official']]:null;
  // who is in
  if(!closed&&!M.empty)for(const w of k.people)person(S,D,w,at,spots,F,R,M);else if(closed&&OFFICE.test(D.tpl))for(const w of k.people)if(w.role==='guard')person(S,D,w,at,spots,F,R,M);
  const keeper=S.folk.find(n=>n.role==='keeper'||n.role==='cashier');S.keeper=keeper;const minded=()=>keeper&&!keeper.dead&&!keeper.gone;
  for(const u of spots.till||[]){const key=D.id+'_till';at(u,()=>minded()?'Make them empty the till':'Empty the till',()=>{if(F[key]){say('There is nothing left in it');return}const armed=threat();if(minded()&&!armed)return;F[key]=true;const n=Math.round((60+R()*180)*(D.tpl==='casino'?3:1)/5)*5;G.audio.play('cash',{vol:.6});G.state.cash+=n;G.ui.cash(n);robbed(D);if(minded()){keeper.speak(pick(LINES.keeper.rob));alarm(S,keeper,'rob');/* he will know him again, and one in four has something under the counter */if(G.mind){const m=G.mind.of(keeper);M.who=G.mind.desc(.92);M.whoT=G.time;m.hid=M.hid??=G.mind.has(keeper);G.mind.keeper(keeper,'rob')}G.heat.add(1,p.ch.pos,2);call(S,11)}},{r:1.75,hold:minded()?1:.7,pri:.1,off:()=>F[key]||minded()&&!threat()})}
  for(const u of spots.safe||[]){const key=D.id+'_safe';if(F[key])continue;const open=how=>{if(F[key])return;F[key]=true;g.open=true;const n=Math.round((220+R()*420)*(D.tpl==='flat_rich'?1.4:1)/10)*10;G.state.cash+=n;G.ui.cash(n);say(how?'The lock drops out of the door':'The third number was a birthday');robbed(D);took(S,D,'cash')};const g={kind:'safe',x:u.x,y:u.y,z:u.z,open:false,label:'wall safe',what:'safe',hp:1,time:2.4,r:.2,release:m=>open(m)};S.gates.push(g);at(u,'Work the dial',()=>open(false),{r:1.3,hold:6,off:()=>F[key]})}
  for(const u of spots.radio||[])at(u,'Listen to the radio',radio,{r:1.2,pri:-.2});
  for(const u of spots.mirror||[])at(u,'Use the mirror',()=>G.ui.mirror?.(),{r:1.15,pri:-.2,off:()=>!G.ui.mirror||G.heat.lvl>1});
  for(const u of spots.wash||[])at(u,'Use a machine',()=>G.ui.shop('launderette'),{r:1.4,off:()=>closed});
  for(const u of spots.hide||[])at(u,'Hide',()=>hideAway(S,D,null),{r:1.5,off:()=>G.heat.lvl<1});
  for(const u of spots.cells||[]){const pr=S.folk.find(n=>n.role==='prisoner');if(!pr||F[D.id+'_cell'])continue;const go=()=>{if(F[D.id+'_cell']||pr.dead)return;F[D.id+'_cell']=true;g.open=true;pr.speak(pick(LINES.prisoner&&LINES.freed));G.state.rep=(G.state.rep||0)+2;say('They are out. They will not forget it');pr.ghost=true;pr.pin=false;run(S,pr);G.audio.play('door_metal',{pos:pr.ch.pos});if(S.folk.some(n=>n.jay&&!n.dead&&n.canSee(p.ch.pos,20)))G.heat.add(1,p.ch.pos,2)};const g={kind:'S',x:u.x,y:u.y,z:u.z-.1,open:false,label:'cell bars',what:'cell bars',hp:1,time:2,r:.3,release:go};S.gates.push(g);at(u,'Work the lock',go,{r:1.5,hold:4,off:()=>g.open||pr.dead})}
  // now and then a patrol is already going through the drawers
  M.roll??=Math.random();if(flat&&D.tpl!=='flat_empty'&&!D.opt.bheem&&M.roll<.15&&!M.searched&&G.heat.lvl<2&&between(7,23)){M.searched=true;const s=k.spots.in,o=S.folk[0];S.search=[];for(let i=0;i<2;i++){const q=openSpot(S,s,2.5+i*2);const n=G.spawner.make('police',{x:q[0],y:Y0,z:q[1]},{state:'patrol',range:4,hostile:true});n.role='police';S.folk.push(n);S.search.push(n)}S.leaveT=38;if(o){o.asleep=false;o.searched=true}setTimeout(()=>{if(G.inside===S){S.search[0]?.speak(pick(LINES.search));setTimeout(()=>G.inside===S&&o&&!o.dead&&o.speak(pick(LINES.resident.searched)),2600)}},900)}}
const threat=()=>{const p=G.player;return p.weaponOut||!p.gloved};
const openSpot=(S,s,d)=>{const n=S.nav;for(let i=0;i<40;i++){const a=rand(0,6.28),x=s.x+Math.sin(a)*d*rand(.6,1.4),z=s.z+Math.cos(a)*d*rand(.6,1.4);if(!n.blocked(x,z)&&n.path(s.x,s.z,x,z))return[x,z]}return[s.x,s.z]};
const KIND={keeper:['civ_m1','civ_f1','civ_m2','civ_f3'],customer:['civ_m1','civ_f1','civ_m3','civ_f2','civ_m5','civ_f4','worker'],patient:['civ_f3','civ_m2','civ_m4'],resident:['civ_f1','civ_m1','civ_f3','civ_m5','civ_f2'],squatter:['civ_m2','civ_m3'],seller:['civ_f2','civ_m1','civ_f1','worker'],worker:['civ_f1','civ_m1'],guard:['suit_m'],police:['police'],prisoner:['bheem_m'],cashier:['suit_f'],priest:['suit_m'],hider:['bheem_m'],cook:['civ_m2','civ_f3','civ_m4'],waiter:['civ_m1','civ_f2','civ_m3']};
function person(S,D,w,at,spots,F,R,M){const role=w.role,key=`${D.id}_x${S.folk.length}`;if(M[key]==='gone'||role==='prisoner'&&F[D.id+'_cell']||role==='hider'&&F.rm_hider)return;let kind=role==='family'?'bheem_m':KIND[role][R()*KIND[role].length|0],tint;
  if(w.char&&inst&&G.spawner.has?.(w.char)!==false)kind=w.char;if(role==='worker'&&!w.char){if(/warehouse|garage/.test(D.tpl))kind='worker';else if(OFFICE.test(D.tpl))kind=R()<.5?'suit_m':'suit_f'}if(w.look==='medic')tint={cloth:0xdfe3e0};if(w.look==='suit'||D.tpl==='hotel'&&role==='keeper'||D.tpl==='casino'&&role==='keeper')kind=R()<.5?'suit_m':'suit_f';if(role==='priest')tint={cloth:0x2a2a2e};if(role==='cook')tint={cloth:0xe4e2da};if(role==='waiter')tint={cloth:w.look==='suit'?0x1e1e22:0x2c3032};
  const n=G.spawner.make(kind,{x:w.x,y:Y0,z:w.z},{state:'idle',yaw:w.yaw,...(tint?{tint}:{}),...(role==='police'?{range:4}:{hostile:false})});n.role=role;n.mk=key;n.w=w;n.ch.yaw=w.yaw;S.folk.push(n);
  if(role==='police'){if(!w.sit&&!w.desk)n.state=n.o.state='patrol';else if(w.sit)seat(n,w);return n}
  n.keep=true;n.pin=!w.roam;n.owner=/keeper|resident|worker|cashier|guard|cook|waiter/.test(role);n.hear=(p,r)=>{if(n.dead)return;if(n.asleep){n.wake=(n.wake||0)+(r>18?1:.4);return}scare(S,n,p)};n.flee=p=>scare(S,n,p);
  if(w.sit)seat(n,w);if(w.desk){seat(n,w)}
  if(role==='worker'&&w.bench)n.ch.play('Fixing_Kneeling',{loop:true}),n.act='Fixing_Kneeling';if(w.roam){n.state=n.o.state='wander';n.pin=false}
  acting(n,w);if(role==='customer'&&BAR.test(D.tpl)&&!w.sit)n.ch.play('Idle_Talking_Loop',{loop:true});if(role==='squatter'||role==='hider')n.ch.play('Idle_FoldArms_Loop',{loop:true});
  if(role==='resident'&&w.guest)n.mood='kind';else if(role==='resident'){const r=((D.seed*2654435761)>>>0)/4294967296;n.mood=F[D.id+'_friend']||r<.12?'kind':r<.5?'scared':'loyal';if(w.bed&&!between(6.5,22.5)&&D.opt)lie(S,n,w.bed)}else if(role==='patient'&&w.bed)lie(S,n,w.bed),n.mood='kind';else if(role!=='resident')n.mood=role==='family'||role==='priest'||role==='squatter'||role==='hider'||role==='prisoner'?'kind':role==='guard'||D.tpl==='casino'?'loyal':R()<.12?'kind':'scared';
  if(n.mood==='kind'&&role!=='resident')n.friend=role!=='keeper';if(F[D.id+'_friend'])n.friend=true;
  // talking
  const spot=role==='keeper'&&spots.counter?.[0]||(role==='cashier'?spots.till?.[0]:null),shop=w.shop&&SHOPS[w.shop]?w.shop:null;const q=at(spot||n.ch.pos,()=>n.asleep?'Wake them':role==='resident'&&n.mood==='kind'&&G.heat.lvl>0?'Ask to be hidden':role==='priest'&&G.heat.lvl>0?'Ask for sanctuary':shop?'Buy something':role==='family'&&!F[D.id+'_gift']&&G.state.cash>=100?'Give them 100 kr for fuel':'Talk',()=>talk(S,D,n,shop),{fit:!spot,r:spot?1.5:1.7,pri:spot?.05:-.15,off:()=>n.dead||n.gone||n.scaredT>0||threat()&&!!shop});if(!spot)n.pr=q;return n}
// what staff and guests do with their hands. Clips that a build does not have fall back to standing or sitting still
// l: pose for the whole body, g: gesture of the arms every e seconds, lp: how long a looping gesture goes on
const ACT={cook:{l:['cook'],g:'use',e:[1.4,3.2]},bar:{l:['wipe_table'],g:'pour',lp:[3,5],e:[8,16]},serve:{l:['tray'],g:'serve',e:[9,16]},drink:{l:['sit_drink'],g:'sip',lp:[3,6],e:[8,18]},eat:{l:['sit_eat'],g:'eat',lp:[6,11],e:[9,17]},piano:{l:['sit_piano'],g:null,e:[9,9]}};
function acting(n,w){const a=ACT[w.act];if(!a)return;const c=a.l.find(c=>!/~/.test(c)&&n.ch.has?.(c));if(c&&!w.sit){n.act=c;n.ch.play(c,{loop:true,at:Math.random()*2})}else if(c&&w.sit&&c!=='sit')n.act=c,n.ch.play(c,{loop:true,at:Math.random()*2});n.actG=a;n.actT=rand(...a.e)}
function seat(n,w){n.ch.seated=true;const y=Y0+(SITS[w.sit]??0);n.gy=()=>y;n.ch.pos.y=y;n.act='Sitting_Idle_Loop';n.ch.play(Math.random()<.4?'Sitting_Talking_Loop':'Sitting_Idle_Loop',{loop:true,at:Math.random()*2});n.sat=true}
function stand(S,n){if(!n.sat)return;n.sat=false;n.ch.seated=false;delete n.gy;n.act=null;n.ch.stop(.35);const p=n.ch.pos,g=S.nav.free(p.x+Math.sin(n.ch.yaw)*.5,p.z+Math.cos(n.ch.yaw)*.5,4);if(g>=0){const q=S.nav.pos(g);p.x=q[0];p.z=q[1]}}
// LayToIdle starts flat on the back; held at its first frame it is someone in bed
function lie(S,n,b){n.asleep=true;const x=b[0]-S.kit.W/2,z=b[2]-S.kit.D/2,y=Y0+b[1];n.gy=()=>y;n.ch.pos.set(x,y,z);n.ch.yaw=b[3];n.ch.seated=true;n.ch.play('LayToIdle',{rate:.0001,hold:true,fade:.01});if(b[4]){n.fit_={x,y,z,yaw:b[3],n:0}}}
// a bed with a fifth number names the place of the hips: the body is moved until they lie there and the head points the right way
function settle(n){const f=n.fit_,b=n.ch.b,h=b?.pelvis,q=b?.Head;if(!h||!q||n.wnd||n.dead){n.fit_=null;return}if(++f.n<3)return;n.ch.root.updateMatrixWorld(true);const a=h.getWorldPosition(new THREE.Vector3()),c=q.getWorldPosition(new THREE.Vector3());let d=f.yaw-Math.atan2(c.x-a.x,c.z-a.z);d=Math.atan2(Math.sin(d),Math.cos(d));if(Math.abs(d)>.03)n.ch.yaw+=d;else{n.ch.pos.x+=f.x-a.x;n.ch.pos.z+=f.z-a.z;const y=n.ch.pos.y+f.y-a.y;n.ch.pos.y=y;n.gy=()=>y}if(f.n>12)n.fit_=null}
function wakeUp(S,n){if(!n.asleep||n.dead)return;n.asleep=false;delete n.gy;n.ch.seated=false;n.ch.pos.set(n.w.x,Y0,n.w.z);n.ch.yaw=Math.atan2(G.player.ch.pos.x-n.w.x,G.player.ch.pos.z-n.w.z);n.ch.play('LayToIdle',{rate:1.5,fade:.05});n.speak(pick(LINES.resident.wake),1);n.upT=2.4}
const face=(n,p=G.player.ch.pos)=>{if(!n.sat)n.look={x:p.x,z:p.z},n.state='hold';n.glance(p,3)};
function talk(S,D,n,shop){const p=G.player,F=flag(),role=n.role;n.mute=0;n.constructor.bk=0;if(n.asleep){wakeUp(S,n);return}if(!/worker/.test(role)||!n.act)face(n);
  const hot=G.heat.lvl>0;if(hot&&(role==='resident'&&n.mood==='kind'||role==='priest')){hideAway(S,D,n);return}
  if(role==='family'){if(!F[D.id+'_gift']&&G.state.cash>=100){F[D.id+'_gift']=true;G.state.cash-=100;G.state.rep=(G.state.rep||0)+1;G.audio.play('cash',{vol:.4});n.speak(pick(LINES.familyGift))}else n.speak(pick(hot?LINES.familyScared:LINES.family));return}
  if(!p.gloved&&role==='keeper'){n.speak(pick(LINES.keeper.green));return}
  if(n.knew===2){n.say('keeper_again',true);if(!n.friend)phone(S,n);return}
  if(shop){if(/^rm_/.test(shop))SHOPS[shop].name=(D.main||D).name;n.speak(pick(D.hours&&!isOpenHours(D)?LINES.keeper.night:LINES.keeper.hi));G.ui.shop(shop);return}
  if(n.owner&&n.mood==='loyal'&&(G.heat.exposed()||n.saw)){scare(S,n,p.ch.pos);return}
  const w=n.w,l=role==='keeper'?LINES[w.talk]||LINES.keeper.hi:role==='customer'?(BAR.test(D.tpl)?LINES.drinker:D.tpl==='casino'?LINES.gambler:LINES.customer):role==='worker'?LINES[w.look]||LINES.worker:role==='resident'?(n.searched&&S.saved?LINES.resident.saved:w.guest?LINES.resident.guest:n.mood==='kind'?LINES.resident.kind:LINES.resident.day):LINES[role]||LINES.customer;
  if(role==='hider'){F.rm_hider=true;G.state.rep=(G.state.rep||0)+1}n.speak(pick(l));
  if(role==='resident'&&n.searched&&S.saved&&!F[D.id+'_friend']){F[D.id+'_friend']=true;n.friend=true;n.mood='kind';const c=80+(D.seed%5)*20;G.state.cash+=c;G.ui.cash(c)}}
// someone inside covers for you: only works when nobody hostile can see
async function hideAway(S,D,n){if(busy)return;if(S.folk.some(o=>o.jay&&!o.dead&&o.los)||pending.some(q=>q.t<1.5)||G.npcs.some(o=>o.jay&&!o.dead&&o.state==='combat'&&o.los)){say('They would see where you went');return}const M=mem(D);if(M.hid&&G.time-M.hid<240){n?.speak('Not again. Not tonight.');return}M.hid=G.time;busy=true;n?.speak(pick(n.role==='priest'?LINES.resident.hide:LINES.resident.hide));await G.ui.fade(1);
  if(G.inside===S){G.weather.time((hour()+.5)%24);G.heat.clear();S.known=false;S.waves=9;for(const q of pending)q.n.gone||q.n.remove();pending=[];for(const o of[...G.npcs])if(o.jay&&!o.dead){o.remove();S.folk=S.folk.filter(q=>q!==o)}for(const o of parked)if(o.heatUnit&&!o.gone&&!o.vehicle)o.remove();if(n)flag()[D.id+'_friend']=true}
  await G.ui.fade(0);busy=false;say('Half an hour later the stairs are quiet');n&&!n.dead&&setTimeout(()=>G.inside===S&&n.speak(pick(LINES.resident.hid)),700)}
// ---- fear, calls and arrivals ----
function scare(S,n,p){if(n.dead||n.friend&&!G.player.weaponOut&&S.t>2&&n.role!=='customer')return;if(n.asleep){n.wake=1.2;return}if(n.scaredT>0){n.scaredT=9;return}n.scaredT=10;const pl=G.player,armed=threat(),d=n.ch.pos.distanceTo(pl.ch.pos);
  if(n.sat)stand(S,n);n.ch.stop?.(.15);n.act=null;n.state='idle';n.path=null;const e=S.kit.spots.in,far=hyp(e.x-n.ch.pos.x,e.z-n.ch.pos.z),block=hyp(e.x-pl.ch.pos.x,e.z-pl.ch.pos.z)<far*.7;
  if(/customer|patient|seller|worker|squatter/.test(n.role)&&!block&&far<16&&Math.random()<.75){n.say('panic',Math.random()<.4);run(S,n);return}
  n.duck=true;n.cower=true;if(n.role==='resident')n.speak(pick(LINES.resident.scared));else if(n.role==='keeper')n.speak(pick(armed?LINES.keeper.armed:LINES.keeper.armed));else if(n.role==='guard')n.speak(pick(LINES.guard));else n.say('panic')}
// "You. Out." With the pistol from under the counter if he keeps one, with the telephone if not
function again(S,n,M){const p=G.player.ch.pos;if(n.asleep)return;if(!n.sat)face(n);n.saw=true;if(M.hid!==undefined)G.mind.of(n).hid=M.hid;if(G.mind.provoke(n,G.player,'again'))return;n.mute=0;n.say('keeper_again',true);setTimeout(()=>{if(G.inside===S&&!n.dead&&!n.out&&!n.shoot&&!n.leaving&&!(n.scaredT>0))phone(S,n)},rand(2200,4500))}
// somebody from the street put his head in at the door and said what the man looks like
function warn(q,D){const d=ROOM_DOORS.find(d=>!d.own&&!d.safe&&!d.shut&&hyp(d.x-(q.out?.x??q.x),d.z-(q.out?.z??q.z))<2.6);if(!d)return false;const M=mem(d.main||d);if(!M.who){M.who={...D,cc:D.cc*.6,fc:D.fc*.6};M.whoT=G.time;M.warned=1}return true}
function run(S,n){const e=S.kit.spots.in;n.pin=false;n.duck=false;n.leaving=true;n.scaredT=60;n.goalNow(e.x,e.z,4.6);n.gx=e.x;n.gz=e.z}
function alarm(S,n,why){if(n.friend)return;scare(S,n,G.player.ch.pos);n.saw=true;if(why==='rob')G.heat.add(.35,G.player.ch.pos,1)}
// someone rang: units come in by the front door after t seconds
function call(S,t){if(S.known)return;S.known=true;S.waveT=t}
function arrive(S,n){const s=S.kit.spots.in;show(n);if(!G.npcs.includes(n))G.npcs.push(n);n.ch.pos.set(s.x+rand(-.25,.25),Y0,s.z);n.ch.yaw=s.yaw;n.path=null;n.cover=null;n.pathT=0;delete n.flY;n.duck=false;n.state='combat';n.role=n.role||null;n.last=G.player.ch.pos.clone();n.lastT=G.time;n.react=rand(.5,1.1);n.alert=1;S.folk.includes(n)||S.folk.push(n);G.audio.play('door_open',{pos:n.ch.pos});if((S.arr=(S.arr||0)+1)%2)n.speak(pick(LINES.follow),1)}
const WAVE=[null,null,['police','police'],['police','trooper'],['trooper','trooper'],['trooper','heavy'],['trooper','heavy']];
function live(S,dt){const D=S.door,p=G.player,pp=p.ch.pos;S.t+=dt;if(S.zone)G.heat.zone=S.zone;
  // light through the windows and snow outside
  const W=G.weather,d=clamp(W.day,0,1),U=ROOMU;U.day.value.setRGB(lerp(.1,1.55,d),lerp(.13,1.7,d),lerp(.2,1.9,d));U.night.value=d>.35?0:1;U.t.value=G.time;U.snow.value=clamp(W.cur?.snow??.4,0,1);
  if(D.own||D.safe){for(const l of S.lamps)l;return}
  for(let i=pending.length;i--;){const q=pending[i];if((q.t-=dt)<=0){pending.splice(i,1);if(!q.n.gone&&!q.n.dead)arrive(S,q.n)}}
  if(G.heat.lvl>=2&&G.heat.lvl>S.lvl0&&!S.known&&S.folk.some(n=>!n.dead&&!n.asleep))call(S,14);
  if(S.known&&G.heat.lvl>=2&&!p.dead){if((S.waveT-=dt)<0&&S.waves<Math.min(4,G.heat.lvl)&&G.npcs.filter(n=>n.jay&&!n.dead).length<5){S.waves++;S.waveT=15;for(const k of WAVE[Math.min(6,G.heat.lvl)]){const n=G.spawner.make(k,{x:S.kit.spots.in.x,y:Y0,z:S.kit.spots.in.z},{state:'combat',hostile:true});n.heatUnit=true;arrive(S,n)}}}
  const spd=hyp(p.ch.vel.x,p.ch.vel.z),armed=p.weaponOut||!p.gloved;S.chat=(S.chat??rand(3,7))-dt;
  for(const n of[...S.folk]){if(n.gone){S.folk.splice(S.folk.indexOf(n),1);continue}if(n.dead){const M=mem(D);M[n.mk]='gone';continue}const dd=n.ch.pos.distanceTo(pp);
    if(n.pr){n.pr.x=n.ch.pos.x;n.pr.z=n.ch.pos.z}if(n.actG?.g&&!(n.scaredT>0)&&!n.leaving&&!n.asleep&&(n.actT-=dt)<0){const a=n.actG;n.actT=rand(...a.e);if(dd<14&&n.ch.has?.(a.g)&&n.ch.gesture?.(a.g)&&a.lp)n.actOff=rand(...a.lp)}if(n.actOff>0&&((n.actOff-=dt)<=0||n.scaredT>0||n.leaving)){n.actOff=0;if(n.ch.ges?.name===n.actG.g)n.ch.drop(n.ch.ges,.3)}
    if(n.jay)continue;
    if(n.fit_)settle(n);
    if(n.asleep){const loud=p.crouching?0:spd>3.4?dd<8?.9:0:spd>.5&&dd<3?.22:0;n.wake=Math.max(0,(n.wake||0)+(loud||-.05)*dt);if(n.wake>1)wakeUp(S,n);continue}
    if(n.upT>0){if((n.upT-=dt)<=0){if(armed||n.mood==='scared')scare(S,n,pp);else if(n.mood==='loyal')phone(S,n);else{face(n);n.speak(pick(LINES.resident.kind))}}continue}
    if(n.out||n.wnd||n.shoot||n.fight)continue;
    if(n.leaving){const e=S.kit.spots.in;if(hyp(e.x-n.ch.pos.x,e.z-n.ch.pos.z)<.9||(n.outT=(n.outT||0)+dt)>14){mem(D)[n.mk]='gone';if(n.role!=='prisoner'&&n.role!=='customer'&&!n.friend&&S.t>1&&G.heat.lvl>0)call(S,10);n.remove();continue}n.goal(e.x,e.z,4.6);continue}
    if(n.scaredT>0){n.scaredT-=dt;if(armed&&dd<9)n.scaredT=Math.max(n.scaredT,4);if(n.scaredT<=0){n.duck=false;n.cower=false;if(n.owner&&!n.friend&&n.mood!=='kind'&&(n.saw||n.mood==='loyal'))phone(S,n);else face(n)}continue}
    if(n.ringT>0){if(armed&&dd<5&&n.canSee(pp,6,false)){n.ringT=0;n.ch.stop();scare(S,n,pp);continue}n.face={x:pp.x,z:pp.z};if((n.ringT-=dt)<=0){n.ch.stop();G.heat.add(1,pp,2);call(S,9);n.scaredT=6}continue}
    if(armed&&p.weaponOut&&dd<8&&n.canSee(pp,8,true)&&(n.eye2=(n.eye2||0)+dt)>.5){n.eye2=0;scare(S,n,pp);continue}
    // the man who emptied the till, or one he was warned about, walks in again
    {const M=memo[D.id];if(M?.who&&!n.knew&&n.owner&&!n.friend&&dd<9&&S.t>.7&&G.time-(M.whoT||0)>20&&G.mind&&n.canSee(pp,10,true)){const k=G.mind.fits(M.who,n);if(k>.5){n.knew=2;n.hi=true;again(S,n,M)}else if(k>.27&&!n.half){n.half=1;face(n);n.say('mind_doubt',true)}}}
    if(n.owner&&!n.friend&&dd<7&&!n.hi&&S.t>.8&&n.canSee(pp,8,true)){n.hi=true;n.glance(pp,3);const L1=n.role==='resident'?(n.mood==='kind'?LINES.resident.kind:LINES.resident.day):n.role==='guard'?LINES.guard:null;if(L1&&!n.searched){face(n);n.speak(pick(L1));if(n.role==='guard'||n.mood==='loyal'&&G.heat.exposed())n.doubt=6}}
    if(n.doubt>0&&dd<14){if((n.doubt-=dt)<=0)phone(S,n)}
    if(S.chat<0&&dd<6&&/customer|seller|patient|worker/.test(n.role)&&Math.random()<.5){S.chat=rand(6,13);n.glance(pp,2);n.speak(pick(n.role==='seller'?LINES.seller:n.role==='worker'?LINES[n.w.look]||LINES.worker:n.role==='patient'?LINES.patient:BAR.test(D.tpl)?LINES.drinker:D.tpl==='casino'?LINES.gambler:LINES.customer))}}
  if(D.tpl==='hospital')hospitalRoom(S,dt,{phone,scare,face});if(S.chat<-1)S.chat=rand(2,5);
  if(S.search){const a=S.search.filter(n=>!n.dead&&!n.gone);if(!a.length)S.saved=true,S.search=null;else if(a.every(n=>n.state==='patrol')&&(S.leaveT-=dt)<0){const e=S.kit.spots.in;S.saved=true;for(const n of a){n.o.range=.2;n.home.set(e.x,Y0,e.z);n.goal(e.x,e.z,1.6);if(hyp(e.x-n.ch.pos.x,e.z-n.ch.pos.z)<1.2)n.remove()}}}}
function phone(S,n){if(n.ringT>0||n.rang||S.known)return;n.rang=true;n.ringT=7;n.duck=false;n.cower=false;n.ch.play('Idle_TalkingPhone_Loop',{loop:true,fade:.25});n.speak(pick(LINES.resident.loyal),1)}
// ================= at the street door =================
const AT={x:0,z:0,yaw:0},DP={x:0,y:0,z:0,r:1.55,pri:.3,door:1,D:null,label:'Go in',hold:0,off:()=>!DP.D||!!G.inside||busy||!!G.cine,fn:()=>door(DP.D)},LOCK={x:0,y:0,z:0,what:'lock',hp:1,time:2,r:.2,onMelt(){const D=LOCK.D;if(D){flag()[D.id+'_open']=true;say('The lock drops out of the door')}}},RP={x:0,y:0,z:0,r:3.2,label:'Go up to the lane',off:()=>!roofed||!!G.inside||busy,fn:async()=>{const{D}=roofed;busy=true;await G.ui.fade(1);const c=clearSpot(D,D.yaw);G.player.teleport(c.x,c.y,c.z,D.yaw);for(const n of G.npcs)if(n.ally&&n.o.follow){delete n.flY;n.ch.pos.set(c.x+1,c.y,c.z)}roofed=null;busy=false;await G.ui.fade(0)}};
const hasBar=()=>!!G.player.guns.crowbar;
function door(D){if(!D)return;if(D.shut){G.audio.play('door_metal',{vol:.3,rate:.8});say(D.shut);return}const F=flag();if(!locked(D))return enter(D);if(F[D.id+'_key']){F[D.id+'_open']=true;G.audio.play('door_open',{vol:.4});return enter(D)}
  if(hasBar()){F[D.id+'_open']=true;const p=G.player.ch.pos;G.audio.play('door_metal',{pos:p});for(const n of G.npcs)if(n.jay&&!n.dead&&n.ch.pos.distanceTo(p)<16)n.hear(p,16,G.player);G.heat.crime('theft',p);return enter(D)}
  G.audio.play('door_open',{vol:.3,rate:1.4});say(D.hours&&!D.lock?`Shut until ${D.hours[0]}:00. Melt the lock with a bare hand, or bring a crowbar`:'Locked. Melt it with a bare hand, bring a crowbar, or find the key')}
let lt=0,safes={};
function street(dt){for(let i=chasers.length;i--;){const q=chasers[i];if((q.t-=dt)<=0){chasers.splice(i,1);const n=q.n;if(n.gone||n.dead)continue;show(n);n.ch.root.visible=true;n.ch.pos.set(q.x,q.y,q.z);n.path=null;n.pathT=0;n.cover=null;n.last=V(q.x,q.y,q.z);n.lastT=G.time;n.heatUnit=true;n.keep=false;if(n.ch.pos.distanceTo(G.player.ch.pos)<30)n.last.copy(G.player.ch.pos);G.npcs.push(n);G.audio.play('door_open',{pos:n.ch.pos})}}
  if(roofed){const p=G.player.ch.pos;if(p.y<roofed.y-3)roofed=null;else{RP.x=roofed.w.x;RP.y=roofed.y;RP.z=roofed.w.z}}
  if((lt-=dt)>0)return;lt=.2;const p=G.player,q=p.ch.pos;for(const x of[DP,RP])if(!G.prompts.includes(x))G.prompts.push(x);
  let b=null,bd=2.6;if(!p.vehicle&&!p.dead&&!G.inside&&G.runner.free(28))for(const D of ROOM_DOORS){const a=Math.abs(D.x-q.x);if(a>3)continue;const d=hyp(a,D.z-q.z);if(d<bd&&Math.abs(D.y-q.y)<2){bd=d;b=D}}
  if(!b&&known.length&&!p.vehicle&&!p.dead&&!G.inside&&G.runner.free(28))for(const D of known){const d=hyp(D.x-q.x,D.z-q.z);if(d<bd&&Math.abs(D.y-q.y)<2){bd=d;b=D}}
  DP.D=b;const T=G.toxin.meltables,i=T.indexOf(LOCK);if(!b){if(i>=0)T.splice(i,1);return}DP.x=b.x;DP.y=b.y;DP.z=b.z;const lk=locked(b),F=flag();DP.hold=lk&&!F[b.id+'_key']&&hasBar()?2:lk?0:.12;const pry=DP.hold===2;DP.anim=pry?'pry':lk?'Push_Loop':'Interact';DP.tool=pry?'crowbar':null;DP.at=pry?AT:null;if(pry){AT.x=b.dx+Math.sin(b.yaw)*.5;AT.z=b.dz+Math.cos(b.yaw)*.5;AT.yaw=b.yaw+Math.PI}
  DP.label=(b.shut?'Try the door: ':lk?F[b.id+'_key']?'Unlock: ':hasBar()?'Force the door: ':'Locked: ':'Go in: ')+b.name+(b.police&&!lk?' (restricted)':'');
  if(lk){LOCK.x=b.dx;LOCK.y=b.y+1.05;LOCK.z=b.dz;if(LOCK.D!==b||LOCK.done){LOCK.D=b;LOCK.hp=1;LOCK.done=false}if(i<0)T.push(LOCK)}else if(i>=0)T.splice(i,1)}
// safehouses: swap the street prompt that opens the menu for a door into a room
function safeDoors(){for(const q of G.prompts){if(q.rmx||typeof q.label!=='string')continue;const s=/^A place to sleep: /.test(q.label);if(!s)continue;q.rmx=true;const k=G.state.safehouses.find(k=>{const p=L.POI[k];return p&&Math.abs(p.x-2.4-q.x)<.1&&Math.abs(p.z-q.z)<.1});if(!k)continue;const off=q.off;q.off=()=>true;if(k==='hideout')continue;const own=ROOM_DOORS.find(d=>d.poi===k&&d.site);if(own){own.safe=k;own.name=G.ui.place(k);safes[k]=own;continue}const p=L.POI[k],D={id:'rms_'+k,x:q.x,y:q.y,z:q.z,dx:q.x,dz:q.z,yaw:0,b:{x:q.x,z:q.z,w:4,d:4,h:3,i:-1,j:-1,style:'x'},tpl:'safehouse',opt:{},name:G.ui.place(k),district:L.district(p.x,p.z),seed:101+k.length*37+k.charCodeAt(0),lock:0,safe:k};ROOM_DOORS.push(D);safes[k]=D}}
// the old street counters are replaced by going in and speaking to someone
function shopPrompts(){for(const D of ROOM_DOORS)if(D.poi&&SHOPS[D.poi])for(const q of G.prompts)if(!q.rmx&&q.label===SHOPS[D.poi].name&&hyp(q.x-L.POI[D.poi].x-3,q.z-L.POI[D.poi].z)<.2){q.rmx=true;q.off=()=>true;D.name=SHOPS[D.poi].name}}
let sT=0;
// Begin (or load) at home: the player wakes in the shelter, with no fade of its own. Call after the street has been filled. False if the room could not be built.
export function startAtHome(){const D=HIDEOUT.rec,p=G.player;if(!D||G.inside)return false;p.teleport(D.x,D.y+.05,D.z,D.yaw);cur=D;D.from={x:D.x,y:D.y,z:D.z};proxy.ch.pos.set(D.x,D.y,D.z);const S=enterInterior('hideout');if(!S){cur=null;return false}park(new Set());G.phys.w.step();const b=HIDEOUT.spots.bed;p.teleport(b.x,Y0+.03,b.z,-PI/2);S.t=0;S.waves=0;S.lvl0=0;furnish(S,D);G.focus=p.ch.pos;return true}
export function initRooms(){assign();for(const k in ROOM_SHOPS)SHOPS[k]??=ROOM_SHOPS[k];BUILDERS['rm_']=BUILDERS['rms_']=BUILDERS['hideout']=build;BUILDERS['in_']=site;G.prompts??=[];shopPrompts();G.bus.on('leaveInterior',onLeave);G.addSafe?.();safeDoors();
  // saving and calling for a car both work from the street door while indoors
  const bring=G.bringVehicle,save=G.save,swap=(fn,a)=>{const D=G.inside?.door,p=G.player.ch.pos;if(!D)return fn(a);const o=p.clone(),f=G.focus;p.set(D.x,D.y,D.z);G.focus=p;try{return fn(a)}finally{p.copy(o);G.focus=f}};if(bring)G.bringVehicle=id=>swap(bring,id);if(save)G.save=at=>swap(save,at);
  const wash=SHOPS.launderette;G.roomLight=(n,on=true)=>{on?lampOn.add(n):lampOn.delete(n);const S=G.inside;if(S?.lit?.unlit===n&&S.gloom===on){gloom(S,!on)}G.bus.emit('roomLight',{name:n,on})};G.rooms={warn,mem,doors:ROOM_DOORS,enter:d=>typeof d==='string'?stage(d):enter(d),leave:e=>e?leave(e):unstage(),spot:spotOf,door,wayOut,clearSpot,get busy(){return busy},get cur(){return cur},hideout:HIDEOUT,pending,chasers,locked,paper,byId:id=>ROOM_DOORS.find(d=>d.id===id)};return ROOM_DOORS}
// ================= rooms used by missions =================
// enter('bar') builds the room behind a named place without a fade: guests and keeper are in, but no doors, tills or drawers can be used. leave() closes it again;
// spot('bar','ida') gives a standing or sitting point in world coordinates while that room is open.
const SP={bar:{counter:[6.0,6.9,PI]},hotel:{desk:[2.3,9.6,-PI/2],lift:[8.4,6.6,PI/2],pass:[5.6,5.0,0]},church:{pew:[5.0,12.4,PI],candles:[2.6,8.6,-PI/2],pulpit:[4.4,8.3,PI]},casino:{table:[8.6,10.0,PI],bar:[12.2,5.4,PI],cloak:[3.6,13.6,-PI/2]},clinic:{bed:[6.6,3.3,PI/2],counter:[5.6,7.2,PI],back:[8.6,1.4,PI]},launderette:{back:[3.4,1.6,PI],counter:[6.6,5.2,PI/2]},bakery:{counter:[5.4,7.3,PI],cellar:[6.0,1.3,PI]},garage:{bench:[10.8,8.0,PI/2],van:[3.4,8.8,PI/2]},gym:{ring:[8.4,5.4,0],lockers:[4.4,2.4,PI]},school:{pegs:[11.0,6.0,PI/2],desk:[3.6,6.4,0]},police:{desk:[5.2,8.4,0],lockers:[10.6,9.6,PI/2],board:[7.4,6.0,PI]},bank:{},market:{stall:[4.0,9.2,-PI/2]},gunsmith:{counter:[3.6,6.6,PI],window:[3.4,8.9,0],back:[5.6,2.2,PI]}};
const doorOf=poi=>poi==='hideout'?HIDEOUT.rec:ROOM_DOORS.find(d=>d.poi===poi&&!d.shut)||ROOM_DOORS.find(d=>d.tpl===poi);
function stage(poi){const D=doorOf(poi);if(!D)return null;const p=G.player,from=p.ch.pos.clone();cur=D;D.from={x:from.x,y:from.y,z:from.z};proxy.ch.pos.copy(from);const S=enterInterior(D.id);if(!S){cur=null;return null}
  S.staged=true;S.done=true;S.poi=poi;S.t=0;S.waves=9;S.lvl0=9;S.known=true;cars(true);park(new Set(G.npcs.filter(n=>n.mission||n.keepIn)));G.phys.w.step();S.own=[];S.folk=[];S.dark=false;dim(S,false);const n0=G.prompts.length;if(D.tpl!=='hideout')generic(S,D,(q,label,fn,o={})=>{const pr={x:q.x,y:Y0,z:q.z,label:'',fn(){},rm:true,off:()=>true,dead:true};S.own.push(pr);return pr},S.kit,flag(),rng(D.seed+77),{roll:1});
  for(const n of S.folk){n.keep=true;n.pin=true}G.prompts.length=Math.min(G.prompts.length,n0);G.focus=p.ch.pos;return S}
function unstage(){const S=G.inside;if(!S?.door)return;S.done=true;leaveInterior();G.phys.w.step()}
function spotOf(poi,name){const S=G.inside;if(!S?.kit||S.poi&&S.poi!==poi&&S.door?.poi!==poi)return null;const k=S.kit,q=k.spots[name],y=Y0+.03;if(q)return{x:q.x,y,z:q.z,yaw:q.yaw||0};const t=SP[S.door.tpl]?.[name]||SP[poi]?.[name];if(t){const n=S.nav,x=t[0]-k.W/2,z=t[1]-k.D/2,g=n.blocked(x,z)?n.free(x,z,4):-1,p=g>=0?n.pos(g):[x,z];return{x:p[0],y,z:p[1],yaw:t[2]}}const u=k.uses.find(u=>u.kind===name);return u?{x:u.x,y,z:u.z,yaw:0}:null}
let lostT=0,last=null;
const liveStage=S=>{const d=clamp(G.weather.day,0,1),U=ROOMU;U.day.value.setRGB(lerp(.1,1.55,d),lerp(.13,1.7,d),lerp(.2,1.9,d));U.night.value=d>.35?0:1;U.t.value=G.time;U.snow.value=clamp(G.weather.cur?.snow??.4,0,1)};
export function updateRooms(dt){G.scope?.tick();updateWardGen(dt);const S=G.inside;if((sT-=dt)<0){sT=1;safeDoors()}if(S){if(!S.door||busy||S.staged){if(S?.staged)liveStage(S);return}if(G.player.ch.pos.y>-20){S.done=true;leaveInterior();return}live(S,dt);last=S.door}else{const P=G.player,q=P.ch.pos;/* below the city with no room round him (a room was left halfway through a change): back to the last door, not a long fall */if(q.y<-45&&!G.cine){if((lostT+=dt)>1.2){lostT=0;const d=last&&Number.isFinite(last.x)?clearSpot(last,last.yaw):null,n=d||(w=>({x:w[0],z:w[1]}))(L.nearestWalk(last?.x??0,last?.z??0));P.teleport(n.x,(d&&n.y!=null?n.y:L.groundAt(n.x,n.z))+.08,n.z);P.snap=true;G.focus=q;G.spawner.fill(q);G.traffic?.fill?.(q)}}else lostT=0;street(dt)}}
