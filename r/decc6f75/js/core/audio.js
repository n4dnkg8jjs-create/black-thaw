// Sound: buses, voices with priorities, distance and wall filtering, room echo, doppler, city ambience and the score.
// API: play(id,{pos,vol,rate,loop,bus,delay}) -> handle{stop,set} · bed(key,id,vol) · shot(id,pos) · emit(pos,id,o) · surface(pos) · mood(name|null)
//      vol() after a settings change · duck(0..1) · has(id) · preload([ids]) · stats
import {bytes} from './files.js';import {G} from './game.js';import {clamp,rand,pick} from './util.js';import * as L from '../world/layout.js';
let SOUNDS={};
// ---- what a sound is worth when too many play: higher stays ----
const PRI=[[/^(ui_|music_|sting_|cash|radio_o)/,9],[/^(explosion|pod_|maxim|hit_body|scream|death|press_|needle|sting)/,7],[/^(shot_|siren|heli|alarm|car_crash|crash_)/,6],[/^(bullet_whiz|glass|melee|punch|kick|gore|toxin|bone|grunt|flesh|door|mech|mag_|shell_in)/,5],[/^(impact|ricochet|body|fall_|engine|tyre|skid|blood)/,4],[/^(step_(?!snow_d)|amb_|wind)/,2],[/^(shell|gear|coat|cloth|cough|gull|crow|wings)/,1]];
const priOf=id=>{for(const[r,p]of PRI)if(r.test(id))return p;return 3};
// ---- echo of a place: early reflections [seconds, gain], decay, brightness, how much is heard ----
const ROOM={small:{t:.42,d:4.2,lp:.42,wet:.2,e:[[.007,.5],[.013,.4],[.021,.3]]},tile:{t:.95,d:3.2,lp:.75,wet:.24,e:[[.009,.6],[.017,.5],[.026,.4]]},hall:{t:2.4,d:3,lp:.4,wet:.3,e:[[.022,.4],[.041,.35],[.067,.3]]},concrete:{t:1.5,d:3.2,lp:.5,wet:.28,e:[[.012,.5],[.023,.45],[.039,.35]]},tunnel:{t:2.8,d:2.6,lp:.35,wet:.34,e:[[.03,.5],[.06,.45],[.09,.4],[.12,.35]]},
  street:{t:1.1,d:4,lp:.3,wet:.17,late:.25,e:[[.045,.5],[.078,.42],[.13,.3],[.19,.2],[.27,.12]]},court:{t:1.2,d:3.4,lp:.36,wet:.24,late:.5,e:[[.026,.55],[.047,.5],[.071,.42],[.098,.3]]},open:{t:2.2,d:3,lp:.16,wet:.06,late:.3,e:[[.24,.3],[.46,.2],[.8,.12]]}};
const TPL={bar:'amb_bar',hotel:'amb_flat',casino:'amb_casino',church:'amb_church',clinic:'amb_hospital',hospital:'amb_hospital',office:'amb_office',police:'amb_office',newsroom:'amb_office',market:'amb_shop',shop:'amb_shop',bakery:'amb_shop',launderette:'amb_shop',barber:'amb_shop',warehouse:'amb_warehouse',garage:'amb_warehouse',gym:'amb_warehouse',flat:'amb_flat',safehouse:'amb_flat',hideout:'amb_flat',home:'amb_flat',flat_empty:'amb_flat',flat_poor:'amb_flat',flat_rich:'amb_flat',gunsmith:'amb_shop',school:'amb_office'};
const THM={marble:'amb_church',lab:'amb_lab',industrial:'amb_factory',office:'amb_office',metro:'amb_metro',prison:'amb_prison',concrete:'amb_interior'};
const FLOOR={bar:'wood',hotel:'carpet',casino:'carpet',church:'tile',hospital:'tile',clinic:'tile',office:'carpet',police:'tile',market:'tile',shop:'wood',bakery:'tile',launderette:'tile',barber:'tile',warehouse:'concrete',garage:'concrete',gym:'wood',flat:'wood',safehouse:'wood',hideout:'wood',marble:'tile',lab:'tile',metro:'tile',industrial:'metal',prison:'concrete',concrete:'concrete'};

