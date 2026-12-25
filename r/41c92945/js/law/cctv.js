// Security cameras. A camera records, it calls nobody. What it recorded lies on a recorder in the back room until an officer fetches it,
// and until then it can be taken out, wiped, smashed, burned, or taken off the officer. Saved in G.state.cctv; missions use G.cctv.
import * as THREE from 'three';
import {G} from '../core/game.js';import {clamp,rand,pick,wrapPi} from '../core/util.js';import {GR} from '../core/physics.js';import * as L from '../world/layout.js';
import {W} from './state.js';import {bare,armed,ppos,faceClear,carWords,blank,merge,sum} from './look.js';import {report,CR,level} from './report.js';import {RUNS,duty,free,off} from './police.js';import {gest,shout,speak} from './act.js';import * as MD from './cctvmodel.js';
const PI=Math.PI,V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),di=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),Y0=-80;
// which rooms have them. A guard sits at the monitor in the first three
const WATCH=/^(bank|casino|police)$/,HAS=/^(bank|casino|police|hotel|customs|gunsmith|market|newsroom|depot)$/,SHOPS=/^(clothes|electro|medicine)$/;
const ONLY={fuel1:'the fuel station',fuel2:'the fuel station',fuel3:'the fuel station',metro_c:'the metro station',metro_n:'the metro station',embassy:'the embassy'};
export const FOV=.7,IN=14,OUT=22; // 40 degrees to each side; metres inside and outside
const SEV={robbery:2,bheem:3,armed:2},sevOf=k=>SEV[k]??CR[k]?.sev??1;
// ---------- rules without a scene ----------
// is a point inside what a camera covers? Right under it is blind
export function covers(c,x,y,z,r=c.r){const dx=x-c.x,dz=z-c.z,d=Math.hypot(dx,dz);if(d>r)return false;if(Math.atan2(c.y-y,d)>1.08)return false;return d<.3||Math.abs(wrapPi(Math.atan2(dx,dz)-c.yaw-(c.turn||0)))<FOV}
// seconds from the police being there until somebody fetches the recorder
export const wait=(tpl,x)=>tpl==='police'?60+x*60:180+x*120;
export const worth=f=>!!f&&f.sev>0;
export function put(f,D){for(const[k,c]of[['face','fc'],['coat','cc'],['car','vc']])if(D[k]&&D[c]>=(f.D[c]||0)){f.D[k]=D[k];f.D[c]=D[c];if(k==='car')f.D.vn=D.vn}f.D.bheem=Math.max(f.D.bheem||0,D.bheem||0);return f}
export const add=(f,kind,D)=>{f??={D:{},k:{},sev:0,age:0,rep:false};f.k[kind]=(f.k[kind]||0)+1;f.sev=Math.max(f.sev,sevOf(kind));f.hot=0;return put(f,D)};
// ---------- the book: everything that is saved ----------
const root=()=>{const s=G.state.cctv??={p:{},known:null,told:0,disks:{}};s.p??={};s.disks??={};return s};
const book=p=>root().p[p.id]??={f:null,dead:{},off:0,gone:0,st:'',t:0};
const P=[],by={},cars=new Map();let S=null,cur=null,active=[],live=null,LV=null,ft=0,st=0,mt=0,vn=0;
const emit=(action,p,o)=>G.bus.emit('cctv',{action,id:p.id,poi:p.poi,name:p.name,...o});
const NAME={gunsmith:'the gun shop',casino:'the casino',hotel:'Hotel Varn',newsroom:'the Information Office',customs:'the customs house',market:'the market hall',depot:'the depot'};
const name=D=>D.tpl==='police'?D.poi==='police_hq'?'police headquarters':`the police post in ${D.district==='Centre'?'the centre':D.district}`:D.poi==='bank'?'the Riksbank':NAME[D.tpl]||'the '+(D.name||'shop').replace(/,.*$/,'').replace(/^./,c=>c.toLowerCase());
function places(){const add0=o=>{P.push(o);by[o.id]=o;if(o.poi)by[o.poi]??=o;return o};
  for(const D of G.rooms?.doors||[]){if(D.main||!(HAS.test(D.tpl)||D.tpl==='shop'&&SHOPS.test(D.opt?.kind)))continue;add0({id:D.id,poi:D.poi||null,name:name(D),tpl:D.tpl,D,x:D.x,y:D.y,z:D.z,district:D.district,out:D.tpl==='shop'||D.b?.i===-1?[]:[outer(D)],ins:null,rec:null})}
  // places nobody can go into: the recorder hangs in a steel cabinet on the outside wall
  const more=L.CCTV||[];for(const k in ONLY){const q=more.find(m=>m.poi===k),I=L.POI[k],d=I?.door;let o=null;if(q?.box)o={cams:q.cams,box:q.box};else if(d&&!k.startsWith('fuel')){const s=Math.sin(d.yaw),c=Math.cos(d.yaw),x=d.x-s*1.05*0,z=d.z,at=(u,y,n=.05)=>({x:x+c*u+s*n,y:d.y+y,z:z-s*u+c*n});o={cams:[{...at(1.2,3.1),yaw:d.yaw-.5}],box:{...at(-1.5,1.25),yaw:d.yaw}}}if(!o)continue;
    add0({id:'cc_'+k,poi:k,name:ONLY[k],tpl:k.replace(/_.*|\d/g,''),D:null,x:o.box.x+Math.sin(o.box.yaw)*.8,y:o.box.y-1.25,z:o.box.z+Math.cos(o.box.yaw)*.8,district:L.district(o.box.x,o.box.z),out:o.cams.map((c,i)=>cam(c,OUT,i,true)),box:o.box,ins:null,rec:null})}}
