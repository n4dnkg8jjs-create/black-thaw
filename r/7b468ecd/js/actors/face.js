// Faces: blinking, small eye movements, gaze, speech and expression through the morph targets on every head.
// faceOf(ch).say(seconds | ()=>0..1) · .look(vec3 | null) · .mood('calm|angry|afraid|pain|sad|tired|smile|dead', strength) · .hush()
// wearFace(ch,id,on): which human face is pulled on (anders, emil, viktor, josip). The player's follows G.mask by itself.
// vary(ch,seed): hair colour, so two people from one model do not match.
import * as THREE from 'three';
import {G} from '../core/game.js';import {NAMED} from './character.js';import {A,model,inst} from '../core/assets.js';import {clamp,damp} from '../core/util.js';
const N=['blink','jaw','smile','frown','brow_up','brow_down','wide','narrow','ee','oh','look_l','look_r','look_u','look_d','fear','sneer'],I=Object.fromEntries(N.map((n,i)=>[n,i])),K=N.length;
const row=o=>{const a=new Float32Array(K);for(const k in o)a[I[k]]=o[k];return a};
const MOOD={calm:row({}),angry:row({brow_down:.80,frown:.22,sneer:.28,blink:.06}),afraid:row({fear:.85,brow_up:.25,jaw:.10}),pain:row({brow_down:.80,sneer:.50,blink:.48,ee:.55,jaw:.15}),disgust:row({sneer:.75,frown:.3,blink:.1}),sad:row({brow_up:.60,frown:.50,blink:.16}),tired:row({blink:.24,frown:.12}),smile:row({smile:.70,blink:.06}),dead:row({blink:.46,jaw:.30,brow_up:.05})};MOOD.hurt=MOOD.pain;MOOD.fear=MOOD.afraid;MOOD.sneer=MOOD.disgust;
const map=new WeakMap(),list=[],F=new THREE.Vector3(),U=new THREE.Vector3(),L=new THREE.Vector3(),D=new THREE.Vector3(),P=new THREE.Vector3(),rnd=(a,b)=>a+Math.random()*(b-a);
// a resting face is calm and level; people differ by small steady amounts: some stern, some close to a smile. Nobody looks sad unless the mood says so
const REST=[row({}),row({brow_down:.15,narrow:.06}),row({brow_down:.24,narrow:.04}),row({smile:.12}),row({smile:.22}),row({smile:.07,brow_down:.07}),row({brow_up:.06,smile:.09})];
const restOf=id=>/player/.test(id)?REST[5]:/police|officer|trooper|heavy/.test(id)?REST[Math.random()*3|0]:REST[Math.random()*7|0];
const VIS=[I.ee,I.oh,I.wide,I.narrow,I.ee,-1],VJ=[.85,.9,1,.6,1,.45];
const UNDER=new THREE.Color(.95,.26,.27); // his own skin where it shows inside a mask's mouth and lids: warm shadow, not green
class Face{
  constructor(ch){this.ch=ch;this.ms=[];this.ix=[];this.k=[];this.no=Math.random()*60;this.acc=0;this.bD=.15;this.w=new Float32Array(K);this.r=restOf(ch.id||'');this.vj=1;this.mk=1;this.own=null;this.t=0;this.bT=rnd(.5,4);this.bP=-1;this.sT=0;this.sx=this.sy=this.ex=this.ey=0;this.until=0;this.fn=null;this.lv=0;this.yT=0;this.yD=.1;this.yP=0;this.vT=0;this.v=-1;this.va=0;this.tg=null;this.pain=0;this.n=null;this.live=false;this.meet=0;this.alt=null;
    this.list();
    // a second Elias (film scenes, mirror) starts with one face and shoes, whatever the file contains
    if(ch.setMesh&&ch.id==='player'){const h=ch.hidden||{};for(const q of['face_emil','face_viktor','face_josip','feet','mask'])if(!(q in h))ch.setMesh(q,false);if(h.mask===false)ch.setMesh('hair',false)}
    // the head's own forward, up and left, from its rest pose
    const s=ch.meshes.find(m=>m.isSkinnedMesh)?.skeleton,i=s?s.bones.indexOf(ch.b.Head):-1;this.f=new THREE.Vector3(0,0,1);this.u=new THREE.Vector3(0,1,0);this.l=new THREE.Vector3(1,0,0);if(i>=0)for(const v of[this.f,this.u,this.l])v.transformDirection(s.boneInverses[i])}
  list(){this.ms=[];this.ix=[];this.k=[];this.wn=undefined;this.ch.body.traverse(o=>{const d=o.isMesh&&o.morphTargetInfluences&&o.morphTargetDictionary;if(d&&d.blink!==undefined){this.ms.push(o);this.ix.push(N.map(n=>d[n]??-1));this.k.push(/^(mask|face_)/.test(o.name)||/^(mask|face_)/.test(o.parent?.name||'')?1:0)}})}
  /** the detailed head for conversations and film scenes (head_hi_<id>.glb), loaded when first asked for */
  hi(on=true){const ch=this.ch,ex=ch.pk,id=ch.o?.face||ex?.face||ch.id;this.hiT=on?this.t+(on===true?1e9:on):0;if(!(ex?.hi||ch.o?.face||ex?.face)||!!this.want===!!on)return this;this.want=!!on;if(!on){if(this.hm)this.showHi(false);return this}
    if(this.hm){this.showHi(true);return this}if(this.ld)return this;this.ld=true;model('head_hi_'+id).then(m=>{this.ld=false;if(m.scene?.userData.missing||!ch.root.parent||this.hm)return;this.hm=ch.attach(inst('head_hi_'+id,true),{gear:'hi',tone:n=>/hair$/.test(n)?5:/skin/.test(n)?6:0});this.showHi(!!this.want)});return this}
  showHi(on){const ch=this.ch,P=ch.pk.parts,h={head:true};for(const m of this.hm){const n=m.name.replace(/_\d+$/,'');if(P.includes(n))h[n]=true}if(h.hair&&!ch.hidden.hat&&P.includes('hat'))delete h.hair;ch.hi=on?h:null;for(const m of this.hm){const n=m.name.replace(/_\d+$/,''),g=m.userData.gear='hi_'+n;ch.hidden[g]=!on||ch.hidden[n]===true||ch.gone?.[n]===true;m.visible=!ch.isLod&&!ch.hidden[g]}ch.bits();this.list();this.put();this.isHi=on}
  say(x){if(typeof x==='function'){this.fn=x;this.until=this.t+60}else{this.fn=null;this.until=this.t+(x||0)}this.yT=0;return this}
  hush(){this.fn=null;this.until=0;return this}
  look(v){this.tg=v?(this.tv??=new THREE.Vector3()).copy(v):null;this.ch.lookAt?.(v||null);return this}
  mood(m,k=1){this.own=MOOD[m]?m:null;this.mk=k;return this}
  // how far the mouth is open right now: the recorded voice when there is one, otherwise invented syllables
  level(dt){const V=G.voice;this.mo=null;if(this.fn){const l=this.fn();if(this.t>this.until)this.fn=null;return l}const who=(this.spkT>this.t?this.spk:null)||this.n||(this.ch===G.player?.ch?'Elias':null);this.mo=who?V?.mouth?.(who)||null:null;if(who&&V?.busy?.(who)){const l=V.level(who);if(l>.004)this.heard=this.t;if(this.t-(this.heard??-9)<1)return l}
    if(this.t>=this.until&&!(this.n?.mute>G.time))return 0;if((this.yT+=dt)>this.yD){this.yT=0;this.yD=rnd(.09,.2);this.yP=Math.random()<.14?0:rnd(.35,.95)}return this.yP*Math.sin(Math.PI*this.yT/this.yD)}
  // what the situation does to a face: wounds hurt, people who run or crouch are afraid, soldiers in a fight are grim
  read(n){if(!n){const p=G.player;return p?.ch===this.ch?(p.hp<p.maxHp*.35?'pain':p.fireT>0?'angry':'calm'):'calm'}
    if(n.rx?.k==='down'||n.hp<n.maxHp*.45)return'pain';if(n.state==='flee'||n.state==='panic'||n.cower||n.duck||n.fled||n.scaredT>0)return'afraid';return n.state==='combat'?'angry':'calm'}
  tick(dt,near){const w=this.w,ch=this.ch,n=this.n,dead=!!((ch.dead||n?.dead)&&!ch.dying||ch.rd&&(ch.dead||n?.dead));this.t+=dt;const fl=ch.flinch?.x?.[0]||0;if(Math.abs(fl)>.07)this.pain=.8;this.pain-=dt;
    const auto=dead?'dead':this.pain>0?'pain':this.own||(ch.mood!=='calm'&&MOOD[ch.mood]?ch.mood:this.read(n)),M=MOOD[auto],k=dead?1:this.own===auto?this.mk:1;
    const l=dead?0:this.level(dt);this.lv=damp(this.lv,l,26,dt);if((this.vT-=dt)<0){this.vT=rnd(.08,.16);const j=Math.random()*6|0;this.v=VIS[j];this.vj=VJ[j];this.va=j===1?rnd(.3,.5):rnd(.6,1)}
    // a face at rest is never quite still
    const q=this.t*.37+this.no,c1=Math.sin(q)*Math.sin(q*.41+1),c2=Math.sin(q*.63+2)*Math.sin(q*.29),still=dead?0:1,R=this.r,rk=dead?0:auto==='calm'?1:auto==='tired'?.5:0;
    for(let i=1;i<K;i=i===9?14:i+1){let g=M[i]*k+still*(i===4?Math.max(0,c1)*.08:i===5?Math.max(0,-c1)*.07:i===2?Math.max(0,c2)*.05:i===7?Math.max(0,c1*c2)*.08:0)+R[i]*rk;if(this.mo){const o=this.mo;g+=i===1?o.open*(.56-.16*o.round-.14*o.teeth):i===8?o.wide*.62+o.teeth*.18:i===9?o.round*.80:i===15?o.teeth*.10:i===4?o.open*.07:0}else if(i===1)g+=this.lv*.46*this.vj;else if(i===this.v)g+=Math.min(1,this.lv*1.8)*this.va;else if(this.lv>.05&&(i===4||i===5))g+=this.lv*.12;w[i]=damp(w[i],g,i===1?24:i>5&&i<10?(this.mo?22:15):7,dt)}
    // gaze
    if(!dead){let tx=0,ty=0;const b=ch.b.Head;let T=this.tg;if(!T&&near&&b&&!G.cine/* in a film the player's own body waits somewhere out of sight: nobody looks at it */){const p=G.player;if(p&&p.ch!==ch&&!G.talk?.on){if((this.mT=(this.mT||0)-dt)<0){this.mT=rnd(1.2,4);this.meet=Math.random()<(n&&n.jay?.8:.55)}if(this.meet&&p.pos.distanceToSquared(ch.pos)<20){T=P.copy(p.pos);T.y+=1.62}}}
      if(T&&b){const m=b.matrixWorld;F.copy(this.f).transformDirection(m);U.copy(this.u).transformDirection(m);L.copy(this.l).transformDirection(m);D.setFromMatrixPosition(m);D.y+=.1;D.subVectors(T,D).normalize();const fz=D.dot(F);const wz=clamp((fz-.15)/.35,0,1);if(wz>0){tx=wz*clamp(Math.atan2(D.dot(L),fz)/.42,-.8,.8);ty=wz*clamp(Math.asin(clamp(D.dot(U),-1,1))/.30,-.8,.8)}}
      if((this.sT-=dt)<0){const o=G.cine?(T?.05:.13):T?.12:.34;this.sT=G.cine?rnd(1.1,3.4):T?rnd(.5,1.9):rnd(.7,3.2);this.sx=rnd(-o,o);this.sy=rnd(-o,o)*.5;if(Math.abs(this.sx+tx-this.ex)>.5&&this.bP<0)this.bP=0}
      this.ex=damp(this.ex,tx+this.sx,34,dt);this.ey=damp(this.ey,ty+this.sy,34,dt)}
    w[10]=Math.max(0,this.ex);w[11]=Math.max(0,-this.ex);w[12]=Math.max(0,this.ey);w[13]=Math.max(0,-this.ey);
    // lids: a fast close, a slower open, sometimes twice
    let c=0;if(!dead){if(this.bP<0&&(this.bT-=dt)<0){this.bP=0;this.bD=rnd(.12,.18);this.bT=Math.random()<.16?.10:auto==='afraid'?rnd(1,2.6):rnd(2,6)}if(this.bP>=0){this.bP+=dt;const q=this.bP;const B=this.bD;c=q<B*.34?q/(B*.34):q<B*.5?1:q<B?1-(q-B*.5)/(B*.5):0;if(q>=B)this.bP=-1}}
    this.lid=damp(this.lid||0,M[0]*k,6,dt);w[0]=Math.max(c,this.lid*(1-c)+c);if(c===0)w[0]=this.lid;this.put()}
  // on: 0 .. 1, how much the worn mask is one with his face (js/scenes/films/mask_on.js pulls it on: until it sits, his own skin keeps its colour and the mask does not blink)
  put(){let worn=0;const on=this.on??1;for(let j=0;j<this.ms.length;j++)if(this.k[j]&&this.ms[j].visible)worn=1;if(this.ch.pk)worn=0;if(worn!==this.wn||on!==this.won){this.wn=worn;this.won=on;for(let j=0;j<this.ms.length;j++)if(!this.k[j])for(const m of[].concat(this.ms[j].material))if(m.name==='skin'){m.userData.c1??=m.color.clone();m.color.copy(m.userData.c1);if(worn){const c=m.color;c.r*=1-on+on*UNDER.r;c.g*=1-on+on*UNDER.g;c.b*=1-on+on*UNDER.b}}}const open=worn?Math.min(1,this.w[1]*3+this.w[9]*1.5):0;for(let j=0;j<this.ms.length;j++){const m=this.ms[j];const x=this.ix[j],o=m.morphTargetInfluences;if(!m.visible||!o)continue;const k=this.k[j];for(let i=0;i<K;i++)if(x[i]>=0)o[x[i]]=k&&(i===1||i===9)?this.w[i]*.82:this.w[i];if(worn&&k&&x[8]>=0)o[x[8]]=Math.max(this.w[8],open*.6);if(k&&on<1)for(let i=0;i<K;i++)if(x[i]>=0)o[x[i]]*=on;if(worn&&!k&&on>0){const w=this.w;if(x[0]>=0)o[x[0]]=w[0]*(1+.25*on)-.25*on;if(x[8]>=0)o[x[8]]=Math.max(w[8],open*on);if(x[7]>=0)o[x[7]]=w[7]*(1-on);if(x[6]>=0)o[x[6]]=Math.max(w[6],open*.6*on)}}} // under a mask his own lips and lids draw back, or they show in the openings and hide his teeth
  // a worn face follows a little less than the jaw under it
  rest(){this.w.fill(0);this.put();this.live=false}
}
export const faceOf=ch=>{if(!ch?.body)return null;let f=map.get(ch);if(!f){f=new Face(ch);map.set(ch,f);list.push(f)}return f};
// Somebody says a line of the story: whose mouth is it? chs: the bodies in a film; without it the people standing near. sec: how long it lasts, with or without a recording
const UNI=/^(officer|policeman|police|guard|trooper|sergeant|soldier|inspector|captain)/i;
G.speaks=(who,sec,chs)=>{if(!who||!(sec>0))return null;let ch=null;const lo=who.toLowerCase(),fst=lo.split(' ')[0];if(who==='Elias')ch=chs?.find(c=>c.id==='player')||(chs?null:G.player?.ch);
  else if(chs){const o=chs.filter(c=>c.id!=='player');ch=o.find(c=>c.who===who)||o.find(c=>c.id===fst||c.id.split('_')[0]===fst)||(UNI.test(who)?o.find(c=>/officer|police|trooper|heavy/.test(c.id)):null)||(o.length===1?o[0]:null)}
  else{let b=20;const W=G.runner?.with;for(const n of G.npcs){if(n.dead||n.gone||!n.ch?.root.visible)continue;const nm=(n.nm||n.name||(W?.n===n?W.who:'')||'').toLowerCase();if(!nm||nm!==lo&&nm.split(' ')[0]!==fst)continue;const d=n.ch.pos.distanceTo(G.player.ch.pos);if(d<b){b=d;ch=n.ch}}}
  if(!ch)return null;const f=faceOf(ch);if(!f)return null;f.spk=who;f.spkT=f.t+sec+.35;f.say(sec);return ch};
