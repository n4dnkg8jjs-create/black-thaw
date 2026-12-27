// Varnholms lasarett: what stands round the two buildings of layout.js. Six floors of wards, a low emergency wing with a roof for the ambulances,
// a forecourt with a way in and a way out, the sign on the lawn, flag poles, and staff who come out for a cigarette.
import * as THREE from 'three';
import * as L from './layout.js';import {Kit} from './kit.js';import {place} from './props.js';import {LAMPS} from './landmarks.js';import {At,railing} from './harbour.js';import {G} from '../core/game.js';
const PI=Math.PI,Y=.15;
// ---- lettering: one picture for all of it ----
const TXT={name:['VARNHOLMS LASARETT',0,0,1024,96,'#e4e6e2','#24486a'],akut:['AKUTMOTTAGNING',0,100,640,80,'#a8322c','#f4f1ea'],entre:['HUVUDENTRÉ',0,184,480,72,'#24486a','#eef1ee'],amb:['AMBULANS',484,184,360,72,'#e4e6e2','#a8322c'],H:['H',904,100,116,116,'#24486a','#f2f4f2'],
 b1:['AKUT ↑   ENTRÉ ↑',0,260,480,64,'#24486a','#eef1ee'],b2:['INFART AMBULANS',484,260,400,64,'#a8322c','#f4f1ea'],b3:['BESÖKSTID 14–16',0,328,480,64,'#e4e6e2','#2c3a44'],b4:['RÖKNING UTOMHUS',484,328,400,64,'#e4e6e2','#2c3a44'],ut:['UTFART',0,396,300,64,'#24486a','#eef1ee']};
function letters(){const c=document.createElement('canvas');c.width=1024;c.height=512;const x=c.getContext('2d');if(!x?.fillRect)return null;x.textAlign='center';x.textBaseline='middle';for(const k in TXT){const[t,X,Y,W,H,b,f]=TXT[k];x.fillStyle=b;x.fillRect(X,Y,W,H);x.fillStyle=f;x.font=`700 ${H*.62|0}px "Barlow Condensed","Arial Narrow",system-ui,sans-serif`;try{x.letterSpacing=k==='name'?'10px':'4px'}catch{}x.fillText(t,X+W/2,Y+H*.54,W-24);x.strokeStyle='rgba(0,0,0,.18)';x.lineWidth=3;x.strokeRect(X+1,Y+1,W-2,H-2)}
  const T=new THREE.CanvasTexture(c);T.colorSpace=THREE.SRGBColorSpace;T.anisotropy=4;return T}
const signs=[];const sign=(k,x,y,z,w,yaw,h)=>{const q=TXT[k];signs.push([q,x,y,z,w,h||w*q[4]/q[3],yaw])};
let mat=null;
function print(parent){const T=letters();if(!T)return;const p=[],n=[],u=[],ix=[];for(const[q,x,y,z,w,h,a]of signs){const s=p.length/3,c=Math.cos(a),d=Math.sin(a);for(const[e,f]of[[-1,-1],[1,-1],[1,1],[-1,1]]){p.push(x+c*e*w/2,y+f*h/2,z-d*e*w/2);n.push(d,0,c);u.push((q[1]+(e+1)/2*q[3])/1024,1-(q[2]+(1-f)/2*q[4])/512)}ix.push(s,s+1,s+2,s,s+2,s+3)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(u,2));g.setIndex(ix);
  mat=new THREE.MeshStandardMaterial({map:T,emissiveMap:T,emissive:0xffffff,emissiveIntensity:0,roughness:.6});mat.name='hospital_print';const m=new THREE.Mesh(g,mat);m.name='hospital_signs';m.receiveShadow=true;m.matrixAutoUpdate=false;parent.add(m)}
