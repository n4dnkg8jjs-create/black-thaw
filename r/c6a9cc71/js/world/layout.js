// The city plan as pure data: road grid, districts, building footprints, points of interest, terrain height.
import {rng,noise2,fbm,smooth,clamp,lerp} from '../core/util.js';
export const PITCH=84,ROAD=14,WALK=4,N=10,O=-420,HALF=960,CELL=6,SEA=432;
export const lineAt=k=>O+PITCH*k, blockC=i=>O+PITCH*i+PITCH/2, CANAL=4; // N-S line 4 is the canal
export const BLK=PITCH-ROAD, LOT=BLK-WALK*2;
// six blocks of private houses east of the canal
export const isHomes=(i,j)=>(i===4||i===5)&&j>=0&&j<=2;
export function district(x,z){const D=rawDistrict(x,z);return D==='Research'&&isHomes(Math.floor((x-O)/PITCH),Math.floor((z-O)/PITCH))?'Northgate':D}
function rawDistrict(x,z){if(x<-434||x>434||z<-434)return'Outskirts';if(z>=lineAt(8))return'Harbour';const i=Math.floor((x-O)/PITCH),j=Math.floor((z-O)/PITCH);
  if(j<=2)return i<=4?'Northgate':'Research';if(j===3&&i<=2)return'Northgate';if(i<=3)return'Old Town';if(i<=6)return'Centre';return'Foundry'}
// ---------- pieces of the grid that are not streets ----------
// 'ns,i,j': ns 1 = the piece of the N-S street i beside row j, ns 0 = the piece of the E-W street j beside column i.
// SHUT: paved, for people on foot only. CUT: two corners of the town that were never built: a hill in the north-west, the river bank in the south-east.
export const SHUT=new Set(['1,2,5','1,2,0','1,1,7']),CUT=new Set(['1,0,0','0,0,0','1,10,9','0,9,10']);
export const shut=(ns,i,j)=>SHUT.has(ns+','+i+','+j),noStreet=(ns,i,j)=>CUT.has(ns+','+i+','+j),noBlock=(i,j)=>i===0&&j===0||i===9&&j===9;
export const NOCAR=(ns,i,j)=>shut(ns,i,j)||noStreet(ns,i,j);
export const cutAt=(x,z)=>x<-343&&z<-343||x>343&&z>343;
// ---------- outskirts roads (polylines) ----------
export const ROADS=[
  [[0,-420],[0,-520],[60,-600],[40,-700],[-60,-780],[-200,-810],[-306,-793]],
  [[60,-600],[210,-640],[376,-622],[424,-592],[458,-563],[520,-560]],/* past the doors of the hangar, not through them */
  [[0,-520],[-160,-560],[-330,-600],[-392,-572],[-436,-550],[-470,-545]],
  [[420,-84],[520,-110],[640,-70],[720,40]],
  [[520,-110],[590,-220],[600,-320]],
  [[-420,0],[-540,20],[-660,-60],[-740,-180]],
  [[-660,-60],[-700,60],[-690,170]]];
// Björkhagen, the houses on the plain north-east of the town: two winding roads, joined at both ends, two ways down into the town, one up to the airfield road
export const SUB={x0:118,x1:452,z0:-612,z1:-436,y:.15},subA=x=>-480+4.2*Math.sin(x/27+.6)+1.6*Math.sin(x/11),subB=x=>-558+4.4*Math.sin(x/31+2.2)+1.5*Math.sin(x/13+1);
{const run=(f,a,b)=>{const o=[];for(let x=a;x<=b+.1;x+=(b-a)/Math.round((b-a)/14))o.push([x,f(x)]);return o};
 ROADS.push([[132,subA(140)-20],...run(subA,140,424),[433,subA(424)-20],[434,subB(420)+24],...run(subB,140,420).reverse(),[131,subB(140)+22],[132,subA(140)-20]],
  [[168,-420],[167,-440],[170,-462],[172,subA(172)]],[[336,-420],[338,-440],[333,-462],[332,subA(332)]],[[300,subB(300)],[303,-590],[296,-612],[300,-631]],
  // the two long ways round the town: east past the lake shore and the bridge, west over the ridge
  [[520,-560],[596,-552],[648,-500],[690,-430],[704,-360],[684,-292],[650,-240],[590,-220]],
  [[-470,-545],[-510,-538],[-548,-520],[-606,-452],[-655,-412],[-676,-388],[-676,-332],[-700,-284],[-720,-240],[-721,-206],[-740,-180]],
  [[420,84],[446,84],[470,92],[486,104]],[[-540,20],[-556,60],[-552,120],[-566,170]])}
const subD=(x,z)=>Math.hypot(Math.max(SUB.x0-x,0,x-SUB.x1),Math.max(SUB.z0-z,0,z-SUB.z1));
export const inSub=(x,z)=>x>SUB.x0&&x<SUB.x1&&z>SUB.z0&&z<SUB.z1;
export const PADS=[[-330,-790,38],[-470,-560,42],[520,-560,60,1.7],[720,40,40],[565,-323.5,48.5,'prison',26],[635,-323.5,48.5,'prison',26],[565,-386.5,48.5,'prison',26],[635,-386.5,48.5,'prison',26],[-740,-190,30],[-690,180,34],[-160,-640,16],[300,-760,16],[-600,260,16],[486,110,30],[-470,-14,17],[-634,-446,12],[668,-452,11,14],[-520,96,30]];
const far=(x,z,a,b,c,d)=>Math.hypot(Math.max(a-x,0,x-b),Math.max(c-z,0,z-d));
const townD=(x,z)=>Math.min(far(x,z,-346,440,-440,346),far(x,z,-440,440,-346,346),far(x,z,-440,346,-346,1e9),far(x,z,-346,346,-440,1e9));
export const TARN={x:744,z:-366,r:27,y:null},BECK={x:-676,z:-360,y:null};
const baseH=(x,z)=>{const d=townD(x,z);if(d<=0&&z<SEA)return 0;
  const s=smooth(0,260,d),sea=1-smooth(300,430,z);const kn=x<-300&&z<-300?14.5*smooth(0,26,d)*Math.exp(-((x+404)**2+(z+404)**2)/2600):0;const hh=s*sea*(fbm(x*.0046+7,z*.0046+3,4)*78-14+fbm(x*.02,z*.02,3)*8*s)+kn,q=subD(x,z);return q<52?lerp(SUB.y,hh,smooth(4,52,q)):hh};