const cam=(c,r,i,o)=>({x:c.x,y:c.y,z:c.z,yaw:c.yaw,r,i,out:!!o,turn:0,pan:c.pan??(i%3===2?.55:0),dome:c.dome??(!o&&i%2===1)});
// over the street door, a little to the side, looking along the pavement and at whoever comes in
function outer(D){const s=Math.sin(D.yaw),c=Math.cos(D.yaw),k=D.seed%2?1:-1;return cam({x:D.dx+c*1.15*k+s*.05,y:D.y+3.05,z:D.dz-s*1.15*k+c*.05,yaw:D.yaw-k*.55},OUT,'o',true)}
// ---------- the devices of one place, built when he comes near and taken away behind him ----------
const key=c=>c.out?'o'+c.i:'i'+c.i;
const target=(o,x,y,z,hx,hy,hz,yaw,hurt)=>{const t={done:false,what:'camera',hurt};o.cols.push(G.phys.box(x,y,z,hx,hy,hz,yaw,{mat:'metal',target:t},{g:GR.PROP}))};
const prompt=(o,q)=>{q.y??=0;o.pr.push(q);G.prompts.push(q);return q};
function mount(p,inside){const b=book(p),o={p,inside,g:new THREE.Group(),cols:[],pr:[],cams:inside?p.ins:p.out,melt:null};o.g.name='cctv';G.scene.add(o.g);
  for(const c of o.cams){const m=c.m=MD.camera(c.dome);m.position.set(c.x,c.y,c.z);m.rotation.y=c.yaw;o.g.add(m);if(!c.dome){m.position.x+=Math.sin(c.yaw)*.24;m.position.z+=Math.cos(c.yaw)*.24}
    c.dead=!!b.dead[key(c)];if(c.dead)MD.wreck(m);target(o,m.position.x,c.y-.01,m.position.z,.09,.08,.14,c.yaw,()=>kill(o,c,'smashed'));
    // the cable comes down the wall behind it
    const w=c.dome?null:G.phys.ray({x:c.x+Math.sin(c.yaw)*.3,y:c.y-.4,z:c.z+Math.cos(c.yaw)*.3},{x:-Math.sin(c.yaw),y:0,z:-Math.cos(c.yaw)},.9,GR.WORLD);const fl=inside?Y0:p.y;
    if(w&&Math.abs(w.n.y)<.3){const y=fl+1.35,yaw=Math.atan2(w.n.x,w.n.z),j=c.j=MD.junction(c.y-y-.1);j.position.set(w.x,y,w.z);j.rotation.y=yaw;o.g.add(j);if(c.dead)j.userData.cable.visible=false;prompt(o,{x:w.x+w.n.x*.45,y:fl,z:w.z+w.n.z*.45,r:.85,pri:.1,hold:1.1,anim:'Interact',label:'Cut the camera cable',off:()=>c.dead||!!G.cine,fn:()=>{G.audio.play('mech_empty',{pos:m.position,vol:.4,rate:1.5});kill(o,c,'cut')}})}}
  const r=inside?p.rec:p.box;if(r)recorder(o,r);if(inside&&p.scr){const s=o.scr=MD.screen();s.position.set(p.scr.x+Math.sin(p.scr.yaw)*.004,p.scr.y,p.scr.z+Math.cos(p.scr.yaw)*.004);s.rotation.y=p.scr.yaw;o.g.add(s);mt=0}
  active.push(o);return o}
function recorder(o,r){const p=o.p,b=()=>book(p),box=!o.inside,m=o.rec=box?MD.cabinet():MD.recorder(),s=Math.sin(r.yaw),c=Math.cos(r.yaw),fl=o.inside?Y0:p.y;m.position.set(r.x,r.y,r.z);m.rotation.y=r.yaw;o.g.add(m);
  if(r.own){const t=MD.table();t.position.set(r.x,Y0,r.z);t.rotation.y=r.yaw;o.g.add(t);o.cols.push(G.phys.box(r.x,Y0+.37,r.z,.31,.37,.21,r.yaw,{mat:'metal'}))}
  target(o,r.x+(box?s*.1:0),r.y+(box?0:.055),r.z+(box?c*.1:0),box?.23:.21,box?.31:.055,box?.1:.16,r.yaw,d=>{o.hp=(o.hp??26)-(d||10);G.fx?.burst?.(V(r.x,r.y+.1,r.z),V(s,.4,c),'spark');if(o.hp<=0)smash(p,'smashed')});
  const q=(u,n)=>({x:r.x+c*u+s*n,z:r.z-s*u+c*n,y:fl}),dark=()=>b().gone>0,no=()=>{const l=p.locked;if(!l)return false;G.ui?.toast?.(typeof l==='string'?l:'It is locked');return true};
  prompt(o,{...q(-.15,.62),r:1.05,pri:-.35,hold:3,anim:'Interact',get label(){return p.label||(worth(b().f)?'Take the disk with the recording':'Take the disk out')},off:()=>dark()||!!G.cine||p.busyCop,fn:()=>{if(no())return;pull(p)}});
  prompt(o,{...q(.55,.6),r:.95,pri:-.3,hold:.5,anim:'Interact',get label(){return b().off>0?'Switch the recorder on':'Switch the recorder off'},off:()=>dark()||!!G.cine||p.busyCop,fn:()=>{if(no())return;b().off=b().off>0?0:900;G.audio.play('ui_click',{pos:m.position,vol:.7});show(o);emit(b().off?'off':'on',p)}});
  // a bare hand goes through it as through anything else
  const T=G.toxin?.meltables;if(T){o.melt={x:r.x,y:r.y+.06,z:r.z,what:'recorder',hp:1,time:1.8,r:.25,onMelt:()=>smash(p,'melted')};T.push(o.melt)}show(o)}