// ---- masks ----
const NODE={anders:'mask',emil:'face_emil',viktor:'face_viktor',josip:'face_josip'},GR=new THREE.Color('#6a5a4a');
// who goes about with a human face covers his hands as well: the gloves of Elias, lent to the men of the cell (they have the same hands)
// far off he wears them too: the green hands of the far model take the colour of a man's
const FARG=new WeakMap(),HANDB=/^(hand|thumb|index|middle|ring|pinky)_/;
// and only one face is drawn: what lies under the worn head of the far model (his own skin, eyes, hair) is taken out of it, spectacles stay
const partF=m=>/^(mask|hat)/.test(m.name)?m.name:m.userData.part||m.parent?.name||'';
function covered(K){const a=K.geometry.attributes.position,I=K.geometry.index,T=[];for(let t=0;t<I.count;t+=3){const v=[0,1,2].map(e=>new THREE.Vector3().fromBufferAttribute(a,I.getX(t+e)));T.push(v)}const R=new THREE.Ray(),h=new THREE.Vector3(),o=new THREE.Vector3();
  /* how far the worn head lies outside a point, seen from the middle of the head (metres; null: not there) */return p=>{o.set(0,Math.min(1.72,p.y),-.015);R.direction.copy(p).sub(o);const L=R.direction.length()||1;R.direction.divideScalar(L);R.origin.copy(o);let b=null;for(const v of T)if(R.intersectTriangle(v[0],v[1],v[2],false,h)){const d=h.distanceTo(o)-L;if(d>-.03&&d<.035&&(b===null||d>b))b=d}return b}}