// the bank at the river mouth: falls from the street to the water over eighty metres
const bankH=(x,z,h)=>{if(x<343||z<343||x>520)return h;const w=1-smooth(436,520,x),y=z<432?lerp(-.06,-2.62,smooth(352,431,z))+.35*(fbm(x*.05,z*.05,2)-.5)*smooth(343,360,Math.min(x,z)):lerp(-2.62,-9,smooth(432,478,z));return lerp(h,y,w)};
let segs=null,PADH=null;
// ---- the slope of a road: gentle everywhere (GRADE), level where a yard, the town or the houses on the plain lie flat. The ground then follows the road ----
const GRADE=.105,subIn=(x,z)=>Math.min(x-SUB.x0,SUB.x1-x,z-SUB.z0);
function grade(S){PADH=PADS.map(([px,pz,,y])=>{/* the four quarters of the prison ground lie level with the end of its road */if(y==='prison'){px=600;pz=-330}else if(y!=null)return y;let b=30,h=null;for(const pts of S)for(const q of pts){const d=Math.hypot(q[0]-px,q[1]-pz);if(d<b){b=d;h=q[2]}}return h??baseH(px,pz)});
  const pin=(x,z)=>{for(let i=0;i<PADS.length;i++)if(Math.hypot(x-PADS[i][0],z-PADS[i][1])<PADS[i][2]*.98)return PADH[i];if(inSub(x,z)&&subIn(x,z)>1)return SUB.y;return townD(x,z)<=0&&z<SEA?0:null};
  const D=S.map(p=>{const o=[];/* finer steps, or a short ramp falls between two points */for(let i=0;i<p.length-1;i++){const a=p[i],b=p[i+1],n=Math.max(1,Math.round(Math.hypot(b[0]-a[0],b[1]-a[1])/5));for(let k=0;k<n;k++)o.push([lerp(a[0],b[0],k/n),lerp(a[1],b[1],k/n),lerp(a[2],b[2],k/n),k===0])}o.push([...p.at(-1),true]);return o});
  const P=D.map(p=>p.map(q=>pin(q[0],q[1]))),near=(p,q)=>{let b=9,h=null;for(const o of D)if(o!==p)for(const v of o){const d=Math.hypot(v[0]-q[0],v[1]-q[1]);if(d<b){b=d;h=v[2]}}return h};
  for(let round=0;round<5;round++){D.forEach((p,j)=>{const f=P[j].slice(),n=p.length,L=i=>Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1])*GRADE;for(const e of[0,n-1])if(f[e]==null&&round)f[e]=near(p,p[e]);
      const lo=Array(n).fill(-1e9),hi=Array(n).fill(1e9),h=p.map((q,i)=>f[i]??q[2]);for(let i=0;i<n;i++)if(f[i]!=null)lo[i]=hi[i]=f[i];
      for(let i=1;i<n;i++)if(f[i]==null){lo[i]=Math.max(lo[i],lo[i-1]-L(i));hi[i]=Math.min(hi[i],hi[i-1]+L(i))}for(let i=n-2;i>=0;i--)if(f[i]==null){lo[i]=Math.max(lo[i],lo[i+1]-L(i+1));hi[i]=Math.min(hi[i],hi[i+1]+L(i+1))}
      const fit=()=>{for(let i=0;i<n;i++)if(f[i]==null)h[i]=lo[i]>hi[i]?(lo[i]+hi[i])/2:clamp(h[i],lo[i],hi[i])};fit();
      for(let s=0;s<240;s++){let m=0;for(let i=1;i<n;i++){const d=h[i]-h[i-1],o=Math.abs(d)-L(i);if(o>1e-3){m=1;const a=f[i-1]!=null,b=f[i]!=null,g=Math.sign(d)*o;if(!a)h[i-1]+=b?g:g/2;if(!b)h[i]-=a?g:g/2}}if(!m)break}
      for(let s=0;s<6;s++){const o=h.slice();for(let i=1;i<n-1;i++)if(f[i]==null)h[i]=(o[i-1]+o[i]*2+o[i+1])/4}
      p.forEach((q,i)=>q[2]=h[i])})}
  // back to the few points it needs: more of them only where the slope changes between two
  return D.map(p=>{const o=[p[0]];let a=0;for(let b=1;b<p.length;b++)if(p[b][3]){let w=0;for(let i=a+1;i<b;i++)w=Math.max(w,Math.abs(p[i][2]-lerp(p[a][2],p[b][2],(i-a)/(b-a))));if(w>.12)for(let i=a+1;i<b;i++)o.push(p[i]);o.push(p[b]);a=b}return o.map(q=>q.slice(0,3))})}
function roadSegs(){if(segs)return segs;segs=[];for(const R of ROADS){const pts=[];for(let i=0;i<R.length-1;i++){const[a,b]=[R[i],R[i+1]],L=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.ceil(L/14);for(let k=0;k<n;k++)pts.push([lerp(a[0],b[0],k/n),lerp(a[1],b[1],k/n)])}pts.push(R.at(-1));
    // round the corners, then smooth the height profile so cars drive on a sane slope
    for(let s=0;s<6;s++)for(let i=1;i<pts.length-1;i++){pts[i]=[(pts[i-1][0]+pts[i][0]*2+pts[i+1][0])/4,(pts[i-1][1]+pts[i][1]*2+pts[i+1][1])/4]}
    // the road meets the bridge head on: the rounding had left it slanting over, two metres off at each end
    for(const q of pts)if(Math.abs(q[0]-BECK.x)<24&&Math.abs(q[1]-BECK.z)<56)q[0]=lerp(BECK.x,q[0],smooth(20,56,Math.abs(q[1]-BECK.z)));
    let h=pts.map(p=>baseH(...p));for(let s=0;s<14;s++)h=h.map((v,i)=>i&&i<h.length-1?(h[i-1]+v+h[i+1])/3:v);pts.forEach((p,i)=>p[2]=h[i]);segs.push(pts)}
  // junctions: branch start takes the height of the road it leaves
  for(const p of segs)for(const q of segs)if(p!==q)for(const v of q)if(Math.hypot(v[0]-p[0][0],v[1]-p[0][1])<9){const d=v[2]-p[0][2];for(let i=0;i<Math.min(8,p.length);i++)p[i][2]+=d*(1-i/8);break}
  segs=grade(segs);
  return segs}
export const roadPaths=()=>roadSegs();
export function roadNear(x,z){let bd=1e9,h=0;for(const pts of roadSegs())for(let i=0;i<pts.length-1;i++){const a=pts[i],b=pts[i+1],dx=b[0]-a[0],dz=b[1]-a[1],t=clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz),0,1),d=Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t);if(d<bd){bd=d;h=lerp(a[2],b[2],t)}}return[bd,h]}
export function genHeight(x,z){
  if(z>SEA-2)return bankH(x,z,-9); if(Math.abs(x)<=434&&z>=-434&&!cutAt(x,z)){if(cutAt(x-8,z-8)||cutAt(x+8,z+8))return -.09;return Math.abs(x-lineAt(CANAL))<ROAD/2-.5&&z>-300?-5:0}
  let h=bankH(x,z,baseH(x,z));let[d,rh]=roadNear(x,z);/* the road comes up to the bridge on its own level */{const north=z>BECK.z,far=north?64:36;/* downhill to the north: a longer way down, or cars leave the ground */if(Math.abs(x-BECK.x)<50&&Math.abs(z-BECK.z)<far+4){BECK.y??=roadNear(BECK.x,BECK.z)[1];rh=lerp(BECK.y+.1,rh,smooth(north?9:12,far,Math.abs(z-BECK.z)))}}h=lerp(rh,h,smooth(7,34,d));
  const off=smooth(5,11,d);/* on the road itself its own height counts, or a yard beside it makes a step across it */
  for(let i=0;i<PADS.length;i++){const[px,pz,r,,f=r]=PADS[i],e=Math.hypot(x-px,z-pz);if(e<r+f)h=lerp(PADH[i],h,1-(1-smooth(r,r+f,e))*off)}
  if(inSub(x,z))h=lerp(h,SUB.y,smooth(0,11,subIn(x,z))*off);
  // the tarn beside the eastern road, and the beck under the bridge on the western one
  {const e=Math.hypot(x-TARN.x,(z-TARN.z)*.8);if(e<TARN.r+34){TARN.y??=roadNear(TARN.x-38,TARN.z)[1]-1.3;h=lerp(TARN.y,h,smooth(TARN.r,TARN.r+(x<TARN.x?15:34),e))}}
  {const a=Math.abs(x-BECK.x),b=Math.abs(z-BECK.z);if(a<60&&b<19){BECK.y??=roadNear(BECK.x,BECK.z)[1];h=Math.min(h,lerp(h,BECK.y-4.3,smooth(19,7,b)*smooth(60,38,a)*(1-smooth(9.8,11.4,b)*(1-smooth(5.6,10.5,d)))))}}
  return basin(x,z,h)}
// the reservoir in the old quarry: a frozen lake six metres above the quarry floor, held by a dam on its western side
export const RES={x:806,z:62,r:46,y:0,dam:{x:760,z0:16,z1:108}};
function basin(x,z,h){const rx=x-RES.x,rz=z-RES.z,d=Math.hypot(rx,rz);if(d>150)return h;if(!RES.y)RES.y=roadNear(720,40)[1]+6;const Y=RES.y,a=Math.abs(rz);
  const rim=Y+7*smooth(47,64,d)+(d-60>0?(d-60)*.10:0)+1.6*fbm(x*.05,z*.05,2)*smooth(48,60,d);let k=1-smooth(84,150,d);if(x<759)k*=smooth(728,757,x)*smooth(40,54,a);else if(d<50)k=1;return lerp(h,d<48?Y-.35:rim,k)}
