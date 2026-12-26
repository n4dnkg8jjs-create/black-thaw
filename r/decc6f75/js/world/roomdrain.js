// The storm drain seen from inside: a brick vault on walls of cast concrete, a sunk channel with ledges on both sides, the barred mouth
// at the sea end and an iron ladder below the hatch at the other. Drawn over the same cells as before: colliders and walkable grid are not made here.
import {P} from './roomprops.js';
const PI=Math.PI,H=PI/2,SP=1.58,clamp=(v,a,b)=>v<a?a:v>b?b:v,hash=(a,b)=>{const s=Math.sin(a*127.1+b*311.7)*43758.5453;return s-Math.floor(s)};
const mix=(a,b,t)=>[0,1,2].map(i=>a[i]+(b[i]-a[i])*t);
// slow stains: 0..1, the same for neighbours, so that no seam shows
const stain=(a,b)=>{const i=Math.floor(a),j=Math.floor(b),u=a-i,v=b-j,s=u*u*(3-2*u),t=v*v*(3-2*v);return(hash(i,j)*(1-s)+hash(i+1,j)*s)*(1-t)+(hash(i,j+1)*(1-s)+hash(i+1,j+1)*s)*t};
export function stormDrain(k,{at,open,W,D,h,runs}){Object.assign(root,k.F);
  const start=(()=>{for(let j=0;j<D;j++)for(let i=0;i<W;i++)if(at(i,j)==='@')return[i,j];return null})(),mouth=start&&!open(start[0]-1,start[1])?[start[0]-1,start[1]]:null;
  const room=(i,j)=>open(i,j)||mouth&&i===mouth[0]&&j===mouth[1],RISE=h-SP;
  // distance to the nearest wall (1 and more = the crown), and the vault above it
  const dist=(x,z)=>{const ci=clamp(Math.floor(x/2),0,W-1),cj=clamp(Math.floor(z/2),0,D-1);let d=1;for(let j=cj-1;j<=cj+1;j++)for(let i=ci-1;i<=ci+1;i++){if(room(i,j))continue;const dx=Math.max(i*2-x,0,x-i*2-2),dz=Math.max(j*2-z,0,z-j*2-2);d=Math.min(d,Math.hypot(dx,dz))}return d};
  const top=d=>SP+RISE*Math.sqrt(Math.max(0,1-(1-d)*(1-d))),Y=(x,z)=>top(dist(x,z)),e=.012;
  const nrm=(x,z)=>{const d=dist(x,z);if(d>=.995)return[0,-1,0];const gx=(dist(x+e,z)-dist(x-e,z))/(2*e),gz=(dist(x,z+e)-dist(x,z-e))/(2*e),g=Math.hypot(gx,gz)||1,s=RISE*(1-d)/Math.max(.05,Math.sqrt(Math.max(0,1-(1-d)*(1-d)))),l=Math.hypot(1,s);return[gx/g*s/l,-1/l,gz/g*s/l]};
  const arc=(()=>{const a=[0];for(let q=1;q<=40;q++)a.push(a[q-1]+Math.hypot(1/40,top(q/40)-top((q-1)/40)));return d=>{const q=clamp(d,0,1)*40,i=Math.min(39,q|0);return a[i]+(a[i+1]-a[i])*(q-i)}})();
  // a panel with its own colour (and, where the vault is round, its own direction) at each corner
  const panel=(key,pts,n,uv,col,round)=>{const B=k._('S'+key),i0=B.p.length/3;k.surf(key,pts.map(p=>k.P(...p)),k.N(...n),uv,1);for(let q=i0;q<i0+4;q++){const x=B.p[q*3]-k.F.x,y=B.p[q*3+1]-k.F.y,z=B.p[q*3+2]-k.F.z,c=col(x,y,z);for(let a=0;a<3;a++)B.c[q*3+a]*=c[a];if(round){const m=round(x,z);for(let a=0;a<3;a++)B.n[q*3+a]=m[a]}}};
  const LINE=[0,.05,.18,.42,.70,1,1.30,1.58,1.82,1.95,2];
  const brick=(x,y,z)=>{const s=stain(x*.7+3,z*.7+y),lime=stain(x*1.9+20,z*1.9+7)>.74?.35:0,low=clamp((y-SP)/.35,0,1);return mix(mix([.66,.74,.68],[1.18,1.26,1.28],.35+.65*low*s),[1.7,1.86,1.92],lime*(1-low*.5))};
  // ---- the vault
  for(let j=0;j<D;j++)for(let i=0;i<W;i++){if(!open(i,j))continue;const x0=i*2,z0=j*2,r=(a,b)=>room(i+a,j+b),same=(...q)=>q.every(v=>v===q[0]);
    const ax=r(-1,0)&&r(1,0)&&same(r(-1,-1),r(0,-1),r(1,-1))&&same(r(-1,1),r(0,1),r(1,1)),az=!ax&&r(0,-1)&&r(0,1)&&same(r(-1,-1),r(-1,0),r(-1,1))&&same(r(1,-1),r(1,0),r(1,1)),U=ax?[0,1,2]:LINE,V=az?[0,1,2]:LINE;
    for(let b=0;b<V.length-1;b++)for(let a=0;a<U.length-1;a++){const q=[[U[a],V[b]],[U[a+1],V[b]],[U[a+1],V[b+1]],[U[a],V[b+1]]].map(([u,v])=>[x0+u,z0+v]),cx=(q[0][0]+q[2][0])/2,cz=(q[0][1]+q[2][1])/2,n=nrm(cx,cz),flat=q.every(p=>dist(...p)>.995),uv=q.flatMap(p=>flat?[p[0],p[1]]:Math.abs(n[0])>Math.abs(n[2])?[p[1],SP+arc(dist(...p))]:[p[0],SP+arc(dist(...p))]);
      panel('brickD',q.map(p=>[p[0],Y(...p),p[1]]),n,uv,brick,nrm)}}
  // ---- the walls: slime, a green belt, the pale line of the last flood, grey concrete with the marks of the boards
  const ROW=[-.2,.09,.30,.56,.66,1.12,SP],conc=(x,y,z)=>{const s=stain(x*1.3+z*1.3,y*.8+4),run=stain((x+z)*4.2,1)>.68?.72:1,t=y<.1?[.26,.32,.25]:y<.31?[.40,.56,.36]:y<.57?[.62,.72,.56]:y<.67?[1.16,1.14,1.04]:[1.0,1.02,.98];return t.map(v=>v*(.72+.45*s)*(y>.6?run:1))};
  for(const r of runs)k.at(r.f[0],r.f[1],r.f[2],()=>{const n=k.N(0,0,1),m=Math.max(1,Math.round(r.l/.67)),w=(u)=>{const p=k.P(u,0,0);return[p[0]+k.W/2,p[2]+k.D/2]};
    const [ax,az]=w(r.l/2);if(mouth&&Math.abs(ax-(mouth[0]*2+2))<.05&&Math.abs(az-(mouth[1]*2+1))<.05){r.mouth=1;return}
    const F=k.F;for(let a=0;a<m;a++){const u0=r.l*a/m,u1=r.l*(a+1)/m;for(let b=0;b<ROW.length-1;b++){const y0=ROW[b],y1=ROW[b+1],q=[[u0,y0],[u1,y0],[u1,y1],[u0,y1]].map(([u,y])=>{const p=w(u);return[p[0],y,p[1]]});k.F=root;panel('concrete',q,n,[u0,y0,u1,y0,u1,y1,u0,y1],conc);k.F=F}}
    // the course the vault stands on, and the joints of the casting
    for(let a=0;a<Math.round(r.l/2);a++){const u=a*2+1;k.b('concrete',u,SP-.05,.018,1.985,.085,.05,{r:.012,occ:0,j:.18,t:.62});if(hash(r.f[0]+u,r.f[1])>.35)k.b('black',u+.99,.02,.001,.012,SP-.08,.004,{r:0,occ:0,t:.6})}
    if(r.l>=5&&(r.sd==='s'||r.sd==='e'))pipe(k,r.l)});
  // ---- the floor: ledges, and the channel that joins from cell to cell
  const block=(i,j,s)=>open(i,j-1)&&open(i+s,j)&&open(i+s,j-1),ch=(i,j)=>room(i,j)&&!block(i,j,1)&&!block(i,j,-1),wet=(x,y,z)=>{const s=stain(x*1.1,z*1.1),g=stain(x*2.7+9,z*2.7);return mix([.74,.80,.74],[1.22,1.24,1.18],s).map((v,i)=>v*(g>.62&&i===1?1.1:g>.62?.88:1))},A=.70,B=1.30;
  for(let j=0;j<D;j++)for(let i=0;i<W;i++){if(!open(i,j))continue;const x=i*2,z=j*2,fl=(a,b,c,d,y=0,col=wet)=>panel(y?'concrete':'screedD',[[x+a,y,z+d],[x+b,y,z+d],[x+b,y,z+c],[x+a,y,z+c]],[0,1,0],[x+a,-z-d,x+b,-z-d,x+b,-z-c,x+a,-z-c],col);
    if(!ch(i,j)){for(const a of[0,1])for(const b of[0,1])fl(a,a+1,b,b+1);continue}
    const L=[0,A,B,2],arm=(a,b)=>a===1&&b===1||a===0&&b===1&&ch(i-1,j)||a===2&&b===1&&ch(i+1,j)||b===0&&a===1&&ch(i,j-1)||b===2&&a===1&&ch(i,j+1),dark=()=>[.26,.32,.28];
    for(let b=0;b<3;b++)for(let a=0;a<3;a++){const a0=L[a],a1=L[a+1],b0=L[b],b1=L[b+1];if(!arm(a,b)){fl(a0,a1,b0,b1);continue}
      fl(a0,a1,b0,b1,-.17,dark);k.b([0x1d2b2b,'ceramic'],x+(a0+a1)/2,-.066,z+(b0+b1)/2,a1-a0,.012,b1-b0,{r:0,occ:0});
      const side=(da,db,p,q,n)=>{const out=a+da<0||a+da>2||b+db<0||b+db>2;if(out||arm(a+da,b+db))return;panel('concrete',[[x+p[0],-.17,z+p[1]],[x+q[0],-.17,z+q[1]],[x+q[0],0,z+q[1]],[x+p[0],0,z+p[1]]],n,[0,0,1,0,1,.17,0,.17],()=>[.36,.46,.36]);k.b('concrete',x+(p[0]+q[0])/2+n[0]*-.03,-.02,z+(p[1]+q[1])/2+n[2]*-.03,Math.abs(q[0]-p[0])||.07,.028,Math.abs(q[1]-p[1])||.07,{r:.008,occ:0,t:.50,j:.12})};
      side(-1,0,[a0,b0],[a0,b1],[1,0,0]);side(1,0,[a1,b0],[a1,b1],[-1,0,0]);side(0,-1,[a0,b0],[a1,b0],[0,0,1]);side(0,1,[a0,b1],[a1,b1],[0,0,-1])}}
  // ---- lamps in cages on an iron conduit along the crown; some have been dead for years
  let n=0,g=0;for(let j=0;j<D;j++)for(let i=0;i<W;i++){if(!open(i,j))continue;const x=i*2+1,z=j*2+1,c=at(i,j),E=open(i+1,j),S=open(i,j+1),turn=(open(i-1,j)||E)&&(open(i,j-1)||S);n++;
    if(ch(i,j)){if(E&&ch(i+1,j))k.tube('iron',[[x,h-.045,z+.09],[x+2,h-.045,z+.09]],.016,{seg:6,occ:0});if(S&&ch(i,j+1))k.tube('iron',[[x+.09,h-.045,z],[x+.09,h-.045,z+2]],.016,{seg:6,occ:0});k.b('iron',x+.09,h-.09,z+.09,.11,.07,.11,{r:.012,occ:0})}
    if(c==='L')cage(k,x,h-.06,z,1,n%2===0);else if(n%5===2&&!turn&&ch(i,j))cage(k,x,h-.06,z,n%10===2?0:1,0);
    // a grating of the street above: bars against a grey sky, icicles, a heap of snow that fell through
    else if((turn&&g<4&&n%2||c==='a')){g++;k.b([0x9fb0bc,'glow'],x,h+.03,z,.80,.006,.80,{r:0,occ:0,glow:.8});for(const s of[-1,1]){k.b('rust',x+s*.43,h-.13,z,.07,.17,.93,{r:.01,occ:0});k.b('rust',x,h-.13,z+s*.43,.80,.17,.07,{r:.01,occ:0})}for(let q=0;q<8;q++)k.b('iron',x-.35+q*.10,h-.05,z,.026,.05,.80,{r:.004,occ:0});for(let q=0;q<9;q++)icicle(k,x-.40+.1*q,h-.12,z+(q%2?.40:-.40),.05+.16*hash(q,n));
      k.lamp(x,h-.25,z,0xa8c0d2,2.8,{r:7,live:2.8});heap(k,x+(open(i+1,j)?-.55:.55),z+(open(i,j+1)?-.6:.6),.34,n)}}
  if(mouth)seaEnd(k,mouth[0]*2+2,mouth[1]*2+1,Y,conc,panel);
  // ---- the far end: the ladder to the hatch behind the fish market
  let last=null;for(let j=0;j<D;j++)for(let i=0;i<W;i++)if(at(i,j)==='b')last=[i,j];if(last){while(open(last[0],last[1]+1))last[1]++;ladder(k,last[0]*2+.9,last[1]*2+2)}
  things(k,at,open,W,D,ch)}
