// The city plan as pure data: road grid, districts, building footprints, points of interest, terrain height.
import {rng,fbm,smooth,clamp,lerp} from '../core/util.js';
export const PITCH=84,ROAD=14,WALK=4,N=10,O=-420,HALF=960,CELL=6,SEA=432;
export const lineAt=k=>O+PITCH*k, blockC=i=>O+PITCH*i+PITCH/2, CANAL=4; // N-S line 4 is the canal
export const BLK=PITCH-ROAD, LOT=BLK-WALK*2;
export function district(x,z){if(x<-434||x>434||z<-434)return'Outskirts';if(z>=lineAt(8))return'Harbour';const i=Math.floor((x-O)/PITCH),j=Math.floor((z-O)/PITCH);
  if(j<=2)return i<=4?'Northgate':'Research';if(j===3&&i<=2)return'Northgate';if(i<=3)return'Old Town';if(i<=6)return'Centre';return'Foundry'}
// ---------- outskirts roads (polylines) ----------
export const ROADS=[
  [[0,-420],[0,-520],[60,-600],[40,-700],[-60,-780],[-200,-810],[-330,-790]],
  [[60,-600],[210,-640],[380,-620],[520,-560]],
  [[0,-520],[-160,-560],[-330,-600],[-470,-560]],
  [[420,-84],[520,-110],[640,-70],[720,40]],
  [[520,-110],[590,-220],[600,-320]],
  [[-420,0],[-540,20],[-660,-60],[-740,-180]],
  [[-660,-60],[-700,60],[-690,170]]];
export const PADS=[[-330,-790,38],[-470,-560,42],[520,-560,60],[720,40,40],[600,-330,56],[-740,-190,30],[-690,180,34],[-160,-640,16],[300,-760,16],[-600,260,16]];
const baseH=(x,z)=>{const d=Math.hypot(Math.max(Math.abs(x)-440,0),Math.max(-440-z,0,0));if(d<=0&&z<SEA)return 0;
  const s=smooth(0,260,d),sea=1-smooth(300,430,z);return s*sea*(fbm(x*.0046+7,z*.0046+3,4)*78-14+fbm(x*.02,z*.02,3)*8*s)};
let segs=null;
function roadSegs(){if(segs)return segs;segs=[];for(const R of ROADS){const pts=[];for(let i=0;i<R.length-1;i++){const[a,b]=[R[i],R[i+1]],L=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.ceil(L/14);for(let k=0;k<n;k++)pts.push([lerp(a[0],b[0],k/n),lerp(a[1],b[1],k/n)])}pts.push(R.at(-1));
    // round the corners, then smooth the height profile so cars drive on a sane slope
    for(let s=0;s<6;s++)for(let i=1;i<pts.length-1;i++){pts[i]=[(pts[i-1][0]+pts[i][0]*2+pts[i+1][0])/4,(pts[i-1][1]+pts[i][1]*2+pts[i+1][1])/4]}
    let h=pts.map(p=>baseH(...p));for(let s=0;s<14;s++)h=h.map((v,i)=>i&&i<h.length-1?(h[i-1]+v+h[i+1])/3:v);pts.forEach((p,i)=>p[2]=h[i]);segs.push(pts)}
  // junctions: branch start takes the height of the road it leaves
  for(const p of segs)for(const q of segs)if(p!==q)for(const v of q)if(Math.hypot(v[0]-p[0][0],v[1]-p[0][1])<9){const d=v[2]-p[0][2];for(let i=0;i<Math.min(8,p.length);i++)p[i][2]+=d*(1-i/8);break}
  return segs}
export const roadPaths=()=>roadSegs();
export function roadNear(x,z){let bd=1e9,h=0;for(const pts of roadSegs())for(let i=0;i<pts.length-1;i++){const a=pts[i],b=pts[i+1],dx=b[0]-a[0],dz=b[1]-a[1],t=clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz),0,1),d=Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t);if(d<bd){bd=d;h=lerp(a[2],b[2],t)}}return[bd,h]}
export function genHeight(x,z){
  if(z>SEA-2)return -9; if(Math.abs(x)<=434&&z>=-434){return Math.abs(x-lineAt(CANAL))<ROAD/2-.5&&z>-300?-5:0}
  let h=baseH(x,z);const[d,rh]=roadNear(x,z);h=lerp(rh,h,smooth(7,34,d));
  for(const[px,pz,r]of PADS){const e=Math.hypot(x-px,z-pz);if(e<r*2){const ph=roadNear(px,pz);h=lerp(ph[0]<30?ph[1]:baseH(px,pz),h,smooth(r,r*2,e))}}
  return h}
