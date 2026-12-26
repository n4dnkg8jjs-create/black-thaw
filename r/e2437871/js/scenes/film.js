// Cutscenes as films. The words and the order of the shots come from data/scenes.js (SCENE); a film file says for every shot where it
// plays, who stands where, what the camera does and when. A shot lasts as long as its lines need, never shorter than `len`.
import {G} from '../core/game.js';import {Actor,Rig,V,THREE,caption,glow,clamp,damp,smooth} from './cine.js';import {BUILDERS,enterInterior,leaveInterior,Y0} from '../world/interior.js';import {groundAt} from '../world/layout.js';import {A} from '../core/assets.js';import {idOf} from './films/cast.js';import {SCENE} from '../../data/scenes.js';
export {Y0};
const fadeEl=()=>document.querySelector('#fade');
export const flagOk=c=>!c||!c.flag||(c.is===undefined?!!G.state.flags?.[c.flag]:(G.state.flags?.[c.flag]??false)===c.is);
// one spot light with a shadow, kept for all films: a real key light. Made on first use, taken out of the world at the end
let KEY=null;
function key(){if(KEY)return KEY;const l=KEY=new THREE.SpotLight(0xffffff,0,30,.6,.6,1.6);l.castShadow=true;l.shadow.mapSize.set(1024,1024);l.shadow.bias=-.0005;l.shadow.normalBias=.012;l.shadow.radius=2.2;l.shadow.camera.near=.2;return l}
// Shaders, pictures and shapes of hidden things go to the graphics card in small pieces: every thing is drawn once into a picture of four by four points, under the lights it will have
const LISTS=['acts','objs','gl','lits','cars','loops','off'],OWN=new Set(['hid','warm','breathe','bad','gone','name','S','go','D']);
let RT4=null;async function warmUp(P){const E=G.engine,r=E.r||E.renderer;if(!r?.compileAsync)return;const cam=G.camera.clone(),R=RT4??=new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType}),fake=new THREE.Scene(),L=[];fake.matrixWorldAutoUpdate=false;
  G.scene.updateMatrixWorld();G.scene.traverseVisible(l=>{if(l.isLight&&l!==KEY)L.push(l)});if(P.def.stages[P.name].key!==false)L.push(key());const lights=L.map(l=>{const c=l.clone(false);c.matrixWorld.copy(l.matrixWorld);c.matrixAutoUpdate=c.matrixWorldAutoUpdate=false;if(c.shadow){c.shadow=c.shadow.clone();c.shadow.map=null;c.shadow.autoUpdate=true;/* indoors the sun draws no shadow: its copy would have none at all, and the card refuses the draw */c.shadow.mapSize.set(16,16)}if(l.target){c.target=l.target}return c});
  const dress=()=>{fake.environment=G.scene.environment;fake.environmentIntensity=G.scene.environmentIntensity;fake.environmentRotation.copy(G.scene.environmentRotation);fake.fog=G.scene.fog},ms=[],seen=new Set(),pic=new Set();fake.children=[...lights];
  const roots=[...P.hid.filter(([o])=>o.parent).map(([o])=>o),...P.extra],wear=new Set(P.acts.flatMap(a=>a.ch.lodM||[]));for(const o of roots){o.updateMatrixWorld(true);const go=(q,v)=>{v=v&&(q===o||q.visible||wear.has(q));if((q.isMesh||q.isSprite||q.isPoints)&&v)ms.push(q);for(const c of q.children)go(c,v)};go(o,true)}
  const wait=[];for(const m of ms)for(const t of[].concat(m.material)){if(!t||t.isShaderMaterial&&!m.isMesh)continue;const k=t.uuid+(m.isInstancedMesh?'i':m.isSkinnedMesh?'s':'')+(m.receiveShadow?'r':'')+(m.morphTargetInfluences?'m':'');if(seen.has(k))continue;seen.add(k);for(const q in t){const x=t[q];if(x?.isTexture&&!x.isRenderTargetTexture)pic.add(x)}for(const u in t.uniforms||{}){const x=t.uniforms[u].value;if(x?.isTexture&&!x.isRenderTargetTexture)pic.add(x)}
    if(P.gone)return;dress();const kids=m.children;m.children=[];r.setRenderTarget(R);try{wait.push(r.compileAsync(m,cam,fake))}finally{r.setRenderTarget(null);m.children=kids}}
  await new Promise(k=>{P.go=()=>{P.go=null;P.w0=0;k()}});/* pictures: not before they are needed, for the sake of memory */
  for(const t of pic){await P.breathe();if(P.gone)return;const i=t.image;if(i instanceof HTMLImageElement&&i.decode)await i.decode().catch(()=>{});P.w0=0;await P.breathe();P.what='pic '+(i?.width||0)+' '+t.name;r.initTexture(t)}
  await Promise.race([Promise.all(wait),new Promise(k=>setTimeout(k,9000))]).catch(()=>{});
  const auto=r.autoClear;for(const m of ms){if(m.isSprite)continue;await P.breathe();if(P.gone)return;P.what='draw '+m.name+' '+m.geometry.attributes.position.count;dress();const was=[m.visible,m.frustumCulled,m.children];m.visible=true;m.frustumCulled=false;m.children=[];fake.children=[...lights,m];r.setRenderTarget(R);const n=r.info.autoReset;try{r.render(fake,cam)}catch(e){G.oops?.(e)}finally{r.setRenderTarget(null);[m.visible,m.frustumCulled,m.children]=was}}
  r.autoClear=auto;for(const l of lights)l.shadow?.map?.dispose?.();fake.children=[]}
