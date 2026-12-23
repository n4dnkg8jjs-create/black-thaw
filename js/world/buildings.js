// The buildings. Every facade is laid out bay by bay with real openings: walls are cut, reveals have depth, sills carry snow.
// K = structure (always drawn), F = medium detail, D = close detail; F and D drop out with distance.
import * as THREE from 'three';
import {rng,lerp,clamp,noise2} from '../core/util.js';
import {BUILDINGS,blockC,LOT} from './layout.js';
import {Kit} from './kit.js';import {G} from '../core/game.js';import {initPrint,printQuad} from './print.js';import {PERCH} from './props.js';
// w wall, t trim, f floor height, g ground floor, b bay, ww/wh window, k window kind, fc frame colour, rv reveal depth, r roof
const ST={brick:{w:'brick',t:'stoneP',f:3.3,g:4,b:2.9,ww:1.25,wh:1.8,k:0,fc:0,rv:.2,r:'gable',old:1},brick2:{w:'brick2',t:'stoneP',f:3.3,g:4,b:2.8,ww:1.2,wh:1.85,k:7,fc:0,rv:.22,r:'gable',old:1},plaster:{w:'plaster',t:'trim',f:3.4,g:4.1,b:2.7,ww:1.15,wh:1.95,k:0,fc:0,rv:.2,r:'mansard',old:1},plaster2:{w:'plaster2',t:'trim',f:3.3,g:4,b:2.9,ww:1.3,wh:1.75,k:1,fc:7,rv:.18,r:'gable',old:1},
 panel:{w:'panel',t:'concrete',f:2.9,g:3.2,b:3,ww:1.75,wh:1.4,k:2,fc:4,rv:.14,r:'flat',balc:1},office:{w:'concrete',t:'stoneP',f:3.7,g:4.6,b:3.1,ww:2.3,wh:2.35,k:8,fc:1,rv:.42,r:'flat',mull:1},glass:{w:'dark',t:'trimD',f:3.8,g:4.8,b:1.9,ww:1.9,wh:3.7,k:3,fc:1,rv:0,r:'flat',curtain:1},civic:{w:'marble',t:'marble',f:4.4,g:5.4,b:3.6,ww:1.5,wh:2.9,k:7,fc:1,rv:.4,r:'flat',cornice:1},
 grand:{w:'plaster',t:'trim',f:4,g:5.4,b:3.3,ww:1.4,wh:2.5,k:0,fc:0,rv:.28,r:'mansard',cornice:1,old:1},ind:{w:'brick2',t:'concrete',f:6,g:6,b:5,ww:3.2,wh:2.6,k:4,fc:1,rv:.25,r:'flat',ind:1},shed:{w:'corr',t:'gmetal',f:5,g:5,b:6,ww:2.4,wh:1.2,k:4,fc:1,rv:.1,r:'gable',ind:1},garage:{w:'brick2',t:'gmetal',f:6,g:6,b:5,ww:2.6,wh:1.5,k:4,fc:1,rv:.2,r:'flat',ind:1},
 lab:{w:'white',t:'jay',f:3.8,g:4.2,b:3.4,ww:3.4,wh:1.5,k:8,fc:1,rv:.2,r:'flat',mull:1},jay:{w:'concrete',t:'jayD',f:3.6,g:4.2,b:4,ww:2.2,wh:.95,k:8,fc:6,rv:.4,r:'flat'},hq:{w:'jayD',t:'jay',f:3.7,g:7,b:2.1,ww:2.1,wh:3.6,k:3,fc:6,rv:0,r:'flat',curtain:1},embassy:{w:'marble',t:'marble',f:4.6,g:5.2,b:3.8,ww:1.5,wh:2.9,k:7,fc:1,rv:.42,r:'flat',cornice:1}};
// ---- street doors: pure data, valid as soon as the module loads. x,z on the wall face, yaw faces outwards ----
export function facade(b,n){const S=ST[b.style]||ST.brick,len=n<2?b.w:b.d,yaw=[0,Math.PI,Math.PI/2,-Math.PI/2][n],bays=Math.max(1,Math.floor((len-(S.curtain?0:.9))/S.b)),bw=(len-(S.curtain?0:.9))/bays,off=(n<2?b.d:b.w)/2;
  const nx=Math.round(Math.sin(yaw)),nz=Math.round(Math.cos(yaw));return{n,len,yaw,bays,bw,u0:-(bays-1)*bw/2,nx,nz,ox:b.x+nx*off,oz:b.z+nz*off}}
export function doorBays(b,f){const S=ST[b.style]||ST.brick;if(S.ind)return[Math.min(1,f.bays-1)];if(b.style==='panel'){const r=[];for(let i=Math.min(2,f.bays>>1);i<f.bays;i+=5)r.push(i);return r}const mid=f.bays>>1;return b.shop&&f.bays>=5?[mid,f.bays-1]:[mid]}
export const scaffolded=b=>!b.special&&!b.shop&&b.h<19.5&&/^(brick|plaster)/.test(b.style)&&b.seed%6===0;
export const DOORS=[];for(const b of BUILDINGS){const f=facade(b,b.side??0);doorBays(b,f).forEach((i,k)=>{const u=f.u0+i*f.bw;DOORS.push({x:f.ox+u*f.nz,z:f.oz-u*f.nx,yaw:f.yaw,b,shop:!!b.shop&&k===0})})}
// limewash colours of the old streets, all pulled towards grey and kept well below the snow in value
const WASH=[0xb9b3a7,0xaa9d96,0xa2a7a3,0xafa39d,0xa2a8af,0xb6b4b0,0xa18d83,0xb3a998,0x959da0],PANELC=[0x8f6a52,0x4f6a7a,0x7a7f58,0x8a4a40,0xa58a4e],TIN={civic:0xc9c6be,embassy:0xb9bcc0};
const grid=new Map();for(const b of BUILDINGS){const k=b.i+','+b.j;(grid.get(k)||grid.set(k,[]).get(k)).push(b)}
const covered=(b,x,z,y)=>{for(const o of grid.get(b.i+','+b.j))if(o!==b&&y<o.h-.3&&Math.abs(x-o.x)<o.w/2&&Math.abs(z-o.z)<o.d/2)return true;return false};
export function buildBuildings(parent){initPrint();const K=new Kit('bld'),D=new Kit('bldd',{far:120,shadow:false}),F=new Kit('bldm',{far:210,shadow:true});
  for(const b of BUILDINGS)one(b,K,D,F);const g=new THREE.Group();g.name='city_buildings';const tag=new THREE.Object3D();tag.name='bld';g.add(tag);for(const k of[K,F,D])k.build(g);parent.add(g)}
