// Ground: streets with ruts and slush, pavements with ploughed banks, courtyards, parks, canal, sea wall, piers, terrain.
// One blended surface: every vertex says what lies underneath (asphalt, slabs, cobbles) and how much snow, water and dirt is on it.
import * as THREE from 'three';
import {rng,noise2,clamp,lerp,smooth} from '../core/util.js';
import * as L from './layout.js';import {M,U,BUCKET} from './materials.js';import {G} from '../core/game.js';import {Kit} from './kit.js';import {DOORS} from './buildings.js';import {buildStops} from './streets.js';import {bridge,canalSide,BSMOKE} from './bridges.js';import {initPrint} from './print.js';
const{GN,CELL,HALF,HG,O,PITCH,ROAD,N,WALK,BLK,LOT,lineAt,blockC,CANAL,SPECIAL}=L;
export const TRAM_Z=5,TRAM_X=3;                                     // tram streets: E-W line 5 and N-S line 3
export const VENTS=[];                                            // warm grates in the pavement, kept free of snow
{const R=rng(77);for(let j=0;j<N;j++)for(let i=0;i<N;i++){const D=L.district(blockC(i),blockC(j));if(R()<(D==='Centre'?.8:D==='Old Town'?.45:.2)){const k=R()*4|0,u=(R()-.5)*44,r=BLK/2-1.35;VENTS.push({x:blockC(i)+(k<2?u:k===2?r:-r),z:blockC(j)+(k===0?r:k===1?-r:u),yaw:k<2?0:Math.PI/2})}}}
const V={y:0,a:1,b:0,c:0,cov:1,wet:0,tr:0,dirt:0,ao:1},put=(y,a,b,c,cov,wet,tr,dirt,ao=1)=>{V.y=y;V.a=a;V.b=b;V.c=c;V.cov=cov;V.wet=wet;V.tr=tr;V.dirt=dirt;V.ao=ao};
const by=v=>v<=0?0:v>=1?255:v*255;
// xs, zs ascending; f(x,z) fills V; skip(x,z) leaves out a cell
function grid(K,xs,zs,f,skip,key='ground'){const o=K._(key),C=xs.length,R=zs.length;o.need(C*R,(C-1)*(R-1)*6);const s=o.v,Y=new Float32Array(C*R);
  for(let r=0;r<R;r++)for(let c=0;c<C;c++){const x=xs[c],z=zs[R-1-r],i=o.v++,q=i*4;f(x,z);Y[r*C+c]=V.y;o.p[i*3]=x;o.p[i*3+1]=V.y;o.p[i*3+2]=z;o.t[q]=by(V.a);o.t[q+1]=by(V.b);o.t[q+2]=by(V.c);o.t[q+3]=by(V.ao);o.x[q]=by(V.cov);o.x[q+1]=by(V.wet);o.x[q+2]=by(V.tr);o.x[q+3]=by(V.dirt)}
  for(let r=0;r<R;r++)for(let c=0;c<C;c++){const l=Math.max(0,c-1),t=Math.min(C-1,c+1),d=Math.max(0,r-1),u=Math.min(R-1,r+1),nx=-(Y[r*C+t]-Y[r*C+l])/(xs[t]-xs[l]),nz=-(Y[d*C+c]-Y[u*C+c])/(zs[R-1-d]-zs[R-1-u]),m=Math.hypot(nx,1,nz),q=(s+r*C+c)*4;o.n[q]=nx/m*127;o.n[q+1]=127/m;o.n[q+2]=nz/m*127}
  let j=o.k;const I=o.i;for(let r=0;r<R-1;r++)for(let c=0;c<C-1;c++){if(skip&&skip((xs[c]+xs[c+1])/2,(zs[R-1-r]+zs[R-2-r])/2,(xs[c+1]-xs[c])/2,(zs[R-1-r]-zs[R-2-r])/2))continue;const a=s+r*C+c,b=a+1,t=a+C,u=t+1;I[j++]=a;I[j++]=b;I[j++]=u;I[j++]=a;I[j++]=u;I[j++]=t}o.k=j;if(key==='ground')L.stampGrid(xs,zs,Y)}
