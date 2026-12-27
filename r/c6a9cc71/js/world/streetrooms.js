// Shops that stand in the street. No fade, no other place: when the player comes near, the room is built behind its own front a few milliseconds at a time;
// then the painted panes, the painted door and the dark core of the house give way (shopfront.js) to clear glass, a door that swings and the room itself.
// G.inside stays null in here: the street outside goes on. G.room is the shop he stands in, G.roomAt(x,z) the open shop at a place, OPEN all that are shown.
import * as THREE from 'three';
import {G} from '../core/game.js';import {GR} from '../core/physics.js';import {clamp,damp,lerp,rand,pick} from '../core/util.js';
import * as L from './layout.js';import {Kit,matSet,ROOMU} from './roomkit.js';import {roomEnv} from './roomlight.js';import {atlasTex} from './roomart.js';
import {FRONTS,unplug,panes} from './shopfront.js';import {STREET} from './streetplans.js';import './streetshops.js';import './streetbars.js';import './streethospital.js';import './streetmain.js';import {initWear} from './shopwear.js';import {initActs} from './shopacts.js';import {REFL,RU} from './reflect.js';import {LINES} from '../../data/rooms.js';
const PI=Math.PI,V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),hyp=Math.hypot;
/** the wall between the pavement and the room, its floor level, the clear height */
const T=.36,FY=.2,H=3.3;
export const OPEN=[];const ALL=[],CACHE=[];let job=null,H_=null,sets=[],near=[],tk=0,ready=false;
// how many stand open at once, how many are kept, from where on they are built, shown and let go (metres to the door)
const Q=()=>({low:{n:1,keep:2,build:34,show:26,drop:38},medium:{n:2,keep:4,build:52,show:42,drop:56},high:{n:3,keep:5,build:64,show:54,drop:70}}[G.settings?.quality]||{n:2,keep:4,build:52,show:42,drop:56});
// ================= which doors =================
const SIGN={Livs:'livs',Apotek:'medicine',Optik:'optik','Järnhandel':'hardware',Cykel:'cykel',Skor:'skor',Bokhandel:'bok',Foto:'foto',Elektro:'radio','Radio & TV':'radio',Blommor:'blom',Mode:'mode',Tobak:'tobak',Kiosk:'kiosk'};
const kindOf=D=>D.tpl==='shop'?SIGN[D.b.sign]||null:D.tpl==='bakery'?(D.opt.cafe?'cafe':'bageri'):D.tpl==='clinic'?(D.opt.dentist?'tand':'clinic'):D.tpl==='norrsken'?null:STREET[D.tpl]?D.tpl:null;
/** hooks: what rooms.js lends (people, talk, tills, locks) */
export function initStreetRooms(doors,hooks){H_=hooks;for(const D of doors){const I=D.b&&FRONTS.get(D.b);if(!I||!I.door||!I.wins.length||D.main)continue;const p=I.f.P(I.door.u,0,0);if(hyp(p[0]-D.dx,p[2]-D.dz)>1.2)continue;const plan=kindOf(D);if(!plan||!STREET[plan]||I.dep<10)continue;
    const E=I.f.len/2,uL=I.u0<-E+.7?-E+.32:I.u0+.06,uR=I.u1>E-.7?E-.32:I.u1-.06,W=uR-uL,big=/^(hospital|gym|hotel|casino)$/.test(plan),Dp=Math.min(I.dep-T-.34,big?14.3:12.4);if(W<8||W>(big?34:18)||Dp<9)continue;const c=I.f.P((uL+uR)/2,FY,-T-Dp/2);
    const o={W,D:Dp,h:Math.min(/^(hotel|casino)$/.test(plan)?4.6:H,I.g-.5),T,c:[I.paint||0x5b4636,'paintwood'],door:{x:I.door.u-uL,w:I.door.w,h:I.door.y1-FY},wins:I.wins.map(w=>({x:w.u-uL,w:w.w,y0:w.y0-FY,h:w.y1-w.y0})).filter(w=>w.x-w.w/2>.05&&w.x+w.w/2<W-.05),shop:D.opt.shop,...D.opt};
    if(o.wins.length!==I.wins.length)continue;D.st={D,I,plan,o,uL,uR,W,Dp,y:FY,yaw:I.f.yaw,cx:c[0],cz:c[2],out:I.f.P(I.door.u,0,1.25),S:null,on:false,ds:1e9};ALL.push(D.st)}
  {/* three shops of clothes and no two alike */const l=ALL.filter(q=>q.plan==='mode');l.forEach(q=>{q.plan={Begagnat:'loppis','Arbetskläder':'arbets'}[q.D.b.sign2]||'mode'})}{const f=()=>G.ui?.stageFrame?(initWear(),initActs()):setTimeout(f,400);f()}
  if(!ALL.length)return;atlasTex();roomEnv();overlay();G.roomAt=roomAt;G.street={all:ALL,open:OPEN,make,get job(){return job},near:id=>ALL.find(q=>q.D.id===id),now:finishNow,
    // somebody is at the door and it is not up yet (he ran, or came by car): finish it at once
    open(q){const S=finishNow(q);if(!S)return null;while(OPEN.length>3){const f=OPEN.filter(o=>o!==q&&o.S!==G.room).sort((a,b)=>b.ds-a.ds)[0];if(!f)break;hide(f)}if(!q.on)show(q);q.ds=0;light(S,q);cutTick(q);return S},cut(){for(const q of OPEN)cutTick(q)}};ready=true}