const root={};
function icicle(k,x,y,z,l){k.lathe('ice',x,y-l,z,[[0,0],[.004,.12*l],[.010,.55*l],[.017,l],[0,l]],{seg:6,occ:0})}
function heap(k,x,z,r,s){for(let i=0;i<6;i++){const a=i*1.05+s,d=i?r*(.45+.35*hash(i,s)):0,q=i?.45+.35*hash(s,i):1,h=r*.34*q;k.pad([0xa9b4ba,'stone'],x+Math.sin(a)*d,-h*.55,z+Math.cos(a)*d*.8,r*1.7*q,h*1.5,r*1.5*q,{e:1,ev:1,nu:10,nv:5,ry:a})}}
function cage(k,x,y,z,on,flick){k.b('iron',x,y-.07,z,.15,.07,.15,{r:.015,occ:0});k.lathe(on?[0xffe0b0,'glow']:[0x7f8a86,'ceramic'],x,y-.25,z,[[0,0],[.030,.012],[.048,.05],[.050,.13],[.042,.18],[0,.18]],{seg:12,glow:on?1.9:0,occ:0});for(let q=0;q<6;q++){const a=q*PI/3,c=Math.cos(a),s=Math.sin(a);k.tube('iron',[[x+c*.062,y-.07,z+s*.062],[x+c*.068,y-.20,z+s*.068],[x+c*.03,y-.275,z+s*.03]],.0045,{seg:4,occ:0})}for(const v of[.12,.20])k.lathe('iron',x,y-v,z,[[.070,0],[.074,.004],[.070,.008],[.066,.004],[.070,0]],{seg:14,occ:0});if(on)k.lamp(x,y-.32,z,0xffdcae,3.0,{r:9.5,live:3.6,flick:!!flick})}
function pipe(k,l){const y=1.30,z=.125,r=.062,e=.16;k.tube('rust',[[e,y,z],[l-e,y,z]],r,{seg:10});for(const u of[e,l-e]){k.ball('rust',u,y,z,r*1.06,r*1.06,r*1.06,{seg:10,seg2:7,occ:0});k.cyl('rust',u,y,z*.5,r,r,z,{rx:H,seg:10,occ:0});k.cyl('rust',u,y,.018,r*1.5,r*1.5,.03,{rx:H,seg:12,occ:0})}
  for(let u=1;u<l-.4;u+=2){k.cyl('rust',u,y,z,r*1.42,r*1.42,.07,{rz:H,seg:12,occ:0});k.b('iron',u+.7,y-.09,z*.5,.045,.02,z+.05,{r:.003,occ:0});k.tube('iron',[[u+.7,y-.085,.01],[u+.7,y-.075,z+r+.006],[u+.7,y+.03,z+r+.008]],.008,{seg:5,occ:0})}for(let u=1.4;u<l-.4;u+=2.3){icicle(k,u,y-r+.004,z,.10+.12*hash(u,l));icicle(k,u+.05,y-r+.004,z,.06)}}