function show(o){const b=book(o.p),on=!(b.gone>0)&&!(b.off>0);if(o.rec){MD.glow(o.rec,on);const d=o.rec.userData.disk;if(d)d.visible=!(b.gone>0);const i=G.toxin?.meltables?.indexOf(o.melt)??-1;if(b.gone>0&&i>=0)G.toxin.meltables.splice(i,1)}mt=0}
function drop(o){for(const c of o.cols)G.phys.drop(c);for(const c of o.cams)c.m=c.j=null;G.prompts=G.prompts.filter(q=>!o.pr.includes(q));const T=G.toxin?.meltables,i=T?T.indexOf(o.melt):-1;if(i>=0)T.splice(i,1);G.scene.remove(o.g);o.g.traverse(m=>{if(m.isMesh&&!m.userData.shared){m.geometry.dispose();m.material.map?.dispose?.();if(m.userData.t)m.material.dispose()}});active.splice(active.indexOf(o),1)}
const blind=p=>{const b=book(p);return b.off>0||b.gone>0};
// ---------- a room is entered: where its things are ----------
function furnish(p,R){const k=R.kit||R.lit||{};let l=(k.cams||[]).map((c,i)=>cam(c,IN,i));p.rec=k.recorder_||null;p.scr=k.screen_||null;const rooms=k.rooms||[],inn=k.spots?.in,cnt=(k.uses||[]).find(u=>u.kind==='till')||(k.uses||[]).find(u=>u.kind==='counter');
  const room=(x,z)=>rooms.find(r=>x>r.wx0-.1&&x<r.wx1+.1&&z>r.wz0-.1&&z<r.wz1+.1);
  // no marks: one in the corner that sees the counter, one opposite the door
  const corner=(r,q,far)=>{let b=null,bs=-1;for(const x of[r.wx0+.12,r.wx1-.12])for(const z of[r.wz0+.12,r.wz1-.12]){const d=Math.hypot(x-q.x,z-q.z);if(d>IN-2)continue;const s=(d<2?0:10)-Math.abs(d-far);if(s>bs){bs=s;b={x,z}}}return b&&{x:b.x,y:Y0+Math.min(r.h-.3,2.7),z:b.z,yaw:Math.atan2(q.x-b.x,q.z-b.z)}};
  if(!l.length&&inn){const r=room(inn.x,inn.z)||rooms[0];if(r){const a=corner(r,cnt||inn,5),c=corner(r,inn,8);if(a)l.push(cam({...a,dome:false},IN,0));if(c&&(!a||c.x!==a.x||c.z!==a.z))l.push(cam({...c,dome:false},IN,1))}}
  if(!p.rec&&rooms.length){const back=(k.exits||[]).find(e=>e.kind==='back'),br=back&&room(back.x,back.z),fr=inn&&room(inn.x,inn.z);
    // on a steel table against a wall: in the back room, else in any room but the one people come into
    const wall=r=>{let b=null,bs=-1;for(const f of[.5,.3,.7,.18,.82]){const mx=r.wx0+(r.wx1-r.wx0)*f,mz=r.wz0+(r.wz1-r.wz0)*f;for(const[x,z,y]of[[r.wx0+.24,mz,PI/2],[r.wx1-.24,mz,-PI/2],[mx,r.wz0+.24,0],[mx,r.wz1-.24,PI]]){const s=Math.sin(y),c=Math.cos(y);let ok=x>r.wx0+.2&&x<r.wx1-.2;for(const e of k.exits||[])if(Math.hypot(x-e.x,z-e.z)<1.1)ok=false;
        for(const h of[.3,.9])for(const u of[-.33,0,.33])if(ok&&!G.phys.clear({x:x+c*u+s*1.05,y:Y0+h,z:z-s*u+c*1.05},{x:x+c*u,y:Y0+h,z:z-s*u}))ok=false;
        // there is a wall behind it, not a doorway
        if(!ok||G.phys.clear({x,y:Y0+1,z},{x:x-s*.6,y:Y0+1,z:z-c*.6}))continue;const d=Math.min(4,back?Math.hypot(x-back.x,z-back.z):2)-Math.abs(f-.5);if(d>bs){bs=d;b={x,y:Y0+.752,z,yaw:y,own:1}}}}return b};
    if(br&&br!==fr)p.rec=wall(br);if(!p.rec)for(const r of rooms)if(r!==fr&&r!==br&&(p.rec=wall(r)))break;
    if(!p.rec&&cnt){const who=(k.people||[]).find(w=>/keeper|cashier/.test(w.role));const x=who?who.x+(cnt.x-who.x)*.42:cnt.x,z=who?who.z+(cnt.z-who.z)*.42:cnt.z;p.rec={x,y:Y0+.52,z,yaw:who?Math.atan2(who.x-cnt.x,who.z-cnt.z):cnt.yaw||0,under:1}}
    if(!p.rec&&fr)p.rec=wall(fr)}
  p.ins=l;p.R=R}
const placeOf=R=>{if(!R)return null;if(R.door)return by[(R.door.main||R.door).id]||null;const n=String(R.id||'').replace(/^in_/,'');return by[n]||P.find(p=>p.D&&p.tpl===n&&p.poi)||null};
function enter(R){const p=placeOf(R);if(!p)return;cur=p;furnish(p,R);mount(p,true);const b=book(p);
  // an officer who went in for the recorder is still in there
  if(b.st==='in'&&p.rec&&!R.staged){p.cop=cop(p,standAt(p.rec),Y0);p.cop.ch.yaw=p.rec.yaw+PI;duty(p.cop,'film',{p,s:1})}
  if(R.kit&&!R.staged){owner(p,R);if(p.tpl==='newsroom')press(p,R)}}
