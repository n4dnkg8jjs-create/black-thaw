// Many heads from the few that were made: every passer-by, worker, policeman, officer and soldier gets bones, nose, jaw, brows, ears, skin, hair, beard, scars
// and tiredness of his own, drawn from a fixed seed, so a person keeps his face. Nothing is loaded for it: the shader moves the points of the head that is there
// (same morphs, same bones), and a head of the same build may sit on another body. No extra draw call, no extra memory but 9 vectors for each person.
import * as THREE from 'three';
import {A,inst} from '../core/assets.js';
const V4=(a=0,b=0,c=0,d=0)=>new THREE.Vector4(a,b,c,d);
// where the eyes are in each file: [y, z]. All other places of the face are measured from there
const WE=[1.697,.070],EYE={officer:[1.702,.068],police:[1.702,.068],civ_m1:[1.706,.070],civ_f1:[1.704,.070],civ_m5:[1.716,.066],jdoc:WE,jdoc_f:WE,doctor:WE,doctor_f:WE,nurse:WE,nurse_m:WE,medic:WE,medic_f:WE,guard:WE,prisoner:WE,prisoner_f:WE,bather:WE},E0=[1.714,.0628];
// who can lend his head to whom. The bones of all are in the same places. A few necks are cut short: those only go under a high collar. A twice named head comes twice as often
const w=s=>s.split(' '),MEN=w('civ_m1 civ_m2 civ_m3 civ_m5 suit_m'),UNI=['civ_m1','civ_m3','suit_m','civ_m5','civ_m2','officer'],WOMEN=w('civ_f1 civ_f2 suit_f'),/* those who work or bathe indoors lend heads without hats */POOL={suit_m:w('suit_m suit_m civ_m3 civ_m1 civ_m5'),civ_m4:[...MEN,'civ_m4'],worker:w('worker civ_m1 civ_m2 civ_m3 civ_m4 civ_m5 suit_m'),officer:UNI,police:[...UNI,'police'],civ_f4:[...WOMEN,'civ_f4'],civ_f3:w('civ_f3 civ_f3 civ_f2 civ_f1'),suit_f:w('suit_f civ_f1'),doctor:w('doctor doctor suit_m civ_m1 civ_m3'),doctor_f:w('doctor_f doctor_f suit_f civ_f1'),nurse:w('nurse nurse civ_f1 suit_f'),nurse_m:w('nurse_m nurse_m civ_m3 civ_m1'),medic:w('medic medic civ_m1 civ_m3 suit_m'),medic_f:w('medic_f medic_f civ_f1 suit_f'),guard:w('guard guard civ_m1 civ_m5 suit_m civ_m2'),bather:w('bather bather civ_m1 suit_m civ_m3')};for(const k of MEN)POOL[k]??=MEN;for(const k of WOMEN)POOL[k]??=WOMEN;
const SOLDIER=w('civ_m2 civ_m2 civ_m3 suit_m civ_m1'),BEARDED=/^(civ_m4|worker)$/,CAP={officer:1.70,guard:1.70,worker:1.722};
// a surgical mask lies tight over nose and chin: what is under it may get smaller, not larger, and nothing grows there
const VEILED=/^jdoc/,veil=L=>{for(const k of['jaw','chin','noseL','noseW','noseO','hump','chinO','cheek','skull','high'])L[k]=Math.min(0,L[k]);L.neck*=.4;L.side=0;L.ear=Math.min(0,L.ear);L.beard=L.tash=0};
/** a cap that belongs to the uniform stays when a head is lent */
export const OWNHAT=/^(officer|police|worker|guard)$/;
export const FACED=/^(civ_|suit_|jdoc|doctor|nurse|medic|guard|prisoner|bather|worker$|officer$|police$|trooper$)/;
const gen=s=>{let v=(s*2654435761)>>>0;return()=>{v=(v+0x6D2B79F5)|0;let t=Math.imul(v^v>>>15,1|v);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}};
export const seedOf=(p,k='')=>{let s=7;for(const q of `${k}${Math.round((p?.x||0)*4)},${Math.round((p?.z||0)*4)}`)s=(s*31+q.charCodeAt(0))%99991;return s};
// colour of the painted skin of each head (cheek, linear), and the skins people get: pale to dark
const PAINT={civ_m1:[.219,.110,.077],civ_m2:[.186,.080,.048],civ_m3:[.376,.197,.143],civ_m4:[.225,.096,.058],civ_m5:[.300,.163,.115],suit_m:[.334,.181,.128],worker:[.279,.132,.085],officer:[.204,.101,.070],police:[.168,.077,.049],civ_f1:[.249,.126,.087],civ_f2:[.122,.050,.028],civ_f3:[.361,.188,.133],civ_f4:[.338,.170,.115],suit_f:[.341,.173,.117],jdoc:[.200,.103,.075],jdoc_f:[.217,.111,.082],doctor:[.179,.091,.065],doctor_f:[.166,.072,.041],nurse:[.210,.102,.072],nurse_m:[.134,.056,.033],medic:[.174,.085,.058],medic_f:[.203,.102,.072],guard:[.174,.085,.058],prisoner:[.162,.090,.067],prisoner_f:[.186,.101,.074],bather:[.189,.092,.066]};
const SKIN=[[.390,.222,.168],[.370,.195,.140],[.360,.175,.122],[.310,.163,.115],[.265,.145,.095],[.225,.112,.070],[.150,.072,.045],[.092,.043,.028]],HAIR=[[1,1,1],[.75,.72,.7],[1.5,1.15,.8],[3.0,2.3,1.35],[2.1,1.0,.55],[2.8,2.7,2.6],[4.6,4.6,4.7],[1.2,1.05,.95]],BEARD=[[.045,.032,.024],[.030,.022,.018],[.085,.052,.030],[.13,.088,.050],[.12,.055,.026],[.15,.14,.132],[.26,.255,.25],[.065,.050,.040]];
/** what the seed gives: numbers in metres or as parts of one */
export function draw(id,seed){const r=gen(seed+11),f=/_f\d?$/.test(id),n=(a=1)=>(r()+r()+r()-1.5)/1.5*a/* most are ordinary, few extreme */,soldier=id==='trooper',uni=soldier||/officer|police|guard/.test(id),old=Math.max(0,r()*1.5-(uni?.75:.45)),k=f?.85:1.15;
  const L={f,old,skull:n(.062),high:n(.085),jaw:n(.17)*k,chin:n(.011)*k,cheek:n(.11),hollow:n(.0055)+old*.0018,noseL:n(.0075)*k,noseW:n(.36)*k,noseO:n(.0062)*k,hump:n(.0042)*k,brow:n(.0045)*k,browY:n(.0052),browA:n(.09),mouth:n(.20),lip:n(.20)-old*.08,ear:n(.012),neck:n(.10),lid:Math.max(0,n(.0030))+old*.0010,chinO:n(.0075)*k,side:n(.0022)};
  let s=r()*100|0;L.tone=s<26?0:s<46?1:s<62?2:s<78?3:s<87?4:s<94?5:s<98?6:7;L.hair=old>.62?(r()<.6?6:5):old>.35&&r()<.5?5:L.tone>5?1:[0,0,1,1,2,3,4,7][r()*8|0];
  const b=r();L.stub=f?0:.10+r()*.45;L.beard=f?0:uni&&!soldier?(b<.86?0:.5):b<(soldier?.62:.5)?0:.45+r()*.55;L.tash=f?0:L.beard>0?(r()<.85?1:0):r()<.16?1:0;if(L.beard||L.tash)L.stub=.4;
  L.bags=.12+r()*.45+old*.35;L.red=.05+r()*(id==='worker'||old>.3?.55:.3);L.freck=L.tone<3&&r()<.2?.5+r()*.5:0;L.lines=old*.9+(uni?0:r()*.1);const q=r();L.scar=q<(f?.05:.17)?1+(r()*5|0):0;L.soot=id==='worker'?r()*.8:id==='trooper'?r()*.3:r()<.06?.4:0;L.iris=r()*4|0;L.swap=r();L.hat=[[1,1,1],[.55,.6,.7],[1.25,.75,.6],[.7,.8,.62],[1.35,1.2,.95],[.5,.48,.46]][r()*6|0];if(soldier)L.hat=[.5,.54,.6];L.open=soldier&&r()<.42;/* last of all, so that nobody known changes his face */L.tall=uni?1+n(.022):f?.985+n(.042):1+n(.048);L.fat=soldier?0:uni?n(.05):Math.max(-.09,n(.15)+old*.05+.02);return L}