// the mouth: an arch through a thick wall, a locked gate of rusted bars, the evening or the day behind it
function seaEnd(k,x,z,Y,conc,panel){const R=.72,S=1.18,DP=.62,arch=u=>Math.abs(u)<R?S+Math.sqrt(R*R-u*u):0,N=20;
  k.at(x,z,H,()=>{const F=k.F;for(let q=0;q<N;q++){const a=-1+2*q/N,b=-1+2*(q+1)/N,m=(a+b)/2,inn=Math.abs(m)<R,lo=u=>inn?Math.max(S,arch(clamp(u,-R,R))):-.2,hi=u=>Y(x+.001,z-clamp(u,-.999,.999)),w=(u,y)=>[x,y,z-u],p=[w(a,lo(a)),w(b,lo(b)),w(b,hi(b)),w(a,hi(a))];k.F=root;const cut=inn?[0,1]:[0,.16,.33,.5,1];for(let c=0;c<cut.length-1;c++){const y=(i,t)=>p[i][1]+(p[3-i][1]-p[i][1])*t;panel('concrete',[[x,y(0,cut[c]),z-a],[x,y(1,cut[c]),z-b],[x,y(1,cut[c+1]),z-b],[x,y(0,cut[c+1]),z-a]],[1,0,0],[a,y(0,cut[c]),b,y(1,cut[c]),b,y(1,cut[c+1]),a,y(0,cut[c+1])],conc)}k.F=F}
    // lining of the arch and its ring of dressed blocks
    const rim=[[-R,-.02],[-R,S*.5],[-R,S]];for(let q=1;q<12;q++){const t=PI-PI*q/12;rim.push([Math.cos(t)*R,S+Math.sin(t)*R])}rim.push([R,S],[R,S*.5],[R,-.02]);
    for(let q=0;q<rim.length-1;q++){const[a,b]=rim[q],[c,d]=rim[q+1],l=Math.hypot(c-a,d-b),nx=(d-b)/l,ny=-(c-a)/l;const pt=(u,y,dz)=>{const p=k.P(u,y,dz);return[p[0]-root.x,p[1]-root.y,p[2]-root.z]},n=k.N(nx,ny,0),Q=[pt(a,b,0),pt(c,d,0),pt(c,d,-DP),pt(a,b,-DP)];k.F=root;panel('concrete',Q,n,[0,q*l,0,q*l+l,DP,q*l+l,DP,q*l],conc);k.F=F}
    for(let q=0;q<13;q++){const t=PI*(q+.5)/13;k.b('concrete',Math.cos(t)*(R+.115),S+Math.sin(t)*(R+.115)-.12,.012,.196,.24,.05,{r:.012,rz:t-H,occ:0,j:.16,t:.74})}
    // snow blown in, ice on the sill, icicles from the arch
    for(let q=0;q<5;q++)heap(k,-.52+q*.26,-DP*(.45+.3*hash(q,4)),.24+.08*hash(q,1),q*2+1);heap(k,-.62,.12,.22,3);for(let q=0;q<13;q++){const u=-.62+q*.103;icicle(k,u,arch(u)+.004,-.05-.05*(q%3),.07+.24*hash(q,7))}
    // the gate
    const zg=-DP*.55;for(let q=0;q<10;q++){const u=-R+.07+q*(2*R-.14)/9;k.cyl('rust',u,.02,zg,.015,.015,arch(u)-.03,{seg:7,occ:0})}for(const y of[.16,.86,S])k.b('rust',0,y,zg,2*R-.03,.055,.022,{r:.004,occ:0});for(const u of[-R+.03,R-.03])k.b('rust',u,.02,zg,.05,S,.04,{r:.006,occ:0});k.b('iron',R-.16,.78,zg+.03,.15,.20,.05,{r:.01,occ:0});k.b('brass',R-.21,.62,zg+.07,.07,.075,.026,{r:.01,occ:0});k.tube('steel',[[R-.235,.69,zg+.07],[R-.235,.735,zg+.07],[R-.21,.75,zg+.07],[R-.185,.735,zg+.07],[R-.185,.69,zg+.07]],.006,{seg:6,sm:1,occ:0});
    // the basin and the town on its other side
    const y0=-.45,w=9,hh=5.6,d=-3.2;k.quad('viewroofs',[k.P(-w/2,y0,d),k.P(w/2,y0,d),k.P(w/2,y0+hh,d),k.P(-w/2,y0+hh,d)],k.N(0,0,1),[0,.30,1,.30,1,1,0,1]);k.lamp(0,1.25,.25,0xa8c0d6,2.8,{r:8,live:2.8})})}
