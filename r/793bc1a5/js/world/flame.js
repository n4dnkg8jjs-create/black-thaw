// Fire that can be looked at: a small box is walked through by the shader (moving tongues, white-hot at the root, soft at the edges),
// over a bed of coals and charred logs whose cracks breathe, with sparks now and then. Used by stoves, hearths, ovens; also fit for braziers and wrecks.
//   const f=flame({w,h,d,size,coals:34,logs:2,sparks:12,box:1,floor:{w,d}}); parent.add(f.g); ... f.dispose()
// w,h,d metres; the origin is the middle of the bed. size: width of one tongue in metres. box: sooty lit walls round it. floor: {w,d,y,z,bars} the light it throws on the floor in front.
// Clock and wind are shared: every fire reads FLAME.uT, set from G.time while it is drawn. FLAME_GLSL holds the colour ramp and the field for other shaders.
import * as THREE from 'three';
import {G} from '../core/game.js';
let nt=null;
/** Tiling noise, two independent channels. */
export function flameNoise(){if(nt)return nt;const S=128,d=new Uint8Array(S*S*4),h=(x,y,s,k)=>{x=((x%s)+s)%s;y=((y%s)+s)%s;const v=Math.sin(x*127.1+y*311.7+k*74.7)*43758.5453;return v-Math.floor(v)},n=(x,y,s,k)=>{const i=Math.floor(x),j=Math.floor(y),f=x-i,g=y-j,u=f*f*(3-2*f),v=g*g*(3-2*g);return(h(i,j,s,k)*(1-u)+h(i+1,j,s,k)*u)*(1-v)+(h(i,j+1,s,k)*(1-u)+h(i+1,j+1,s,k)*u)*v};
  for(let j=0;j<S;j++)for(let i=0;i<S;i++){const x=i/S,y=j/S,o=(j*S+i)*4;for(let k=0;k<2;k++){let a=0;for(const[s,w]of k?[[8,.5],[16,.3],[32,.2]]:[[4,.55],[8,.3],[16,.15]])a+=w*n(x*s,y*s,s,k*9+s);d[o+k]=Math.max(0,Math.min(1,(a-.5)*1.6+.5))*255}d[o+3]=255}
  nt=new THREE.DataTexture(d,S,S);nt.wrapS=nt.wrapT=THREE.RepeatWrapping;nt.minFilter=nt.magFilter=THREE.LinearFilter;nt.needsUpdate=true;return nt}
export const FLAME={uT:{value:0},uN:{value:null},uWind:{value:new THREE.Vector2()}};
/** 0.6 to 1.04, the same number the shader uses for the glow on walls and floor: feed it to the lamp of the fire. */
export const flick=(t,s=0)=>.82+.10*Math.sin(t*9.1+s)+.07*Math.sin(t*23.7+s*2.1)+.05*Math.sin(t*41+s*.7);
export const FLAME_GLSL=`uniform sampler2D uN;uniform float uT,uSeed;uniform vec2 uWind;
vec3 fireRamp(float t){vec3 c=mix(vec3(.42,.022,.0),vec3(.95,.13,.006),smoothstep(.02,.30,t));c=mix(c,vec3(1.,.36,.045),smoothstep(.25,.62,t));return mix(c,vec3(1.,.66,.24),smoothstep(.62,1.,t));}
float fireFlick(){return .82+.10*sin(uT*9.1+uSeed)+.07*sin(uT*23.7+uSeed*2.1)+.05*sin(uT*41.+uSeed*.7);}
// p in metres from the middle of the bed, B the box, f = 1/width of a tongue. Above 0 there is flame, 1 is the hot core
float fireField(vec3 p,vec3 B,float f){vec3 q=p/B;float y=q.y,t=uT*1.9+uSeed*3.;p.xz+=uWind*y*y*B.y;vec3 n=p*f;n.y*=.55;
 vec2 a=texture2D(uN,vec2(n.x*.13+n.z*.09+uSeed,n.y*.10-t*.17)).rg,b=texture2D(uN,vec2(n.z*.15-n.x*.06+.37,n.y*.12-t*.23+uSeed)).rg;
 q.x+=(a.r-.5)*.70*y;q.z+=(b.r-.5)*.55*y;
 float c=texture2D(uN,vec2(n.x*.29+n.z*.17+(a.g-.5)*.30,n.y*.15-t*.36)).r*.6+texture2D(uN,vec2(n.z*.31-n.x*.26+(b.g-.5)*.30,n.y*.27-t*.62)).g*.55;
 float col=texture2D(uN,vec2(n.x*.36+uT*.05+uSeed*2.,n.z*.20-uT*.04)).r;
 float e=1.-smoothstep(.38,1.08,length(q.xz*2.)*(1.+.55*y));
 return e*(.16+.92*col)-y+(c-.60)*2.*(.10+y*.9);}`;