function leave(){const p=cur;for(const o of[...active])if(o.inside)drop(o);if(p){const b=book(p);if(b.st==='in'||b.st==='have'){const has=b.st==='have';b.st=has?'door':'in';b.t=has?9:b.t;p.cop=null}p.R=p.ins=null}cur=null}
const standAt=r=>({x:r.x+Math.sin(r.yaw)*.75,z:r.z+Math.cos(r.yaw)*.75});
// the man behind the counter can be made to do it
function owner(p,R){const o=active.find(o=>o.inside&&o.p===p),q={x:0,y:Y0,z:0,r:1.9,pri:-.1,hold:1.4,label:'Make them wipe the recording',off(){const n=R.keeper;if(!n||n.dead||n.gone||n.out||!worth(book(p).f)||blind(p)&&book(p).gone>0||!(G.player.weaponOut||!G.player.gloved)||(R.kit.uses||[]).some(u=>u.kind==='till')&&!G.state.flags?.[p.id+'_till']&&p.tpl!=='hotel')return true;q.x=n.ch.pos.x;q.z=n.ch.pos.z;return false},fn(){const n=R.keeper;speak(n,pick(['All right. All right. There. It is empty.','I never look at it anyway. It is gone, see?','Please. That was the only copy.']));G.stats?.xp?.('nerve',1);S.wipe(p.id,'owner')}};if(o)prompt(o,q)}
// the paper buys what a camera at a gate or a counter has seen all week: who goes in and out of the station, the customs house, the bank
const WORTH={police:320,customs:280,embassy:300,depot:260,bank:220,casino:240,hotel:180},price=id=>WORTH[by[String(id).replace(/^disk:/,'')]?.tpl]||60;
function press(p,R){const o=active.find(o=>o.inside&&o.p===p);if(!o)return;const mine=()=>Object.keys(root().disks).filter(k=>G.inv?.has?.('disk:'+k)).sort((a,b)=>price(b)-price(a))[0];const q={x:0,y:Y0,z:0,r:1.9,pri:.05,hold:.4,anim:'Interact',get label(){return`Sell the disk from ${root().disks[mine()]?.name||'the shop'}, ${price(mine())} kr`},off(){const n=R.keeper||R.folk?.find(n=>!n.jay&&!n.dead&&!n.out&&!n.gone);if(!n||n.dead||n.out||n.gone||n.scaredT>0||G.cine||!mine())return true;q.x=n.ch.pos.x;q.z=n.ch.pos.z;return false},fn(){const k=mine(),n=price(k),g=root().disks[k]?.good;G.inv.take('disk:'+k);delete root().disks[k];G.state.cash+=n;G.ui?.cash?.(n);G.goodwill?.add?.(p.district,1,'press');speak(R.keeper||R.folk[0],g?'There is somebody on this I had better not know. We cut that part out.':'A week of who goes in and who comes out. That is a front page, if you know the faces.');emit('sold',by[k]||p,{price:n})}};prompt(o,q)}
// ---------- things done to it ----------
function kill(o,c,how){const p=o.p,b=book(p);if(c.dead)return;const saw=!blind(p)&&live&&live.p===p&&G.time-live.t<1&&live.c===c;c.dead=true;b.dead[key(c)]=1800;if(c.m){if(how==='cut')MD.glow(c.m,false);else MD.wreck(c.m)}if(c.j)c.j.userData.cable.visible=how!=='cut';if(how!=='cut'){G.audio.play('impact_glass',{pos:c.m?.position,vol:.8});G.fx?.burst?.(V(c.x,c.y,c.z),V(Math.sin(c.yaw),.2,Math.cos(c.yaw)),'spark');G.bus.emit('noise',V(ppos().x,ppos().y,ppos().z),16,G.player);G.heat.crime('vandal',ppos(),{r:9})}
  // the last thing it saw was him
  if(saw)rec(p,'vandal');emit('camera',p,{how,left:o.cams.filter(q=>!q.dead).length})}
function smash(p,how){const b=book(p);if(b.gone>0)return;const o=active.find(o=>o.p===p&&o.rec);if(o?.rec){MD.wreck(o.rec);G.audio.play('impact_metal',{pos:o.rec.position,vol:.8});if(how!=='melted')G.bus.emit('noise',V(ppos().x,ppos().y,ppos().z),14,G.player)}wipe(p,how);b.gone=1500;if(o)show(o);G.heat.crime('vandal',ppos(),{r:9})}
function wipe(p,how='wiped'){const b=book(p),had=worth(b.f);if(p.cop&&!p.cop.dead&&b.st==='in')free(p.cop);b.f=null;b.st='';b.t=0;live=live?.p===p?null:live;if(had)G.ui?.toast?.(how==='disk'?'You have the recording':'The recording is gone');emit(how==='disk'?'disk':'wiped',p,{how,had})}
function pull(p){const b=book(p),had=b.f;G.audio.play('drawer',{vol:.6});wipe(p,'disk');b.gone=1500;give(p,had);const o=active.find(o=>o.p===p&&o.rec);if(o)show(o);G.heat.crime('theft',ppos(),{r:5})}
function give(p,f){const good=worth(f);root().disks[p.id]={name:p.name,good,k:{...(f?.k||{})}};const n=p.name.replace(/^the /,'');G.inv?.add?.('disk:'+p.id,1,{name:'Recorder disk, '+n,desc:good?'You are on it. As long as it is in your pocket, nobody else can look at it.':'Hours of people at a door. A newspaper might pay for it.',kind:'paper'})}
// ---------- recording ----------
function rec(p,kind){if(blind(p)||!live||live.p!==p)return;const b=book(p),new_=!worth(b.f);if(/^(in|have|door|out|car|body|away)$/.test(b.st))return;b.f=add(b.f,kind,live.D);if(new_){b.st='film';b.t=0;S.first=G.time;emit('filmed',p,{kind})}}
const fake={ch:{pos:V()}};
function eye(p,c,dt){const pl=G.player,q=ppos();if(!live||live.p!==p||G.time-live.t>60)live={p,c,t:0,D:{bheem:0}};live.c=c;live.t=G.time;const D=live.D,b=bare();
  if(pl.vehicle){const v=pl.vehicle;if(v.cn===undefined)v.cn=++vn;cars.set(v.cn,v);if(D.vn!==v.cn){D.vn=v.cn;D.vc=0}D.car=carWords(v);D.vc=Math.min(1,(D.vc||0)+dt*1.5)}else{if(D.coat!==pl.outfitId){D.coat=pl.outfitId;D.cc=.25}D.cc=Math.min(1,D.cc+dt*1.4)}
  fake.ch.pos.set(c.x,c.y,c.z);const f=faceClear(fake,q);if(f>.1&&pl.masked){const id=G.mask?.face||'anders';if(D.face!==id){D.face=id;D.fc=0}D.fc=Math.min(1,(D.fc||0)+dt*f*1.7)}
  const d=Math.hypot(q.x-c.x,q.z-c.z);if(b)D.bheem=Math.min(1,(D.bheem||0)+dt*((b&4)&&f>.1||(b&1)&&d<13||(b&2)&&d<9?1.7:0));
  const F=book(p).f;if(worth(F)&&(F.hot||0)<45)put(F,D);if(b&&D.bheem>.55&&!(live.b)){live.b=1;rec(p,'bheem')}if(armed()&&!pl.jayGear&&!live.a){live.a=1;rec(p,'armed')}}