// ---- a facade as a drawing plane: u along the wall, y up, o outwards ----
export class Face{constructor(b,n,S,K,D,F){Object.assign(this,facade(b,n),{b,S,K,D,F});this.N=[this.nx,0,this.nz];this.n2=[this.nx,this.nz];const e=(this.ox-blockC(b.i))*this.nx+(this.oz-blockC(b.j))*this.nz;this.edge=e>LOT/2-1}
  P(u,y,o=0){return[this.ox+u*this.nz+o*this.nx,y,this.oz-u*this.nx+o*this.nz]}
  hid(u,y,o=.4){const p=this.P(u,y,o);return covered(this.b,p[0],p[2],y)}
  q(K,k,u0,u1,y0,y1,o=0,st=null,s=3){if(u1-u0<.004||y1-y0<.004)return;K.quad(k,this.P(u0,y0,o),this.P(u1,y0,o),this.P(u1,y1,o),this.P(u0,y1,o),this.N,[u0/s,y0/s,u1/s,y0/s,u1/s,y1/s,u0/s,y1/s],null,st)}
  // box glued to the wall: centre u,y; o = inner face distance
  x(K,k,u,y,o,w,h,d,skip='b',s=3){if(w<.001)return;const p=this.P(u,y,o+d/2);K.box(k,p[0],y,p[2],w,h,d,this.yaw,s,skip)}
  bb(K,k,u,y,o,w,h,d,opt={}){const p=this.P(u,y,o+d/2);K.bb(k,p[0],y,p[2],w,h,d,{yaw:this.yaw,skip:'z',...opt})}
  cap(K,u0,u1,y,o,d,h,seed,step){if(y>5.2||u1-u0>9&&h<.13)return K.lip(this.P(u0,y,o),this.P(u1,y,o),this.n2,d,h,seed);K.cap(this.P(u0,y,o),this.P(u1,y,o),this.n2,d,h,seed,.03,step)}
  pane(u,y,w,h,o,a){const W=Math.round(w/.0313725)*.0313725,H=Math.round(h/.0313725)*.0313725,B=this.K._('win');B.need(4,6);const s=B.v;for(const[a0,b0]of[[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5]]){const p=this.P(u+a0*w,y+b0*h,o),i=B.v++,q=i*4;B.p.set(p,i*3);B.n[q]=this.nx*127;B.n[q+2]=this.nz*127;B.u[i*2]=a0*W;B.u[i*2+1]=b0*H;B.t[q]=a.lit*255;B.t[q+1]=a.hue*255;B.t[q+2]=a.seed*255;B.t[q+3]=(a.ao??1)*255;B.x[q]=Math.round(W/8*255);B.x[q+1]=Math.round(H/8*255);B.x[q+2]=a.k;B.x[q+3]=a.fc}B.i.set([s,s+1,s+2,s,s+2,s+3],B.k);B.k+=6}
  // cut openings into the band y0..y1. ops sorted by u: {u,w,y0,y1,arch,rv,stain}
  band(k,y0,y1,ops,u0=-this.len/2,u1=this.len/2){let c=u0;const K=this.K;for(const o of ops){const a=o.u-o.w/2,b=o.u+o.w/2;this.q(K,k,c,a,y0,y1);if(o.y0>y0)this.q(K,k,a,b,y0,o.y0,0,o.stain?[0,0,.9,.9]:null);if(o.y1<y1)this.q(K,k,a,b,o.y1,y1);c=b;this.reveal(k,o)}this.q(K,k,c,u1,y0,y1)}
  reveal(k,o){const K=this.K,r=o.rv,a=o.u-o.w/2,b=o.u+o.w/2,P=(u,y,z)=>this.P(u,y,z),R=[this.nz,0,-this.nx],L=[-this.nz,0,this.nx],s=3;if(r<.01)return;
    K.quad(k,P(a,o.y0,0),P(a,o.y0,-r),P(a,o.y1,-r),P(a,o.y1,0),R,[0,o.y0/s,r/s,o.y0/s,r/s,o.y1/s,0,o.y1/s],[.95,.55,.55,.95]);K.quad(k,P(b,o.y0,-r),P(b,o.y0,0),P(b,o.y1,0),P(b,o.y1,-r),L,[0,o.y0/s,r/s,o.y0/s,r/s,o.y1/s,0,o.y1/s],[.55,.95,.95,.55]);
    K.quad(k,P(a,o.y1,-r),P(b,o.y1,-r),P(b,o.y1,0),P(a,o.y1,0),[0,-1,0],[a/s,0,b/s,0,b/s,r/s,a/s,r/s],[.4,.4,.7,.7]);if(o.y0>.2)K.quad(k,P(a,o.y0,0),P(b,o.y0,0),P(b,o.y0,-r),P(a,o.y0,-r),[0,1,0],[a/s,0,b/s,0,b/s,r/s,a/s,r/s],[.95,.95,.65,.65]);
    if(o.arch){const n=6,h=o.arch,cy=o.y1-h,w=o.w/2,pt=i=>{const t=Math.PI*i/n;return[o.u-Math.cos(t)*w,cy+Math.sin(t)*h]};for(let i=0;i<n;i++){const p=pt(i),q=pt(i+1),cu=i<n/2?a:b,A=P(cu,o.y1,0),B=P(p[0],p[1],0),C=P(q[0],q[1],0);K.quad(k,A,B,C,C,this.N,[cu/s,o.y1/s,p[0]/s,p[1]/s,q[0]/s,q[1]/s,q[0]/s,q[1]/s]);const mx=((p[0]+q[0])/2-o.u)/w/w,my=((p[1]+q[1])/2-cy)/h/h,l=Math.hypot(mx,my)||1,N=[-mx/l*this.nz,-my/l,mx/l*this.nx];K.quad(k,P(p[0],p[1],0),P(p[0],p[1],-r),P(q[0],q[1],-r),P(q[0],q[1],0),N,[0,0,r/s,0,r/s,.1,0,.1],[.9,.45,.45,.9])}}}
}
function one(b,K,D,F){const S=ST[b.style]||ST.brick,R=rng(b.seed),{x,z,w,d,h}=b;K.at(x,z);D.at(x,z);F.at(x,z);for(const k of[K,D,F])k.paint(null);
  G.phys?.box(x,h/2,z,w/2,h/2,d/2,0,{mat:S.ind?'metal':'concrete',bld:b});
  const front=b.side??0,fc=[0,1,2,3].map(n=>new Face(b,n,S,K,D,F));const V={b,S,R,h,K,D,F,front,no:1+((b.x*3+b.z*7+4000|0)%78),wash:S.w.startsWith('plaster')?WASH[R()*WASH.length|0]:TIN[b.style]||null,base:R()<.62,bal:R()<.55,var:R()*4|0,floors:Math.max(1,Math.round((h-S.g)/S.f)+1)};
  V.top=S.old||S.cornice?.75:.35;V.fh=V.floors>1?(h-S.g-V.top)/(V.floors-1):h-S.g;V.fl=i=>i?S.g+(i-1)*V.fh:0;
  K.box('dark',x,h/2,z,w-1.1,h-.2,d-1.1,0,3,'u');               // dark core: nothing shines through hairline joints
  for(const f of fc){if(S.ind)indFace(V,f);else if(S.curtain)glassFace(V,f);else wallFace(V,f)}
  K.paint(null);roof(V,x,z,w,d)}
const L0=(V,R,p=.34)=>({lit:R()<p?.4+R()*.6:0,hue:R(),seed:R()});
// ---------- old town, estates, civic and military fronts share the bay grid ----------
function wallFace(V,f){const{b,S,R,h,K,D,F}=V,front=f.n===V.front,St=f.edge||front||b.special,doors=front?doorBays(b,f):[],old=S.old,wk=S.w,g=S.g,panel=b.style==='panel',jay=b.style==='jay',lab=b.style==='lab',office=b.style==='office',civic=S.cornice&&!old;
  let any=false;for(const u of[-f.len*.45,-f.len*.2,0,f.len*.2,f.len*.45])if(!f.hid(u,h-1.2)||!f.hid(u,2))any=true;if(!any)return;
  const wash=V.wash,W=()=>K.paint(wash),base=old&&V.base&&St?'stone':wk;
  const bays=[];for(let i=0;i<f.bays;i++)bays.push(f.u0+i*f.bw);
  const stairs=panel&&front?doors:[];
  for(let fl=0;fl<V.floors;fl++){const y0=V.fl(fl),y1=fl===V.floors-1?h:V.fl(fl+1),fh=fl?V.fh:g,ops=[];
    for(let i=0;i<bays.length;i++){const u=bays[i],mid=doors.includes(i);if(f.hid(u,y0+fh*.5))continue;let o=null;
      if(!fl&&mid){const dw=panel?1.5:civic?2:b.shop&&i===doors[0]?1.3:1.35,dh=panel?2.35:civic?3.4:old?2.95:2.6;o={u,w:dw,y0:.15,y1:.15+dh,rv:Math.max(.28,S.rv),door:1,arch:old&&!b.shop&&V.var!==1?dw*.45:0,shop:b.shop&&i===doors[0]}}
      else if(!fl&&front&&b.shop&&!panel)o={u,w:f.bw-.5,y0:.72,y1:g-.95,rv:.22,shopw:1};
      else if(stairs.includes(i))continue;
      else{const ww=S.ww,wh=Math.min(S.wh,fh-(old?1.15:1)),yc=civic&&!fl?2.6:y0+(panel?.92:jay?1.35:old?.85:civic?1.05:lab?.95:.75)+wh/2+(!fl&&!panel?.35:0);if(!St&&R()<.12)continue;const ar=(civic&&!fl)||(old&&V.var===2&&!fl&&!b.shop);o={u,w:ww,y0:yc-wh/2,y1:Math.min(yc+wh/2+(ar?.35:0),y1-.3),rv:S.rv,win:1,stain:R()<.55,arch:ar?ww*.5:0}}
      if(o)ops.push(o)}
    const key=fl===0&&base!==wk?base:wk;if(key===wk)W();else K.paint(null);f.band(key,y0,y1,ops);W();
    for(const o of ops){const cy=(o.y0+o.y1)/2,oh=o.y1-o.y0,L=L0(V,R,o.shopw?.8:.34);
      if(o.door){door(V,f,o,o.u);continue}
      f.pane(o.u,cy,o.w,oh,-o.rv,{...L,k:o.shopw?5:S.k===0&&V.var===3?1:S.k,fc:o.shopw?(V.var+1)%7:S.fc});K.paint(null);D.paint(null);F.paint(null);
      if(o.shopw){f.x(K,'woodP',o.u,.42,-.04,o.w,.62,.06);for(const e of[-1,0,1])f.bb(D,'woodP',o.u+e*o.w*.31,.44,.02,o.w*.27,.36,.03,{b:.012});f.bb(F,'stoneP',o.u,.74,-.2,o.w+.1,.08,.32);continue}
      // sill, surround, snow
      const t=S.t;f.x(F,t,o.u,o.y0-.05,-.02,o.w+.24,.1,office||jay?.12:.19,y0>9||!St?'btlr':y0>5?'bt':'b');if(fl<(St?5:2))f.cap(D,o.u-o.w/2-.09,o.u+o.w/2+.09,o.y0,-.02,office||jay?.11:.17,.05+R()*.05,b.seed%9+o.u,.42);
      if(!St)continue;
      if(old||civic){const w2=o.w/2,type=V.var;if(o.arch){for(let q=0;q<7;q++){const a=Math.PI*(q+.5)/7,cx=o.u-Math.cos(a)*(w2+.09),yy=o.y1-o.arch+Math.sin(a)*(o.arch+.09);f.bb(D,t,cx,yy,0,.24+(q===3?.06:0),.2+(q===3?.1:0),.07+(q===3?.05:0),{b:.02})}for(const e of[-1,1])f.x(D,t,o.u+e*(w2+.08),(o.y0+o.y1-o.arch)/2,0,.16,oh-o.arch,.05)}
        else if(type===0||civic){for(const e of[-1,1])f.x(D,t,o.u+e*(w2+.08),cy,0,.15,oh+.02,.05,'btu');f.x(D,t,o.u,o.y1+.09,0,o.w+.31,.18,.06);if(fl===1||civic){f.x(F,t,o.u,o.y1+.24,0,o.w+.5,.1,.2);if(V.fh>3)f.cap(D,o.u-w2-.22,o.u+w2+.22,o.y1+.29,0,.18,.07,o.u,.45)}}
        else if(type===1){f.x(D,t,o.u,o.y1+.13,0,o.w+.36,.26,.06);if(fl<3)f.bb(D,t,o.u,o.y1+.15,.02,.24,.34,.1,{b:.02})}
        else if(type===2){for(const e of[-1,1])f.x(D,t,o.u+e*(w2+.07),cy,0,.13,oh,.045,'btu');f.x(D,t,o.u,o.y1+.07,0,o.w+.26,.14,.05);if(fl===1)pediment(F,f,o.u,o.y1+.16,o.w+.6,.4,.16,t)}
        else if(fl>1)f.x(D,t,o.u,o.y1+.13,0,o.w+.3,.24,.05);
        else for(let q=0;q<5;q++)f.bb(D,t,o.u+(q-2)*(o.w+.3)/5,o.y1+.13,0,(o.w+.3)/5-.015,.26+(q===2?.08:0),.05+(q===2?.04:0),{b:.014});
        if(old&&fl&&fl<4&&V.var===3&&b.seed%3===0)shutters(V,f,o)}
      else if(office)f.x(K,'trimD',o.u,o.y1+.02,-.36,o.w,.1,.3);
      if(fl&&R()<(panel?.07:old&&!front?.10:office?0:.02))ac(V,f,o.u+(panel?0:(o.w/2+.6)*(R()<.5?-1:1)),o.y0-.45)}
    // floor lines and panel joints
    if(panel){if(fl)f.x(K,'concrete',0,y0,0,f.len,.09,.035);for(let i=0;i<=bays.length;i++){const u=f.u0+(i-.5)*f.bw;if(!f.hid(u,y0+1))f.x(D,'concrete',clamp(u,-f.len/2+.04,f.len/2-.04),(y0+y1)/2,0,.07,y1-y0,.025,'btulr')}}
    if(old&&fl===0&&St){K.paint(null);f.x(K,S.t,0,g+.02,0,f.len,.2,.12);f.x(K,S.t,0,g+.16,0,f.len,.09,.2);if(!f.hid(0,g+.5))f.cap(D,-f.len/2,f.len/2,g+.205,0,.19,.08,b.seed%17,.7)}
    if(old&&fl===2&&V.floors>3&&V.var<2&&St){K.paint(null);f.x(K,S.t,0,y0-.06,0,f.len,.12,.07)}
    K.paint(null);if(office&&St){f.x(K,'stoneP',0,y0,0,f.len,.32,.1);for(let i=0;i<=bays.length;i++)f.x(K,'concrete',clamp(f.u0+(i-.5)*f.bw,-f.len/2+.18,f.len/2-.18),(y0+y1)/2,0,.36,y1-y0,.18,'btu');for(let i=0;i<bays.length;i++)if(fl)f.x(F,'jay',bays[i],y0+.42,0,f.bw-.5,.4,.03)}
    if(lab){f.x(K,'white',0,y0+.02,0,f.len,.16,.1);for(let i=0;i<=bays.length;i++)f.x(D,'trimD',f.u0+(i-.5)*f.bw,(y0+y1)/2,0,.03,y1-y0,.012,'btulr')}
    if(jay){f.x(K,'jayD',0,y0+.05,0,f.len,.24,.07);for(let i=0;i<=bays.length;i++)f.x(K,'concrete',clamp(f.u0+(i-.5)*f.bw,-f.len/2+.3,f.len/2-.3),(y0+y1)/2,0,.6,y1-y0,.16,'btu')}}
  K.paint(null);
  // plinth, with gaps for the doors
  if(!civic){const gaps=doors.map(i=>bays[i]).filter(u=>!f.hid(u,1)).sort((a,c)=>a-c);let c=-f.len/2-.06;const pb=(a,e)=>{if(e-a>.05)f.x(K,old?'stone':'concrete',(a+e)/2,.33,-.02,e-a,.66,.1,'bu')};for(const u of gaps){const hw=(panel?.75:.68)+.02;pb(c,u-hw);c=u+hw}pb(c,f.len/2+.06)}
  else civicFront(V,f,front);
  if(old&&St){// quoins, cornice with brackets
    if(V.var!==1)for(const e of[-1,1])for(let q=0,y=base===wk?.7:g+.3;y<h-1.1;y+=.42,q++)f.x(F,S.t,e*(f.len/2-(q%2?.17:.25)),y+.2,0,q%2?.34:.5,.38,.05,e<0?'btul':'btur');
    f.x(K,S.t,0,h-.62,0,f.len,.16,.08);f.x(K,S.t,0,h-.2,0,f.len,.22,.34);f.x(K,S.t,0,h-.04,0,f.len+.1,.1,.44);for(let u=-f.len/2+.3;u<f.len/2-.1;u+=.62)f.x(D,S.t,u,h-.42,0,.16,.22,.24,'bt')}
  if(old&&front){const n=bays.length,sc=scaffolded(b),ob=!sc&&n>=4&&!b.special&&R()<.42?(doors[0]===1?n-2:1):-1;if(ob>=0)oriel(V,f,bays[ob]);if(V.bal&&!sc&&V.floors>2)for(let fl=1;fl<V.floors-1;fl++)balcony(V,f,bays[doors[0]],V.fl(fl)+.02,Math.min(f.bw*.92,2.4));
    if(b.shop)shop(V,f,bays,doors);if(b.special&&b.sign)marquee(V,f,b)}
  else if(b.shop&&front)shop(V,f,bays,doors);
  if(panel)estate(V,f,bays,front,stairs);
  if(jay||lab)jayDress(V,f,front);
  if(old||panel){const u=(St?1:-1)*(f.len/2-.28);if(!f.hid(u,3))pipe(V,f,u)}
  if(front&&!panel){const u=bays[doors.at(-1)];if(!b.shop||doors.length>1)printQuad(D,'n:'+V.no,...f.P(u+1.05,2.15,civic?.15:.02),.3,.3,f.n2)}
  else if(St&&f.edge&&!jay&&!lab&&!panel&&R()<.7)posters(V,f)}