// Baked height grid (shared by the mesh, the collider and all gameplay queries)
export const GN=HALF*2/CELL; export const HG=new Float32Array((GN+1)*(GN+1));
export function bakeHeights(){for(let j=0;j<=GN;j++)for(let i=0;i<=GN;i++)HG[j*(GN+1)+i]=genHeight(-HALF+i*CELL,-HALF+j*CELL)}
export function heightAt(x,z){ // triangle-exact so nothing floats or sinks
  const u=clamp((x+HALF)/CELL,0,GN-1e-4),v=clamp((z+HALF)/CELL,0,GN-1e-4),i=u|0,j=v|0,f=u-i,g=v-j,a=HG[j*(GN+1)+i],b=HG[j*(GN+1)+i+1],c=HG[(j+1)*(GN+1)+i],d=HG[(j+1)*(GN+1)+i+1];
  return f+g<=1?a+(b-a)*f+(c-a)*g:d+(c-d)*(1-f)+(b-d)*(1-g)}
const inCity=(x,z)=>Math.abs(x)<434&&z>-434&&z<SEA&&!cutAt(x,z);
// floors of shops that stand open in the street right now (streetrooms.js): {x0,z0,x1,z1,y}
export const FLOORS=[];const floorAt=(x,z)=>{for(const f of FLOORS)if(x>f.x0&&x<f.x1&&z>f.z0&&z<f.z1)return f.y};
export function groundAt(x,z){if(FLOORS.length){const y=floorAt(x,z);if(y!==undefined)return y}if(BECK.y!==null&&Math.abs(x-BECK.x)<4.6&&Math.abs(z-BECK.z)<11.6)return BECK.y+.12; // walkable surface incl. sidewalks, bridges and piers
  for(const p of PIERS)if(x>p.x0&&x<p.x1&&z>p.z0&&z<p.z1)return p.f?p.f(x):p.y??0;
  if(!inCity(x,z)){const h=heightAt(x,z),d=RES.dam;if(RES.y&&h<RES.y+2){if(z>d.z0-2&&z<d.z1+2&&Math.abs(x-d.x)<2.2)return RES.y+2;if(h<RES.y&&x>d.x&&(x-RES.x)**2+(z-RES.z)**2<3600)return RES.y}return h}
  const lx=((x-O)%PITCH+PITCH)%PITCH,lz=((z-O)%PITCH+PITCH)%PITCH,onX=lx<ROAD/2||lx>PITCH-ROAD/2,onZ=lz<ROAD/2||lz>PITCH-ROAD/2;
  if(Math.abs(x-lineAt(CANAL))<ROAD/2)return onZ?0:-1.3;if(onX===onZ)return onX?0:.15;
  return shut(onX?1:0,onX?Math.round((x-O)/PITCH):Math.floor((x-O)/PITCH),onZ?Math.round((z-O)/PITCH):Math.floor((z-O)/PITCH))?.15:0}
// height of the drawn snow above groundAt, baked while the ground is built: feet, wheels and shadows stand on what you see
const SC=.5,SN=1800,SH=SN*SC/2,SNOW=new Uint8Array(SN*SN),RC=2,RN=960,HILL=new Uint8Array(RN*RN),MMU=440; // 0..0.58 m
export function stampGrid(xs,zs,Y){const C=xs.length,R=zs.length,i0=Math.max(0,Math.ceil((xs[0]+SH)/SC)),i1=Math.min(SN-1,Math.floor((xs[C-1]+SH)/SC)),j0=Math.max(0,Math.ceil((zs[0]+SH)/SC)),j1=Math.min(SN-1,Math.floor((zs[R-1]+SH)/SC));let r=0;for(let j=j0;j<=j1;j++){const z=j*SC-SH;while(r<R-2&&zs[r+1]<z)r++;const g=(z-zs[r])/(zs[r+1]-zs[r]),a=(R-1-r)*C,b=(R-2-r)*C;let c=0;for(let i=i0;i<=i1;i++){const x=i*SC-SH;while(c<C-2&&xs[c+1]<x)c++;const f=(x-xs[c])/(xs[c+1]-xs[c]),y=(Y[a+c]*(1-f)+Y[a+c+1]*f)*(1-g)+(Y[b+c]*(1-f)+Y[b+c+1]*f)*g,d=(y-groundAt(x,z))*MMU;SNOW[j*SN+i]=d<0||cutAt(x,z)?0:d>255?255:d}}}
export function stampPoint(x,y,z){const i=Math.round((x+SH)/SC),j=Math.round((z+SH)/SC);if(i<0||j<0||i>=SN||j>=SN)return;const q=j*SN+i,d=Math.min(255,(y-groundAt(i*SC-SH,j*SC-SH))*MMU);if(d>SNOW[q])SNOW[q]=d}
export const stampRows=rows=>{for(let r=0;r<rows.length;r++)for(let c=0;c<rows[r].length;c++){const p=rows[r][c],q=rows[r][c+1],u=rows[r+1]?.[c];stampPoint(...p);if(q)stampPoint((p[0]+q[0])/2,(p[1]+q[1])/2,(p[2]+q[2])/2);if(u)stampPoint((p[0]+u[0])/2,(p[1]+u[1])/2,(p[2]+u[2])/2)}};
export function stampHill(x,y,z){const i=Math.round(x/RC)+RN/2,j=Math.round(z/RC)+RN/2;if(i<0||j<0||i>=RN||j>=RN)return;const q=j*RN+i,d=Math.min(255,(y-heightAt(x,z))*MMU);if(d>HILL[q])HILL[q]=d}
const bil=(A,n,u,v)=>{const i=u|0,j=v|0;if(i<0||j<0||i>=n-1||j>=n-1)return 0;const f=u-i,g=v-j,q=j*n+i;return((A[q]*(1-f)+A[q+1]*f)*(1-g)+(A[q+n]*(1-f)+A[q+n+1]*f)*g)/MMU};
// how deep the snow lies here, in metres: people slow down in it and leave a track
export const snowAt=(x,z)=>Math.abs(x)<434&&z>-434&&z<600?bil(SNOW,SN,(x+SH)/SC,(z+SH)/SC):0;
export function footAt(x,z){if(FLOORS.length){const y=floorAt(x,z);if(y!==undefined)return y}const y=groundAt(x,z);if(Math.abs(x)<434&&z>-434&&z<600)return y+bil(SNOW,SN,(x+SH)/SC,(z+SH)/SC);return y+bil(HILL,RN,x/RC+RN/2,z/RC+RN/2)}
export const PIERS=[{x0:-216,x1:-186,z0:428,z1:560},{x0:150,x1:186,z0:428,z1:600},{x0:-352,x1:-324,z0:428,z1:530},{x0:300,x1:330,z0:428,z1:560},
  // lower places at the water: the landing by the storm drain, and the floating jetties of the small-boat harbour
  {id:'landing',x0:-71.4,x1:-62.6,z0:431.9,z1:435.4,y:-1.95},{id:'steps',x0:-62.6,x1:-59,z0:431.9,z1:433.7,f:x=>-1.95+1.95*Math.min(1,Math.max(0,(x+62.6)/3.6))},{id:'steptop',x0:-59,x1:-57.2,z0:431.9,z1:433.7,y:0},
  {id:'jettyw',x0:-170,x1:-134,z0:434.4,z1:437.4,y:-1.75,float:1},{id:'jetty1',x0:-168,x1:-165.4,z0:437.4,z1:478,y:-1.75,float:1},{id:'jetty2',x0:-146,x1:-143.4,z0:437.4,z1:478,y:-1.75,float:1},
  {id:'ramp',x0:-150,x1:-142,z0:432.7,z1:434.2,f:x=>-1.75+1.75*Math.min(1,Math.max(0,(x+150)/8))},{id:'ramptop',x0:-142,x1:-140,z0:431.9,z1:434.2,y:0},{id:'rampfoot',x0:-152,x1:-150,z0:432.7,z1:434.4,y:-1.75,float:1}];
