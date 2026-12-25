// The lecture at the Kungs Theatre (m18): rows of chairs, a screen on which the film really runs, the projector with its beam, the man at the
// lectern, and people who sit, look, get up and clap. Built when he comes in, thrown away with the room.
import * as THREE from 'three';
import {G} from '../core/game.js';import {Batch} from '../core/util.js';import {M} from './materials.js';import {makers} from '../actors/anim.js';import {makePose} from '../actors/keys.js';import {POSES} from '../actors/poses.js';
const PI=Math.PI,F=()=>G.state?.flags||{};
// ---- clapping: two flat hands before the chest, three speeds, so that a room full of people is never in step ----
{const h=a=>({L:[.035+a,-.09,.34,-.35,.62,.70,-1,-.1,.1],R:[-.035-a,-.06,.35,.35,.55,.75,1,-.1,.1],le:[1,-.7,-.2],re:[-1,-.7,-.2]});
 [.34,.40,.29].forEach((d,i)=>{const n='applaud'+i;makers.set(n,()=>makePose(n,{loop:1,d,n:.004,k:[{t:0,...h(.115),h:[.03,0,0]},{t:d*.42,e:'i',...h(0),h:[.05,.02,0]},{t:d*.58,...h(.02)}]}));POSES[n]={c:n,u:1,l:1,H:'open'}})}
// and its sound: every pair of hands is a short crack with a colour of its own
let clapBuf=null;const applause=()=>{const A=G.audio,c=A?.ctx,to=A?.bus?.sfx;if(!c||!to)return null;if(!clapBuf){const r=c.sampleRate,n=r*7|0;clapBuf=c.createBuffer(2,n,r);const l=clapBuf.getChannelData(0),q=clapBuf.getChannelData(1);
  for(let p=0;p<34;p++){const rate=2.5+Math.random()*1.7,pan=.15+Math.random()*.7,f=700+Math.random()*1300,k=.10+Math.random()*.16;let t=Math.random()*.5;while(t<6.95){const s=t*r|0,m=Math.min(n-s,r*.035|0),v=k*(.7+Math.random()*.6);let a=0,b=0;for(let i=0;i<m;i++){const e=Math.exp(-i/(r*.0055)),w=Math.random()*2-1;a+=(w-a)*.55;b+=(a-b)*(f/r*6.28*.9);const y=(a-b)*e*v;l[s+i]+=y*(1-pan);q[s+i]+=y*pan}t+=(1/rate)*(.9+Math.random()*.2)}}}
  const s=c.createBufferSource(),g=c.createGain();s.buffer=clapBuf;s.loop=true;g.gain.value=0;s.connect(g);g.connect(to);s.start();return{vol(v,t=.6){g.gain.setTargetAtTime(v,c.currentTime,t)},stop(){try{g.gain.setTargetAtTime(0,c.currentTime,.12);s.stop(c.currentTime+.6)}catch(e){}}}};
// ---- the furniture. The screen stands at the west end, everybody looks at it ----
const SX=-15.4,CZ=-11,ROWS=[-9.8,-8.2,-6.6,-5.0,-3.4],SEATS=[];for(const x of ROWS)for(const s of[-1,1])for(let i=0;i<6;i++)SEATS.push([x,CZ+s*(1.3+i*.64)]);
const PJ=[4.6,CZ+1.5],LECT=[-12.6,-15.6];
const chairs=b=>{for(const[x,z]of SEATS){for(const a of[-.19,.19])for(const c of[-.18,.18])b.box('woodL',x+a,.22,z+c,.034,.44,.034);b.box('woodP',x,.455,z,.42,.03,.41);for(const c of[-.18,.18])b.box('woodL',x+.2,.69,z+c,.03,.48,.034);b.box('woodP',x+.2,.83,z,.022,.17,.36)}
  // screen on two posts
  for(const c of[-2.35,2.35]){b.box('woodP',SX,1.95,CZ+c,.08,3.9,.08);b.box('woodP',SX,.04,CZ+c,1.1,.08,.09)}b.box('woodP',SX,3.92,CZ,.08,.08,4.78);b.box('woodP',SX,.98,CZ,.08,.08,4.78);
  // lectern with a glass of water
  const[lx,lz]=LECT;b.box('woodP',lx,.55,lz,.5,1.1,.62);b.box('woodL',lx,1.13,lz,.56,.04,.7);b.box('paper',lx+.02,1.155,lz-.06,.3,.006,.21);
  // projector on its stand
  const[px,pz]=PJ;for(const a of[-.26,.26])for(const c of[-.2,.2])b.box('iron',px+a,.55,pz+c,.03,1.1,.03);b.box('iron',px,1.11,pz,.62,.03,.5);b.box('dark',px,1.34,pz,.42,.4,.22);b.box('steel',px-.28,1.40,pz,.18,.09,.09);b.box('dark',px+.12,1.62,pz,.16,.16,.16)};
