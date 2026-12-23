// Flames: every fire in the world is one list, drawn as one instanced set of shader cards, with embers, lit smoke, light, scorch, melt and spread.
import * as THREE from 'three';
import {G} from '../core/game.js';import {rand,clamp,damp} from '../core/util.js';import {waterAt} from '../world/water.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),MAX=150;
function noiseTex(){const S=128,d=new Uint8Array(S*S*4),h=(x,y,s,k)=>{x=((x%s)+s)%s;y=((y%s)+s)%s;const v=Math.sin(x*127.1+y*311.7+k*74.7)*43758.5453;return v-Math.floor(v)},n=(x,y,s,k)=>{const i=Math.floor(x),j=Math.floor(y),f=x-i,g=y-j,u=f*f*(3-2*f),v=g*g*(3-2*g);return(h(i,j,s,k)*(1-u)+h(i+1,j,s,k)*u)*(1-v)+(h(i,j+1,s,k)*(1-u)+h(i+1,j+1,s,k)*u)*v};
  for(let j=0;j<S;j++)for(let i=0;i<S;i++){const x=i/S,y=j/S,o=(j*S+i)*4;for(let k=0;k<2;k++){let a=0;for(const[s,w]of k?[[8,.5],[16,.3],[32,.2]]:[[4,.55],[8,.3],[16,.15]])a+=w*n(x*s,y*s,s,k*9+s);d[o+k]=clamp((a-.5)*1.5+.5,0,1)*255}d[o+3]=255}
  const t=new THREE.DataTexture(d,S,S);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.minFilter=t.magFilter=THREE.LinearFilter;t.needsUpdate=true;return t}