// place in the room's own measure: x along the front, z from the back wall to the glass
const loc=(q,x,z)=>{const c=Math.round(Math.cos(q.yaw)),s=Math.round(Math.sin(q.yaw)),dx=x-q.cx,dz=z-q.cz;return[dx*c-dz*s+q.W/2,dx*s+dz*c+q.Dp/2]};
const wld=(q,x,z)=>{const c=Math.round(Math.cos(q.yaw)),s=Math.round(Math.sin(q.yaw)),a=x-q.W/2,b=z-q.Dp/2;return[q.cx+a*c+b*s,q.cz-a*s+b*c]};
// 1 in the room, 2 in the doorway or on the step in front of it, 0 outside
const inn=(q,x,z)=>{if(Math.abs(x-q.cx)>19||Math.abs(z-q.cz)>19)return 0;const[a,b]=loc(q,x,z);if(a>0&&a<q.W&&b>0&&b<=q.Dp)return 1;return Math.abs(a-q.o.door.x)<q.o.door.w/2-.02&&b>q.Dp&&b<q.Dp+T+1.5?2:0};
export function roomAt(x,z,y){for(const q of OPEN)if(inn(q,x,z)===1&&(y===undefined||y<FY+q.o.h&&y>-1))return q.S;return null}
// ================= building it, a little every frame =================
function*make(q){const D=q.D,set=sets.length?sets.pop():matSet(),o={...q.o,dark:false},k=new Kit(D.id,q.W,q.Dp,D.seed,{place:{x:q.cx,y:q.y,z:q.cz,yaw:q.yaw},set});q.kit=k;k.amb=.3;k.dayAmb=.16;
  for(const f of STREET[q.plan](k,o)){const r=f();if(r?.next)yield*r;yield}
  const leaf=doorLeaf(k,q);yield;const S=yield*k.finishSteps({name:D.name},9000);yield;
  Object.assign(S,{street:q,door:D,set,theme:'office',own:[],folk:[],cust:[],gates:[],t:0,lvl0:0,waves:9,known:false,browse:(k.browse||[]).map(b=>{const p=k.P(b[0],0,b[1]);return{x:p[0],z:p[2],yaw:q.yaw+b[2]}}),pay:k.pay&&(p=>({x:p[0],z:p[2],yaw:q.yaw+k.pay[2]}))(k.P(k.pay[0],0,k.pay[1])),line:k.line&&(p=>({x:p[0],z:p[2],yaw:q.yaw+k.line[2]}))(k.P(k.line[0],0,k.line[1]))});
  for(const s of[...S.browse,S.pay,S.line])if(s&&S.nav.blocked(s.x,s.z)){const i=S.nav.free(s.x,s.z,3);if(i>=0)[s.x,s.z]=S.nav.pos(i)}
  S.leaf=leaf;S.at=n=>{const p=k.spots[n==='@'?'in':n];return p&&V(p.x,p.y,p.z)};S.glass=clearGlass(q,k);S.group.add(S.glass.me);leaf.g.add(S.glass.leaf);S.group.traverse(m=>{m.castShadow=false;m.receiveShadow=true});S.group.updateMatrixWorld(true);S.hides=(k.stores||[]).filter(s=>s.hide).map(s=>({x:s.x,y:s.y,z:s.z,label:s.hide}));q.S=S;return S}