/** ordinary people (o.soft, from the spawner) have a calm look, and there are older, rounder and softer ones among them. Those with a name are left as they are */
function soften(L,id,seed){const r=gen(seed+977),c=.5+.5*r(),f=L.f,round=/^prisoner/.test(id)?0:r()<.42?.5+.5*r():.2*r();
  L.calm=c;L.brow-=.0046*c*(f?.5:1);L.browA=L.browA*.5-.090*c;L.browY+=.0026*c;L.lid*=.8;
  L.cheek+=.13*round;L.jaw+=.13*round;L.hollow-=.0055*round;L.chin+=.0050*round;L.neck+=.085*round;L.noseO+=.0016*round;L.fat=(L.fat||0)+.05*round;if(round>.5){L.stub*=.7;L.lines*=.8}
  if(r()<.20){L.old=Math.max(L.old,.55+r()*.35);L.lines=Math.max(L.lines,L.old*.9);L.bags=Math.min(.8,L.bags+.2);if(L.hair<5)L.hair=r()<.55?6:5}}
/** the head of another one on this body, before its materials are made. All of them share the bones */
function lend(body,id,own){const S=inst('char_'+id,true),B={},cut=[];let par=null;body.traverse(x=>{if(x.isBone)B[x.name]=x;else if(x.isMesh){const n=/^(head|hat)/.test(x.name)?x.name:x.parent?.name||'';if(/^(head|hat)/.test(n)&&!(own&&/^hat/.test(n)))cut.push(x);par??=x.parent}});
  const add=[];S.traverse(x=>{if(!x.isSkinnedMesh)return;const n=/^(head|hat)/.test(x.name)?x.name:x.parent?.name;if(/^head/.test(n)||/^hat/.test(n)&&!own)add.push([x,/^head/.test(n)?'head':'hat'])});if(!add.length)return false;
  const top=par===body?body:par.parent||body,G={};for(const[x,n]of add){const bs=x.skeleton.bones.map(k=>B[k.name]);if(bs.some(k=>!k))return false;x.bind(new THREE.Skeleton(bs,x.skeleton.boneInverses),x.bindMatrix)}
  for(const x of cut)x.parent.remove(x);for(const[x,n]of add){if(!G[n]){G[n]=new THREE.Group();G[n].name=n;top.add(G[n])}G[n].add(x)}return true}
