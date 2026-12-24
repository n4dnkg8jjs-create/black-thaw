// The drawn map of Varnholm. Everything comes from the real layout: coast, canal, streets, houses, hills.
// Drawn in map metres into square tiles at five scales; the big map and the small one use the same tiles.
import * as L from '../world/layout.js';import {rng,fbm,noise2,clamp,smooth} from '../core/util.js';
export const PAL={paper:'#dfe6e3',land:'#cdd6d2',town:'#d9e0dd',block:'#c3cdc8',yard:'#b7c1bc',park:'#bcc8b4',house:'#93a09a',shed:'#a4afaa',civic:'#6f7d77',jay:'#d39a8c',line:'#101a17',soft:'#5c6964',road:'#f4f7f6',edge:'#7c8883',water0:'#7f959b',water1:'#97aaaf',water2:'#abbbbf',water3:'#bcc9cb',ice:'#e9efef',blue:'#101a17',red:'#b92d18',green:'#6b7a2a',pencil:'#2a3833',yolk:'#f2b22a',side:'#2672b4'};
const H=L.HALF,{lineAt,blockC,PITCH,ROAD,CANAL,N,SEA,BLK,CELL,GN,HG,PIERS,SPECIAL,BUILDINGS}=L;
export const LEVELS=[.4,.8,1.6,3.2,6.4],TILE=512;
const TRAM_Z=5,TRAM_X=3,RED='#b92d18';
// ground that belongs to the military: [poi, radius]
export const GUARDED=[['hq',46],['embassy',44],['barracks',40],['lab',42],['plant',40],['depot',36],['police_hq',30],['prison',64],['airfield',58],['container_yard',36],['crane_dock',34],['fuel1',30],['fuel2',30],['fuel3',30],['crash_site',40],['helipad',34]];
// ---------- things worked out once ----------
let G0=null;
const CH=240; // size of a chunk of line work
function grid(){const m=new Map();return{get(x,z){const k=Math.floor(x/CH)*1000+Math.floor(z/CH);let p=m.get(k);if(!p)m.set(k,p=new Path2D());return p},each(x0,z0,x1,z1,f){for(let i=Math.floor(x0/CH)-0;i<=Math.floor(x1/CH);i++)for(let j=Math.floor(z0/CH);j<=Math.floor(z1/CH);j++){const p=m.get(i*1000+j);if(p)f(p)}}}}
// iso lines of a sampled field, straight segments between cell edges
function iso(nx,nz,x0,z0,st,val,lv,put){for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const a=val(i,j),b=val(i+1,j),c=val(i+1,j+1),d=val(i,j+1);const lo=Math.min(a,b,c,d),hi=Math.max(a,b,c,d);for(const v of lv){if(v<=lo||v>hi)continue;const p=[],X=x0+i*st,Z=z0+j*st,t=(q,w)=>(v-q)/(w-q);if((a<v)!==(b<v))p.push(X+st*t(a,b),Z);if((b<v)!==(c<v))p.push(X+st,Z+st*t(b,c));if((d<v)!==(c<v))p.push(X+st*t(d,c),Z+st);if((a<v)!==(d<v))p.push(X,Z+st*t(a,d));for(let k=0;k+3<p.length;k+=4)put(v,p[k],p[k+1],p[k+2],p[k+3])}}}
const SHIPS=[[194,545,15,74],[-358,492,11,44]];
export const shore=(x,z)=>{let e=z-SEA;for(const p of PIERS){const dx=Math.max(p.x0-x,0,x-p.x1),dz=Math.max(p.z0-z,0,z-p.z1);e=Math.min(e,Math.hypot(dx,dz))}return e};
const depthAt=(x,z)=>{const e=shore(x,z);return e<0?0:e+(fbm(x*.006+4,z*.009+2,3)-.5)*90*smooth(4,90,e)};
function prepare(){if(G0)return G0;const R=rng(1918),g=G0={thin:grid(),bold:grid(),hach:grid(),pines:[],sea:{},snd:[]};
  if(!HG.some(v=>v))L.bakeHeights();
  // hills: height lines every 5 m, strong ones every 20 m, and slope strokes
  const st=CELL*2,n=GN/2,h=(i,j)=>HG[Math.min(GN,j*2)*(GN+1)+Math.min(GN,i*2)],lv=[];for(let v=5;v<90;v+=5)lv.push(v);const inTown=(x,z)=>Math.abs(x)<436&&z>-436;
  iso(n,Math.floor((SEA+H)/st)-1,-H,-H,st,h,lv,(v,a,b,c,d)=>{if(inTown(a,b))return;const p=(v%20?g.thin:g.bold).get(a,b);p.moveTo(a,b);p.lineTo(c,d)});
  for(let z=-H+10;z<SEA-18;z+=13)for(let x=-H+10;x<H-10;x+=13){const a=x+R()*9-4,b=z+R()*9-4;if(inTown(a,b))continue;const gx=L.heightAt(a+3,b)-L.heightAt(a-3,b),gz=L.heightAt(a,b+3)-L.heightAt(a,b-3),s=Math.hypot(gx,gz)/6;if(s<.13||L.roadNear(a,b)[0]<11)continue;const l=clamp(2+s*17,3,11),q=Math.hypot(gx,gz),p=g.hach.get(a,b),X=-gx/q,Z=-gz/q;p.moveTo(a,b);p.lineTo(a+X*l,b+Z*l);if(s>.24){p.moveTo(a+Z*2.6,b-X*2.6);p.lineTo(a+Z*2.6+X*l*.75,b-X*2.6+Z*l*.75)}}
  {const M=160,c=document.createElement('canvas');c.width=c.height=M;const x=c.getContext('2d'),m=x.createImageData(M,M),q=2*H/M,h=(i,j)=>L.heightAt(clamp(-H+i*q,-H,H-1),clamp(-H+j*q,-H,H-1));for(let j=0;j<M;j++)for(let i=0;i<M;i++){const X=-H+(i+.5)*q,Z=-H+(j+.5)*q,k=Z>SEA-20?0:clamp((h(i+2,j+2)-h(i-1,j-1))*.028,-.5,.5)*smooth(434,500,Math.max(Math.abs(X),-Z)),o=(j*M+i)*4,w=k>0;m.data[o]=w?255:84;m.data[o+1]=w?255:92;m.data[o+2]=w?250:84;m.data[o+3]=Math.min(1,Math.abs(k)*(w?1.5:.85))*255}x.putImageData(m,0,0);g.relief=c}
  // forest: same noise as the planted one, one drawn tree stands for a few
  for(let z=-950;z<330;z+=17)for(let x=-950;x<950;x+=17){const a=x+R()*13,b=z+R()*13;if(Math.abs(a)<450&&b>-450)continue;if(fbm(a*.008+3,b*.008,3)<.445||L.heightAt(a,b)<-1||L.roadNear(a,b)[0]<12||L.PADS.some(p=>Math.hypot(a-p[0],b-p[1])<p[2]+9))continue;g.pines.push([a,b,.8+R()*.5])}
  // the sea: depth lines and soundings
  const s2=8,D=(i,j)=>depthAt(-H+i*s2,SEA-4+j*s2);const cols=Math.ceil(H*2/s2)+1,rows=Math.ceil((H-SEA+4)/s2)+1,F=new Float32Array((cols+1)*(rows+1));for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++)F[j*(cols+1)+i]=D(i,j);const f=(i,j)=>F[j*(cols+1)+i];
  for(const v of[14,40,85,150,240,350])g.sea[v]=new Path2D();iso(cols,rows,-H,SEA-4,s2,f,[14,40,85,150,240,350],(v,a,b,c,d)=>{if(b<SEA+1&&d<SEA+1)return;g.sea[v].moveTo(a,b);g.sea[v].lineTo(c,d)});
  {const c=document.createElement('canvas');c.width=cols;c.height=rows;const x=c.getContext('2d'),m=x.createImageData(cols,rows),K=[[0,PAL.water0],[14,PAL.water1],[40,'#a2b3b8'],[85,PAL.water2],[150,'#b4c2c5'],[240,PAL.water3],[350,'#c4cfd1']].map(([a,b])=>[a,parseInt(b.slice(1),16)]);for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){const v=f(i,j);let q=K[0][1];for(const k of K)if(v>=k[0])q=k[1];const o=(j*cols+i)*4;m.data[o]=q>>16;m.data[o+1]=q>>8&255;m.data[o+2]=q&255;m.data[o+3]=255}x.putImageData(m,0,0);g.seaPic=c;g.seaBox=[-H-s2/2,SEA-4-s2/2,cols*s2,rows*s2]}
  for(let z=SEA+26;z<H-20;z+=46)for(let x=-H+26;x<H-20;x+=62){const a=x+(R()-.5)*30,b=z+(R()-.5)*22,e=shore(a,b);if(e<14||SHIPS.some(s=>Math.abs(s[0]-a)<s[2]+12&&Math.abs(s[1]-b)<s[3]/2+14)||a>470&&b>690||a<-520&&b>620)continue;const m=2.4+Math.max(0,depthAt(a,b))*.052;g.snd.push([a,b,Math.floor(m),Math.floor(m%1*10)])}
  // edge of the fast ice: a ragged line with teeth to seaward
  {const p=g.ice=new Path2D(),t=g.teeth=new Path2D();let px,pz;for(let x=-H;x<=H;x+=9){let z=SEA+4;while(z<H&&depthAt(x,z)<58+22*noise2(x*.02,3))z+=3;z+=noise2(x*.13,9)*9;if(x>-H&&Math.abs(z-pz)<70){p.moveTo(px,pz);p.lineTo(x,z);if(Math.round((x+H)/9)%3===0){t.moveTo(x-3,z);t.lineTo(x,z+6);t.lineTo(x+3,z)}}px=x;pz=z}}
  // houses, sorted from north to south so that shadows fall right
  g.houses=BUILDINGS.map(b=>{const s=b.style;return{b,x0:b.x-b.w/2,z0:b.z-b.d/2,x1:b.x+b.w/2,z1:b.z+b.d/2,sh:clamp(b.h*.14,1,6.5),c:s==='jay'||s==='hq'||s==='embassy'||b.i===6&&b.j===1||b.i===7&&b.j===0?PAL.jay:/civic|grand/.test(s)||b.special&&/glass|office/.test(s)?PAL.civic:/ind|shed|garage/.test(s)?PAL.shed:PAL.house,j:s==='jay'||s==='hq'||s==='embassy'||b.i===6&&b.j===1||b.i===7&&b.j===0}}).sort((a,b)=>a.z0-b.z0);
  const c={x:blockC(2),z:blockC(5)};g.houses.push({church:1,x0:c.x-9,z0:c.z-18,x1:c.x+9,z1:c.z+27,sh:5,c:PAL.civic,b:{x:c.x,z:c.z,w:17,d:44,h:20}});
  return g}