// rungs let into the wall, an iron shaft in the vault and grey light between the bars of its lid
function ladder(k,x,z){const h=2.4;k.at(x,z,PI,()=>{const d=.42;for(const s of[-1,1])k.cyl('rust',s*.21,.0,d,.019,.019,h+.1,{seg:8,occ:0});for(let u=.28;u<h;u+=.29)k.cyl('rust',-.21,u,d,.012,.012,.42,{rz:-H,seg:7,occ:0});for(const u of[.45,1.42])for(const s of[-1,1])k.b('rust',s*.21,u,d/2,.035,.035,d,{r:.004,occ:0});
  const y=2.15,c=.74,w=.86;for(const s of[-1,1]){k.b('rust',s*w/2,y,c,.05,.34,w+.05,{r:.008,occ:0});k.b('rust',0,y,c+s*w/2,w-.05,.34,.05,{r:.008,occ:0});k.b('iron',s*w/2,y-.012,c,.10,.045,w+.1,{r:.01,occ:0});k.b('iron',0,y-.012,c+s*w/2,w-.1,.045,.10,{r:.01,occ:0})}
  k.b([0x93a4b0,'glow'],0,h+.02,c,w-.05,.006,w-.05,{r:0,occ:0,glow:.7});for(let q=0;q<7;q++)k.b('iron',-.36+q*.12,h-.05,c,.03,.05,w-.05,{r:.004,occ:0});k.lamp(0,y-.12,c+.25,0xa8c0d2,3.0,{r:7,live:2.8});heap(k,.62,.55,.30,9)})}
