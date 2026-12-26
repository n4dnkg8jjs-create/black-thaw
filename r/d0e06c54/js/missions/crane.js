// The dock crane at work, ladders, and jumps into the harbour. Step handlers of the usual shape; ways.js adds them to the others.
import * as THREE from 'three';
import {G} from '../core/game.js';import {LABEL} from '../core/input.js';import {clamp,damp,smooth} from '../core/util.js';import {Vehicle} from '../vehicles/vehicle.js';import {splash} from '../world/water.js';import {looks} from './cast.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),hy=Math.hypot;
// a real tank held where one wants it: it does not drive, fall or get stolen
const hold=(v,x,y,z,yaw,tilt=0)=>{const R=G.phys.R,q=new THREE.Quaternion().setFromEuler(new THREE.Euler(tilt,yaw,tilt*.6,'YXZ'));if(!v.held){v.held=true;v.b.setBodyType(R.RigidBodyType.KinematicPositionBased,true)}v.b.setTranslation({x,y,z},true);v.b.setRotation(q,true)};
const LOAD={rest:4.7,h:3.5};
// ---- the wreck in the basin stays for the rest of the game: turret and gun above the water, two buoys beside it ----
let W=null;export function basinTick(){const p=G.focus,F=G.state?.flags,on=p&&F?.basin_tank&&!G.inside&&hy(p.x-198,p.z-496)<260;if(on&&!W){const v=new Vehicle('tank',198,497,2.2);v.keep=true;v.locked=true;v.noEnter=true;hold(v,198,-3.55,497,2.2,-.2);W=v}else if(W&&(!on||W.gone)){if(!W.gone)W.remove();W=null}if(W)hold(W,198,-3.55+.03*Math.sin(G.time*.5),497,2.2,-.2)}
export function cranes(H){const{near,dist,mmss}=H,T={};
  // ---- a ladder: he goes up it with hands and feet, and the camera goes with him. {ladder:'crane', dir:'up'|'down'} ----
  T.climb=(S,s)=>{const C=G.crane,up=s.dir!=='down',a=up?C.foot:C.deck,b=up?C.deck:C.foot,P=G.player,o={at:a,done:false};let run=null;
    S.prompt({...a,r:2.2,hold:.3,pri:1,label:up?'Climb the ladder':'Climb down',fn(me){me.dead=true;run={t:0};P.equip('hands');P.poseLock=P.onLadder=true}});S.clean(()=>{if(run){P.poseLock=P.onLadder=false;P.ladder=null;G.cineCam=null;G.cine=false}});
    o.update=dt=>{if(!run)return o.done;const ch=P.ch,X=C.foot.x+.72,Z=C.foot.z,y0=.1,y1=C.deck.y,D=12;run.t+=dt;const k=Math.min(1,run.t/D);if(!run.on){run.on=true;G.cine=true;ch.pose('ladder',{loop:true,rate:up?1.5:-1.5});G.cineCam=()=>{const c=G.camera,p=ch.pos;c.position.set(X-6.2,p.y+2.6,Z-4.6);c.lookAt(X,p.y+1.1,Z);if(c.fov!==50){c.fov=50;c.updateProjectionMatrix()}c.updateMatrixWorld()}}
      const y=up?y0+(y1-y0)*k:y1+(y0-y1)*k;P.teleport(X-.42,y,Z,Math.PI/2);P.airT=P.vy=0;if((run.st=(run.st||0)-dt)<0){run.st=.42;G.audio.play('step_metal',{pos:ch.pos,vol:.5})}
      if(k>=1){P.teleport(b.x,b.y+.04,b.z,b.yaw);ch.stop?.(.2);P.poseLock=P.onLadder=false;G.cine=false;G.cineCam=null;P.snap=true;run=null;o.done=true;if(s.give){P.give(s.give,5);P.equip(s.give)}}return false};
    o.marks=()=>[{...a,r:1.6}];return o};
  // ---- over the rail and into the harbour ----
  T.leap=(S,s)=>{const C=G.crane,P=G.player,a={x:C.x+3.5,y:C.deck.y,z:C.z-3.6},b={x:C.x+15,y:-3.4,z:C.z-14},o={at:a,done:false};let t=-1;S.prompt({...a,r:2.4,hold:.4,label:s.label||'Jump into the harbour',fn(me){me.dead=true;t=0;P.equip('hands');G.cine=true;P.ch.yaw=Math.atan2(b.x-a.x,b.z-a.z);G.cineCam=()=>{const c=G.camera,p=P.ch.pos;c.position.set(b.x+9,Math.max(1.6,p.y*.5+2),b.z+4);c.lookAt(p.x,p.y+.8,p.z);if(c.fov!==52){c.fov=52;c.updateProjectionMatrix()}c.updateMatrixWorld()}}});S.clean(()=>{if(t>=0&&!o.done){G.cineCam=null;G.cine=false}});
    o.update=dt=>{if(t<0||o.done)return o.done;t+=dt;const k=Math.min(1,t/1.9);P.teleport(a.x+(b.x-a.x)*k,a.y+2.6*k*4*(1-k)*.5+(b.y-a.y)*k*k,a.z+(b.z-a.z)*k,Math.atan2(b.x-a.x,b.z-a.z));if(!o.an){o.an=1;P.ch.play('Jump_Loop',{loop:true,fade:.1})}if(k>=1){splash(b.x,b.z,2.2,9);G.audio.play('splash',{pos:V(b.x,-2,b.z),vol:1});P.ch.stop?.(.2);G.cineCam=null;G.cine=false;P.snap=true;o.done=true}return o.done};
    o.marks=()=>[{...a,r:1.6}];return o};
  // ---- in the cab: a tank on the hook, a man riding on it, and the water of the next berth. {time, flag: 'down' when the man was put on the quay first, 'dropped' when he fell with it, say:{lift,rider,wrong,late}, after} ----
  T.crane=(S,s)=>{const C=G.crane,P=G.player,seat={x:C.x+1.1,y:C.deck.y,z:C.z+3.2},o={at:seat};let st=0,v=null,man=null,t=0,told={},sp=0,done=false,clock=-1,look={x:0,y:0},cam=0;const say=k=>{if(!told[k]&&s.say2?.[k]){told[k]=1;S.say(s.say2[k])}};
    C.reset();C.yaw=.669;C.hook=LOAD.rest+LOAD.h;v=new Vehicle('tank',194,535,0);v.keep=v.mission=true;v.locked=true;v.noEnter=true;S.ownV(v);
    const F=G.state.flags,hp=V(),bottom=()=>C.hook-LOAD.h;const mk=()=>{const n=G.spawner.make('worker',{x:193,y:LOAD.rest+2,z:534},{state:'hold',hostile:false,weapon:null,god:true,brave:true,...looks('Arne','worker')});n.nm='Arne';n.keep=n.scripted=true;n.flY=0;S.own(n);return n};man=mk();
    const put=()=>{C.hookPos(hp);const yw=1.57+C.yaw*.9;hold(v,hp.x,bottom()+.42,hp.z,yw,C.sv.x*.02);if(man&&st<4&&!man.off){const a=yw;man.ch.pos.set(hp.x-Math.sin(a)*1.9,bottom()+1.62,hp.z-Math.cos(a)*1.9);man.ch.yaw=yw+Math.PI;man.path=null;man.state='hold';man.ch.vel?.set(0,0,0);if(!man.pz){man.pz=1;man.ch.pose?.('cold1')}}};
    S.prompt({...seat,r:2.4,hold:.4,pri:1,label:'Get into the cab',fn(me){me.dead=true;st=1;P.equip('hands');P.teleport(C.x-2.6,C.deck.y+.04,C.z-3.9,0);G.cine=true;P.ch.root.visible=false;S.say(s.say2?.lift||[])}});
    const leave=()=>{G.cineCam=null;G.cine=false;P.ch.root.visible=true;P.snap=true;C.held=false};S.clean(()=>{if(st>0&&st<6)leave();if(!done){C.reset()}if(v&&!v.gone&&!done)v.remove()});
    const bad=why=>{if(!told.bad){told.bad=1;S.fail(why)}};
    // over what is the load: ship, quay, or water
    const over=()=>{const x=hp.x,z=hp.z;if(x>187&&x<200&&z>508)return'ship';if(x>150&&x<185.6)return'quay';if(x>188&&z<507)return'berth';return'water'};
    o.over=over;o.update=dt=>{C.hookPos(hp);put();if(st===0)return false;
      const I=G.input,ax=I.ax||{x:0,y:0};
      if(st===1){let sl=ax.x,h=ax.y;const lo=bottom(),w=over();if(w==='ship'&&lo<=LOAD.rest+.02&&h<0)h=0;if(w==='ship'&&lo<7.4)sl=0;if(w==='quay'&&lo<=.32&&h<0){h=0;C.v=0}C.drive(dt,sl,h);const under=w==='ship'?LOAD.rest:w==='quay'?.3:-2;if(bottom()<under){C.hook=under+LOAD.h;C.v=Math.max(0,C.v)}
        // it must not touch the wheelhouse on the way round
        if(hp.x>187.6&&hp.x<199.4&&hp.z>510.6&&hp.z<526&&bottom()<13.4&&C.w){C.w=0;C.yaw=C.yLast??C.yaw;if(!told.hit){told.hit=1;G.audio.play('impact_metal',{pos:hp,vol:1});G.ui.toast('Lift it higher, it hits the ship')}}else{told.hit=0;C.yLast=C.yaw}
        look.x=clamp(look.x+I.mx*.0011,-.5,.5);look.y=clamp(look.y+I.my*.0009,-.3,.3);
        if(bottom()>6.4)say('rider');
        // the quay: he gets off as soon as it stands
        if(man&&!man.off&&w==='quay'&&bottom()<=.55&&hy(C.sv.x,C.sv.z)<1.2){man.off=true;man.flY=undefined;man.pz=0;man.ch.stop?.(.2);man.ch.pos.set(hp.x-3.4,0,hp.z-1);F[s.flag]='down';man.scripted=false;man.state='wander';say('off')}
        if(C.yaw>1.05)say('wrong');if(told.wrong&&clock<0)clock=s.time||60;if(clock>0&&(clock-=dt)<=0)bad('The soldiers reached the cab');
        if(I.hit.has('use')||I.hit.has('fire')||S.craneDrop){if(w==='berth'&&hp.z>484){if(man&&!man.off){F[s.flag]='dropped'}st=2;t=0;sp=0;S.craneDrop=false;C.sv.multiplyScalar(.2)}else{S.craneDrop=false;G.ui.toast(w==='quay'||w==='ship'?'Not here. It has to go into the water, where the next ship has to come in':'Too far out. Closer to the quay, where the next ship has to come in')}}}
      if(st===2){t+=dt;if(!o.f){o.f={x:hp.x,y:bottom()+.42,z:hp.z,yw:1.57+C.yaw*.9};C.v=2;G.audio.play('mech_bolt',{vol:1});C.load(null)}sp+=9.8*dt;o.f.y-=sp*dt;C.drive(dt,0,.15);const wet=o.f.y<-2.2;hold(v,o.f.x,o.f.y,o.f.z,o.f.yw,-.2*Math.min(1,t*.8));if(man&&!man.off){man.ch.pos.set(o.f.x-Math.sin(o.f.yw)*1.9,o.f.y+1.3+Math.min(1.2,t),o.f.z-Math.cos(o.f.yw)*1.9)}
        if(wet&&!o.wet){o.wet=1;sp*=.25;splash(o.f.x,o.f.z,5,12);splash(o.f.x+2,o.f.z-2,3,9);G.audio.play('splash',{pos:V(o.f.x,-2,o.f.z),vol:1});G.audio.play('impact_metal',{pos:V(o.f.x,-2,o.f.z),vol:.8});G.shake?.(.5);if(man&&!man.off){man.remove();man=null}}if(o.wet){sp=Math.max(1.1,sp-14*dt)}
        if(o.f.y<-3.5){o.f.y=-3.5;st=3;t=0}}
      if(st===3){t+=dt;C.drive(dt,0,.1);hold(v,o.f.x,o.f.y,o.f.z,o.f.yw,-.2);if(t>2.2){st=6;done=true;F.basin_tank=true;leave();P.teleport(C.x+3.2,C.deck.y+.04,C.z-3.4,2.2);if(v&&!v.gone)v.remove();if(s.after)S.say(s.after);return true}}
      // the camera sits on the seat; when it falls, it looks from the quay
      if(!G.cineCam){const k={p:V(),l:V()};G.cineCam=()=>{const c=G.camera;if(st>=2&&o.f){c.position.set(o.f.x-17,3.6,o.f.z-15);k.l.set(o.f.x,Math.max(-1.5,o.f.y+1),o.f.z);if(c.fov!==50){c.fov=50;c.updateProjectionMatrix()}c.lookAt(k.l)}else{C.cab(c.position,0,0,.86)/* just past the pane: through the dirty glass every lamp becomes a patch */;C.hookPos(k.l);k.l.y=bottom()+1;const d=c.position.distanceTo(k.l);c.lookAt(k.l);c.rotateY(-look.x-.05);c.rotateX(-look.y+.06);const f=clamp(74-d*.75,40,62);if(Math.abs(c.fov-f)>.2){c.fov=damp(c.fov,f,3,G.rdt||dt);c.updateProjectionMatrix()}}c.updateMatrixWorld()}}
      G.focus=st?hp:P.ch.pos;return false};
    S.clean(()=>{G.focus=P.ch.pos});
    o.marks=()=>st===0?[{...seat,r:1.6}]:st===1&&(!man||man.off||told.wrong)?[{x:198.5,y:-2,z:497,r:4,tgt:1}]:st===1?[{x:C.x,y:.2,z:C.z+R0,r:4,tgt:1},{x:198.5,y:-2,z:497,r:4,tgt:1}]:[];
    o.prog=()=>st===1?clock>0?mmss(clock):`${Math.max(0,bottom()).toFixed(0)} m up`:null;Object.defineProperty(o,'note',{get(){if(st!==1)return null;const w=over();if(w==='ship'&&bottom()<7.4)return`${LABEL('fwd')} lifts, ${LABEL('back')} lowers. Lift it clear of the ship first`;if(w==='berth')return`${LABEL('use')} lets go of it`;return`${LABEL('left')} and ${LABEL('right')} turn the crane, ${LABEL('back')} lowers`}});return o};
  const R0=25;return T}