function pediment(K,f,u,y,w,h,d,t){const N=f.N,P=(a,b,o)=>f.P(a,b,o),l=u-w/2,r=u+w/2;K.quad(t,P(l,y,d),P(r,y,d),P(u,y+h,d),P(u,y+h,d),N,[0,0,1,0,.5,.3,.5,.3]);const s=Math.hypot(w/2,h),ny=w/2/s,q=h/s;for(const e of[-1,1]){const a=e<0?l:r,n=[e*q*f.nz,ny,-e*q*f.nx],e2=d+.05;e<0?K.quad(t,P(a,y,0),P(a,y,e2),P(u,y+h,e2),P(u,y+h,0),n,[0,0,.1,0,.1,.3,0,.3]):K.quad(t,P(a,y,e2),P(a,y,0),P(u,y+h,0),P(u,y+h,e2),n,[0,0,.1,0,.1,.3,0,.3])}f.x(K,t,u,y-.04,0,w+.08,.09,d+.05)}
function shutters(V,f,o){V.D.paint([0x5c7266,0x6b4a3c,0x54687a,0x7a6a4e][V.b.seed%4]);for(const e of[-1,1]){const u=o.u+e*(o.w/2+.33),h=o.y1-o.y0;f.bb(V.D,'white',u,(o.y0+o.y1)/2,.03,.52,h,.045,{b:.012});for(let q=0;q<6;q++)f.x(V.D,'white',u,o.y0+h*(q+.7)/6.4,.075,.4,.045,.02,'btlr')}V.D.paint(null)}
function ac(V,f,u,y){const{D,F}=V;if(y<3||f.hid(u,y))return;f.bb(F,'zinc',u,y,.16,.86,.58,.34,{b:.03});const p=f.P(u-.16,y,.5);D.cyl('iron',p[0],p[1],p[2],.22,.22,.02,10,{axis:f.N});for(const e of[-.3,.3])f.x(D,'iron',u+e,y-.32,0,.04,.05,.5);f.cap(D,u-.4,u+.4,y+.29,.16,.33,.1,u,.3);const a=f.P(u+.36,y-.2,.1);D.rod('iron',a,[a[0],a[1]-1.6,a[2]],.018,4)}
function pipe(V,f,u){const{F,D,h}=V,p=f.P(u,0,.1);F.cyl('zinc',p[0],.35,p[2],.055,.055,h-1,6,{cap:false});F.box('zinc',p[0],h-.62,p[2],.2,.26,.18,f.yaw);for(let y=1.4;y<h-1;y+=2.6)f.x(D,'iron',u,y,.02,.18,.05,.14,'bu');const e2=f.P(u,.2,.32);D.rod('zinc',f.P(u,.36,.1),e2,.055,6);D.bb('ice',e2[0],.16,e2[2],.34,.05,.4,{b:.02,yaw:f.yaw})}
function door(V,f,o,u){const{K,D,F,b,S,R}=V,w=o.w,y0=o.y0,y1=o.y1,rv=o.rv,ho=y1-y0,lh=Math.min(2.2,ho-.42),shop=o.shop,plain=b.style==='panel'||S.mull||b.style==='jay',c=shop?'woodP':plain?'trimD':['woodP','green','red','blue'][b.seed%4];
  f.pane(u,y0+lh+(ho-lh)/2,w,ho-lh,-rv,{lit:.8,hue:.2,seed:R(),k:1,fc:1});K.paint(null);D.paint(null);F.paint(null);f.x(K,'iron',u,y0+lh+.03,-rv,w,.08,.08);
  if(plain||shop){f.pane(u,y0+lh/2,w,lh,-rv+.01,{lit:shop?.9:.5,hue:.1,seed:R(),k:shop?6:8,fc:shop?2:1});f.bb(D,c,u,y0+.16,-rv+.02,w-.1,.28,.03,{b:.01})}
  else{f.x(K,c,u,y0+lh/2,-rv,w,lh,.05);for(const e of w>1.3?[-1,1]:[0]){const pw=(w>1.3?w/2:w)-.1,pu=u+e*w/4;f.bb(D,c,pu,y0+.42,-rv+.05,pw-.12,.56,.03,{b:.02});f.bb(D,c,pu,y0+1.0,-rv+.05,pw-.12,.4,.03,{b:.02});f.x(D,'glassD',pu,y0+1.62,-rv+.045,pw-.16,.66,.02)}}
  f.bb(D,'brass',u+w*.08,y0+1.02,-rv+.08,.035,.3,.05,{b:.01});
  f.x(K,'stone',u,.105,-rv,w+.3,.21,rv+.34,'bu');                     // threshold: 6 cm proud of the pavement
  if(o.arch){const t=S.t;for(let q=0;q<9;q++){const a=Math.PI*(q+.5)/9;f.bb(D,t,u-Math.cos(a)*(w/2+.14),y1-o.arch+Math.sin(a)*(o.arch+.14),0,.3,.28,q===4?.16:.09,{b:.02})}for(const e of[-1,1])f.x(K,t,u+e*(w/2+.13),(y0+y1-o.arch)/2,0,.24,y1-o.arch-y0,.1)}
  else if(!shop&&S.old){for(const e of[-1,1])f.x(K,S.t,u+e*(w/2+.13),(y0+y1)/2,0,.24,ho,.12);f.x(K,S.t,u,y1+.13,0,w+.6,.26,.16);f.x(K,S.t,u,y1+.3,0,w+.8,.09,.42);f.cap(D,u-w/2-.38,u+w/2+.38,y1+.345,0,.41,.12,u)}
  else if(!shop&&!S.cornice){const cw=b.style==='panel'?3:2.6,cd=1.35;f.x(K,b.style==='panel'?'concrete':'jay',u,y1+.2,0,cw,.16,cd,'b');f.cap(D,u-cw/2+.03,u+cw/2-.03,y1+.28,0,cd-.03,.17,u);icicles(D,f,u-cw/2+.1,u+cw/2-.1,y1+.12,cd-.02,R,.3);for(const e of[-1,1])F.rod('iron',f.P(u+e*(cw/2-.2),y1+.14,cd-.2),f.P(u+e*(cw/2-.2),y1-.5,.02),.025,4)}
  wallLamp(D,f,u-(w/2+.45),2.45)}