function toneF(K){const C=K.geometry.attributes.color,s=[0,0,0];let n=0;if(C)for(let i=0;i<C.count;i++){const r=C.getX(i),g=C.getY(i),b=C.getZ(i);if(r>.12&&r>g*1.2&&g>b){s[0]+=r;s[1]+=g;s[2]+=b;n++}}return n>9?s.map(x=>x/n):[.42,.24,.17]}
function farGloves(ch,on){const L=ch.lodM||[],K=L.find(m=>/^mask/.test(partF(m)));for(const m of L){if(/^(hat|mask)/.test(partF(m)))continue;const g0=m.userData.bare??=m.geometry;let g=FARG.get(g0);if(on&&g===undefined){g=null;const a=g0.attributes,C=a.color,J=a.skinIndex,W=a.skinWeight,Q=a.position;if(C&&J&&W&&K){const n=C.count,q=C.itemSize,c=new Float32Array(n*q),B=[],S=[],N=[],t=toneF(K);let k=0,lu=0,ln=0;
  for(let i=0;i<n;i++){let b=0;for(let e=1;e<4;e++)if(W.getComponent(i,e)>W.getComponent(i,b))b=e;const nm=m.skeleton.bones[J.getComponent(i,b)]?.name||'',y=Q.getY(i);B[i]=nm==='Head'||nm==='neck_01'&&y>1.52;S[i]=C.getY(i)>C.getX(i)*1.06&&C.getY(i)>C.getZ(i)*1.33&&(B[i]||nm==='neck_01'||HANDB.test(nm));N[i]=nm!=='Head';if(S[i]){lu+=C.getY(i);ln++}if(S[i]||B[i])k++}
  if(k){lu/=ln||1;/* green skin, painted in the tone of the face */for(let i=0;i<n;i++){const u=S[i]?Math.min(1.3,Math.max(.45,C.getY(i)/lu)):1;for(let e=0;e<q;e++)c[i*q+e]=S[i]&&e<3?t[e]*u:C.getComponent(i,e)}
    const I=g0.index,X=[],cov=covered(K),v=new THREE.Vector3(),w=new THREE.Vector3();for(let f=0;f<I.count;f+=3){const x=[I.getX(f),I.getX(f+1),I.getX(f+2)];if(x.every(i=>B[i])){v.set(0,0,0);for(const i of x)v.add(w.fromBufferAttribute(Q,i));v.divideScalar(3);const d=cov(v);if(d!==null&&!(d<-.002&&x.some(i=>N[i])&&!x.some(i=>S[i]))&&!(d<-.0025&&v.z>.02&&v.y>1.66&&v.y<1.735&&!x.some(i=>S[i])))continue}X.push(...x)}
    g=new THREE.BufferGeometry();for(const x in a)g.setAttribute(x,a[x]);g.setAttribute('color',new THREE.BufferAttribute(c,q));g.setIndex(X);g.boundingSphere=g0.boundingSphere;g.boundingBox=g0.boundingBox}}FARG.set(g0,g)}m.geometry=on&&g||g0}}