export function buildHospital(parent){const K=new Kit('ho',{far:320}),F=new Kit('hod',{cell:42,far:120}),P=G.phys;K.at(-45,215);F.at(-45,215);const v=new At(0,Y,0,0),sol=(x,y,z,w,h,d,mat='concrete')=>P.box(x,y,z,w/2,h/2,d/2,0,{mat});
  // ---- roof over the ambulance stand: a slab on four round columns, white edge, drip of ice, lamps under it ----
  {const x0=-55.5,x1=-46.6,z0=207,z1=221.6,cx=(x0+x1)/2,cz=(z0+z1)/2,w=x1-x0,d=z1-z0,h=3.95;K.bb('concrete',cx,h+.16,cz,w,.32,d,{b:.03,skip:''});K.paint(0xe2e0d8);for(const[a,b,c,e]of[[cx,z1+.03,w+.12,.08],[cx,z0-.03,w+.12,.08],[x1+.03,cz,.08,d]])K.bb('white',a,h+.2,b,c,.56,e,{b:.015,skip:''});K.paint(null);
    F.blob('snowg',cx,h+.33,cz,w*.5,.17,d*.5,7,18,.05);for(const z of[z0+1,cz,z1-1]){K.cyl('concrete',x1-.75,Y,z,.17,.17,h-Y,14);F.paint(0xc9a23a);F.cyl('white',x1-.75,Y+.02,z,.182,.182,.95,14,{cap:false});F.paint(null);sol(x1-.75,2,z,.36,4,.36);F.blob('snowg',x1-.75,Y,z,.34,.12,.34,z,8)}
    for(const z of[z0+2.4,cz,z1-2.4]){F.bb('trimD',cx-.6,h-.03,z,1.7,.07,.3,{b:.01,skip:''});F.box('lampW',cx-.6,h-.075,z,1.5,.03,.2);LAMPS.push({x:cx-.4,y:h-.35,z,W:1,i:26,r:13})}
    sign('akut',x1+.09,h+.2,cz,5.2,PI/2,.5);sign('amb',cx+.4,h+.2,z1+.09,3.2,0,.5);
    // sliding doors in the wing: lead-glazed leaves in a steel frame, a mat, a lamp above, a heated strip of bare asphalt
    const X=-55.5,Z=216.4;K.bb('steel',X+.05,1.42,Z,.1,2.62,3.5,{b:.01,skip:''});for(const e of[-1,1]){K.box('lampW',X+.105,1.32,Z+e*.79,.02,2.28,1.44);K.box('glassD',X+.118,1.0,Z+e*.79,.012,1.0,1.36);F.bb('steel',X+.135,1.2,Z+e*.1,.05,.5,.035,{b:.006});for(const y of[.18,1.52,2.44])F.bb('steel',X+.125,y,Z+e*.79,.04,.07,1.5,{b:.004})}K.bb('steel',X+.13,1.32,Z,.05,2.3,.06,{b:.004});F.box('dark',X+.95,Y+.012,Z,1.7,.024,3.1);
    for(const e of[-1,1]){F.paint(0xc9a23a);F.cyl('white',X+.75,Y,Z+e*2.15,.075,.075,1.0,10);F.paint(null);sol(X+.75,.65,Z+e*2.15,.18,1,.18)}
    // two bins, an oxygen cage and a pair of folded stretchers against the wall
    F.paint(0x6d7c80);for(let k=0;k<2;k++){F.bb('white',X+.5,.72,209.2+k*1.05,.72,1.05,.86,{b:.05});F.bb('white',X+.52,1.3,209.2+k*1.05,.8,.1,.92,{b:.03})}F.paint(null);sol(X+.5,.7,209.7,.8,1.2,2,'metal');for(const z of[210.9,211.2,211.5])F.cyl('steel',X+.3,Y,z,.11,.11,1.25,10);F.box('iron',X+.3,.95,211.2,.34,.03,1.05)}
  // ---- main entrance: a thin roof on two steel posts, broad steps of one tread, glass doors, bicycle stand ----
  {const x=-45.5,z=196;K.bb('concrete',x,3.55,z+2.1,8.4,.24,4.2,{b:.03,skip:''});K.paint(0xe2e0d8);K.bb('white',x,3.57,z+4.22,8.5,.4,.07,{b:.012,skip:''});for(const e of[-1,1])K.bb('white',x+e*4.22,3.57,z+2.1,.07,.4,4.3,{b:.012,skip:''});K.paint(null);F.blob('snowg',x,3.68,z+2.1,4.1,.15,2.05,3,18,.05);
    for(const e of[-1,1]){K.cyl('steel',x+e*3.8,Y,z+3.9,.06,.06,3.3,10);sol(x+e*3.8,1.7,z+3.9,.14,3.3,.14,'metal')}K.box('stoneP',x,Y+.02,z+2.1,8,.05,4.1,0,2.5,'b');F.box('dark',x,Y+.052,z+1.2,2.6,.016,1.5);
    for(const e of[-2.4,2.4]){F.bb('trimD',x+e,3.41,z+2.2,1.3,.06,.26,{b:.01,skip:''});F.box('lampW',x+e,3.37,z+2.2,1.15,.03,.18);LAMPS.push({x:x+e,y:3.1,z:z+2.4,W:1,i:20,r:11})}
    sign('entre',x,3.57,z+4.262,2.9,0,.4);sign('b3',x+1.36,1.32,z+.06,1.02,0);sign('b4',x-1.36,1.32,z+.06,1.02,0);
    place('bench',x+6.6,Y,z+1.0,0);place('bin',x+8.1,Y,z+1.0);place('bench',x+10.4,Y,z+1.0,0);F.cyl('steel',x+5.2,Y,z+1.0,.05,.05,.75,8);F.cyl('steel',x+5.2,.88,z+1.0,.15,.12,.09,12);F.cyl('dark',x+5.2,.965,z+1.0,.13,.13,.01,12);
    for(let k=0;k<7;k++){const X=x+13+k*.75;for(const e of[-.32,.32])F.cyl('steel',X,Y,z+1.5+e,.022,.022,.62,6);F.rod('steel',[X,.77,z+1.18],[X,.77,z+1.82],.022,6)}F.box('steel',x+15.25,Y+.03,z+1.5,5,.04,.06);sol(x+15.25,.45,z+1.5,5,.62,.7,'metal');place('bike',x+13.4,Y,z+1.55,0);place('bike',x+15.6,Y,z+1.5,PI)}
  // ---- the drive: lines, arrows, places for the ambulances; low walls of cleared snow along it ----
  {const m=(x,z,w,d)=>F.box('mark',x,Y+.02,z,w,.006,d,0,1,'fblr');for(const x of[-44.75,-40.4,-36.05])m(x,223,.12,7);m(-40.4,226.5,8.7,.12);for(const x of[-42.6,-38.2])for(const[dx,dz,w,d]of[[0,0,.14,2.2],[-.7,0,.14,2.2],[.7,0,.14,2.2]])m(x+dx,223+dz,w,d);
    for(const[x,s]of[[-25,-1],[-50.5,1]]){m(x,238,.16,2.4);for(const e of[-1,1])F.quad('mark',[x-.55,Y+.024,238+s*1.2],[x+.55,Y+.024,238+s*1.2],[x,Y+.024,238+s*2.3],[x,Y+.024,238+s*2.3],[0,1,0],[0,0,1,0,.5,1,.5,1])}
    // dropped kerb where the cars cross the pavement
    for(const x of[-25,-50.5]){K.quad('stone',[x-3.6,.03,245.45],[x+3.6,.03,245.45],[x+3.2,Y+.02,244.55],[x-3.2,Y+.02,244.55],[0,.99,.14],[0,0,4,0,4,.6,0,.6])}
    const ridge=(a,b,w,h,sd)=>{const n=Math.max(2,Math.round(Math.hypot(b[0]-a[0],b[1]-a[1])/1.7));for(let k=0;k<=n;k++){const t=k/n,q=Math.sin(sd+k*2.3)*.5+.5;F.blob('snowg',a[0]+(b[0]-a[0])*t+(q-.5)*.3,Y-.03,a[1]+(b[1]-a[1])*t+(q-.5)*.3,w*(.8+q*.5),h*(.7+q*.6),w*(.8+(1-q)*.5),sd+k,9,.16)}};
    ridge([-46.6,229.5],[-46.6,240.6],.62,.42,1);ridge([-29.2,229.5],[-29.2,240.6],.62,.42,4);ridge([-45.6,229.2],[-30.2,229.2],.55,.36,7);ridge([-21.2,206],[-21.2,240.6],.6,.4,9);ridge([-54.4,225.4],[-54.4,240.6],.6,.4,12)}
  // ---- the lawn under snow: name on a wall of granite, three flag poles, birches, a hedge towards the street ----
  {const g=[-45.4,-30.4,230.2,240.6],cx=-37.9;const rows=[];for(let r=0;r<=5;r++){const z=g[2]+(g[3]-g[2])*r/5,l=[];for(let c=0;c<=8;c++){const x=g[0]+(g[1]-g[0])*c/8,e=r&&c&&r<5&&c<8;l.push([x,Y+(e?.2+.07*Math.sin(x*1.7+z*.9)+.05*Math.sin(z*2.3):.01),z])}rows.push(l)}K.sheet('snowg',rows,{flip:false});
    K.bb('stoneP',cx,.95,240.1,7.4,1.5,.42,{b:.03,skip:''});sol(cx,.95,240.1,7.4,1.6,.42,'stone');F.blob('snowg',cx,1.7,240.1,3.65,.14,.27,5,16,.05);sign('name',cx,1.12,240.325,6.6,0);sign('name',cx,1.12,239.875,6.6,PI);
    for(const e of[-2.4,2.4]){F.bb('iron',cx+e,Y+.16,241.0,.22,.2,.16,{b:.02});F.box('lampW',cx+e,Y+.24,240.93,.18,.1,.02)}LAMPS.push({x:cx,y:.7,z:241.6,W:1,i:9,r:7});
    for(let k=0;k<3;k++){const x=cx-3+k*3,z=234.4;K.cyl('concrete',x,Y,z,.3,.26,.5,12);K.paint(0xe6e6e0);K.cyl('white',x,.6,z,.075,.035,9.4,10);K.paint(null);F.blob('yellow',x,10.05,z,.09,.09,.09,1,8);sol(x,2.5,z,.2,5,.2,'metal');F.rod('trimD',[x+.09,1.4,z],[x+.05,9.8,z],.006,4);
      // plain town pennants, blue and white, hanging without wind
      const col=[0x2f5478,0xd9dcd8,0x2f5478][k],rw=[];for(let r=0;r<=6;r++){const t=r/6,l=[];for(let c=0;c<=4;c++){const u=c/4,dr=u*u*.9*(1-t*.3);l.push([x+.06+u*(.95-.25*u),9.7-t*1.5-dr*.55,z+Math.sin(u*5+t*2.6+k)*.11*u])}rw.push(l)}F.paint(col);F.sheet('white',rw);F.sheet('white',rw,{flip:true});F.paint(null)}
    for(const[id,x,z,a]of[['birch_a',-43.2,232.4,.3],['birch_b',-32.2,232.6,1.4],['birch_a',-19.2,206,2],['birch_b',-19.0,216,.7],['birch_a',-19.3,226.5,4],['birch_b',-66,228.5,1],['birch_a',-60.4,233.2,2.6]])place(id,x,Y,z,a,.9);
    for(let k=0;k<4;k++)place('hedge_low',-69.6+k*3.6,Y,239.8,0);for(let k=0;k<3;k++)place('hedge_low',-19.2,Y,229.6+k*3.6,PI/2);place('bench',-64.5,Y,226.2,0);place('bin',-62.9,Y,226.2)}
  // ---- signs at the way in and the way out ----
  const post=(x,z,l)=>{F.cyl('steel',x,Y,z,.045,.045,2.75,8);sol(x,1.3,z,.12,2.6,.12,'metal');l.forEach(([k,w],i)=>{const h=w*TXT[k][4]/TXT[k][3],y=2.65-i*(h+.06);F.bb('trimD',x,y,z,w+.06,h+.05,.04,{b:.008,skip:''});sign(k,x,y,z+.024,w,0);sign(k,x,y,z-.024,w,PI)})};
  post(-21.3,243.1,[['H',.56]]);post(-28.9,243.1,[['b2',1.5],['b1',1.5]]);post(-46.6,243.1,[['ut',1.0]]);
  // ---- on the roof of the wards: lift housing, plant, chimney of the boiler house, letters towards the south; wing: ducts ----
  {const y=22.25;K.bb('concrete',-45.5,y+1.5,187.4,9.5,3,6.4,{b:.03,skip:'b'});K.bb('stoneP',-45.5,y+3.08,187.4,9.9,.16,6.8,{b:.03,skip:''});sol(-45.5,y+1.5,187.4,9.5,3,6.4);F.blob('snowg',-45.5,y+3.14,187.4,4.8,.16,3.3,8,16,.05);for(const x of[-62,-55,-31]){K.bb('gmetal',x,y+.75,188,3.2,1.5,2.2,{b:.05,skip:'b'});for(const e of[-.8,.8])K.cyl('trimD',x+e,y+1.5,188,.5,.5,.22,14);sol(x,y+.75,188,3.2,1.5,2.2,'metal');F.blob('snowg',x,y+1.68,188,1.5,.12,1,x,10)}
    K.cyl('brick2',-24,y,185,.95,.8,6.4,16);K.cyl('stoneP',-24,y+6.3,185,.92,.92,.25,16);(G.smoke??=[]).push({x:-24,y:y+6.8,z:185});
    for(let k=-3;k<=3;k++)F.rod('steel',[-45.5+k*2.1,y+.2,195.5],[-45.5+k*2.1,y+1.4,195.7],.04,5);sign('name',-45.5,y+1.75,195.85,14.5,0);K.bb('trimD',-45.5,y+1.75,195.76,14.8,1.5,.12,{b:.01,skip:''});
    for(const z of[202,209.5,217])K.bb('gmetal',-65,5.6,z,2.6,.9,1.8,{b:.04,skip:'b'}),F.blob('snowg',-65,6.05,z,1.25,.1,.85,z,9);K.bb('gmetal',-65,5.5,209.5,.6,.5,15,{b:.03,skip:'b'})}
  // boiler house with its generator behind the wards, on the north pavement side: louvres, a drum of oil
  for(const k of[K,F])k.build(parent);print(parent);G.hospital={staff:[],t:0};}