const a0={x:0,y:0,z:0},a1={x:0,y:0,z:0};
function watch(dt){let on=null;const pl=G.player,q=ppos();if(!pl.dead&&!G.cine&&!pl.jayGear||pl.masked&&!G.cine&&!pl.dead){const h=pl.vehicle?1.1:pl.crouching?.85:1.35;for(const o of active){if(o.inside!==!!G.inside||blind(o.p))continue;for(const c of o.cams){if(c.dead||!covers(c,q.x,q.y+h,q.z))continue;const s=Math.sin(c.yaw+c.turn),k=Math.cos(c.yaw+c.turn);a0.x=c.x+s*.42;a0.y=c.y-.06;a0.z=c.z+k*.42;a1.x=q.x;a1.y=q.y+h;a1.z=q.z;if(!G.phys.clear(a0,a1,pl.vehicle?GR.WORLD:GR.WORLD|GR.VEH))continue;on=c;eye(o.p,c,dt);break}if(on)break}}
  if(on!==S.on){if(S.on?.m)MD.glow(S.on.m,false);S.on=on;LV?.classList.toggle('on',!!on)}S.seen=!!on}
// ---------- the police fetch it ----------
const here=p=>cur===p&&!!G.inside,near=(p,r)=>!G.inside&&di(ppos(),p)<r;
function cop(p,q,y){const n=G.spawner.make('police',{x:q.x,y:y??L.groundAt(q.x,q.z),z:q.z},{state:'patrol',range:3,hostile:true});n.role='police';n.fetch=p.id;p.R?.folk?.push(n);return n}
function carry(n,p){const b=book(p);b.st='have';b.t=240;n.filmOf=p.id;const m=MD.recorder();m.scale.setScalar(.8);m.position.set(0,.1,.05);m.rotation.set(0,0,PI/2);n.ch.b?.hand_l?.add(m);n.filmM=m;n.o.loot=[...(n.o.loot||[]),{id:'disk:'+p.id,name:'Recorder disk, '+p.name.replace(/^the /,''),desc:'You are on it. As long as it is in your pocket, nobody else can look at it.'}];const o=active.find(o=>o.p===p&&o.rec);if(o&&o.inside)o.rec.visible=false;b.gone=600;if(o)show(o);emit('carried',p,{npc:n})}
function film(n,J,dt){const p=J.p,b=book(p),q=n.ch.pos;const A=(x,z,r,sp)=>{if(Math.hypot(x-q.x,z-q.z)<=r){n.path=null;return true}n.goal(x,z,sp);if(n.jam>2.5||(J.w=(J.w||0)+dt)>45){J.w=0;n.jam=0;return true}return false};
  if(!b.f&&J.s<2){free(n);if(p.cop===n)p.cop=null;return}
  if(J.s===0){if(!p.rec||A(standAt(p.rec).x,standAt(p.rec).z,.7,1.6)){J.s=1;J.t1=0}}
  else if(J.s===1){n.path=null;if(p.rec)n.face={x:p.rec.x,z:p.rec.z};if(!J.t1){J.t1=.01;p.busyCop=true;gest(n,'papers_read');shout(n,'cctv_take')}J.t1+=dt;if(J.t1>5){p.busyCop=false;gest(n,null);J.s=2;J.w=0;carry(n,p)}}
  else if(J.s===2){const s=p.R?.kit?.spots?.in;if(!s){J.s=3;return}if(A(s.x,s.z,1,1.7)){b.st='door';b.t=1.5;p.cop=null;n.filmOf=null;n.remove()}}
  else{ // in the street: to a car if one stands near, otherwise away on foot
    if(J.v===undefined){J.v=null;let bd=70;for(const v of G.vehicles)if(v.patrol&&!v.dead&&!v.gone&&!v.occ[0]&&!v.film&&Math.hypot(v.lv.x,v.lv.z)<.5){const d=di(v.pos,q);if(d<bd){bd=d;J.v=v}}const P0=ppos(),a=Math.atan2(q.x-P0.x,q.z-P0.z),w=L.nearestWalk(q.x+Math.sin(a)*85,q.z+Math.cos(a)*85);J.to={x:w[0],z:w[1]}}
    const v=J.v;if(v&&!v.dead&&!v.gone&&!v.occ[0]){if(A(v.pos.x+Math.cos(v.yaw)*1.7,v.pos.z-Math.sin(v.yaw)*1.7,1.4,1.7)){hand(n);v.film=p.id;p.car=v;p.cop=null;b.st='car';b.t=150;n.o.loot=(n.o.loot||[]).filter(l=>l.id!=='disk:'+p.id);n.law=null;n.state=n.o.state='life';n.life={k:'tocar',v,i:0,slow:1};v.keep=true;emit('car',p,{car:v})}}
    else if(A(J.to.x,J.to.z,3,1.7)&&n.d>40){p.cop=null;n.filmOf=null;got(p);free(n)}}}