const mark=(k,t0)=>{const o=G.street.pk;if(o){const d=performance.now()-t0;(o[k]??=[]).push(+d.toFixed(1))}};
function step(ms){if(!job)return;const t0=performance.now();for(;;){let r;const t1=performance.now();try{r=job.g.next()}catch(e){console.error('street room',job.q.D.id,e);job.q.bad=true;free(job.q.kit);job=null;return}if(G.street.pk){const d=performance.now()-t1,m=G.street.pk.big??=[];if(d>6)m.push([job.q.plan,job.n||0,+d.toFixed(1)])}if(r.done){CACHE.push(job.q);job=null;return}job.n=(job.n||0)+1;if(performance.now()-t0>ms)return}}
function free(k){if(!k)return;G.phys.drop(k.cols);k.cols.length=0}
function finishNow(q){if(q.S)return q.S;if(job&&job.q!==q){while(job)step(1e9)}if(!job)job={q,g:make(q)};while(job)step(1e9);return q.S}
function drop(q){if(q.on)hide(q);const S=q.S;if(!S)return;CACHE.splice(CACHE.indexOf(q),1);S.dispose();S.group.traverse(m=>m.geometry?.dispose());free(q.kit);sets.push(S.set);q.S=q.kit=null}
// ---- the door: a leaf with a pane, hung on the left, a push bar and the opening hours ----
function doorLeaf(k,q){const o=q.o,w=o.door.w-.10,h=2.16,c=o.c,z=o.D+T-.22-.03,x0=o.door.x-o.door.w/2+.05;
  // frame and the light above the door
  for(const s of[-1,1])k.b(c,o.door.x+s*(o.door.w/2-.024),0,z,.048,o.door.h,.075,{r:.004});k.b(c,o.door.x,h+.012,z,o.door.w-.09,.06,.075,{r:.004});k.b(c,o.door.x,o.door.h-.045,z,o.door.w-.09,.045,.075,{r:.004});k.b('steel',o.door.x,.002,z,o.door.w-.09,.012,.09,{r:.003});
  k.b(c,o.door.x,-.05,o.D+T/2-.12,o.door.w,.052,T-.10,{r:0,occ:0,t:.7});
  const leaf=k.sub(()=>k.at(x0,z,0,()=>{const f=.10;for(const s of[0,1])k.b(c,s*(w-f)+f/2,.012,0,f,h-.016,.044,{r:.004,occ:0});k.b(c,w/2,.012,0,w-2*f,.30,.042,{r:.004,occ:0});k.b(c,w/2,.95,0,w-2*f,.09,.040,{r:.004,occ:0});k.b(c,w/2,h-.13,0,w-2*f,.126,.042,{r:.004,occ:0});for(const s of[-1,1]){k.b(c,w/2,.06,s*.022,w-2*f-.08,.20,.006,{r:.003,occ:0,t:.9});k.b('steel',w/2,.018,s*.0235,w-.05,.075,.003,{r:0,occ:0});
      k.tube('brass',[[w-.05,.86,s*.024],[w-.05,.87,s*.062],[w-.05,1.20,s*.062],[w-.05,1.21,s*.024]],.011,{seg:7});k.at(0,0,s>0?0:PI,()=>{const m=s>0?1:-1;k.art('hours',m*(w-.30),1.56,.0062,.17,.24);k.art('glovesign',m*.34,1.70,.0062,.30,.073)})}k.b('iron',w*.2,h-.05,-.05,.26,.045,.05,{r:.006,occ:0})}));
  const hp=k.P(x0,0,z);return{leaf,g:leaf.g,hx:hp[0],hz:hp[2],w,h,z,x0}}
// ---- glass: nearly clear when one looks straight in, a mirror of the street at a slant; misted and frosted at the lower corners ----
let GM=null;const glassMat=()=>GM??=new THREE.ShaderMaterial({name:'shopglass',transparent:true,depthWrite:false,side:THREE.DoubleSide,premultipliedAlpha:true,uniforms:{...RU,uCold:{value:.5}},vertexShader:'attribute vec4 aQ;varying vec3 vP,vN;varying vec2 vU;varying vec4 vQ;void main(){vU=uv;vQ=aQ;vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;vN=mat3(modelMatrix)*normal;gl_Position=projectionMatrix*viewMatrix*w;}',
  fragmentShader:`uniform float uCold;varying vec3 vP,vN;varying vec2 vU;varying vec4 vQ;${REFL}
  float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(rh(i),rh(i+vec2(1.,0.)),f.x),mix(rh(i+vec2(0.,1.)),rh(i+1.),f.x),f.y);}
  void main(){vec3 v=normalize(vP-cameraPosition),n=normalize(vN);float s=dot(n,v);bool ins=s>0.;if(ins)n=-n;float cs=clamp(abs(s),0.,1.),F=.035+.965*pow(1.-cs,5.);
    vec2 m=vU*vQ.xy;/* metres from the lower left corner */vec2 e=min(m,vQ.xy-m);
    if(vQ.z>1.5){/* broken out: what is left of the pane sits in the frame */float a=atan(m.y-vQ.y*.5,m.x-vQ.x*.5),j=.10+.26*n2(vec2(a*5.,vQ.w*9.))+.10*rh(vec2(floor(a*11.),vQ.w));if(min(e.x,e.y)>j*.55)discard;F=max(F,.22);}
    float edge=1.-smoothstep(.0,.42,min(e.x,m.y)+.16*(n2(m*9.)-.5)),fr=edge*edge*uCold*(.45+.55*n2(m*46.))*(.6+.4*n2(m*13.)),film=.018+.02*n2(m*3.+7.);
    vec3 r=ins?skyH*.06+vec3(.16,.12,.08)*(.35+.65*uNightR):street(vP,reflect(v,n));float ck=0.;if(vQ.z>.5&&vQ.z<1.5){vec2 q=m-vQ.xy*vec2(.5,.55);float a=atan(q.y,q.x)*2.5,l=length(q);ck=smoothstep(.06,.0,abs(fract(a+.13*sin(l*9.))-.5)*l)*smoothstep(.95,.1,l)+smoothstep(.02,.0,abs(fract(l*6.+.1*sin(a*3.))-.5)*.12)*smoothstep(.6,.1,l)*.6;ck=clamp(ck,0.,1.)*.75;}
    vec3 ice=(skyH*.9+vec3(.05))*mix(1.,.35,uNightR)+vec3(.25,.18,.10)*uNightR;float a=clamp(film+fr*.62+ck,0.,.9);vec3 col=r*F*1.25*(1.-a)+ice*a;gl_FragColor=vec4(col,a+(1.-a)*F);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`});