// ---------- one piece of map ----------
const hit=(a,x0,z0,x1,z1,m=0)=>a.x1+m>x0&&a.x0-m<x1&&a.z1+m>z0&&a.z0-m<z1;
export function drawArea(g,x0,z0,w,s){const q=prepare(),x1=x0+w,z1=z0+w,px=1/s,near=s>=1.2,close=s>=2.6,LW=(m,min=.7,max=99)=>Math.min(max*px,Math.max(m,min*px));g.save();g.setTransform(s,0,0,s,-x0*s,-z0*s);g.lineJoin='round';g.lineCap='butt';
  const line=(p,c,l,d)=>{g.strokeStyle=c;g.lineWidth=l;g.setLineDash(d||[]);p?g.stroke(p):g.stroke();if(d)g.setLineDash([])},box=(a,b,c,d,f)=>{g.fillStyle=f;g.fillRect(a,b,c,d)};
  box(x0,z0,w,w,PAL.land);
  // hills and woods
  if(z0<SEA&&(x0<-430||x1>430||z0<-430)){
    // higher ground is lighter, like snow lit from the north-west
    g.save();g.beginPath();g.rect(-H,-H,H*2,SEA+H);g.clip();g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';g.drawImage(q.relief,-H,-H,H*2,H*2);g.restore();
    g.lineCap='round';q.hach.each(x0-12,z0-12,x1+12,z1+12,p=>line(p,'rgba(50,66,58,.5)',LW(.55,.5)));if(near)q.thin.each(x0-20,z0-20,x1+20,z1+20,p=>line(p,'rgba(70,88,80,.32)',LW(.35,.6)));q.bold.each(x0-20,z0-20,x1+20,z1+20,p=>line(p,'rgba(60,78,70,.5)',LW(.6,.8)));
    const each=near?1:s>.6?2:3;g.fillStyle='#a3b19f';g.strokeStyle='#4f5b48';g.lineWidth=LW(.5,.6);const big=near?1:s>.6?1.5:2.2;g.beginPath();for(let i=0;i<q.pines.length;i+=each){const[a,b,k]=q.pines[i];if(a<x0-9||a>x1+9||b<z0-9||b>z1+14)continue;const u=k*big*3.1;g.moveTo(a-u*.72,b);g.lineTo(a,b-u*2.3);g.lineTo(a+u*.72,b);g.closePath();g.moveTo(a,b);g.lineTo(a,b+u*.55)}g.fill();g.stroke();g.lineCap='butt'}
  // sea
  if(z1>SEA-6){g.imageSmoothingEnabled=true;const[a,b,c,d]=q.seaBox;g.save();g.beginPath();g.rect(x0,Math.max(z0,SEA-1),w,w);g.clip();g.drawImage(q.seaPic,a,b,c,d);
    // ice along the shore, hatched
    g.save();g.beginPath();g.rect(x0,SEA-1,w,80);g.clip();g.restore();
    for(const v in q.sea)line(q.sea[v],v<50?'rgba(40,84,102,.6)':'rgba(56,98,114,.42)',LW(v<20?.6:.45,.6));
    line(q.ice,'rgba(27,44,53,.62)',LW(.7,.9));if(s>.6){g.fillStyle='rgba(27,44,53,.55)';g.fill(q.teeth)}
    if(s>.6){g.fillStyle='rgba(27,60,78,.78)';g.textAlign='center';const f=near?5.4:8.4;for(let i=0;i<q.snd.length;i++){if(!near&&i%3)continue;const[a,b,m,d]=q.snd[i];if(a<x0-20||a>x1+20||b<z0-20||b>z1+20)continue;g.font=`400 ${f}px "Hakk Tal",sans-serif`;const t=String(m),tw=g.measureText(t).width;g.fillText(t,a,b);g.font=`400 ${f*.66}px "Hakk Tal",sans-serif`;g.fillText(d,a+tw*.5+f*.24,b+f*.2)}}
    drawCartouche(g,s,x0,z0,x1,z1);g.restore();
    // quay wall
    box(x0,SEA-3,w,3.4,'#bac4bf');g.beginPath();g.moveTo(x0,SEA+.4);g.lineTo(x1,SEA+.4);line(null,PAL.line,LW(1.1,1.3))}
  // town ground
  const T=434;if(x1>-T&&x0<T&&z1>-T&&z0<SEA){box(-T,-T,T*2,SEA+T-3,PAL.town);g.beginPath();g.rect(-T,-T,T*2,SEA+T-3);line(null,'rgba(27,44,53,.35)',LW(.5,.6))}
  // country roads
  // the reservoir above the town and its dam
  {const r=L.RES,D=r?.dam;if(r&&r.x+r.r>x0&&D.x-6<x1&&r.z+r.r>z0&&r.z-r.r<z1){g.beginPath();g.arc(r.x,r.z,r.r,0,6.29);g.fillStyle=PAL.ice;g.fill();line(null,PAL.line,LW(.8,1.1));g.beginPath();for(let k=1;k<4;k++)g.arc(r.x,r.z,r.r*(1-k*.2),.3,2.2);line(null,'rgba(56,98,114,.45)',LW(.3,.5));box(D.x-2.2,D.z0,4.4,D.z1-D.z0,PAL.line)}}
  const paths=L.roadPaths(),trace=p=>{g.beginPath();p.forEach((v,i)=>g[i?'lineTo':'moveTo'](v[0],v[1]))};g.lineCap='round';for(const p of paths){trace(p);line(null,'#6f7b76',LW(11,3.4))}for(const p of paths){trace(p);line(null,PAL.road,LW(8.6,2.1))}g.lineCap='butt';
  if(x1>-T&&x0<T&&z1>-T&&z0<SEA+4){
    // blocks
    const i0=clamp(Math.floor((x0+420)/PITCH),0,N-1),i1=clamp(Math.floor((x1+420)/PITCH),0,N-1),j0=clamp(Math.floor((z0+420)/PITCH),0,N-1),j1=clamp(Math.floor((z1+420)/PITCH),0,N-1);
    // streets: an edge, then the white; tram streets are wider set and carry the rails
    for(const pass of[0,1])for(let k=0;k<=N;k++){const v=lineAt(k),big=k===TRAM_Z||k===8||k===4,bigx=k===TRAM_X||k===5||k===6,e=pass?0:LW(1.1,.8);const wz=(big?ROAD+3:ROAD)+e*2,wx=(bigx?ROAD+3:ROAD)+e*2;const c=pass?PAL.road:PAL.edge;if(!pass)continue;box(-T,v-wz/2,T*2,wz,c);if(k!==CANAL)box(v-wx/2,-T,wx,T+SEA-3,c)}
    for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const cx=blockC(i),cz=blockC(j),S=SPECIAL[i+','+j],r=BLK/2-1,D=L.district(cx,cz);box(cx-r,cz-r,r*2,r*2,'#e4eae7');const y=r-3.6;box(cx-y,cz-y,y*2,y*2,S?.park?PAL.park:S?.square||S?.plaza?'#e4eae7':S?.yard||S?.rail||S?.scrap||S?.tanks||S?.motor||S?.sub||S?.cranes?PAL.yard:D==='Old Town'?'#c9d1cd':D==='Centre'?'#c6cfcb':D==='Foundry'||D==='Harbour'?'#bcc6c1':D==='Research'?'#c8d1ce':PAL.block);
      g.beginPath();g.rect(cx-r,cz-r,r*2,r*2);line(null,near?'rgba(27,44,53,.6)':'rgba(27,44,53,.4)',LW(.35,.7));if(close){g.beginPath();g.rect(cx-y,cz-y,y*2,y*2);line(null,'rgba(27,44,53,.18)',.25)}ground(g,i,j,cx,cz,S,s,LW,line,box)}
    // ground where nothing grows
    for(const[cX,cZ,w,d]of L.DEAD||[]){const X=cX-w/2,Z=cZ-d/2;if(X>x1||X+w<x0||Z>z1||Z+d<z0)continue;box(X,Z,w,d,'#b9b7a6');g.save();g.beginPath();g.rect(X,Z,w,d);g.clip();g.beginPath();for(let k=-d;k<w;k+=1.7){g.moveTo(X+k,Z+d);g.lineTo(X+k+d,Z)}line(null,'rgba(92,40,28,.6)',LW(.25,.5));g.restore();g.beginPath();g.rect(X,Z,w,d);line(null,PAL.line,LW(.4,.7));if(near){g.fillStyle=PAL.line;g.textAlign='center';g.font='500 3.6px "Hakk Tal",sans-serif';g.fillText('Dead ground',X+w/2,Z+d+4.4)}}
    // private gardens with their hedges and drives, and the lanes behind the old town houses
    for(const p of L.PLOTS||[]){const X=p.x-p.w/2,zA=Math.min(p.cz+p.s,p.cz+p.s*31),dz=30;if(X>x1||X+p.w<x0||zA>z1||zA+dz<z0)continue;box(X,zA,p.w,dz,PAL.park);if(p.drive)box(p.drive.x-1.4,Math.min(p.drive.z0,p.drive.z1),2.8,Math.abs(p.drive.z0-p.drive.z1),PAL.road);g.beginPath();g.rect(X,zA,p.w,dz);line(null,'rgba(50,72,56,.6)',LW(.35,.6))}
    // canal: iced over, with stone quays and the crossings
    const cx=lineAt(CANAL);if(cx+12>x0&&cx-12<x1){box(cx-7,-420,14,SEA+420,PAL.water1);for(let j=0;j<N;j++){const a=lineAt(j)+7;box(cx-6.2,a,12.4,BLK,PAL.ice)}g.beginPath();for(let z=-416;z<430;z+=5){if(z<z0-6||z>z1+6)continue;const a=noise2(z*.3,2)*8-4;g.moveTo(cx+a-2.6,z);g.lineTo(cx+a+2.2,z-1)}line(null,'rgba(56,98,114,.55)',LW(.3,.5));for(const e of[-7.4,7.4]){g.beginPath();g.moveTo(cx+e,-427);g.lineTo(cx+e,SEA);line(null,PAL.line,LW(.9,1.1))}
      for(let k=0;k<=N;k++){const z=lineAt(k),big=k===4||k===7||k===5;box(cx-10,z-(big?8.5:7),20,big?17:14,PAL.road);g.beginPath();for(const e of[-1,1]){const y=z+e*(big?8.5:7);g.moveTo(cx-11.5,y+e*2.2);g.lineTo(cx-8.5,y);g.lineTo(cx+8.5,y);g.lineTo(cx+11.5,y+e*2.2)}line(null,PAL.line,LW(1.1,1.2))}}
    // tram rails
    g.beginPath();for(const e of near?[-2.1,-.7,.7,2.1]:[0]){g.moveTo(-T,lineAt(TRAM_Z)+e);g.lineTo(T,lineAt(TRAM_Z)+e);g.moveTo(lineAt(TRAM_X)+e,-T);g.lineTo(lineAt(TRAM_X)+e,SEA-3)}line(null,'rgba(27,44,53,.6)',LW(.22,.6));if(near){g.beginPath();g.moveTo(-T,lineAt(TRAM_Z));g.lineTo(T,lineAt(TRAM_Z));g.moveTo(lineAt(TRAM_X),-T);g.lineTo(lineAt(TRAM_X),SEA-3);line(null,'rgba(27,44,53,.35)',2.6,[.35,2.4])}
    if(close){g.beginPath();for(let k=0;k<=N;k++)if(k!==TRAM_Z&&k!==TRAM_X){const v=lineAt(k);for(let u=0;u<N;u++){const a=lineAt(u)+9,b=lineAt(u+1)-9;g.moveTo(a,v);g.lineTo(b,v);if(k!==CANAL){g.moveTo(v,a);g.lineTo(v,b)}}}line(null,'rgba(27,44,53,.2)',.3,[3,4])}
  }
  // piers and what lies beside them
  for(const p of PIERS)if(p.x1>x0-4&&p.x0<x1+4&&p.z1>z0&&p.z0<z1+4){box(p.x0+1.4,p.z0,p.x1-p.x0,p.z1-p.z0+1.6,'rgba(27,60,78,.35)');box(p.x0,p.z0-2,p.x1-p.x0,p.z1-p.z0+2,'#c9d2ce');g.beginPath();g.moveTo(p.x0,p.z0+4.4);g.lineTo(p.x0,p.z1);g.lineTo(p.x1,p.z1);g.lineTo(p.x1,p.z0+4.4);line(null,PAL.line,LW(.8,1.1));if(near){g.beginPath();for(let z=p.z0+8;z<p.z1;z+=close?3:6){g.moveTo(p.x0,z);g.lineTo(p.x1,z)}line(null,'rgba(27,44,53,.22)',LW(.2,.5))}}
  for(const[x,z,a,l]of SHIPS){g.beginPath();g.moveTo(x-a/2,z-l/2+2);g.lineTo(x-a/2,z+l*.28);g.quadraticCurveTo(x-a*.42,z+l*.42,x,z+l/2);g.quadraticCurveTo(x+a*.42,z+l*.42,x+a/2,z+l*.28);g.lineTo(x+a/2,z-l/2+2);g.closePath();g.fillStyle=a>12?PAL.jay:'#e9efec';g.fill();line(null,PAL.line,LW(.7,1.1));box(x-a*.32,z-l*.38,a*.64,l*.2,a>12?'#b5675a':PAL.civic);if(near){g.beginPath();g.rect(x-a*.32,z-l*.38,a*.64,l*.2);for(const k of[-.08,.06,.2]){g.rect(x-a*.28,z+l*k,a*.56,l*.1)}line(null,PAL.line,LW(.4,.6))}}
  // houses: shadow to the south-east, body, roof line
  const hs=q.houses.filter(b=>hit(b,x0,z0,x1,z1,8));g.fillStyle='rgba(38,44,40,.36)';for(const b of hs){const d=b.sh;g.beginPath();g.moveTo(b.x0,b.z1);g.lineTo(b.x0+d,b.z1+d);g.lineTo(b.x1+d,b.z1+d);g.lineTo(b.x1+d,b.z0+d);g.lineTo(b.x1,b.z0);g.lineTo(b.x1,b.z1);g.fill()}
  for(const b of hs){const W=b.x1-b.x0,D=b.z1-b.z0;if(b.church){const x=b.b.x;g.beginPath();g.moveTo(x-8,b.z0+5);g.lineTo(x-4,b.z0);g.lineTo(x+4,b.z0);g.lineTo(x+8,b.z0+5);g.lineTo(x+8,b.z1-6);g.lineTo(x+4.5,b.z1-6);g.lineTo(x+4.5,b.z1);g.lineTo(x-4.5,b.z1);g.lineTo(x-4.5,b.z1-6);g.lineTo(x-8,b.z1-6);g.closePath();g.fillStyle=b.c;g.fill();line(null,PAL.line,LW(.6,.8));continue}
    box(b.x0,b.z0,W,D,b.c);if(b.j&&s>.6){g.save();g.beginPath();g.rect(b.x0,b.z0,W,D);g.clip();g.beginPath();for(let k=-D;k<W;k+=near?3:4.5){g.moveTo(b.x0+k,b.z1);g.lineTo(b.x0+k+D,b.z0)}line(null,RED,LW(.35,.7));g.restore()}
    if(near&&!b.j){g.beginPath();const lng=W>D,r=Math.min(W,D)/2;if(b.c===PAL.shed){for(let k=1;k<(lng?W:D)/7;k++)lng?(g.moveTo(b.x0+k*7,b.z0),g.lineTo(b.x0+k*7,b.z1)):(g.moveTo(b.x0,b.z0+k*7),g.lineTo(b.x1,b.z0+k*7))}else if(r<9){lng?(g.moveTo(b.x0,(b.z0+b.z1)/2),g.lineTo(b.x1,(b.z0+b.z1)/2)):(g.moveTo((b.x0+b.x1)/2,b.z0),g.lineTo((b.x0+b.x1)/2,b.z1))}else{const m=2.2;g.rect(b.x0+m,b.z0+m,W-m*2,D-m*2)}line(null,'rgba(27,44,53,.32)',LW(.25,.5))}
    g.beginPath();g.rect(b.x0,b.z0,W,D);line(null,b.j?'#7c2a1e':'rgba(27,44,53,.85)',LW(.45,s<.6?.5:.75))}
  // the administration's red overprint
  if(s>.6)for(const[k,r]of GUARDED){const p=L.POI[k];if(!p||p.x+r<x0||p.x-r>x1||p.z+r<z0||p.z-r>z1)continue;const t=k==='prison'||k==='airfield'||k==='crash_site';g.beginPath();t?g.arc(p.x,p.z,r,0,6.3):0;if(t){g.save();g.clip();g.beginPath();for(let u=-r*2;u<r*2;u+=9){g.moveTo(p.x+u-r,p.z+r);g.lineTo(p.x+u+r,p.z-r)}line(null,'rgba(178,58,40,.3)',LW(.5,.7));g.restore();g.beginPath();g.arc(p.x,p.z,r,0,6.3);line(null,RED,LW(.9,1.2),[7,3])}else{const cx=blockC(Math.floor((p.x+420)/PITCH)),cz=blockC(Math.floor((p.z+420)/PITCH)),a=BLK/2+.6;g.rect(cx-a,cz-a,a*2,a*2);line(null,RED,LW(1.1,1.4),[6,2.4])}}
  g.restore();
  // paper grain in screen dots, the same for every tile so the seams match
  g.fillStyle=g.createPattern(grain(),'repeat');g.fillRect(0,0,w*s,w*s)}