let S=null;
export function initFire(){const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([-1,0,0,1,0,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3]);const iP=new THREE.InstancedBufferAttribute(new Float32Array(MAX*4),4),iQ=new THREE.InstancedBufferAttribute(new Float32Array(MAX*4),4);for(const a of[iP,iQ])a.setUsage(THREE.DynamicDrawUsage);g.setAttribute('iP',iP);g.setAttribute('iQ',iQ);g.instanceCount=0;
  const U={tN:{value:noiseTex()},uT:{value:0},wd:{value:new THREE.Vector2()},fd:{value:0}};
  const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,uniforms:U,
   vertexShader:`attribute vec4 iP,iQ;uniform float uT;uniform vec2 wd;varying vec2 u;varying float s,k,z,asp,bd;void main(){u=position.xy;bd=step(.01,iQ.w);s=iQ.x;k=iQ.z;asp=iP.w/max(.05,iQ.y);vec3 c=cameraPosition-iP.xyz;vec3 r=normalize(vec3(c.z,0.,-c.x)+1e-5);float v=position.y;vec3 p=iP.xyz+r*position.x*iQ.y*.5+vec3(0.,v*iP.w,0.);
   // seen from above a card would vanish, so lean it back
   vec3 f=normalize(vec3(c.x,0.,c.z)+1e-5);float st=clamp((c.y-iP.w*.5)/max(.5,length(c)),0.,1.);p-=f*v*iP.w*st*.75;
   p.xz+=wd*v*v*iP.w*.16+r.xz*(sin(uT*2.3+s*40.)*.10)*v*v*iP.w;p.xz+=f.xz*iQ.w;vec4 q=viewMatrix*vec4(p,1.);z=-q.z;gl_Position=projectionMatrix*q;}`,
   fragmentShader:`uniform sampler2D tN;uniform float uT,fd;varying vec2 u;varying float s,k,z,asp,bd;
   void main(){float v=u.y,t=uT*(.75+.35*fract(s*5.3));float n1=texture2D(tN,vec2(u.x*.22+s*3.7,v*.30*asp*.6-t*.62)).r,n2=texture2D(tN,vec2(u.x*.34+s*9.1+n1*.12,v*.52*asp*.6-t*1.02)).g,n3=texture2D(tN,vec2(u.x*.8-s*4.,v*.9*asp*.6-t*1.5)).g;
    float x=u.x+(n1-.5)*(.25+1.35*v);
    float w=mix(.80,.16,pow(v,.72))*(.72+.28*smoothstep(0.,.14,v)); // teardrop
    float d=1.-abs(x)/w;d=min(d,1.);d-=v*.42;d+=(n2-.5)*(.7+1.35*v)+(n3-.5)*.42*v;d*=smoothstep(1.,.72,v+(n3-.5)*.25);
    // on a body there is no ground to stand on: the foot of the flame is round and ragged, never a straight edge
    d-=bd*1.3*smoothstep(.20,.0,v-(1.-x*x)*.13+(n2-.5)*.20+(n3-.5)*.10);d+=bd*.10;
    // tongues that tear off near the top
    d-=smoothstep(.45,.95,v)*(1.-smoothstep(.42,.60,n2))*.65;d-=(1.-k)*1.05;
    d*=smoothstep(1.,.80,abs(u.x));
    float e=smoothstep(.05,.13,d),o=smoothstep(.16,.42,d),y=smoothstep(.52,.86,d),wh=smoothstep(.88,1.16,d);if(e<.01)discard;
    vec3 c=mix(vec3(.42,.030,.005),vec3(1.55,.255,.020),o);c=mix(c,vec3(2.5,.95,.13),y);c=mix(c,vec3(3.2,2.0,.62),wh);c=mix(c,vec3(.30,.34,.95)*.7,smoothstep(.10,.0,v)*(1.-y)*.6*(1.-bd));
    float f=exp(-fd*fd*z*z),nr=smoothstep(.25,1.1,z);gl_FragColor=vec4(c*e*f*nr,e*mix(.72,.38,y)*f*nr);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}`});
  const mesh=new THREE.Mesh(g,m);mesh.frustumCulled=false;mesh.renderOrder=5;G.scene.add(mesh);
  S={L:[],mesh,U,iP,iQ,g,n:0};
  // o: {obj,local} follow something · {ch,bone} on a body · kind 'pool'|'wreck'|'engine'|'person'|'prop' · h flame height
  const add=(p,r,t,o={})=>{const f={p:V().copy(p),r,t,T:t,k:0,kind:o.kind||'pool',h:o.h||(.75+r*.55),obj:o.obj||null,local:o.local||null,ch:o.ch||null,bone:o.bone||null,who:o.who||null,src:o.src||null,cards:[],em:0,sm:0,sp:rand(.2,.6),light:null,snd:null,scorch:null,melt:null,dead:false,tick:0,air:!!o.air};
    const n=o.cards||clamp(Math.round(2.5+r*r*1.9),2,15);for(let i=0;i<n;i++){const a=i*2.399+rand(-.3,.3),d=Math.sqrt((i+.35)/n)*r*.82;f.cards.push({x:Math.cos(a)*d,z:Math.sin(a)*d*(o.len||1),y:0,s:Math.random(),w:rand(.75,1.15)*(1.15-.45*d/Math.max(r,.01)),b:null})}
    S.L.push(f);G.fx.fires.push(f);if(r>.5||o.lit)f.light=G.lights.add({x:p.x,y:p.y+.9+r*.25,z:p.z,c:0xff8436,i:0,r:12+r*4,fire:1,pri:.35});return f};
  /** a burning patch on the ground */
  S.pool=(p,r=2.2,t=9,o={})=>{const w=G.inside?null:waterAt(p.x,p.z);if(w&&p.y<w.y+.4)t=Math.min(t,3);for(const f of S.L)if(f.kind==='pool'&&!f.dead&&f.p.distanceTo(p)<Math.max(f.r,r)*.55){f.t=Math.max(f.t,t);f.T=Math.max(f.T,t);f.r=Math.max(f.r,r);return f}const f=add(p,r,t,{kind:'pool',...o});const h=G.phys.ray({x:p.x,y:p.y+.5,z:p.z},{x:0,y:-1,z:0},2.5);if(h&&!w){f.p.y=h.y+.02;const s=!G.inside&&h.n.y>.7;if(s)f.melt=G.fx.decal('melt',h,h.n,r*.9);f.scorch=G.fx.decal('scorch',h,h.n,r*.7)}G.bus.emit('fire',f);return f};
  /** fire that rides on an object: local is a point in its space */
  S.attach=(obj,local,r,t,o={})=>add(obj.localToWorld(V().copy(local)),r,t,{...o,obj,local:V().copy(local)});
  S.out=(f,fast)=>{if(f&&!f.dead)f.t=Math.min(f.t,fast?.25:1.2)};
  /** somebody catches fire. MOTION and LAW listen to bus 'burning'(who) / 'burnEnd'(who) and read ch.burning 0..1 */
  const BONES=[['spine_03',.34,.62],['pelvis',.30,.55],['Head',.17,.42],['lowerarm_l',.14,.34],['lowerarm_r',.14,.34],['calf_l',.15,.36],['calf_r',.15,.36],['upperarm_l',.16,.36],['upperarm_r',.16,.36],['spine_01',.30,.50],['thigh_l',.20,.40],['thigh_r',.20,.40]];
  S.burning=who=>S.L.find(f=>f.who===who&&!f.dead);
  S.ignite=(who,src=null,t=who===G.player?4.5:9)=>{const ch=who?.ch;if(!ch?.b||who.god||who.vehicle)return null;const w=G.inside?null:waterAt(ch.pos.x,ch.pos.z);if(w&&ch.pos.y<w.y-.4)return null;const o=S.burning(who);if(o){o.t=Math.max(o.t,t*.7);return o}const f=add(ch.pos,.5,t,{kind:'person',ch,who,src,cards:BONES.length,h:.8,lit:1});f.cards.forEach((c,i)=>{const b=BONES[i];c.b=ch.b[b[0]]||ch.b.pelvis;c.w=b[1]*2.6;c.h=b[2]*1.95});ch.burning=.01;G.audio.play(who===G.player?'grunt_hurt':'scream',{pos:ch.pos});G.bus.emit('burning',who,src);return f};
  S.douse=who=>{const f=S.burning(who);if(f)S.out(f,true)};
  S.heatAt=p=>{let h=0;for(const f of S.L)if(!f.dead){const d=Math.hypot(p.x-f.p.x,p.z-f.p.z,p.y-f.p.y);h=Math.max(h,1-(d-f.r)/(1.5+f.r))}return clamp(h,0,1)};
  G.fire=S;return S}