// the far picture of a soldier without his helmet: the upper part of a far person, the same points with a shorter list of triangles
const FAR={},up=(p,a,b,c)=>Math.min(p.getY(a),p.getY(b),p.getY(c))>1.57&&Math.max(Math.abs(p.getX(a)),Math.abs(p.getX(b)),Math.abs(p.getX(c)))<.13;
const pickTri=(g,want)=>{const p=g.attributes.position,I=g.index,L=[];for(let i=0;i<I.count;i+=3){const a=I.getX(i),b=I.getX(i+1),c=I.getX(i+2);if(want?up(p,a,b,c):Math.max(p.getY(a),p.getY(b),p.getY(c))<1.60)L.push(a,b,c)}if(!L.length||L.length===I.count)return L.length?g:null;const q=new THREE.BufferGeometry();for(const k in g.attributes)q.setAttribute(k,g.attributes[k]);q.setIndex(L);return q};
function farHead(id){if(FAR[id])return FAR[id];const m=A.models[`char_${id}_lod`];if(!m)return null;const out=[];m.scene.traverse(x=>{if(x.isSkinnedMesh){const q=pickTri(x.geometry,true);if(q)out.push([q,x])}});return FAR[id]=out}
/** the far model of somebody with a lent head: his own head and cap away, that of the other one on. b = bones by name, mat makes the material */
const CUT=new WeakMap();export function farSwap(list,L,b,mat,own){const H=farHead(L.head)||[];if(!H.length)return list;const out=[];let par=null;for(const x of list){par=x.parent;if(x.userData.part==='hat'){if(own)out.push(x);else x.parent?.remove(x);continue}let g=CUT.get(x.geometry);if(g===undefined)CUT.set(x.geometry,g=pickTri(x.geometry,false));if(g)x.geometry=g;out.push(x)}
  for(const[g,s]of H){if(own&&s.parent?.name==='hat'||own&&s.name==='hat')continue;const bs=s.skeleton.bones.map(k=>b[k.name]);if(bs.some(k=>!k))continue;const x=new THREE.SkinnedMesh(g,mat([].concat(s.material)[0],s));x.name='outfit';x.userData={part:'outfit'};x.bind(new THREE.Skeleton(bs,s.skeleton.boneInverses),s.bindMatrix);x.frustumCulled=x.visible=x.castShadow=false;par?.add(x);out.push(x)}return out}