const lin=(a,b,n)=>Array.from({length:n+1},(_,i)=>a+(b-a)*i/n);
// ---- the street profile, v = metres from the centre line, e = metres from the nearest junction edge ----
const RUT=[-3.85,-2.35,2.35,3.85],COL=[-7,-6.5,-5.3,-4.5,-3.85,-3.1,-2.35,-1.5,-.7,.7,1.5,2.35,3.1,3.85,4.5,5.3,6.5,7];
function road(x,z,v,e,main,tram){const av=Math.abs(v),n=noise2(x*.23+5,z*.23),n2=noise2(x*.61,z*.61+9);let rut=1;for(const r of RUT)rut=Math.min(rut,Math.abs(v-r)/.62);rut=clamp(rut,0,1);
  let cov=lerp(main?.05:.22,main?.52:.80,rut)+(n-.5)*.35;if(av>4.6)cov=lerp(cov,1.02,smooth(4.5,6.3,av));if(tram&&av<3)cov=Math.min(cov,.18+.25*n2);
  const cr=smooth(4.6,.4,e);cov=lerp(cov,.34+.22*n2,cr*.85);const slush=1-rut;
  put(.004+(cov>.4?(cov-.4)*.07*(.5+n2):0)*(1-cr)*smooth(0,1.5,e),tram&&av<3?.15:1,0,tram&&av<3?.85:0,cov,.25+.5*slush+.45*cr,.75*(1-smooth(5,6.5,av)),clamp(.25+.55*slush+.6*cr-(av>5.5?.2:0),0,1),av>6.9?.72:1);return V}