// what the water brought and what people left
function things(k,at,open,W,D,ch){let n=0;for(let j=0;j<D;j++)for(let i=0;i<W;i++){if(!open(i,j)||at(i,j)==='@')continue;n++;const x=i*2,z=j*2,q=hash(i*3,j*7),N=!open(i,j-1),L=!open(i-1,j),ew=open(i-1,j)&&open(i+1,j),y=.004;
    if(ew&&N){k.at(x+1,z+.30,(q-.5)*.5,()=>{const v=n%7;if(v===1)P.sack(k,0,0,0,{});else if(v===3){for(let a=0;a<4;a++)k.b('brick',-.35+a*.21+q*.1,y,.02+.06*hash(a,n),.21,.062,.10,{r:.008,ry:hash(a,i)*2.4,j:.3});k.b('brick',-.1,.066,.03,.20,.06,.10,{r:.008,ry:.5})}else if(v===4){P.bottle(k,-.2,0,.05,{k:'spA',lv:.1});P.tin(k,.22,0,.02,{})}else if(v===6)P.bucket(k,.1,0,.02,{})})}
    // planks laid over the channel where people cross
    if(ch(i,j)&&n%6===2)for(const s of[-1,1])k.b('plank',x+1+(ew?s*.13:0),.002,z+1+(ew?0:s*.13),ew?.22:1.02,.034,ew?1.02:.22,{r:.006,ry:(q-.5)*.12,j:.2});
    // a branch and leaves caught at the edge
    if(ch(i,j)&&n%5===0)k.tube('dark',[[x+.86,-.035,z+.7],[x+1.02,-.02,z+1.0],[x+1.0,.03,z+1.24],[x+1.18,.07,z+1.42]],.013,{seg:5,sm:1,occ:0});
    if(L&&n%4===1)for(let a=0;a<5;a++)k.lathe([0x46573f,'velvet'],x+.05+.03*hash(a,n),.0,z+.5+a*.21,[[0,0],[.07,.005],[.05,.03],[0,.04]],{seg:7,occ:0})}}