// ---- staff at the door: two who smoke, one who waits with a wheelchair -------------
const POST=[{k:'nurse',x:-38.0,z:198.6,yaw:-1.2,p:'smoke'},{k:'worker',x:-39.3,z:198.9,yaw:1.5,p:'smoke'},{k:'nurse_m',x:-54.1,z:219.3,yaw:1.2,p:'arms_fold'}];
export function updateHospital(dt){const H=G.hospital;if(!H)return;if(mat){const l=G.weather?.lights??0;mat.emissiveIntensity=.06+.62*l}if((H.t-=dt)>0)return;H.t=.6;const F=G.focus;if(!F||G.inside)return;const d=Math.hypot(F.x+45,F.z-212);if(d<190&&!H.got){/* those who work here are fetched before he can see them */H.got=true;import('../actors/character.js').then(async m=>{for(const k of['nurse','doctor','nurse_m','doctor_f'])await m.fetchOwn(k)}).catch(()=>{})}const on=d<72&&!(G.heat?.lvl>2)&&!(G.weather?.kind==='blizzard');
  for(let i=0;i<POST.length;i++){const o=POST[i];let n=H.staff[i];if(n?.gone||n?.dead)n=H.staff[i]=null;
    if(on&&!n&&!(H.no?.[i]>G.time)&&!(G.weather.hour<6&&i<2)&&Math.hypot(F.x-o.x,F.z-o.z)>(H.seen?18:0)&&G.spawner?.make){n=H.staff[i]=G.spawner.make(o.k,{x:o.x,y:L.groundAt(o.x,o.z),z:o.z},{state:'idle',yaw:o.yaw,hostile:false});n.keep=true;n.ch.yaw=o.yaw;n.pin=true;n.post=o;G.react?.setPose?.(n,o.p)}
    else if(n){if(n.wnd||n.rx||n.cower||n.life||n.path)n.pin=false,n.keep=false,H.staff[i]=null,(H.no??={})[i]=G.time+120;else if(d>95){n.remove();H.staff[i]=null}
      else if(n.post.p==='smoke'&&n.d<26&&G.fx?.p&&(n.pf=(n.pf||0)-.6)<0){n.pf=4+Math.random()*3;const h=n.ch.b?.Head?.getWorldPosition(new THREE.Vector3());if(h)for(let k=0;k<3;k++)G.fx.p(h.x+Math.sin(n.ch.yaw)*.14,h.y-.02,h.z+Math.cos(n.ch.yaw)*.14,Math.sin(n.ch.yaw)*.25,.12,Math.cos(n.ch.yaw)*.25,1.8,.05,.38,0xb8bcc0,.24)}}}
  H.seen=true}