export function buildGround(parent){const P=G.phys,K=new Kit('gr',{shadow:false}),S=new Kit('grs',{far:260,shadow:false}),F=new Kit('grf',{far:150,shadow:true});
  initPrint();terrain(parent);const stops=buildStops(),pois=[...Object.values(L.POI)];
  // ---- blocks: pavement ring, kerb, banks, lot ----
  const dr=new Map();for(const d of DOORS){const k=d.b.i+','+d.b.j;(dr.get(k)||dr.set(k,[]).get(k)).push(d)}const bl=new Map();for(const b of L.BUILDINGS){const k=b.i+','+b.j;(bl.get(k)||bl.set(k,[]).get(k)).push(b)}
  const VB=new Map();for(const v of VENTS){const k=Math.floor((v.x-O)/PITCH)+','+Math.floor((v.z-O)/PITCH);(VB.get(k)||VB.set(k,[]).get(k)).push(v)}
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){const cx=blockC(i),cz=blockC(j),h=BLK/2,w=h-WALK,key=i+','+j,s=SPECIAL[key]||{},D=L.district(cx,cz),ds=dr.get(key)||[],bs=bl.get(key)||[],vs=VB.get(key)||[];for(const k of[K,S,F])k.at(cx,cz);
    P.box(cx,-.35,cz,h,.5,h);
    const old=D==='Old Town',poor=D==='Foundry'||D==='Harbour',heat=(x,z)=>{let q=0;for(const d of ds){const e=Math.hypot(x-d.x-Math.sin(d.yaw)*.7,z-d.z-Math.cos(d.yaw)*.7);if(e<2.2)q=Math.max(q,1-e/2.2)}for(const v of vs){const e=Math.hypot(x-v.x,z-v.z);if(e<1.9)q=Math.max(q,1.25-e/1.7)}return Math.min(1,q)};
    const ring=(x,z)=>{const e=h-Math.max(Math.abs(x-cx),Math.abs(z-cz)),n=noise2(x*.31+3,z*.31),n2=noise2(x*.83,z*.83),path=smooth(1.0,1.8,e)*smooth(4.1,3.2,e),q=heat(x,z),corner=smooth(h-6,h-2,Math.min(Math.abs(x-cx),Math.abs(z-cz)));let cov=lerp(1.0,.60+(n-.5)*.4,path);cov=lerp(cov,.46+.2*n2,corner*.8)*(1-.9*q);if(e<.05)cov=.55;put(.15+(e>.35?.045*cov*n*(1-corner)*(1-q):0),poor?.7:0,poor?.3:1,0,cov,.18+.8*q+.3*corner,path*.95,.18+.4*corner+.25*path,e>3.9?.7:1)};
    const along=[-h,-h+.35,-h+1,-h+1.7,-h+2.6,-w,...lin(-w,w,17).slice(1,-1),w,h-2.6,h-1.7,h-1,h-.35,h],ac=[w,h-3.2,h-2.6,h-1.7,h-1,h-.35,h-.0];
    grid(K,along.map(v=>cx+v),ac.map(v=>cz+v),ring);grid(K,along.map(v=>cx+v),ac.map(v=>cz-v).reverse(),ring);const mid=lin(-w,w,17);grid(K,ac.map(v=>cx+v),mid.map(v=>cz+v),ring);grid(K,ac.map(v=>cx-v).reverse(),mid.map(v=>cz+v),ring);
    // kerb stones: a granite edge with open joints
    for(const[a,b,yw]of[[0,h,0],[0,-h,Math.PI],[h,0,Math.PI/2],[-h,0,-Math.PI/2]]){const n=[Math.sin(yw),Math.cos(yw)];K.box('stone',cx+a-n[0]*.14,.07,cz+b-n[1]*.14,BLK,.176,.3,yw,1.6,'blru')}
    // the lot
    const open=s.park||s.square||s.plaza||s.church||s.dome||s.green||D==='Northgate'||D==='Research',cob=s.square||s.plaza||s.church||(old&&!s.name),asp=poor||s.motor||s.yard||s.cranes||s.heli;const flat=s.heli?12.5:0;
    const px=pois.filter(p=>Math.abs(p.x-cx)<h&&Math.abs(p.z-cz)<h);
    const lot=(x,z)=>{const n=noise2(x*.17+11,z*.17),n2=noise2(x*.5,z*.5+4),n3=noise2(x*1.3,z*1.3);const ux=x-cx,uz=z-cz,edge=smooth(0,2.2,w-Math.max(Math.abs(ux),Math.abs(uz)));let q=heat(x,z),p=0;
      // trodden ways: the two diagonals of open squares, a loop round parks, yards along the drive
      if(open){const a=Math.abs(Math.abs(ux)-Math.abs(uz))/1.414;p=smooth(2.1,.7,a+(n2-.5)*1.4);const r=Math.hypot(ux,uz);if(s.park)p=Math.max(p,smooth(1.7,.6,Math.abs(r-19)+(n2-.5)))}if(s.square||s.plaza)p=Math.max(p,.55+.3*n);if(asp)p=Math.max(p,smooth(.35,.7,n));if(old&&!s.name)p=Math.max(p,smooth(.45,.65,n2)*.8);
      for(const g of px)p=Math.max(p,smooth(5,2,Math.hypot(x-g.x,z-g.z)));
      let cov=lerp(1.08,asp?.40:.56,p)*(1-.85*q)+(n3-.5)*.12;const soft=(1-p)*edge;let y=.15+soft*.058*(n*.6+n2*.4+.2*Math.sin((ux*.8+uz*.35)*1.1+n*7))*(1-q);
      put(Math.min(.208,y),asp?1:0,cob||asp?0:1,cob?1:0,cov,.12+.5*q+.25*p*(asp?1:.3),p,asp?.35+.3*p:.12+.2*p,1)};
    const nl=s.park||s.square||s.plaza||s.church?40:open||old?26:20,ls=lin(-w,w,nl),inB=(x,z,a,b)=>{for(const q of bs)if(Math.abs(x-q.x)+a<q.w/2-.1&&Math.abs(z-q.z)+b<q.d/2-.1)return true;return false};grid(K,ls.map(v=>cx+v),ls.map(v=>cz+v),lot,inB);
    banks(i,j,cx,cz,h,D,ds,s,vs);drifts(cx,cz,bs,ds,w);
    if(s.park||D==='Northgate'||D==='Research'||s.church){const R=rng(i*71+j*13+5);for(let k=0;k<(s.park?16:7);k++){const x=cx+(R()-.5)*50,z=cz+(R()-.5)*50,r=1.1+R()*1.5,hh=.16+R()*.22;if(Math.abs(Math.abs(x-cx)-Math.abs(z-cz))<4.5||Math.abs(Math.hypot(x-cx,z-cz)-19)<3.6||bs.some(b=>Math.abs(x-b.x)<b.w/2+2.6&&Math.abs(z-b.z)<b.d/2+2.6)||px.some(p=>Math.hypot(x-p.x,z-p.z)<6))continue;mound(S,x,z,r,hh,R()*9);P.box(x,.15+hh*.3,z,r*.5,hh*.3,r*.5)}}
  }
  // ---- streets ----
  const along=[0,.6,1.7,2.8,4,...lin(5.5,BLK-5.5,16),BLK-4,BLK-2.8,BLK-1.7,BLK-.6,BLK];
  for(let j=0;j<=N;j++)for(let i=0;i<N;i++){const x0=lineAt(i)+ROAD/2,z=lineAt(j),main=j===TRAM_Z||j===4||j===7||j===3;K.at(x0+35,z);S.at(x0+35,z);const tr=j===TRAM_Z;grid(K,along.map(u=>x0+u),COL.map(v=>z+v),(x,zz)=>road(x,zz,zz-z,Math.min(x-x0,x0+BLK-x),main,tr));lines(K,x0,z,0,tr,main)}
  for(let i=0;i<=N;i++){if(i===CANAL)continue;for(let j=0;j<N;j++){const x=lineAt(i),z0=lineAt(j)+ROAD/2,main=i===TRAM_X||i===5||i===6,tr=i===TRAM_X;K.at(x,z0+35);grid(K,COL.map(v=>x+v),along.map(u=>z0+u),(xx,z)=>road(xx,z,xx-x,Math.min(z-z0,z0+BLK-z),main,tr));lines(K,x,z0,1,tr,main)}}
  const J=[-7,-5,-3.85,-3.1,-2.35,-1.2,0,1.2,2.35,3.1,3.85,5,7];
  for(let j=0;j<=N;j++)for(let i=0;i<=N;i++){const x=lineAt(i),z=lineAt(j);for(const k of[K,S,F])k.at(x+.01,z+.01);const tz=j===TRAM_Z,tx=i===TRAM_X,cn=i===CANAL;grid(K,J.map(v=>x+v),J.map(v=>z+v),(X,Z)=>{const a=Math.abs(X-x),b=Math.abs(Z-z),n=noise2(X*.4,Z*.4),n2=noise2(X*1.1,Z*1.1),far=cn?smooth(5,6.8,b):smooth(4.5,7,Math.min(a,b));put(.004,tz&&b<3||tx&&a<3?.2:1,0,tz&&b<3||tx&&a<3?.8:0,lerp(.30+.35*(n-.3)+.1*n2,.98,far),.55*(1-far),.7,.75-.4*far,1)});
    if(tz)for(const v of[-2.42,-.98,.98,2.42])rail(K,x-7,z+v,14,0);if(tx)for(const v of[-2.42,-.98,.98,2.42])rail(K,x+v,z-7,14,1);
    if(cn)bridge(j,x,z,K,S,F,P)}
  for(const[a,b]of[[-434,lineAt(CANAL)-ROAD/2],[lineAt(CANAL)+ROAD/2,434]])P.box((a+b)/2,-.55,0,(b-a)/2,.5,434); // solid street base either side of the canal
  // rim of the city: verge between the last street and the hills
  K.at(0,0);const rim=(x,z)=>{const n=noise2(x*.2,z*.2);put(.002+.05*n,1,0,0,1.05,0,0,.1)};for(const[a,b,c,d]of[[-434,-427,-434,434],[427,434,-434,434],[-427,427,-434,-427]]){const lx=Math.max(1,Math.round((b-a)/7)),lz=Math.max(1,Math.round((d-c)/7));grid(K,lin(a,b,Math.min(lx,122)),lin(c,d,Math.min(lz,124)),rim,(x,z)=>Math.abs(x-lineAt(CANAL))<7&&z<-427)}
  // ---- canal ----
  const icef=(x,z)=>{const a=Math.abs(x-lineAt(CANAL)),n=noise2(x*.22,z*.13),n2=noise2(x*.7+3,z*.5),pth=smooth(1.5,.5,Math.abs(x-lineAt(CANAL)-Math.sin(z*.07)*2.2+(n2-.5)));put(-1.3+.05*n*n2,1,0,0,lerp(.36+.62*n*n+.1*n2,.62,pth)+(a>5?.35:0),1,pth,.1,.72)};
  const cx=lineAt(CANAL),zA=-420,zB=430;for(const s of[-1,1])P.box(cx+s*(ROAD/2+.3),-2.5,(zA+zB)/2,.3,2.6,(zB-zA)/2);P.box(cx,-1.8,5,7,.5,425);
  for(let j=0;j<N;j++){const cz=blockC(j);for(const k of[K,S,F])k.at(cx+.1,cz);grid(K,lin(cx-7.3,cx+7.3,9),lin(cz-BLK/2-.1,cz+BLK/2+.1,22),icef);canalSide(j,cx,cz,K,S,F,P)}
  for(const k of[K,F])k.at(cx,zA);K.box('rock',cx,-2.5,zA-1,14,5,2);
  for(let j=0;j<=N;j++){const z=lineAt(j);K.at(cx,z);grid(K,lin(cx-7.3,cx+7.3,6),lin(z-7.2,z+7.2,6),icef)}
  // ---- sea wall and piers ----
  P.box(0,-3,430.5,434,3.05,1.5);for(let i=-5;i<5;i++){const x=i*86.8+43.4;K.at(x,430);S.at(x,430);if(Math.abs(x-cx)<44){/* the canal mouth stays part of the wall */}K.box('rock',x,-3,430.5,86.8,6.1,3,0,3,'ulr');for(let q=0;q<43;q++)F.at(x,430).bb('stone',x-42.4+q*2.02,.12,431.7,1.98,.3,.62,{b:.04,skip:'Y'});S.cap([x-43.3,.27,431.4],[x+43.3,.27,431.4],[0,1],.55,.2,i,.1,1.2)}
  for(const p of L.PIERS){const w=p.x1-p.x0,d=p.z1-p.z0,x=(p.x0+p.x1)/2,z=(p.z0+p.z1)/2;for(const k of[K,S,F])k.at(x,z);P.box(x,-1,z,w/2,1,d/2);K.box('concrete',x,-1.02,z,w,2,d,0,3,'u');const mid=(X,Z)=>{const a=Math.abs(X-x),n=noise2(X*.2,Z*.2),n2=noise2(X*.6,Z*.6),pth=smooth(w*.36,w*.2,a+(n-.5)*4);put(.006+.05*(1-pth)*n2*smooth(0,1,w/2-a),.7,.3,0,lerp(1.05,.42+.2*n,pth),.3*pth,pth,.35,1)};grid(K,lin(p.x0,p.x1,14),lin(p.z0,p.z1,Math.round(d/3)),mid);
    for(const e of[-1,1]){K.box('woodP',x+e*(w/2+.06),-.35,z,.16,.5,d,0,2);for(let q=p.z0+6;q<p.z1;q+=12){F.cyl('iron',x+e*(w/2-.5),0,q,.2,.16,.4,10);F.cyl('iron',x+e*(w/2-.5),.38,q,.28,.26,.14,10);F.blob('snowg',x+e*(w/2-.5),.5,q,.25,.12,.25,q,8);K.cyl('barkP',x+e*(w/2+.35),-7,q,.28,.26,7.4,8);S.blob('snowg',x+e*(w/2+.35),.39,q,.27,.16,.27,q,7);for(let t=0;t<3;t++)F.cyl('ice',x+e*(w/2+.1),-.6,q+2+t*2.3,.09,.01,.5+(t%2)*.4,5,{axis:[0,-1,0],cap:false})}for(let q=p.z0+9;q<p.z1;q+=24){F.geo('rubber',new THREE.TorusGeometry(.42,.16,7,14).rotateY(Math.PI/2),new THREE.Matrix4().makeTranslation(x+e*(w/2+.2),-.75,q))}}}
  // ---- roads in the hills ----
  {const off=[-5.2,-4,-2.3,-1.6,-.7,.7,1.6,2.3,4,5.2],cov=[1.1,1,.25,.3,.72,.72,.3,.25,1,1.1];for(const pts of L.roadPaths()){for(let i=0;i<pts.length-1;i++){const[x,z]=pts[i];K.at(x,z);const o=K._('groundO'),s=o.v;o.need(off.length*2,(off.length-1)*6);for(const t of[0,1]){const p=pts[i+t],a=pts[Math.max(0,i+t-1)],b=pts[Math.min(pts.length-1,i+t+1)],dx=b[0]-a[0],dz=b[1]-a[1],q=Math.hypot(dx,dz)||1,nx=-dz/q,nz=dx/q;off.forEach((f,c)=>{const X=p[0]+nx*f,Z=p[1]+nz*f,e=c===0||c===off.length-1,v=o.v++,w=v*4,n=noise2(X*.1,Z*.1);o.p[v*3]=X;o.p[v*3+1]=Math.max(L.heightAt(X,Z),L.heightAt(p[0],p[1])-.35)+(e?-.06:.07);o.p[v*3+2]=Z;if(!e&&!t){const q2=pts[i+1],l=Math.hypot(q2[0]-p[0],q2[1]-p[1]);for(let g=0;g<l;g+=1){const X2=X+(q2[0]-p[0])*g/l,Z2=Z+(q2[1]-p[1])*g/l;L.stampHill(X2,Math.max(L.heightAt(X2,Z2),L.heightAt(p[0]+(q2[0]-p[0])*g/l,p[1]+(q2[1]-p[1])*g/l)-.35)+.07,Z2)}}o.n[w+1]=127;o.t[w]=255;o.t[w+3]=255;o.x[w]=by(cov[c]+(n-.5)*.5);o.x[w+1]=90;o.x[w+2]=160;o.x[w+3]=90})}const C=off.length;let k=o.k;for(let c=0;c<C-1;c++){const a=s+c,b=a+1,t=a+C,u=t+1;o.i.set([a,u,b,a,t,u],k);k+=6}o.k=k}}}
  for(const k of[K,S,F])k.build(parent);(G.smoke??=[]).push(...BSMOKE);
  // ---- helpers that need the kits above ----
  function banks(i,j,cx,cz,h,D,ds,s,vs){const R=rng(i*31+j*977),big=D==='Old Town'||D==='Centre'?1:.8;for(let k=0;k<4;k++){if(k===2&&i===CANAL-1||k===3&&i===CANAL)continue;const n=[[0,1],[0,-1],[1,0],[-1,0]][k],T=[n[1],-n[0]];// T runs along the kerb, to the right when seen from the road
      const at=(u,o,y)=>[cx+T[0]*u+n[0]*(h-o),y,cz+T[1]*u+n[1]*(h-o)],gaps=[];const gap=(x,z,r)=>{const u=(x-cx)*T[0]+(z-cz)*T[1],o=h-((x-cx)*n[0]+(z-cz)*n[1]);if(o>-4&&o<6)gaps.push([u-r,u+r])};for(const d of ds)if(Math.sin(d.yaw)*n[0]+Math.cos(d.yaw)*n[1]>.5)gap(d.x,d.z,1.7);for(const q of stops)if(Math.hypot(q.x-cx,q.z-cz)<60)gap(q.x,q.z,7);for(const v of vs)gap(v.x,v.z,1.4);for(const p of pois)if(Math.hypot(p.x-cx,p.z-cz)<60)gap(p.x,p.z,4);if(s.motor||s.gate||s.fence||s.hq||s.embassy)gaps.push([-6,6]);if(D==='Foundry'||D==='Harbour')gaps.push([-5+R()*14,4+R()*14]);
      let u=-h+4.6;const end=h-4.6;gaps.sort((a,b)=>a[0]-b[0]);const runs=[];for(const g of[...gaps,[end,end+1]]){let e=Math.min(end,g[0]);while(e-u>2.4){const l=Math.min(e-u,9+R()*22);runs.push([u,u+l]);u+=l+(R()<.5?1.1+R()*2:.35)}u=Math.max(u,g[1]);if(u>end)break}
      for(const[a,b]of runs){const len=b-a;if(len<1.6)continue;const m=Math.max(3,Math.round(len/.75)),H=(.30+R()*.24)*big,W=.76+R()*.2,rows=[[],[],[],[],[],[],[]];let top=0;for(let q=0;q<=m;q++){const t=q/m,uu=a+len*t+(q&&q<m?(noise2(uu0(q,a),3)-.5)*.5:0),e=Math.min(1,Math.min(t,1-t)*len/.8),c1=noise2(uu*1.3+cx,k*7+cz),c2=noise2(uu*2.9,cz+k),c3=noise2(uu*.35+cz,k*3.3),hh=H*(.45+.75*c3+.4*(c2-.5))*Math.sqrt(e)+.004,w=W*(.75+.35*c1)*(.4+.6*e);top=Math.max(top,hh);const prof=[[.0-.10*c2*e,-.13+.13*(1-e)],[.05+.06*c1,.42+.25*c2],[.2+.1*c2,.92+.16*(c1-.5)],[.42+.1*c1,1],[.62,.70+.3*(c2-.5)],[.84,.26],[1.06,-.02]];prof.forEach(([o,y],r)=>rows[r].push(at(uu,o*w,.15+y*hh)))}
        const o=S._('snowg'),v0=o.v;L.stampRows(rows);S.sheet('snowg',rows,{ao:r=>[.55,.8,1,1,.97,.92,.85][r]});for(let r=0;r<7;r++)for(let q=0;q<=m;q++)o.x[(v0+r*(m+1)+q)*4+3]=[235,215,150,95,60,40,20][r];
        const hc=Math.min(.12,top*.32),mid=at((a+b)/2,W*.42,.15+hc);if(len>2)P.box(mid[0],mid[1],mid[2],T[0]?len/2-.5:.24,hc,T[0]?.24:len/2-.5);
        for(let q=0;q<len/3.2;q++){const uu=a+R()*len,p=at(uu,-.12+R()*.95,.15),r=.07+R()*.13,on=p;const oo=(cx+n[0]*h-p[0])*n[0]+(cz+n[1]*h-p[2])*n[1];F.stain=1;F.blob('snowg',on[0],oo<0?.004:.15,on[2],r*1.3,r,r,q+uu,5,.3)}}}}
  function uu0(q,a){return q*.7+a}
  function drifts(cx,cz,bs,ds,w){for(const b of bs)for(let n=0;n<4;n++){const len=n<2?b.w:b.d,off=(n<2?b.d:b.w)/2,nx=[0,0,1,-1][n],nz=[1,-1,0,0][n],T=[nz,-nx],ox=b.x+nx*off,oz=b.z+nz*off;const m=Math.max(4,Math.round(len/1.3));let rows=[[],[],[],[]],c=0;const flush=()=>{if(c>1){L.stampRows(rows);S.sheet('snowg',rows,{ao:r=>[.9,1,1,.78][r]})}rows=[[],[],[],[]];c=0};
      for(let q=0;q<=m;q++){const u=-len/2+len*q/m,x=ox+T[0]*u,z=oz+T[1]*u;let bad=false;for(const o of bs)if(o!==b&&Math.abs(x+nx*.4-o.x)<o.w/2+.05&&Math.abs(z+nz*.4-o.z)<o.d/2+.05)bad=true;for(const d of ds)if(d.b===b&&Math.hypot(d.x-x,d.z-z)<1.75)bad=true;const e=noise2(x*.21+b.seed%31,z*.21+n),f=noise2(x*.9,z*.9);if(bad||e<.3){flush();continue}
        const lip=e<.38||q===0||q===m?.35:1,H=(.1+.42*(e-.3)+.08*f)*lip,W=(.3+.36*e)*(.6+.4*lip)+.06;const p=(o,y)=>[x+nx*o,.15+y,z+nz*o];rows[0].push(p(W+.12,-.01));rows[1].push(p(W*.62,H*.30));rows[2].push(p(W*.28,H*.74));rows[3].push(p(.08,H));c++}flush()}}
}
function mound(S,x,z,r,h,sd){const rows=[];for(let k=0;k<5;k++){const t=[1,.78,.5,.22,.03][k],y=[-.02,.22,.68,.94,1][k],l=[];for(let c=0;c<14;c++){const a=c/14*6.283,q=r*t*(1+.25*(noise2(Math.cos(a)*1.3+sd,Math.sin(a)*1.3+sd)-.5)*2);l.push([x+Math.cos(a)*q*1.3,.15+y*h,z-Math.sin(a)*q])}rows.push(l)}L.stampRows(rows);S.sheet('snowg',rows,{closed:true})}
function rail(K,x,z,len,ns){K.paint([1.9,1.9,1.9],.22);for(const[o,w,k,c]of[[0,.07,'steel'],[.075,.05,'dark']]){const y=.016;ns?K.flat(k,x+o-w/2,z,x+o+w/2,z+len,y,1):K.flat(k,x,z+o-w/2,x+len,z+o+w/2,y,1)}K.paint(null)}
// painted lines, crossings and tram rails; the paint knows how much snow lies there and disappears under it
function lines(K,x,z,ns,tram,main){const len=BLK,q=(u0,v0,u1,v1,cov)=>{const y=.012+(cov>.4?.012:0),a=ns?[x+v0,y,z+u1]:[x+u0,y,z+v1],b=ns?[x+v1,y,z+u1]:[x+u1,y,z+v1],c=ns?[x+v1,y,z+u0]:[x+u1,y,z+v0],d=ns?[x+v0,y,z+u0]:[x+u0,y,z+v0];K.quad('mark',a,b,c,d,[0,1,0],[0,0,1,0,1,1,0,1],null,[cov,cov,cov,cov])};
  if(tram){for(const v of[-2.42,-.98,.98,2.42])rail(K,ns?x+v:x,ns?z:z+v,len,ns)}else for(let u=6;u<len-6;u+=6)q(u,-.07,u+2.6,.07,main?.4:.62);
  for(let v=-6;v<6.2;v+=1.5)for(const u of[.6,len-2.8])if(!(tram&&Math.abs(v+.35)<2.7))q(u,v,u+2.2,v+.72,.30);for(const[u,a,b]of[[3.5,ns?-6.6:.3,ns?-.3:6.6],[len-3.8,ns?.3:-6.6,ns?6.6:-.3]])if(!tram)q(u,a,u+.3,b,.36)}