// what stands on the open blocks
function ground(g,i,j,cx,cz,S,s,LW,line,box){if(!S||s<.7)return;const near=s>=1.2,ink=PAL.line;const tree=(x,z,r)=>{g.moveTo(x+r,z);g.arc(x,z,r,0,6.3)};
  if(S.park){const R=rng(i*7+j);g.beginPath();g.moveTo(cx-34,cz+20);g.bezierCurveTo(cx-10,cz+6,cx+6,cz+26,cx+34,cz-12);g.moveTo(cx-20,cz-34);g.quadraticCurveTo(cx+4,cz,cx-6,cz+34);line(null,PAL.road,LW(2.4,1.4));g.beginPath();for(let k=0;k<46;k++)tree(cx-31+R()*62,cz-31+R()*62,1.8+R()*1.6);g.fillStyle='#a3ad86';g.fill();line(null,'#58663f',LW(.35,.6));return}
  if(S.square||S.plaza){g.beginPath();for(let k=-28;k<=28;k+=7){g.moveTo(cx+k,cz-28);g.lineTo(cx+k,cz+28);g.moveTo(cx-28,cz+k);g.lineTo(cx+28,cz+k)}line(null,'rgba(27,44,53,.16)',LW(.3,.5));g.beginPath();for(let k=0;k<4;k++)for(const e of[-1,1])tree(cx+e*29,cz-24+k*16,2.6);g.fillStyle='#b7bd9d';g.fill();line(null,'#58663f',LW(.35,.6));if(S.plaza){g.beginPath();g.rect(cx-4.5,cz-4.5,9,9);g.moveTo(cx-1.6,cz-1.6);g.rect(cx-1.6,cz-1.6,3.2,3.2);line(null,ink,LW(.5,.8))}return}
  if(S.church){const R=rng(5);g.beginPath();for(let k=0;k<16;k++)tree(cx+(k%2?1:-1)*(17+R()*12),cz-26+k*3.3,2.4);g.fillStyle='#b7bd9d';g.fill();line(null,'#58663f',LW(.35,.6))}
  if(S.rail){for(const o of[-16,-8,0,8]){g.beginPath();g.moveTo(cx+o,cz-42);g.lineTo(cx+o,cz+42);if(near){line(null,ink,2.7,[.5,1.9]);g.beginPath();for(const q of[-.8,.8]){g.moveTo(cx+o+q,cz-42);g.lineTo(cx+o+q,cz+42)}line(null,ink,LW(.35,.7))}else line(null,ink,LW(1.2,1.2),[3,2])}for(const[o,z]of[[-16,-14],[-16,2],[0,10],[8,-20],[8,-4]]){box(cx+o-1.7,cz+z-6,3.4,12,'#8d7a6c');g.beginPath();g.rect(cx+o-1.7,cz+z-6,3.4,12);line(null,ink,LW(.35,.6))}}
  if(S.tanks){const pump=S.name==='Pumping station';g.beginPath();for(let a=0;a<2;a++)for(let b=0;b<(pump?1:2);b++)tree(cx-13+a*26,pump?cz+18:cz-15+b*22,7.4);g.fillStyle='#ecebe0';g.fill();line(null,ink,LW(.5,.9));if(near){g.beginPath();for(let a=0;a<2;a++)for(let b=0;b<(pump?1:2);b++)tree(cx-13+a*26,pump?cz+18:cz-15+b*22,4.6);line(null,ink,LW(.25,.5))}}
  if(S.dome){g.beginPath();tree(cx,cz-10,20);g.fillStyle='#dfe9e6';g.fill();line(null,ink,LW(.6,.9));g.beginPath();for(let k=0;k<14;k++){const a=k/14*6.283;g.moveTo(cx,cz-10);g.lineTo(cx+Math.cos(a)*20,cz-10+Math.sin(a)*20)}tree(cx,cz-10,10);line(null,'rgba(27,44,53,.4)',LW(.25,.5))}
  if(S.green)for(let k=0;k<3;k++){const x=cx-20+k*20;box(x-7,cz-24,14,40,'#dfe9e0');g.beginPath();g.rect(x-7,cz-24,14,40);g.moveTo(x,cz-24);g.lineTo(x,cz+16);for(let q=1;q<8;q++){g.moveTo(x-7,cz-24+q*5);g.lineTo(x+7,cz-24+q*5)}line(null,ink,LW(.35,.6))}
  if(S.heli){g.beginPath();tree(cx+10,cz-10,12);g.fillStyle='#e9e6da';g.fill();line(null,ink,LW(.5,.9));g.beginPath();g.moveTo(cx+7,cz-15);g.lineTo(cx+7,cz-5);g.moveTo(cx+13,cz-15);g.lineTo(cx+13,cz-5);g.moveTo(cx+7,cz-10);g.lineTo(cx+13,cz-10);line(null,ink,LW(1.1,1.2))}
  if(S.yard){g.beginPath();for(let a=0;a<4;a++)for(let b=0;b<4;b++){const v=(a%2)*(b%2),w=v?6:2.4,d=v?2.4:6;g.rect(cx-22+a*14.5-w/2,cz-22+b*14.5-d/2,w,d)}g.fillStyle='#a08373';g.fill();line(null,ink,LW(.35,.6))}
  if(S.scrap){const R=rng(3);g.beginPath();for(let k=0;k<40;k++){const x=cx-10+R()*38,z=cz-28+R()*56;g.moveTo(x,z);g.lineTo(x+R()*4-2,z+R()*4-2);g.lineTo(x+R()*4-2,z+R()*4-2)}line(null,'rgba(27,44,53,.6)',LW(.45,.6))}
  if(S.sub){g.beginPath();for(let k=0;k<3;k++)g.rect(cx+.5+k*7,cz-11.5,3,3);for(const e of[-6,20]){g.moveTo(cx+2+e-2,cz-20);g.lineTo(cx+2+e+2,cz-16);g.moveTo(cx+2+e+2,cz-20);g.lineTo(cx+2+e-2,cz-16)}line(null,ink,LW(.5,.8))}
  if(S.cranes)for(const e of[-1,1]){const x=cx+e*20,z=cz+30;g.beginPath();g.rect(x-4,z-4,8,8);g.moveTo(x-4,z-4);g.lineTo(x+4,z+4);g.moveTo(x+4,z-4);g.lineTo(x-4,z+4);g.moveTo(x,z);g.lineTo(x+e*3,z+22);line(null,ink,LW(.6,.9))}
  if(S.metro){const x=cx,z=cz+(S.name==='Central metro'?-16:8);box(x-3.4,z-3.4,6.8,6.8,PAL.blue)}
  if(S.motor)for(let k=0;k<4;k++){box(cx-24+k*8,cz+18,4,8,'#b5675a');g.beginPath();g.rect(cx-24+k*8,cz+18,4,8);line(null,ink,LW(.3,.5))}}