const hand=n=>{n.filmM?.parent?.remove(n.filmM);n.filmM=null;n.filmOf=null};
function stages(dt){const paused=!!G.runner?.m||G.cine;for(const p of P){const b=root().p[p.id];if(!b)continue;if(b.off>0&&b.off!==1e9)b.off=Math.max(0,b.off-dt);if(b.gone>0){b.gone=Math.max(0,b.gone-dt);if(!b.gone){const o=active.find(o=>o.p===p&&o.rec);if(o&&here(p))b.gone=20;else if(o)show(o)}}for(const k in b.dead)if((b.dead[k]-=dt)<=0&&!active.some(o=>o.p===p))delete b.dead[k];
    const f=b.f;if(!f)continue;f.age+=dt;f.hot=(f.hot||0)+dt;if(paused)continue;const H=G.heat;
    if(b.st==='film'){if(!f.rep&&H.lvl>0&&(here(p)||di(W.place,p)<60&&W.place.y>-40))f.rep=true;const come=f.rep&&(p.tpl==='police'||(here(p)?G.npcs.some(n=>n.jay&&!n.dead):W.onScene>0||off.some(n=>n.law&&di(n.ch.pos,p)<35)));
      if(come||f.rep&&f.age>240||!f.rep&&f.sev>1&&f.age>600){b.st='come';b.t=wait(p.tpl,Math.random());emit('known',p)}else if(!f.rep&&f.age>1200)wipe(p,'old')}
    else if(b.st==='come'){if((b.t-=dt)<=0){if(p.D&&here(p)&&p.R&&!p.R.staged){b.st='in';b.t=60;const s=p.R.kit.spots.in;p.cop=cop(p,s,Y0);G.audio.play('door_open',{pos:p.cop.ch.pos});duty(p.cop,'film',{p,s:0})}else{b.st='in';b.t=28}}}
    else if(b.st==='in'){if(!here(p)&&(b.t-=dt)<=0){b.gone=600;b.st='door';b.t=.5}}
    else if(b.st==='door'){if((b.t-=dt)<=0){if(near(p,110)){const n=p.cop=cop(p,p);n.ch.yaw=p.D?.yaw??p.box?.yaw??0;carry(n,p);duty(n,'film',{p,s:3});G.audio.play('door_open',{pos:n.ch.pos})}else{b.st='away';b.t=70}}}
    else if(b.st==='have'){const n=p.cop;if(!n||n.gone){b.st='away';b.t=40;p.cop=null}else if(n.dead||n.out){b.st='body';b.t=G.npcs.some(m=>m.tac&&m!==n&&!m.dead&&!m.out&&di(m.ch.pos,n.ch.pos)<50)?120:300;emit('dropped',p,{npc:n})}else if(n.law?.k!=='film'&&n.state!=='combat'&&(!n.law||n.law.k==='search')&&H.lvl<1)duty(n,'film',{p,s:here(p)?2:3});else if((b.t-=dt)<0&&n.d>60){p.cop=null;b.st='away';b.t=30}}
    else if(b.st==='body'){const n=p.cop;if((b.t-=dt)<0||!n||n.gone){if(n){hand(n);n.o.loot=[]}p.cop=null;b.st='away';b.t=60}}
    else if(b.st==='car'){const v=p.car;if(!v||v.gone){b.st='away';b.t=30}else if(v.dead){v.film=null;wipe(p,'burned');continue}else{b.t-=dt;const n=v.occ[0];if(n&&n!==G.player&&!p.go){p.go=1;v.siren=false;G.crew?.driveOn?.(v,n);if(v.driver&&L.POI.police_hq){v.driver.go(L.POI.police_hq.x,L.POI.police_hq.z)}}const d=di(v.pos,ppos());if(n!==G.player&&(d>150||b.t<0&&d>45||b.t<-60)){v.film=null;v.keep=false;p.car=null;p.go=0;got(p);continue}}}
    else if(b.st==='away'){if((b.t-=dt)<=0)got(p)}
    else b.st='film'}}
// it is on the table at the station now, and what is on it is certain
function got(p){const b=book(p),f=b.f,D=f?.D||{},s=root();b.f=null;b.st='';b.t=0;if(!worth(f))return;const face=D.fc>.35?D.face:null,car=D.vc>.3;s.known={face,coat:D.cc>.3?D.coat:null,car:car?D.car:null,vn:car?D.vn:null,bheem:D.bheem>.55?1:0,t:1500,name:p.name,show:150};know();const K=s.known,l=[K.bheem?'green skin':null,face?'the face':null,K.coat?'the coat':null,K.car?'the car':null].filter(Boolean);emit('collected',p,{known:K});if(!l.length){s.known=null;return}
  G.ui?.toast?.(`The police have the footage from ${p.name}: ${l.length>1?l.slice(0,-1).join(', ')+' and '+l.at(-1):l[0]}`);
  // a bare green face on film: the whole district is told
  if(K.bheem){G.goodwill?.add(p.district,-12,'film');if(!G.rules?.noHeat&&!G.runner?.m){const q=V(p.x,p.y,p.z),E=blank();E.bheem=1;E.seen=q.clone();if(G.heat.lvl<1||!(G.time-W.contactT<20)){report({kind:'bheem',p:q,D:sum(E),how:'film'});level(Math.max(G.heat.v,3));W.known.r=60}W.bheem=true;W.sus=1}}}
