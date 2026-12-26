// A second printed sheet (1024 x 1024): lettering of the big houses, playbills, and all that is hung up after something has happened:
// barrier tape, repair boards, seals, death notices, rewards. Used like print.js: put2(K,'x:court',x,y,z,w,h,n) or with {lit:1}.
import * as THREE from 'three';import {BUCKET,KEYS,surf} from './materials.js';import {ART,printQuad} from './print.js';
const S=1024;let made=false;export const ASPECT={};
export function initArt(){if(made)return;made=true;const c=document.createElement('canvas');c.width=c.height=S;const x=c.getContext('2d');x.clearRect(0,0,S,S);
  const F=(w,s,f='"Barlow Condensed","Avenir Next Condensed","Arial Narrow",system-ui,sans-serif')=>`${w} ${s}px ${f}`,serif='Georgia,"Times New Roman",serif',T=(t,X,Y,col,al='center',mw)=>{x.fillStyle=col;x.textAlign=al;x.textBaseline='middle';x.fillText(t,X,Y,mw)};
  const put=(k,X,Y,W,H,f)=>{x.save();x.beginPath();x.rect(X,Y,W,H);x.clip();x.translate(X,Y);f(W,H);x.restore();x.letterSpacing='0px';ART['x:'+k]=[(X+1)/S,1-(Y+H-1)/S,(X+W-1)/S,1-(Y+1)/S];ASPECT[k]=W/H};
  const bare=(k,X,Y,W,H,t,col,font,ls='4px')=>put(k,X,Y,W,H,(W,H)=>{x.font=font;x.letterSpacing=ls;T(t,W/2,H*.54,col,'center',W-12)});
  const worn=(W,H,n,s=7)=>{x.save();x.globalCompositeOperation='destination-out';for(let i=0;i<n;i++){const a=Math.sin(i*12.9+s)*43758.5,b=Math.sin(i*78.2+s)*2351.7,u=a-Math.floor(a),v=b-Math.floor(b);x.globalAlpha=.75;x.beginPath();x.ellipse(u*W,v*H,1+u*v*9,1+(1-u)*5,u*3,0,7);x.fill()}x.restore()};
  const lines=(W,y,n,col='rgba(30,34,38,.6)',m=10,h=7)=>{x.fillStyle=col;for(let i=0;i<n;i++)x.fillRect(m,y+i*h,(W-m*2)*(i%4===3?.6:.9+.09*Math.sin(i*5)),2.4)},fill=(W,H,c)=>{x.fillStyle=c;x.fillRect(0,0,W,H)};
  // lettering: cut in stone, set in metal, or painted on brick and tin
  bare('court',0,0,760,50,'VARNHOLM DISTRICT COURT','#2c2f31',F(600,40,serif),'9px');
  bare('bank',0,50,470,58,'RIKSBANKEN','#8a6a34',F(700,50,serif),'12px');
  bare('embassy',0,108,900,44,'J.A.Y.  POLITICAL  EMBASSY','#23282c',F(700,40),'9px');
  put('police',0,152,300,72,(W,H)=>{fill(W,H,'#16324f');x.font=F(800,62);x.letterSpacing='14px';T('POLIS',W/2+6,H*.55,'#eef2f4')});
  bare('school',300,152,400,72,'SKOLA 14','#39464e',F(800,68),'8px');
  put('fish',0,224,760,86,(W,H)=>{x.font=F(800,88);x.letterSpacing='14px';T('FISKHALLEN',W/2,H*.56,'#d3d8d6','center',W-20);worn(W,H,60)});
  put('cannery',0,310,1000,62,(W,H)=>{x.font=F(700,56,serif);x.letterSpacing='8px';T('VARNHOLMS KONSERVFABRIK',W/2,H*.55,'#dcd6c4','center',W-16);worn(W,H,70,3)});
  put('foundry',0,372,700,72,(W,H)=>{x.font=F(800,70);x.letterSpacing='16px';T('VARN GJUTERI',W/2,H*.55,'#dcd6c4','center',W-16);worn(W,H,60,5)});
  put('stores',0,444,640,62,(W,H)=>{x.font=F(700,58);x.letterSpacing='14px';T('TULLMAGASIN',W/2,H*.55,'#d8d2c0','center',W-16);worn(W,H,55,9)});
  put('garage',0,506,560,56,(W,H)=>{fill(W,H,'#2d4046');x.font=F(700,42);x.letterSpacing='6px';T('LINDS BILVERKSTAD',W/2,H*.55,'#e7e0cc','center',W-20)});
  bare('metro',560,506,210,56,'T-BANA','#eef1f2',F(800,50),'5px');
  put('power',0,562,560,46,(W,H)=>{fill(W,H,'#24343c');x.fillStyle='#d0a53a';x.beginPath();x.moveTo(30,4);x.lineTo(14,26);x.lineTo(26,26);x.lineTo(20,43);x.lineTo(40,18);x.lineTo(28,18);x.fill();x.font=F(700,34);x.letterSpacing='4px';T('VARNHOLMS ELVERK',W/2+16,H*.55,'#e3e7e8','center',W-80)});
  // blades that stand out from a front
  const blade=(k,X,t,bg,fg)=>put(k,X,608,80,416,(W,H)=>{fill(W,H,bg);x.strokeStyle=fg;x.lineWidth=3;x.strokeRect(6,6,W-12,H-12);x.font=F(800,58);const n=t.length;for(let i=0;i<n;i++)T(t[i],W/2,24+(H-48)*(i+.5)/n,fg)});
  blade('casinoV',0,'CASINO','#4b1a1e','#f0cf8a');blade('teaterV',82,'TEATER','#1c2530','#eadfc6');blade('hotelV',164,'HOTEL','#22332d','#e6dcc2');
  // bills: what is on
  const bill=(k,i,f)=>put(k,248+i*106,608,104,152,f);
  bill('bill0',0,(W,H)=>{fill(W,H,'#d8d0b8');x.fillStyle='#7a2a28';x.fillRect(0,0,W,30);x.font=F(700,20,serif);T('KUNGS',W/2,16,'#efe6d0');x.font=F(600,21,serif);T('The Winter',W/2,52,'#2a2320');T('Guest',W/2,74,'#2a2320');x.fillStyle='#2a3d47';x.beginPath();x.arc(W/2,108,18,0,7);x.fill();x.fillStyle='#d8d0b8';x.fillRect(W/2-3,96,6,24);lines(W,134,2)});
  bill('bill1',1,(W,H)=>{fill(W,H,'#24343f');x.fillStyle='#d9c79a';for(let i=0;i<7;i++){x.save();x.translate(W/2,150);x.rotate((i-3)*.2);x.fillRect(-1.5,-110,3,60);x.restore()}x.font=F(700,24,serif);T('Choir of',W/2,26,'#e9e0c8');T('St. Birgitta',W/2,48,'#e9e0c8',undefined,W-10);x.font=F(600,14);T('Sunday at four',W/2,128,'#e9e0c8')});
  bill('bill2',2,(W,H)=>{fill(W,H,'#a8472f');x.font=F(800,30);T('CARNEVALE',W/2,28,'#f3e3c4','center',W-10);x.fillStyle='#f3e3c4';x.beginPath();x.ellipse(W/2,82,30,20,0,0,7);x.fill();x.fillStyle='#a8472f';for(const e of[-1,1]){x.beginPath();x.ellipse(W/2+e*12,80,7,5,e*.3,0,7);x.fill()}x.font=F(600,15);T('Three acts',W/2,130,'#f3e3c4')});
  bill('bill3',3,(W,H)=>{fill(W,H,'#1d1a1e');x.strokeStyle='#d7b066';x.lineWidth=2;x.strokeRect(5,5,W-10,H-10);x.font=F(700,24,serif);T('Roulette',W/2,30,'#e9cf98');x.beginPath();x.arc(W/2,80,30,0,7);x.stroke();for(let i=0;i<12;i++){x.beginPath();x.moveTo(W/2,80);x.lineTo(W/2+Math.cos(i*.524)*30,80+Math.sin(i*.524)*30);x.stroke()}x.font=F(600,14);T('until curfew',W/2,130,'#e9cf98')});
  put('clock',672,608,120,120,(W,H)=>{x.fillStyle='#e4e2d8';x.beginPath();x.arc(60,60,58,0,7);x.fill();x.strokeStyle='#23282c';x.lineWidth=5;x.beginPath();x.arc(60,60,55,0,7);x.stroke();for(let i=0;i<12;i++){x.save();x.translate(60,60);x.rotate(i*.5236);x.fillStyle='#23282c';x.fillRect(-2,-50,4,i%3?7:12);x.restore()}x.lineCap='round';x.lineWidth=5;x.beginPath();x.moveTo(60,60);x.lineTo(60-26,60-16);x.stroke();x.lineWidth=3.4;x.beginPath();x.moveTo(60,60);x.lineTo(60+8,60-44);x.stroke()});
  // what is put up afterwards
  put('tape',248,764,512,20,(W,H)=>{fill(W,H,'#d9dcd8');x.fillStyle='#a3281f';for(let i=-1;i<17;i++){x.beginPath();x.moveTo(i*32,H);x.lineTo(i*32+16,H);x.lineTo(i*32+16+H,0);x.lineTo(i*32+H,0);x.fill()}});
  put('tapeP',248,786,512,20,(W,H)=>{fill(W,H,'#d8ac2c');x.font=F(800,18);for(let i=0;i<4;i++)T('POLICE  LINE',64+i*128,H*.55,'#1a1d20')});
  put('danger',248,810,150,100,(W,H)=>{fill(W,H,'#d2a932');x.strokeStyle='#1d2124';x.lineWidth=4;x.strokeRect(4,4,W-8,H-8);x.fillStyle='#1d2124';x.beginPath();x.moveTo(82,12);x.lineTo(58,48);x.lineTo(74,48);x.lineTo(66,74);x.lineTo(94,38);x.lineTo(78,38);x.fill();x.font=F(800,18);T('DANGER TO LIFE',W/2,86,'#1d2124','center',W-16)});
  put('repair',402,810,220,100,(W,H)=>{fill(W,H,'#c9702c');x.strokeStyle='#f1ede2';x.lineWidth=4;x.strokeRect(5,5,W-10,H-10);x.font=F(800,34);T('REPAIR WORK',W/2,34,'#f6f2e8');x.font=F(600,18);T('Varnholms Elverk',W/2,62,'#f6f2e8');T('Harbour line, day and night',W/2,82,'#f6f2e8','center',W-24)});
  put('nocur',626,810,150,100,(W,H)=>{fill(W,H,'#dedbd0');x.font=F(800,24);T('NO CURRENT',W/2,22,'#8f322d');x.font=F(700,16);T('south of Bankgatan',W/2,44,'#23282c');T('Three days. Save water.',W/2,62,'#23282c');lines(W,76,3)});
  put('seal',780,810,120,100,(W,H)=>{fill(W,H,'#e0dcd0');x.fillStyle='#23282c';x.fillRect(0,0,W,24);x.font=F(800,20);T('SEALED',W/2,13,'#e0dcd0');x.font=F(700,14);T('by order of J.A.Y.',W/2,38,'#23282c');lines(W,50,3);x.strokeStyle='#9c2b25';x.lineWidth=3;x.beginPath();x.arc(88,78,15,0,7);x.stroke();x.beginPath();x.moveTo(78,82);x.lineTo(98,74);x.stroke()});
  const note=(k,i,f)=>put(k,248+i*106,914,104,110,f);
  note('dead0',0,(W,H)=>{fill(W,H,'#e6e3da');x.strokeStyle='#1b1d1f';x.lineWidth=6;x.strokeRect(3,3,W-6,H-6);x.fillStyle='#1b1d1f';x.fillRect(W/2-1.5,14,3,20);x.fillRect(W/2-7,20,14,3);x.font=F(700,18,serif);T('Olle Brandt',W/2,48,'#1b1d1f');x.font=F(500,13,serif);T('fitter',W/2,64,'#1b1d1f');T('1981 – 2022',W/2,80,'#1b1d1f');lines(W,90,1)});
  note('reward0',1,(W,H)=>{fill(W,H,'#d6d0bd');x.font=F(800,24);T('REWARD',W/2,18,'#8f322d');x.font=F(800,28);T('20 000',W/2,46,'#1f2326');x.font=F(600,12);T('Who was at the',W/2,68,'#1f2326');T('substation?',W/2,81,'#1f2326');T('Call 112',W/2,99,'#8f322d')});
  note('reward1',2,(W,H)=>{fill(W,H,'#d6d0bd');x.font=F(800,24);T('REWARD',W/2,18,'#8f322d');x.font=F(800,28);T('50 000',W/2,46,'#1f2326');x.font=F(600,12);T('For names of men',W/2,68,'#1f2326');T('who hide Bheems',W/2,81,'#1f2326');T('Call 112',W/2,99,'#8f322d')});
  note('curfew',3,(W,H)=>{fill(W,H,'#8f322d');x.font=F(800,26);T('CURFEW',W/2,22,'#f1ebdc');x.font=F(800,34);T('20–06',W/2,54,'#f1ebdc');x.font=F(600,13);T('until further notice',W/2,82,'#f1ebdc');T('Commandant',W/2,98,'#f1ebdc')});
  note('fuel',4,(W,H)=>{fill(W,H,'#dedbd0');x.font=F(800,24);T('NO PETROL',W/2,20,'#23282c');x.font=F(700,14);T('Permit cars only',W/2,42,'#23282c');lines(W,56,6)});
  note('schoolshut',5,(W,H)=>{fill(W,H,'#dedbd0');x.font=F(800,20);T('SCHOOL 14',W/2,18,'#23282c');T('IS CLOSED',W/2,40,'#8f322d');lines(W,58,6)});
  put('names',780,608,120,196,(W,H)=>{fill(W,H,'#e2dfd4');x.fillStyle='#23282c';x.fillRect(0,0,W,26);x.font=F(800,18);T('WANTED FOR QUESTIONS',W/2,14,'#e2dfd4','center',W-8);const N=['Ahlin','Berg','Brandt','Dahl','Ek','Falk','Grahn','Holm','Isaksson','Kjell','Lind','Moberg','Norén','Palm','Quist','Rask','Sand','Thorn','Vik','Zetter'];x.font=F(600,11);N.forEach((n,i)=>T(n+', '+'AEGIJKLMNOPS'[i*5%12]+'.',i%2?66:10,40+(i>>1)*13,'#23282c','left'));x.font=F(700,12);T('Report to any station',W/2,H-14,'#8f322d')});
  // boots in the snow: two steps, the picture is .74 m wide and 1.3 m long
  put('steps',906,110,112,196,(W,H)=>{for(const[u,v]of[[.34,.27],[.66,.76]]){x.save();x.translate(u*W,v*H);x.rotate((u-.5)*.5);x.fillStyle='#8494aa';x.beginPath();x.ellipse(0,-9,11,19,0,0,7);x.fill();x.beginPath();x.ellipse((u<.5?1:-1),16,9,11,0,0,7);x.fill();x.fillStyle='#9dabbd';for(let k=0;k<5;k++)x.fillRect(-5,-19+k*5,10,1.7);x.restore()}});
  bare('hqname',764,2,256,44,'J.A.Y. HEADQUARTERS','#23282c',F(700,25),'2px');
  const t=new THREE.CanvasTexture(c);t.userData.once=true;t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;BUCKET.print2=surf('print',{map:t,alphaTest:.45},false);
  KEYS.pr2={m:'print2',c:[1,1,1],r:.7*255,me:0,e:0};KEYS.pr2L={m:'print2',c:[1,1,1],r:.5*255,me:0,e:40}}