// the black tube in a soldier's collar holds the helmet: without it, it is folded down
const LOW=new WeakMap();const collar=b=>b.traverse(x=>{if(!x.isSkinnedMesh||/^(head|hat)/.test(x.name)||/^(head|hat)/.test(x.parent?.name||''))return;let g=LOW.get(x.geometry);if(!g){const p=x.geometry.attributes.position,I=p.count,P=new Float32Array(I*3);let k=0;for(let i=0;i<I;i++){const X=p.getX(i),Z=p.getZ(i);let Y=p.getY(i);if(Y>1.535&&Math.hypot(X,Z+.015)<.10){Y=1.535+(Y-1.535)*.12;k++}P[i*3]=X;P[i*3+1]=Y;P[i*3+2]=Z}g=x.geometry;if(k){const o=x.geometry;g=new THREE.BufferGeometry();for(const n in o.attributes)g.setAttribute(n,o.attributes[n]);g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setIndex(o.index)}LOW.set(x.geometry,g)}x.geometry=g});
export function giveFace(ch,id,o){const L=draw(id,o.look);let head=id;const have=k=>A.models['char_'+k]&&!A.models['char_'+k].scene.userData.missing;
  if(id==='trooper'){if(!L.open)return null;head=SOLDIER[L.swap*SOLDIER.length|0];if(!have(head)||!lend(ch.body,head,false)){L.open=false;return null}ch.bareFace=true;collar(ch.body)}
  else{const P=(o.lend?[o.lend]:POOL[id]||[id]).filter(have);head=P[L.swap*P.length|0]||id;if(head!==id&&!lend(ch.body,head,OWNHAT.test(id)))head=id}
  L.head=head;if(VEILED.test(id))veil(L);else if(o.soft&&!/^(trooper|officer|police|guard)$/.test(id))soften(L,id,o.look);if(id==='bather')/* chest and shins are painted, so his face stays near them */L.tone=1+L.tone%3;if(BEARDED.test(head))L.beard=L.tash=0;const e=EYE[head]||E0,own=OWNHAT.test(id)&&head!==id;const u=ch.u;u.uCap.value=own?CAP[id]||0:0;const T=SKIN[L.tone],w=L.f?.6:1,HC=HAIR[L.hair],BC=BEARD[L.hair];
  u.uHd={value:[V4(L.skull,L.high,L.jaw,L.chin),V4(L.noseL,L.noseW,L.noseO,L.brow),V4(L.cheek,L.hollow,L.mouth,L.ear),V4(L.neck,L.lip,L.browA,L.browY),V4(L.lid,L.hump,L.chinO,L.calm||0),V4(e[0],e[1],L.side,/* bare hands belong to the skin of a head: not under gloves */head!==id&&/^(officer|police|worker|trooper|civ_m4|civ_f4)$/.test(id)?1:0),V4(L.stub,L.beard,L.tash,L.bags),V4(L.red,L.freck,L.lines,L.soot),V4(L.scar,L.iris,(o.look%97)/97,0)]};u.uHb={value:new THREE.Color(...BC)};
  {const P=PAINT[head]||SKIN[2];L.skin=new THREE.Color(...T.map((c,i)=>Math.min(2.3,Math.max(.35,c/P[i]))))}u.uSkn.value.set(L.skin.r,L.skin.g,L.skin.b,(ch.body.getObjectByName('gloves')?0:1)+(ch.body.getObjectByName('hat')?2:0));L.hairC=new THREE.Color(...HC);L.hatC=own||head===id&&/officer|police|worker|guard/.test(id)?null:new THREE.Color(...L.hat);ch.faceL=L;return L}