// ---- what is on the film ----
const W=320,H=240;const figure=(g,k)=>{/* k 0 sitting .. 1 on the floor */const x=150+k*26,y=168+k*22,a=k*1.25;g.save();g.translate(x,y);g.rotate(a);g.fillStyle='#1b1b1a';g.beginPath();g.ellipse(0,-30,17,33,0,0,7);g.fill();g.beginPath();g.arc(3+k*4,-74,12,0,7);g.fill();g.restore();g.fillStyle='#1b1b1a';g.fillRect(x-4,y-6,48,13);g.fillRect(x+34,y-4,13,42-k*20)};
function draw(g,mode,t,n){const j=(Math.random()-.5)*1.6,l=.90+Math.random()*.1;g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.fillStyle='#0c0c0b';g.fillRect(0,0,W,H);g.setTransform(1,0,0,1,j*.4,j);
  if(mode==='slide'){g.fillStyle='#d9d6c8';g.fillRect(6,6,W-12,H-12);g.fillStyle='#22211d';g.textAlign='center';g.font='bold 30px Georgia,serif';g.fillText('A Field Without Weeds',W/2,104,280);g.font='17px Georgia,serif';g.fillText('Dr. Paul Ekman',W/2,140);g.fillText('Varnholm, 2022',W/2,164)}
  else if(mode==='field'){g.fillStyle='#b9b6a8';g.fillRect(6,6,W-12,130);g.fillStyle='#6d6b60';g.fillRect(6,130,W-12,104);const w=Math.min(1,t/9);g.strokeStyle='#23231f';g.lineWidth=2.4;for(let i=0;i<26;i++){const x=16+i*11.4,h=64+(i*37%23),b=w*(38+(i*13%19));g.beginPath();g.moveTo(x,206-(i%3)*12);g.quadraticCurveTo(x,206-h*.7,x+b,206-h*(1-w*.72));g.stroke()}}
  else if(mode==='test'){g.fillStyle='#8d8b80';g.fillRect(6,6,W-12,H-12);g.strokeStyle='#7b796f';g.lineWidth=1;for(let y=20;y<190;y+=19){g.beginPath();g.moveTo(6,y);g.lineTo(W-6,y);g.stroke()}for(let x=20;x<W;x+=27){g.beginPath();g.moveTo(x,6);g.lineTo(x,190);g.stroke()}g.fillStyle='#5d5b53';g.fillRect(6,206,W-12,28);g.fillStyle='#3b3933';g.fillRect(104,176,130,9);g.fillRect(112,185,8,24);g.fillRect(218,185,8,24);figure(g,Math.max(0,Math.min(1,(n-15.5)/3)));
    const m=g.createLinearGradient(0,H,0,70);m.addColorStop(0,'rgba(214,214,204,.62)');m.addColorStop(1,'rgba(214,214,204,0)');g.fillStyle=m;g.fillRect(6,70,W-12,164);g.fillStyle='#f0eee2';g.font='bold 25px monospace';g.textAlign='right';g.fillText(String(Math.min(19,n|0)),W-18,36)}
  else{g.fillStyle='#e9e6d8';g.fillRect(6,6,W-12,H-12)}
  g.setTransform(1,0,0,1,0,0);g.globalAlpha=1-l;g.fillStyle='#000';g.fillRect(0,0,W,H);g.globalAlpha=.5;g.strokeStyle='#efece0';g.lineWidth=1;for(let i=0;i<2;i++)if(Math.random()<.45){const x=Math.random()*W;g.beginPath();g.moveTo(x,0);g.lineTo(x+2,H);g.stroke()}g.fillStyle='#111';for(let i=0;i<5;i++)g.fillRect(Math.random()*W,Math.random()*H,1+Math.random()*3,1+Math.random()*2);g.globalAlpha=1}