export function initAudio(){const C=window.AudioContext||window.webkitAudioContext,A={ok:false,loops:new Set(),stats:{},missing:{},env:'open',want:null};let ctx,master,world,worldLP,sfx,mus,amb,vox,ui,duckM,duckA,duckS,outside,outLP,outG,send,pre;const live=new Set();let muted=false;
  const now=()=>ctx.currentTime,ramp=(p,v,t=.06)=>p.setTargetAtTime(v,now(),t);
  A.start=async()=>{if(ctx){if(ctx.state!=='running')ctx.resume?.().catch(()=>{});return A.go}ctx=new C({latencyHint:'interactive'});A.ctx=ctx;const g=(to,v=1)=>{const n=ctx.createGain();n.gain.value=v;if(to)n.connect(to);return n};
    const lim=ctx.createDynamicsCompressor();lim.threshold.value=-8;lim.knee.value=6;lim.ratio.value=14;lim.attack.value=.002;lim.release.value=.16;lim.connect(ctx.destination);master=g(lim);
    worldLP=ctx.createBiquadFilter();worldLP.type='lowpass';worldLP.frequency.value=20000;worldLP.Q.value=.3;worldLP.connect(master);world=g(worldLP);
    duckS=g(world);duckA=g(world);duckM=g(master);sfx=g(duckS);amb=g(duckA);mus=g(duckM);ui=g(master);vox=g(master);outLP=ctx.createBiquadFilter();outLP.type='lowpass';outLP.frequency.value=20000;outG=g(amb);outLP.connect(outG);outside=g(outLP);send=g(null);
    pre=[0,1].map(()=>{const c=ctx.createConvolver(),i=g(c,0),o=g(sfx,0);c.connect(o);send.connect(i);return{c,i,o,k:''}});A.bus={sfx,mus,amb,vox,ui,world,send,out:outside,end:lim};A.vol();
    A.go=(async()=>{try{SOUNDS=(await import('../../data/audio.js')).SOUNDS;for(const k in SOUNDS){const s=SOUNDS[k];s.id=k;s.pri=priOf(k);s.last=-1;s.t=-9}}catch(e){console.warn('no sound list',e)}A.ok=true;setEnv('open',true);Object.keys(ROOM).forEach((k,i)=>setTimeout(()=>impulse(k),700+i*260));setTimeout(()=>A.preload(CORE),1500)})();if(!A.vis){A.vis=1;document.addEventListener('visibilitychange',()=>{if(document.hidden)ctx.suspend?.();else ctx.resume?.()})}return A.go};
  const CORE=['ui_click','step_snow','step_snow_run','step_wood','cloth','door_open','door_close','punch','melee_swing','grunt_hurt','impact_flesh','impact_concrete','bullet_whiz','shot_pistol','shell_drop','radio_on','car_door','engine_idle','coat','explosion','explosion_distant'];
  const S01=k=>clamp(G.settings[k]??1,0,1);
  A.vol=()=>{if(!ctx)return;const q=v=>v*v;ramp(master.gain,q(S01('volume'))*1.25,.03);ramp(mus.gain,q(G.settings.music??.5)*2.3,.05);ramp(sfx.gain,q(S01('sfx')),.03);ramp(ui.gain,q(S01('sfx'))*.8,.03);ramp(amb.gain,q(S01('amb'))*.9,.05);ramp(vox.gain,q(S01('voices'))*1.05,.03)};
  // ---- buffers: decoded on demand off the main thread, long unused ones are let go ----
  const buf=new Map();let mem=0;const CAP=120e6;
  const load=f=>{let e=buf.get(f);if(e){e.t=performance.now();return e}e={b:null,t:performance.now(),n:0};buf.set(f,e);e.p=bytes(f.includes('/')?f:'assets/audio/'+f).then(b=>ctx.decodeAudioData(b)).then(b=>{e.b=b;e.n=b.length*b.numberOfChannels*4;mem+=e.n;if(mem>CAP)trim();return b}).catch(()=>{A.missing[f]=(A.missing[f]||0)+1;return null});return e};
  const trim=()=>{const used=new Set([...live].map(h=>h.f)),l=[...buf].filter(([f,e])=>e.b&&!used.has(f)&&performance.now()-e.t>15e3).sort((a,b)=>a[1].t-b[1].t);for(const[f,e]of l){if(mem<CAP*.7)break;buf.delete(f);mem-=e.n}};
  A.mem=()=>mem;
  // a few files at a time, so a warm-up never floods the network or the decoder
  let queue=[],busy=0;const pump=()=>{while(busy<2&&queue.length){const f=queue.shift();if(buf.has(f))continue;busy++;load(f).p.finally(()=>{busy--;setTimeout(pump,30)})}};
  A.preload=ids=>{for(const i of ids)for(const f of SOUNDS[i]?.files||[])queue.push(f);if(ctx)pump()};
  A.has=id=>!!SOUNDS[id];
  // ---- choosing a take: never the same one twice running ----
  const take=s=>{const n=s.files.length;if(n<2)return 0;let k=Math.random()*(s.last<0?n:n-1)|0;if(s.last>=0&&k>=s.last)k++;return s.last=k};
  // ---- what the caller means depends on where it happens ----
  const V0={x:0,y:0,z:0};let water=null;import('../world/water.js').then(m=>water=m).catch(()=>{});
  A.surface=p=>{const I=G.inside||G.roomAt?.(p.x,p.z,p.y);if(I){const h=G.phys?.ray({x:p.x,y:p.y+.4,z:p.z},DOWN,.9),m=h?.data?.mat;if(m==='metal'||m==='wood')return m;return FLOOR[I.door?.tpl]||FLOOR[I.id==='hideout'?'flat':I.theme]||'concrete'}
    if(water?.onIce?.(p.x,p.z)&&p.y<-.6)return'ice';if(p.z>429&&p.y>-1.5)return'wood';if(p.y<-1.2&&p.z>L.SEA-1)return'water';if(p.y>7)return'snow';const D=L.district(p.x,p.z);if(D==='Outskirts')return L.roadNear(p.x,p.z)[0]<6?'packed':'deep';const u=((p.x-L.O)%L.PITCH+L.PITCH)%L.PITCH,v=((p.z-L.O)%L.PITCH+L.PITCH)%L.PITCH,r=L.ROAD/2;if(u<r||u>L.PITCH-r||v<r||v>L.PITCH-r)return'packed';const w=r+L.WALK+1;return u<w||u>L.PITCH-w||v<w||v>L.PITCH-w?'snow':'deep'};
  const DOWN={x:0,y:-1,z:0},SURF={snow:'step_snow',packed:'step_snow_run',deep:'step_snow_deep',ice:'step_ice',wood:'step_wood',tile:'step_tile',carpet:'step_carpet',concrete:'step_concrete',metal:'step_metal',water:'step_water'};
  const mine=p=>{const P=G.player?.ch?.pos;return P&&p&&Math.abs(p.x-P.x)<.25&&Math.abs(p.z-P.z)<.25};
  const first=(...l)=>{for(const i of l)if(SOUNDS[i])return i;return l[l.length-1]};
  const FALL={snow:'fall_snow',packed:'fall_snow',deep:'fall_snow',metal:'fall_metal',water:'plunge'};
  const ALIAS={ice_break:'ice_crack',splash_big:'plunge',grunt_effort:'struggle',monitor:'monitor_beep',flatline:'monitor_flat',engine_load:'engine_rev',splash:'impact_water',splash_small:'step_water'};
  const HOLD={car_horn:'horn_hold',bubbles:'bubbles_loop'};
  function meant(id,o){const p=o.pos;if(!SOUNDS[id]&&ALIAS[id])id=ALIAS[id];
    if(id.startsWith('step_')&&!o.raw){if(!p)return id;const P=G.player,me=mine(p);if(me&&P.swim)return first('swim',id);const k=A.surface(p);if(me){const v=P.ch.vel?Math.hypot(P.ch.vel.x,P.ch.vel.z):2;A.stepT=v;foley(v,P);if(P.shoes===false&&k!=='water'){if(/snow|packed|deep|ice/.test(k)){o.vol=(o.vol??1)*.8;o.rate=1.12;return SURF[k]}return first('step_bare',SURF[k])}}return first(SURF[k],id)}
    if(id==='body_fall'&&p)return first(FALL[A.surface(p)]||id,id);
    if(id==='glass_break'){const v=o.vol??1;return v>.9&&Math.random()<.45?first('glass_big',id):v<.5?first('glass_small',id):id}
    if(id==='impact_concrete'&&p){const k=A.surface(p);return k==='water'?first('impact_water',id):k==='wood'||k==='carpet'?first('impact_wood',id):id}
    if(o.loop&&HOLD[id])return first(HOLD[id],id);if(id==='gore_squelch'&&Math.random()<.4)return first('blood_spat',id);if(id==='bone_crunch'&&Math.random()<.5)return first('bone_snap',id);
    if(id==='shell_drop'&&G.player?.cur?.def?.id==='shotgun')return first('shell_shot',id);
    if(id==='car_crash'){const v=o.vol??1;if(v<.42){o.vol=.5+v;return first('crash_light',id)}if(v>.75)return first(Math.random()<.65?'crash_heavy':'car_crash',id)}
    if(id==='tyre_skid'&&!G.inside&&L.district((p||G.focus||V0).x,(p||G.focus||V0).z))return first('skid_snow',id);
    if(id==='melee_hit')return first('punch',id);
    if(id==='shot_lmg'&&G.inside)return id;return id}
  // cloth and kit that move with the player's steps
  let fk=0;const foley=(v,P)=>{fk++;const sneak=P.crouching;if(fk%2&&!sneak)A.play('coat',{vol:v>5?.55:.28,rate:v>5?1.12:1});if(v>4.5&&(P.cur||fk%3===0))A.play('gear',{vol:P.cur?.4:.16})};
  // ---- play ----
  const MAXV=36;const same=new Map();
  A.play=(id0,o0={})=>{const o={...o0},id=meant(id0,o),s=SOUNDS[id];A.stats[id]=(A.stats[id]||0)+1;if(!s){A.missing[id]=(A.missing[id]||0)+1;return null}if(!A.ok||!ctx)return null;
    const loop=!!o.loop,pos=o.pos&&Number.isFinite(o.pos.x)?o.pos:null,ref=o.ref||s.ref||6,L0=G.camera?.position;let d=0;if(pos&&L0){d=Math.hypot(L0.x-pos.x,L0.y-pos.y,L0.z-pos.z);if(!loop&&d>ref*40)return null}
    const t=now();if(!loop){if(t-s.t<(s.gap??.018)&&s.pri<9)return null;const n=same.get(id)||0;if(n>=(s.max||(s.pri>4?6:s.pri>1?5:3)))return null;const q=s.pri*10+(o.vol??1)*(s.vol??1)*10*Math.min(1,ref/Math.max(d,1));if(live.size>=MAXV){let w=null;for(const h of live)if(!h.loop&&!h.kill&&(!w||h.q<w.q))w=h;if(!w||w.q>q)return null;w.stop(.03)}s.t=t;o.q=q}
    const k=take(s),e=load(s.files[k]),h=make(id,s,o,loop,pos,ref,d,s.files[k],k);if(loop)A.loops.add(h);if(e.b)h.go(e.b);else{const t0=performance.now();e.p.then(b=>{if(!b||h.dead)return h.free();if(!loop&&s.pri<9&&performance.now()-t0>(s.pri>5?1600:450)/* a bang that comes late is better than none */)return h.free();h.go(b)})}return h};
  function make(id,s,o,loop,pos,ref,d,f,k){const h={id,f,loop,q:o.q||0,s,ref,vol:o.vol??1,rate:o.rate??1,pos:pos?{x:pos.x,y:pos.y,z:pos.z}:null,occ:1,dop:1,d,dead:false};
    h.free=()=>{if(h.gone)return;h.gone=h.dead=true;live.delete(h);A.loops.delete(h);if(h.on&&!loop)same.set(id,(same.get(id)||1)-1);try{h.gain?.disconnect();h.lp?.disconnect();h.pan?.disconnect();h.sg?.disconnect()}catch{}};
    h.stop=(fade=.14)=>{if(h.dead)return;h.dead=true;A.loops.delete(h);if(!h.src)return h.free();h.kill=true;try{h.gain.gain.cancelScheduledValues(now());ramp(h.gain.gain,0,fade/3);h.src.stop(now()+fade+.05)}catch{h.free()}};
    h.set=p=>{if(p.vol!=null){h.vol=p.vol;if(h.gain)ramp(h.gain.gain,h.level(),p.fade?p.fade/3:.06)}if(p.rate!=null&&Number.isFinite(p.rate)){h.rate=p.rate;h.src&&ramp(h.src.playbackRate,h.rate*h.dop,.05)}if(p.pos&&h.pos){h.pos.x=p.pos.x;h.pos.y=p.pos.y;h.pos.z=p.pos.z;put(h)}};
    h.level=()=>h.vol*(s.vol??1)*(h.pos?.35+.65*h.occ:1);
    h.go=b=>{if(h.dead)return h.free();const src=h.src=ctx.createBufferSource();src.buffer=b;src.loop=!!loop;const sg=loop&&s.seg?.[k];if(sg){src.loopStart=sg[0];src.loopEnd=Math.min(sg[1],b.duration)}
      const pv=s.pv??.05;if(!loop){h.rate*=1-pv+Math.random()*pv*2;h.vol*=.86+Math.random()*.22}if(!Number.isFinite(h.rate)){A.bad=(A.bad||0)+1;h.rate=1}if(!Number.isFinite(h.vol))h.vol=.7;src.playbackRate.value=h.rate;const g=h.gain=ctx.createGain();src.connect(g);let out=g;
      const bus=o.bus==='amb'?amb:o.bus==='out'?outside:o.bus==='music'?mus:o.bus==='voice'?vox:/^(ui_|cash$|sting_|radio_o|phone_r)/.test(id)&&!h.pos?(id.startsWith('sting_')?mus:ui):sfx;
      if(h.pos){h.occ=s.pri>1?wall(h):.8;const f=h.lp=ctx.createBiquadFilter();f.type='lowpass';f.Q.value=.2;f.frequency.value=tone(h);g.connect(f);const p=h.pan=ctx.createPanner();p.panningModel='equalpower';p.distanceModel='inverse';p.refDistance=h.ref;p.rolloffFactor=1.25;p.maxDistance=900;f.connect(p);out=p;put(h)}
      out.connect(bus);if(bus===sfx&&!s.dry){const w=h.sg=ctx.createGain();w.gain.value=h.pos?.5+Math.min(.9,h.d/40):.5;out.connect(w);w.connect(send)}
      const lv=h.level(),T=now()+(o.delay||0);if(loop){g.gain.value=0;g.gain.setTargetAtTime(lv,T,(o.fade??.3)/3)}else g.gain.value=lv;live.add(h);h.on=true;if(!loop)same.set(id,(same.get(id)||0)+1);if(!loop&&s.loop)g.gain.setTargetAtTime(0,T+Math.max(.05,b.duration/h.rate-.4),.1);src.onended=h.free;src.start(T,sg?(o.at??sg[0]):o.at||0)};return h}
  const put=h=>{const q=h.pan,p=h.pos;if(!q)return;if(q.positionX){q.positionX.value=p.x;q.positionY.value=p.y;q.positionZ.value=p.z}else q.setPosition(p.x,p.y,p.z)};
  // ---- walls: one short ray. 1 = in the open, 0 = behind something solid ----
  let rays=0;const D0={x:0,y:0,z:0};const wall=h=>{const c=G.camera?.position,P=G.phys;if(!c||!P||rays>5)return h.occ;const p=h.pos,dx=p.x-c.x,dy=p.y+.4-c.y,dz=p.z-c.z,d=h.d=Math.hypot(dx,dy,dz);if(d<1.6)return 1;if(d>130)return .7;rays++;D0.x=dx/d;D0.y=dy/d;D0.z=dz/d;try{const r=P.ray(c,D0,d-.7,1);return r?Math.max(.12,.42-d*.002):1}catch{return 1}};
  const tone=h=>{const air=19000*Math.exp(-h.d/(G.weather?.kind==='blizzard'?70:150))+500;return clamp(air*(h.occ>=1?1:.04+.1*h.occ+(h.occ>.6?.5:0)),320,19000)};A.wall=p=>wall({pos:p,occ:1});
  // ---- places ----
  const ir={};const impulse=k=>{if(ir[k])return ir[k];const R=ROOM[k],sr=ctx.sampleRate,n=sr*R.t|0,b=ctx.createBuffer(2,n,sr);for(let c=0;c<2;c++){const d=b.getChannelData(c);let y=0;const late=R.late??.7;for(let i=0;i<n;i++){const q=i/n,a=R.lp*(1-q*.75);y+=(Math.random()*2-1-y)*a;d[i]=y*Math.exp(-q*R.d*1.6)*late*.12*Math.min(1,i/(sr*.012))}for(const[t,g]of R.e){const i=(t*(1+(c?.07:-.03)))*sr|0;for(let j=0;j<70;j++)if(i+j<n)d[i+j]+=(Math.random()*.9+.1)*g*.32*Math.exp(-j/18)*(c?.9:1)}}return ir[k]=b};
  let cur=0;function setEnv(k,quick){if(!ROOM[k]||A.env===k&&!quick)return;A.env=k;const a=pre[cur],b=pre[cur^=1];b.c.normalize=false;b.c.buffer=impulse(k);b.k=k;const T=quick?.02:.35;ramp(b.i.gain,1,T);ramp(b.o.gain,ROOM[k].wet*5.5,T);ramp(a.i.gain,0,T);ramp(a.o.gain,0,T*1.6)}
  const fan=new Float32Array(9).fill(40);let fi=0;const feel=()=>{const c=G.camera?.position,I=G.inside||G.room;if(!c||!G.phys)return;if(I){const t=I.door?.tpl,th=I.theme;if(I.open)return setEnv('open');return setEnv(th==='metro'?'tunnel':t==='church'||th==='marble'||t==='casino'?'hall':/warehouse|garage|gym|police/.test(t)||/concrete|prison|industrial/.test(th)?'concrete':/hospital|clinic|launderette|bakery/.test(t)||th==='lab'?'tile':'small')}
    // one ray a call: eight round, one up
    const i=fi=(fi+1)%9,a=i*Math.PI/4,d=i===8?{x:0,y:1,z:0}:{x:Math.sin(a),y:.02,z:Math.cos(a)};let h=null;try{h=G.phys.ray({x:c.x,y:c.y+.3,z:c.z},d,40,1)}catch{}fan[i]=h?h.t:40;let m=0,n=0;for(let k=0;k<8;k++){m+=fan[k];if(fan[k]<22)n++}m/=8;setEnv(fan[8]<30?'tunnel':n>=6&&m<16?'court':n>=3||m<26?'street':'open')};
  // ---- held sounds by key ----
  const slot={};const hold=(key,id,vol,o)=>{const c=slot[key];if(id&&!SOUNDS[id])id=null;if(c?.id===id){if(c.h&&Math.abs(c.vol-vol)>.015){c.vol=vol;c.h.set({vol,fade:o?.fade||1.2})}return c?.h}c?.h?.stop(o?.fade||1.6);slot[key]={id,vol,h:id?A.play(id,{loop:true,vol,fade:o?.fade||1.6,...o}):null};return slot[key].h};
  // keys a, w, z and music are run by the director below; everything else is the caller's
  A.bed=(key,id,vol=1,bus='amb')=>{if(key==='a'||key==='w'||key==='z')return;if(key==='music'){A.hint=id;return}hold(key,id,vol,{bus})};A.room=()=>{};
  // ---- guns: near and far takes, and the place answering ----
  A.shot=(id,pos)=>{const c=G.camera?.position,d=c?Math.hypot(c.x-pos.x,c.y-pos.y,c.z-pos.z):0,far=id+'_far',late=Math.min(1.1,d/340);if(d>60&&SOUNDS[far])A.play(far,{pos,vol:.95,delay:late});else if(d>90&&SOUNDS.shot_distant)A.play('shot_distant',{pos,vol:.9,delay:late});else{A.play(id,{pos,delay:d>15?late:0});if(id!=='shot_suppressed'){const T=A.env==='open'?'tail_open':A.env==='street'||A.env==='court'?'tail_street':'tail_room';if(now2()-tailT>.11){tailT=now2();A.play(T,{pos,vol:d<8?.8:.55,delay:.012+late})}}}};
  let tailT=0;const now2=()=>performance.now()/1000;
  // ---- ducking under speech, muffling, sudden deafness ----
  let dk=0,deaf=0;A.duck=v=>{dk=clamp(v,0,1)};A.deafen=(s=1.5)=>{deaf=Math.max(deaf,s)};
  A.listener=(p,f)=>{if(!ctx)return;const l=ctx.listener;if(l.positionX){l.positionX.value=p.x;l.positionY.value=p.y;l.positionZ.value=p.z;l.forwardX.value=f.x;l.forwardY.value=f.y;l.forwardZ.value=f.z;l.upX.value=0;l.upY.value=1;l.upZ.value=0}else{l.setPosition(p.x,p.y,p.z);l.setOrientation(f.x,f.y,f.z,0,1,0)}try{A.update(p)}catch(e){if(!A.err){A.err=e;console.error('audio',e)}}};
  // ==== every frame ====
  let last=0,tE=0,tA=0,tM=0,tN=0,it=null,lpv=0;
  let sense=0,hb=[0,0];
  A.update=c=>{const T=now2(),dt=Math.min(.1,T-last);last=T;rays=0;sense=clamp(G.sense?.k||0,0,1);
    // the slow moment: the world goes dull and two hearts beat, never quite together
    if(A.ok&&sense>.15&&!G.paused&&!G.sense.thuds/* js/combat/sense.js beats in step with its own slow motion */){for(let i=0;i<2;i++)if((hb[i]-=dt)<0){hb[i]=i?1.13:.94;A.play('heartbeat',{vol:(i?.55:.9)*sense,rate:i?.86:1,bus:'voice'})}}else hb=[0,.41];
    G.voice?.update?.(dt);if(!A.ok)return;
    // walls and doppler for held sounds, two of them a frame
    let n=0;const tot=A.loops.size;if(tot){if(!it)it=A.loops.values();while(n<3){const r=it.next();if(r.done){it=null;break}n++;const h=r.value;if(!h.pos||!h.src)continue;const o=wall(h);h.occ+=(o-h.occ)*.6;ramp(h.lp.frequency,tone(h),.12);ramp(h.gain.gain,h.level(),.12)}
      for(const h of A.loops){if(!h.pos||!h.src)continue;const d=Math.hypot(h.pos.x-c.x,h.pos.y-c.y,h.pos.z-c.z);if(h.ld!==undefined&&dt>.001&&h.ref>5){const v=clamp((d-h.ld)/dt,-60,60);h.vr=(h.vr||0)+(v-(h.vr||0))*Math.min(1,dt*5);const k=343/(343+h.vr);if(Math.abs(k-h.dop)>.004){h.dop=k;ramp(h.src.playbackRate,h.rate*k,.05)}}h.ld=h.d=d;
        // too far to hear: take it off the graph, bring it back when close
        const quiet=d>h.ref*(h.off?16:18);if(quiet!==!!h.off){h.off=quiet;if(quiet)h.gain.disconnect();else h.gain.connect(h.lp)}}}
    const P=G.player,sub=under(c,P),stopd=G.started&&G.paused&&!G.ui?.modal===false;if(deaf>0)deaf-=dt;const lp=sense>.05?Math.min(sub?480:20000,600+(1-sense)*9000):sub?480:deaf>0?700+Math.max(0,1.2-deaf)*2500:P&&!P.dead&&P.hp<18&&G.started?3200:stopd?1500:20000;if(Math.abs(lp-lpv)>40){lpv=lp;ramp(worldLP.frequency,lp,sub?.05:.25)}
    if(sub!==!!A.sub){A.sub=sub;hold('under',sub?'underwater':null,.8,{bus:'music',fade:.4});const w=T-(A.subT??-99);A.subT=T;if(G.started&&w>(sub?3:2.5))A.play(sub?'bubbles':'gasp',{vol:sub?.8:P?.hp>0?.55:0})}
    A.dk=(A.dk||0)+(dk-(A.dk||0))*Math.min(1,dt*(dk>(A.dk||0)?9:2.4));if(Math.abs(A.dk-(A.dl||0))>.01){A.dl=A.dk;duckM.gain.value=1-.5*A.dk;duckA.gain.value=1-.42*A.dk;duckS.gain.value=1-.25*A.dk}
    if((tE-=dt)<0){tE=.09;feel()}if((tA-=dt)<0){tA=.4;ambience(c)}if((tM-=dt)<0){tM=.35;score()}if((tN-=dt)<0){tN=.25;body(P)}if(G.started&&!G.paused)inside(dt,c);events(dt,c);queue.length&&!busy&&pump();if(tot>0&&mem>CAP)trim()};
  const under=(c,P)=>{if(G.inside||!G.started)return false;if(c.z<L.SEA-1&&!(water?.onIce?.(c.x,c.z)&&c.y<-1.35))return false;const w=water?.waterAt?.(c.x,c.z);return!!w&&c.y<w.y-.05};
  // ==== the player's own body ====
  let brT=0,swT=0,was=false,run=0;function body(P){if(!P?.ch||!G.started||P.dead){hold('heart',null);hold('breath',null);return}const v=P.ch.vel?Math.hypot(P.ch.vel.x,P.ch.vel.z):0,low=P.hp<(P.maxHp||100)*.3;run=clamp(run+(v>4.8&&!P.vehicle?.25:-.4),0,14);hold('heart',low?'heartbeat':null,low?.35+.5*(1-P.hp/((P.maxHp||100)*.3)):0,{bus:'music',fade:.8});hold('breath',run>6||low?'breath_run':null,low?.4:clamp((run-6)/8,0,1)*.4,{fade:1.5});
    if(P.swim&&!was)A.play('plunge',{vol:.9,raw:1});if(!P.swim&&was)A.play('step_water',{vol:.8,raw:1});was=!!P.swim;if(P.swim){if((swT-=.25)<0){swT=v>.4?.95:2.4;A.play('swim',{vol:v>.4?.6:.3})}}}
  // ==== the city ====
  const crowdN=c=>{let n=0,near=0;for(const q of G.npcs){if(q.dead||q.jay||q.vehicle)continue;const p=q.ch?.pos;if(!p)continue;const d=Math.abs(p.x-c.x)+Math.abs(p.z-c.z);if(d<40)n++;if(d<16)near++}A.near=near;return n};
  function ambience(c){const I=G.inside||G.room,W=G.weather,cw=W?.cur;if(!cw)return;const day=W.day??1,Z=L.district(c.x,c.z),out=!I,street=!I||!!I.door,car=!!G.player?.vehicle&&out,hi=out?clamp((c.y-9)/28,0,1):0,g=cw.gust;
    // the street is still there behind a door or a windscreen, only duller
    /* a shop has one pane between him and the street, and none while its door stands open */const og=I?.street?Math.min(1,Math.abs(I.a||0)+(I.broken?.6:0)):0,f=I?(I.street?700+og*2600:I.door?420:200):car?2600:20000,k=I?(I.street?.36+og*.3:I.door?.3:0):car?.6:1;if(f!==A.of||k!==A.ok2){A.of=f;A.ok2=k;ramp(outLP.frequency,f,.25);ramp(outG.gain,k,.3)}
    const cx=I?.door?I.door.x:c.x,cz=I?.door?I.door.z:c.z,ZZ=I?.door?L.district(cx,cz):Z,snow=W.kind==='blizzard'?.45:W.kind==='fog'?.7:1;
    const base=street?(day>.35?'amb_city_day':'amb_city_night'):null,bv={Outskirts:.08,Harbour:.35,Foundry:.55,Research:.35,Northgate:.55,'Old Town':.7,Centre:.95}[ZZ]??.6;
    hold('base',base,bv*snow*(1-hi*.45),{bus:'out',fade:4});hold('wind',street?(g>2.2?'amb_blizzard':'amb_wind'):null,clamp(.12+g*.24+hi*.25+(ZZ==='Outskirts'||ZZ==='Harbour'?.12:0),0,1),{bus:'out',fade:3});
    hold('high',out&&(hi>.05||g>2.6)?'wind_high':null,Math.max(hi*.8,g>2.6?.4:0),{bus:'out',fade:3});hold('gap',I?.door&&g>.7?'wind_whistle':null,clamp((g-.5)*.22,0,.5),{bus:'amb',fade:4});
    const sea=out?clamp(1-Math.max(0,L.SEA-10-c.z)/70,0,1):0;hold('feat',!street?null:ZZ==='Harbour'?'amb_harbour':ZZ==='Outskirts'?'amb_forest':ZZ==='Foundry'?'amb_factory':ZZ==='Northgate'&&day<=.35?'amb_night':null,ZZ==='Foundry'?(day>.2?.34:.16):ZZ==='Outskirts'?.6:.5,{bus:'out',fade:4});hold('lap',sea>.05?'water_lap':null,sea*.6,{bus:'out',fade:2});
    const n=out?crowdN(c):0,cv=clamp((n-4)/14,0,1)*(W.kind==='blizzard'?.3:.8);hold('crowd',cv>.03?'crowd_out':null,cv,{bus:'out',fade:3});
    const tone=I?.open?null:I?first(TPL[I.door?.tpl]||(I.id==='hideout'?'amb_flat':THM[I.theme]),'amb_interior'):null,shut=I?.dark;hold('room',shut&&/bar|office|casino|shop/.test(tone)?'amb_interior':tone,.7,{bus:'amb',fade:1.2});hold('clock',I&&(tone==='amb_flat'||shut)?'clock':null,.12,{bus:'amb',fade:2});
    emitters(c,day)}
  // ---- things that hum, clank and burn at fixed places ----
  const EM=[];A.emit=(pos,id,o={})=>{const e={x:pos.x,y:pos.y,z:pos.z,id,vol:o.vol??1,ref:o.ref,r:o.r||60,on:o.on,h:null};EM.push(e);return{stop(){e.gone=true;e.h?.stop(.5);const i=EM.indexOf(e);if(i>=0)EM.splice(i,1)},set(p){Object.assign(e,p)}}};
  let made=false;const spots=()=>{made=true;const p=L.POI,at=(k,id,vol,ref,r,on,y=2.5)=>{const q=p[k];if(q)EM.push({x:q.x,y:(q.y||0)+y,z:q.z,id,vol,ref,r,on,h:null})},D=d=>d>.3,N=d=>d<=.3;
    at('foundry','amb_factory',.8,9,110);at('cannery','vent',.5,5,50);for(const k of['substation1','substation2','substation3','substation4'])at(k,'transformer',.8,4,45,()=>!G.power?.off?.(L.POI[k].x,L.POI[k].z));for(const k of['radio1','radio2','radio3','airfield','quarry'])at(k,'generator',.6,5,70);for(const k of['ship','ferry','barracks'])at(k,'generator',.5,6,80);for(const k of['metro_c','metro_n','pumping_station','greenhouse','lab_back'])at(k,'vent',.7,3.5,40,null,.5);
    at('market','amb_market',.9,7,80,D);at('fishmarket','amb_market',.6,6,70,D);at('bar','crowd_in',.5,3,34,N,1.5);at('casino','amb_casino',.45,4,40,N,2);at('garage','radio_music',.5,2.5,34);at('cabin','radio_music',.35,2,20);for(const k of['pier','ferry','crane_dock','ship'])at(k,'rope_clank',.6,6,70,null,6);for(const k of['hq','embassy','court','plaza','police_hq'])at(k,'flag',.7,4,45,null,8);at('scrapyard','scrape',0,1,1)};
  const signs=[];let sgT=0;function emitters(c,day){if(!made&&G.started&&L.POI.bar)spots();const S=[];if(!G.inside)for(const e of EM){const d=Math.hypot(e.x-c.x,e.z-c.z);e.d=d;if(d<e.r*(e.h?1.15:1)&&(!e.on||e.on(day))&&e.vol>0&&!(/^(transformer|vent|amb_factory|crowd_in|amb_casino|radio_music)$/.test(e.id)&&G.power?.off(e.x,e.z)))S.push(e);else if(e.h){e.h.stop(1);e.h=null}}else for(const e of EM)if(e.h){e.h.stop(.4);e.h=null}
    S.sort((a,b)=>a.d/a.r-b.d/b.r);for(let i=0;i<S.length;i++){const e=S[i];if(i<5){if(!e.h||e.h.gone)e.h=A.play(e.id,{loop:true,pos:e,vol:e.vol,ref:e.ref,fade:1.5})}else if(e.h){e.h.stop(1);e.h=null}}
    // lit shop signs buzz after dark
    if((sgT-=.4)<0){sgT=1.6;let b=null,bd=15;if(!G.inside&&day<.35&&G.started)for(const q of L.BUILDINGS){if(!q.shop)continue;const s=q.side??0,x=q.x+(s===2?q.w/2:s===3?-q.w/2:0),z=q.z+(s===0?q.d/2:s===1?-q.d/2:0),d=Math.hypot(x-c.x,z-c.z);if(d<bd&&!G.power?.off(x,z)){bd=d;b=[x,z]}}const k=b?b.join():'';if(k!==signs.k){signs.k=k;signs.h?.stop(.6);signs.h=b?A.play('neon',{loop:true,pos:{x:b[0],y:3.2,z:b[1]},vol:.55,ref:1.2,fade:.6}):null}}}
  // ---- things that happen now and then. [id, every min..max seconds, metres away min..max, height, when, volume] ----
  const E=()=>{const W=G.weather;return{day:W.day??1,k:W.kind,Z:G.zone,hr:W.hour,g:W.cur?.gust||0}};
  const EV=[['gull',5,16,12,60,16,e=>e.day>.2&&e.k!=='blizzard'&&(e.Z==='Harbour'||Math.random()<.12),.8],['crow',12,40,15,55,12,e=>e.day>.15&&e.k!=='blizzard'&&e.Z!=='Harbour',.7],['dog_far',25,80,60,130,1,e=>e.day<.5||/Outsk|North/.test(e.Z),.9],['dog_bark',50,140,35,70,1,e=>/Outsk|North|Foundry/.test(e.Z),.6],['tram_bell',24,60,40,120,2,e=>/Town|Centre|North/.test(e.Z)&&e.hr>5&&e.hr<23.5,.8],['tram_pass',55,120,60,120,1,e=>/Town|Centre/.test(e.Z)&&e.hr>5&&e.hr<23.5,.7],
    ['train_far',70,170,180,330,6,e=>/Found|North|Outsk|Harb/.test(e.Z)||e.day<.3,1],['train_pass',120,260,120,200,3,e=>e.Z==='Foundry',.8],['ship_horn',80,190,150,420,8,e=>e.Z!=='Outskirts',1],['snow_slide',25,75,9,32,9,e=>e.k!=='clear'||e.day>.5,.8],['ice_crack',18,55,18,60,-1,e=>e.Z==='Harbour'||Math.abs(G.camera.position.x+84)<70,.9],['siren_far',90,220,180,380,4,e=>e.Z!=='Outskirts',.9],['rope_clank1',12,40,20,50,8,e=>e.Z==='Harbour'&&e.g>.3,.6],['car_alarm1',200,420,70,140,1,e=>/Centre|North/.test(e.Z),.35],['car_horn',30,90,60,140,1,e=>e.day>.3&&/Centre|Town/.test(e.Z),.5],['wings',35,110,6,20,5,e=>e.day>.3&&e.k!=='blizzard',.55],['heli_far1',150,330,180,300,60,e=>e.Z!=='Outskirts'&&(G.heat?.lvl||0)>1||Math.random()<.25,.7],['cough',5,17,0,0,0,e=>A.near>0,.7]];
  const next=EV.map(e=>rand(2,e[1]+6));let bell=-1,strikes=0,bT=0;
  function events(dt,c){if(!G.started||G.paused||!G.weather)return;const e=E();
    // the church counts the hours, every third one
    if(!G.inside&&bell<0)bell=e.hr;const h=Math.floor(e.hr);if(h!==Math.floor(bell)){if(h%3===0&&h>=6)strikes=(h+11)%12+1;}bell=e.hr;if(strikes>0&&(bT-=dt)<0){bT=2.1;strikes--;const p=L.POI.church;if(p&&!G.inside)A.play('bell_church',{pos:{x:p.x,y:26,z:p.z-10},vol:1})}
    if(G.inside){if(G.inside.door&&(next[0]-=dt*.25)<0){next[0]=rand(5,16)}if(/prison|metro|industrial|concrete/.test(G.inside.theme)&&(A.dg=(A.dg??rand(12,30))-dt)<0){A.dg=rand(18,60);const a=rand(0,6.3);A.play(pick(['door_metal','drip','groan']),{pos:{x:c.x+Math.sin(a)*24,y:c.y,z:c.z+Math.cos(a)*24},vol:.35,rate:.8})}return}
    for(let i=0;i<EV.length;i++){if((next[i]-=dt)>0)continue;const v=EV[i];next[i]=rand(v[1],v[2]);if(v[0]==='cough'){if(e.k&&A.near>0){const l=G.npcs.filter(n=>!n.dead&&!n.jay&&!n.vehicle&&n.d<16&&!G.voice?.busy?.(n)),n=l.length?pick(l):null;if(n)A.play(n.female?'cough_f':'cough_m',{pos:{x:n.ch.pos.x,y:n.ch.pos.y+1.6,z:n.ch.pos.z},vol:.6,rate:.94+(n.no||0)%5*.03})}continue}if(!v[6](e)||!SOUNDS[v[0].replace(/1$/,'')])continue;const a=rand(0,6.283),r=rand(v[3],v[4]),z=v[0]==='ship_horn'?Math.max(460,c.z+r*.5):c.z+Math.cos(a)*r;A.play(v[0].replace(/1$/,''),{pos:{x:v[0]==='ice_crack'&&e.Z!=='Harbour'?-84:c.x+Math.sin(a)*r,y:v[5],z},vol:v[7]})}}
  // ---- what the game announces: wounds, doors, levels ----
  const B=G.bus,later=(ms,f)=>setTimeout(()=>{if(G.started&&!G.paused)f()},ms);if(B){
    B.on('hit',(n,d,z,dead)=>{const p=n?.ch?.pos;if(!p||n.d>40)return;const q={x:p.x,y:p.y+1.2,z:p.z};if(d>18)A.play('blood_spat',{pos:q,vol:clamp(d/90,.25,.8)});if(dead&&(z==='head'||d>70))A.play('bone_snap',{pos:q,vol:.6});if(dead)for(let i=0;i<3;i++)later(1300+i*rand(500,900),()=>n.d<9&&A.play('blood_drip',{pos:{x:p.x,y:p.y+.1,z:p.z},vol:.5}))});
    let sf=-99;B.on('playerDead',()=>{if(now2()-sf>6){sf=now2();setTimeout(()=>A.play('sting_fail',{vol:.75}),500)}});B.on('missionDone',()=>later(900,()=>A.play('sting_complete',{vol:.7})));
    B.on('npcDead',n=>{if(n.d<60&&n.ch)A.play('gear',{pos:n.ch.pos,vol:.5})});B.on('carjack',(v,k)=>{if(k==='smash'&&v?.pos)A.play('glass_small',{pos:v.pos,vol:.9})});
    B.on('challenge',c=>{const p=c?.npc?.ch?.pos;if(p&&c.hot)A.play('gun_draw',{pos:p,vol:.7})})}
  // ---- a room is never quite still: small things behind the next wall. [id, volume] ----
  const RV={amb_office:['type_key','type_bell','drawer','phone_ring','chair_creak','cough_m'],amb_flat:['chair_creak','door_knock','drawer','cough_f','key_turn'],amb_bar:['glass_step','chair_creak','cough_m','tray','glass_step'],amb_shop:['drawer','cough_f','shop_bell'],amb_hospital:['tray','monitor_beep','cough_m','cough_f','drawer','lift_ding'],amb_prison:['key_turn','door_metal','cough_m','groan','lock_buzz','drip'],amb_warehouse:['groan','drip','debris','door_metal'],amb_factory:['press_slam','fall_metal','groan'],amb_church:['chair_creak','cough_m','bell_church'],amb_lab:['monitor_beep','drawer','tray','electric'],amb_casino:['tray','cash','glass_step'],amb_metro:['drip','groan','train_far']};
  let rvT=8,seen=null;const inside=(dt,c)=>{const I=G.inside||G.room;if(I!==seen){const t=I?.door?.tpl;seen=I;rvT=rand(5,12);hold('type',I&&slot.room?.id==='amb_office'&&!I.dark?'typing':null,.16,{bus:'amb',fade:2});hold('tv',/^flat_/.test(t||'')&&!I.dark&&(I.door.seed??0)%2?'tv_far':null,.4,{bus:'amb',fade:2});if(!I?.street&&/shop|bakery|barber|gunsmith|launder/.test(t||''))A.play('shop_bell',{vol:.5})}
    if(!I||G.scenes?.on||(rvT-=dt)>0)return;rvT=rand(9,30);const l=RV[slot.room?.id];if(!l||I.dark&&/office|shop|bar|casino/.test(slot.room.id))return;const a=rand(0,6.283),r=rand(9,18);A.play(pick(l),{pos:{x:c.x+Math.sin(a)*r,y:c.y,z:c.z+Math.cos(a)*r},vol:.3,rate:rand(.92,1.02)})};
  // ==== the score ====
  // sparse on purpose: walking music comes, plays out and leaves long silences
  const MIX={music_menu:.9,music_day:.65,music_night:.65,music_tense:.7,music_question:.75,music_chase:1,music_combat:1,music_sad:.9};let st=null,stT=0,quietT=20,hush=0,forced=null;A.mood=m=>{forced=m;tM=0};A.state=()=>st;
  const LONG={music_day:1,music_night:1};
  function want(){if(!G.started)return'menu';if(forced)return forced;const P=G.player;if(!P||P.dead)return null;const H=G.heat?.lvl||0,I=G.law?.info?.()||{},near=G.npcs.some(n=>n.state==='combat'&&!n.dead&&n.jay&&n.d<70);
    if(G.scenes?.on)return st==='combat'||st==='chase'?null:st;if(G.talk?.on&&(G.talk.stage||I.state==='challenge')||I.state==='challenge')return'question';if(near||I.state==='combat')return P.vehicle||!near&&H>=2?'chase':'combat';if(H>=3)return P.vehicle||A.stepT>4.5?'chase':'tense';if(H>0||/search|enroute|reported/.test(I.state||'')||G.rules?.noAlarm||G.rules?.keepDisguise)return'tense';return'explore'}
  function score(){const T=now2();let w=want();if(w!==st){const up={combat:3,chase:3,question:2,tense:1}[w]||0,dn={combat:9,chase:7,question:2,tense:6}[st]||0;if(up<=({combat:3,chase:3,question:2,tense:1}[st]||0)&&T-stT<dn)w=st;else{const from=st;st=w;stT=T;if(w==='combat'&&from!=='chase'||w==='chase'&&from!=='combat')A.play('sting_alarm',{vol:.7});if(w==='tense'||w==='question')A.preload(['music_combat','music_chase']);if(w==='explore')quietT=from===null||from==='menu'?14:rand(25,55);hush=0}}
    let id=null;if(st==='explore'){quietT-=.35;if(quietT<0){if(!hush){hush=T+(SOUNDS.music_day?.seg?.[0]?.[1]||80)*(G.runner?.m?1.9:.96);A.ex=(G.weather?.day??1)>.35?'music_day':'music_night'}id=A.ex;if(T>hush){hush=0;quietT=rand(50,130);id=null}}}else if(st)id='music_'+({sorrow:'sad',death:'sad'}[st]||st);
    if(id&&!SOUNDS[id])id=null;hold('score',id,id?MIX[id]??.6:0,{bus:'music',fade:/combat|chase/.test(id||'')?.5:id==='music_question'?1.2:4})}
  G.bus?.on('explosion',(p,r)=>{const c=G.camera?.position;if(p&&c&&Math.hypot(p.x-c.x,p.z-c.z)<11){A.deafen(2.2);A.play('ring',{vol:.35})}});
  G.bus?.on('missionDone',()=>{quietT=Math.max(quietT,28);A.mood(null)});
  // recorded cues from other lanes may end with their own sting
  G.audio=A;return A}