// ---------- hills ----------
function terrain(parent){const CH=40,idx=(i,j)=>j*(GN+1)+i,mat=terrMat();G.phys.terrain().userData;
  for(let cj=0;cj<GN;cj+=CH)for(let ci=0;ci<GN;ci+=CH){const p=[],n=[],u=[],id=[];let any=false;
    for(let j=0;j<=CH;j++)for(let i=0;i<=CH;i++){const x=-HALF+(ci+i)*CELL,z=-HALF+(cj+j)*CELL,h=HG[idx(ci+i,cj+j)];p.push(x,h,z);u.push(x/6,-z/6);const l=HG[idx(Math.max(0,ci+i-1),cj+j)],r=HG[idx(Math.min(GN,ci+i+1),cj+j)],a=HG[idx(ci+i,Math.max(0,cj+j-1))],b=HG[idx(ci+i,Math.min(GN,cj+j+1))],nx=l-r,nz=a-b,ny=2*CELL,q=Math.hypot(nx,ny,nz);n.push(nx/q,ny/q,nz/q)}
    for(let j=0;j<CH;j++)for(let i=0;i<CH;i++){const x=-HALF+(ci+i)*CELL,z=-HALF+(cj+j)*CELL;if(x>-433&&x+CELL<433&&z>-433&&z+CELL<433)continue;const a=j*(CH+1)+i,b=a+1,c=a+CH+1,d=c+1;id.push(a,c,b,b,c,d);any=true}
    if(!any)continue;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(u,2));g.setIndex(id);const m=new THREE.Mesh(g,mat);m.receiveShadow=true;m.matrixAutoUpdate=false;parent.add(m)}}