const V=`varying vec3 vL,vC;uniform vec3 S;void main(){vL=position*S;vC=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(vL,1.);}`;
const OUT='\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}';
const F=`precision highp float;varying vec3 vL,vC;uniform vec3 S;uniform float uF,uGain;${FLAME_GLSL}
void main(){vec3 d=normalize(vL-vC),i=1./(d+vec3(equal(d,vec3(0.)))*1e-5);vec3 lo=vec3(-.5*S.x,0.,-.5*S.z),hi=vec3(.5*S.x,S.y,.5*S.z),a=(lo-vC)*i,b=(hi-vC)*i,m=min(a,b),M=max(a,b);
 float t0=max(max(max(m.x,m.y),m.z),0.),t1=min(min(M.x,M.y),M.z);if(t1<=t0)discard;
 float st=(t1-t0)/float(STEPS),j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))+uT*7.),k=st*uF*2.1;vec3 c=vec3(0.);float A=0.;
 for(int n=0;n<STEPS;n++){vec3 p=vC+d*(t0+(float(n)+j)*st);float s=fireField(p,S,uF),y=p.y/S.y;if(s<=0.)continue;float h=smoothstep(0.,.20,s)*smoothstep(0.,.05,y)*(1.-smoothstep(.8,1.,y));float T=clamp(s*1.55-.05,0.,1.);
  vec3 e=fireRamp(T)*(.16+.95*T*sqrt(T));e+=vec3(.004,.012,.06)*(1.-smoothstep(.0,.12,y))*(1.-T);c+=(1.-A)*e*h*k;A+=(1.-A)*min(1.,h*k*.55);}
 gl_FragColor=vec4(c*uGain*.46,min(A,1.)*.9);`+OUT;
