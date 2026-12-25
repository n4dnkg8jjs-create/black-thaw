// Apparatus 9. What happens when they take him alive and find out what he is. About 28 seconds, once seen it can be skipped.
// The needle is one number over time (DRIVE): where the point stands, in metres under his skin. The machine, the head (needle_head.js), the blood
// (needle_blood.js), his face and his hands all follow from it. With gore set to less than full the picture leaves before the touch and only the sound stays.
import {G} from '../core/game.js';import {Actor,Rig,V,THREE,head,face,turn,bone,timeline,say,keyLight,lerp,smooth,clamp,damp} from './cine.js';import {leaveInterior,Y0} from '../world/interior.js';import {enterChamber} from './chamber.js';import {PRESS} from '../../data/scenes.js';import {toSave} from './after.js';import {model} from '../core/assets.js';
import {Strapped} from './strapped.js';import {NeedleHead,YIELD,needleR} from './needle_head.js';import {NeedleBlood,Steel} from './needle_blood.js';import {NeedleExit} from './needle_exit.js';
export {Strapped} from './strapped.js';
const X=V(1,0,0),Y=V(0,1,0),PI=Math.PI,n1=(t,s)=>Math.sin(t*1.3+s)*.5+Math.sin(t*2.9+s*2)*.3+Math.sin(t*5.3+s*3)*.2;
// [second, metres of the point under the skin]: comes quickly, stands before the skin, and then it is one stroke: through, until the point stands a finger's breadth out of the other temple (w: from skin to skin), and is torn out as fast
const HIT=20.06,T0=18.4,END=.9,DRIVE=w=>[[16.7,-.300],[17.0,-.285],[17.45,-.060],[17.62,-.046],[18.9,-.046],[19.1,-.030],[19.22,-.0265],[19.93,-.0265],[19.965,-.034],[20.035,0],[HIT,YIELD],[20.095,w*.55],[20.125,w+.002],[20.150,w+.0165],[20.185,w+.0125],[20.225,w+.0145],[20.28,w+.0138],[22.55+END,w+.0138],[22.62+END,w+.0145],[22.90+END,-.050],[22.99+END,-.075],[23.6+END,-.12],[25.4+END,-.27]];
// a curve through the points that never runs back on itself between two of them
const curve=P=>{const n=P.length,d=[],m=[];for(let i=0;i<n-1;i++)d.push((P[i+1][1]-P[i][1])/(P[i+1][0]-P[i][0]));m[0]=0;m[n-1]=0;for(let i=1;i<n-1;i++)m[i]=d[i-1]*d[i]<=0?0:2/(1/d[i-1]+1/d[i]);return t=>{if(t<=P[0][0])return P[0][1];if(t>=P[n-1][0])return P[n-1][1];let i=0;while(P[i+1][0]<t)i++;const h=P[i+1][0]-P[i][0],x=(t-P[i][0])/h,a=x*x,b=a*x;return(2*b-3*a+1)*P[i][1]+(b-2*a+x)*h*m[i]+(3*a-2*b)*P[i+1][1]+(b-a)*h*m[i+1]}};
export default function press(tok,opts){const pl=G.player,wasIn=G.inside;pl.ch.root.visible=false;if(pl.ch.weapon)pl.ch.weapon.obj.visible=false;G.ui.fade(1);const lvl=G.settings.gore,full=lvl==='full'||lvl===undefined;
  let drive=curve(DRIVE(.15)),X_=null,E,off,clr,tech,B,C,H=null,K=null,St=null,rig=new Rig(),T,S,dead=false,loops=[],L=null,kl=null,kr=null,kf=null,yT=-1,outT=-1,sp0=G.speaks;const keep={x:pl.ch.pos.x,y:pl.ch.pos.y,z:pl.ch.pos.z},props=[],F0=V(0,Y0+1.16,-.36),W=(x,y,z)=>V(x,Y0+y,z),ev=V(),MON=W(-1.88,1.2,-.78);
  const clean=()=>{dead=true;if(sp0)G.speaks=sp0;kl?.off();kr?.off();kf?.off();for(const l of loops)l?.stop?.();for(const x of[X_,H,K,St])x?.dispose();B?.dispose();for(const a of[E,off,clr,tech])a?.dispose();if(C){C.tip=null;C.dispose()}for(const p of props)G.scene.remove(p);if(G.inside===S&&S)leaveInterior();pl.ch.root.visible=true;pl.teleport(keep.x,keep.y,keep.z);G.ui.clearTalk?.()};
  const hd=v=>head(E.ch,v),en=(x=0,y=0,z=0)=>B.ax.clone().add(ev.set(x,y,z)),cut=(p,l,f,o={})=>rig.cut({p,l,fov:f,...o}),snd=(n,o)=>G.audio.play(n,{pos:F0,...o}),lp=(n,o)=>{const l=G.audio.play(n,{loop:true,...o});loops.push(l);return l};
  let cry=null,heart=null,breath=null,flat=null,hum=null;
  const marks=[
    [0,()=>{G.ui.fade(0);kl=keyLight(W(-.3,1.95,.95),{i:2.6,r:3.2,c:0xe6eef0});kr=keyLight(W(.95,1.9,-1.5),{i:3.4,r:3,c:0xf3e4cf});cut(en(-.05,.10,.10),W(.05,2.6,.35),58,{to:{p:en(-.04,.09,.12),l:W(-.12,2.3,.12),fov:52},time:2.8,roll:.22,hand:2});heart=lp('heartbeat',{vol:.7});lp('ventilator',{vol:.25,pos:W(1.6,1,-3)})}],
    [.7,()=>say(PRESS.wake)],
    // awake: he finds out what he can move
    [2.5,()=>{cut(W(-.34,1.31,.36),F0,30,{to:{p:W(-.22,1.28,.28),l:F0,fov:28},time:4,track:v=>hd(v).add(ev.set(0,-.02,0))});B.hyT=.32;breath=lp('breath',{vol:.8,pos:F0});B.pant=.7;face(E.ch)?.mood?.('afraid')}],
    [3.4,()=>{B.hyT=-.38;B.hpT=.10}],[4.0,()=>{B.fight(.85);B.hyT=.12;B.hpT=-.04;snd('grunt_hurt',{vol:.75});snd('struggle')}],[4.9,()=>B.fight(.35)],
    [5.4,()=>{cut(W(1.10,1.62,3.45),W(-.04,.98,-.1),42,{to:{p:W(.70,1.55,3.05),l:W(-.10,1.0,-.2),fov:41},time:7});say(PRESS.read);B.fight(.45)}],
    [7.0,()=>{B.fight(1);B.hyT=-.30;snd('grunt_hurt')}],[8.3,()=>{B.fight(.15);B.hyT=.25}],
    // the wrist: leather, tendons, fingers
    [9.4,()=>{const h=bone(E.ch,'hand_r');cut(V(-.66,h.y+.30,h.z+.44),V(-.335,h.y-.005,h.z+.035),25,{to:{p:V(-.60,h.y+.26,h.z+.39),l:V(-.335,h.y,h.z+.03)},time:2.6});B.fight(1);snd('chair_creak');snd('strap')}],
    [11.2,()=>{if(kl)kl.l.i=.8;kf=keyLight(off.ch.pos.clone().add(V(.50,1.52,-.95)),{i:3.4,r:2.4,c:0xe9eef2});cut(en(-.16,.20,.62),off.ch.pos.clone().add(V(0,1.56,0)),30,{track:v=>head(off.ch,v).add(ev.set(0,-.05,0)),to:{p:en(-.18,.21,.70),l:F0,fov:28},time:4});off.o.up=1;say(PRESS.ask);B.fight(.3);B.hyT=.3;C.hT=B.ax.y-Y0+.012;hum=lp('hydraulic',{vol:0,pos:W(1.4,1.2,-.4)})}],
    // the clamp
    [13.3,()=>{off.o.up=0;kf?.off();kf=null;if(kl)kl.l.i=1.35;cut(en(.34,.17,.66),en(-.02,-.02,.03),31,{to:{p:en(.29,.14,.58),l:en(-.015,-.01,.02),fov:29},time:3});snd('servo');B.hyT=-.34;B.fight(.75)}],
    [14.0,()=>{C.cT=1;snd('tray',{vol:.6});snd('servo');snd('grunt_hurt')}],[14.5,()=>{B.clamped=1;C.bpm=132;B.hyT=0;B.hpT=0;B.fight(.55);B.pant=.95}],
    // the man at the machine
    [15.6,()=>{kf=keyLight(tech.ch.pos.clone().add(V(-.75,1.95,.35)),{i:3,r:2.2,c:0xffe9cc});cut(W(.62,1.52,.56),tech.ch.pos.clone().add(V(0,1.52,0)),30,{track:v=>head(tech.ch,v).add(ev.set(-.04,-.05,0)),to:{p:W(.66,1.53,.60),l:F0,fov:28},time:3});tech.o.up=1;say(PRESS.line)}],
    [16.9,()=>{C.hT=B.ax.y-Y0;snd('servo',{vol:.7})}],
    // his face, and it comes in from the side
    [17.9,()=>{kf?.off();kf=full?keyLight(W(.10,.98,.55),{i:.75,r:1.5,c:0xdfe6ea}):null;cut(en(-.045,-.030,.74),en(-.040,-.076,.02),30,{to:{p:en(-.050,-.045,.64),l:en(-.038,-.084,.02),fov:30},time:2.2,hand:.6});B.fight(.10);B.shake=.45;B.held=true;heart?.set?.({vol:1});if(H)H.wantBrace=1;hum?.set?.({vol:.4})}],
    [19.18,()=>{if(full){cut(en(.150,.070,.255),en(.006,-.004,.010),25,{to:{p:en(.128,.058,.232),l:en(.002,-.008,.012),fov:24},time:2.0,hand:.35});kf=keyLight(en(.30,.34,.42),{i:1.0,r:1.4,c:0xe2edf0})}
      else{kl.l.i=.9;kf=keyLight(off.ch.pos.clone().add(V(.50,1.52,-.95)),{i:3.4,r:2.4,c:0xe9eef2});off.o.up=1;cut(W(.1,1.5,.3),off.ch.pos.clone().add(V(0,1.5,0)),30,{track:v=>head(off.ch,v),time:3})}}],
    [19.80,()=>{if(full){kf?.off();kf=keyLight(W(-.45,1.50,.05),{i:1.5,r:1.6,c:0xf2efe6});cut(W(.40,1.30,.70),W(-.335,1.155,-.42),37,{to:{p:W(.37,1.295,.66),l:W(-.345,1.155,-.42),fov:36},time:1.6,hand:.5})}}],
    // the sheet, and what sticks to it
    [20.98,()=>{if(full){cut(W(-.02,1.30,.30),W(-.86,1.14,-.52),36,{to:{p:W(-.06,1.29,.24),l:W(-.87,1.12,-.52),fov:35},time:1.4,hand:.6})}}],
    [18.35,()=>{G.ui.clearTalk?.();snd('servo',{vol:.35});B.fight(.55);B.held=false;B.pant=1.25;cry=snd('pain_agony',{vol:1});face(E.ch)?.mood?.('pain')}],[19.55,()=>{B.fight(0);B.shake=.9;B.held=true}],[19.9,()=>snd('mech_slide',{vol:.9})],
    // the skin gives way
    [20.06,()=>{yT=T.t;breath?.stop?.();heart?.stop?.();cry?.stop?.(.05);snd('needle',{vol:.8});snd('plunge',{vol:.9});snd('flesh_tear',{vol:full?.55:.3});rig.shake(full?.20:.09);B.stiffT=1;B.fight(0);B.held=true;off.o.flinch=1;clr.o.flinch=1}],
    [20.25,()=>snd('gasp_m',{vol:.8})],[20.10,()=>snd('bone_crunch',{vol:.42})],
    // the strength goes out of him
    [22.02,()=>{const h=bone(E.ch,'hand_l');kf?.off();kf=null;cut(V(.60,h.y+.27,h.z+.47),V(.335,h.y,h.z+.05),26,{to:{p:V(.585,h.y+.25,h.z+.45),l:V(.335,h.y-.003,h.z+.055)},time:2,hand:.7})}],
    [22.25,()=>{B.stiffT=0;B.dead=1;B.held=false;B.shake=0;C.bpm=0;snd('dying_breath',{vol:.6});for(const[k,a,v]of[[1,.75,.30],[2,.82,.22],[4,1.5,.2]])B.twitch('l',k,a,v)}],[22.40,()=>{flat=lp('monitor_flat',{vol:.20,pos:MON})}],
    [23.45,()=>snd('mech_slide',{vol:.6})],[23.10,()=>{if(full){cut(en(.225,.035,.50),en(-.006,-.078,.03),32,{to:{p:en(.200,.020,.47),l:en(-.006,-.090,.03),fov:31},time:2.6,hand:.5});kf=keyLight(en(.34,.30,.55),{i:1.1,r:1.6,c:0xe2edf0})}else{off.o.up=0;cut(W(-1.30,1.25,-.27),MON,26,{to:{p:W(-1.35,1.245,-.315),l:MON,fov:25},time:3})}}],
    [23.58,()=>{if(full)snd('gore_squelch',{vol:.34})}],[24.95,()=>{B.clamped=0;C.cT=0;snd('servo',{vol:.5})}],
    [25.65,()=>{kf?.off();kf=null;if(kl)kl.l.i=1.8;if(full)cut(W(1.42,1.62,2.85),W(-.16,.90,-.2),43,{to:{p:W(1.52,1.64,3.05),l:W(-.17,.90,-.15),fov:44},time:5});else cut(W(1.75,1.7,-2.3),W(-.35,1.05,.5),42,{to:{p:W(1.8,1.7,-2.4),l:W(-.35,1.05,.5)},time:5});say(PRESS.after)}],
    [27.60,()=>{flat?.stop?.();G.audio.play('ui_click',{vol:.3})}],[28.40,()=>G.ui.fade(1)]];
  T=timeline(28+END,marks,(dt,t)=>{
      for(const a of[off,clr,tech])a.update(dt);C.update(dt);if(hum)hum.set?.({vol:C.moving>.012?.45:t>16.6&&t<25.6+END?.22:0});
      // one number for everything
      const s=full?drive(t):Math.min(drive(t),-.045);if(B.ax){C.tip=B.ax.x-s;C.apply(0)}
      if(H){H.tt=t;/* the scream: the jaw is as wide as it goes, and shakes; the stroke ends it */H.scr=damp(H.scr||0,t>18.42&&t<HIT?.92+.05*Math.sin(t*37)+.04*Math.sin(t*61):0,t<HIT?13:22,dt);H.brace=damp(H.brace||0,t>17.2&&t<21.5+END?1:0,2.2,dt);H.depth(s,dt);X_?.update(dt,s)}
      E.update(dt);if(t>T0&&t<HIT)C.dimT=1-.10*smooth(T0,HIT,t);if(t>HIT)C.dimT=t<HIT+.14?.62:.80;
      if(K){let Q=0,jet=0;if(yT>0){const a=t-yT,open=smooth(.112,-.005,s);/* pressure falls; the steel closes the wound like a cork, and coming out it opens it */
          jet=1.7*Math.exp(-a/.40)*(.55+.45*Math.pow(Math.max(0,Math.sin(a*9.2+.9)),2))*(a<1.5?1:0);if(a>2.6&&s>-.004)jet=Math.max(jet,.05*open);const q=270*Math.exp(-a/1.1)+24;if(s<.004&&outT<0&&a>1)outT=t;Q=q+(a>2.4?95*open*Math.exp(-Math.max(0,t-(outT>0?outT:t))/2.6):0);H.bl=clamp(H.bl+(clamp(.25+.75*open*(a>2?1:0),0,1)-H.bl)*dt*2.4,0,1)}
        K.update(dt,{E:yT>0?edge:null,Q,jet});St?.update(dt,H.max,s)}
      rig.apply(dt)},{clean,after:()=>toSave(),dbg:{Y0,get B(){return B},get C(){return C},get H(){return H},get X(){return X_},get K(){return K},get E(){return E},get off(){return off},get tech(){return tech},get clr(){return clr},rig,drive:t=>drive(t)}});
  // a point on the edge of the wound (bind pose), at an angle, a little outside
  const e0=V(),edge=(a,o,out=0)=>{const A=H.A,r=H.n1[1]*(1+.35*H.n1[2])+.0012+out;o.set(0,A.y+Math.cos(a)*r,A.z+Math.sin(a)*r);const[u,y]=K.S.coord(e0.set(A.x,o.y,o.z));K.S.point(u,y,o,.0006);return o};
  // the set is built behind a black screen, then everybody takes their place
  (async()=>{await new Promise(r=>setTimeout(r,450));if(dead)return;pl.ch.root.visible=false;await Promise.all(['char_officer','char_suit_m','char_civ_m1'].map(n=>model(n)));if(dead)return;C=await enterChamber();if(dead){C.dispose();leaveInterior();return}S=C.S;C.onbeat=()=>G.audio.play('monitor_beep',{vol:.26,pos:MON});G.focus=V(0,Y0,.2);pl.teleport(1.4,Y0+.03,4.2);G.phys.w.step();G.weather.update?.(0);
    E=new Actor('player',0,Y0,0,0);E.mask(false).gloves(false);E.ch.setMesh('shoes',false);E.ch.setMesh('feet',true);/* bag, belt and watch were taken from him */for(const n of['outfit','hands'])E.ch.body.getObjectByName(n)?.traverse(o=>{if(o.isMesh&&[].concat(o.material)[0]?.name==='gear')o.visible=false});if(full)try{H=new NeedleHead(E.ch)}catch(e){G.oops(e);H=null}B=new Strapped(E);E.post=dt=>B.pose(dt);B.onpull=k=>{snd('strap',{vol:.35+.4*k});if(Math.random()<.4)snd('chair_creak',{vol:.35})};
    off=new Actor('officer',-.98,Y0,1.42,PI-.62);off.ch.who='Officer';clr=new Actor('suit_m',-2.65,Y0,-1.6,1.12);clr.ch.who='Clerk';tech=new Actor('civ_m1',1.60,Y0,.22,PI,{plain:true,tint:{coat:0xb9beb8,all:0xb9beb8,scarf:0x9aa09a,shirt:0xc8ccc6}});tech.ch.who='Technician';for(const n of['hat','gloves'])tech.ch.setMesh(n,false);
    // a line belongs to a mouth in this room, not to somebody in the street
    if(sp0){const who=[off.ch,clr.ch,tech.ch];G.speaks=(w,s,l)=>sp0(w,s,l||who)}
    const pad=(w,h)=>{const o=new THREE.Group(),b=new THREE.Mesh(new THREE.BoxGeometry(w,.012,h),new THREE.MeshStandardMaterial({color:0x6a4b30,roughness:.7})),p=new THREE.Mesh(new THREE.BoxGeometry(w*.9,.004,h*.9),new THREE.MeshStandardMaterial({color:0xe2ddcc,roughness:.9}));p.position.y=.008;o.add(b,p);G.scene.add(o);props.push(o);return o},p1=pad(.21,.3),p2=pad(.21,.3);
    // somebody who stands and reads: weight from one foot to the other, breath, the eyes go down the page and up to the chair; when it happens the head goes aside a little
    const read=(a,p,o,sd)=>{a.o=o;const st=(x,y)=>{p.position.set(a.ch.pos.x+Math.sin(y)*.4,Y0+1.2,a.ch.pos.z+Math.cos(y)*.4)};st(p,a.ch.yaw);p.rotation.set(.42,a.ch.yaw+PI,0,'YXZ');p.updateMatrixWorld(true);a.ch.bothHands?.(p,{l:{at:[-.075,-.007,.06],n:[0,1,0],f:[.55,0,-.8],shape:'support'},r:{at:[.05,.012,.03],n:[0,-1,0],f:[-.35,-.1,-.9],tip:true,shape:'point'}},{t:0});const e={up:0,fl:0,t:sd*3,q:new THREE.Euler(0,0,0,'YXZ'),f:V(),l:V(),s:V()};
      a.post=dt=>{const c=a.ch,y=c.yaw,t=e.t+=dt;e.up=damp(e.up,o.up?1:0,3.2,dt);if(o.flinch)o.flinch=Math.max(0,o.flinch-dt*.45);e.fl=damp(e.fl,o.flinch?1:0,o.flinch>.8?11:2,dt);const f=e.f.set(Math.sin(y),0,Math.cos(y)),l=e.l.set(Math.cos(y),0,-Math.sin(y)),br=Math.sin(t*1.7+sd)*.5+.5,sw=n1(t*.42,sd),g=n1(t*.27,sd+4);
        turn(c,'spine_01',f,sw*.022);turn(c,'spine_02',Y,g*.05);turn(c,'spine_03',l,-br*.014-e.fl*.03);bone(c,'spine_03',e.s);turn(c,'neck_01',l,.10-.16*e.up);turn(c,'Head',l,.17+.03*n1(t*.9,sd)-.17*e.up-e.fl*.05);turn(c,'Head',Y,g*.05*(1-e.up)+(o.side||0)*e.fl*.30+(o.aim||0)*e.up);
        p.position.copy(e.s).addScaledVector(f,.31).addScaledVector(l,.02);p.position.y-=.07+e.up*.05;p.quaternion.setFromEuler(e.q.set(.42+e.up*.12+sw*.02,y+PI,sw*.03));p.updateMatrixWorld(true); // hands look for it before it is drawn
        face(c)?.look?.(e.up>.4&&B?.ax?B.ax:p.position)}};
    read(off,p1,{side:1},1.3);read(clr,p2,{side:-1},4.1);
    {const c=tech.ch,o=tech.o={up:0},e={up:0,t:0,lean:0,l:V()};const hr=c.reach?.('r',{at:[1.623,Y0+1.074,-.194],n:[0,0,-1],f:[0,.35,-1],tip:true,shape:'press',t:0});c.reach?.('l',{at:[1.45,Y0+1.03,-.196],n:[0,0,-1],f:[.2,.5,-1],shape:'flat',t:0});
      tech.post=dt=>{const t=e.t+=dt,T_=T?.t||0,go=smooth(16.4,16.8,T_)*(1-smooth(22.6,23.0,T_));e.up=damp(e.up,o.up?1:0,3,dt);e.l.set(Math.cos(c.yaw),0,-Math.sin(c.yaw));turn(c,'spine_01',Y,n1(t*.4,2)*.03);turn(c,'spine_03',e.l,-(Math.sin(t*1.9)*.5+.5)*.014+go*.05);turn(c,'neck_01',Y,.22*e.up+.10);turn(c,'Head',e.l,.06+n1(t*.6,7)*.03);turn(c,'Head',Y,.15+.50*e.up+n1(t*.33,5)*.06);
        /* he leans on the lever as long as it runs */if(hr)hr.at[1]=Y0+1.074-go*.010;face(c)?.look?.(B?.ax&&e.up>.3?B.ax:null)}}
    for(const a of[off,clr,tech]){a.ch.groundY=()=>Y0;a.lvl=0;for(let i=0;i<12;i++)a.update(.05)}
    B.settle(C,H,{brow:true});if(H){const cl=(a,b,r,n)=>[bone(E.ch,a,V()),bone(E.ch,b,V()),r,E.ch.b[n||a]];let bf=-1,bl=null;
      drive=curve(DRIVE(0.15));K=new NeedleBlood(E.ch,{y0:Y0,pool:{x:.44,z:-.15},more:40,size:G.settings.quality==='low'?768:1024,out:o=>o.set(.396,Y0+.560,-.17),bodies:()=>{if(bf!==T.t){bf=T.t;bl=[cl('thigh_l','calf_l',.085),cl('thigh_r','calf_r',.085),cl('upperarm_l','lowerarm_l',.056),cl('lowerarm_l','hand_l',.045),cl('upperarm_r','lowerarm_r',.056),cl('pelvis','spine_03',.155,'spine_02')]}return bl}});
      H.hook(K);K.hook(E.ch.meshes.filter(m=>m.visible&&m!==H.mesh&&m.morphTargetDictionary?.blink===undefined||m.visible&&/hair/.test([].concat(m.material)[0].name)));H.face();St=new Steel(C.N.ram);K.P.flush(0);X_=new NeedleExit(E.ch,H,{y0:Y0,K,sheet:{o:W(-.965,1.22,-.655),n:V(.915,0,.403).normalize(),w:1.22,h:1.30}});drive=curve(DRIVE(X_.through));console.log('through',X_.through.toFixed(4));console.log('needle head',JSON.stringify(H.stat),H.ms|0,'ms')}
    await new Promise(r=>setTimeout(r,60));if(!dead)T.start()})().catch(e=>{G.oops(e);T.skip()});
  return T}
