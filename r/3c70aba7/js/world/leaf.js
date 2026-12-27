// How plants are drawn: bark, cut-out cards of twigs and needles, and far away a picture of the tree that turns towards the eye.
// The pictures are taken from the near models once, when the game starts. See foliage.js for what the vertex data means.
import * as THREE from 'three';
import {G} from '../core/game.js';import {pictures,PIC_COLS,PIC_ROWS} from './foliage.js';
const blank=(...c)=>{const t=new THREE.DataTexture(new Uint8Array(c),1,1);t.needsUpdate=true;return t};
export const LU={tL:{value:blank(120,120,120,0)},tM:{value:blank(128,128,0,255)},tP:{value:blank(120,120,120,0)},tQ:{value:blank(128,200,128,128)}};
const VPIC=`{float kd=aX.x*255.;vLU=uv;if(kd>100.&&kd<200.){mat4 B=modelMatrix;
 #ifdef USE_BATCHING
 B=modelMatrix*batchingMatrix;
 #endif
 vec3 d=transpose(mat3(B))*(cameraPosition-B[3].xyz);d.y=0.;d=normalize(d+vec3(1e-5,0.,0.));transformed=vec3(d.z*position.x,position.y,-d.x*position.x);float a=floor(atan(d.x,d.z)/1.5707963+.5);vLU.x+=mod(a+4.,4.)/${PIC_COLS}.;vPB=normalize(B[0].xyz);}
`;
const SWAY=`else if(aX.z>0.){float sw=aX.z;vec3 o=vec3(0.);
 #ifdef USE_BATCHING
 o=batchingMatrix[3].xyz;
 #endif
 float t=uTime*1.1+o.x*.21+o.z*.17;transformed.x+=sw*(sin(t)*.16+sin(t*2.7+aX.w*6.28)*.055);transformed.z+=sw*(cos(t*.83)*.10+sin(t*3.3+aX.w*9.)*.05);transformed.y-=sw*(.5+.5*sin(t*2.1+aX.w*6.28))*.03;}}`;