function wallLamp(D,f,u,y){if(f.hid(u,y))return;f.x(D,'iron',u,y,0,.1,.22,.05);f.x(D,'iron',u,y+.14,.03,.035,.035,.2);f.bb(D,'iron',u,y+.17,.14,.2,.05,.2,{b:.015,skip:''});f.bb(D,'lamp',u,y+.04,.17,.13,.2,.13,{b:.02,skip:'Y',taper:1.25})}
export function icicles(D,f,u0,u1,y,o,R,den=.5,len=.32){for(let u=u0;u<u1;u+=.11+R()*.3){if(noise2(u*.9+f.ox,f.oz)<1-den)continue;const l=len*(.25+R()*R()),p=f.P(u,y,o);D.spike('ice',p[0],p[1],p[2],.02+l*.035,l)}}
// three-sided bay window on brackets
function oriel(V,f,u){const{K,D,F,S,R}=V,w=1.9,dp=.75,y0=V.fl(1)+.35,y1=V.fl(V.floors-1)-.05;if(y1-y0<2)return;const wk=S.w,sd=.42,cr=[[-w/2,0],[-w/2+sd,dp],[w/2-sd,dp],[w/2,0]].map(p=>[p[0]+u,p[1]]);
  for(let s=0;s<3;s++){const a=cr[s],c=cr[s+1],l=Math.hypot(c[0]-a[0],c[1]-a[1]),nu=-(c[1]-a[1])/l,no=(c[0]-a[0])/l,n=[nu*f.nz+no*f.nx,0,-nu*f.nx+no*f.nz];const pt=(t,y,o)=>f.P(lerp(a[0],c[0],t)+nu*o,y,lerp(a[1],c[1],t)+no*o);
    for(let fl=1;fl<V.floors-1;fl++){K.paint(V.wash);const a0=V.fl(fl)+(fl===1?.35:0),b0=Math.min(V.fl(fl+1),y1),wy=V.fl(fl)+.85,wt=Math.min(b0-.4,wy+1.75),q=(t0,t1,ya,yb)=>K.quad(wk,pt(t0,ya,0),pt(t1,ya,0),pt(t1,yb,0),pt(t0,yb,0),n,[t0*l/3,ya/3,t1*l/3,ya/3,t1*l/3,yb/3,t0*l/3,yb/3]);const m=s===1?.13:.22;q(0,m,a0,b0);q(1-m,1,a0,b0);q(m,1-m,a0,wy);q(m,1-m,wt,b0);
      const c0=pt(.5,0,-.05),g=Object.create(f);g.nx=n[0];g.nz=n[2];g.ox=c0[0];g.oz=c0[2];K.paint(null);g.pane(0,(wy+wt)/2,l*(1-2*m),wt-wy,0,{...L0(V,R,.45),k:s===1?0:2,fc:S.fc});const cs=pt(.5,wy-.05,.05);F.box(S.t,cs[0],cs[1],cs[2],l*.98,.1,.16,Math.atan2(n[0],n[2]))}}
  K.paint(null);for(const[y,k,q]of[[y0-.08,.06,.08],[y1+.08,.12,.14]]){const o=yy=>cr.map((p,i)=>f.P(p[0]+(p[0]-u)*k/w*2,yy,p[1]?p[1]+k:0)),a=o(y-q),c=o(y+q);for(let s=0;s<3;s++){let n=[a[s+1][2]-a[s][2],0,-(a[s+1][0]-a[s][0])];const l=Math.hypot(...n);n=n.map(v=>-v/l);K.quad(S.t,a[s],a[s+1],c[s+1],c[s],n,[0,0,1,0,1,.2,0,.2])}K.quad(S.t,c[0],c[1],c[2],c[3],[0,1,0],[0,0,1,0,1,1,0,1]);K.quad(S.t,a[3],a[2],a[1],a[0],[0,-1,0],[0,0,1,0,1,1,0,1])}
  for(const e of[-1,1])f.bb(D,S.t,u+e*.5,y0-.38,0,.18,.44,.42,{b:.04});f.cap(D,u-w/2+.1,u+w/2-.1,y1+.22,0,dp+.08,.2,u)}
function balcony(V,f,u,y,w){const{K,D}=V,dp=.8;if(f.hid(u,y+1))return;f.x(K,'stoneP',u,y-.02,0,w,.14,dp,'b');for(const e of[-1,1])f.bb(D,'stoneP',u+e*(w/2-.3),y-.24,0,.16,.32,.5,{b:.03});rail(V,f,u,y+.05,w,dp);if(y<9)f.cap(D,u-w/2+.06,u+w/2-.06,y+.05,.04,dp-.1,.07,u*3)}
function rail(V,f,u,y,w,dp,k='iron'){const{F,D}=V;f.x(F,k,u,y+.95,dp-.05,w,.045,.05,'');for(const e of[-1,1]){const p=f.P(u+e*(w/2-.025),y+.95,dp/2);F.box(k,p[0],p[1],p[2],.045,.045,dp,f.yaw)}f.x(D,k,u,y+.1,dp-.04,w,.03,.03,'');for(let q=-w/2+.03;q<w/2;q+=y>9?.24:.15)f.x(D,k,u+q,y+.5,dp-.035,.02,.9,.02,'btu');for(const e of[-1,1])for(let q=.1;q<dp;q+=.16)f.x(D,k,u+e*(w/2-.025),y+.5,q,.02,.9,.02,'tu');f.cap(D,u-w/2,u+w/2,y+.97,dp-.06,.07,.045,u,.5)}
// ---------- shopfronts ----------
function shop(V,f,bays,doors){const{K,D,F,b,S,R}=V,i0=doors[0],g=S.g;if(b.style==='panel')return;const last=doors.length>1?bays.length-2:bays.length-1,u0=bays[0]-f.bw/2+.12,u1=bays[last]+f.bw/2-.12,c=(u0+u1)/2,w=u1-u0,col=[0x5b4636,0x2f4650,0x6d2f2a,0x3f5148,0x33383d,0x8a6a3a][b.seed%6];
  // painted timber front: pilasters, fascia, cornice
  for(let i=0;i<=last+1;i++){const u=f.u0+(i-.5)*f.bw;K.paint(col);f.x(K,'white',u,(g-.62)/2+.1,0,.36,g-.72,.12);D.paint(col);f.bb(D,'white',u,.5,.1,.42,.6,.07,{b:.02});f.bb(D,'white',u,g-1.0,.1,.44,.2,.09,{b:.03});f.bb(D,'white',u,1.9,.12,.2,1.7,.025,{b:.012})}
  K.paint(col);f.x(K,'white',c,g-.56,0,w+.3,.74,.16);f.x(K,'white',c,g-.14,0,w+.5,.12,.38);K.paint(null);D.paint(null);f.cap(D,u0-.2,u1+.2,g-.08,0,.37,.12,b.seed%7,.6);
  const sw=Math.min(w-.6,8.4),p=f.P(c,g-.56,.165);printQuad(K,'s:'+b.sign,p[0],p[1],p[2],sw,sw*.061+.06,f.n2,{key:'printL'});
  for(let u=u0+.8;u<u1;u+=2.6){f.x(D,'brass',u,g-.24,.3,.03,.03,.22);f.bb(D,'brass',u,g-.27,.46,.34,.07,.1,{b:.02,skip:'Y'});f.x(D,'lamp',u,g-.31,.47,.26,.02,.06,'')}
  // awnings, loaded with snow
  if(V.var%2===0&&b.style!=='office'){const ac=[[0x7c2f2a,0xb9b2a0],[0x2f4a44,0xb9b2a0],[0x3a4a5c,0xb2b6b2]][b.seed%3];for(let i=0;i<=last;i++){if(R()<.3)continue;const u=bays[i],aw=f.bw-.45,y=g-1.0,n=6;for(let q=0;q<n;q++){F.paint(ac[q%2]);const a=u-aw/2+aw*q/n,e=a+aw/n,P=(uu,yy,o)=>f.P(uu,yy,o),nn=[f.nx*.35,.94,f.nz*.35];F.quad('white',P(a,y-.42,1.05),P(e,y-.42,1.05),P(e,y,.13),P(a,y,.13),nn,[0,0,1,0,1,1,0,1]);F.quad('white',P(a,y,.12),P(e,y,.12),P(e,y-.43,1.04),P(a,y-.43,1.04),nn.map(v=>-v),[0,0,1,0,1,1,0,1],[.5,.5,.8,.8]);F.quad('white',P(a,y-.62,1.05),P(e,y-.62,1.05),P(e,y-.42,1.05),P(a,y-.42,1.05),f.N,[0,0,1,0,1,1,0,1])}F.paint(null);
      const rows=[[],[],[]];for(let q=0;q<=6;q++){const uu=u-aw/2+.05+(aw-.1)*q/6,hh=.05+.05*Math.sin(uu*3+b.seed);rows[0].push(f.P(uu,y-.36,1.0));rows[1].push(f.P(uu,y-.2+hh,.62));rows[2].push(f.P(uu,y+.01+hh*.6,.14))}D.sheet('snowg',rows);for(const e of[-1,1])F.rod('iron',f.P(u+e*(aw/2-.03),y-.05,.13),f.P(u+e*(aw/2-.03),y-.45,1.03),.018,4)}}
  // hanging sign on an iron arm
  {const u=u1-.15,y=g+.75,o=.62;if(!f.hid(u,y,.7)){f.x(F,'iron',u,y+.48,0,.05,.05,1.1);D.rod('iron',f.P(u,y+.48,.95),f.P(u,y+.86,.05),.012,4);const p=f.P(u,y,o);F.bb('iron',p[0],y,p[2],.07,.86,.72,{yaw:f.yaw,b:.015});const rn=[f.nz,-f.nx];for(const e of[-1,1])printQuad(F,'h:'+b.sign,p[0]+rn[0]*e*.037,y,p[2]+rn[1]*e*.037,.64,.8,[rn[0]*e,rn[1]*e],{key:'printL',off:.004});for(const e of[-.22,.22]){const q=f.P(u,y+.43,o+e);D.box('iron',q[0],y+.455,q[2],.02,.06,.02)}}}
  // goods outside
  if(R()<.6&&b.style!=='office'){const u=bays[Math.max(0,i0-1)]+f.bw*.3;for(let k=0;k<3;k++){const p=f.P(u-k*.55,.15,.4);D.bb('woodL',p[0],.31,p[2],.5,.32,.42,{yaw:f.yaw+(k-1)*.05,b:.015});D.paint([0x8a4a2c,0x9a8a52,0x5a6a48][k]);D.blob('white',p[0],.44,p[2],.2,.1,.16,k+b.seed%9,6);D.paint(null)}}}
