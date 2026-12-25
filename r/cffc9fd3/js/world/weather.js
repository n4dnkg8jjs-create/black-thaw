// Sky, sun, fog, snowfall, day/night cycle and street lighting levels.
import * as THREE from 'three';import {FullScreenQuad} from 'three/addons/postprocessing/Pass.js';
import {G} from '../core/game.js';import {A,tex} from '../core/assets.js';import {U,M,RU} from './materials.js';import {clamp,lerp,smooth,damp,rand} from '../core/util.js';
const W={clear:{fog:.0016,snow:0,sun:1,cover:.25,gust:.4},snow:{fog:.0042,snow:.6,sun:.45,cover:.8,gust:1},fog:{fog:.0135,snow:.08,sun:.25,cover:.9,gust:.2},blizzard:{fog:.021,snow:1,sun:.12,cover:1,gust:3.4},overcast:{fog:.0032,snow:.12,sun:.4,cover:.85,gust:.8}};
export const HOURS={dawn:7.6,day:11.5,dusk:15.4,night:21};
export function createWeather(E){const S={hour:8.2,kind:'snow',cur:{...W.snow},rate:1/75,next:240,lock:null};const c0=new THREE.Color(),c1=new THREE.Color();
  // The sky with its clouds is drawn into a small picture, a strip each frame, because clouds move slowly. The dome only reads it and adds the sun and the stars.
  const RP=`uniform vec3 top,hor,sunD,sunC;uniform float cover,t,night;varying vec2 vUv;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
   float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*n(p);p=p*2.03+7.;a*=.5;}return s;}
   
   void main(){float az0=vUv.x*6.2831853,y=vUv.y*vUv.y,k0=sqrt(max(0.,1.-y*y));vec3 v=vec3(cos(az0)*k0,y,sin(az0)*k0);float s=max(dot(v,sunD),0.);vec2 az=normalize(v.xz+1e-4),sz=normalize(sunD.xz+1e-4);float side=.5+.5*dot(az,sz);
   vec3 h2=mix(hor*vec3(.90,.97,1.07),hor+sunC*vec3(.20,.12,.05),side*side*(1.-cover*.7));vec3 c=mix(h2,top,pow(smoothstep(-.02,.62,y),.55));
   c+=sunC*(pow(s,5.)*.10+pow(s,60.)*.22)*(1.-cover*.93);
   // two layers of cloud: a thin veil and heavier banks, lit from the sun's side, darker underneath
   vec2 u=v.xz/(y+.14);vec2 q=u*.55+vec2(t*.0035,t*.0015);q+=.35*vec2(fb(q*1.3+3.),fb(q*1.3+17.));float cl=fb(q*1.7),lit=cl-fb(q*1.7+sz*.16);float lo=mix(.70,.24,cover),m=smoothstep(lo,lo+.26,cl);
   vec3 dark=mix(top*.92+hor*.18,hor*.66,cover*.55),cc=mix(dark,hor*1.10+sunC*.34*(1.-cover*.75)*(.35+.65*pow(s,2.)),clamp(.42+lit*3.4,0.,1.));
   float veil=smoothstep(.42,.80,fb(vec2(q.x*.8,q.y*3.2)+40.))*.32*(1.-m);c=mix(c,h2*1.12,veil*smoothstep(.04,.3,y));c=mix(c,cc,m*smoothstep(.0,.13,y)*mix(.80,.94,cover));
   gl_FragColor=vec4(max(c,0.),1.);}`;
  const su={top:{value:new THREE.Color()},hor:{value:new THREE.Color()},sunD:{value:new THREE.Vector3()},sunC:{value:new THREE.Color()},cover:{value:0},t:{value:0},night:{value:0},dome:{value:null},dkk:{value:0}};
  const DW=1024,DH=320,SL=20,dome=new THREE.WebGLRenderTarget(DW,DH,{type:THREE.HalfFloatType,depthBuffer:false,magFilter:THREE.LinearFilter,minFilter:THREE.LinearFilter,wrapS:THREE.RepeatWrapping});dome.scissorTest=true;su.dome.value=dome.texture;
  const dq=new FullScreenQuad(new THREE.ShaderMaterial({uniforms:su,vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:RP,depthTest:false,depthWrite:false,blending:THREE.NoBlending}));let strip=0,full=2,dk='';
  (E.pre??=[]).push(r=>{if(!sky.visible)return;const k=S.kind+Math.round(S.day*12);if(k!==dk){dk=k}const t0=r.getRenderTarget(),ac=r.autoClear;r.autoClear=false;const jump=full>0;if(jump){full--;dome.scissor.set(0,0,DW,DH)}else{dome.scissor.set(strip*DW/SL,0,DW/SL+1,DH);strip=(strip+7)%SL}r.setRenderTarget(dome);const d0=su.dome.value;su.dome.value=null;dq.render(r);su.dome.value=d0;r.setRenderTarget(t0);r.autoClear=ac});S.redraw=()=>{full=1};
  const sm=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,uniforms:su,vertexShader:'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',
   fragmentShader:`uniform sampler2D dome;uniform vec3 hor,sunD,sunC;uniform float cover,night,dkk;varying vec3 d;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
   void main(){vec3 v=normalize(d);float y=max(v.y,0.),s=max(dot(v,sunD),0.);vec3 c=textureLod(dome,vec2(atan(v.z,v.x)/6.2831853,sqrt(y)),0.).rgb*(1.-.42*dkk*(1.-.6*smoothstep(0.,.5,y)));c+=sunC*smoothstep(.99955,.99985,s)*7.*(1.-cover*.93);
   float st=step(.9985,h(floor(v.xz/(v.y+.4)*190.)))*night*(1.-cover)*smoothstep(.1,.4,y);c+=st*.8;gl_FragColor=vec4(c,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}`});
  const sky=new THREE.Mesh(new THREE.SphereGeometry(10,32,18),sm);sky.frustumCulled=false;sky.renderOrder=50;E.scene.add(sky);S.sky=sky;
  // snow: a box of flakes that wraps around the camera in the shader
  const MAX=9000,pg=new THREE.BufferGeometry(),pa=new Float32Array(MAX*3),ps=new Float32Array(MAX);for(let i=0;i<MAX;i++){pa[i*3]=Math.random()*60;pa[i*3+1]=Math.random()*34;pa[i*3+2]=Math.random()*60;ps[i]=Math.random()}pg.setAttribute('position',new THREE.BufferAttribute(pa,3));pg.setAttribute('s',new THREE.BufferAttribute(ps,1));
  const pm=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{cam:{value:new THREE.Vector3()},t:{value:0},w:{value:new THREE.Vector2()},col:{value:new THREE.Color()},px:{value:800},fall:{value:0}},vertexShader:`attribute float s;uniform vec3 cam;uniform float t,px,fall;uniform vec2 w;varying float a;void main(){vec3 b=vec3(60.,34.,60.);vec3 p=position;p.y-=fall*(.7+s*.6);p.xz+=w*(.7+s*.6);p.x+=sin(t*(.6+s)+s*40.)*.5;p.z+=cos(t*(.5+s)+s*70.)*.5;p=mod(p-cam,b)-b*.5+cam;vec4 v=viewMatrix*vec4(p,1.);float d=-v.z;a=smoothstep(.4,2.5,d)*smoothstep(30.,16.,d)*(.45+.55*s);gl_PointSize=px*(.015+.026*s+step(.965,s)*.045)/max(d,.45);gl_Position=projectionMatrix*v;}`,fragmentShader:`uniform vec3 col;varying float a;void main(){float r=length(gl_PointCoord-.5);float k=smoothstep(.5,.12,r)*a;if(k<.01)discard;gl_FragColor=vec4(col,k*.85);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}`});
  const snow=new THREE.Points(pg,pm);snow.frustumCulled=false;E.scene.add(snow);const wind=new THREE.Vector2(),off=new THREE.Vector2();let fall=0;S.wind=wind;
  S.set=(k,now)=>{S.kind=W[k]?k:'snow';full=1;if(now)Object.assign(S.cur,W[S.kind])};S.time=(t,force)=>{if(S.hold&&!force)return false;full=2;S.hour=typeof t==='number'?t:HOURS[t]??t;return true};
  // during a mission the clock and the sky stand still; only a cut the player sees may move them
  S.part=h=>h>=6.6&&h<9.4?'dawn':h>=9.4&&h<14.6?'day':h>=14.6&&h<16.8?'dusk':'night';
  S.cut=async(t,k)=>{const need=typeof t==='number'?Math.abs(t-S.hour)>.01:t&&S.part(S.hour)!==t,sky=k&&k!==S.kind;if(!need&&!sky)return false;await G.ui?.fade?.(1);if(need)S.time(t,true);if(k)S.set(k,true);if(need){const h=Math.floor(S.hour),m=Math.floor(S.hour%1*60/5)*5;await G.ui?.clockCard?.(`${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}`)}await G.ui?.fade?.(0);return true};
  const dir=S.sunDir=new THREE.Vector3();let envT=0;
  S.update=dt=>{if(!S.hold)S.hour=(S.hour+dt*S.rate)%24;S.next-=dt;if(S.next<0&&!S.lock&&!S.hold){S.next=rand(150,380);S.set(['snow','snow','overcast','clear','fog','fog','blizzard','overcast'][Math.random()*8|0])}
    const w=W[S.kind],c=S.cur;for(const k in w)c[k]=damp(c[k],w[k],.12,dt);
    // northern winter sun: rises ~8:30, sets ~15:30, always low
    const a=(S.hour-12)/12*Math.PI,el=Math.cos(a)*.62-.36,day=smooth(-.16,.14,el),low=smooth(.3,-.02,el)*smooth(-.18,-.02,el);S.day=day;const moon=el<-.05;
    dir.set(Math.sin(a)*-.9,Math.max(moon?.55:.16,el+.12),.55*Math.cos(a)+.35).normalize();
    const cov=c.cover;sm.uniforms.top.value.setRGB(lerp(.005,.105,day),lerp(.010,.235,day),lerp(.026,.45,day)).lerp(c0.setRGB(lerp(.012,.30,day),lerp(.017,.365,day),lerp(.028,.44,day)),cov);
    const hor=sm.uniforms.hor.value.setRGB(lerp(.022,.47,day),lerp(.028,.58,day),lerp(.045,.70,day)).lerp(c0.setRGB(.95,.5,.3),low*.55*(1-cov*.75)).lerp(c1.setRGB(lerp(.03,.50,day),lerp(.036,.565,day),lerp(.05,.635,day)),cov*.7);
    const dk=G.inside?0:(G.power?.dark||0)*(1-day);su.dkk.value=dk;/* no lamps under the clouds */if(!G.inside){const glow=(1-day)*.05*(1-.8*dk);E.scene.fog.color.copy(hor).multiplyScalar(1-.42*dk).add(c0.setRGB(glow,glow*.72,glow*.45));E.scene.fog.density=c.fog*(1+.35*(1-day))}
    RU.skyT.value.copy(sm.uniforms.top.value);RU.skyH.value.copy(hor);RU.uNightR.value=1-day;sm.uniforms.sunD.value.copy(dir);sm.uniforms.sunC.value.setRGB(1,lerp(.9,.55,low),lerp(.78,.3,low)).multiplyScalar(moon?.05:day);sm.uniforms.cover.value=cov;sm.uniforms.t.value=G.time;sm.uniforms.night.value=1-day;
    const inside=G.inside;E.sun.color.setRGB(1,lerp(.86,.58,low),lerp(.67,.32,low));if(moon)E.sun.color.setRGB(.55,.68,1);E.sun.intensity=inside?0:(moon?.28:lerp(.1,3.9,day))*lerp(1,c.sun,.85);E.sun.shadow.autoUpdate=!inside;
    E.hemi.intensity=inside?inside.amb??.35:lerp(.3,lerp(.92,1.16,cov),day)*(1-.12*dk);E.hemi.color.setRGB(lerp(.36,.60,day),lerp(.46,.76,day),lerp(.75,1,day));E.hemi.groundColor.setRGB(lerp(.16,.42,day),lerp(.14,.46,day),lerp(.14,.54,day));if(inside){E.hemi.color.setRGB(.8,.86,.9);E.hemi.groundColor.setRGB(.3,.31,.32)}
    E.scene.environment=A.env[day>.35?'overcast':'night']||null;E.scene.environmentIntensity=(inside?.12:day>.35?lerp(.25,.46,day):.5*(1-day)+.05)*(1-.35*dk);U.dim.value=dk;
    U.night.value=1-day;const on=smooth(.75,.35,day);S.lights=on;M.lamp.emissiveIntensity=on*7;M.lampW.emissiveIntensity=on*7;if(M.sign)M.sign.emissiveIntensity=.12+on*1.3;U.snow.value=damp(U.snow.value,clamp(.62+c.snow*.45,0,1),.02,dt);
    sky.position.copy(E.camera.position);sky.visible=!inside;
    const g=1+.5*Math.sin(G.time*.31)+.3*Math.sin(G.time*.83);wind.set(c.gust*2.1*g,c.gust*.8*g);off.x+=wind.x*dt;off.y+=wind.y*dt;fall+=dt*(1.5+c.gust*.8);pm.uniforms.cam.value.copy(E.camera.position);pm.uniforms.t.value=G.time;pm.uniforms.w.value.copy(off);pm.uniforms.fall.value=fall;pm.uniforms.px.value=(E.vh||innerHeight);pm.uniforms.col.value.setRGB(.8,.85,.92).multiplyScalar(lerp(.22,1,day));pg.setDrawRange(0,Math.floor(E.q.snow*c.snow));snow.visible=!inside&&c.snow>.02;
    if(!inside){G.audio.bed('a',day>.4?'amb_city_day':'amb_city_night',G.zone==='Outskirts'?.15:.7);G.audio.bed('w',c.gust>2?'amb_blizzard':'amb_wind',.25+c.gust*.25);G.audio.bed('z',G.zone==='Harbour'?'amb_harbour':G.zone==='Outskirts'?'amb_forest':null,.7)}else{G.audio.bed('a',inside.theme==='metro'?'amb_metro':'amb_interior',.8);G.audio.bed('w',null);G.audio.bed('z',null)}};
  S.name=()=>({clear:'Clear',snow:'Snow',fog:'Fog',blizzard:'Blizzard',overcast:'Overcast'}[S.kind]);G.weather=S;return S}