function build(S){const y=S.y??-80,o=new THREE.Group(),b=new Batch();chairs(b);b.build(M,o);const cv=document.createElement('canvas');cv.width=W;cv.height=H;const g=cv.getContext('2d'),tx=new THREE.CanvasTexture(cv);tx.colorSpace=THREE.SRGBColorSpace;
  const sc=new THREE.Mesh(new THREE.PlaneGeometry(4.62,2.86),new THREE.MeshBasicMaterial({map:tx,color:0xffffff}));sc.position.set(SX+.05,2.45,CZ);sc.rotation.y=PI/2;o.add(sc);
  // the beam: from the lens to the four corners of the picture
  const p=[PJ[0]-.38,1.40,PJ[1]],q=[[1.02,-2.31],[1.02,2.31],[3.88,2.31],[3.88,-2.31]].map(([h,z])=>[SX+.08,h,CZ+z]),v=[];for(let i=0;i<4;i++)v.push(...p,...q[i],...q[(i+1)%4]);const bg=new THREE.BufferGeometry();bg.setAttribute('position',new THREE.Float32BufferAttribute(v,3));const beam=new THREE.Mesh(bg,new THREE.MeshBasicMaterial({color:0xcfd6d2,transparent:true,opacity:.035,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide}));beam.frustumCulled=false;o.add(beam);
  o.position.y=y;S.group.add(o);S.cols??=[];for(const x of ROWS)for(const s of[-1,1])S.cols.push(G.phys.box(x,y+.45,CZ+s*2.9,.24,.45,1.95,0));S.cols.push(G.phys.box(SX,y+2,CZ,.1,2,2.45,0),G.phys.box(LECT[0],y+.6,LECT[1],.28,.6,.35,0),G.phys.box(PJ[0],y+.8,PJ[1],.32,.8,.26,0));
  S.lecture={g,tx,sc,beam,t:0,ft:0,mode:'',k:0,n:13.5,run:null,clap:null,stood:0}}
const place=(n,x,z,yaw,sit)=>{const c=n.ch;c.pos.x=x;c.pos.z=z;c.yaw=yaw;n.path=null;n.goalP=null;n.pin=true;n.o.still=true;if(sit)c.play('Sitting_Idle_Loop',{loop:true,fade:.1})};
let last=null;
export function lectureTick(dt){const S=G.inside,R=G.runner;if(last&&last!==S){const l=last.lecture;l?.clap?.stop();l?.run?.stop?.();if(l){l.tx.dispose();last.lecture=null}last=null}if(S?.id!=='theatre_int'||R?.m?.id!=='m18'||!R.m.steps.some(s=>s.flag==='lecture'))return;if(!S.lecture){build(S);last=S}
  const l=S.lecture,st=R.m.steps,c=st.findIndex(s=>s.flag==='lecture'),i=R.i,f=F().lecture;l.t+=dt;
  // which film: his title while people come in, the field while he speaks, then the other one, and a white screen when it has run out
  const mode=i<c-1?'slide':i===c-1?'field':i===c||l.n<21?'test':'white';if(mode!==l.mode){l.mode=mode;l.k=0;if(mode==='test')l.n=13.5;if(mode!=='slide'&&!l.run)l.run=G.audio.play('tape_reel',{loop:true,vol:.35,pos:{x:PJ[0],y:S.y+1.4,z:PJ[1]}})}l.k+=dt;if(mode==='test'&&(l.n<17.9||i>c))l.n+=dt*(i>c?1.2:.55);
  if((l.ft-=dt)<0){l.ft=.09;draw(l.g,mode,l.k,l.n);l.tx.needsUpdate=true;l.beam.material.opacity=.030+Math.random()*.012}
  // the people: whoever came for the lecture gets a chair, Ekman stands at the lectern
  if(i>=c-1&&i<=c+3){let k=0;const free=[26,27,20,32,33,15,38,39,21,44,45,9,50,51,14,27,57,3,40,8];for(const n of G.npcs){if(n.gone||n.dead||!n.scripted||n.law||n.o.follow||!/^(suit_m|officer|civ_\w+)$/.test(n.kind)||n.ch.pos.z>-1||n.ch.pos.x>17)continue;const E=n.nm==='Ekman'||n.nm==='Marsh'||/Ekman/.test(n.name||'');if(n.seat==='speaker'||E){if(!n.seat&&i<=c){n.seat='speaker';place(n,LECT[0]-.62,LECT[1],PI/2-.25)}continue}if(n.seat===undefined){n.seat=S.lecture.used=(l.used??-1)+1;const q=SEATS[free[n.seat%free.length]];place(n,q[0],q[1],-PI/2,true)}k++}}
  // nineteen seconds, a silence, and then they clap
  if(f==='wait'&&i>c){if(!l.clapT){l.clapT=l.t+2.6}const on=l.t>l.clapT&&l.t<l.clapT+26;if(on&&!l.clap){l.clap=applause();l.clap?.vol(.34,.9)}if(on){for(const n of G.npcs)if(typeof n.seat==='number'&&!n.up&&!n.gone&&l.t>l.clapT+.4+n.seat%7*.55){n.up=true;n.ch.stop?.(.3);n.ch.play('Idle_Loop',{loop:true,fade:.35});n.ch.pose?.('applaud'+n.seat%3)}}
    else if(l.clap&&!l.quiet){l.quiet=true;l.clap.vol(0,1.2);for(const n of G.npcs)if(n.up)n.ch.pose?.(null)}}}