function clearGlass(q,k){const o=q.o,P_=panes(q.D.b),out=[],mk=l=>{const p=[],n=[],u=[],a=[],ix=[];for(const r of l){const s=p.length/3;for(const[i,j]of[[0,0],[1,0],[1,1],[0,1]]){p.push(...k.P(r.x+(i-.5)*r.w,r.y+j*r.h,r.z));n.push(...k.N(0,0,1));u.push(i,j);a.push(r.w,r.h,0,r.x)}ix.push(s,s+1,s+2,s,s+2,s+3)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(u,2));g.setAttribute('aQ',new THREE.Float32BufferAttribute(a,4));g.setIndex(ix);const m=new THREE.Mesh(g,glassMat());m.name='shopglass';m.renderOrder=4;m.matrixAutoUpdate=false;return m};
  const z=o.D+T-.22-.03,lf=doorDims(o),list=[...o.wins.map(w=>({x:w.x,y:w.y0+.005,w:w.w-.08,h:w.h-.05,z})),{x:o.door.x,y:lf.h+.07,w:o.door.w-.09,h:o.door.h-lf.h-.115,z}],me=mk(list),leaf=mk([{x:lf.x0+lf.w/2,y:.31,w:lf.w-.2,h:.645,z},{x:lf.x0+lf.w/2,y:1.04,w:lf.w-.2,h:lf.h-1.17,z}]);
  // which of the city's breakable panes each of them stands for
  const pos=[];for(const b of P_){const A=b.bm.geometry.attributes.position.array;for(let i=b.start;i<b.start+b.count;i+=4)pos.push({m:b.bm,i,c:[0,1,2].map(e=>(A[i*3+e]+A[(i+2)*3+e])/2)})}const pair=(m,l)=>l.forEach((r,j)=>{const c=k.P(r.x,r.y+r.h/2,r.z);let b=null,bd=.9;for(const p of pos){const d=hyp(p.c[0]-c[0],p.c[1]-c[1],p.c[2]-c[2]);if(d<bd){bd=d;b=p}}out.push({me:m,j,pane:b,st:0,r,col:null,w:m===me&&j<o.wins.length?j:-1})});pair(me,list);pair(leaf,[{x:lf.x0+lf.w/2,y:.31,w:lf.w-.2,h:.645,z},{x:lf.x0+lf.w/2,y:1.04,w:lf.w-.2,h:lf.h-1.17,z}]);return{me,leaf,list:out}}
const doorDims=o=>({w:o.door.w-.10,h:2.16,x0:o.door.x-o.door.w/2+.05});
const box=(q,x0,x1,y0,y1,z0,z1,data,g)=>{const p=wld(q,(x0+x1)/2,(z0+z1)/2);return G.phys.box(p[0],(y0+y1)/2,p[1],(x1-x0)/2,(y1-y0)/2,(z1-z0)/2,q.yaw,data,g?{g}:{})};
// ================= taking the place of the painted front =================
function show(q){const S=q.S,b=q.D.b,I=q.I,o=q.o,cm=I.cm,D=o.D,W=o.W;for(const k in S.set.m)if(k[0]==='S'){const m=S.set.m[k];if(m.roughness<.6)m.roughness=/tile|hex|check/.test(k)?.5:.66}q.on=true;OPEN.push(q);G.scene.add(S.group);unplug(b,true);G.phys.drop(I.col);const C=S.ext=[],E=I.f.len/2,a=-E-q.uL,e=E-q.uL,y1=FY+o.h+.02,f0=D+T-I.dep,z1=D+T;
  C.push(box(q,a,e,y1,b.h,f0,z1,cm));if(a<-.16)C.push(box(q,a,-.15,-.3,y1,f0,z1,cm));if(e>W+.16)C.push(box(q,W+.15,e,-.3,y1,f0,z1,cm));if(f0<-.16)C.push(box(q,-.15,W+.15,-.3,y1,f0,-.15,cm));
  // the front: piers, sills and heads between the openings, the step of the door
  const op=[...o.wins.map((w,i)=>({a:w.x-w.w/2,b:w.x+w.w/2,y0:FY+w.y0,y1:FY+w.y0+w.h,i})),{a:o.door.x-o.door.w/2,b:o.door.x+o.door.w/2,y0:FY,y1:FY+o.door.h,i:-1}].sort((p,q)=>p.a-q.a);let u=-.15;for(const w of[...op,{a:W+.15,b:W+.15,end:1}]){if(w.a-u>.02)C.push(box(q,u,w.a,-.3,y1,D,z1,cm));if(w.end)break;C.push(box(q,w.a,w.b,-.3,w.i<0?FY:w.y0,D,z1,cm),box(q,w.a,w.b,w.y1,y1,D,z1,cm));if(w.i>=0){const g=S.glass.list.find(g=>g.w===w.i);if(g&&g.st<2)g.col=box(q,w.a,w.b,w.y0,w.y1,z1-.27,z1-.23,{mat:'glass',bld:b},GR.GLASS|GR.PANE)}u=w.b}
  S.dcol=null;S.a=S.v=S.ta=0;S.fl={x0:0,z0:0,x1:0,z1:0,y:FY};{const p=wld(q,0,0),r=wld(q,W,D+T-.02);S.fl.x0=Math.min(p[0],r[0]);S.fl.x1=Math.max(p[0],r[0]);S.fl.z0=Math.min(p[1],r[1]);S.fl.z1=Math.max(p[1],r[1])}L.FLOORS.push(S.fl);S.lit=undefined;S.on=true;S.popT=.1;S.pn=0;doorCol(q,true);S.leaf.g.matrixAutoUpdate=false;turnLeaf(S);S.cutT=0}