export const isHead=x=>/^(head|hair|hat)/.test(x?.parent?.isBone?x.name:x?.parent?.name||'')||/^(head|hair|hat)/.test(x?.name||'');
// ---- the shader ----
// d is measured from between the eyes: brow +.02, tip of the nose -.05, mouth -.08, chin -.105, ears at .09 to the side and -.07 back
export const HEAD_V=`uniform vec4 uHd[9];
float hS(float x){return exp(-x*x);}
float hG(vec3 d,vec3 c,vec3 s){d=(d-c)/s;return exp(-dot(d,d));}
float hBeard(vec3 d){float ax=abs(d.x);float by=mix(-.094,-.040,smoothstep(.022,.062,ax));/* a narrow strip runs up to the hair before the ear */by=mix(by,-.004,smoothstep(-.036,-.050,d.z));float b=smoothstep(by+.005,by-.016,d.y)*smoothstep(-.150,-.116,d.y+.25*min(0.,d.z+.02))*smoothstep(-.072,-.058,d.z);return b;}
float hTash(vec3 d){float ax=abs(d.x);return smoothstep(-.0745,-.070,d.y+ax*ax*9.)*smoothstep(-.0560,-.0610,d.y+ax*.12)*smoothstep(.037,.027,ax)*smoothstep(-.022,-.006,d.z);}
vec3 hW(vec3 p){vec3 d=p-vec3(0.,uHd[5].x,uHd[5].y);float ax=abs(d.x),sx=d.x<0.?-1.:1.,H=smoothstep(-.235,-.125,d.y),F=smoothstep(-.03,.012,d.z);
 float side=smoothstep(0.,.03,ax);
 vec3 q=d;
 q.x*=1.+H*(uHd[0].x*smoothstep(-.08,.02,d.y)+uHd[2].x*hS((d.y+.030)/.026)+uHd[0].z*hS((d.y+.092)/.036))+uHd[3].x*smoothstep(-.09,-.13,d.y)*smoothstep(-.25,-.17,d.y);
 q.y+=uHd[0].y*max(0.,d.y-.022)*step(.0,d.y);
 float ch=smoothstep(-.070,-.104,d.y)*smoothstep(-.175,-.125,d.y)*smoothstep(-.055,.0,d.z);
 q.y+=uHd[0].w*ch;q.z+=uHd[4].z*ch*smoothstep(.05,.02,ax);
 float n=hG(d,vec3(0.,-.048,.032),vec3(.020,.020,.022));
 q.y-=uHd[1].x*n;q.z+=uHd[1].z*n+uHd[4].y*hG(d,vec3(0.,-.020,.028),vec3(.011,.013,.022));q.x*=1.+uHd[1].y*hG(d,vec3(0.,-.050,.028),vec3(.022,.013,.020));q.x+=uHd[5].z*hG(d,vec3(0.,-.030,.030),vec3(.013,.026,.020));
 float b=hS((d.y-.019)/.0115)*F;
 q.z+=uHd[1].w*b;q.y+=(uHd[3].w+uHd[3].z*(ax-.035))*b*smoothstep(.006,.016,ax);
 float h=hG(vec3(ax,d.yz),vec3(.047,-.058,.004),vec3(.017,.022,.030));q.x-=sx*uHd[2].y*h;q.z-=uHd[2].y*.6*h;
 float m=hG(d,vec3(0.,-.080,.028),vec3(.034,.015,.026));q.x*=1.+uHd[2].z*m;q.y+=uHd[3].y*(d.y+.0805)*m;
 /* no sullen mouth */q.y+=uHd[4].w*.0030*hS((ax-.025)/.009)*hS((d.y+.080)/.011)*F;
 float e=smoothstep(.074,.094,ax)*smoothstep(-.025,-.055,d.z)*hS((d.y+.022)/.045);q.x+=sx*uHd[2].w*e;q.z-=.4*uHd[2].w*e;q.y+=uHd[2].w*.3*e;
 return q+vec3(0.,uHd[5].x,uHd[5].y);}
`;
export const HEAD_N=`{vec3 hn=normalize(objectNormal),ha=normalize(abs(hn.y)<.9?cross(hn,vec3(0.,1.,0.)):cross(hn,vec3(1.,0.,0.))),hb=cross(hn,ha);vec3 h0=hW(position);vec3 hc=cross(hW(position+ha*.0015)-h0,hW(position+hb*.0015)-h0);if(dot(hc,hc)>0.)objectNormal=normalize(hc)*sign(dot(hc,hn))*length(objectNormal);}`;
export const headMove=skin=>`{vec3 h1=hW(position);vec3 hm=transformed-position;transformed=h1+hm;${skin?`vec3 hd=position-vec3(0.,uHd[5].x,uHd[5].y);float bb=hBeard(hd)*uHd[6].y;float bt=hTash(hd)*uHd[6].z;transformed+=normalize(objectNormal)*(bb*.0052+bt*.0036);
 /* tired lids hang a little lower; the eyeball stays */float hl=hG(vec3(abs(hd.x),hd.yz),vec3(.035,.0085,.004),vec3(.018,.0058,.014));transformed.y-=uHd[4].x*hl;`:''}}`;