const T=V(),W=V();
export function updateFire(dt){if(!S)return;const L=S.L,cam=G.camera.position,wd=G.weather.wind,inn=!!G.inside;S.U.uT.value=G.time%600;S.U.fd.value=G.scene.fog.density;S.U.wd.value.set(inn?0:clamp(wd.x,-3,3),inn?0:clamp(wd.y,-3,3));let n=0;const P=S.iP.array,Q=S.iQ.array;const smokeN=G.fx.live()>700?.35:1;
  for(let j=L.length;j--;){const f=L[j];f.t-=dt;const alive=f.t>0&&!(f.ch&&!f.ch.root.parent);f.k=damp(f.k,alive?Math.min(1,f.t/1.1+.12):0,alive?3.2:5,dt);
    if(f.obj)f.p.copy(f.local).applyMatrix4(f.obj.matrixWorld);else if(f.ch)f.ch.b.pelvis.getWorldPosition(f.p);
    if(!alive&&f.k<.03){f.dead=true;f.snd?.stop();if(f.light)G.lights.remove(f.light);L.splice(j,1);const i=G.fx.fires.indexOf(f);if(i>=0)G.fx.fires.splice(i,1);if(f.who){f.ch.burning=0;G.bus.emit('burnEnd',f.who)}continue}
    const d=cam.distanceTo(f.p),k=f.k;
    // water puts it out
    f.tick-=dt;if(f.tick<0){f.tick=.35;const w=inn?null:waterAt(f.p.x,f.p.z);if(w&&f.p.y<w.y+(f.ch?.3:.02)){if(f.t>.3)G.fx.burst(f.p,8,{sp:1.2,life:1.6,s0:.4,s1:1.6,c:0xd4dde2,a:.4,k:0,up:1});f.t=Math.min(f.t,.25)}if(alive)spread(f)}
    if(f.scorch&&!f.scorch.gone){const q=1-f.t/f.T;G.fx.resize(f.scorch,f.r*(.8+1.1*Math.min(1,q*2.5)));if(f.melt)G.fx.resize(f.melt,f.r*(1.1+1.7*Math.min(1,q*1.6)))}
    if(f.light){f.light.x=f.p.x;f.light.y=f.p.y+.8+f.r*.3;f.light.z=f.p.z;f.light.i=k*(46+f.r*52)*(inn?.6:1);f.light.off=d>90}
    if(d<34&&k>.2){if(!f.snd)f.snd=G.audio.play(f.r>1?'fire_big':'fire_small',{pos:f.p,loop:true,vol:clamp(.25+f.r*.2,.2,.8)});else f.snd.set?.({pos:f.p})}else if(f.snd&&d>42){f.snd.stop();f.snd=null}
    if(d>190)continue;const g=k*(.42+f.r*.36);if(d<70)G.fx.glow(f.p.x,f.p.y+.3,f.p.z,g*2.3,g*1.15,g*.5,.30);
    // cards: far fires keep only their biggest tongues
    const step=d>75?3:d>38?2:1,big=step>1?1.35:1;for(let i=0;i<f.cards.length&&n<MAX;i+=step){const c=f.cards[i],o=n*4,pul=.82+.18*Math.sin(G.time*(5+c.s*4)+c.s*30);let h=(c.h||f.h*(.62+.6*c.w))*pul*big*(.35+.65*k);if(c.b){c.b.getWorldPosition(T);P[o]=T.x;P[o+1]=T.y-.10-h*.16;P[o+2]=T.z}else{const rk=.45+.55*k;if(f.obj&&!f.air){T.set(f.local.x+c.x*rk,f.local.y,f.local.z+c.z*rk).applyMatrix4(f.obj.matrixWorld);P[o]=T.x;P[o+1]=T.y;P[o+2]=T.z}else{P[o]=f.p.x+c.x*rk;P[o+1]=f.p.y-.04;P[o+2]=f.p.z+c.z*rk}}P[o+3]=h;Q[o]=c.s;Q[o+1]=c.b?c.w:Math.max(.35,h*.72)*c.w*big;Q[o+2]=clamp(k*1.02,0,1);Q[o+3]=c.b?.15:0;n++}
    // embers and the smoke column
    const amt=(d<45?1:d<95?.45:.15)*k;if((f.em-=dt*amt*(3+f.r*5))<0){f.em+=1;const a=Math.random()*6.283,r=Math.sqrt(Math.random())*f.r*.7;G.fx.p(f.p.x+Math.cos(a)*r,f.p.y+f.h*rand(.2,.8),f.p.z+Math.sin(a)*r,rand(-.7,.7),rand(1.4,3.6),rand(-.7,.7),rand(.8,2),rand(.018,.05),.008,Math.random()<.4?0xffd080:0xff8a34,1.6,2,-.8,.7,.01)}
    if(f.kind!=='person'&&(f.sm-=dt*(d<60?1:.5)*k*smokeN*(2+f.r*1.25))<0||f.kind==='person'&&(f.sm-=dt*2.2*k)<0){f.sm+=1;const a=Math.random()*6.283,r=Math.random()*f.r*.5,p=f.kind==='person',z=.35+f.r*.42;G.fx.p(f.p.x+Math.cos(a)*r,f.p.y+f.h*(p?.6:.75),f.p.z+Math.sin(a)*r,rand(-.25,.25),rand(1.3,2.1)*(.8+f.r*.18),rand(-.25,.25),p?rand(1.4,2.4):rand(3.6,5.6),z*(p?.7:.8),z*(p?2.2:4.6),f.kind==='wreck'||f.kind==='engine'?0x3f3935:0x4a4540,p?.36:.52,0,-.12,.32)}
    if(f.who)burn(f,dt)}
  S.n=n;S.g.instanceCount=n;S.mesh.visible=n>0;if(n)for(const a of[S.iP,S.iQ]){a.clearUpdateRanges();a.addUpdateRange(0,n*4);a.needsUpdate=true}}