// printed title, compass and scale, out on the water where charts have them
function drawCartouche(g,s,x0,z0,x1,z1){const X=-930,Z=640;const ink=PAL.line,F=(w,p,i)=>`${i?'italic ':''}${w} ${p}px "Hakk Tal",sans-serif`;
  if(x1>X-10&&x0<X+420&&z1>Z-10&&z0<Z+300){g.textAlign='left';g.fillStyle=ink;g.font='700 66px Hakk,sans-serif';g.fillText('Varnholm',X+4,Z+70);g.font=F(400,23,1);g.fillText('Town, port and approaches',X+8,Z+102);g.lineWidth=.8;g.strokeStyle=ink;g.beginPath();g.moveTo(X+6,Z+116);g.lineTo(X+330,Z+116);g.moveTo(X+6,Z+119);g.lineTo(X+330,Z+119);g.stroke();g.font=F(400,14.5);['Surveyed by the Harbour Board, revised 2019.','Depths in metres below mean winter level.','Fast ice as observed in January.'].forEach((t,k)=>g.fillText(t,X+8,Z+140+k*18));
    // scale
    const y=Z+206;g.lineWidth=1;for(let k=0;k<4;k++){g.fillStyle=k%2?PAL.road:ink;g.fillRect(X+8+k*50,y,50,5);g.strokeRect(X+8+k*50,y,50,5)}g.fillStyle=ink;g.font=F(400,13);g.textAlign='center';[0,50,100,150,200].forEach((v,k)=>g.fillText(v,X+8+k*50,y-4));g.textAlign='left';g.fillText('metres',X+218,y+5);
    // stamp of the administration
    g.save();g.translate(X+262,Z+222);g.rotate(-.12);g.globalAlpha=.86;g.strokeStyle=g.fillStyle=RED;g.lineWidth=2.6;g.strokeRect(-6,-27,176,54);g.lineWidth=.8;g.strokeRect(-2,-23,168,46);g.textAlign='center';g.font='700 21px "Hakk Tal",sans-serif';g.fillText('Passed for civil use',82,-2);g.font='600 12.5px "Hakk Tal",sans-serif';g.fillText('J.A.Y. Administration, 14 Jan 2022',82,14);g.restore()}
  const cx=690,cz=800,r=112;if(x1>cx-r-20&&x0<cx+r+20&&z1>cz-r-30&&z0<cz+r+20){g.save();g.translate(cx,cz);g.strokeStyle=g.fillStyle='rgba(16,26,23,.8)';g.lineWidth=1;for(const q of[r,r-9,r-34])g.beginPath(),g.arc(0,0,q,0,6.3),g.stroke();g.beginPath();for(let a=0;a<360;a+=5){const t=a*Math.PI/180,l=a%30?a%10?4:7:9;g.moveTo(Math.sin(t)*r,-Math.cos(t)*r);g.lineTo(Math.sin(t)*(r-l),-Math.cos(t)*(r-l))}g.stroke();g.font=F(400,12);g.textAlign='center';for(let a=0;a<360;a+=30){g.save();g.rotate(a*Math.PI/180);g.fillText(a,0,-r+22);g.restore()}
    for(let k=0;k<8;k++){g.save();g.rotate(k*Math.PI/4);const l=k%2?48:74;g.beginPath();g.moveTo(0,-l);g.lineTo(k%2?6:9,-9);g.lineTo(0,0);g.closePath();g.fill();g.beginPath();g.moveTo(0,-l);g.lineTo(k%2?-6:-9,-9);g.lineTo(0,0);g.closePath();g.fillStyle='#dfe6e3';g.fill();g.stroke();g.fillStyle='rgba(16,26,23,.8)';g.restore()}g.font=F(700,22);g.fillText('N',0,-r-7);g.restore()}}
