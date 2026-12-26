// What the player does with a gun in his hands: the trigger, reloading, swapping, recoil, aim help. Mixed into Player (js/actors/player.js).
// One rule holds everywhere: a press of the trigger is never lost. It fires at once, waits a moment for whatever is in the way,
// pushes that thing aside if it can, or tells the player in two words why not.
import {kick} from './carfire.js';import * as THREE from 'three';
import {G} from '../core/game.js';import {fire} from './guns.js';import {WEAPONS,SLOTS,SLOTNAME} from '../../data/weapons.js';import {GR} from '../core/physics.js';import {clamp,damp,lerp,wrapPi,smooth,rand,sat} from '../core/util.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),RAD=Math.PI/180,T1=V(),T2=V(),T3=V();
const COMMIT=.62; // the part of a reload after which the new magazine counts
export const Gunplay={
  // ---- weapons he has ----
  give(id,ammo){const D=WEAPONS[id];if(!D)return;if(D.thrown){this.throwables[id]=(this.throwables[id]||0)+(ammo??D.reserve);this.thr??=id;G.bus.emit('inventory');return}
    const cap=(D.reserve||0)*3*(G.stats?.carry?.()||1);if(this.guns[id]){if(D.reserve)this.guns[id].res=Math.min(Math.max(cap,this.guns[id].res),this.guns[id].res+(ammo??D.reserve))}else{const g=this.guns[id]=this.makeGun(id);if(ammo!=null)g.res=ammo}G.bus.emit('inventory')},
  take(id){if(this.cur?.id===id){this.cancelReload();this.equip('hands');this.put=null}delete this.guns[id];if(this.last===id)this.last=null;G.bus.emit('inventory')},
  equip(id,o={}){const g=this.guns[id]||null,ch=this.ch;id=g?id:'hands';if(id===this.slot&&this.cur===g&&!this.force){if(this.sw&&this.sw.g!==g)this.sw.g=g;return}
    this.cancelReload();if(this.slot!==id)this.last=this.slot;// put away by a talk, a scene or a body on his shoulder and not by himself: the next pull of the trigger brings it back (update in player.js)
    this.put=!g&&this.cur&&!this.cur.def.melee&&!G.ui?.modal?{id:this.slot,t:G.rt??G.time}:null;const old=ch.weapon;this.slot=id;this.cur=g;this.weaponOut=!!g;ch.handsT=0;this.trg=0;
    const D=g?.def,big=D&&(D.slow||D.bolt||D.scope);this.eqT=(g?D.melee?.2:D.hold==='pistol'?.24:big?.36:.28:.12)*(G.perk?.('quickreload')?.8:1);this.autoR=.05;
    // the old weapon goes to its place first, then the next one comes out
    if(old&&old!==g&&!this.vehicle&&!this.dead&&!G.cine)this.sw={g,t:Math.min(.12,this.eqT*.45)};else{this.sw=null;ch.setWeapon(g);if(g&&!this.vehicle)ch.drawT=1}
    if(g){G.audio.play(D.melee?'cloth':'gun_draw',{vol:.55});if(!this.gloved&&!this.jayGear)this.setGloves(true,{quick:true})}G.bus.emit('inventory')},
  own(){return['hands',...SLOTS.slice(1).flat().filter(i=>this.guns[i])]},
  pick(id){this.equip(id);this.put=null},
  choose(id){if(WEAPONS[id]?.thrown||G.inv?.isThrow?.(id)){if(this.throwables[id]>0)this.thr=id;G.bus.emit('inventory');return}if(G.kit?.has?.(id))return G.kit.select(id);this.pick(id)},
  lastWeapon(){const o=this.last&&(this.last==='hands'||this.guns[this.last])?this.last:null,n=o&&o!==this.slot?o:this.cur?'hands':this.own()[1];if(n)this.pick(n)},
  wheelData(){const out=SLOTS.map((l,i)=>({slot:i,name:SLOTNAME[i],items:(i?l.filter(id=>this.guns[id]):['hands']).map(id=>{const g=this.guns[id],D=WEAPONS[id];return{id,name:D?.name||'Hands',kind:!g?'hands':D.melee?'melee':'gun',ammo:g?.ammo??0,mag:D?.mag&&!D.melee?D.mag:0,res:g?.res??0,n:1,sel:this.slot===id}})}));
    out.push({slot:SLOTS.length,name:'Thrown',items:Object.keys(this.throwables).filter(k=>this.throwables[k]>0).map(k=>({id:k,name:WEAPONS[k]?.name||k,kind:'throw',ammo:0,mag:0,res:0,n:this.throwables[k],sel:this.thr===k}))});return out},
  pickSlot(I){const own=this.own();if(I.wheel&&!this.lobT){const i=own.indexOf(this.slot);this.pick(own[(i+Math.sign(I.wheel)+own.length)%own.length]);return}
    for(let n=1;n<=7;n++)if(I.hit.has('Digit'+n)){const s=n===1?['hands']:SLOTS[n-1].filter(i=>this.guns[i]);if(s.length)this.pick(s[(s.indexOf(this.slot)+1)%s.length]);else this.why('Nothing there')}},
  // ---- reloading ----
  reload(){const g=this.cur;if(!g||!g.def.mag||g.def.melee||this.reloading>0||g.ammo>=g.def.mag)return false;if(g.res<=0){if(!g.ammo)this.why('No rounds left');return false}
    this.relDur=this.reloading=g.def.reload*(G.perk?.('quickreload')?.72:1);this.rs=0;this.relIn=false;return true},
  // before the new magazine is in, nothing has changed; afterwards only the last movement is cut short
  cancelReload(){if(!(this.reloading>0))return;this.reloading=0;this.ch.reloadT=0;if(this.cur?.mag)this.cur.mag.visible=true;G.bus.emit('inventory')},
  loadIn(g){const D=g.def;if(D.shells){if(g.res>0&&g.ammo<D.mag){g.ammo++;g.res--}}else{const n=Math.min(D.mag-g.ammo,g.res);g.ammo+=n;g.res-=n}this.relIn=true;G.bus.emit('inventory')},
  reloadTick(dt,I){const g=this.cur,ch=this.ch,D=g?.def;if(!(this.reloading>0))return;if(!g||!D.mag){this.reloading=0;ch.reloadT=0;return}
    this.reloading-=dt;const r=clamp(1-this.reloading/this.relDur,.001,1);ch.reloadT=this.vehicle?0:r;
    if(r>.2&&this.rs<1){this.rs=1;if(!D.shells)G.audio.play('mag_out',{pos:ch.pos,vol:.8})}if(g.mag&&!D.shells)g.mag.visible=r<.3||r>.44;
    if(r>.58&&this.rs<2){this.rs=2;G.audio.play(D.shells?'shell_in':'mag_in',{pos:ch.pos,vol:.9})}
    if(r>=COMMIT&&!this.relIn)this.loadIn(g);if(r>.83&&this.rs<3){this.rs=3;if(!D.shells)G.audio.play('gun_cock',{pos:ch.pos,vol:.8})}
    if(this.reloading<=0){ch.reloadT=0;this.reloading=0;if(g.mag)g.mag.visible=true;if(D.shells&&g.ammo<D.mag&&g.res>0&&!I.fire&&!(this.trg>0))this.reload()}},
  // ---- why the trigger does nothing, for the picture ----
  why(text){this.whyO={text,t:G.rt??G.time}},
  // what keeps him from shooting. {text, wait} or null. Things that can give way do so when the trigger is pulled
  inWay(pull){const ch=this.ch,g=this.cur;if(G.cine||this.poseLock)return{text:''};if(this.hop)return{text:'',wait:1,k:'getting out'};if(G.breakin?.busy)return{text:'Hands are busy'};
    if(this.cuffed)return{text:'Your hands are tied'};if(this.surrender>.15)return{text:'Your hands are up',wait:1};if(this.swim)return{text:'Not in the water'};if(this.carrying)return{text:'Put him down first'};
    if(this.climb)return{text:'',wait:1,k:'climb'};if(this.rolling>.12)return{text:'',wait:1,k:'roll'};
    if(this.kk){if(pull&&this.kk.hit&&this.kk.t>this.kk.tc+.1)this.cancelKick();else return{text:'',wait:1,k:'kick'}}
    if(this.gearT>0){if(pull)this.gearNow();else return{text:'',wait:1}}
    if(this.busy>0){if(pull&&this.isSoft()){this.busy=0;ch.stop(.1)}else return{text:'Hands are busy',wait:1}}
    if(this.useAnim&&pull)this.stopUse();
    if(this.sw||this.eqT>0)return{text:'',wait:1,k:'swap'};
    if(this.reloading>0){if(g.ammo>0){if(pull)this.cancelReload();else return{text:'',wait:1}}else return{text:'Reloading',wait:1}}
    return null},
  gunTick(dt,I){const ch=this.ch,g=this.cur,D=g.def,now=G.rt??G.time,car=this.vehicle;
    if(I.hit.has('fire')){this.trg=now;this.held=now}const held=I.fire&&!this.eatFire;if(!I.fire)this.eatFire=false;
    const rep=held&&(D.auto||now-(this.held||0)>.22&&!D.proj&&g.since>60/D.rpm*1.22),want=this.trg>0||rep;
    // an empty magazine is changed without being asked
    if(!want){if(g.ammo===0&&g.res>0&&!(this.reloading>0)&&(this.autoR=(this.autoR??.12)-dt)<0&&!this.inWay(false))this.reload();return}
    const b=car?(this.reloading>0?(g.ammo>0?(this.cancelReload(),null):{text:'Reloading',wait:1}):this.eqT>0?{text:'',wait:1}:null):this.inWay(true);
    this.waitR=b?b.k||b.text:g.cd>0?'cycle':ch.aim<=.55?'raise':'';
    // a pull is kept until he can shoot: as long as the trigger is down, otherwise for most of a second: later nobody expects the shot any more
    if(b){if(b.text&&(!b.wait||now-this.trg>.18))this.why(b.text);if(!b.wait)this.trg=0;else if(this.trg&&!held&&now-this.trg>.8)this.trg=0;return}
    if(!car)this.fireT=1.1;
    if(g.cd>0)return void(this.trg&&!held&&now-this.trg>.8&&(this.trg=0));
    if(g.ammo>0){if(car?(this.cg?.w??1)>.62:ch.aim>.55){this.trg=0;this.autoR=.16;car?this.shootCar(g):this.shoot(g)}return}
    if(g.res>0){this.reload();this.why('Reloading');this.trg=0;return}
    // nothing left at all: a dry click, and the next press draws something that is loaded
    if(!this.trg)return;this.trg=0;G.audio.play('mech_empty',{});g.cd=.25;const again=this.dryG===g&&now-(this.dryT||-9)<2;this.dryT=now;this.dryG=g;
    if(again){const n=this.own().slice(1).filter(k=>{const q=this.guns[k];return q.def.mag&&!q.def.melee&&q.ammo+q.res>0&&!q.def.proj}).sort((a,b)=>(this.guns[b].ammo>0)-(this.guns[a].ammo>0))[0];if(n){this.equip(n);this.why(this.guns[n].def.name);return}}this.why('No rounds left')},
  // half angle of the cone in degrees; the crosshair shows exactly this
  spread(){const g=this.cur;if(!g)return 0;const D=g.def,m=Math.hypot(this.ch.vel.x,this.ch.vel.z),a=sat((this.ch.aim-.5)*2)*(this.aiming?1:0),hip=D.hip*(D.pel>1?1:.8),still=1-.25*(this.crouching&&!this.peek?1:0);
    const s=lerp(hip*(1+m*.12),D.spread*(1+m*.1),a)*still+(this.bloom||0)*lerp(D.hip*.9,Math.max(.28,D.spread*1.1),a)+(this.grounded?0:2.2)+(G.sense?.shake||0)*(a?.9:1.8);return s*(G.stats?.steady&&this.lastHurt<6?G.stats.steady():1)*(this.ch.wounds.arm_r>.35?1.5:1)},
  shoot(g){const D=g.def,ch=this.ch,a=this.aimPoint(D.range+20),mz=g.muzzleP();const chest=T1.copy(ch.pos);chest.y+=lerp(1.45,1,ch.crouch);let o=mz,aim=a.p;
    // bullets meet people half way when the view is all but on them; how far depends on the setting
    const M=this.magnet(D);if(M)aim=M;let dir=T2.copy(aim).sub(mz).normalize().clone();
    if(!G.phys.clear(chest,mz,GR.WORLD)){o=chest.clone();dir=aim.clone().sub(o).normalize()}
    // the barrel is lower and further to the side than the eye: lean over the edge the eye already sees past
    else if(a.t>2&&this.edgeHit(mz,aim)){const r=T3.set(-Math.cos(this.cy),0,Math.sin(this.cy)).multiplyScalar(-this.side);for(const[u,s]of[[.16,0],[.3,0],[0,.22],[.2,.2],[.34,.3]]){const q=mz.clone().addScaledVector(r,s);q.y+=u;if(G.phys.clear(chest,q,GR.WORLD)&&!this.edgeHit(q,aim)){o=q;dir=aim.clone().sub(q).normalize();break}}}
    if(aim.distanceTo(o)<.9)dir=this.aimDir();
    // recoil: the climb is the same every time and goes into the view; it comes back by itself unless the hand has already pulled it down
    const st=this.stab=(G.perk?.('steady')?.7:1)*(this.crouching?.8:1)*(this.aiming?1:1.2),n=g.shots|0,pt=D.pat[n<D.pat.length?n:D.pat.length-1-(n%2&&D.pat.length>1?1:0)];this.stats.shots++;const sp=this.spread(),mul=(G.stats?.steady?.()??1);
    if(ch.wall>.8)this.shakeV+=.1;const h=fire(this,g,o,dir,sp);this.bloom=Math.min(1,(this.bloom||0)+(D.bloom??(D.auto?.13:.3)));this.shotT=0;
    const up=pt[0]*RAD*st*mul*(1+rand(-.08,.08)),sd=pt[1]*RAD*st*(1+rand(-.18,.18));this.climbP=(this.climbP||0)+up;this.climbY=(this.climbY||0)+sd;this.recP=(this.recP||0)+up;this.recY=(this.recY||0)+sd;
    this.kick.kick(0,D.cam[0]*st);this.kick.kick(1,D.cam[1]*rand(-1,1)*st);this.shakeV=Math.min(1,this.shakeV+D.cam[0]*.03);this.zoomK=Math.min(1,(this.zoomK||0)+D.cam[0]*.16);G.bus.emit('shot',this);return h},
  shootCar(g){const a=this.aimPoint(90),o=this.cg?.w>.6&&g.obj.visible?g.muzzleP():this.vehicle.seatWorld(0).add({x:0,y:.75,z:0}),vs=this.vehicle.lv.length();if(!(this.cg?.w>.6))o.add(a.p.clone().sub(o).normalize().multiplyScalar(1.4));/* a moving car, one hand: less sure than on foot, surer when he takes aim */fire(this,g,o,a.p.sub(o).normalize(),(this.aiming?.55:1.25)+vs*.028+(this.bloom||0)*.8);kick(this);this.stats.shots++;this.bloom=Math.min(1,(this.bloom||0)+.2);this.kick.kick(0,g.def.cam[0]*.5);G.bus.emit('shot',this)},
  // something close to the barrel that the eye does not see
  edgeHit(o,p){const d=T3.copy(p).sub(o),l=d.length();if(l<1.2)return false;d.divideScalar(l);const h=G.phys.ray(o,{x:d.x,y:d.y,z:d.z},Math.min(l-.3,2.4),GR.WORLD|GR.VEH|GR.PROP);return h||false},
  recoilTick(dt,I){const g=this.cur;this.shotT=(this.shotT??9)+dt;this.bloom=Math.max(0,(this.bloom||0)-dt*(this.aiming?2.6:1.9)*(this.shotT>.12?1.6:.5));
    // the climb is spread over a few frames, so it reads as a push and not as a jump
    if(this.climbP||this.climbY){const k=1-Math.exp(-34*dt),p=this.climbP*k,y=this.climbY*k;this.cp=clamp(this.cp+p,-1.25,1.15);this.cy+=y;this.climbP-=p;this.climbY-=y;if(Math.abs(this.climbP)<1e-5)this.climbP=this.climbY=0}
    if(this.recP>0&&this.shotT>(g?Math.min(.2,60/g.def.rpm*1.05):.1)){const k=1-Math.exp(-7.5*dt),p=this.recP*k,y=this.recY*k;this.cp-=p*.82;this.cy-=y*.82;this.recP-=p;this.recY-=y;if(this.recP<1e-4)this.recP=this.recY=0}},
  // ---- help for the hand, more of it without a mouse ----
  foes(dt){if((this.asT=(this.asT||0)-dt)>0)return;this.asT=.09;let best=null,ba=1e9;const c=G.camera.position,d=this.camD||this.aimDir();for(const n of G.npcs){if(n.dead||n.gone||n.ally||n.out||n.vehicle||!n.ch.root.visible)continue;const hot=n.hostile&&(n.state==='combat'||n.alert>.65||n.fight||this.aiming);if(!hot)continue;const p=n.ch.pos,x=p.x-c.x,y=p.y+(n.ch.crouch>.5?.8:1.25)-c.y,z=p.z-c.z,l=Math.hypot(x,y,z);if(l>75||l<1)continue;const a=Math.acos(clamp((x*d.x+y*d.y+z*d.z)/l,-1,1));if(a>.3||a*(1+l*.012)>ba)continue;if(!G.phys.clear(c,{x:p.x,y:p.y+1.3,z:p.z},GR.WORLD))continue;ba=a*(1+l*.012);best=n}if(best!==this.tgt){this.tgt=best;this.tgB=null}},
  help(dt,I){const A=G.settings.aimAssist??.35,g=this.cur;this.fric=1;if(A<=0||!g||g.def.melee||this.vehicle&&!this.aiming){this.tgt=null;return}this.foes(dt);const n=this.tgt;if(!n||n.dead||n.gone){this.tgB=null;return}
    const c=G.camera.position,p=n.ch.pos,x=p.x-c.x,z=p.z-c.z,l=Math.hypot(x,z),yw=Math.atan2(x,z),pt=Math.atan2(p.y+(n.ch.crouch>.5?.85:1.28)-c.y,l),dy=wrapPi(yw-this.cy),dp=pt-this.cp,a=Math.hypot(dy*Math.cos(this.cp),dp),near=1-smooth(.012,.085+.35/Math.max(4,l),a);
    // coming up to aim: the first moment pulls towards the person he meant
    if(this.aiming&&!this.wasAim)this.pull=a<.05+.13*A?.17:0;if(this.pull>0){this.pull-=dt;const k=1-Math.exp(-dt*22*A);this.cy=wrapPi(this.cy+dy*k*.9);this.cp+=dp*k*.75}
    if(near>0&&(this.aiming||I.fire)){this.fric=1-.5*A*near;const B=this.tgB;if(B&&B.n===n&&(Math.abs(I.mx)+Math.abs(I.my)+Math.abs(I.turn.x)>.2||Math.hypot(I.ax.x,I.ax.y)>.1||A>.6)){const k=.62*A*near;this.cy=wrapPi(this.cy+clamp(wrapPi(yw-B.y),-.05,.05)*k);this.cp=clamp(this.cp+clamp(pt-B.p,-.04,.04)*k*.7,-1.25,1.15)}}
    this.tgB={n,y:yw,p:pt}},
  magnet(D){const A=G.settings.aimAssist??.35,n=this.over||this.tgt;if(!n||n.dead||n.ally||A<=0||this.over)return null;const c=G.camera.position,d=this.camD,b=n.ch.bone('spine_03',V()),l=b.distanceTo(c),dir=b.clone().sub(c).normalize(),a=Math.acos(clamp(dir.dot(d),-1,1));if(a>(.008+.022*A)*(1+3/Math.max(3,l)))return null;return b},
  // ---- what the crosshair needs ----
  aimInfo(){const g=this.cur,D=g?.def,v=this.vehicle,X=this.aimO??=(G.aim={show:false,kind:'dot',gap:0,bloom:0,who:null,blocked:false,bp:null,why:null,reload:0,hold:0});const gun=g&&!D.melee;X.show=!G.cine&&!this.dead&&!this.hop&&(!v||!!v.turret||!!gun);X.kind=this.scoped?'scope':this.lobT?'throw':gun?D.pel>1?'shot':'gun':g||this.gloved?'melee':'dot';X.gap=gun?this.spread():v?.turret?.6:0;X.bloom=this.bloom||0;
    const n=this.over;X.who=n?n.ally?'ally':n.hostile?'foe':null:null;X.why=this.whyO&&(G.rt??G.time)-this.whyO.t<1.1?this.whyO:null;X.reload=this.reloading>0?1-this.reloading/this.relDur:0;X.hold=this.lobT?sat(this.lobT/.25):0;
    // the barrel is behind the edge the eye looks over
    if(gun&&!v&&(this.aiming||this.fireT>0)&&this.ch.aim>.7){if((this.bpT=(this.bpT||0)-(G.rdt||.016))<0){this.bpT=.12;const a=this.aimPoint(60),h=a.t>2&&this.edgeHit(g.muzzleP(),a.p);X.blocked=!!h;X.bp=h?{x:h.x,y:h.y,z:h.z}:null}}else{X.blocked=false;X.bp=null}return X}
};