// The node `gloves` of Elias is a pair of false hands: silicone over his own, with nails and folds, in the colour of the face that is worn with them
const HANDC=[.646,.388,.276];export function handTone(ch){let c=null;for(const m of ch.meshes)if(m.visible||ch.isLod)for(const q of[].concat(m.material))if(q.name==='mask_skin'&&(m.visible||!c))c=q.color;const t=c?[c.r,c.g,c.b]:HANDC;for(const m of[...ch.meshes,...(ch.extra||[])])for(const q of[].concat(m.material||[]))if(q.name==='mask_skin_hand')q.color.setRGB(...t);ch.handC=t}
function gloved(ch,on){if(on&&!ch.lentG&&A.models.char_player&&!ch.body.getObjectByName('gloves')){const S=inst('char_player',true),no=[];S.traverse(x=>{if(x.isMesh&&x.name!=='gloves'&&x.parent?.name!=='gloves')no.push(x)});for(const x of no)x.removeFromParent();ch.lentG=ch.attach(S,{gear:'gloves',shadow:true})}if(ch.lentG)ch.setMesh('gloves',on);handTone(ch);farGloves(ch,on)}
// a uniform taken from somebody: only his clothes, cap and gloves go onto Elias. Head, hair, skin and the face he wears stay his own (both have the same bones)
const SUITS=new Set(['officer','police']);
export const suits=id=>SUITS.has(id)&&!!A.models.char_player&&!!A.models['char_'+id]&&!A.models['char_'+id].scene.userData.missing;
export function uniform(ch,id){const S=inst('char_'+id,true),no=[],on={};S.traverse(x=>{if(!x.isMesh)return;const n=/^(outfit|hat|gloves)/.exec(x.name)?.[1]||/^(outfit|hat|gloves)$/.exec(x.parent?.name)?.[1];if(n){on[n]=1;x.userData.uni='uni_'+n}else no.push(x)});for(const x of no)x.removeFromParent();for(const x of ch.attach(S,{gear:'uni_outfit',shadow:true}))x.name=x.userData.gear=x.userData.uni;ch.uni=id;ch.uniG=!!on.gloves;ch.u.uCap.value=id==='officer'?1.70:0;for(const n of['outfit','shoes','feet','hair'])ch.setMesh(n,false);return ch}
export function wearFace(ch,id,on){if(ch?.pk?.parts){const g=on?(id==='player'?'anders':id):null;if(ch.maskId===g)return;ch.maskId=g;const f=faceOf(ch);if(ch.maskM){ch.detach(ch.maskM);ch.maskM=null}ch.gone??={};for(const n of['head','hair','hairlow','beard'])ch.gone[n]=!!g&&ch.pk.parts.includes(n);ch.skinMul=null;ch.bits();if(f.hm)f.showHi(!!f.isHi);f.list();if(!g)return;
    model('mask_'+g).then(m=>{if(ch.maskId!==g||m.scene?.userData.missing||!ch.root.parent)return;const M_=inst('mask_'+g,true);M_.traverse(x=>{if(x.userData.skin)ch.skinMul=x.userData.skin});ch.maskM=ch.attach(M_,{gear:'mask_on',shadow:false});ch.maskTone?.();for(const x of ch.maskM)x.visible=!ch.isLod;f.list()});return}
  if(ch?.id!=='player'){ // people of the cell carry one human face of their own
    if(!ch?.body?.getObjectByName?.('mask')){return}ch.setMesh('mask',!!on);gloved(ch,!!on);ch.setMesh('hair',!on);ch.body.getObjectByName('head')?.traverse(o=>{if(o.isMesh)for(const m of[].concat(o.material))if(m.name==='hair')m.visible=!on});return}
  ch.wornF=on?id:null;const have=!FINE.has(id)||fineMask(ch,id);/* until the file is here he wears the face he always has */for(const k in NODE)ch.setMesh(NODE[k],!!on&&k===(NODE[id]&&have?id:'anders'));ch.setMesh('hair',!on&&!ch.uni);
  // his own hair lies flat under the mask: it must not come through hair of another shape
  ch.body.getObjectByName('head')?.traverse(o=>{if(o.isMesh)for(const m of[].concat(o.material))if(m.name==='hair')m.visible=!on});
  const t=TONE[id];if(on&&t)for(const o of partsOf(ch,NODE[id]))for(const m of[].concat(o.material))if(m.name==='mask_skin'&&!m.userData.tone){m.userData.tone=true;m.color.r*=t[0];m.color.g*=t[1];m.color.b*=t[2]}}