export const HEAD_F=`uniform vec4 uHd[9];uniform vec3 uHb;
float hG(vec3 d,vec3 c,vec3 s){d=(d-c)/s;return exp(-dot(d,d));}
float hSeg(vec2 p,vec2 a,vec2 b){vec2 q=p-a,r=b-a;return length(q-r*clamp(dot(q,r)/dot(r,r),0.,1.));}
`+HEAD_V.split('\n').filter(l=>/^float h(Beard|Tash)/.test(l)).join('\n')+'\n';
// skin: beard, stubble, rings under the eyes, cold cheeks, freckles, lines, scars, soot
export const HEAD_SKIN=`{vec3 d=vRest-vec3(0.,uHd[5].x,uHd[5].y);float ax=abs(d.x);vec3 da=vec3(ax,d.yz);vec3 c=diffuseColor.rgb;
 float fr=smoothstep(-.02,.02,d.z);
 c*=mix(vec3(1.),vec3(1.16,.80,.74),clamp(uHd[7].x*(hG(d,vec3(0.,-.050,.035),vec3(.016,.014,.02))+.8*hG(da,vec3(.045,-.040,.01),vec3(.022,.018,.03))),0.,1.));
 float bag=hG(da,vec3(.033,-.0165,.008),vec3(.016,.0050,.03));c*=mix(vec3(1.),vec3(.66,.60,.66),clamp(uHd[6].w*bag,0.,.85));
 /* the painted shadow under the brow and the frown between them are lighter in a calm face */c*=1.+uHd[4].w*(.55*hG(da,vec3(.031,.0125,.010),vec3(.020,.0070,.03))+.50*hG(d,vec3(0.,.012,.03),vec3(.010,.013,.03)));
 if(uHd[7].y>0.){float f=smoothstep(.70,.80,nn(vRest*420.))*(hG(da,vec3(.030,-.032,.02),vec3(.032,.022,.04)));c*=mix(vec3(1.),vec3(.70,.52,.42),f*uHd[7].y);}
 if(uHd[7].z>0.){float w=0.;w+=smoothstep(.0020,.0002,abs(d.y-.040-.0015*sin(d.x*90.+uHd[8].z*6.)))*smoothstep(.045,.03,ax);w+=smoothstep(.0020,.0002,abs(d.y-.050-.0015*sin(d.x*70.)))*smoothstep(.040,.025,ax);w+=smoothstep(.0014,.0003,hSeg(da.xy,vec2(.0205,-.052),vec2(.031,-.079)));w+=.7*smoothstep(.0009,.0002,hSeg(da.xy,vec2(.052,.001),vec2(.060,.006)))+.7*smoothstep(.0009,.0002,hSeg(da.xy,vec2(.053,-.003),vec2(.062,-.004)));c*=1.-clamp(w,0.,1.)*fr*.30*uHd[7].z;}
 if(uHd[8].x>.5){float k=uHd[8].x,sd=k<1.5?hSeg(d.xy,vec2(.030,.034),vec2(.041,.010)):k<2.5?hSeg(d.xy,vec2(-.040,-.030),vec2(-.054,-.066)):k<3.5?hSeg(d.xy,vec2(.012,-.066),vec2(.017,-.088)):k<4.5?hSeg(d.xy,vec2(-.012,.052),vec2(-.034,.040)):hSeg(d.xy,vec2(.056,-.024),vec2(.030,-.044));sd+=.0006*sin(d.y*900.);float s=smoothstep(.0024,.0007,sd)*fr;c=mix(c,c*vec3(1.22,.92,.88)+vec3(.05,.025,.02),s*.8);c*=1.-.35*smoothstep(.0012,.0,abs(sd-.0026))*fr;}
 float hn1=nn(vRest*vec3(900.,260.,900.)),hn2=nn(vRest*60.),bm=hBeard(d),tm=hTash(d);
 float st=max(bm,tm*.9);c=mix(c,c*vec3(.50,.52,.56),st*uHd[6].x*(.55+.45*nn(vRest*1500.)));
 float be=max(bm*uHd[6].y*smoothstep(.10,.55,bm*uHd[6].y+.35*(hn2-.35)),tm*uHd[6].z);c=mix(c,uHb*(.55+.95*hn1),clamp(be*1.25,0.,.96));
 if(uHd[7].w>0.){float s=smoothstep(.52,.72,nn(vRest*38.+uHd[8].z*50.)*.7+nn(vRest*110.)*.3);c*=1.-s*uHd[7].w*.6;}
 diffuseColor.rgb=c;hBe=clamp(be,0.,1.);}`;
export const HEAD_EYE=`{vec3 d=vRest-vec3(0.,uHd[5].x,uHd[5].y);float r=length(vec2(abs(d.x)-.0346,d.y));if(d.z>-.004&&r<.0066&&r>.0022){vec3 k=uHd[8].y<.5?vec3(1.):uHd[8].y<1.5?vec3(.80,1.0,1.35):uHd[8].y<2.5?vec3(1.25,.92,.62):vec3(.88,1.12,.80);diffuseColor.rgb*=k;}}`;