// ---- the twelve in the test dome (m17): one stands up and talks, the others sit and lie along the wall. Seven can walk, five cannot ----
const RING=[140,160,180,200,220,240,312,331,350,370,389],WEAK=new Set([1,3,5,7,9]);let dome=null;
export function domeTick(dt){const S=G.inside,R=G.runner;if(S?.id!=='in_dome'||R?.m?.id!=='m17'||!R.m.steps.some(s=>s.flag==='twelve')){dome=null;return}
  const f=F().twelve;if(dome?.S!==S)dome={S,l:[],on:false,t:0};const D=dome;
  if(!D.l.some(o=>!o.n.gone)&&!D.gone&&(!f||f==='walk')){D.l=[];RING.forEach((a,i)=>{const weak=WEAK.has(i);if(f==='walk'&&!weak)return;a*=PI/180;const x=Math.cos(a)*6.2,z=Math.sin(a)*6.2,n=G.spawner.make('bheem_m',{x,y:S.y??-80,z},{state:'hold',god:true,weapon:null,hostile:false,brave:true,seed:4400+i*37});n.keep=n.scripted=n.jayTalk=true;n.pin=true;n.o.still=true;n.ch.yaw=Math.atan2(-x,-z)+(i%3-1)*.3;n.ch.pose?.(weak?(i%4===1?'wounded_lie':'wounded_sit'):'sit_hold_knees',{fade:0});D.l.push({n,weak,i})});D.f=f}
  // he has decided: those who can walk get up and go out. If all are to come, the picture goes dark for a moment and the five have been carried out
  if(f&&D.f!==f){D.f=f;D.t=0;let k=0;for(const o of D.l)if(!o.weak)o.at=.6+.7*k++;if(f==='all')setTimeout(async()=>{if(G.inside!==S)return;await G.ui.fade?.(1);for(const o of D.l)if(o.weak&&!o.n.gone)o.n.remove();D.gone=true;setTimeout(()=>G.ui.fade?.(0),500)},900)}
  if(!f)return;D.t+=dt;for(const o of D.l){const n=o.n;if(o.at===undefined||n.gone)continue;if(!o.up&&D.t>o.at){o.up=true;n.pin=false;n.o.still=false;n.ch.pose?.(null);n.goal(0,6.9,1.5)}if(o.up&&(Math.hypot(n.ch.pos.x,n.ch.pos.z-6.9)<1.3||D.t>o.at+16))n.remove()}}