function know(){const K=root().known;if(!K){W.film=null;return}const cv=cars.get(K.vn)||null;W.film={face:K.face,fc:K.face?1:0,coat:K.coat,cc:K.coat?1:0,car:K.car,cv:cv&&!cv.gone?cv:null,vc:K.car?1:0,bheem:K.bheem,conf:1};if(cv&&!cv.gone)cv.hot=cv.hot||G.time;if(G.heat.lvl<1)return;const D=W.desc;if(K.face&&(!D.face||D.face===K.face||D.fc<.45)){D.face=K.face;D.fc=1}if(K.coat&&(!D.coat||D.coat===K.coat||D.cc<.45)){D.coat=K.coat;D.cc=1}if(K.car){const v=cars.get(K.vn);if(v&&!v.gone&&(!D.cv||D.cv===v)){D.cv=v;D.car=K.car;D.vc=1}}if(K.bheem)D.bheem=Math.max(D.bheem,.6);sum(D)}
// ---------- somebody sits at the monitor ----------
function guard(o,dt){const p=o.p,R=p.R;if(!WATCH.test(p.tpl)||!R?.folk||!p.scr||R.staged)return;let n=p.g;if(!n||n.gone||n.dead||n.out)n=p.g=R.folk.find(n=>!n.dead&&!n.out&&!n.gone&&(n.w?.watch||/guard|police/.test(n.role)&&!n.fetch&&di(n.ch.pos,p.scr)<2.2))||null;if(!n||n.asleep||n.scaredT>0||n.state==='combat'||di(n.ch.pos,p.scr)>2.6){p.gt=0;return}const b=book(p);
  if(blind(p)||o.cams.length&&o.cams.every(c=>c.dead)||o.cams.some(c=>c.dead&&!c.told)){p.dk=(p.dk||0)+dt;if(p.dk>45){p.dk=0;for(const c of o.cams)if(c.dead)c.told=1;speak(n,pick(['The picture has gone again.','Nothing on the screen. I will have a look.','Who has been at the recorder?']));if(b.off>0){b.off=0;show(o);emit('on',p,{npc:n})}const q=ppos();if(n.jay&&here(p))n.hear?.(V(q.x,q.y,q.z),30,G.player,{kind:'distract'})}return}p.dk=0;
  if(S.on&&!S.on.out&&live?.p===p&&(live.b||live.a||live.k>G.time-4)&&!p.told){p.gt=(p.gt||0)+dt;if(p.gt>1.8){p.told=1;p.gt=0;speak(n,pick(live.b?['He has green hands. He is in the building.','Look at the screen. That is one of them.']:live.a?['There is a man with a gun on the screen.','Gun. By the door. I am calling it in.']:['I saw that. I have you on the screen.','Somebody go out there. Now.']));const D=blank();merge(D,{...blank(),...live.D},1);if(live.b)D.bheem=1;sum(D);D.seen=V(ppos().x,ppos().y,ppos().z);G.audio.play('radio_on',{pos:n.ch.pos,vol:.5});setTimeout(()=>{if(!n.dead&&!n.out&&!n.gone&&here(p)){report({kind:live?.b?'bheem':live?.a?'armed':'crime',p:D.seen,D,by:n,how:n.jay?'radio':'phone'});emit('guard',p,{npc:n})}},2200)}}else p.gt=0}
// ---------- every frame ----------
export function updateCctv(dt){if(!S||!G.started)return;if(!S.ok){if(!G.rooms?.doors?.length)return;S.ok=1;places();loaded();LV=sign()}
  const R=G.inside;if(R!==S.R){if(S.R)leave();S.R=R;if(R)enter(R)}
  if((ft-=dt)<=0){const h=.2;ft=h;if(!R)for(const p of P){if(!p.out.length&&!p.box)continue;const d=di(ppos(),p),o=active.find(o=>o.p===p&&!o.inside);if(!o&&d<62)mount(p,false);else if(o&&d>78)drop(o);else if(o)o.g.visible=d<44}else for(const o of[...active])if(!o.inside)drop(o);
    watch(h);fires()}
  if((st-=dt)<=0){const h=.5;st=h;stages(h);const s=root();if(s!==S.book)loaded();if(s.known){if((s.known.t-=h)<=0){s.known=null;W.film=null}else{if(s.known.show>0)s.known.show-=h;know()}}else W.film=null;for(const o of active){if(o.inside)guard(o,h);/* a mission that begins or ends empties the list of prompts */if(o.pr.length&&!G.prompts.includes(o.pr[0]))G.prompts.push(...o.pr)}list();anton();if(live&&G.time-live.t>60)live=null}
  // lamps blink, one in three turns
  const bl=(G.time*1.6)%1<.55;for(const o of active){const dark=blind(o.p);for(const c of o.cams){if(!c.m||c.dead)continue;if(c.pan&&!dark){c.turn=Math.sin(G.time*.32+c.x)*c.pan;c.m.userData.head.rotation.y=c.turn}MD.glow(c.m,!dark&&(c===S.on?true:bl))}
    if(o.scr&&(mt-=dt)<0){mt=1.3;const p=G.player.ch.pos,s=o.scr.position,d=di(p,s);if(d<5.5&&G.phys.clear({x:p.x,y:Y0+1.6,z:p.z},{x:s.x+Math.sin(o.scr.rotation.y)*.1,y:s.y,z:s.z+Math.cos(o.scr.rotation.y)*.1}))MD.draw(o.scr,{dark,rooms:o.p.R?.kit?.rooms,cams:o.cams,men:[{x:p.x,z:p.z,me:1},...G.npcs.filter(n=>!n.gone).map(n=>n.ch.pos)]});else mt=.4}}}