function hide(q){const S=q.S,I=q.I,b=q.D.b;q.on=false;S.on=false;OPEN.splice(OPEN.indexOf(q),1);empty(S);G.scene.remove(S.group);unplug(b,false);G.phys.drop(S.ext);S.ext=null;for(const g of S.glass.list)if(g.col){G.phys.drop(g.col);g.col=null}doorCol(q,false);I.col=G.phys.box(b.x,b.h/2,b.z,b.w/2,b.h/2,b.d/2,0,I.cm);const i=L.FLOORS.indexOf(S.fl);if(i>=0)L.FLOORS.splice(i,1);lamps(S,false);if(G.room===S)enterRoom(null)}
function doorCol(q,on){const S=q.S;if(on&&!S.dcol){const o=q.o;S.dcol=box(q,o.door.x-o.door.w/2,o.door.x+o.door.w/2,FY,FY+2.2,o.D+T-.28,o.D+T-.22,{mat:'wood',door:q.D.id},GR.GLASS|GR.PANE)}else if(!on&&S.dcol){G.phys.drop(S.dcol);S.dcol=null}}
const M0=new THREE.Matrix4(),M1=new THREE.Matrix4();
function turnLeaf(S){const l=S.leaf;l.g.matrix.makeTranslation(l.hx,0,l.hz).multiply(M0.makeRotationY(S.a)).multiply(M1.makeTranslation(-l.hx,0,-l.hz));l.g.updateMatrixWorld(true);l.g.traverse(m=>{if(m!==l.g){m.matrixWorld.copy(l.g.matrixWorld)}})}
// real lamps of the room join the pool that lights people and weapons, as long as one is close
function lamps(S,on){if(on===!!S.dyn)return;if(on)S.dyn=S.lamps.map(l=>G.lights.add({x:l.x,y:l.y,z:l.z,c:l.c,i:l.i*.8,r:l.r,pri:.55,get off(){return S.dark||l.off}}));else{for(const l of S.dyn)G.lights.remove(l);S.dyn=null}}
const DIM=new THREE.Color(.13,.15,.20),LIT=new THREE.Color(1,1,1);
function light(S,q){const dark=!H_.open(q.D)||!!G.power?.off?.(q.out[0],q.out[2]);S.dark=dark;if(S.lit===!dark)return;S.lit=!dark;S.set.ru.lamp.value.copy(dark?DIM:LIT);/* the light that comes back from floor and goods to the ceiling */for(const k in S.set.m)if(/ceil/.test(k)){const m=S.set.m[k];if(m.emissive){m.emissive.setHex(0xffe6c4);m.emissiveMap=m.map;m.emissiveIntensity=dark?0:.2;m.needsUpdate=!m.zc;m.zc=1}}for(const k of['glow','artG'])S.set.m[k]?.color?.copy(dark?DIM:LIT)}
// ================= every frame =================
const F0=V();
function doorTick(q,dt,p){const S=q.S,o=q.o,l=S.leaf,c=wld(q,o.door.x,o.D+T-.25),lk=H_.locked(q.D);S.shut=lk;let who=null,wd=1.55;const pl=G.player;if(!G.cine||pl.ch.root.visible){const d=hyp(p.x-c[0],p.z-c[1]);if(d<wd&&!pl.vehicle&&Math.abs(p.y-FY)<1.6){const[,z]=loc(q,p.x,p.z),into=z>o.D+T-.25,v=pl.ch.vel,n=[Math.round(Math.sin(q.yaw)),Math.round(Math.cos(q.yaw))],tow=(v.x*n[0]+v.z*n[1])*(into?-1:1);if(d<.72||tow>.35){who={out:into,k:Math.max(1,hyp(v.x,v.z)/2)};wd=d;if(lk&&into)who=null}}}
  if(!who)for(const n of G.npcs){if(n.dead||n.vehicle)continue;const a=n.ch.pos,d=hyp(a.x-c[0],a.z-c[1]);if(d<1.15&&d<wd&&(n.sp>.2||d<.6)&&!(lk&&loc(q,a.x,a.z)[1]>o.D+T-.25)){wd=d;who={out:loc(q,a.x,a.z)[1]>o.D+T-.25,k:1}}}
  if(who){if(!S.ta){S.ta=who.out?1.45:-1.45;doorCol(q,false);const d=hyp(p.x-c[0],p.z-c[1]);if(d<30){const at={x:c[0],y:1.6,z:c[1]};G.audio.play('door_open',{pos:at,vol:.32});setTimeout(()=>S.on&&G.audio.play('shop_bell',{pos:at,vol:.4}),130)}}S.hold=.55;S.k=who.k}else if(S.ta&&(S.hold-=dt)<0)S.ta=0;
  const w=S.ta?7.5*(S.k||1):2.6;S.v+=((S.ta-S.a)*w*w*.55-S.v*w*1.35)*dt;const a0=S.a;S.a+=S.v*dt;if(!S.ta&&!who&&Math.abs(S.a)<.02&&Math.abs(S.v)<.25){if(!S.dcol){doorCol(q,true);if(hyp(p.x-c[0],p.z-c[1])<26)G.audio.play('door_close',{pos:{x:c[0],y:1.2,z:c[1]},vol:.28})}S.a=S.v=0}if(S.a!==a0)turnLeaf(S)}