function marquee(V,f,b){const{K,D,S}=V,w=Math.min(f.len-4,16),y=S.g+.9,p=f.P(0,y,.30);f.bb(K,'jayD',0,y,0,w+.5,1.25,.28,{b:.05});printQuad(K,'s:'+b.sign,p[0],y,p[2],w,.98,f.n2,{key:'printL',off:0});const cw=8;f.x(K,'jayD',0,S.g-.62,0,cw,.34,2.6,'b');f.x(K,'brass',0,S.g-.62,2.6,cw,.1,.03);f.cap(D,-cw/2+.05,cw/2-.05,S.g-.45,0,2.55,.22,3);for(let q=-cw/2+.35;q<cw/2;q+=.55)for(const o of[.6,1.3,2])f.x(D,'lamp',q,S.g-.8,o,.12,.03,.12,'');for(let q=-w/2;q<=w/2;q+=.5)for(const e of[-1,1])f.bb(D,'lamp',q,y+e*.56,.27,.09,.09,.06,{b:.02})}
// ---------- estates: loggias, stair towers, laundry, dishes, painted gables ----------
function estate(V,f,bays,front,stairs){const{K,D,F,b,S,R,h}=V,wide=f.len>30,pc=PANELC[b.seed%PANELC.length];
  if(wide){for(let i=0;i<bays.length;i++){if(stairs.includes(i)||front&&stairs.some(s=>Math.abs(s-i)===1)||i%3===(front?0:1))continue;for(let fl=1;fl<V.floors;fl++){const y=V.fl(fl),u=bays[i],w=f.bw-.16,dp=1.15;if(f.hid(u,y+1))continue;f.x(K,'concrete',u,y+.02,0,w,.16,dp,'b');for(const e of[-1,1])f.x(K,'panel',u+e*(w/2-.05),y+V.fh/2,0,.1,V.fh,dp-.12,'btu');K.paint(R()<.12?0xa9acaa:pc);f.x(K,'white',u,y+.6,dp-.07,w-.08,.86,.05,'');K.paint(null);f.x(F,'iron',u,y+1.08,dp-.075,w-.08,.05,.06,'');f.cap(D,u-w/2+.05,u+w/2-.05,y+1.1,dp-.09,.09,.06,u+fl,.6);
        const r=R();if(r<.17){for(let q=0;q<4;q++){D.paint([0x8fa0ad,0xb8a08c,0x9c5a50,0xc9c6ba][R()*4|0]);const a=u-w/2+.4+q*.6,hh=.5+R()*.45,p=f.P(a,y+2.2-hh/2,dp-.35);D.box('white',p[0],p[1],p[2],.42,hh,.025,f.yaw,1)}D.paint(null);D.rod('iron',f.P(u-w/2,y+2.22,dp-.35),f.P(u+w/2,y+2.22,dp-.35),.008,3)}
        else if(r<.32)dish(D,f,u+(R()<.5?-1:1)*(w/2-.4),y+1.35,dp+.12);else if(r<.42)f.bb(D,'woodL',u-.5,y+.55,.2,.7,.9,.5,{});else if(r<.5)f.pane(u,y+1.88,w-.12,1.6,dp-.06,{...L0(V,R,.5),k:8,fc:0})}}
    for(const i of stairs){// stair tower: pale slab with a ladder of windows, half a floor out of step
      const u=bays[i],w=2.5,dp=.55,y0=3.0;f.x(K,'panel',u,(y0+h+1.1)/2,0,w,h+1.1-y0,dp,'b');for(let fl=1;fl<V.floors;fl++){const y=V.fl(fl)-.1;f.pane(u,y+.75,1.5,1.3,dp+.012,{lit:.55,hue:.15,seed:R(),k:4,fc:1});f.x(F,'concrete',u,y+.05,dp,1.7,.09,.08);K.paint(pc);f.x(K,'white',u,y+1.8,dp,1.5,.5,.02);K.paint(null)}f.cap(D,u-w/2,u+w/2,h+1.1,-.1,dp+.08,.14,u);printQuad(D,'n:'+(1+((V.no+i*2)%78)),...f.P(u+1.05,2.35,.02),.42,.42,f.n2);
      f.bb(D,'gmetal',u-1.0,1.55,0,.22,.4,.05,{b:.01});f.bb(D,'woodP',u+1.7,1.6,0,.9,.7,.05,{b:.02});printQuad(D,'p:5',...f.P(u+1.5,1.6,.055),.4,.55,f.n2);printQuad(D,'p:0',...f.P(u+1.92,1.6,.055),.3,.42,f.n2)}}
  else{// gable: painted band, block number, ladder to the roof
    [...String(V.no)].forEach((c,i,a)=>printQuad(K,'g:'+c,...f.P((i-(a.length-1)/2)*2.05,h-3.2,.05),2.05,3,f.n2));K.paint(pc);f.x(K,'white',-f.len/2+.55,h/2,0,.9,h,.05,'btu');K.paint(null);for(const e of[1.1,1.6])f.x(F,'iron',f.len/2-e,h/2+1,.25,.05,h-2,.05,'');for(let y=2.6;y<h;y+=.34)f.x(D,'iron',f.len/2-1.35,y,.26,.5,.03,.03,'btlr')}}
const norm3=a=>{const l=Math.hypot(...a);return a.map(v=>v/l)};
function dish(D,f,u,y,o){const p=f.P(u,y,o),a=norm3([f.nx*.8+.3*f.nz,.45,f.nz*.8-.3*f.nx]);D.cyl('white',p[0],p[1],p[2],.05,.34,.12,9,{axis:a});D.rod('iron',p,[p[0]+a[0]*.42,p[1]+a[1]*.42-.05,p[2]+a[2]*.42],.012,3);D.rod('iron',p,f.P(u,y-.25,o-.2),.02,4)}
// ---------- civic stone ----------
function civicFront(V,f,front){const{K,D,F,b,S,h}=V,P=G.phys;K.paint(TIN[b.style]);F.paint(TIN[b.style]);D.paint(TIN[b.style]);f.x(K,'stone',0,.35,-.02,f.len+.12,.7,.14,'bu');for(const y of[1.5,2.3,3.1,3.9,4.7])f.x(F,'marble',0,y,0,f.len,.05,.03);f.x(K,'marble',0,S.g+.05,0,f.len+.1,.34,.16);f.x(K,'marble',0,S.g+.27,0,f.len+.3,.12,.34);
  f.x(K,'marble',0,h-1.35,0,f.len+.1,.3,.14);f.x(K,'marble',0,h-.35,0,f.len+.3,.3,.4);f.x(K,'marble',0,h-.12,0,f.len+.7,.2,.7);for(let u=-f.len/2+.2;u<f.len/2;u+=.55)f.x(D,'marble',u,h-.62,0,.24,.24,.3,'bt');
  if(!front){for(let i=0;i<=f.bays;i++)f.x(K,'marble',clamp(f.u0+(i-.5)*f.bw,-f.len/2+.4,f.len/2-.4),(S.g+h-1.4)/2,0,.7,h-1.4-S.g,.14,'btu')}
  else{const n=Math.min(7,f.bays-(f.bays%2?0:1)),fw=n*f.bw,cu=f.bays%2?0:f.bw/2,o=1.55;for(let i=0;i<=n;i++){const u=(i-n/2)*f.bw+cu,[px,,pz]=f.P(u,0,o);K.bb('marble',px,.62,pz,1.24,.94,1.24,{yaw:f.yaw,b:.05});K.cyl('marble',px,1.08,pz,.58,.5,.16,12);const H=h-2.77;K.cyl('marble',px,1.2,pz,.47,.4,H,14,{cap:false});K.cyl('marble',px,1.2+H,pz,.42,.62,.26,14);P.box(px,1.6,pz,.5,1.6,.5)}
    const W=fw+1.4;f.x(K,'marble',cu,h-1.0,0,W,.7,2.35,'b');f.x(K,'marble',cu,h-.5,0,W+.4,.3,2.6,'b');pediment(K,f,cu,h-.3,W+.3,2.5,2.4,'marble');f.x(K,'stone',cu,.105,0,W+1.2,.21,2.9,'bu');const p=f.P(cu,h+.45,2.41);printQuad(K,'jay',p[0],h+.42,p[2],1.5,1.5,f.n2)}
  for(const k of[K,D,F])k.paint(null);f.cap(D,-f.len/2,f.len/2,S.g+.33,0,.33,.1,2,.8)}