// Baked height grid (shared by the mesh, the collider and all gameplay queries)
export const GN=HALF*2/CELL; export const HG=new Float32Array((GN+1)*(GN+1));
export function bakeHeights(){for(let j=0;j<=GN;j++)for(let i=0;i<=GN;i++)HG[j*(GN+1)+i]=genHeight(-HALF+i*CELL,-HALF+j*CELL)}
export function heightAt(x,z){ // triangle-exact so nothing floats or sinks
  const u=clamp((x+HALF)/CELL,0,GN-1e-4),v=clamp((z+HALF)/CELL,0,GN-1e-4),i=u|0,j=v|0,f=u-i,g=v-j,a=HG[j*(GN+1)+i],b=HG[j*(GN+1)+i+1],c=HG[(j+1)*(GN+1)+i],d=HG[(j+1)*(GN+1)+i+1];
  return f+g<=1?a+(b-a)*f+(c-a)*g:d+(c-d)*(1-f)+(b-d)*(1-g)}
const inCity=(x,z)=>Math.abs(x)<434&&z>-434&&z<SEA;
export function groundAt(x,z){ // walkable surface incl. sidewalks, bridges and piers
  for(const p of PIERS)if(x>p.x0&&x<p.x1&&z>p.z0&&z<p.z1)return 0;
  if(!inCity(x,z))return heightAt(x,z);
  const lx=((x-O)%PITCH+PITCH)%PITCH,lz=((z-O)%PITCH+PITCH)%PITCH,onX=lx<ROAD/2||lx>PITCH-ROAD/2,onZ=lz<ROAD/2||lz>PITCH-ROAD/2;
  if(Math.abs(x-lineAt(CANAL))<ROAD/2)return onZ?0:-1.3;return onX||onZ?0:.15}