// where the picture shrinks, twigs are thinner than a pixel: a fixed grain decides which points stay, so a bare crown stays a haze of twigs
const CUT=(t,n)=>`{float lod=max(0.,.5*log2(max(dot(lx,lx),dot(ly,ly))*${n}.*${n}.)),lf=floor(lod);vec2 gq=floor(vLU*${n}./exp2(lf));float gr=fract(sin(dot(gq,vec2(127.1,311.7)))*43758.5);if(${t}*(1.+min(lod,3.)*.16)<mix(.5,.37+.14*gr,min(lod,1.)))discard;}`;
// hoar frost: bare twigs in this climate are grey-white, not black, and a twig thinner than a pixel lets the sky through
const RIMEF=`float RIME(vec3 c,float dc){float bare=step(c.g,c.r*1.12);return clamp(uSnow*1.1,0.,1.)*mix(.10,mix(.24,.46,smoothstep(5.,45.,dc)),bare);}`;
const SNOWF=`float leafSnow(float kd,float mask,float amt,float ny,float n){return kd<30.?smoothstep(.30,.72,ny+n)*min(1.,amt*1.4):smoothstep(.0,.52,mask*1.12+amt*.82-1.26+.22*ny+n*.5);}`;
export function leafMat({U,VERT,HEAD,SNOWLIT}){const m=new THREE.MeshStandardMaterial({roughness:.92,side:THREE.DoubleSide});m.name='leaf';
  m.onBeforeCompile=s=>{s.uniforms.uSnow=U.snow;s.uniforms.uNight=U.night;s.uniforms.uTime=U.time;Object.assign(s.uniforms,LU);VERT(s);
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform float uTime;varying vec2 vLU;varying vec3 vPB;').replace('#include <begin_vertex>','#include <begin_vertex>\n'+VPIC+SWAY);
    s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>',THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0','1.0')).replace('#include <common>',HEAD+'\nuniform sampler2D tL,tM,tP,tQ;varying vec2 vLU;varying vec3 vPB;vec3 lNw;float lNk;'+RIMEF+SNOWF).replace('#include <map_fragment>',`float SNW=vX.g;lNk=0.;{float kd=vX.r*255.,dc=distance(cameraPosition,vWP);if(dc<2.4&&h21(floor(gl_FragCoord.xy))>smoothstep(.9,2.3,dc))discard;vec2 lx=dFdx(vLU),ly=dFdy(vLU);vec3 tint=vT.rgb*vT.rgb;
  if(kd>200.)diffuseColor.rgb*=tint*mix(vec3(.34,.40,.46),vec3(1.),vT.a)*(.90+.20*vn(vWP.xz*2.3+vWP.y*2.9));
  else if(kd>100.){vec4 c=textureGrad(tP,vLU,lx,ly);${CUT('c.a','2048')}vec4 q=textureGrad(tQ,vLU,lx,ly);SNW=q.a;vec3 pc=c.rgb*c.rgb;pc=mix(pc,vec3(.60,.67,.74),RIME(pc,dc)+(1.-min(1.,c.a*1.25))*.34*step(pc.g,pc.r*1.12));diffuseColor.rgb*=pc;vec3 n=q.xyz*2.-1.;lNw=normalize(vPB*n.x+vec3(0.,n.y,0.)+cross(vPB,vec3(0.,1.,0.))*n.z);lNk=1.;}
  else{vec4 c=textureGrad(tL,vLU,lx,ly);if(kd>30.)${CUT('c.a','2048')}vec3 q=textureGrad(tM,vLU,lx,ly).xyz;SNW=leafSnow(kd,q.z,vX.g*clamp(uSnow*1.2,0.,1.),vWN.y,(vn(vWP.xz*3.1+vWP.y*2.3)-.5)*.5);if(kd>30.){float bare=step(c.g,c.r*1.12);SNW=max(SNW,RIME(c.rgb,dc)+(1.-min(1.,c.a*1.2))*.42*bare*smoothstep(10.,34.,dc));}if(kd<30.)SNW*=1.-.85*smoothstep(9.,32.,dc); // a thin white line far away only sparkles
   diffuseColor.rgb*=mix(c.rgb*tint*mix(vec3(.30,.36,.42),vec3(1.),vT.a),vec3(.74,.80,.88)*mix(vec3(.62,.72,.84),vec3(1.),vT.a),SNW);
   if(dc<34.){vec3 e0=dFdx(vWP),e1=dFdy(vWP),N=normalize(vWN),p1=cross(e1,N),p0=cross(N,e0),T=p1*lx.x+p0*ly.x,B=p1*lx.y+p0*ly.y;float dt=max(dot(T,T),dot(B,B));if(dt>0.){vec2 g=(q.xy*2.-1.)*(1.-SNW*.8)*(1.-smoothstep(20.,34.,dc));lNw=normalize(N+(T*g.x+B*g.y)*inversesqrt(dt)*1.1);lNk=1.;}}}}`)
     .replace('#include <roughnessmap_fragment>','float roughnessFactor=vX.r>.7?vX.r:mix(.86,.93,SNW);').replace('#include <normal_fragment_maps>','if(lNk>.5)normal=normalize((viewMatrix*vec4(lNw,0.)).xyz);').replace('#include <aomap_fragment>',SNOWLIT)};
  m.customProgramCacheKey=()=>'leaf4';
  // the same outline for the sun
  const d=new THREE.MeshDepthMaterial({side:THREE.DoubleSide});d.onBeforeCompile=s=>{Object.assign(s.uniforms,LU);s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 aX;varying vec2 vLU;varying float vKd;vec3 vPB;').replace('#include <begin_vertex>','#include <begin_vertex>\n'+VPIC+'}vKd=aX.x*255.;');s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform sampler2D tL,tP;varying vec2 vLU;varying float vKd;').replace('#include <map_fragment>','{float a=1.;if(vKd<30.||vKd>200.)a=1.;else if(vKd>100.)a=textureLod(tP,vLU,1.).a*1.4;else a=textureLod(tL,vLU,2.).a*1.7;if(a<.5)discard;}')};d.customProgramCacheKey=()=>'leafd';m.userData.depth=d;
  load();return m}
let started=0;function load(){if(started++)return;const L=new THREE.TextureLoader(),get=(f,s)=>L.loadAsync('assets/textures/'+f).then(t=>{if(s)t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping;t.anisotropy=4;return t});
  Promise.all([get('leaf.webp',true),get('leaf_n.webp')]).then(async([c,n])=>{LU.tL.value=c;LU.tM.value=n;while(!pictures().length)await new Promise(r=>setTimeout(r,30));bake(G.engine.r)}).catch(e=>console.warn('leaf atlas',e))}