// ---------- curtain wall towers ----------
function glassFace(V,f){const{K,D,b,S,R,h}=V,hq=b.style==='hq',front=f.n===V.front,ps=hq?.5:.34;for(let fl=0;fl<V.floors;fl++){const y0=V.fl(fl),y1=fl===V.floors-1?h-.5:V.fl(fl+1),drk=R()<.12;for(let i=0;i<f.bays;i++){const u=f.u0+i*f.bw;if(!fl&&front&&i===(f.bays>>1))continue;f.pane(u,(y0+y1)/2+(fl?0:.2),f.bw,y1-y0-(fl?0:.4),0,{lit:!fl?.75:drk?0:R()<ps?.4+R()*.6:0,hue:.55+R()*.45,seed:R(),k:3,fc:hq?6:1})}
    f.x(K,hq?'jayD':'trimD',0,y0+.02,0,f.len,hq?.5:.34,.09);if(!hq&&fl&&R()<.16){K.paint([0x7d8a92,0x8f6a52,0x6f7a70][b.seed%3]);const i=R()*(f.bays-3)|0;f.x(K,'white',f.u0+(i+1)*f.bw,(y0+y1)/2,0,f.bw*3,y1-y0-.36,.04);K.paint(null)}}
  f.x(K,'concrete',0,.2,0,f.len+.1,.4,.16,'bu');for(let i=0;i<=f.bays;i++){const u=clamp(f.u0+(i-.5)*f.bw,-f.len/2+.05,f.len/2-.05);if(!hq||i%3===0)f.x(K,hq?'jay':'steel',u,h/2,.02,hq?.42:.09,h,hq?.75:.2,'btu')}
  f.x(K,hq?'jay':'trimD',0,h-.25,0,f.len,.5,.2);
  if(front){const u=f.u0+(f.bays>>1)*f.bw,w=f.bw-.1;f.pane(u,1.5,w,2.6,0,{lit:.9,hue:.1,seed:R(),k:8,fc:1});f.pane(u,(2.8+S.g)/2,f.bw,S.g-2.8,0,{lit:.9,hue:.1,seed:R(),k:3,fc:1});const cw=f.bw*3.2,cd=hq?3.2:2.2;f.x(K,hq?'jayD':'gmetal',u,3.15,0,cw,.24,cd,'b');f.x(D,'lampW',u,3.01,cd*.4,cw*.7,.03,.14,'');f.cap(D,u-cw/2,u+cw/2,3.27,0,cd,.16,5);icicles(D,f,u-cw/2,u+cw/2,3.03,cd-.02,R,.35);for(const e of[-1,1]){const p=f.P(u+e*(cw/2-.18),0,cd-.2);K.cyl('steel',p[0],.15,p[2],.07,.07,2.9,8);G.phys.box(p[0],1.6,p[2],.08,1.5,.08)}
    if(b.shop){const sw=Math.min(f.len*.4,8),c=u>0?-f.len*.25:f.len*.25,p=f.P(c,S.g-.45,.3);f.bb(K,'jayD',c,S.g-.45,0,sw+.2,.62,.28,{b:.03});printQuad(K,'s:'+b.sign,p[0],S.g-.45,p[2],sw,.46,f.n2,{key:'printL',off:-.01})}
    if(b.special&&b.sign){const sw=Math.min(f.len-3,17),p=f.P(0,h-3,.4);f.bb(K,'jayD',0,h-3,.1,sw+.4,1.4,.28,{b:.05});printQuad(K,'s:'+b.sign,p[0],h-3,p[2],sw,1.1,f.n2,{key:'printL',off:0})}
    if(hq)for(const e of[-1,1]){const p=f.P(e*f.len*.3,S.g+3.4,.82);printQuad(K,'jay',p[0],p[1],p[2],5,5,f.n2,{key:'printL'})}}}
// ---------- J.A.Y. and laboratory ----------
function jayDress(V,f,front){const{K,D,b,S,h}=V;if(b.style==='jay'){for(let u=-f.len/2+3;u<f.len/2-1;u+=7)if(!f.hid(u,S.g)){f.x(D,'iron',u,S.g-.3,0,.06,.06,.5);f.bb(D,'jayD',u,S.g-.38,.4,.44,.26,.16,{b:.03,skip:''});f.x(D,'lampW',u,S.g-.38,.565,.36,.18,.01)}
    if(front){const y=Math.min(h-1.4,S.g+1.6),p=f.P(f.len*.32,y,.18);printQuad(K,'jay',p[0],y,p[2],2,2,f.n2,{key:'printL'});printQuad(D,'restricted',...f.P(-f.len/2+2.2,1.9,.17),1.5,.5,f.n2)}}
  else{f.x(K,'red',0,h-.9,0,f.len,.12,.03);if(front){const p=f.P(f.len*.3,h-2,.1);printQuad(K,'jay',p[0],Math.max(h-2.2,3),p[2],2,2,f.n2,{key:'printL'})}}
  for(const e of[-1,1]){const u=e*(f.len/2-.5);if(f.hid(u,h-1))continue;f.x(D,'iron',u,h-.9,0,.05,.05,.4);f.bb(D,'white',u,h-.98,.3,.14,.14,.34,{b:.02,skip:''})}}
// posters go on the piers between windows
function posters(V,f){const{D,R}=V,n=2+(R()*3|0);for(let i=0;i<n;i++){const k=R()*(f.bays-1)|0,u=f.u0+(k+.5)*f.bw;if(f.bays<2||f.hid(u,1.6))continue;const p=f.P(u+(R()-.5)*.3,1.65+R()*.1,.0);printQuad(D,'p:'+(R()*8|0),p[0],p[1],p[2],.52,.74,f.n2,{off:.006+i*.002})}}
// ---------- works, sheds, warehouses ----------
function indFace(V,f){const{b,S,R,h,K,D,F}=V,front=f.n===V.front,shed=b.style==='shed',brick=S.w!=='corr',doorsB=front?doorBays(b,f):[];let any=false;for(const u of[-f.len*.45,0,f.len*.45])if(!f.hid(u,h-1.2)||!f.hid(u,2))any=true;if(!any)return;const wh=Math.max(.9,Math.min(S.wh,h-5.4)),ops=[],up=[],hi=h>5.4;
  for(let i=0;i<f.bays;i++){const u=f.u0+i*f.bw;if(f.hid(u,2))continue;const isD=doorsB.includes(i);if(front&&i%2===0&&!isD)ops.push({u,w:Math.min(3.8,f.bw-1),y0:.15,y1:Math.min(3.9,h-1.6),rv:.3,gate:1});else if(isD)ops.push({u,w:1.2,y0:.15,y1:2.55,rv:.25,door:1});else if(brick&&h>7.6&&R()<.8)ops.push({u,w:S.ww,y0:1.5,y1:3.7,rv:S.rv,win:1,stain:1});if(hi)up.push({u,w:S.ww,y0:h-1-wh,y1:h-1,rv:S.rv,win:1,stain:1})}
  const split=hi?Math.max(4.0,h-1.35-wh):h,wk=S.w;for(const o of up)o.y0=Math.max(o.y0,split+.05);f.band(wk,0,split,ops);if(split<h)f.band(wk,split,h,up);
  for(const o of[...ops,...up]){const cy=(o.y0+o.y1)/2,oh=o.y1-o.y0;if(o.win){f.pane(o.u,cy,o.w,oh,-o.rv,{...L0(V,R,.3),k:4,fc:1});f.x(K,brick?'stoneP':'gmetal',o.u,o.y0-.05,-.02,o.w+.2,.1,.18);f.cap(D,o.u-o.w/2,o.u+o.w/2,o.y0,0,.15,.07,o.u,.5);if(brick)f.x(D,'stoneP',o.u,o.y1+.13,0,o.w+.3,.26,.05)}
    else if(o.door){f.x(K,'gmetal',o.u,cy,-.25,o.w,oh,.06);f.bb(D,'gmetal',o.u,1.3,-.19,.8,1.4,.02,{b:.01});f.x(D,'glassD',o.u,2.0,-.165,.4,.4,.02);f.bb(D,'iron',o.u+.42,1.15,-.19,.05,.25,.08);f.x(K,'gmetal',o.u,o.y1+.25,0,1.9,.1,1);f.cap(D,o.u-.9,o.u+.9,o.y1+.3,0,1,.14,2);wallLamp(D,f,o.u-1.1,2.6)}
    else if(o.gate){const gc=[0x6b7378,0x5a4a40,0x4d5f58,0x7a7468][(b.seed+(o.u|0)+40)%4],open=R()<.12;K.paint(gc);F.paint(gc);if(open){f.x(K,'dark',o.u,cy,-.34,o.w,oh,.04);f.x(K,'white',o.u,o.y1-.4,-.3,o.w,.8,.06)}else{f.x(K,'white',o.u,cy,-.3,o.w,oh,.06);for(let y=.4;y<o.y1-.1;y+=.3)f.x(F,'white',o.u,y,-.24,o.w,.2,.035)}K.paint(null);F.paint(null);f.x(K,'gmetal',o.u,o.y1+.24,0,o.w+.5,.48,.42);f.cap(D,o.u-o.w/2-.2,o.u+o.w/2+.2,o.y1+.48,0,.4,.1,o.u);for(const e of[-1,1]){const p=f.P(o.u+e*(o.w/2+.28),.15,.32);K.cyl('yellow',p[0],.15,p[2],.1,.1,1.05,8);K.box('dark',p[0],.8,p[2],.215,.16,.215);G.phys.box(p[0],.65,p[2],.1,.5,.1)}const p=f.P(o.u,o.y1-.65,-.2);if(!open)printQuad(D,'n:'+(1+((o.u+50)|0)%20),p[0],p[1],p[2],.6,.6,f.n2);wallLamp(D,f,o.u,o.y1+.75)}}
  K.paint(null);if(brick){for(let i=0;i<=f.bays;i++){const u=clamp(f.u0+(i-.5)*f.bw,-f.len/2+.3,f.len/2-.3);if(!f.hid(u,h-.5))f.x(K,wk,u,h/2-.2,0,.6,h-.4,.16,'btu')}f.x(K,'stoneP',0,h-.45,0,f.len+.1,.2,.2);f.x(K,wk,0,h-.2,0,f.len+.2,.3,.24)}else{f.x(K,'gmetal',0,h-.15,0,f.len+.2,.3,.16);for(let i=0;i<=f.bays;i++)f.x(D,'gmetal',clamp(f.u0+(i-.5)*f.bw,-f.len/2+.1,f.len/2-.1),h/2,0,.2,h,.05,'btu')}
  {let c=-f.len/2-.05;for(const o of ops)if(o.gate||o.door){const a=o.u-o.w/2;if(a-c>.05)f.x(K,'concrete',(a+c)/2,.45,-.02,a-c,.9,brick?.2:.1,'bu');c=o.u+o.w/2}if(f.len/2+.05-c>.05)f.x(K,'concrete',(c+f.len/2+.05)/2,.45,-.02,f.len/2+.05-c,.9,brick?.2:.1,'bu')}
  // pipe runs, vents
  if(!shed&&b.seed%4&&f.len>12&&h>7.6){const y=4.05,a=-f.len/2+.6,e=f.len/2-.6;if(!f.hid(0,y)&&split>4.0||h>8){for(const[k,r,dy]of[['zinc',.13,0],['red',.08,.28]])F.rod(k,f.P(a,y+dy,.42),f.P(e,y+dy,.42),r,7);for(let u=a;u<=e;u+=3)f.x(D,'iron',u,y-.16,0,.08,.06,.6);const p=f.P(e-.1,.2,.42);F.cyl('zinc',p[0],.2,p[2],.13,.13,y-.2,8,{cap:false})}}
  if(b.seed%2){const u=f.len/2-1.6,y=h-1.7;if(!f.hid(u,y)&&!up.some(o=>Math.abs(o.u-u)<o.w/2+.6)){f.bb(F,'zinc',u,y,0,1,.8,.5,{b:.04});for(let q=0;q<5;q++)f.x(D,'iron',u,y-.28+q*.14,.5,.86,.04,.03);f.cap(D,u-.5,u+.5,y+.4,0,.5,.12,u)}}}