// height of the drawn snow above groundAt, baked while the ground is built: feet, wheels and shadows stand on what you see
const SC=.5,SN=1800,SH=SN*SC/2,SNOW=new Uint8Array(SN*SN),RC=2,RN=960,HILL=new Uint8Array(RN*RN),MMU=440; // 0..0.58 m
export function stampGrid(xs,zs,Y){const C=xs.length,R=zs.length,i0=Math.max(0,Math.ceil((xs[0]+SH)/SC)),i1=Math.min(SN-1,Math.floor((xs[C-1]+SH)/SC)),j0=Math.max(0,Math.ceil((zs[0]+SH)/SC)),j1=Math.min(SN-1,Math.floor((zs[R-1]+SH)/SC));let r=0;for(let j=j0;j<=j1;j++){const z=j*SC-SH;while(r<R-2&&zs[r+1]<z)r++;const g=(z-zs[r])/(zs[r+1]-zs[r]),a=(R-1-r)*C,b=(R-2-r)*C;let c=0;for(let i=i0;i<=i1;i++){const x=i*SC-SH;while(c<C-2&&xs[c+1]<x)c++;const f=(x-xs[c])/(xs[c+1]-xs[c]),y=(Y[a+c]*(1-f)+Y[a+c+1]*f)*(1-g)+(Y[b+c]*(1-f)+Y[b+c+1]*f)*g,d=(y-groundAt(x,z))*MMU;SNOW[j*SN+i]=d<0?0:d>255?255:d}}}
export function stampPoint(x,y,z){const i=Math.round((x+SH)/SC),j=Math.round((z+SH)/SC);if(i<0||j<0||i>=SN||j>=SN)return;const q=j*SN+i,d=Math.min(255,(y-groundAt(i*SC-SH,j*SC-SH))*MMU);if(d>SNOW[q])SNOW[q]=d}
export const stampRows=rows=>{for(let r=0;r<rows.length;r++)for(let c=0;c<rows[r].length;c++){const p=rows[r][c],q=rows[r][c+1],u=rows[r+1]?.[c];stampPoint(...p);if(q)stampPoint((p[0]+q[0])/2,(p[1]+q[1])/2,(p[2]+q[2])/2);if(u)stampPoint((p[0]+u[0])/2,(p[1]+u[1])/2,(p[2]+u[2])/2)}};
export function stampHill(x,y,z){const i=Math.round(x/RC)+RN/2,j=Math.round(z/RC)+RN/2;if(i<0||j<0||i>=RN||j>=RN)return;const q=j*RN+i,d=Math.min(255,(y-heightAt(x,z))*MMU);if(d>HILL[q])HILL[q]=d}
const bil=(A,n,u,v)=>{const i=u|0,j=v|0;if(i<0||j<0||i>=n-1||j>=n-1)return 0;const f=u-i,g=v-j,q=j*n+i;return((A[q]*(1-f)+A[q+1]*f)*(1-g)+(A[q+n]*(1-f)+A[q+n+1]*f)*g)/MMU};
export function footAt(x,z){const y=groundAt(x,z);if(Math.abs(x)<434&&z>-434&&z<600)return y+bil(SNOW,SN,(x+SH)/SC,(z+SH)/SC);return y+bil(HILL,RN,x/RC+RN/2,z/RC+RN/2)}
export const PIERS=[{x0:-216,x1:-186,z0:428,z1:560},{x0:150,x1:186,z0:428,z1:600},{x0:-352,x1:-324,z0:428,z1:530},{x0:300,x1:330,z0:428,z1:560}];
// ---------- landmarks ----------
// special[key 'i,j'] = {name, b:[ [dx,dz,w,d,h,style,opts] ]}
const S={};const sp=(i,j,name,b,extra={})=>S[i+','+j]={name,b,...extra};
sp(0,9,'Fish market',[[0,-6,54,30,8,'shed']]);sp(1,9,'Cannery',[[-8,0,42,46,12,'ind'],[24,10,12,26,8,'ind']],{stacks:1});sp(2,9,'Old sheds',[[-16,-10,26,30,7,'shed'],[16,-10,26,30,7,'shed'],[0,20,56,12,6,'shed']]);
sp(3,9,'Pier offices',[[-10,-14,34,20,10,'brick'],[18,8,18,26,7,'shed']]);sp(5,9,'Customs house',[[0,-8,50,28,15,'civic']]);sp(6,9,'Container yard',[],{yard:1});sp(7,9,'Crane dock',[[-20,-20,16,14,6,'shed']],{cranes:1});
sp(8,9,'Bonded stores',[[-15,0,26,56,11,'ind'],[16,0,26,56,11,'ind']]);sp(5,8,'Dock gate',[[-22,-18,12,18,5,'jay'],[18,10,24,36,10,'ind']],{gate:1});
sp(1,5,'Market square',[],{square:1});sp(2,5,'St. Birgitta church',[],{church:1});sp(0,5,'Casino Norden',[[0,0,54,44,14,'grand']],{sign:'CASINO NORDEN'});sp(3,5,'Kungs Theatre',[[0,2,46,52,17,'grand']],{sign:'KUNGS TEATER'});sp(2,6,'Hotel Varn',[[0,0,56,32,24,'grand']],{sign:'HOTEL VARN'});
sp(5,4,'Aldridge Plaza',[],{plaza:1});sp(5,3,'J.A.Y. Headquarters',[[0,0,40,40,74,'hq'],[-27.2,14,14,30,14,'jay'],[27.2,14,14,30,14,'jay']],{hq:1});sp(6,4,'J.A.Y. Political Embassy',[[0,-6,46,30,17,'embassy']],{embassy:1});
sp(4,5,'Information Office',[[0,0,48,36,38,'glass']],{sign:'VARNHOLM TODAY'});sp(4,3,'Broadcast centre',[[-8,8,38,30,16,'glass']],{tower:1});sp(6,5,'Court',[[0,0,52,40,18,'civic']]);sp(5,5,'Riksbank',[[0,0,50,46,22,'civic']]);sp(4,6,'Police headquarters',[[0,0,52,38,26,'jay']]);sp(5,6,'Central metro',[[-14,14,26,20,30,'office'],[18,14,22,22,24,'office']],{metro:1});
sp(8,5,'Varn Foundry',[[-6,0,44,56,18,'ind'],[24,-14,12,24,10,'ind']],{stacks:3});sp(9,5,'Rail yard north',[[20,0,12,40,7,'shed']],{rail:1});sp(9,6,'Rail yard south',[],{rail:1});sp(7,6,'Fuel depot A',[],{tanks:1});sp(9,7,'Fuel depot B',[],{tanks:1});sp(7,7,'Fuel depot C',[],{tanks:1});
sp(8,6,'Vehicle depot',[[0,-14,58,26,9,'jay']],{motor:1});sp(7,5,"Tomas's garage",[[-10,0,34,34,7,'garage'],[22,-12,16,30,9,'brick']]);sp(8,7,'Scrapyard',[[-22,-22,14,12,5,'shed']],{scrap:1});sp(9,4,'Substation 1',[[-18,-18,18,14,6,'ind']],{sub:1});sp(8,4,'Substation 2',[[-18,-18,18,14,6,'ind']],{sub:1});
sp(1,1,'Northgate estate',[[-20,0,14,58,27,'panel'],[20,0,14,58,27,'panel']]);sp(0,1,'School 14',[[0,-8,56,22,12,'panel']]);sp(3,2,'Boxing hall',[[0,0,40,36,9,'brick'],[0,0,0,0,0,'x']]);sp(3,0,'Northgate metro',[[-16,-14,24,22,24,'panel'],[16,-14,24,22,24,'panel']],{metro:1});sp(0,3,'Substation 3',[[18,-18,18,14,6,'ind']],{sub:1});sp(2,0,'Northgate park',[],{park:1});
sp(6,1,'Marsh Laboratory',[[0,0,52,40,14,'lab']],{fence:1});sp(7,1,'Greenhouses',[],{green:1});sp(8,1,'Test dome',[[0,24,30,10,6,'lab']],{dome:1});sp(7,0,'Neutraliser plant',[[-6,0,42,40,15,'ind'],[24,0,10,30,9,'lab']],{stacks:2});sp(6,0,'Pumping station',[[0,-8,40,24,9,'brick']],{tanks:1});sp(9,0,'Substation 4',[[-18,-18,18,14,6,'ind']],{sub:1});sp(9,1,'Helipad',[[-18,18,22,16,7,'jay']],{heli:1});sp(8,2,'Barracks',[[0,-20,58,14,9,'jay'],[0,4,58,14,9,'jay']],{motor:1});
export const SPECIAL=S;
export const BUILDINGS=[];   // {x,z,w,d,h,style,i,j,shop,sign,seed}
const SIGNS=['Bageri','Apotek','Café Lind','Livs','Järnhandel','Optik','Skor','Bokhandel','Frisör','Kiosk','Foto','Elektro','Tobak','Krog 11','Blommor','Radio & TV','Cykel','Mode','Bank','Tandläkare'];
export const SHOPS=[];
(function lots(){const R=rng(417);
  const styles={'Old Town':['brick','plaster','plaster2','brick2'],Centre:['office','glass','civic','office'],Foundry:['ind','brick','shed','ind'],Northgate:['panel','panel','plaster2'],Research:['lab','office','lab'],Harbour:['ind','shed','brick']};
  const hs={'Old Town':[11,19],Centre:[24,58],Foundry:[8,15],Northgate:[20,31],Research:[10,20],Harbour:[8,13]};
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){const cx=blockC(i),cz=blockC(j),s=S[i+','+j],D=district(cx,cz);
    if(s){for(const[dx,dz,w,d,h,style]of s.b)if(w)BUILDINGS.push({x:cx+dx,z:cz+dz,w,d,h,style,i,j,sign:s.sign,seed:R()*1e9|0,special:1});continue}
    const L=LOT;
    if(D==='Old Town'){ // perimeter blocks with a courtyard and one alley
      const dep=13,gap=1+Math.floor(R()*3);let k=0;for(const side of[0,1,2,3]){const len=side<2?L:L-dep*2;let u=-len/2;const n=side<2?4:2;for(let q=0;q<n;q++){const w=len/n;k++;if(k===gap+4&&side<2){u+=w;continue}const c=u+w/2;const p=side===0?[c,L/2-dep/2,w,dep]:side===1?[c,-L/2+dep/2,w,dep]:side===2?[L/2-dep/2,c,dep,w]:[-L/2+dep/2,c,dep,w];
        BUILDINGS.push({x:cx+p[0],z:cz+p[1],w:p[2]-.02,d:p[3]-.02,h:lerp(...hs[D],R()),style:styles[D][R()*4|0],i,j,shop:R()<.6,sign:SIGNS[R()*SIGNS.length|0],side,seed:R()*1e9|0});u+=w}}}
    else if(D==='Northgate'){const v=R()<.5;for(const o of[-20,20]){const h=lerp(...hs[D],R());BUILDINGS.push({x:cx+(v?o:0),z:cz+(v?0:o),w:v?14:54,d:v?54:14,h,style:R()<.8?'panel':'plaster2',i,j,shop:R()<.25,sign:'Livs',side:v?2:0,seed:R()*1e9|0})}}
    else if(D==='Centre'){const n=R()<.35?1:2;for(let a=0;a<n;a++)for(let b=0;b<2;b++){const w=n===1?50:28,d=27;BUILDINGS.push({x:cx+(n===1?0:(a?15.5:-15.5)),z:cz+(b?15.5:-15.5),w,d,h:lerp(...hs[D],R()*R()+.1),style:styles[D][R()*4|0],i,j,shop:R()<.7,sign:SIGNS[R()*SIGNS.length|0],side:b?0:1,seed:R()*1e9|0})}}
    else{const n=2+(R()*2|0);for(let a=0;a<n;a++){const w=LOT/n-5,d=lerp(34,54,R());BUILDINGS.push({x:cx-LOT/2+(a+.5)*LOT/n,z:cz+(R()-.5)*(LOT-d-6),w,d,h:lerp(...hs[D],R()),style:styles[D][R()*styles[D].length|0],i,j,side:0,seed:R()*1e9|0})}}}
})();
// ---------- POIs ----------
const B=(i,j,dx=0,dz=37)=>[blockC(i)+dx,blockC(j)+dz];
const roof=(i,j,n=0)=>{const b=BUILDINGS.filter(b=>b.i===i&&b.j===j)[n];return{x:b.x,z:b.z,y:b.h+.05,door:{x:b.x,z:b.z+b.d/2+1.4}}};
const P={drain:[-84+10,418],shed_safe:B(2,9,0,3),pier:[-201,470],customs:B(5,9,0,10),cannery:B(1,9,15,14),container_yard:B(6,9,0,0),crane_dock:B(7,9,6,10),ship:[160,540],ferry:[-338,500],fishmarket:B(0,9,0,14),dock_gate:B(5,8,0,-30),
 church:B(2,5,0,26),square:B(1,5,0,0),casino:B(0,5,0,27),theatre:B(3,5,0,32),hotel:B(2,6,0,20),bar:B(1,6),launderette:B(0,6),clinic:B(3,6),bakery:B(1,4),phone_exchange:B(2,4),tram_stop:B(3,4,0,33),market:B(1,7),
 hq:B(5,3,0,26),embassy:B(6,4,0,20),embassy_back:B(6,4,28,-28),plaza:B(5,4,0,-16),monument:B(5,4,0,8),bridge_n:[-84,-84],bridge_s:[-84,168],newsroom:B(4,5,0,23),broadcast:B(4,3,-8,28),court:B(6,5,0,24),bank:B(5,5,0,27),metro_c:B(5,6,0,-14),police_hq:B(4,6,0,23),
 foundry:B(8,5,20,14),railyard:B(9,5,-6,10),fuel1:B(7,6,0,24),fuel2:B(9,7,0,24),fuel3:B(7,7,0,24),depot:B(8,6,0,10),garage:B(7,5,-10,22),substation1:B(9,4,6,10),substation2:B(8,4,6,10),viaduct:B(9,6,-6,0),scrapyard:B(8,7,4,8),gunsmith:B(7,4),
 estate:B(1,1,0,8),school:B(0,1,0,12),gym:B(3,2,0,21),metro_n:B(3,0,0,10),substation3:B(0,3,-6,10),checkpoint_n:[0,-428],park:B(2,0,0,6),flat_safe:B(2,1,0,0),
 lab:B(6,1,0,24),lab_back:B(6,1,0,-25),greenhouse:B(7,1,0,24),pumping_station:B(6,0,0,12),plant:B(7,0,-6,24),dome:B(8,1,0,-4),substation4:B(9,0,6,10),helipad:B(9,1,10,-10),barracks:B(8,2,0,18),
 crash_site:[-330,-790],farm:[-470,-560],radio1:[-160,-640],radio2:[300,-760],radio3:[-600,260],cabin:[-740,-190],quarry:[720,40],airfield:[520,-560],refuge:[-690,180],prison:[600,-300]};
export const POI={};
export function buildPOIs(){for(const k in P){const[x,z]=P[k];POI[k]={id:k,x,z,y:groundAt(x,z)}}for(const[k,i,j]of[['rooftop1',2,2],['rooftop2',3,1],['rooftop3',1,3]])POI[k]={id:k,...roof(i,j)};
  for(const k in POI){const p=POI[k];if(p.door)continue;const s=S[Math.floor((p.x-O)/PITCH)+','+Math.floor((p.z-O)/PITCH)];p.name=s?.name}}
export const nearestWalk=(x,z)=>{ // closest point on a sidewalk ring
  const i=clamp(Math.floor((x-O)/PITCH),0,N-1),j=clamp(Math.floor((z-O)/PITCH),0,N-1),r=BLK/2-WALK/2,cx=blockC(i),cz=blockC(j),dx=clamp(x-cx,-r,r),dz=clamp(z-cz,-r,r);
  return Math.abs(dx)>Math.abs(dz)?[cx+Math.sign(dx)*r,cz+dz]:[cx+dx,cz+(Math.sign(dz)||1)*r]};
