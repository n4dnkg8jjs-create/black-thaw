// The Second Heart. A Bheem has two hearts, and the second can run ahead of the first for a few seconds.
// The world does not simply slow down: it moves in beats. Between two beats it all but stands still, and that is the moment to shoot;
// with every beat it lurches on. The longer he keeps it up the faster the beat, and afterwards his hands shake.
// While it beats he sees the pulse of everybody near, through walls as well: fear beats fast, a dying heart stumbles, and his own kind have two.
import * as THREE from 'three';
import {G} from '../core/game.js';import {clamp,damp,smooth} from '../core/util.js';
const MAX=28,V=new THREE.Vector3(),S={on:false,k:0,charge:1,ready:true,beat:0,shake:0,still:0,hz:1,left:0,thuds:true};
let ph=0,run=0,blk=0,pts=null,loop=null,snd=0;
const has=k=>G.perk?.(k),LEN=()=>has('heart3')?8.5:has('heart2')?7:5.5,FILL=()=>has('heart2')?24:32;
// a double thud: strong, then weaker, then a long still part
const thud=p=>Math.exp(-((p-.10)**2)/.0022)+.62*Math.exp(-((p-.30)**2)/.0030);
function points(){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(MAX*6),3).setUsage(THREE.DynamicDrawUsage));g.setAttribute('q',new THREE.BufferAttribute(new Float32Array(MAX*8),4).setUsage(THREE.DynamicDrawUsage));
  // q: beat now 0..1, size, colour (0 calm, 1 afraid, 2 hostile, 3 own kind), fade
  const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,depthTest:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,uniforms:{h:{value:1},k:{value:0}},
   vertexShader:'attribute vec4 q;uniform float h;varying vec4 v;void main(){v=q;vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=clamp(h*projectionMatrix[1][1]*.5*q.y*(.62+.55*q.x)/max(.5,-p.z),5.,260.);}',
   fragmentShader:`uniform float k;varying vec4 v;void main(){vec2 u=(gl_PointCoord-.5)*2.;u.y=-u.y;float r=length(u);if(r>1.)discard;
    // the muscle itself, leaning like a real one, the vessels around it, and a ring that runs outward with every beat
    vec2 e=vec2(u.x*.86-u.y*.42,u.x*.42+u.y*.86);float b=1.-smoothstep(.10,.36,length(e*vec2(1.25,.95)));float ring=smoothstep(.10,.0,abs(r-(.95-.6*v.x)))*v.x;float a=atan(u.y,u.x);float vein=smoothstep(.93,1.,abs(sin(a*2.5+sin(r*9.)*.45)))*smoothstep(.95,.25,r)*smoothstep(.15,.35,r);
    vec3 c=v.z<.5?vec3(.95,.55,.42):v.z<1.5?vec3(1.,.72,.30):v.z<2.5?vec3(1.,.13,.08):vec3(.45,.95,.60);
    float i=b*(.35+.85*v.x)+ring*.35+vein*(.10+.30*v.x);i*=v.w*k;gl_FragColor=vec4(c*i,min(1.,b*.45*v.w*k));}`});
  pts=new THREE.Points(g,m);pts.frustumCulled=false;pts.renderOrder=9;pts.visible=false;G.scene.add(pts)}