// ---------- roofs ----------
function roof(V,x,z,w,d){const{b,S,R,h,K,D,F}=V;
  if(S.r==='flat'){const t=S.t==='marble'?'marble':'stoneP',hq=b.style==='hq',ph=S.ind?.5:.8;
    // deck of deep snow with a soft swell, parapet with coping and a rounded load
    const nx=Math.max(2,Math.min(8,Math.round(w/6))),nz=Math.max(2,Math.min(8,Math.round(d/6))),rows=[];for(let j=0;j<=nz;j++){const l=[];for(let i=0;i<=nx;i++){const X=x-w/2+.2+(w-.4)*i/nx,Z=z+d/2-.2-(d-.4)*j/nz;l.push([X,h+.04+.03*noise2(X*.23,Z*.23)+(i===0||j===0||i===nx||j===nz?.25:0),Z])}rows.push(l)}K.sheet('snowg',rows);
    const wall=S.curtain?'trimD':S.w==='panel'?'concrete':S.w;K.paint(wall==='marble'?TIN[b.style]:V.wash);for(const[a,c,l,yw]of[[0,d/2-.13,w,0],[0,-d/2+.13,w,0],[w/2-.13,0,d-.52,1],[-w/2+.13,0,d-.52,1]])K.box(wall,x+a,h+ph/2,z+c,yw?.26:l,ph,yw?l:.26,0,3,'ut');K.paint(null);
    for(const[ax,az,bx,bz,n]of[[-w/2,d/2,w/2,d/2,[0,1]],[w/2,-d/2,-w/2,-d/2,[0,-1]],[w/2,d/2,w/2,-d/2,[1,0]],[-w/2,-d/2,-w/2,d/2,[-1,0]]]){const X=x+(ax+bx)/2,Z=z+(az+bz)/2,l=Math.hypot(ax-bx,az-bz);K.box(t,X-n[0]*.13,h+ph+.05,Z-n[1]*.13,n[0]?.38:l+.12,.1,n[0]?l-.64:.38,0,3,'u');F.cap([x+ax-n[0]*.32,h+ph+.1,z+az-n[1]*.32],[x+bx-n[0]*.32,h+ph+.1,z+bz-n[1]*.32],n,.36,.16,b.seed%13,.04,1.3)}
    if(b.seed%2)PERCH.push({x:x+w/2-.2,y:h+ph+.22,z:z+(R()-.5)*d*.7});
    if(hq){K.box('jay',x,h+2.4,z,w*.62,4.8,d*.62);for(let q=0;q<12;q++)K.box('trimD',x-w*.28+q*w*.051,h+2.6,z+d*.31+.03,.2,3.6,.1);K.box('jayD',x,h+5,z,w*.66,.4,d*.66);K.cyl('gmetal',x,h+5,z,.4,.12,18,8);for(const q of[3,7,11])K.box('gmetal',x,h+5+q,z,2.2-q*.12,.08,.08);K.box('redL',x,h+23,z,.4,.4,.4);return}
    if(S.ind&&w*d>500&&b.style!=='garage'){const long=w>=d,L=long?w:d,W=long?d:w,n=Math.max(3,Math.round(L/6)),hh=2.1,W2=W/2-.5,y0=h+.05;// sawtooth lights
      for(let i=0;i<n;i++){const u0=-L/2+.4+i*(L-.8)/n,u1=u0+(L-.8)/n,P=(u,y,t)=>long?[x+u,y,z+t]:[x+t,y,z-u],l=Math.hypot(hh,u1-u0),N=long?[-hh/l,(u1-u0)/l,0]:[0,(u1-u0)/l,hh/l];K.quad('roof',P(u0,y0,W2),P(u1,y0+hh,W2),P(u1,y0+hh,-W2),P(u0,y0,-W2),N,[0,0,2,0,2,W/3,0,W/3]);const G2=Object.create(Face.prototype),c0=P(u1,0,0);Object.assign(G2,{K,nx:long?1:0,nz:long?0:-1,ox:c0[0],oz:c0[2]});const np=Math.max(2,Math.round(W/5));for(let k=0;k<np;k++)G2.pane(-W2+(k+.5)*2*W2/np,y0+hh/2+.1,2*W2/np-.1,hh-.45,.06,{lit:R()<.4?.7:0,hue:.8,seed:R(),k:4,fc:1});K.box('trimD',c0[0],y0+hh/2,c0[2],long?.1:W-1,hh,long?W-1:.1,0,3,'tu');
        for(const e of[-1,1]){const a=P(u0,y0,e*W2),c=P(u1,y0,e*W2),t2=P(u1,y0+hh,e*W2),nn=long?[0,0,e]:[e,0,0];e>0?K.tri(S.w,a,c,t2,nn):K.tri(S.w,c,a,t2,nn)}const a=P(u1-.05,y0+hh,W2),c=P(u1-.05,y0+hh,-W2);F.cap(a,c,long?[1,0]:[0,-1],.14,.14,i,.05,1.2)}return}
    const n=1+Math.floor(w*d/240);for(let i=0;i<n;i++){const px=x+(R()-.5)*(w-7),pz=z+(R()-.5)*(d-7),k=R(),y=h+.05;if(k<.3){F.bb('zinc',px,y+.75,pz,2.4,1.3,1.6,{b:.05});for(const e of[-.6,.6]){F.cyl('iron',px+e,y+1.4,pz,.5,.5,.12,10);D.cyl('trimD',px+e,y+1.52,pz,.44,.44,.02,10)}for(let q=0;q<4;q++)D.box('trimD',px+1.21,y+.35+q*.24,pz,.03,.1,1.3);D.blob('snowg',px,y+1.38,pz,1.1,.16,.25,i,8)}
      else if(k<.5){for(let q=0;q<3;q++){const X=px+q*.8;F.cyl('zinc',X,y-.2,pz,.18,.18,1.1+q*.2,7);F.cyl('zinc',X,y+.95+q*.2,pz,.32,.05,.26,7)}if(R()<.15)(G.smoke??=[]).push({x:px,y:y+1.4,z:pz})}
      else if(k<.72){K.box(S.curtain?'concrete':S.w,px,y+1.2,pz,3,2.6,3.4);K.box('stoneP',px,y+2.56,pz,3.3,.12,3.7);F.blob('snowg',px,y+2.6,pz,1.6,.26,1.8,i,9);K.box('gmetal',px,y+1.0,pz+1.72,.95,2.0,.05)}
      else if(k<.86){F.cyl('iron',px,y-.2,pz,.05,.03,5,5);for(let q=0;q<5;q++)D.box('iron',px,y+2.6+q*.42,pz,1.5-q*.16,.03,.03,.5);D.rod('iron',[px,y+4,pz],[px+2,y,pz+1.4],.008,3);D.rod('iron',[px,y+4,pz],[px-2,y,pz+1.2],.008,3)}
      else{F.box('zinc',px,y+.45,pz,.6,.5,Math.min(9,d*.5));for(let q=-1;q<=1;q++)F.box('zinc',px,y+.1,pz+q*2.4,.7,.5,.12)}}
    return}
  // ---- pitched and mansard roofs in slate, loaded with snow ----
  const long=w>=d,L=long?w:d,Dp=long?d:w,man=S.r==='mansard',rh=man?3.1:Math.min(Dp*.34,6),o=.5,run=man?Dp*.17:Dp/2,T=(u,y,t)=>long?[x+u,y,z+t]:[x+t,y,z-u],shed=b.style==='shed',rk=shed?'corr':'roof',nS=Math.max(3,Math.min(24,Math.round(L/1.6)));
  for(const sg of[1,-1]){const e=Dp/2+o,ev=h+.02-(man?0:o*rh/run),ti=Dp/2-run,U=(L/2+.12)*sg,sl=Math.hypot(rh,run+o)/3,dy=h+rh-ev,dt=e-ti,nl=Math.hypot(dy,dt),N=long?[0,dt/nl,sg*dy/nl]:[sg*dy/nl,dt/nl,0],out=long?[0,0,sg]:[sg,0,0];K.quad(rk,T(-U,ev,e*sg),T(U,ev,e*sg),T(U,h+rh,ti*sg),T(-U,h+rh,ti*sg),N,[0,0,L/3,0,L/3,sl,0,sl]);
    // eave fascia, soffit, gutter, snow sliding over the edge, icicles
    const f={ox:x,oz:z+sg,P:(u,y,q)=>T(u,y,(e+q)*sg)};K.quad('trimD',T(-U,ev-.16,e*sg),T(U,ev-.16,e*sg),T(U,ev,e*sg),T(-U,ev,e*sg),out,[0,0,1,0,1,.1,0,.1]);K.quad(S.t,T(U,ev-.16,e*sg),T(-U,ev-.16,e*sg),T(-U,ev-.16,(Dp/2-.1)*sg),T(U,ev-.16,(Dp/2-.1)*sg),[0,-1,0],[0,0,1,0,1,.1,0,.1],[.6,.6,.45,.45]);F.rod('zinc',T(-L/2,ev-.04,(e+.06)*sg),T(L/2,ev-.04,(e+.06)*sg),.075,6);
    const rows=[[],[],[],[],[]];for(let i=0;i<=nS;i++){const u=(-(L/2+.1)+(L+.2)*i/nS)*sg,nn=noise2(u*.45+b.seed%50,sg*3+x*.1),bare=man?.42+.4*nn:-.03-.05*nn,th=.2+.12*noise2(u*.8,sg+b.seed%9),lift=(t,k)=>{const q=T(u,lerp(ev,h+rh,t)+N[1]*k,lerp(e,ti,t)*sg);q[0]+=N[0]*k;q[2]+=N[2]*k;return q};rows[0].push(lift(bare,.004));rows[1].push(lift(bare+.004,th*.6));rows[2].push(lift(bare+.05,th));rows[3].push(lift((bare+1)/2,th*1.1));rows[4].push(lift(1.01,th*.9))}K.sheet('snowg',rows,{ao:r=>r?1:.7});icicles(D,f,-L/2,L/2,ev-.14,0,R,man?.4:.55,man?.35:.5);
    // gable ends
    const en=long?[sg,0,0]:[0,0,-sg],P2=(t,y)=>T(L/2*sg,y,t*sg),sw=S.w;K.paint(V.wash);K.quad(sw,P2(Dp/2,h),P2(-Dp/2,h),P2(-ti,h+rh),P2(ti,h+rh),en,[Dp/3,h/3,0,h/3,run/3,(h+rh)/3,(Dp-run)/3,(h+rh)/3]);K.paint(null);
    if(!man&&!shed&&rh>2.6){const G2=Object.create(Face.prototype),c0=T((L/2)*sg,0,0);Object.assign(G2,{K,D,F,nx:en[0],nz:en[2],ox:c0[0],oz:c0[2],yaw:Math.atan2(en[0],en[2]),n2:[en[0],en[2]],N:en,b});if(!covered(b,c0[0]+en[0]*.5,c0[2]+en[2]*.5,h+1.2)){const yw=h+rh*.36;G2.pane(0,yw,.95,1.25,.03,{...L0(V,R),k:7,fc:S.fc});G2.x(K,S.t,0,yw-.7,0,1.3,.12,.16);for(const e2 of[-1,1])G2.x(D,S.t,e2*.56,yw,0,.14,1.4,.05);G2.x(D,S.t,0,yw+.72,0,1.3,.16,.06)}}}
  if(man){const a=Dp/2-run,rows=[],nT=Math.max(3,Math.round(L/3));for(const t of[1,.6,0,-.6,-1]){const l=[];for(let i=0;i<=nT;i++)l.push(T(-L/2-.12+(L+.24)*i/nT,h+rh+.2+(1-t*t)*.55+.1*noise2(i*.7,t*3+b.seed%9),t*a));rows.push(l)}K.sheet('snowg',rows);for(const sg of[1,-1])K.box('trimD',...T(0,h+rh+.02,a*sg),long?L+.3:.24,.16,long?.24:L+.3);
    const n=Math.floor(L/3.4);for(let i=0;i<n;i++)for(const sg of[1,-1])dormer(V,T,(i-(n-1)/2)*(L/n),sg,Dp,run,long)}
  else{F.box(shed?'gmetal':'trimD',...T(0,h+rh+.12,0),long?L+.3:.4,.2,long?.4:L+.3);const rows=[[],[],[]];for(let i=0;i<=nS;i++){const u=-L/2-.1+(L+.2)*i/nS;rows[0].push(T(u,h+rh+.1,.5));rows[1].push(T(u,h+rh+.38+.08*noise2(u,1),0));rows[2].push(T(u,h+rh+.1,-.5))}K.sheet('snowg',rows);if(b.seed%3===0){const[X,Y,Z]=rows[1][nS>>1];PERCH.push({x:X,y:Y,z:Z})}}
  if(shed){const n=Math.max(1,Math.round(L/9));for(let i=0;i<n;i++){const p=T((i-(n-1)/2)*L/n,h+rh+.7,0);F.cyl('zinc',p[0],p[1]-.5,p[2],.36,.36,.9,10);F.cyl('zinc',p[0],p[1]+.45,p[2],.62,.08,.4,10)}return}
  // chimneys with pots, an old aerial
  const n=2+(R()*2|0);for(let i=0;i<n;i++){const u=(i-(n-1)/2)*L/n+(R()-.5)*2,sd=man?R()<.5?1:-1:(R()-.5)*.8,t=sd*(man?Dp/2-run-.4:Dp*.22),yb=man?h+rh:h+rh*(1-Math.abs(t)/(Dp/2)),p=T(u,yb,t);K.box('brick',p[0],yb+.55,p[2],long?1.5:.75,3,long?.75:1.5);K.box('stoneP',p[0],yb+2.1,p[2],long?1.7:.95,.14,long?.95:1.7);for(const e of[-.45,0,.45])F.cyl('orange',p[0]+(long?e:0),yb+2.15,p[2]+(long?0:e),.13,.1,.42,7);F.blob('snowg',p[0],yb+2.16,p[2],long?.8:.42,.12,long?.42:.8,i,7);if(R()<.05)(G.smoke??=[]).push({x:p[0],y:yb+2.7,z:p[2]});if(i===0){D.rod('iron',[p[0],yb+1.8,p[2]],[p[0],yb+4.3,p[2]],.02,4);for(let q=0;q<4;q++)D.box('iron',p[0],yb+3.1+q*.3,p[2],long?.03:.9-q*.13,.02,long?.9-q*.13:.03)}else if(b.seed%4===0&&i===1)PERCH.push({x:p[0]+(long?.45:0),y:yb+2.57,z:p[2]+(long?0:.45)})}}