// heat that jumps to people, cars and fuel
function spread(f){if(f.kind==='person'){if(f.who?.dead||Math.random()>.25)return;for(const n of G.npcs)if(n!==f.who&&!n.dead&&!n.vehicle&&n.ch.pos.distanceToSquared(f.ch.pos)<.7&&Math.random()<.3)S.ignite(n,f.src);return}
  const p=f.p,R=f.r*.8;for(const n of G.npcs){if(n.dead||n.vehicle||n.ch.burning)continue;const q=n.ch.pos;if(Math.abs(q.y-p.y)<1.4&&(q.x-p.x)**2+(q.z-p.z)**2<R*R){n.fireT=(n.fireT||0)+.35;if(n.fireT>.6){n.fireT=0;S.ignite(n,f.src)}}}
  const pl=G.player;if(pl?.ch&&!pl.dead&&!pl.vehicle&&!pl.ch.burning&&Math.abs(pl.ch.pos.y-p.y)<1.4&&Math.hypot(pl.ch.pos.x-p.x,pl.ch.pos.z-p.z)<R){pl.fireT=(pl.fireT||0)+.35;if(pl.fireT>1){pl.fireT=0;S.ignite(pl,f.src)}}
  for(const v of G.vehicles){if(v.obj===f.obj||v.sunk||v.wet)continue;const d=v.pos.distanceTo(p),r=v.d.s[2]*.75+f.r;if(d<r){v.heat=(v.heat||0)+.35*f.k*(1.3-d/r)*(v.d.armor?.3:1);if(v.heat>2.6&&!v.lit&&!v.dead)v.ignite?.(f.src)}}
  for(const o of S.L)if(o!==f&&o.kind==='fuel'&&o.p.distanceTo(p)<f.r+o.r)o.kind='pool'}
function burn(f,dt){const w=f.who,ch=f.ch;ch.burning=f.k;ch.char=Math.min(1,(ch.char||0)+dt*.12);if(w.dead){f.t=Math.min(f.t,7);return}if(w===G.player&&(w.rolling||w.swim)){f.t-=dt*(w.swim?20:3)}f.hurt=(f.hurt||0)-dt;if(f.hurt<0){f.hurt=.5;w.hurt?.(w===G.player?5:16,null,null,f.src,.4,'fire')}}