// the three other faces lie in files of their own (face_<id>.glb) and are fetched when he owns one
const FINE=new Set(['emil','viktor','josip']),partsOf=(ch,n)=>ch.meshes.filter(m=>m.name===n||m.parent?.name===n);
function fineMask(ch,id){const n=NODE[id],L=ch.fineM??={};if(L[n]===2)return true;if(L[n])return false;L[n]=1;model(n).then(m=>{if(m.scene?.userData.missing||!ch.root.parent)return;const S=inst(n,true);S.traverse(x=>{if(x.isMesh)x.name=n});ch.attach(S,{gear:n,shadow:true});for(const x of partsOf(ch,n))x.name=n;L[n]=2;faceOf(ch).list();ch.setMesh(n,false);if(pc===ch)pc=null;else if(ch.wornF===id)wearFace(ch,id,true)});return false}
const TONE={viktor:[.84,.95,1.12],josip:[.86,.95,1.1]};
const grime=(ch,id,c)=>{if(id==='anders')return;for(const o of partsOf(ch,NODE[id]))for(const m of[].concat(o.material)){m.userData.c0??=m.color.clone();m.color.copy(m.userData.c0).lerp(GR,(1-c)*.35)}};
let pc=null,pk='';
function player(){const p=G.player;if(!p?.ch||p.helm)return;const id=G.mask?.face||'anders',on=!!p.masked;if(FINE.has(id)&&!p.ch.pk)fineMask(p.ch,id);const c=(G.mask?.cond??1)*20|0;if(pc===p.ch&&pk===id&&on===pc.fOn&&c===pc.fC&&(pc.pk||p.ch.hidden?.mask===!(on&&id==='anders')))return;pc=p.ch;pk=id;pc.fOn=on;pc.fC=c;wearFace(pc,id,on);if(on&&!pc.pk)grime(pc,id,c/20);handTone(pc)}
// ---- people from one model ----
const HAIR=[0xffffff,0xffffff,0xd8c0a0,0xb89a80,0x9a8a80,0xe8d8c8,0x8a8078,0xc8a890];
export function vary(ch,seed=Math.random()*997|0){if(ch.pk||NAMED.has(ch.id))return ch;const c=HAIR[seed%HAIR.length];for(const o of ch.meshes)for(const m of[].concat(o.material))if(m.name==='hair'){m.userData.h0??=m.color.clone();m.color.copy(m.userData.h0).multiply(GR2.set(c))}return ch}
const GR2=new THREE.Color();
// ---- every frame: only faces somebody can read are worked on ----
let scan=0,first=true,fr=0,hiT=0;
export function updateFaces(dt){
  if(first&&A.models?.char_player){first=false;for(const k of['char_player','char_player_lod'])A.models[k]?.scene.traverse(o=>{if(/^(face_|feet$)/.test(o.name))o.visible=false})}
  player();const cam=G.camera;if(!cam)return;const zoom=(cam.fov||60)/60,R=18/zoom,R2=R*R;
  if((scan-=dt)<0){scan=.25;for(const n of G.npcs){const p=n.ch?.pos;if(n.ch?.isLod)n.ch.lodStep?.();if(!p||map.has(n.ch))continue;const x=p.x-cam.position.x,z=p.z-cam.position.z;if(x*x+z*z<R2)faceOf(n.ch).n=n}if(G.player?.ch)faceOf(G.player.ch)}
  if((hiT-=dt)<0){hiT=.3;const T=G.talk?.on?G.talk.n?.ch||G.talk.who?.ch||null:null;let k=0;const near=[];for(const f of list){const ch=f.ch;if(!ch.pk?.hi&&!ch.o?.face)continue;if(f.hiT>f.t){if(!f.want)f.hi(f.hiT-f.t);k++;continue}const x=ch.pos.x-cam.position.x,y=ch.pos.y+1.6-cam.position.y,z=ch.pos.z-cam.position.z,d=Math.sqrt(x*x+y*y+z*z)*zoom;if(ch.o?.face){const on=ch.root.visible!==false&&!ch.isLod&&d<(f.want?13:10);if(on!==!!f.want){f.hi(on);f.hiT=0}continue}if(ch===T)near.push([0,f]);else if(ch.root.visible!==false&&!ch.isLod&&d<(f.want?2.1:1.7))near.push([d,f]);else if(f.want){f.want=false;if(f.hm)f.showHi(false)}}near.sort((a,b)=>a[0]-b[0]);const mx=G.settings?.quality==='low'?1:3;near.forEach(([d,f],i)=>{const on=i+k<mx||d===0;if(on!==!!f.want){const t=f.hiT;f.hi(on);f.hiT=t||0}})}
  fr++;let used=0;for(let i=list.length-1;i>=0;i--){const f=list[i],ch=f.ch;if(!ch.root.parent){map.delete(ch);list[i]=list[list.length-1];list.pop();continue}if(!f.ms.length)continue;
    const x=ch.pos.x-cam.position.x,y=ch.pos.y+1.6-cam.position.y,z=ch.pos.z-cam.position.z,d=x*x+y*y+z*z;if(d<R2&&!ch.isLod&&ch.root.visible!==false&&used<12){used++;f.live=true;f.acc+=dt;if(d<30||(fr+i)%(d<100?2:4)===0){f.tick(Math.min(f.acc,.1),d<30);f.acc=0}}else if(f.live)f.rest()}
}