let gr=null;function grain(){if(gr)return gr;const c=gr=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d'),d=x.createImageData(256,256),R=rng(77);const n=(a,b)=>noise2((a+256)%256,(b+256)%256);for(let j=0;j<256;j++)for(let i=0;i<256;i++){const o=(j*256+i)*4,v=R(),f=(v<.5?0:255);d.data[o]=d.data[o+1]=d.data[o+2]=f;d.data[o+3]=Math.abs(v-.5)*22}x.putImageData(d,0,0);return c}
// ---------- tiles ----------
const tiles=new Map();let clock=0;const MAXT=110;
const key=(l,i,j)=>l*1e6+(i+400)*1e3+(j+400);
export function tile(l,i,j,make=true){const k=key(l,i,j);let t=tiles.get(k);if(!t){if(!make)return null;const s=LEVELS[l],w=TILE/s;const c=document.createElement('canvas');c.width=c.height=TILE;drawArea(c.getContext('2d',{alpha:false}),-H+i*w,-H+j*w,w,s);t={c,u:0};tiles.set(k,t);if(tiles.size>MAXT){let o=null,m=1e18;for(const[q,v]of tiles)if(v.u<m&&q!==k&&!v.keep){m=v.u;o=q}if(o!=null)tiles.delete(o)}}t.u=++clock;return t}
export const levelFor=s=>{let l=0;while(l<LEVELS.length-1&&LEVELS[l]<s*.82)l++;return l};
// Draw the part x0..x1, z0..z1 through the current transform (map metres). Returns how many tiles are still missing.
export function blit(g,x0,z0,x1,z1,l,budget=1){const w=TILE/LEVELS[l],a=Math.max(0,Math.floor((x0+H)/w)),b=Math.min(Math.ceil(2*H/w)-1,Math.floor((x1+H)/w)),c=Math.max(0,Math.floor((z0+H)/w)),d=Math.min(Math.ceil(2*H/w)-1,Math.floor((z1+H)/w));let miss=0;const e=.6/LEVELS[l]*.5;
  for(let j=c;j<=d;j++)for(let i=a;i<=b;i++){let t=tile(l,i,j,false);if(!t&&budget>0){t=tile(l,i,j);budget--}if(t){g.drawImage(t.c,-H+i*w,-H+j*w,w+e,w+e);continue}miss++;
    for(let q=l-1;q>=0;q--){const W=TILE/LEVELS[q],r=W/w,I=Math.floor(i/r),J=Math.floor(j/r),p=tile(q,I,J,false);if(!p)continue;g.drawImage(p.c,(i/r-I)*TILE,(j/r-J)*TILE,TILE/r,TILE/r,-H+i*w,-H+j*w,w+e,w+e);break}}
  return miss}
export const stats=()=>tiles.size;
// draw the tiles a level needs for the town, a few at a time, while nothing else is going on
export function warm(l,x0=-430,z0=-430,x1=430,z1=560){const w=TILE/LEVELS[l],q=[];for(let j=Math.max(0,Math.floor((z0+H)/w));j<=Math.floor((z1+H)/w);j++)for(let i=Math.max(0,Math.floor((x0+H)/w));i<=Math.floor((x1+H)/w);i++)q.push([i,j]);const idle=window.requestIdleCallback||(f=>setTimeout(f,60));const go=()=>{const n=q.shift();if(!n)return;tile(l,...n);idle(go,{timeout:900})};idle(go,{timeout:900})}