// fire next to it
function fires(){const l=G.fire?.L;if(!l?.length)return;for(const o of active){if(!o.rec||book(o.p).gone>0)continue;const q=o.rec.position;for(const f of l)if(!f.dead&&f.k>.3&&Math.abs(f.p.y-q.y)<1.8&&di(f.p,q)<1){o.burn=(o.burn||0)+.2;if(o.burn>2)smash(o.p,'burned');break}}}
// he hears it from Anton the first time, when there is a quiet moment
function anton(){const s=root();if(s.told||!S.first||G.time-S.first<7||G.cine||G.talk?.on||G.ui?.talking?.()||G.player.dead)return;const p=P.find(p=>worth(root().p[p.id]?.f));if(!p){S.first=0;return}s.told=1;G.ui?.line?.('Anton',p.box?'There was a camera on that wall. The recorder hangs in the grey cabinet beside it.':cur===p?'There was a camera over the till. They keep the recorder in the back.':'There was a camera over that door. They keep the recorder in the back room.',true)}
const TX={film:n=>`Footage at ${n}, not collected yet`,come:n=>`Footage at ${n}. The police are coming for it`,in:n=>`An officer is fetching the footage at ${n}`,door:n=>`An officer is fetching the footage at ${n}`,have:n=>`An officer has the footage from ${n}`,car:n=>`The footage from ${n} is in a patrol car`,body:n=>`The footage from ${n} is still on the officer`,away:n=>`The footage from ${n} is on its way to the station`};
const open=[];function list(){open.length=0;for(const p of P){const b=root().p[p.id];if(!worth(b?.f)||!b.st)continue;const q=b.st==='car'&&p.car?p.car.pos:/have|body/.test(b.st)&&p.cop&&!G.inside?p.cop.ch.pos:p;open.push({id:p.id,name:p.name,stage:b.st,x:q.x,z:q.z,text:TX[b.st](p.name),crimes:Object.keys(b.f.k),wait:b.st==='come'?Math.ceil(b.t):0})}const K=root().known;if(K?.show>0)open.push({id:'known',name:K.name,stage:'collected',text:`Footage from ${K.name}, collected`,crimes:[],wait:0});return open}
// after loading nobody is on his way: whoever carried it has got there almost
function loaded(){const s=root();for(const k in s.p){const b=s.p[k];if(/^(in|door|have|car|body)$/.test(b.st)){b.st='away';b.t=60}}for(const p of P)p.cop=p.car=null,p.go=0,p.busyCop=false;live=null;know();S.first=0;S.book=s;for(const o of[...active]){for(const c of o.cams)c.dead=!!book(o.p).dead[key(c)];show(o)}list()}
function sign(){const h=document.querySelector('#hud');if(!h)return null;const e=document.createElement('div');e.id='camsign';e.setAttribute('role','status');e.setAttribute('aria-label','A camera is filming you');e.innerHTML='<svg viewBox="0 0 34 24" width="34" height="24" fill="none" stroke="#d9d4c4" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="M9 5.5 27 9l-1.600 7.200L8 12.200Z"/><path d="M3 4v14M3 11.500h5M27 10.200l4 .8-1 4.200-4-.8"/><circle cx="13" cy="9.600" r="1.700" fill="#e0452c" stroke="none"/></svg>';e.style.cssText='position:absolute;right:16px;top:50%;margin-top:-20px;padding:7px 8px 5px;background:rgba(14,16,17,.62);border-right:2px solid #e0452c;opacity:0;transform:translateX(8px);transition:opacity .25s,transform .25s;pointer-events:none';h.appendChild(e);return{classList:{toggle:(c,on)=>{e.style.opacity=on?1:0;e.style.transform=on?'none':'translateX(8px)'}}}}
const find=id=>id&&typeof id==='object'?by[id.id]:by[id]||P.find(p=>p.tpl===id)||null;
export function initCctv(){if(S)return S;S=G.cctv={P,seen:false,on:null,ok:0,R:null,first:0,open,covers,
  get cams(){return P.flatMap(p=>[...p.out,...(p.ins||[])])},
  at:find,list,film:id=>{const p=find(id);return p?book(p).f:null},stage:id=>{const p=find(id);return p?book(p).st:''},
  wipe:(id,how)=>{const p=find(id);if(!p)return false;wipe(p,how);return true},
  off:(id,on=true)=>{const p=find(id);if(!p)return false;book(p).off=on?1e9:0;for(const o of active)if(o.p===p)show(o);return true},
  // does he have the recording of this place? take=true hands it over
  disk:(id,take)=>{const p=find(id);if(!p)return null;const k='disk:'+p.id;if(!G.inv?.has?.(k))return null;const d=root().disks[p.id]||{name:p.name};if(take)G.inv.take(k);return d},
  // missions: a locked recorder says why; label names the prompt; spot is where it stands (null while the room is shut)
  lock:(id,why=true)=>{const p=find(id);if(p)p.locked=why||null},label:(id,t)=>{const p=find(id);if(p)p.label=t||null},spot:id=>{const p=find(id);if(!p)return null;const r=p.box||(here(p)?p.rec:null);return r?{x:r.x,y:r.y,z:r.z,yaw:r.yaw}:{x:p.x,y:p.y,z:p.z,door:true}},
  rec:(id,kind='crime')=>{const p=find(id);if(p)rec(p,kind)},price};
  RUNS.film=film;
  // whatever he does while a camera has him in the picture is on the film
  G.bus.on('crime',(k,p,o)=>{if(live&&G.time-live.t<1.3&&S.seen){live.k=G.time;rec(live.p,k)}});G.bus.on('robbed',()=>{if(live&&G.time-live.t<1.3&&S.seen){live.k=G.time;rec(live.p,'robbery')}});
  G.bus.on('report',o=>{for(const p of P){const f=root().p[p.id]?.f;if(f&&!f.rep&&(here(p)||o.place&&o.place.y>-40&&di(o.place,p)<60))f.rep=true}});
  G.bus.on('item',id=>{if(!String(id).startsWith('disk:'))return;const p=by[id.slice(5)];if(!p||!book(p).f)return;const f=book(p).f;if(p.cop)hand(p.cop);if(p.car)p.car.film=null;p.cop=p.car=null;root().disks[p.id]={name:p.name,good:true,k:{...f.k}};wipe(p,'disk')});
  G.bus.on('entered',v=>{if(!v?.film)return;const p=by[v.film];v.film=null;if(!p||!book(p).f)return;const f=book(p).f;p.car=null;p.go=0;give(p,f)});
  G.bus.on('explosion',(q,r)=>{for(const o of[...active]){if(o.rec&&V(o.rec.position.x,o.rec.position.y,o.rec.position.z).distanceTo(q)<r*.55)smash(o.p,'burned');for(const c of o.cams)if(!c.dead&&c.m&&c.m.position.distanceTo(q)<r*.6)kill(o,c,'smashed')}});
  G.bus.on('arrest',()=>{const s=root();s.known=null;W.film=null});G.bus.on('restored',()=>{if(S.ok)loaded()});G.bus.on('outfit',()=>{if(live){live.D.cc=0;live.D.coat=null}});
  return S}