const kin=n=>!!(n.bheem||n.o?.bheem||n.def?.bheem||n.ch?.bheem||/bheem|council/.test(n.kind||''));
// how fast this heart goes and how well
const rate=n=>n.hb?n.hb:n.wnd||n.out?n.out?.9:.75+.35*Math.sin(G.rt*1.7+(n.sid||0)):n.rx||n.state==='flee'||n.shock>0?2.6:n.state==='combat'||n.fight?2.1:n.jay?1.25:1.1+((n.ch.seed||0)%1)*.3;
const toggle=()=>{const P=G.player;if(S.on){end();return}if(P.dead||P.vehicle?.d.heli||G.cine||P.swim)return;if(S.charge<(run>0?0:.35)){P.why?.('Your heart needs rest');G.audio.play('ui_deny',{vol:.4});return}S.on=true;run=0;ph=.02;G.audio.play('heartbeat',{vol:1,rate:.75});G.bus.emit('sense',true)};
function end(){if(!S.on)return;S.on=false;const used=clamp(run/LEN(),0,1);S.shake=Math.max(S.shake,(.25+.75*used)*(has('heart3')?.45:1));S.shakeT=S.shake;G.audio.play('gasp',{vol:.5});G.bus.emit('sense',false)}
// a blink: a very short pause for a counter blow
S.blink=t=>{blk=Math.max(blk,t)};S.toggle=toggle;S.end=end;
export function initSense(){G.sense=S;points();G.bus.on('playerDead',()=>{end();S.shake=0});G.bus.on('restored',()=>{S.on=false;S.k=S.shake=0;S.charge=1;blk=0});G.bus.on('npcDead',(n,src)=>{if(src===G.player&&S.on&&has('heart3'))S.charge=Math.min(1,S.charge+.12)})}
export function updateSense(rd){const P=G.player,I=G.input;if(!P)return;if(G.cine||P.dead){if(S.on)end();S.k=0;if(S.gr){const q=G.engine.grade;q.uSat.value=S.gr[0];q.uVig.value=S.gr[1];q.uTint.value.copy(S.gr[2]);S.gr=null}G.timeScale=1;pts&&(pts.visible=false);return}
  if(I.hit.has('sense')&&!I.capture&&!G.ui?.modal)toggle();
  if(S.on){run+=rd;S.charge=Math.max(0,S.charge-rd/LEN());if(S.charge<=0)end()}else if(S.charge<1){const calm=P.lastHurt>4&&Math.hypot(P.ch.vel.x,P.ch.vel.z)<1?1.8:1;S.charge=Math.min(1,S.charge+rd/FILL()*calm)}
  S.ready=S.charge>=.35;S.left=S.charge*LEN();S.k=damp(S.k,S.on?1:0,S.on?11:6,rd);if(S.k<.002)S.k=0;
  S.shake=S.on?Math.max(0,S.shake-rd*.5):Math.max(0,S.shake-rd/(has('heart3')?4:7)*Math.max(.3,S.shakeT||1));
  let ts=1;if(S.k>0){S.hz=.78+.55*smooth(0,1,run/LEN());ph+=rd*S.hz;if(ph>=1){ph-=1;if(S.on)G.audio.play('heartbeat',{vol:.9,rate:.8+.25*run/LEN()})}const b=Math.min(1,thud(ph));S.beat=b;S.still=S.k*(1-smooth(.05,.3,b));ts=1-S.k*(1-(.13+.42*b))}else{S.beat=0;S.still=0;ph=0}
  if(blk>0){blk-=rd;ts=Math.min(ts,.28)}G.timeScale=ts;
  // colour drains away and comes back a little with every beat; the edges close in
  const gr=G.engine?.grade;if(gr?.uSat&&(S.k>0||S.gr)){if(!S.gr)S.gr=[gr.uSat.value,gr.uVig.value,gr.uTint.value.clone()];const k=S.k,g=S.gr;gr.uSat.value=g[0]*(1-k*(.72-.3*S.beat));gr.uVig.value=g[1]+k*(.30+.22*S.beat);gr.uTint.value.setRGB(g[2].r*(1+.05*k),g[2].g*(1-.02*k),g[2].b*(1-.05*k));if(!S.k){gr.uSat.value=g[0];gr.uVig.value=g[1];gr.uTint.value.copy(g[2]);S.gr=null}}
  // ---- the hearts of the others ----
  if(!pts)return;pts.visible=S.k>.02;if(!pts.visible)return;const c=G.camera.position,A=pts.geometry.attributes,X=A.position.array,Q=A.q.array;let n=0;const L=G.npcs.filter(o=>!o.dead&&!o.gone&&!o.ch.isMelted).map(o=>[o,o.ch.pos.distanceToSquared(c)]).filter(o=>o[1]<2500).sort((a,b)=>a[1]-b[1]);
  for(const[o,d2]of L){if(n>=MAX)break;const f=clamp(1.15-Math.sqrt(d2)/50,0,1);if(f<=0)break;o.sid??=Math.random()*9;o.pp=((o.pp??Math.random())+(G.dt||rd)*rate(o)*1.4)%1;const own=kin(o),b=Math.min(1,thud(o.pp)),col=o.hb?1:own?3:o.hostile||o.jay?2:o.rx||o.state==='flee'?1:0;o.ch.bone('spine_03',V);const y=o.ch.yaw,rx=Math.cos(y),rz=-Math.sin(y);
    const put=(s,u,bb,sz)=>{const i=n++;X[i*3]=V.x+rx*s;X[i*3+1]=V.y+u;X[i*3+2]=V.z+rz*s;Q[i*4]=bb;Q[i*4+1]=sz;Q[i*4+2]=col;Q[i*4+3]=f};put(.045,.05,b,.5);if(own&&n<MAX)put(-.05,-.10,Math.min(1,thud((o.pp+.5)%1)),.42)}
  pts.geometry.setDrawRange(0,n);A.position.needsUpdate=A.q.needsUpdate=true;pts.material.uniforms.h.value=(G.engine?.r?.domElement||document.querySelector('canvas')).height;pts.material.uniforms.k.value=S.k}