// panes follow the state of the painted ones: glass.js cracks and smashes those
function glassTick(q){const S=q.S;for(const g of S.glass.list){if(!g.pane||!G.glass?.state)continue;const st=G.glass.state(g.pane);if(st===g.st)continue;g.st=st;const at=g.me.geometry.attributes.aQ;for(let i=g.j*4;i<g.j*4+4;i++)at.setZ(i,st);at.needsUpdate=true;if(st===2){if(g.col){G.phys.drop(g.col);g.col=null}S.broken=true;H_.scareAll?.(S)}}}
// what is too small to be seen from here is left out; from behind or above the front nothing of the room is drawn at all
const KQ={low:.0052,medium:.0034,high:.0022};
function cutTick(q){const S=q.S,c=G.camera.position,[x,z]=loc(q,c.x,c.z),D=q.o.D+T,dx=Math.max(0,-x,x-q.o.W),dz=Math.max(0,-z,z-D),d=hyp(dx,dz,Math.max(0,c.y-3.2)),vis=z>D-.02||d<.05||S===G.room||inn(q,c.x,c.z)>0;S.group.visible=vis&&!G.inside;if(!vis)return;const r=d<2?0:d*(KQ[G.engine?.name]??KQ.medium);for(const p of S.parts){let n=p.all;if(r&&p.N.length&&p.R[p.R.length-1]<r){let a=0,b=p.R.length;while(a<b){const m=a+b>>1;p.R[m]>=r?a=m+1:b=m}n=a?p.N[a-1]:0}p.me.geometry.setDrawRange(0,n)}}
function enterRoom(S){const was=G.room||null;if(was===S)return;G.room=S;G.bus.emit('room',S,was);if(S){S.t=0;S.lvl0=G.heat.lvl}}
/** called once a frame. Off while he is in a room below the map */
export function updateStreetRooms(dt){const t0=performance.now(),j=job;tickAll(dt);if(G.street&&!j)G.street.ms=(G.street.ms||0)*.95+(performance.now()-t0)*.05}
function tickAll(dt){if(!ready)return;const pl=G.player,p=G.focus||pl?.ch?.pos;if(!p)return;if(G.inside||G.cine&&p.y<-30){if(G.room)enterRoom(null);return}const c=Q();
  if((tk-=dt)<0){tk=.25;const cam=G.camera.position;for(const q of ALL)q.ds=Math.min(hyp(q.out[0]-p.x,q.out[2]-p.z),hyp(q.out[0]-cam.x,q.out[2]-cam.z)+4);const fast=pl.vehicle&&Math.abs(pl.vehicle.spd||0)>9;near=ALL.filter(q=>q.ds<c.build&&!q.bad).sort((a,b)=>a.ds-b.ds).slice(0,c.n);
    for(const q of[...OPEN])if(q.ds>c.drop||!near.includes(q)&&OPEN.length>=c.n&&near.some(n=>n.S&&!n.on&&n.ds<q.ds-9)||q.D.b.gone)if(G.room!==q.S)hide(q);
    for(const q of near)if(q.S&&!q.on&&q.ds<c.show&&OPEN.length<c.n){const t=performance.now();show(q);mark('show',t)}
    if(!job){const q=near.find(q=>!q.S);if(q&&(!fast||q.ds<16)){while(CACHE.length>=c.keep){const f=CACHE.filter(q=>!q.on).sort((a,b)=>b.ds-a.ds)[0];if(!f)break;const t=performance.now();drop(f);mark('drop',t)}job={q,g:make(q)}}}}
  if(job){const d=job.q.ds;step(d<5?14:d<12?8:d<24?5:3.2)}
  if(!OPEN.length){if(G.room)enterRoom(null);return}const W=G.weather;{const d=clamp(W.day,0,1),U=ROOMU;U.day.value.setRGB(lerp(.1,1.55,d),lerp(.13,1.7,d),lerp(.2,1.9,d));U.night.value=d>.35?0:1;U.t.value=G.time;U.snow.value=clamp(W.cur?.snow??.4,0,1)}glassMat().uniforms.uCold.value=damp(glassMat().uniforms.uCold.value,.35+.5*clamp(W.cur?.snow??.4,0,1),.2,dt);let here=null;const a=pl.ch.pos;
  for(const q of[...OPEN]){const S=q.S;const i=inn(q,a.x,a.z);if((i===1||i===2&&G.room===S&&loc(q,a.x,a.z)[1]<q.o.D+T)&&!pl.vehicle&&a.y<FY+q.o.h&&a.y>-1)here=S;doorTick(q,dt,a);if((S.cutT-=dt)<0||q.ds<6){S.cutT=.12;cutTick(q)}if((S.gT=(S.gT||0)-dt)<0){S.gT=.2;light(S,q);glassTick(q);lamps(S,q.ds<20)}if(S.group.visible)S.update(q.ds<16?dt:0);people(q,dt);if(S.manned&&q.ds<26)H_.live(S,dt)}
  enterRoom(here)}