// take the pictures: every tree from four sides, all in one draw list
function bake(r){const W=2048,H=1024,rt=new THREE.WebGLRenderTarget(W,H,{count:2,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter,magFilter:THREE.LinearFilter,anisotropy:4}),S=new THREE.Scene(),cam=new THREE.OrthographicCamera(),del=[];
  const VC=`uniform vec4 uC;uniform vec3 uV;`,put=`vec2 toCell(vec2 q){return vec2(uC.x+(q.x*.5+.5)*uC.z,uC.y+(q.y*.5+.5)*uC.w)*2.-1.;}`;
  const back=new THREE.PlaneGeometry(2,2);del.push(back);
  pictures().forEach((p,k)=>{const g=p.near.geo();del.push(g);const fir=/spruce/.test(p.id);for(let v=0;v<4;v++){const a=v*Math.PI/2,u={uC:{value:new THREE.Vector4(((k%4)*4+v)/PIC_COLS,1-(Math.floor(k/4)+1)/PIC_ROWS,1/PIC_COLS,1/PIC_ROWS)},uV:{value:new THREE.Vector3(a,p.w,p.h)},uB:{value:new THREE.Color().setRGB(...(fir?[.42,.47,.48]:[.47,.46,.46]))},...LU};
      const b=new THREE.ShaderMaterial({glslVersion:THREE.GLSL3,uniforms:u,depthTest:false,depthWrite:false,vertexShader:VC+put+'void main(){gl_Position=vec4(toCell(position.xy),0.,1.);}',fragmentShader:'layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;uniform vec3 uB;void main(){o0=vec4(uB,0.);o1=vec4(.5,.8,.5,.4);}',blending:THREE.NoBlending});
      const m=new THREE.ShaderMaterial({glslVersion:THREE.GLSL3,uniforms:u,side:THREE.DoubleSide,blending:THREE.NoBlending,vertexShader:VC+put+'in vec4 aT,aX;out vec4 vT,vX;out vec3 vN,vP;out vec2 vLU,vQ;void main(){float c=cos(uV.x),s=sin(uV.x);vec3 p=position;vQ=vec2(dot(p,vec3(c,0.,-s))/uV.y,(p.y+.05)/uV.z*2.-1.);vT=aT;vX=aX;vN=normal;vP=p;vLU=uv;gl_Position=vec4(toCell(vQ),-dot(p,vec3(s,0.,c))/30.,1.);}',
        fragmentShader:`layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;uniform sampler2D tL,tM;in vec4 vT,vX;in vec3 vN,vP;in vec2 vLU,vQ;${SNOWF}float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
        void main(){if(max(abs(vQ.x),abs(vQ.y))>.995)discard;float kd=vX.r*255.;vec3 t=vT.rgb*vT.rgb,c;float s=vX.g;vec2 lx=dFdx(vLU),ly=dFdy(vLU);vec3 N=normalize(vN);if(kd>200.)c=t*mix(vec3(.34,.40,.46),vec3(1.),vT.a);else{vec4 k=textureGrad(tL,vLU,lx*.5,ly*.5);if(kd>30.)${CUT('k.a','1024')}s=leafSnow(kd,textureGrad(tM,vLU,lx,ly).z,vX.g*.95,N.y,(h(floor(vP.xz*3.+vP.y*2.))-.5)*.3);c=mix(k.rgb*t*mix(vec3(.30,.36,.42),vec3(1.),vT.a),vec3(.74,.80,.88)*mix(vec3(.62,.72,.84),vec3(1.),vT.a),s);}
        o0=vec4(sqrt(c),1.);o1=vec4(N*.5+.5,s);}`});
      const B=new THREE.Mesh(back,b),M=new THREE.Mesh(g,m);B.renderOrder=0;M.renderOrder=1;B.frustumCulled=M.frustumCulled=false;S.add(B,M);del.push(b,m)}});
  const t0=r.getRenderTarget(),ac=r.autoClear,cc=new THREE.Color(),ca=r.getClearAlpha();r.getClearColor(cc);r.autoClear=true;r.setClearColor(0x77797a,0);r.setRenderTarget(rt);r.render(S,cam);r.setRenderTarget(t0);r.autoClear=ac;r.setClearColor(cc,ca);for(const d of del)d.dispose();
  LU.tP.value=rt.textures[0];LU.tQ.value=rt.textures[1];LU.baked=true;G.engine.shadowDirty?.()}