// These lie below or beside the walking grid of the town. How one gets up from them: the last point of `way` is on the quay
const LOW=[{ids:['landing','steps','steptop'],flat:['landing'],way:[[-63.3,432.8],[-58.1,432.8],[-58.1,430.6]]},{ids:['jettyw','jetty1','jetty2','ramp','rampfoot','ramptop'],flat:['jettyw','jetty1','jetty2'],hub:435.9,way:[[-151,433.5],[-141,433.5],[-141,430.6]]}];for(const w of LOW){w.r=w.ids.map(id=>PIERS.find(p=>p.id===id));w.f=w.flat.map(id=>PIERS.find(p=>p.id===id))}
export function lowAt(x,z){if(z<431.9||z>478.1||x<-171||x>-57)return-1;for(let k=0;k<LOW.length;k++)for(const p of LOW[k].r)if(x>=p.x0&&x<=p.x1&&z>=p.z0&&z<=p.z1)return k;return-1}
// the nearest place to stand down there, away from the edge
export function lowClamp(k,x,z,m=.4){let b=null,bd=1e9;for(const p of LOW[k].f){const a=Math.min(p.x1-m,Math.max(p.x0+m,x)),c=Math.min(p.z1-m,Math.max(Math.max(p.z0,432)+m,z)),d=(a-x)**2+(c-z)**2;if(d<bd){bd=d;b=[a,c]}}return b}
export function lowPath(nav,ax,az,bx,bz,max){const a=lowAt(ax,az),b=lowAt(bx,bz);if(a<0&&b<0)return null;const hub=(k,x,z)=>{const h=LOW[k].hub;return h&&z>h+1.6?[[x,h]]:[]};if(a===b)return[...hub(a,ax,az),...hub(b,bx,bz),[bx,bz]];
  const o=[];let x=ax,z=az;if(a>=0){const w=LOW[a].way;o.push(...hub(a,ax,az));/* already on the steps: not back down first */const i=a===0&&ax>w[0][0]?1:0;o.push(...w.slice(i));[x,z]=w.at(-1)}if(b>=0){const w=LOW[b].way,p=nav?.path(x,z,...w.at(-1),max);if(!p)return null;o.push(...p,...[...w].reverse(),...hub(b,bx,bz),[bx,bz])}else{const p=nav?.path(x,z,bx,bz,max);if(p)o.push(...p)}return o}