// ================= people =================
// the keeper is there as long as the shop is open; customers are people of the street who come in, look, pay and go on their way
function people(q,dt){const S=q.S;if((S.popT-=dt)>0)return;S.popT=.5;const c=Q(),near=q.ds<(c.n>2?40:32),as=S.dark?2:1;if(S.manned&&S.manned!==as&&G.room!==S&&q.ds>9)empty(S);
  if(!S.manned){if(near||G.room===S){S.manned=as;const t=performance.now();H_.man(S,q.D);mark('man',t);S.popT=.2;S.pn=!S.dark&&S.browse.length>3?2+(Math.random()*(c.n>2?3:2)|0):!S.dark&&S.browse.length?1+(Math.random()*2|0):0}return}if(!near&&q.ds>48){empty(S);return}if(S.dark)return;
  S.cust=S.cust.filter(n=>!n.gone&&!n.dead&&n.life?.k==='shop'&&n.life.S===S);tend(S);
  if(S.pn>0&&q.ds>4){S.pn--;const s=freeSpot(S);if(s&&G.life){const t=performance.now(),n=G.spawner.make(G.spawner.folk({x:q.out[0],z:q.out[2]}),{x:s.x,y:FY,z:s.z},{state:'life',yaw:s.yaw});n.amb=true;G.life.who?.(n);visit(S,n,s,true);mark('cust',t)}return}
  if(S.browse.length&&S.cust.length<(c.n>2?4:3)&&(S.inT=(S.inT??rand(6,16))-.5)<0&&!G.heat.lvl){S.inT=rand(14,34);const l=G.npcs.filter(n=>n.amb&&!n.jay&&!n.dead&&!n.gone&&!n.vehicle&&!n.rx&&!n.mate&&!n.held&&n.life?.k==='route'&&!n.life.ho&&hyp(n.ch.pos.x-q.out[0],n.ch.pos.z-q.out[2])<26);if(l.length){const n=l.sort((a,b)=>hyp(a.ch.pos.x-q.out[0],a.ch.pos.z-q.out[2])-hyp(b.ch.pos.x-q.out[0],b.ch.pos.z-q.out[2]))[0];G.life.leave(n);visit(S,n)}}}
/** between customers the keeper puts things right on the shelf behind, writes at the counter, looks out of the window */
function tend(S){const K=S.keeper;if(!K||K.dead||K.gone||K.hup||K.out||K.wnd||K.asleep||K.scaredT>0||K.d>26||K.talk>G.time||!S.pay||G.heat.lvl>1)return;const p=K.ch.pos,T=S.kt??={t:rand(1,4),m:0,g:1};if(S.payer||K.d<2.2){if(T.m){T.m=0;K.face=null}return}
  if((T.t-=.5)<0){T.t=rand(4,11);T.m=(T.m+1+(Math.random()*3|0))%4;if(!T.m)K.face=null}if(!T.m)return;const dx=S.pay.x-p.x,dz=S.pay.z-p.z,o=S.street.out;K.face=T.m===1?{x:p.x-dx*3,z:p.z-dz*3}:T.m===2?{x:p.x+dx*3,z:p.z+dz*3}:{x:o[0],z:o[2]};if(T.m<3&&(T.g-=.5)<0){T.g=rand(1.8,4);if(K.ch.has?.('use')&&K.ch.gesture)K.ch.gesture('use')}}