function dormer(V,T,u,sg,Dp,run,long){const{K,D,F,S,R,h,b}=V,w=1.35,hh=1.75,y0=h+.45,front=Dp/2+.02,back=Dp/2-run*.8,nx=long?0:sg,nz=long?sg:0,p=T(u,0,front*sg),f=Object.create(Face.prototype);Object.assign(f,{K,D,F,b,nx,nz,ox:p[0],oz:p[2],yaw:Math.atan2(nx,nz),n2:[nx,nz],N:[nx,0,nz]});const dp=front-back;
  f.x(K,'trim',0,y0+hh/2,-dp,w,hh,dp-.06,'bu');f.pane(0,y0+hh/2,w-.34,hh-.4,0,{...L0(V,R,.4),k:0,fc:S.fc});for(const e of[-1,1])f.x(F,'trim',e*(w/2-.07),y0+hh/2,-.06,.16,hh,.1);f.x(F,'trim',0,y0+.05,-.06,w+.1,.12,.18);f.x(F,'trim',0,y0+hh-.09,-.06,w+.1,.2,.12);
  const r=.55,P=(a,y,o)=>f.P(a,y,o);for(const e of[-1,1]){const n=norm3([e*r*f.nz,w/2+.15,-e*r*f.nx]),A=P(e*(w/2+.15),y0+hh,.18),B=P(0,y0+hh+r,.18),C=P(0,y0+hh+r,-dp-.4),E=P(e*(w/2+.15),y0+hh,-dp-.1);e>0?K.quad('roof',A,E,C,B,n,[0,0,1,0,1,.3,0,.3]):K.quad('roof',E,A,B,C,n,[0,0,1,0,1,.3,0,.3])}K.quad('trim',P(-w/2-.1,y0+hh,.1),P(w/2+.1,y0+hh,.1),P(0,y0+hh+r,.1),P(0,y0+hh+r,.1),f.N,[0,0,1,0,.5,.3,.5,.3]);
  const rows=[];for(const o of[.22,-.3,-dp*.6,-dp-.2])rows.push([[-(w/2+.16),.02],[-(w/4+.06),r*.55+.12],[0,r+.17],[w/4+.06,r*.55+.12],[w/2+.16,.02]].map(([a,y])=>P(a,y0+hh+y,o)));F.sheet('snowg',rows);f.cap(D,-w/2,w/2,y0+.11,-.05,.17,.07,u,.4)}