// the storm drain in the quay wall: centre of the opening, its size, and which way it faces
export const DRAIN={x:-68.6,z:432,y:-1.95,w:1.6,h:1.78,yaw:0,deep:3.2};
export const HATCH={x:-366,z:351.6};                                 // where the drain comes up, in the yard behind the fish market
// ---------- landmarks ----------
// special[key 'i,j'] = {name, b:[ [dx,dz,w,d,h,style,opts] ]}
const S={};const sp=(i,j,name,b,extra={})=>S[i+','+j]={name,b,...extra};
sp(0,9,'Fish market',[[0,-6,54,30,8,'shed']]);sp(1,9,'Cannery',[[-8,0,42,46,12,'ind'],[24,10,12,26,8,'ind']],{stacks:1});sp(2,9,'Old sheds',[[-16,-10,26,30,7,'shed'],[16,-13,26,24,7,'shed'],[0,20,56,12,6,'shed']]);
sp(3,9,'Pier offices',[[-10,-14,34,20,10,'brick'],[18,8,18,26,7,'shed']]);sp(5,9,'Customs house',[[-9,-8,32,28,15,'civic']]);sp(6,9,'Container yard',[],{yard:1});sp(7,9,'Crane dock',[[-20,-20,16,14,6,'shed'],[2,-2,26,15,5.2,'brick']],{cranes:1});
sp(8,9,'Bonded stores',[[-15,0,26,56,11,'ind'],[16,0,26,56,11,'ind']]);sp(5,8,'Dock gate',[[-22,-18,12,18,5,'jay'],[18,10,24,36,10,'ind']],{gate:1});
sp(1,5,'Market square',[],{square:1});sp(2,5,'St. Birgitta church',[],{church:1});sp(0,5,'Casino Norden',[[0,0,54,44,14,'grand']],{sign:'CASINO NORDEN'});sp(3,5,'Kungs Theatre',[[0,2,46,52,17,'grand']],{sign:'KUNGS TEATER'});sp(2,6,'Hotel Varn',[[0,0,56,32,24,'grand']],{sign:'HOTEL VARN'});
sp(5,4,'Kasernplan',[],{plaza:1});sp(5,3,'J.A.Y. Headquarters',[[0,0,40,40,74,'hq'],[-25.2,14,10.4,30,14,'jay'],[25.2,14,10.4,30,14,'jay']],{hq:1});sp(6,4,'J.A.Y. Political Embassy',[[0,-6,46,30,17,'embassy']],{embassy:1});
sp(4,5,'Information Office',[[0,0,48,36,38,'glass']],{sign:'VARNHOLM TODAY'});sp(4,3,'Broadcast centre',[[-8,8,38,30,16,'glass']],{tower:1});sp(6,5,'Court',[[0,0,52,40,18,'civic']]);sp(5,5,'Riksbank',[[0,0,50,46,22,'civic']]);sp(4,6,'Police headquarters',[[0,0,52,38,26,'jay']]);sp(5,6,'Central metro',[[-14,14,26,20,30,'office'],[18,14,22,22,24,'office']],{metro:1});
sp(8,5,'Varn Foundry',[[-6,0,44,56,18,'ind'],[24,-14,12,24,10,'ind']],{stacks:3});sp(9,5,'Rail yard north',[[20,0,12,40,7,'shed']],{rail:1});sp(9,6,'Rail yard south',[],{rail:1});sp(7,6,'Fuel depot A',[],{tanks:1});sp(9,7,'Fuel depot B',[],{tanks:1,fence:1,sub:0});sp(7,7,'Fuel depot C',[],{tanks:1});
sp(8,6,'Vehicle depot',[[0,-14,58,26,9,'jay']],{motor:1});sp(7,5,"Tomas's garage",[[-10,0,34,34,7,'garage'],[22,-12,16,30,9,'brick']]);sp(8,7,'Scrapyard',[[-22,-22,14,12,5,'shed']],{scrap:1,sign:'LUNDIN METALL'});sp(9,4,'Substation 1',[[-18,-18,18,14,6,'ind']],{sub:1,fence:1});sp(8,4,'Substation 2',[[-18,-18,18,14,6,'ind']],{sub:1});
sp(1,1,'Northgate estate',[[-20,0,14,58,27,'panel'],[20,0,14,58,27,'panel']]);sp(0,1,'School 14',[[0,-8,56,22,12,'panel']]);sp(3,2,'Boxing hall',[[0,0,40,36,9,'brick'],[0,0,0,0,0,'x']]);sp(3,0,'Northgate metro',[[-16,-14,24,22,24,'panel'],[16,-14,24,22,24,'panel']],{metro:1});sp(0,3,'Substation 3',[[18,-18,18,14,6,'ind']],{sub:1});sp(2,0,'Northgate park',[],{park:1});
sp(6,1,'Ekman Laboratory',[[0,0,52,40,14,'lab']],{fence:1});sp(7,1,'Greenhouses',[],{green:1});sp(8,1,'Test dome',[[0,24,30,10,6,'lab']],{dome:1});sp(7,0,'Neutraliser plant',[[-6,0,42,40,15,'ind'],[24,0,10,30,9,'lab']],{stacks:2});sp(6,0,'Pumping station',[[0,-8,40,24,9,'brick']],{tanks:1});sp(9,0,'Substation 4',[[-18,-18,18,14,6,'ind']],{sub:1});sp(9,1,'Helipad',[[-18,18,22,16,7,'jay']],{heli:1});sp(8,2,'Barracks',[[0,-20,58,14,9,'jay'],[0,4,58,14,9,'jay']],{motor:1});
export const SPECIAL=S;
export const BUILDINGS=[];   // {x,z,w,d,h,style,i,j,shop,sign,seed}
const SIGNS=['Bageri','Apotek','Café Lind','Livs','Järnhandel','Optik','Skor','Bokhandel','Frisör','Kiosk','Foto','Elektro','Tobak','Krog 11','Blommor','Radio & TV','Cykel','Mode','Bank','Tandläkare'];
export const PLAY=[],SUBSTOP=[],SHOPS=[],PLOTS=[],DRIVES=[],YARDS=[],NAVWALL=[],NAVGATE=[],NAVLANE=[],DEAD=[[-394,-378,12,10],[-210,-144,11,9],[386,272,10,8]];                  // PLOTS: private gardens, DRIVES: cars on their driveways, YARDS: old town courtyards
(function lots(){const R=rng(417);
  const styles={'Old Town':['brick','plaster','plaster2','brick2'],Centre:['office','glass','civic','office'],Foundry:['ind','brick','shed','ind'],Northgate:['panel','panel','plaster2'],Research:['lab','office','lab'],Harbour:['ind','shed','brick']};
  const hs={'Old Town':[11,19],Centre:[24,58],Foundry:[8,15],Northgate:[20,31],Research:[10,20],Harbour:[8,13]};
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){const cx=blockC(i),cz=blockC(j),s=S[i+','+j],D=rawDistrict(cx,cz),hm=isHomes(i,j),B0=BUILDINGS.length;
    if(s){for(const[dx,dz,w,d,h,style]of s.b)if(w)BUILDINGS.push({x:cx+dx,z:cz+dz,w,d,h,style,i,j,sign:s.sign,seed:R()*1e9|0,special:1});continue}
    const L=LOT;
    if(D==='Old Town'){ // perimeter blocks with a courtyard and one alley
      const dep=13,gap=1+Math.floor(R()*3);let k=0;for(const side of[0,1,2,3]){const len=side<2?L:L-dep*2;let u=-len/2;const n=side<2?4:2;for(let q=0;q<n;q++){const w=len/n;k++;if(k===gap+4&&side<2){u+=w;continue}const c=u+w/2;const p=side===0?[c,L/2-dep/2,w,dep]:side===1?[c,-L/2+dep/2,w,dep]:side===2?[L/2-dep/2,c,dep,w]:[-L/2+dep/2,c,dep,w];
        BUILDINGS.push({x:cx+p[0],z:cz+p[1],w:p[2]-.02,d:p[3]-.02,h:lerp(...hs[D],R()),style:styles[D][R()*4|0],i,j,shop:R()<.6,sign:SIGNS[R()*SIGNS.length|0],side,seed:R()*1e9|0});u+=w}}}
    else if(D==='Northgate'){const v=R()<.5;for(const o of[-20,20]){const h=lerp(...hs[D],R());BUILDINGS.push({x:cx+(v?o:0),z:cz+(v?0:o),w:v?14:54,d:v?54:14,h,style:R()<.8?'panel':'plaster2',i,j,shop:R()<.25,sign:'Livs',side:v?2:0,seed:R()*1e9|0})}}
    else if(D==='Centre'){const n=R()<.35?1:2;for(let a=0;a<n;a++)for(let b=0;b<2;b++){const w=n===1?50:28,d=27;BUILDINGS.push({x:cx+(n===1?0:(a?15.5:-15.5)),z:cz+(b?15.5:-15.5),w,d,h:lerp(...hs[D],R()*R()+.1),style:styles[D][R()*4|0],i,j,shop:R()<.7,sign:SIGNS[R()*SIGNS.length|0],side:b?0:1,seed:R()*1e9|0})}}
    else{const n=2+(R()*2|0);for(let a=0;a<n;a++){const w=LOT/n-5,d=lerp(34,54,R());BUILDINGS.push({x:cx-LOT/2+(a+.5)*LOT/n,z:cz+(R()-.5)*(LOT-d-6),w,d,h:lerp(...hs[D],R()),style:styles[D][R()*styles[D].length|0],i,j,side:0,seed:R()*1e9|0})}}
    if(hm){BUILDINGS.length=B0;homes(i,j,cx,cz)}else if(D==='Old Town')yards(i,j,cx,cz,BUILDINGS.slice(B0))}
  // blocks without houses: two cut corners, a park with a pond beside Northgate park, a park behind the court
  for(let k=BUILDINGS.length;k--;){const b=BUILDINGS[k];if(noBlock(b.i,b.j)||b.i===1&&b.j===0||b.i===6&&b.j===6||b.i===4&&b.j===7)BUILDINGS.splice(k,1)}
  // three shops of clothes: an outfitter, a second hand shop, a shop of work clothes. sign2 is what is painted over the door
  for(const b of BUILDINGS)if(b.shop&&b.sign==='Mode'){if(Math.hypot(b.x+402,b.z-201)<9)b.sign2='Begagnat';else if(Math.hypot(b.x+370,b.z+17)<9)b.sign2='Arbetskläder'}
  sp(1,0,'Skating pond',[],{park:1,pond:[-296,-377,20,13.5]});sp(6,6,'Court park',[],{park:1});sp(0,0,'Norra Kullen',[],{gone:1});sp(9,9,'River bank',[],{gone:1});
  // Varnholms lasarett between the canal and Riksgatan: six floors of wards across the north of the block, the low emergency wing beside them, a forecourt to the south (hospital.js)
  sp(4,7,'Varnholms lasarett',[],{hosp:1});BUILDINGS.push({x:-45.5,z:188.5,w:52,d:15,h:22.2,style:'hospital',i:4,j:7,seed:470188,side:0,special:1,hall:[2,11]},{x:-63.5,z:209.5,w:16,d:27,h:5.1,style:'hospital',i:4,j:7,seed:470210,side:2,special:1});
  // the town steps down towards its edges
  for(const b of BUILDINGS)if(!b.special&&(b.style==='panel'||b.style==='plaster2')&&b.j<=3&&b.i<=3&&!(b.i===2&&b.j===2||b.i===3&&b.j===1||b.i===1&&b.j===3)){const e=Math.min(b.i,b.j);b.h=e===0?11.5+b.seed%30/10:e===1?14.5+b.seed%40/10:b.h*.86}
  suburb();
  signs();
  // the bonded warehouse beside the customs house, with a yard between them
  BUILDINGS.push({x:61,z:370,w:14,d:28,h:9,style:'ind',i:5,j:9,seed:5417,special:1});
  const at=(x,z)=>BUILDINGS.find(b=>Math.abs(b.x-x)<1.6&&Math.abs(b.z-z)<1.6);
  // blocks whose stair doors look into the court; the block with the darkroom has a flat roof
  at(-314,-294).side=2;at(-274,-294).side=3;at(-146,-294).style='panel';
  // houses that missions name say so over the door
  for(const b of BUILDINGS)if(b.sign==='Tobak')b.sign='Kiosk';
  for(const[x,z,t]of[[-384.6,150.5,'Tvätteri'],[-300.6,150.5,'The Lantern'],[-300.6,-17.5,'Bageri'],[-300.6,234.5,'Saluhall'],[-216.6,234.5,'Badhus'],[230.7,-46.1,'Vapen']]){const b=at(x,z);b.shop=true;b.sign=t}at(-118.3,150.5).shop=false;{const b=at(-216.6,-17.5);b.shop=false;b.sign='Bokhandel'}
  // the wide streets: ordinary houses along them stand 17.5 m from the middle, so that two rows of trees, parked cars and a broad pavement fit
  for(const b of BUILDINGS){if(b.special||b.style==='house'||b.venue&&b.w<20)continue;for(const X of[0,84]){const e=b.x>X?1:-1,g=Math.abs(b.x-X)-b.w/2;if(g>11.5&&g<14&&b.w>=26&&b.d<b.w+6){const q=17.5-g;b.w-=q;b.x+=e*q/2}}}
  // some of the houses on the wide streets are older and lower than the offices: brick and plaster, five floors
  for(const[x,z,st,h]of[[-15.5,225.5,'brick',18.6],[33.5,194.5,'plaster2',17.4],[117.5,194.5,'plaster',18.2],[-15.5,-57.5,'plaster',17.6],[117.5,-141.5,'brick',18]]){const b=BUILDINGS.find(b=>!b.special&&!b.yard&&Math.abs(b.x-x)<5&&Math.abs(b.z-z)<4);if(b){b.style=st;b.h=h}}
  // Klockgränd: no window looks at the old shelter door in the back lane
  at(-132.1,134.6).blind=[3];at(-150.5,135).blind=[2]})();