export class Film{
  constructor(id,tok,opts,def){Object.assign(this,{id,tok,opts,def,rig:new Rig(),acts:[],objs:[],gl:[],lits:[],cars:[],loops:[],off:[],t:0,i:-1,q:null,busy:true,dead:false,stage:null,S:null,cap:null,data:{},pr:{},br:null});this.list=(def.list||SCENE[id].shots).filter(s=>def.shots[s.id]&&flagOk(s.needs&&(typeof s.needs==='string'?{flag:s.needs}:s.needs)));this.done=new Promise(r=>this.res=r);const pl=G.player,rm=G.inside?.id;this.keep={room:rm&&!/^film_/.test(rm)?rm:null,x:pl.ch.pos.x,y:pl.ch.pos.y,z:pl.ch.pos.z,yaw:pl.ch.yaw,hour:G.weather.hour,sky:G.weather.kind,lock:G.weather.lock,w:pl.ch.weapon,vis:pl.ch.root.visible};
    this.black(1,0);pl.ch.root.visible=false;G.cineCam=dt=>{if((!this.busy||this.fading)&&this.stage){this.rig.apply(dt);this.focus()}};this.next().catch(e=>this.fail(e))}
  fail(e){G.oops?.(e);console.error('film',this.id,e);this.end(false)}
  // near shots with a long lens lose the background a little. Wide shots stay sharp
  focus(){const r=this.rig,q=r.d?clamp(r.t/r.d,0,1):1,L=q<.5?r.l:r.lb,D=(r.track&&r.tl||L).distanceTo(G.camera.position),f=G.camera.fov;G.engine.dof=f<=37&&D<2.4&&this.d?.dof!==0?{d:D+(this.d?.dofd||.12),k:clamp((38-f)/9,.25,.9)*clamp((2.5-D)/.9,.3,1)}:null}
  black(v,ms=400){const e=fadeEl();if(!e)return;e.style.transition=ms?`opacity ${ms}ms linear`:'none';void e.offsetWidth;e.style.opacity=v;this.dark=v}
  // a cut that nobody sees: the last picture stays (and keeps growing a very little) until the next place stands, then it melts into it
  freeze(){const v=document.querySelector('#view');this.thaw(0);const c=this.ice=document.createElement('canvas');c.width=v.width;c.height=v.height;c.style.cssText='position:fixed;inset:0;width:100%;height:100%;z-index:0;pointer-events:none';try{G.engine.render();c.getContext('2d').drawImage(v,0,0)}catch{}v.after(c);c.animate?.([{transform:'scale(1)'},{transform:'scale(1.10)'}],{duration:12000,fill:'forwards'})}
  thaw(ms){const c=this.ice;if(!c)return;this.ice=null;if(!ms||window.manual){c.remove();return}c.style.transition=`opacity ${ms}ms ease-in-out`;void c.offsetWidth;c.style.opacity=0;setTimeout(()=>c.remove(),ms+60)}
  wait(ms){return new Promise(r=>setTimeout(r,window.manual?0:ms))}
  // ---- things a shot puts into the world. All of it is taken away again with the stage ----
  // hands reach for things where they are now, not where they were drawn last
  mats(){for(const o of this.objs)o.updateMatrixWorld(true)}
  add(id,x,y,z,yaw=0,o={}){const a=new Actor(id,x,y,z,yaw,o);a.gy=y;const fl=o.ground;a.ground=fl===true?groundAt:typeof fl==='function'?fl:null;a.ch.groundY=a.ground||(()=>a.ch.pos.y);a.fresh=1;this.acts.push(a);a.ch.update(.001);a.ch.root.updateMatrixWorld(true);return a}
  put(o,x,y,z,yaw=0){if(x!==undefined){o.position.set(x,y,z);o.rotation.y=yaw}G.scene.add(o);this.objs.push(o);return o}
  light(x,y,z,c,i,r=6,o={}){const l={x,y,z,c,i,r,pri:.0005,...o};G.lights?.add?.(l);this.lits.push(l);return l}
  shine(c,s,x,y,z,o){const g=glow(c,s,o);g.position.set(x,y,z);this.gl.push(g);return g}
  key(p,l,c=0xffffff,i=40,o={}){const k=key();k.position.copy(p);k.target.position.copy(l);k.color.set(c);k.intensity=this.kI=i;k.angle=o.angle??.6;k.penumbra=o.pen??.7;k.distance=o.r??30;k.decay=o.decay??1.6;k.shadow.radius=o.soft??2.4;k.shadow.camera.far=o.far??30;if(!k.parent)G.scene.add(k,k.target);k.target.updateMatrixWorld();return k}
  // ---- places that are built before the first picture, so that a change of place only has to show them ----
  // a stage says how with prep(P,D) (no waiting for anything in there): P is this film, but what it puts into the world stays hidden, and what it changes in light, sound and place waits for arrive()
  // the pictures the things in the world use. What only the last place used leaves the card again a little later, one after the other, so that no two places lie on it for long
  pics(all){const S=new Set(),add=t=>{if(t?.isTexture&&!t.isRenderTargetTexture&&t.image)S.add(t)},go=o=>{o.traverse(m=>{if(!m.material)return;for(const q of[].concat(m.material)){for(const k in q)add(q[k]);for(const k in q.uniforms||{})add(q.uniforms[k].value)}})};go(G.scene);add(G.scene.environment);if(all)for(const k in this.pr)for(const o of this.pr[k].extra)go(o);return S}
  tidy(old){setTimeout(()=>{if(this.dead)return;const now=this.pics(true),L=[...old].filter(t=>!now.has(t)),more=()=>{L.pop()?.dispose();if(L.length&&!this.dead)setTimeout(more,33)};more()},1600)}
  // between two pieces of building: while it is dark the page only gets a moment now and then; behind running pictures a stage has its own, much shorter turns
  breathe(){const t=performance.now();if(t-(this.bt||0)<40)return;return new Promise(r=>setTimeout(()=>{this.bt=performance.now();r()},0))}
  breath(){const l=this.br;this.br=null;if(l)for(const f of l)f()}
  see(f){const b=G.scene.onBeforeRender;G.scene.onBeforeRender=function(r,s,c){b?.apply(this,arguments);if(c?.isPerspectiveCamera)f(c)};this.off.push(()=>{G.scene.onBeforeRender=b})}
  async build(name){const st=this.def.stages[name];if(!st?.prep||this.pr[name]||this.stage===name)return;const D=this.data[name]=await(this.data[name]??st.load?.(this))||{};if(this.dead)return;
    const T=this,f=Film.prototype,P=Object.create(this),W=fn=>function(...a){P.later.push(()=>fn.apply(P,a))};Object.assign(P,{D,later:[],extra:[],rush:false,w0:0});for(const k of LISTS)P[k]=[];
    P.own={set(o){const q=f.room_.call(P,o);if(q.group){P.extra.push(q.group)}P.later.push(()=>f.set.call(P,q));return q},key:W(f.key),sound:W(f.sound),see:W(f.see),light(x,y,z,c,i,r=6,o={}){const l={x,y,z,c,i,r,pri:.0005,...o};P.lits.push(l);return l}};Object.assign(P,P.own);P.keys=new Set([...Object.keys(P),'keys']);
    const was=new Set(G.scene.children);try{await st.prep(P,D)}catch(e){G.oops?.(e);console.error('film stage',name,e);P.bad=true}
    P.hid=G.scene.children.filter(o=>!was.has(o)&&!o.isLight).map(o=>[o,o.visible]);for(const[o]of P.hid)o.visible=false;this.pr[name]=P;P.name=name;
    P.breathe=()=>{if(window.BLK&&P.w0){const d=performance.now()-P.w0;if(d>12)BLK.push([Math.round(d),this.sh?.id,this.t.toFixed(2),name+' '+(P.what||'')])}return P.rush||performance.now()-P.w0<3?undefined:new Promise(r=>{(T.br??=[]).push(()=>{P.w0=performance.now();r()})})};P.warm=P.bad?null:warmUp(P)}
  // its first shot begins: everything appears at once
  arrive(P){P.rush=true;P.gone=true;for(const k in P.own)delete P[k];for(const k of LISTS){this[k].push(...P[k]);P[k]=this[k]}for(const[o,v]of P.hid)o.visible=v;for(const l of this.lits)G.lights?.add?.(l);for(const k of Object.keys(P))if(!P.keys.has(k)&&!OWN.has(k))this[k]=P[k];for(const g of P.later)g();this.S=P.S??this.S;delete this.pr[P.name]}
  id_(who){return idOf(who)}
  has(id){return !!A.models['char_'+id]}
  noKey(){if(KEY?.parent){G.scene.remove(KEY,KEY.target);KEY.intensity=0}}
  sound(n,o){const l=G.audio.play(n,o);if(o?.loop)this.loops.push(l);return l}
  cut(p,l,fov=32,o={}){return this.rig.cut({p,l,fov,...o})}
  wipeActs(){for(const a of this.acts){a.ch.weapon&&a.ch.setWeapon?.(null);a.dispose()}this.acts.length=0}
  wipe(all=true){this.wipeActs();for(const o of this.objs){G.scene.remove(o);if(o.userData.own)o.traverse(m=>{if(m.isMesh){m.geometry.dispose();[].concat(m.material).forEach(x=>x.dispose())}})}for(const g of this.gl)g.off();for(const l of this.lits)G.lights?.remove?.(l);for(const v of this.cars)v.remove();for(const l of this.loops)l?.stop?.();for(const f of this.off)f();for(const k of['objs','gl','lits','cars','loops','off'])this[k].length=0;this.noKey();this.tick=null}
  // ---- where it plays ----
  // a set of its own, far under the city. o: {group, amb, fog, fogD, name, theme, update}
  room_(o){const id='film_'+this.id+'_'+(o.id||'x');return{id,name:'',theme:'office',lamps:[],gates:[],cols:[],y:Y0,amb:.3,fog:0x080a0b,fogD:.01,wet:.2,tris:0,update:()=>{},at:()=>null,...o,id,made:1}}
  set(o){const q=o.made?o:this.room_(o),id=q.id;BUILDERS[id]=()=>q;this.S=enterInterior(id);this.S.film=true;delete BUILDERS[id];const p=G.player;p.ch.pos.set(0,Y0,0);G.focus=p.ch.pos;return this.S}
  // one of the ordinary rooms of the city, built fresh: garage, school, bakery ... The origin is the middle of the room
  async plan(name,seed=3,o={}){const[{PLANS},{Kit}]=await Promise.all([import('../world/roomplans.js'),import('../world/roomkit.js')]);const id='film_'+this.id+'_'+name;BUILDERS[id]=()=>{const fn=PLANS[name],k=new Kit(id,...fn.size,seed);return fn(k,{day:0,sleep:true,...o})};this.S=enterInterior(id);this.S.film=true;delete BUILDERS[id];const p=G.player;p.ch.pos.set(0,Y0,0);G.focus=p.ch.pos;return this.S}
  // exactly where the mission stands: the room stays, only the picture changes. Returns the spot and a direction out of the wall
  here(){this.S=null;const p=this.keep;G.player.ch.root.visible=false;return{x:p.x,y:p.y,z:p.z,yaw:p.yaw}}
  // the city is not drawn while the picture is somewhere else
  city(){const o=this.W_??=G.scene.children.find(o=>o.children.some(c=>c.name==='city_buildings'||c.name==='bld'));if(o)o.visible=!G.inside}
  // a real place in the city
  place(x,z,hour,sky,o={}){if(G.inside)leaveInterior();this.S=null;const W=G.weather,p=G.player;p.teleport(x,(o.y??groundAt(x,z))+.02,z);p.ch.root.visible=false;G.focus=p.ch.pos;W.time(hour,true);W.set(sky,true);W.lock=true;for(let i=0;i<3;i++)W.update(.4);if(o.clear)for(const n of[...G.npcs])if(!n.scripted&&Math.hypot(n.ch.pos.x-x,n.ch.pos.z-z)<o.clear)n.remove();if(o.clear)for(const v of[...G.vehicles])if(Math.hypot(v.pos.x-x,v.pos.z-z)<o.clear&&!v.owned)v.remove()}
  // ---- the run ----
  async next(){const s=this.list[++this.i];if(!s)return this.finish();const d=this.def.shots[s.id],first=!this.stage;let early=false;const change=d.stage!==this.stage;this.busy=true;
    if(change){const melt=!first&&d.melt;if(melt)this.freeze();else if(!first){this.black(1,d.fade??500);this.fading=true;await this.wait((d.fade??500)+40);this.fading=false;if(this.dead)return}this.cap?.off();this.cap=null;const st=this.def.stages[d.stage],P=this.pr[d.stage];const data=this.data[d.stage]=await(this.data[d.stage]??st.load?.(this))||{};/* it may still be on its way: always wait, or stand-ins play the parts */if(this.dead)return;const old=first||!this.def.tidy?null:this.pics();this.wipe();if(old)this.tidy(old);this.stage=d.stage;this.D=data;if(P){if(P.bad){this.arrive(P);this.wipe()}else{/* what has not been sent yet is sent now */if(P.go){P.rush=true;this.breath()}else early=false;this.arrive(P);early=true}}await st.show?.(this,data);if(this.dead)return}else if(!d.keep){this.wipeActs();this.tick=null}
    this.t=0;this.sh=s;this.d=d;this.marks=(d.marks?.(this)||[]).sort((a,b)=>a[0]-b[0]);this.mi=0;this.lines=(s.lines||[]).filter(l=>flagOk(l[2]));this.li=0;this.free=0;this.tick=null;await d.enter(this,s);if(this.dead)return;
    this.mats();for(const a of this.acts)a.fresh?a.settle():a.update(1/30);for(const a of this.acts)a.update(1/30);this.tick?.(1/60,0);this.rig.apply(0);
    if(first){const N=new Set(this.list.map(q=>this.def.shots[q.id].stage));for(const n of N){await this.wait(0);await this.build(n);if(this.dead)return}}
    if(change){if(!early)try{G.engine.warm&&await G.engine.warm()}catch{}if(this.ice)this.thaw(d.melt);else this.black(0,d.fadeIn??700)}else if(this.dark)this.black(0,d.fadeIn??300);
    if(s.caption)this.capT=[d.cap??.8,s.caption];if(this.dead)return;/* pictures and shapes of the next place go to the card during the shots before it */{let k=this.i+1;while(this.list[k]&&this.def.shots[this.list[k].id].stage===this.stage)k++;const n=this.list[k]&&this.def.shots[this.list[k].id].stage,P=this.pr[n];if(P&&k-this.i<=(this.def.stages[n].lead??3))P.go?.()}const nx=this.list[this.i+1],nd=nx&&this.def.shots[nx.id];if(nd&&nd.stage!==this.stage){const st=this.def.stages[nd.stage];if(st.load&&!this.data[nd.stage]&&!this.pr[nd.stage]&&!this.pre?.[nd.stage]){(this.pre??={})[nd.stage]=1;this.data[nd.stage]=Promise.resolve(st.load(this)).then(x=>x||{})}}
    this.busy=false}
  speak(l){const[w,t,c]=l;let sec=0;const at=c?.radio;try{sec=G.voice?.line?.(w,t,{radio:at||this.d.radio?.includes(w)})||0}catch{}if(!sec)sec=1.0+t.length*.052;if(!at&&!this.d.radio?.includes(w))G.speaks?.(w,sec,this.acts.map(a=>a.ch));this.free=this.t+sec+(this.d.gap??.08);this.who=w;this.whoT=this.t+sec;this.subtitle(w,t,sec);this.d.on?.(this,this.li-1,w)}
  subtitle(w,t,sec){if(G.ui.sub)return G.ui.sub(w,t,sec);let e=this.se;if(!e){e=this.se=document.createElement('div');e.setAttribute('role','status');e.style.cssText='position:fixed;left:50%;bottom:7vh;transform:translateX(-50%);z-index:41;max-width:min(38em,86vw);text-align:center;color:#eef1ec;font:500 clamp(17px,2.5vh,24px)/1.4 "Schibsted Grotesk","Barlow Semi Condensed",sans-serif;text-shadow:0 1px 3px #000,0 0 16px #000;pointer-events:none;text-wrap:balance';document.body.append(e)}e.innerHTML='';if(G.settings.subs==='off')return;const b=document.createElement('b');b.textContent=w;b.style.cssText='display:block;font:700 .82em Hakk,"Barlow Condensed",sans-serif;color:#f2b22a';e.append(b,t);this.seT=this.t+sec+.15}
  update(dt){this.city();if(this.dead)return;if(!this.busy)this.breath();G.player.ch.root.visible=false;/* the actors play him; his own body waits out of sight */if(this.busy){if(this.fading){this.t+=dt;this.S?.update?.(dt);for(const a of this.acts)a.update(dt);this.tick?.(dt,this.t);return}for(const a of this.acts)a.update(dt);return}const d=this.d;this.t+=dt;const t=this.t;
    if(this.capT&&t>=this.capT[0]){this.cap?.off();this.cap=caption(...this.capT[1]);const c=this.cap;this.capT=null;this.capE=t+5}if(this.cap&&t>this.capE){this.cap.off();this.cap=null}
    while(this.mi<this.marks.length&&this.marks[this.mi][0]<=t)this.marks[this.mi++][1](this);
    this.mats();for(const a of this.acts)if(a.fresh)a.settle();
    if(this.li<this.lines.length&&t>=this.free&&t>=(d.lines?.[this.li]??(this.li?0:.9))&&this.hold!==this.li){const l=this.lines[this.li++];this.speak(l)}
    if(this.se&&this.seT&&t>this.seT){this.se.innerHTML='';this.seT=0}
    this.S?.update?.(dt);for(const a of this.acts)a.update(dt);this.tick?.(dt,t);
    if(this.li>=this.lines.length&&t>=(d.len??3)&&t>=this.free+(d.tail??.5)-.32)this.next().catch(e=>this.fail(e))}
  async finish(){this.end(true)}
  end(ok){if(this.over)return;this.over=true;this.dead=true;this.res(ok)}
  skip(){this.skipped=true;this.end('skip')}
  // the player is put back where he stood, unless the film has its own way of ending
  clean(){this.dead=true;for(const k in this.pr){const P=this.pr[k];P.later=[];this.arrive(P)}this.thaw(0);G.engine.dof=null;this.last?.();this.cap?.off();this.se?.remove();G.voice?.stop?.();this.def.leave?.(this);this.wipe();if(G.inside?.film||G.inside?.id?.startsWith('film_')||(this.keep.room&&!G.inside)){leaveInterior();if(this.keep.room&&!this.def.own)enterInterior(this.keep.room)}this.city();G.weather.lock=this.keep.lock;G.player.ch.idT=4;if(!this.def.own){const p=G.player,k=this.keep;G.weather.time(k.hour,true);if(G.weather.kind!==k.sky)G.weather.set(k.sky,true);p.ch.root.visible=true;p.teleport(k.x,k.y+.02,k.z,k.yaw)}else G.player.ch.root.visible=true;G.focus=G.player.ch.pos;this.S=null;const e=fadeEl();if(e){e.style.transition='';e.style.opacity=0}}
  after(){return this.def.after?.(this)}}
export const film=(id,def)=>(tok,opts={})=>new Film(id,tok,opts,def);