export const put2=(K,k,x,y,z,w,h,n,o={})=>printQuad(K,'x:'+k,x,y,z,w,h||w/(ASPECT[k]||1),n,{key:o.lit?'pr2L':'pr2',off:o.off??.012});
// tape between points: sags a little, stands on edge; a strip for each stretch, the print repeated once per 2.6 m
export function tape(K,pts,{k='tape',h=.075,sag=.07}={}){const a=ART['x:'+k];if(!a)return;for(let i=0;i+1<pts.length;i++){const p=pts[i],q=pts[i+1],L=Math.hypot(q[0]-p[0],q[2]-p[2]),n=Math.max(2,Math.ceil(L/2.6)),nx=(q[2]-p[2])/L,nz=-(q[0]-p[0])/L,at=t=>[p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t-sag*4*t*(1-t)*Math.min(1.6,L/3),p[2]+(q[2]-p[2])*t];
  for(let s=0;s<n;s++){const A=at(s/n),B=at((s+1)/n);for(const e of[1,-1]){const u=e>0?[A,B]:[B,A];K.quad('pr2',[u[0][0],u[0][1]-h/2,u[0][2]],[u[1][0],u[1][1]-h/2,u[1][2]],[u[1][0],u[1][1]+h/2,u[1][2]],[u[0][0],u[0][1]+h/2,u[0][2]],[-nx*e,0,-nz*e],[a[0],a[1],a[2],a[1],a[2],a[3],a[0],a[3]])}}}}

// a line of footprints along points [x,z]; Y(x,z) is the height of the snow. w shifts it sideways, back turns it round
export function steps(K,pts,Y,{w=0,back=false,from=0}={}){const a=ART['x:steps'];if(!a)return;const L=1.3,P=back?[...pts].reverse():pts;let r=from;for(let i=1;i<P.length;i++){const[x0,z0]=P[i-1],[x1,z1]=P[i],l=Math.hypot(x1-x0,z1-z0),ux=(x1-x0)/l,uz=(z1-z0)/l;let t=r;for(;t+L<l;t+=L){const c=[];const dr=.16*Math.sin(t*1.3+x0);for(const[u,v]of[[-.37,0],[.37,0],[.37,L],[-.37,L]]){const e=u+w+dr,x=x0+ux*(t+v)-uz*e,z=z0+uz*(t+v)+ux*e;c.push([x,Y(x,z)+.014,z])}K.quad('pr2',c[0],c[1],c[2],c[3],[.6,.4,.69]/* leaning, so that no snow is laid on it */,[a[0],a[1],a[2],a[1],a[2],a[3],a[0],a[3]])}r=Math.max(0,t-l)}}