// ---- the scrapyard: how much a point is driven over (0..1, ring lane and aisles, two ruts), and where oil has soaked in ----
const SR=[[304,252,304,231],[304,231,275,231],[275,231,275,202.8],[275,202.8,285.4,188],[285.4,188,316.8,187],[316.8,187,316.8,231],[316.8,231,304,231],[304,231,298,218],[285.6,231,285.6,190],[307.6,228,307.6,190]],OILS=[[300.4,206.6,2.6],[279.6,236.2,2.2],[269.8,206.4,1.7],[319.6,234.2,1.9],[285.4,209,1.2],[303.6,223,1.0],[275.4,216,1.3],[316.4,204,1.4],[304.6,229.4,2.3],[276.2,226.4,1.6],[315.8,192.6,1.8],[293.4,187.4,2.0],[295.8,212.2,1.5],[285.8,232.2,1.4],[317.4,222.8,1.7]];
export function scrapGround(x,z){let l=0,o=0;for(const[a,b,c,d]of SR){const u=c-a,v=d-b,t=clamp(((x-a)*u+(z-b)*v)/(u*u+v*v),0,1),e=Math.hypot(x-a-u*t,z-b-v*t);l=Math.max(l,smooth(3.3,2.2,e)*(.45+.55*smooth(.55,.15,Math.abs(e-.95))))}for(const[a,b,r]of OILS)o=Math.max(o,smooth(r,r*.45,Math.hypot(x-a,z-b)));const m=smooth(.30,.62,noise2(x*.23+5,z*.23)*.62+noise2(x*.8,z*.8+9)*.38+.34*l);return[l,o,m]}
// ---- gates where lorries turn in: nobody parks or piles snow there: [x, z, half width] ----
export const TURNIN=[[304,246,8],[-25,246,4.6],[-50.5,246,4.6]];
// where ambulances live: the place on the street they turn in from, the ways in and out, where they stand (front to the street), and the door the crews use
export const HOSPITAL={x:-50.5,z:214,yaw:0,gate:[-37,252],door:[-54.6,216.4],bays:[{x:-50.5,z:214.5,yaw:0},{x:-42.6,z:223,yaw:0},{x:-38.2,z:223,yaw:0}],in:[[-25,247],[-25,214,5],[-28.6,207.4,3.4],[-35,205.4,3.4]],out:[[-50.5,238],[-50.5,247]]};
// ---- the three wide streets: ax 1 = runs along z at x = v, 0 = along x at z = v; from a to b ----
export const BOUL=[{ax:1,v:0,a:-168,b:420},{ax:1,v:84,a:-168,b:420},{ax:0,v:0,a:-420,b:420}];
export const onBoul=(x,z)=>{for(const o of BOUL){const e=Math.abs((o.ax?x:z)-o.v),t=o.ax?z:x;if(e<17.4&&t>o.a&&t<o.b)return e}return 0};
// ---- private houses: three a side, front gardens to the street, a lane between the back gardens ----
function homes(i,j,cx,cz){const R=rng(9000+i*37+j*101),K=[['wood',9.4,8.2,4.1],['wood',9,9.6,5.9],['fine',10.4,8.6,6.1],['brick',14,8.4,3.3],['fine',11.2,9.8,5.7],['wood',10.6,8.4,4.2]];const row=[];
  for(const s of[1,-1])for(let k=0;k<3;k++){const px=cx+(k-1)*20.6;if(i===5&&j===1&&s===1&&k>0){if(k===1)row.push({green:1});continue} // the green with the playground, and the corner shop
      let t=Math.floor(R()*6);if(row.length&&row.at(-1).t===t)t=(t+1+(R()*4|0))%6;const[kind,w,d,h]=K[t],mir=R()<.5?1:-1,z=cz+s*(31-5.6-d/2),x=px-mir*(20.6/2-w/2-1.9),b={x,z,w,d,h:h+(R()-.5)*.3,style:'house',houseKind:kind,t,i,j,side:s>0?0:1,mir,s,seed:R()*1e9|0};BUILDINGS.push(b);const P={x:px,z:cz+s*15.5+s*1,w:20.6,s,b,mir,i,j,cx,cz,seed:R()*1e9|0,car:R()<.72};P.drive={x:px+mir*(20.6/2-2.6),z0:cz+s*31,z1:cz+s*(31-5.6-d*.8)};PLOTS.push(P);row.push(b);
      if(P.car)DRIVES.push({id:`h${i},${j},${s},${k}`,x:P.drive.x,z:cz+s*(31-4.1),yaw:s>0?(R()<.6?Math.PI:0):(R()<.6?0:Math.PI),h:R(),i,j,s,u:0,ns:1})}
  if(i===5&&j===1)BUILDINGS.push({x:cx+23.5,z:cz+22,w:13,d:11,h:4.4,style:'plaster2',i,j,shop:true,sign:'Livs',side:0,seed:777,small:1})}
// ---- Björkhagen: one plot after the other along both sides of the two roads. s 1 = the garden lies north of the road, -1 = south ----

function suburb(){const R=rng(61417),K=[['wood',9.4,8.2,4.1],['wood',9,9.6,5.9],['fine',10.4,8.6,6.1],['brick',14,8.4,3.3],['fine',11.2,9.8,5.7],['wood',10.6,8.4,4.2]];let last=-1,n=0;
  const slope=(f,x)=>(f(x+9)-f(x-9))/18;
  for(const[f,s,a,b,skip]of[[subA,1,146,424,[]],[subA,-1,146,424,[[161,183],[322,344]]],[subB,1,146,420,[]],[subB,-1,146,420,[[290,311]]]]){let x=a;while(x<b-19){const w=20.5+R()*7.5,px=x+w/2;const g=skip.find(q=>x+w>q[0]&&x<q[1]);if(g){x=g[1];continue}x+=w+(R()<.22?3+R()*5:.6);if(px+w/2>b+3)break;
      // the street line stands clear of the road along the whole width of the plot
      let zs=s>0?1e9:-1e9;for(let u=-w/2;u<=w/2;u+=2)zs=s>0?Math.min(zs,f(px+u)-5.4):Math.max(zs,f(px+u)+5.4);const cz=zs-s*30.9;
      n++;if(f===subA&&s===-1&&px>184&&px<212&&!SUBSTOP.length){SUBSTOP.push({x:px,z:zs+.0,w});PLAY.push([px-3,zs+13]);continue} // green with the playground and the bus shelter
      if(f===subA&&s===1&&px>300&&px<330&&!SUB.shop){SUB.shop={x:px,z:zs-6-5.5,zs};BUILDINGS.push({x:px-2,z:zs-6-5.5,w:13,d:11,h:4.4,style:'plaster2',i:Math.floor((px-O)/PITCH),j:Math.floor((cz-O)/PITCH),out:1,shop:true,sign:'Livs',side:0,seed:778,small:1});continue}
      let t=Math.floor(R()*6);if(t===last)t=(t+1+(R()*4|0))%6;last=t;const[kind,w0,d0,h]=K[t],set=4.6+R()*7.6,mir=R()<.5?1:-1,k=.92+R()*.2,W=w0*k,D=d0*(.94+R()*.14),z=cz+s*(31-set-D/2),hx=px-mir*(w/2-W/2-1.8-R()*Math.max(0,w-W-7.5)*.5),i=Math.floor((hx-O)/PITCH),j=Math.floor((z-O)/PITCH);
      const o={x:hx,z,w:W,d:D,h:h+(R()-.5)*.5,style:'house',houseKind:kind,t,i,j,out:1,side:s>0?0:1,mir,s,seed:R()*1e9|0};BUILDINGS.push(o);const P={x:px,z:cz+s*16,w,s,b:o,mir,i,j,cx:px,cz,seed:R()*1e9|0,car:R()<.72,sub:1,garage:R()<.5};P.drive={x:px+mir*(w/2-2.6),z0:cz+s*31,z1:cz+s*(31-set-D*.8)};PLOTS.push(P);
      if(P.car)DRIVES.push({id:`s${n}`,x:P.drive.x,z:cz+s*(31-4.3),yaw:s>0?(R()<.6?Math.PI:0):(R()<.6?0:Math.PI),h:R(),i,j,s,u:0,ns:1})}}}