const freeSpot=S=>{const l=S.browse.filter(s=>!s.by||s.by.gone||s.by.dead||s.by.life?.s!==s);return l.length?pick(l):null};
function visit(S,n,s,now){G.life.RUN.shop??=RUNshop;n.life={k:'shop',S,s:s||null,st:now?2:0,n:1+(Math.random()*3|0),t:now?rand(3,14):0,rel:()=>{if(n.life?.s)n.life.s.by=null;if(S.payer===n)S.payer=null}};if(s)s.by=n;S.cust.push(n)}
/** routine of a customer, run by life.js */
function RUNshop(n,j,dt){const S=j.S,q=S.street,p=n.ch.pos;if(!S.on||(S.shut||S.dark)&&j.st<1){G.life.leave(n);if(!q.on&&hyp(p.x-q.cx,p.z-q.cz)<9&&n.d>30){n.remove();return}G.life.goOn(n);return}
  const to=(x,z,r=.34)=>{const d=hyp(x-p.x,z-p.z);if(d<r)return true;if((j.w=(j.w||0)+dt)>22){j.w=0;return true}n.goal(x,z,j.st===4||j.st===0?1.35:.95);return false};
  if(j.st===0){if(to(q.out[0],q.out[2],.7)){j.st=1;j.w=0}return}
  if(j.st===1){if(!j.s){const s=freeSpot(S);if(!s){j.st=4;return}j.s=s;s.by=n}if(to(j.s.x,j.s.z)){j.st=2;j.w=0;j.t=rand(6,15);j.g=rand(1.2,3)}return}
  if(j.st===2){n.path=null;n.face={x:p.x+Math.sin(j.s.yaw)*3,z:p.z+Math.cos(j.s.yaw)*3};if((j.g=(j.g??2)-dt)<0&&n.d<26){j.g=rand(3,7);const c=pick(['use','PickUp_Table','reach']);if(n.ch.has?.('use')&&n.ch.gesture)n.ch.gesture('use');else if(n.ch.has?.(c))n.ch.play(c,{fade:.3})}if((j.t-=dt)<0){j.s.by=null;j.s=null;j.st=--j.n>0?1:S.pay&&S.keeper&&!S.keeper.dead&&!S.keeper.gone?3:4}return}
  if(j.st===3){if(S.payer&&S.payer!==n&&!S.payer.gone&&S.payer.life?.S===S){if(S.line&&to(S.line.x,S.line.z)){n.path=null;n.face=S.pay}if((j.q=(j.q||0)+dt)>30)j.st=4;return}S.payer=n;if(!j.p){if(to(S.pay.x,S.pay.z)){j.p=1;j.t=rand(4.5,8);j.w=0}return}n.path=null;const K=S.keeper;if(!K||K.dead||K.gone||K.scaredT>0){S.payer=null;j.st=4;return}n.face=K.ch.pos;if(j.p===1&&j.t<4.2){j.p=2;K.glance?.(p,4);if(n.d<12&&!(K.constructor.bk>G.time)){const l=LINES.pay;if(l?.length){const e=pick(l);K.speak(e[0],2);setTimeout(()=>{if(!n.gone&&!n.dead&&n.life===j&&n.d<12){n.mute=0;n.speak(e[1],1.5)}},1900)}}if(n.d<22)G.audio.play('cash',{pos:K.ch.pos,vol:.22})}if((j.t-=dt)<0){S.payer=null;j.st=4;j.bag=1}return}
  if(j.st===4){if(to(q.out[0],q.out[2],.6)){S.cust=S.cust.filter(m=>m!==n);G.life.leave(n);G.life.goOn(n)}}}
function empty(S){if(S.manned){S.manned=0;H_.unman(S)}const q=S.street;for(const n of S.cust)if(!n.gone&&n.life?.S===S){if(inn(q,n.ch.pos.x,n.ch.pos.z)&&n.d>24)n.remove();else{n.life=null;n.path=null}}S.cust=[];S.payer=null}
// ================= ways through the door for everybody =================
// The city grid knows houses as closed. On its instance the four questions people ask are answered from the room's own half-metre grid where there is one
function overlay(){const g=G.nav;if(!g||g.street)return;g.street=1;const o={path:g.path.bind(g),line:g.line.bind(g),blocked:g.blocked.bind(g)},at=(x,z)=>{for(const q of OPEN){const i=inn(q,x,z);if(i)return[q,i]}return null};
  const dr=(q,z)=>wld(q,q.o.door.x,q.o.D+z);
  g.blocked=(x,z)=>{if(OPEN.length){const a=at(x,z);if(a){if(a[1]===2)return false;const[u,v]=loc(a[0],x,z);if(Math.abs(u-a[0].o.door.x)<.5&&v>a[0].o.D-.6)return false;return a[0].S.nav.blocked(x,z)}}return o.blocked(x,z)};
  g.line=(ax,az,bx,bz)=>{if(OPEN.length){const a=at(ax,az),b=at(bx,bz);if(a||b){if(!a||!b||a[0]!==b[0])return false;if(a[1]===2&&b[1]===2)return true;return a[1]===1&&b[1]===1&&a[0].S.nav.line(ax,az,bx,bz)}}return o.line(ax,az,bx,bz)};
  g.path=(ax,az,bx,bz,max)=>{if(!OPEN.length)return o.path(ax,az,bx,bz,max);const a=at(ax,az),b=at(bx,bz);if(!a&&!b)return o.path(ax,az,bx,bz,max);if(a&&b&&a[0]===b[0]){if(a[1]===1&&b[1]===1)return a[0].S.nav.path(ax,az,bx,bz,4000);if(a[1]===2&&b[1]===2)return[[bx,bz]]}
    const out=[];let x=ax,z=az;if(a&&!(b&&b[0]===a[0])){const q=a[0];if(a[1]===1){const i=dr(q,-.75),l=q.S.nav.path(ax,az,i[0],i[1],4000);if(!l)return null;out.push(...l)}const e=dr(q,T+1.15);out.push(e);[x,z]=e}
    if(b){const q=b[0];if(q.S.shut&&!(a&&a[0]===q))return null;const e=dr(q,T+1.15),i=dr(q,-.75);if(a&&a[0]===q){/* between the room and its own step */if(a[1]===1){const l=q.S.nav.path(ax,az,i[0],i[1],4000);if(!l)return null;out.push(...l,[bx,bz]);return out}}else{if(hyp(e[0]-x,e[1]-z)>.8){const l=o.path(x,z,e[0],e[1],max);if(l)out.push(...l);/* the town's grid says nothing about steps shorter than its own cells */else if(hyp(e[0]-x,e[1]-z)>7)return null}out.push(e)}if(b[1]===1){out.push(i);const l=q.S.nav.path(i[0],i[1],bx,bz,4000);if(!l)return null;out.push(...l)}else out.push([bx,bz]);return out}
    const l=o.path(x,z,bx,bz,max);if(l)out.push(...l);return out}}