// ---- coals, logs, the sooty box, the light on the floor ----
const SV=`attribute float aH;varying float vH;varying vec3 vP,vNn;void main(){vH=aH;vP=position;vNn=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
const SF=`precision highp float;varying float vH;varying vec3 vP,vNn;uniform float uF;${FLAME_GLSL}
void main(){vec3 n=normalize(vNn),p=vP*uF;vec2 u=abs(n.y)>.6?p.xz:abs(n.x)>.6?p.zy:p.xy;float a=texture2D(uN,u*.33+uSeed).r,b=texture2D(uN,u*.9+a*.2).g,cr=1.-abs(2.*texture2D(uN,u*.55+.4).r-1.);
 float br=.62+.76*texture2D(uN,vec2(p.x*.05+uT*.06,p.z*.05-uT*.045)).r*fireFlick();float hot=clamp(vH*(.35+.9*a)+smoothstep(.80,.99,cr)*.55*vH-.18+.12*(b-.5),0.,1.)*br;
 float ash=smoothstep(.25,.95,n.y)*smoothstep(.42,.72,b)*(1.-min(hot,1.));vec3 c=mix(vec3(.013,.011,.010),vec3(.20,.185,.17),ash*.8);c*=.35+vec3(1.1,.45,.15)*fireFlick()*(.5+.5*n.y);
 c+=fireRamp(hot*.92)*smoothstep(.04,.75,hot)*(1.0+1.7*hot*hot);gl_FragColor=vec4(c,1.);`+OUT;
const BF=`precision highp float;varying float vH;varying vec3 vP,vNn;uniform vec3 S;uniform float uF;${FLAME_GLSL}
void main(){vec3 q=vP/S;vec2 u=abs(vNn.x)>.5?vP.zy:abs(vNn.y)>.5?vP.xz:vP.xy;float so=texture2D(uN,u*uF*.22).r,g=texture2D(uN,u*uF*1.3).g;
 vec2 w=u/vec2(.115,.055);w.x+=.5*mod(floor(w.y),2.);vec2 e=abs(fract(w)-.5);float jn=abs(vNn.y)>.5?1.:smoothstep(.5,.44,e.x)*smoothstep(.5,.40,e.y);
 vec3 al=mix(vec3(.055,.030,.020),vec3(.15,.085,.055),so)*(.6+.6*g)*mix(.4,1.,jn);float mv=texture2D(uN,vec2(u.x*uF*.10+uT*.35,u.y*uF*.10-uT*.7)).r;
 float l=fireFlick()*(1.5*exp(-q.y*1.5)+.25)*(.65+.7*mv);gl_FragColor=vec4(al*vec3(1.,.44,.14)*l*1.9,1.);`+OUT;
const LF=`precision highp float;varying vec2 vU;uniform float uBars,uGain;${FLAME_GLSL}
void main(){float x=vU.x*2.-1.,z=vU.y,sp=.20+.80*z,f=fireFlick(),sh=.018*sin(uT*8.3+uSeed)+.012*sin(uT*17.+uSeed);float e=(1.-smoothstep(.55,1.,abs(x)/sp))*smoothstep(0.,.06,z)*pow(1.-z,1.6);
 float b=uBars>0.?.55+.45*smoothstep(.12+.5*z,.5,abs(fract((x/sp*.5+sh+.5)*uBars)-.5)*1.6):1.;gl_FragColor=vec4(vec3(1.,.42,.12)*e*b*f*uGain*(.8+.3*texture2D(uN,vec2(x*.3+uT*.21,z*.3-uT*.33)).r),1.);`+OUT;
const PV=`attribute vec3 aR;varying float vA;uniform vec3 S;uniform float uT,uPx;void main(){float T=1.1+aR.x*1.5,c=uT/T+aR.y*7.,n=floor(c),l=fract(c),on=step(.45,fract(sin(n*12.9+aR.z*78.2)*437.5));vec3 p=vec3((aR.x-.5)*S.x*.7,S.y*(.05+1.15*l*(.5+.5*aR.z)),(aR.z-.5)*S.z*.6);
 p.x+=sin(uT*5.+aR.y*30.)*.07*S.x*l+(aR.y-.5)*S.x*.5*l;p.z+=cos(uT*4.3+aR.x*30.)*.07*S.z*l;vA=on*(1.-l)*smoothstep(0.,.05,l);vec4 q=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*q;gl_PointSize=max(1.5,uPx*(.5+.6*aR.y)/-q.z);}`;
const PF=`varying float vA;void main(){float d=length(gl_PointCoord-.5)*2.;float a=vA*(1.-smoothstep(.2,1.,d));if(a<.01)discard;gl_FragColor=vec4(vec3(1.,.55,.16)*a*2.2,a);`+OUT;
const rnd=s=>()=>{s=(s*16807)%2147483647;return(s-1)/2147483646};
function lump(P,N,H,I,R,x,y,z,r,sy,heat){const b=P.length/3,U=7,W=5,k=[R()*6,R()*6,R()*6],yw=R()*3;for(let j=0;j<=W;j++)for(let i=0;i<=U;i++){const a=i/U*Math.PI*2,e=j/W*Math.PI,dx=Math.sin(e)*Math.cos(a),dy=Math.cos(e),dz=Math.sin(e)*Math.sin(a),q=r*(.82+.16*Math.sin(dx*3+k[0])+.14*Math.sin(dz*4+k[1])+.10*Math.sin(dy*5+k[2])),X=dx*q*1.15,Z=dz*q,c=Math.cos(yw),s=Math.sin(yw);P.push(x+X*c+Z*s,Math.max(0,y+dy*q*sy),z-X*s+Z*c);N.push(dx*c+dz*s,dy,-dx*s+dz*c);H.push(heat*(1-.45*Math.max(0,dy)))}for(let j=0;j<W;j++)for(let i=0;i<U;i++){const a=b+j*(U+1)+i,c=a+U+1;I.push(a,a+1,c,a+1,c+1,c)}}
function log(P,N,H,I,R,a,c,r,heat){const b=P.length/3,U=10,W=9,A=new THREE.Vector3(...a),D=new THREE.Vector3(...c).sub(A),T=D.clone().normalize(),X=new THREE.Vector3(0,1,0).cross(T).normalize(),Y=T.clone().cross(X),v=new THREE.Vector3(),n=new THREE.Vector3(),s=R()*9;
  for(let j=-1;j<=W+1;j++){const t=Math.max(0,Math.min(1,j/W)),cap=j<0||j>W;for(let i=0;i<=U;i++){const g=i/U*Math.PI*2,q=cap?0:r*(1+.10*Math.sin(g*3+s)+.07*Math.sin(t*14+g*2+s)-.25*Math.max(0,Math.sin(t*5+s)-.7));n.copy(X).multiplyScalar(Math.cos(g)).addScaledVector(Y,Math.sin(g));v.copy(A).addScaledVector(D,t).addScaledVector(n,q);if(cap)n.copy(T).multiplyScalar(j<0?-1:1);P.push(v.x,Math.max(.002,v.y),v.z);N.push(n.x,n.y,n.z);H.push(heat*(.45-.55*n.y+.35*Math.sin(t*7+s)))}}
  const R1=U+1;for(let j=0;j<W+2;j++)for(let i=0;i<U;i++){const a0=b+j*R1+i,c0=a0+R1;I.push(a0,a0+1,c0,a0+1,c0+1,c0)}}
const geo=(P,N,H,I)=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('aH',new THREE.Float32BufferAttribute(H,1));g.setIndex(I);return g};
/** One fire. Returns {g, i, dispose()}: change f.i (0..1.5) to let it die or roar. */
export function flame(o={}){const w=o.w||.4,h=o.h||.4,d=o.d||.3,size=o.size||Math.min(w,d)*.42,seed=o.seed??Math.random()*9,R=rnd(1+(Math.abs(seed)*7919|0)),g=new THREE.Group(),S=new THREE.Vector3(w,h,d),gone=[];FLAME.uN.value??=flameNoise();
  const base=()=>({uT:FLAME.uT,uN:FLAME.uN,uWind:FLAME.uWind,uSeed:{value:seed},S:{value:S},uF:{value:1/size},uGain:{value:o.gain??1}}),tick=()=>{FLAME.uT.value=(G.time||0)%3600};
  const add=(ge,m,ro=0)=>{const q=new THREE.Mesh(ge,m);q.renderOrder=ro;q.onBeforeRender=tick;gone.push(ge,m);g.add(q);return q},sm=(f,x={},v=SV)=>new THREE.ShaderMaterial({uniforms:base(),vertexShader:v,fragmentShader:f,...x});
  const bx=new THREE.BoxGeometry(1,1,1);bx.translate(0,.5,0);const fm=sm(F,{transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,defines:{STEPS:o.steps||({low:9,medium:15,high:22}[G.settings?.quality]||15)}},V);const fire=add(bx,fm,4);fire.position.y=o.lift??.015;fire.name='flame';bx.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,h/2,0),Math.hypot(w,h,d)/2);
  const P=[],N=[],H=[],I=[],nc=o.coals??30,r=o.coal||Math.min(w,d)*.11;for(let i=0;i<nc;i++){const a=R()*6.283,q=Math.sqrt(R()),up=(1-q)*r*.9;lump(P,N,H,I,R,Math.cos(a)*q*w*.44,r*.35+up,Math.sin(a)*q*d*.42,r*(.6+.65*R()),.72,.55+.6*(1-q)+.2*R())}
  const nl=o.logs??2,lr=o.log||Math.min(w,d)*.13;for(let i=0;i<nl;i++){const s=i%2?1:-1,y=r*1.2+lr+(i>>1)*lr*1.7;log(P,N,H,I,R,[-w*.40,y+(s>0?lr*.8:0),s*d*.16+(R()-.5)*.1*d],[w*.40,y+(s<0?lr*.8:0),-s*d*.10+(R()-.5)*.1*d],lr*(.85+.3*R()),1.05)}
  if(I.length)add(geo(P,N,H,I),sm(SF)).name='coals';
  if(o.box){const B=o.box===1?{}:o.box,W=B.w||w*1.06,K=B.h||h*1.05,Q=B.d||d*1.06,p=[],n=[],a=[],ix=[],face=(v,m)=>{const b=p.length/3;for(const c of v)p.push(...c);for(let i=0;i<4;i++){n.push(...m);a.push(0)}ix.push(b,b+1,b+2,b,b+2,b+3)},x=W/2,z=Q/2;face([[-x,0,-z],[x,0,-z],[x,K,-z],[-x,K,-z]],[0,0,1]);face([[-x,0,z],[-x,0,-z],[-x,K,-z],[-x,K,z]],[1,0,0]);face([[x,0,-z],[x,0,z],[x,K,z],[x,K,-z]],[-1,0,0]);face([[-x,0,z],[x,0,z],[x,0,-z],[-x,0,-z]],[0,1,0]);face([[-x,K,-z],[x,K,-z],[x,K,z],[-x,K,z]],[0,-1,0]);const q=add(geo(p,n,a,ix),sm(BF));q.name='firebox';q.position.set(B.x||0,0,B.z||0)}
  if(o.sparks!==0){const n=o.sparks||10,p=new THREE.BufferGeometry(),a=[];for(let i=0;i<n;i++)a.push(R(),R(),R());p.setAttribute('position',new THREE.Float32BufferAttribute(new Float32Array(n*3),3));p.setAttribute('aR',new THREE.Float32BufferAttribute(a,3));p.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,h/2,0),h);const m=sm(PF,{transparent:true,depthWrite:false,blending:THREE.AdditiveBlending},PV);m.uniforms.uPx={value:o.spark||9};const q=new THREE.Points(p,m);q.onBeforeRender=tick;q.renderOrder=5;gone.push(p,m);g.add(q)}
  if(o.floor){const f=o.floor,p=new THREE.PlaneGeometry(f.w||2,f.d||1.8);p.rotateX(-Math.PI/2);p.translate(0,f.y||.02,(f.z||0)+(f.d||1.8)/2);const m=new THREE.ShaderMaterial({uniforms:{...base(),uBars:{value:f.bars||0}},transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3,vertexShader:'varying vec2 vU;void main(){vU=vec2(uv.x,1.-uv.y);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:LF});m.uniforms.uGain={value:f.i||.07};add(p,m,2).name='firelight'}
  let lv=1;return{g,seed,get i(){return lv},set i(v){lv=v;fire.scale.set(1,Math.max(.05,Math.min(1.5,v)),1);fm.uniforms.uGain.value=(o.gain??1)*Math.min(1,v*1.4);fire.visible=v>.03},dispose(){gone.forEach(q=>q.dispose())}}}