// ---- old town yards: a narrow way in from the south, two back houses, lanes round them ----
function yards(i,j,cx,cz,bs){const south=bs.filter(b=>b.side===0).sort((a,b)=>a.x-b.x);if(south.length<2)return;const[a,b]=south,R=rng(5100+i*53+j*17);a.w-=1.3;a.x-=.65;b.w-=2.3;b.x+=1.15;const st=['brick','plaster','brick2','plaster2'];
  const mk=(x0,x1,z0,z1,h,side)=>{const q={x:(x0+x1)/2,z:(z0+z1)/2,w:x1-x0,d:z1-z0,h,style:st[R()*4|0],i,j,side,seed:R()*1e9|0,yard:1};BUILDINGS.push(q);return q};
  const y1=mk(cx-13.9,cx+1.7,cz+3,cz+14.2,8+R()*2.5,1),y2=mk(cx+5.4,cx+14.2,cz-5.5,cz+14.2,6.8+R()*3,3);YARDS.push({i,j,cx,cz,y1,y2,mouth:cx-15,north:bs.filter(b=>b.side===1),seed:R()*1e9|0})}
// ---- named venues on chosen corners, so that each occurs in the right part of town ----
function signs(){const set=(x,z,t,ok=()=>true)=>{let b=null,d=1e9;for(const q of BUILDINGS){if(q.out||!q.shop&&!(q.style!=='house'&&!q.special&&!q.yard)||q.venue||!ok(q))continue;const e=Math.hypot(q.x-x,q.z-z)+(q.shop?0:60);if(e<d){d=e;b=q}}if(b){b.shop=true;b.sign=t;b.venue=1}},old=b=>['Old Town','Centre'].includes(district(b.x,b.z))&&!/^(Krog 11|The Lantern)$/.test(b.sign);
  set(-190,30,'Gyllene Anden',old);set(-300,-60,'Trattoria Lucia',old);set(-130,110,'Konditori Stella',old);set(20,120,'Norrsken',old);set(-140,60,'Grill 24',old);set(-250,120,'Folkköket',old);
  // two houses on the quay itself
  for(const[x,z,w,d,h,style,sign,i,seed]of[[-141,401,18.4,13,8.4,'plaster2','Fiskekajen',3,4211],[64,401.4,16,12,7.9,'brick','Fyren',5,977]])BUILDINGS.push({x,z,w,d,h,style,i,j:9,shop:true,sign,venue:1,side:0,seed})}
// ---------- POIs ----------
const B=(i,j,dx=0,dz=37)=>[blockC(i)+dx,blockC(j)+dz];
const roof=(i,j,n=0)=>{const b=BUILDINGS.filter(b=>b.i===i&&b.j===j)[n];return{x:b.x,z:b.z,y:b.h+.05,roof:true,door:{x:b.x,z:b.z+b.d/2+1.4}}};
const P={drain:[-68.6,433.6],drain_out:[HATCH.x,HATCH.z],shed_safe:[-199.1,388.6],pier:[-201,470],customs:B(5,9,0,10),cannery:B(1,9,15,14),container_yard:B(6,9,0,0),crane_dock:B(7,9,6,10),ship:[160,540],ferry:[-338,500],fishmarket:B(0,9,0,14),dock_gate:B(5,8,0,-30),
 church:B(2,5,0,26),square:B(1,5,0,0),casino:B(0,5,0,27),theatre:B(3,5,0,32),hotel:B(2,6,0,20),bar:B(1,6),launderette:B(0,6),clinic:B(3,6),hospital:[-45.5,199],bakery:B(1,4),phone_exchange:B(2,4),bathhouse:B(2,7),stella:B(3,6,23,-36),tram_stop:B(3,4,0,33),market:B(1,7),
 hq:B(5,3,0,26),embassy:B(6,4,0,20),embassy_back:B(6,4,28,-28),plaza:B(5,4,0,-16),monument:B(5,4,0,8),bridge_n:[-84,-84],bridge_s:[-84,168],newsroom:B(4,5,0,23),broadcast:B(4,3,-8,28),court:B(6,5,0,24),bank:B(5,5,0,27),metro_c:B(5,6,0,-14),police_hq:B(4,6,0,23),
 foundry:B(8,5,20,14),railyard:B(9,5,-6,10),fuel1:B(7,6,0,24),fuel2:B(9,7,0,24),fuel3:B(7,7,0,24),depot:B(8,6,0,10),garage:B(7,5,-10,22),substation1:B(9,4,6,10),substation2:B(8,4,6,10),viaduct:B(9,6,-6,0),scrapyard:B(8,7,4,8),gunsmith:B(7,4),
 estate:B(1,1,0,8),school:B(0,1,0,12),gym:B(3,2,0,21),metro_n:B(3,0,0,10),substation3:B(0,3,-6,10),checkpoint_n:[0,-428],park:B(2,0,0,6),flat_safe:B(2,1,0,0),
 lab:B(6,1,0,24),lab_back:B(6,1,0,-25),greenhouse:B(7,1,0,24),pumping_station:B(6,0,0,12),plant:B(7,0,-6,24),dome:B(8,1,0,13.4),substation4:B(9,0,6,10),helipad:B(9,1,10,-10),barracks:B(8,2,0,18),
 crash_site:[-330,-790],farm:[-470,-560],radio1:[-160,-640],radio2:[300,-760],radio3:[-600,260],cabin:[-740,-190],quarry:[720,40],airfield:[520,-560],refuge:[-690,180],prison:[600,-300],
 // where people wait for him out of doors: by the fenced ground in Kvarngatan, at the bend below the prison, on the road under the north mast
 kvarn:[386,264],coast_bend:[574,-182],mast_bend:[-134,-578]};
// ---- cameras outside places that stay shut: a concrete service pillar each, with a pole for the camera and a face for the recorder (posts.js) ----
export const CCTV=[['fuel1',7,6,8.5,18.4,0],['fuel2',9,7,8.5,18.4,0],['fuel3',7,7,8.5,18.4,0],['metro_c',5,6,4,.8,Math.PI],['metro_n',3,0,9,-.9,0],['embassy',6,4,9.5,24.6,Math.PI]].map(([poi,i,j,dx,dz,yaw])=>{const x=blockC(i)+dx,z=blockC(j)+dz,q=P[poi],n=[Math.sin(yaw),Math.cos(yaw)],t=poi==='embassy'?[q[0],q[1]+10]:q;
  return{poi,x,z,yaw,cams:[{x,y:3.55,z,yaw:Math.atan2(t[0]-x,t[1]-z)}],box:{x:x+n[0]*.17,y:1.25,z:z+n[1]*.17,yaw}}});