// wind-blown snow: long soft waves, fine ripples, rock on the steep parts, grass tips showing through on the crests
function terrMat(){const tm=new THREE.MeshStandardMaterial({map:M.snow.map,normalMap:M.snow.normalMap,roughness:.9});tm.normalScale.set(.7,.7);tm.onBeforeCompile=s=>{s.uniforms.tRock={value:M.rock.map};s.uniforms.uSnow=U.snow;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vWN,vWP;').replace('#include <worldpos_vertex>','#include <worldpos_vertex>\nvWN=normal;vWP=position;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
 uniform sampler2D tRock;uniform float uSnow;varying vec3 vWN,vWP;float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+1.),f.x),f.y);}`)
  .replace('#include <map_fragment>',`#include <map_fragment>
 float n1=vn(vWP.xz*.06),n2=vn(vWP.xz*.31),n3=vn(vWP.xz*1.7);vec3 rk=texture2D(tRock,vWP.xz*.12+vWP.y*.09).rgb*.62;float k=smoothstep(.88,.72,vWN.y+(n2-.5)*.18);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.80,.86,.92),.3)*(.86+.16*n1)*(.95+.08*n2);float gr=smoothstep(.62,.80,n2*.5+n3*.3+vn(vWP.xz*7.)*.3)*smoothstep(.45,.7,n1)*.55;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.33,.29,.20),gr);diffuseColor.rgb=mix(diffuseColor.rgb,rk,k);`)
  .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
 {float dd=distance(cameraPosition,vWP),w=sin(dot(vWP.xz,vec2(1.9,1.1))+n2*7.+n1*20.)*.13*(1.-k)*smoothstep(60.,8.,dd);normal=normalize(normal+(viewMatrix*vec4(w,0.,w*.6,0.)).xyz);}`)};tm.customProgramCacheKey=()=>'terr2';return tm}
