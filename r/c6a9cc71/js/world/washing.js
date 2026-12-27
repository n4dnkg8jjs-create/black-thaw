// Washing on a line: sheets, shirts, trousers, towels and socks as closed, softly folded cloth hung from pegs. Used by the yards and the back lanes.
const COL=[0xaeb4b8,0xc9c4b6,0x7e4b44,0x4d6273,0xb9ad8e,0x5f6d5c,0x8d8f94,0xd2cfc6];
export function garment(K,x,y,z,yaw,seed){const h=i=>{const v=Math.sin(i*91.7+seed*47.3)*43758.5;return v-Math.floor(v)},c=Math.cos(yaw),s=Math.sin(yaw),P=(u,v,o)=>[x+u*c+o*s,y-v,z-u*s+o*c],ph=h(9)*6;
  // one closed piece of cloth: top edge (u0..u1) at v0, bottom edge (b0..b1) at v1
  const cloth=(u0,u1,b0,b1,v0,v1,amp=.035,C=5)=>{const R=3,f=[],b=[];for(let r=0;r<=R;r++){const t=r/R,F=[],B=[];for(let i=0;i<=C;i++){const k=i/C,u=(u0+(u1-u0)*k)*(1-t)+(b0+(b1-b0)*k)*t,w=Math.sin(k*7+ph)*amp*(.25+t)+Math.sin(t*3+ph)*.02,e=i===0||i===C?0:.012,v=v0+(v1-v0)*t+(r===0?Math.sin(k*Math.PI)*.025:0);F.push(P(u,v,w+e));B.push(P(u,v,w-e))}f.push(F);b.push(B)}K.sheet('white',f,{flip:true});K.sheet('white',b)};
  K.paint(COL[h(1)*COL.length|0]);const q=h(2);let w;
  if(q<.3){w=.95+h(3)*.5;cloth(-w/2,w/2,-w/2+.02,w/2-.03,-.01,1.05+h(4)*.35,.05,8)}
  else if(q<.62){w=.54;const l=.62+h(4)*.12;cloth(-w/2,w/2,-w/2-.02,w/2+.02,-.01,l,.03);for(const e of[-1,1]){const a=[e*(w/2-.03),e*(w/2+.1)],b=[e*(w/2+.02),e*(w/2+.15)];e>0?cloth(a[0],a[1],b[0],b[1],.02,.56,.012,2):cloth(a[1],a[0],b[1],b[0],.02,.56,.012,2)}w+=.3}
  else if(q<.84){w=.42;const l=.95+h(4)*.1;cloth(-w/2,w/2,-w/2-.01,w/2+.01,-.01,.27,.012,3);cloth(-w/2,-.005,-w/2-.03,-.05,.25,l,.018,3);cloth(.005,w/2,.05,w/2+.03,.25,l,.018,3)}
  else{w=.5;cloth(-w/2,w/2,-w/2,w/2,-.01,.72,.03);}
  K.paint(0x8a6a44);for(const e of[-1,1]){const p=P(e*(w/2-(q>.3&&q<.62?.18:.05)),.01,0);K.box('white',p[0],p[1],p[2],.018,.09,.035,yaw)}K.paint(null);return w}
// fill a line from a to b (points at the height of the line; sag in the middle)
export function washLine(K,a,b,seed,{sag=.22,skip=.25,from=.06,to=.94}={}){const L=Math.hypot(b[0]-a[0],b[2]-a[2]),yaw=Math.atan2(-(b[2]-a[2]),b[0]-a[0]);let t=from,i=0;while(t<to-.8/L&&i<40){const h=(n=>{const v=Math.sin(n*57.3+seed*13.1)*9631.7;return v-Math.floor(v)})(i);i++;if(h<skip){t+=.6/L;continue}const m=t+.62/L,w=garment(K,a[0]+(b[0]-a[0])*m,a[1]+(b[1]-a[1])*m-sag*Math.sin(Math.PI*m),a[2]+(b[2]-a[2])*m,yaw,seed*7+i);t+=(w+.22)/L}}