export const POI={};
// ---------- doors that missions use ----------
// Jonas's net shed in the lane between the old sheds: front door u right of the middle, back door ub
export const NETSHED={x:-200,z:385.2,w:6,d:4.6,h:2.4,u:.9,ub:1.2};
// signal box at the rail yard, darkroom hut on the roof of the block at Skolgatan
export const SIGNALBOX={x:353,z:62,w:4.6,d:7,h:5.6},DARKROOM={x:-149.6,z:-300,w:3.8,d:3.2,h:2.5};
for(const o of[NETSHED,SIGNALBOX]){const a=o.x-o.w/2,b=o.x+o.w/2,c=o.z-o.d/2+.1,e=o.z+o.d/2-.3;for(let x=a+.3;x<=b-.2;x+=1.4)NAVWALL.push([x,c,x,e])}
// doors that do not belong to a facade bay: {poi, x,z on the door leaf, y only when it is not the ground, yaw outwards, b}. buildings.js adds them to DOORS
export const PLACE_DOORS=[];
{const add=(poi,cx,cz,w,d,h,u,o=0,yaw=0,more={})=>{const f=yaw===Math.PI?-1:1,b={x:cx,z:cz,w,d,h,style:'hut',special:1,out:1,i:Math.floor((cx-O)/PITCH),j:Math.floor((cz-O)/PITCH),side:0};PLACE_DOORS.push({poi,x:cx+u*f,z:cz+(d/2+o)*f,yaw,b,shop:false,...more})},N=NETSHED,G0=SIGNALBOX,D=DARKROOM,lite=(poi,k,dx,dz,w,d,h)=>add(poi,P[k][0]+dx,P[k][1]+dz,w,d,h,w>4?-w*.22:0,.08);
  add('shed_safe',N.x,N.z,N.w,N.d,N.h,N.u,.08);add('shed_back',N.x,N.z,N.w,N.d,N.h,-N.ub,.08,Math.PI);add('signal_box',G0.x,G0.z,G0.w,G0.d,G0.h,.9,.08);add('darkroom',D.x,D.z,D.w,D.d,D.h,0,.08,0,{y:'rooftop2'});
  for(const k of['radio1','radio2','radio3'])lite(k,k,-5,-4,4,3.4,3.2);lite('farm','farm',-14,-10,11,8,3.2);lite('farm_barn','farm',14,-14,14,20,6);lite('cabin','cabin',2,-9,9,7,3.2);lite('refuge','refuge',-12,-9,14,8,3.2);lite('airfield_hut','airfield',4,-22,18,9,4);
  add('airfield',P.airfield[0]-34,P.airfield[1]-24,26,20,9,-3.1,.36);add('prison',P.prison[0]+43,P.prison[1]-37,24,18,7,0,.22);/* Varnholm prison (prisonyard.js, plan prison_main) */add('prison_front',P.prison[0],P.prison[1]-57,46,34,11,0,.32);add('prison_dock',P.prison[0],P.prison[1]-57,46,34,11,10,.32,Math.PI,{y:1.0});add('prison_coal',P.prison[0],P.prison[1]-57,46,34,11,2,.32,Math.PI);add('prison_gov',P.prison[0]+23.3,P.prison[1]-45,46,0,11,0,0,Math.PI/2);add('checkpoint_n',10.5,-428,4,5,3.4,0,.11);
  add('church',P.church[0],53.5,16,28,9,0,.05);add('metro_c',blockC(5),blockC(6)-16,6.4,5.6,3,0,-5.15);add('metro_n',blockC(3),blockC(0)+8,6.4,5.6,3,0,-5.15);
  add('dome',blockC(8),blockC(1)-10,40,40,14,0,.75);add('greenhouse',blockC(7),blockC(1)-4,14,40,5,0,0);
  add('ship_hatch',193.6,512,10,26.8,6,4.06,0,0,{y:3});PLACE_DOORS.push({poi:'ship',x:184.9,z:526.5,yaw:Math.PI,shop:false,b:PLACE_DOORS.at(-1).b,open:1},{poi:'ferry',x:-353.1,z:494,yaw:Math.PI/2,y:.36,shop:false,b:{x:-359,z:488,w:12,d:52,h:6,style:'hut',special:1,out:1,i:0,j:9,side:2}});
  PLACE_DOORS.push({poi:'drain',x:DRAIN.x,z:DRAIN.z,y:DRAIN.y,yaw:0,shop:false,open:1,b:PLACE_DOORS.at(-1).b},{poi:'drain_out',x:HATCH.x,z:HATCH.z,yaw:0,shop:false,open:1,b:PLACE_DOORS.at(-1).b})}
// plain service doors set into the walls of ordinary buildings, between two windows: poi, point on the wall, side (0 z+, 1 z-, 2 x+, 3 x-), look
export const WALL_DOORS=[['hideout',-139.9,133.4,3,'shelter'],['hideout_back',-157,111.87,3,'coal'],['hotel_back',-199.67,110,1,'kitchen'],['launderette_back',-381.53,144,1,'yard'],['exchange_back',-213.53,-24,1,'stair'],['bathhouse_back',-213.53,228,1,'yard'],['hq_coal',11.6,-109.92,3,'coal'],['kennels',302.16,-237,1,'office'],['records',-16,132.18,2,'office'],['bank',67,49.52,2,'office'],['theatre',-103,55.92,2,'stage'],['lab_back',127.7,-314,1,'service'],['school_back',-374.94,-313,1,'service'],['clinic_back',-113.88,144.01,1,'yard'],['hospital_back',-55.5,213.6,2,'service'],['embassy_back',144.45,-63,1,'service'],['bonded',54,372.71,3,'store'],['dock_office',225,373,2,'office'],['dock_office_back',199,373.5,3,'yard']];
// which ordinary door of the town belongs to which mission place: poi, building centre
export const MAIN_DOORS=[['customs',33,370],['cannery',-302,378],['depot',294,112],['hotel',-210,126],['casino',-378,42],['lab',126,-294],['clinic',-118.3,150.5],['hospital',-45.5,188.5],['launderette',-384.6,150.5],['bathhouse',-216.6,234.5],['stella',-102.75,101.5],['plant',204,-378],['pumping_station',126,-386],['school',-378,-302],['market',-300.6,234.5],['newsroom',-42,42],['phone_exchange',-216.6,-17.5],['court',126,42],['bar',-300.6,150.5],['garage',200,42],['broadcast',-50,-118],['flat_safe',-210,-314],['hq',42,-126],['bakery',-300.6,-17.5],['gym',-126,-210],['barracks',294,-206],['gunsmith',230.7,-46.1],['embassy',126,-48],['police_hq',-42,126],['estate',-314,-294],['foundry',288,42],['theatre_front',-126,44]];
// houses whose ground floor is a public hall behind long windows: how many bays of the front belong to it (buildings.js, shopfront.js)
for(const[k,n]of[['clinic',9],['gym',6],['hotel',5],['casino',7]]){const d=MAIN_DOORS.find(d=>d[0]===k),b=d&&BUILDINGS.find(b=>Math.abs(b.x-d[1])<b.w/2&&Math.abs(b.z-d[2])<b.d/2);if(b)b.hall=n}
// filled by buildings.js while it loads: every door with a poi
export const POI_DOOR={};
const NEWP=/^(hideout|hideout_back|shed_back|signal_box|darkroom|airfield_hut|hotel_back|launderette_back|bathhouse_back|exchange_back|hq_coal|kennels|records|prison_[a-z]+|bonded|ship_hatch|theatre_front)$/;
export function buildPOIs(){for(const k in P){const[x,z]=P[k];POI[k]={id:k,x,z,y:groundAt(x,z)}}
  // new places stand a step in front of their door
  const front=(k,x,z,yaw,y)=>{const X=x+Math.sin(yaw)*1.05,Z=z+Math.cos(yaw)*1.05;if(!P[k])POI[k]={id:k,x:X,z:Z,y:typeof y==='number'?y:groundAt(X,Z)}};
  for(const[k,x,z,s,t]of WALL_DOORS)front(k,x,z,[0,Math.PI,Math.PI/2,-Math.PI/2][s],t==='stair'?.51:undefined);for(const d of PLACE_DOORS)if(NEWP.test(d.poi)&&d.y!=='rooftop2')front(d.poi,d.x,d.z,d.yaw,d.y);
  POI.dam={id:'dam',x:RES.dam.x,z:RES.z,y:RES.y+2,name:'Reservoir dam'};POI.res_ice={id:'res_ice',x:RES.x,z:RES.z,y:RES.y,name:'Reservoir'};for(const[k,i,j]of[['rooftop1',2,2],['rooftop2',3,1],['rooftop3',1,3]])POI[k]={id:k,...roof(i,j)};
  {const d=PLACE_DOORS.find(d=>d.poi==='darkroom');d.y=POI.rooftop2.y;POI.darkroom={id:'darkroom',x:d.x,y:d.y,z:d.z+1.05,roof:true,name:'Darkroom'}}
  for(const k in POI_DOOR){const d=POI_DOOR[k];if(!POI[k]&&NEWP.test(k))front(k,d.x,d.z,d.yaw,d.y);if(POI[k]&&!POI[k].door)POI[k].door={x:d.x,z:d.z,yaw:d.yaw,y:d.y??groundAt(d.x+Math.sin(d.yaw)*1.05,d.z+Math.cos(d.yaw)*1.05)}}
  for(const k in POI){const p=POI[k];if(p.roof)continue;const s=S[Math.floor((p.x-O)/PITCH)+','+Math.floor((p.z-O)/PITCH)];p.name??=s?.name}}
export const nearestWalk=(x,z)=>{ // closest point on a sidewalk ring
  const i=clamp(Math.floor((x-O)/PITCH),0,N-1),j=clamp(Math.floor((z-O)/PITCH),0,N-1),r=BLK/2-WALK/2,cx=blockC(i),cz=blockC(j),dx=clamp(x-cx,-r,r),dz=clamp(z-cz,-r,r);
  return Math.abs(dx)>Math.abs(dz)?[cx+Math.sign(dx)*r,cz+dz]:[cx+dx,cz+(Math.sign(dz)||1)*r]};
