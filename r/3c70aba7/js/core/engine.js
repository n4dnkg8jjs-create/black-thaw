// Renderer: one picture in linear light, a small bloom, one last pass that does everything else. Shadows: a still map that is kept
// and only redrawn when the sun or the player has moved on, things that move drawn on top, and a wide map for the far streets.
//   E.setScene(scene|null,camera?)   draw another set (cutscene, menu room) through the same pipeline; null = back to the city
//   E.grade.uSat/uVig/uTint...       writable; or E.gradeSet({sat,vig,tint,contrast}), E.gradeSet() for the defaults
//   E.dof=null|{d,k}                 soft background behind d metres, strength k (medium and high, close-ups only)
//   E.shadowDirty()                  something that never moves has gone (a lamp post fell): redraw the still map
//   mesh.userData.still=true         this caster never moves (or call E.still(mesh)). Batched meshes count as still unless userData.still===false;
//                                    everything else is drawn into the shadow every time
import * as THREE from 'three';
import {FullScreenQuad} from 'three/addons/postprocessing/Pass.js';
import {G} from './game.js';import {texReady,squeeze,cap as texCap} from './texgpu.js';
import {clamp} from './util.js';
// px: picture pixels per CSS pixel, mp: at most so many million, blm: size of the first bloom step (0 none), sf: size of the far shadow map (0 none), sh: draw moving shadows every n-th frame
export const QUALITY={low:{px:.85,mp:1.0,shadow:1024,range:30,bloom:0,ao:0,npc:15,cars:9,far:300,snow:2500,blm:8,sf:1024,sh:2,aa:0},medium:{px:1.25,mp:1.9,shadow:2048,range:42,bloom:1,ao:0,npc:26,cars:17,far:460,snow:5000,blm:4,sf:2048,sh:2,aa:0,dof:1},high:{px:1.5,mp:4.2,shadow:4096,range:60,bloom:1,ao:1,npc:38,cars:24,far:640,snow:9000,blm:4,sf:2048,sh:1,aa:4,dof:1}};
const STILL=5,FAR=330; // layer of things that never move; half the width of the far shadow map
// ---- shader parts of three that every lit material uses ----
const C=THREE.ShaderChunk;
// haze takes on the colour of the sun when you look towards it, and lies thicker near the ground
// normal maps packed by texgpu.js carry x in alpha and nothing in blue
C.normal_fragment_maps=C.normal_fragment_maps.replace('vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;','vec4 mapT=texture2D(normalMap,vNormalMapUv);vec3 mapN=mapT.xyz*2.-1.;if(mapT.b<.02){mapN.xy=mapT.ag*2.-1.;mapN.z=sqrt(max(0.,1.-dot(mapN.xy,mapN.xy)));}');
// bumps finer than a pixel make single pixels flash white under a lamp: where the normal jumps from one pixel to the next the surface counts as rougher
C.lights_physical_fragment=C.lights_physical_fragment.replace('material.roughness = min( material.roughness, 1.0 );',`material.roughness = min( material.roughness, 1.0 );
#if defined(USE_NORMALMAP)&&!defined(GLINTS)
 {vec3 nx=dFdx(normal),ny=dFdy(normal);float a=material.roughness*material.roughness;material.roughness=sqrt(sqrt(min(1.,a*a+min(.5*(dot(nx,nx)+dot(ny,ny)),.3))));}
#endif`);
C.fog_fragment=`#ifdef USE_FOG
 {float fo=fogDensity*vFogDepth;fo*=fo;vec3 fc=fogColor;
 #ifdef STANDARD
 {float wy=(vec4(-vViewPosition,0.)*viewMatrix).y,a=max(cameraPosition.y,0.)*.16,b=max(cameraPosition.y+wy,0.)*.16,q=b-a;fo+=fogDensity*vFogDepth*.55*(abs(q)<.01?exp(-a):(exp(-a)-exp(-b))/q);}
 #endif
 float fogFactor=1.-exp(-fo);
 #if defined(STANDARD)&&NUM_DIR_LIGHTS>0
 fc+=directionalLights[0].color*pow(max(dot(normalize(-vViewPosition),directionalLights[0].direction),0.),6.)*.045;
 #endif
 gl_FragColor.rgb=mix(gl_FragColor.rgb,fc,fogFactor);}
#endif`;
// a lamp that does not reach this spot costs nothing
C.lights_fragment_begin=C.lights_fragment_begin.replace(/(getPointLightInfo[\s\S]*?)RE_Direct\( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight \);/,'$1if(directLight.visible){RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );}')
 .replace(/(getSpotLightInfo[\s\S]*?)RE_Direct\( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight \);/,'$1if(directLight.visible){RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );}')
 .replace(/getShadow\( directionalShadowMap\[ i \],([^;]*?)vDirectionalShadowCoord\[ i \] \)/,'sunShadow( directionalShadowMap[ i ],$1vDirectionalShadowCoord[ i ] )');
C.shadowmap_pars_fragment+=`
#if defined(USE_SHADOWMAP)&&NUM_DIR_LIGHT_SHADOWS>0&&defined(SHADOWMAP_TYPE_PCF)
 uniform mediump sampler2DShadow uFarS;uniform mat4 uFarM;uniform vec2 uFarK;
 float sunShadow(sampler2DShadow map,vec2 size,float k,float bias,float rad,vec4 sc){vec3 c=sc.xyz/sc.w;vec2 e=abs(c.xy-.5);float m=max(e.x,e.y),near=1.,far=1.;float w=smoothstep(.5,.44,m);if(c.z>1.)w=0.;
  if(w>0.){vec2 t=1./size;float phi=interleavedGradientNoise(gl_FragCoord.xy)*PI2,r=rad*t.x;c.z+=bias;vec2 a=vec2(cos(phi),sin(phi))*r;
   near=(texture(map,c+vec3(a,0.))+texture(map,c+vec3(-a.y,a.x,0.)*.72)+texture(map,c-vec3(a,0.)*.86)+texture(map,c+vec3(a.y,-a.x,0.)*.5))*.25;}
  if(w<1.&&uFarK.x>0.){vec3 f=(uFarM*vec4(sc.xyz/sc.w,1.)).xyz;vec2 q=abs(f.xy-.5);float g=max(q.x,q.y);if(g<.5&&f.z<1.){far=(texture(uFarS,f+vec3(.35,.35,0.)*uFarK.y)+texture(uFarS,f-vec3(.35,.35,0.)*uFarK.y))*.5;far=mix(far,1.,smoothstep(.43,.5,g));}}
  return mix(1.,mix(far,near,w),k);}
#endif`;
const FARU={uFarS:{value:null},uFarM:{value:new THREE.Matrix4()},uFarK:{value:new THREE.Vector2()}};
FARU.uFarM.value.clone=function(){return this};FARU.uFarK.value.clone=function(){return this};
{const d=new THREE.DepthTexture(1,1,THREE.UnsignedShortType);d.compareFunction=THREE.LessEqualCompare;d.minFilter=d.magFilter=THREE.LinearFilter;d.clone=()=>d;FARU.uFarS.value=d}
for(const k of['standard','physical','lambert','phong','toon'])if(THREE.ShaderLib[k])Object.assign(THREE.ShaderLib[k].uniforms,FARU);
// ---- last pass ----
const VS='varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
const NUM='const vec3 LW=vec3(.2126,.7152,.0722);vec3 ok(vec3 c){return c.r+c.g+c.b<1e5?max(c,0.):vec3(0.);}\n';
// close-ups: what lies behind the sharp plane goes soft. uD = metres to the plane, strength, near, far
const COC=`uniform vec4 uD;uniform sampler2D tD;float coc(vec2 p){float z=uD.z*uD.w/(uD.w-texture2D(tD,p).r*(uD.w-uD.z));return clamp((z-uD.x-.35)/z*1.7,0.,1.)*uD.y;}`;
const DOF=`uniform sampler2D tC;uniform vec4 uR;uniform vec2 uP;varying vec2 vUv;
 vec3 T(vec2 p){vec3 c=texture2D(tC,p).rgb;c=clamp(c,0.,60.);return c/(1.+max(c.r,max(c.g,c.b)));}
 void main(){vec2 u=vUv*uR.xy,lim=uR.xy-uP;float C=coc(u);vec4 s=vec4(T(u),1.)*(C+.02);for(int i=0;i<18;i++){float f=(float(i)+.5)/18.,a=float(i)*2.39996;vec2 p=clamp(u+vec2(cos(a),sin(a))*sqrt(f)*uP*uR.z*max(C,.25),uP,lim);float w=coc(p);s+=vec4(T(p),1.)*w;}gl_FragColor=vec4(s.rgb/s.a,1.);}`;
const FINAL=`uniform sampler2D tC,tB,tA,tF;uniform float uDof;${COC}uniform vec4 uR;uniform vec2 uP;uniform float uHurt,uSat,uT,uVig,uDead,uExp,uBloom,uAO,uSharp,uContrast,uVis;uniform vec3 uTint;varying vec2 vUv;
 ${NUM}float h(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}
 // squeezed light: bright points do not eat their neighbours when averaged
 vec3 S(vec2 p){vec3 c=ok(texture2D(tC,clamp(p,uP*.5,uR.xy-uP*.5)).rgb);return c/(1.+max(c.r,max(c.g,c.b)));}
 float L(vec3 c){return sqrt(dot(c,LW));}
 vec3 fit(vec3 v){return(v*(v+.0245786)-.000090537)/(v*(.983729*v+.4329510)+.238081);}
 vec3 aces(vec3 c){const mat3 I=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777),O=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);return clamp(O*fit(I*(c*uExp/.6)),0.,1.);}
 void main(){vec2 u=vUv*uR.xy;vec3 M=S(u),a=S(u+vec2(-.5,-.5)*uP*1.02),b=S(u+vec2(.5,-.5)*uP*1.02),c0=S(u+vec2(-.5,.5)*uP*1.02),d0=S(u+vec2(.5,.5)*uP*1.02);
 float m=L(M),la=L(a),lb=L(b),lc=L(c0),ld=L(d0),lo=min(m,min(min(la,lb),min(lc,ld))),hi=max(m,max(max(la,lb),max(lc,ld)));vec3 t=M;
 if(hi-lo>max(.022,hi*.10)){vec2 g=vec2(lc+ld-la-lb,la+lc-lb-ld);float rd=max((la+lb+lc+ld)*.25*.12,.008),rm=1./(min(abs(g.x),abs(g.y))+rd);g=clamp(g*rm,-6.,6.)*uP;
  vec3 A=.5*(S(u+g*(1./3.-.5))+S(u+g*(2./3.-.5))),B=A*.5+.25*(S(u-g*.5)+S(u+g*.5));float lB=L(B);t=lB<lo||lB>hi?A:B;}
 else t=max(M+(M-(a+b+c0+d0)*.25)*uSharp,0.);
 float mx=max(t.r,max(t.g,t.b));vec3 c=t/max(1.-mx,.004);
 #ifdef AO
 c*=mix(1.,texture2D(tA,vUv).r,uAO);
 #endif
 if(uDof>.5){vec3 q=texture2D(tF,vUv).rgb;c=mix(c,q/max(1.-max(q.r,max(q.g,q.b)),.004),smoothstep(.01,.22,coc(u)));}
 c+=texture2D(tB,vUv).rgb*uBloom;c=aces(c);c=mix(c*12.92,1.055*pow(max(c,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,c));
 vec2 d=vUv-.5;float r=dot(d,d);float l=dot(c,LW);c=mix(vec3(l),c,uSat*(1.-uDead));c*=uTint;c=mix(c,c*c*(3.-2.*c),uContrast);
 // cold shadows, warm lights
 c*=mix(vec3(.90,.985,1.09),vec3(1.035,1.,.945),smoothstep(.10,.72,l));
 // the second heart: the world goes cold and still, what is lit stays
 c=mix(c,mix(vec3(l)*vec3(.62,.80,.98),c*1.15,smoothstep(.45,.85,l)),uVis*(.55+.45*smoothstep(.02,.35,r)));
 c*=1.-(uVig+uVis*.35)*smoothstep(.12,.62,r);c=mix(c,vec3(l*.55,l*.05,l*.04),uHurt*smoothstep(.06,.42,r));c+=(h(vUv*917.+uT)-.5)*.016;gl_FragColor=vec4(c,1.);}`;
const DOWN=`uniform sampler2D tC;uniform vec4 uR;uniform vec2 uP;uniform float uFirst;varying vec2 vUv;${NUM}
 vec3 S(vec2 p){return ok(texture2D(tC,clamp(p,uP,uR.xy-uP)).rgb);}
 void main(){vec2 u=vUv*uR.xy;vec3 a=S(u+uP*vec2(-1.,-1.)),b=S(u+uP*vec2(1.,-1.)),c=S(u+uP*vec2(-1.,1.)),d=S(u+uP);vec3 s;
 if(uFirst>.5){vec4 w=1./(1.+vec4(dot(a,LW),dot(b,LW),dot(c,LW),dot(d,LW)));s=(a*w.x+b*w.y+c*w.z+d*w.w)/dot(w,vec4(1.));float m=max(s.r,max(s.g,s.b));s*=min(1.,9./max(m,1e-3));m=dot(s,LW);s*=smoothstep(.85,1.35,m);}
 else s=(a+b+c+d)*.25;gl_FragColor=vec4(s,1.);}`;
const UP=`uniform sampler2D tC,tB;uniform vec2 uP;uniform float uK;varying vec2 vUv;
 void main(){vec3 s=texture2D(tC,vUv).rgb*4.;s+=(texture2D(tC,vUv+uP*vec2(1.,0.)).rgb+texture2D(tC,vUv-uP*vec2(1.,0.)).rgb+texture2D(tC,vUv+uP*vec2(0.,1.)).rgb+texture2D(tC,vUv-uP*vec2(0.,1.)).rgb)*2.;s+=texture2D(tC,vUv+uP).rgb+texture2D(tC,vUv-uP).rgb+texture2D(tC,vUv+uP*vec2(1.,-1.)).rgb+texture2D(tC,vUv+uP*vec2(-1.,1.)).rgb;gl_FragColor=vec4(texture2D(tB,vUv).rgb*(1.-uK)+s/16.*uK,1.);}`;
// contact shade from depth alone, half size, detail setting high only
const AOF=`uniform highp sampler2D tD;uniform vec4 uR;uniform vec2 uP;uniform vec4 uC;varying vec2 vUv;
 float z(vec2 p){float d=texture2D(tD,p).r*2.-1.;return 2.*uC.x*uC.y/(uC.y+uC.x-d*(uC.y-uC.x));}
 vec3 P(vec2 v){float d=z(v*uR.xy);return vec3((v*2.-1.)*uC.zw*d,-d);}
 void main(){vec3 p=P(vUv);if(-p.z>70.){gl_FragColor=vec4(1.);return;}vec2 t=uR.zw;vec3 a=P(vUv+vec2(t.x,0.))-p,b=p-P(vUv-vec2(t.x,0.)),c=P(vUv+vec2(0.,t.y))-p,d=p-P(vUv-vec2(0.,t.y));vec3 n=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(d.z)?c:d));
 float phi=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2832,o=0.;float ra=min(.62,.17*-p.z),sc=.62/ra;/* near the lens it looks round a finger, not round a room */float R=min(ra/(-p.z*uC.w),.16);for(int i=0;i<10;i++){float f=(float(i)+.5)/10.,q=phi+float(i)*2.4;vec2 w=vUv+vec2(cos(q)*uC.w/uC.z,sin(q))*R*f;vec3 v=(P(w)-p)*sc;float l=dot(v,v);o+=max(0.,dot(v,n)-.012-.0016*-p.z*sc)/(l+.02)*max(0.,1.-l*1.6);}
 float k=max(0.,1.-o*.30);gl_FragColor=vec4(mix(k*sqrt(k),1.,smoothstep(40.,70.,-p.z)));}`;
const AOB=`uniform sampler2D tC;uniform vec2 uP;varying vec2 vUv;void main(){float s=0.;for(int y=-1;y<=2;y++)for(int x=-1;x<=2;x++)s+=texture2D(tC,vUv+(vec2(x,y)-.5)*uP).r;gl_FragColor=vec4(s/16.);}`;
const pass=(f,u,defines={})=>new THREE.ShaderMaterial({uniforms:u,vertexShader:VS,fragmentShader:f,defines,depthTest:false,depthWrite:false,toneMapped:false,blending:THREE.NoBlending});
export function createEngine(canvas){
  const r=new THREE.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance',stencil:false,alpha:false});const gl=r.getContext();
  r.outputColorSpace=THREE.SRGBColorSpace;r.toneMapping=THREE.ACESFilmicToneMapping;r.toneMappingExposure=1;r.shadowMap.enabled=true;r.shadowMap.type=THREE.PCFShadowMap;r.info.autoReset=false;
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(62,1,.12,1200);scene.fog=new THREE.FogExp2(0xaab4bd,.004);camera.layers.enable(STILL);
  const sun=new THREE.DirectionalLight(0xffffff,2);sun.castShadow=true;sun.shadow.bias=-.0004;sun.shadow.normalBias=.05;sun.shadow.radius=1.6;scene.add(sun,sun.target);
  const hemi=new THREE.HemisphereLight(0xbfd0e0,0x6a6f75,.8);scene.add(hemi);
  const E={r,scene,camera,sun,hemi,scale:1,fps:60,gpuMs:0,stats:{still:0,far:0,move:0},pre:[]};E.dof=null;let q,rt=null,aoT=null,dofT=null,W=4,H=4,vw=4,vh=4,cur=scene,cam=camera;
  const v2=(x=0,y=0)=>new THREE.Vector2(x,y),v4=()=>new THREE.Vector4();
  // ---- targets ----
  const small=!!gl.getExtension('EXT_color_buffer_float');gl.getExtension('OES_texture_float_linear');
  const mk=(w,h,o={})=>new THREE.WebGLRenderTarget(w,h,{type:small?THREE.UnsignedInt101111Type:THREE.HalfFloatType,format:small?THREE.RGBFormat:THREE.RGBAFormat,depthBuffer:false,generateMipmaps:false,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,...o});
  const U={tC:{value:null},tB:{value:null},tA:{value:null},uR:{value:v4()},uP:{value:v2()},uHurt:{value:0},uSat:{value:1.10},uT:{value:0},uVig:{value:.26},uDead:{value:0},uTint:{value:new THREE.Color(1,1,1)},uExp:{value:1},uBloom:{value:.5},uAO:{value:.85},uSharp:{value:.35},uContrast:{value:.34},uVis:{value:0},tF:{value:null},tD:{value:null},uDof:{value:0},uD:{value:v4()}};
  const final=pass(FINAL,U),dofM=pass(COC+DOF,{tC:{value:null},tD:U.tD,uD:U.uD,uR:{value:v4()},uP:{value:v2()}}),down=pass(DOWN,{tC:{value:null},uR:{value:v4()},uP:{value:v2()},uFirst:{value:0}}),up=pass(UP,{tC:{value:null},tB:{value:null},uP:{value:v2()},uK:{value:.6}}),aoM=pass(AOF,{tD:{value:null},uR:{value:v4()},uP:{value:v2()},uC:{value:v4()}}),aoB=pass(AOB,{tC:{value:null},uP:{value:v2()}}),quad=new FullScreenQuad(final);
  const blackT=new THREE.DataTexture(new Uint8Array([0,0,0,255]),1,1);blackT.needsUpdate=true;
  E.grade=U;E.bloom={get strength(){return U.uBloom.value},set strength(v){U.uBloom.value=v}};
  E.gradeSet=(o={})=>{U.uSat.value=o.sat??1.10;U.uVig.value=o.vig??.26;U.uContrast.value=o.contrast??.34;U.uBloom.value=o.bloom??.5;if(o.tint!==undefined)U.uTint.value.set(o.tint);else U.uTint.value.setRGB(1,1,1)};
  let mips=[];const free=()=>{rt?.depthTexture?.dispose();rt?.dispose();aoT?.forEach(t=>t.dispose());dofT?.dispose();dofT=null;for(const m of mips){m.d.dispose();m.u?.dispose()}rt=aoT=null;mips=[]};
  function targets(){free();const d=q.ao||q.dof?new THREE.DepthTexture(W,H,THREE.UnsignedIntType):null;rt=mk(W,H,{depthBuffer:true,samples:q.aa,depthTexture:d});rt.scissorTest=true;
    if(q.ao){const o={format:THREE.RedFormat,type:THREE.UnsignedByteType};aoT=[mk(W>>1,H>>1,o),mk(W>>1,H>>1,o)]}
    for(let k=q.blm,i=0;k<=64&&i<5;k*=2,i++)mips.push({d:mk(Math.max(2,W/k|0),Math.max(2,H/k|0)),u:k*2<=64&&i<4?mk(Math.max(2,W/k|0),Math.max(2,H/k|0)):null});
    if(!!final.defines.AO!==!!q.ao){if(q.ao)final.defines.AO=1;else delete final.defines.AO;final.needsUpdate=true}view()}
  // the part of the picture in use: changing it costs nothing, so the resolution can follow the frame time closely
  function view(){vw=Math.max(16,Math.round(W*E.scale));vh=Math.max(16,Math.round(H*E.scale));E.vh=vh;if(rt){rt.viewport.set(0,0,vw,vh);rt.scissor.set(0,0,vw,vh)}U.uR.value.set(vw/W,vh/H,1/vw,1/vh);U.uP.value.set(1/W,1/H);U.uSharp.value=.30+.55*(1-E.scale)}
  E.resize=()=>{const w=Math.max(1,innerWidth),h=Math.max(1,innerHeight),pr=clamp(Math.min((devicePixelRatio||1)*(devicePixelRatio>1?1:Math.min(1,q.px)),q.px,Math.sqrt(q.mp*1e6/(w*h))),.4,2);r.setPixelRatio(pr);r.setSize(w,h,false);W=canvas.width;H=canvas.height;camera.aspect=w/h;camera.updateProjectionMatrix();if(cam!==camera&&cam.isPerspectiveCamera){cam.aspect=w/h;cam.updateProjectionMatrix()}targets()};
  E.setScene=(s,c)=>{cur=s||scene;cam=s?c||camera:camera;cam.layers.enable(STILL);if(cam!==camera&&cam.isPerspectiveCamera){cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()}key='';E.shadowDirty()};
  E.setQuality=name=>{q=QUALITY[name]||QUALITY.medium;texCap.scale=name==='low'?.5:1;E.q=q;E.name=name;const s=sun.shadow.camera;sun.shadow.mapSize.set(q.shadow,q.shadow);s.left=s.bottom=-q.range;s.right=s.top=q.range;s.near=1;s.far=260;s.updateProjectionMatrix();maps();E.resize()};
  // ---- shadows ----
  // SM.still: things that never move, kept; SM.live: that plus everything that moves; SM.far: still things, wide and coarse
  const SM={still:null,live:null,next:null,far:null,farN:null};const depth=(n,own)=>{const t=new THREE.WebGLRenderTarget(n,n,{format:THREE.RedFormat,type:THREE.UnsignedByteType,minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter});const d=t.depthTexture=own||new THREE.DepthTexture(n,n,THREE.UnsignedShortType);d.image.width=d.image.height=n;d.format=THREE.DepthFormat;d.compareFunction=THREE.LessEqualCompare;d.minFilter=d.magFilter=THREE.LinearFilter;return t};
  const fsun=new THREE.DirectionalLight();fsun.castShadow=true;fsun.shadow.bias=-.0012;fsun.shadow.normalBias=0;{const s=fsun.shadow.camera;s.left=s.bottom=-FAR;s.right=s.top=FAR;s.near=1;s.far=900}
  // A new still or far map is drawn in strips over several frames, next to the one in use, and takes over when it is whole. No single frame pays for all of it.
  const jsun=new THREE.DirectionalLight();jsun.castShadow=true;const jv=jsun.shadow._viewports[0];let job=null;const PARTS=4,PARTF=6;
  const strip=(s,P,to,n,R,near,far,pos,dir,D,k,N)=>{const c=jsun.shadow.camera;c.bottom=-R;c.top=R;c.left=-R+2*R*k/N;c.right=c.left+2*R/N;c.near=near;c.far=far;c.updateProjectionMatrix();jv.set(k/N,0,1/N,1);jsun.shadow.mapSize.set(n,n);jsun.shadow.map=to;jsun.position.copy(pos).addScaledVector(dir,D);jsun.target.position.copy(pos);jsun.updateMatrixWorld();jsun.target.updateMatrixWorld();
    proxy.l={mask:seeStill};if(k)r.clear=()=>{};try{orig.call(r.shadowMap,[jsun],s,P)}finally{r.clear=realClear;jsun.shadow.map=null}};
  const copyD=(from,to,n)=>{const a=bind(from),b=bind(to);if(!a||!b)return false;r.state.bindFramebuffer(gl.READ_FRAMEBUFFER,a);r.state.bindFramebuffer(gl.DRAW_FRAMEBUFFER,b);gl.disable(gl.SCISSOR_TEST);r.state.buffers.depth.setMask(true);gl.blitFramebuffer(0,0,n,n,0,0,n,n,gl.DEPTH_BUFFER_BIT,gl.NEAREST);r.state.bindFramebuffer(gl.READ_FRAMEBUFFER,null);return true};
  function maps(){for(const k in SM){SM[k]?.depthTexture.dispose();SM[k]?.dispose();SM[k]=null}SM.still=depth(q.shadow);SM.next=depth(q.shadow);SM.live=depth(q.shadow);job=null;sun.shadow.map=SM.live;if(q.sf){SM.far=depth(q.sf,FARU.uFarS.value);SM.farN=depth(q.sf);fsun.shadow.mapSize.set(q.sf,q.sf);fsun.shadow.map=SM.far;fsun.shadow.camera.updateProjectionMatrix();FARU.uFarK.value.set(0,1/q.sf)}else FARU.uFarK.value.set(0,1);farK='';key='';dirty=2;for(const k in SM)if(SM[k])r.initRenderTarget(SM[k])}   // must exist on the card before any lit thing is drawn, or the draw fails and the thing is missing
  const orig=r.shadowMap.render,realClear=r.clear.bind(r),bind=t=>{const p=r.properties.get(t);return p.__webglFramebuffer};let key='',farK='',dirty=2,frame=0,farT=0,manual=false;
  const seeStill=1<<STILL;
  const proxy=c=>new Proxy(c,{get:(t,k)=>k==='layers'?proxy.l:Reflect.get(t,k)});
  E.shadowDirty=()=>{dirty=2};const now={pos:new THREE.Vector3(),dir:new THREE.Vector3()};let fc=new THREE.Vector3(),fd=new THREE.Vector3();
  const M=new THREE.Matrix4();
  r.shadowMap.render=(lights,s,c)=>{if(!lights.length)return;if(s!==scene){orig.call(r.shadowMap,lights,s,c);return}
    const rest=lights.filter(l=>l!==sun);if(rest.length)orig.call(r.shadowMap,rest,s,c);if(!lights.includes(sun))return;if(!sun.shadow.autoUpdate&&!sun.shadow.needsUpdate)return;
    const sc=sun.shadow.camera;manual=sc.right!==q.range||sc.left!==-q.range;
    if(manual){const w=E.want;sun.target.position.copy(w.pos);sun.position.copy(w.pos).addScaledVector(w.dir,120);sun.target.updateMatrixWorld();sun.updateMatrixWorld();FARU.uFarK.value.x=0;sun.shadow.map=SM.live;key='';orig.call(r.shadowMap,[sun],s,c);return}
    const P=proxy(c),W=E.want,jump=key===''||Math.hypot(W.pos.x-now.pos.x,W.pos.y-now.pos.y,W.pos.z-now.pos.z)>q.range*1.2||W.dir.dot(now.dir)<.9995;frame++;
    const aim=()=>{sun.target.position.copy(now.pos);sun.position.copy(now.pos).addScaledVector(now.dir,120);sun.target.updateMatrixWorld();sun.updateMatrixWorld()};
    if(jump){now.pos.copy(W.pos);now.dir.copy(W.dir);key=E.sunKey;job=null;aim();proxy.l={mask:seeStill};sun.shadow.map=SM.still;orig.call(r.shadowMap,[sun],s,P);if(dirty>0)dirty--;E.stats.still++}
    else{aim();
      if(!job){if(key!==E.sunKey||dirty>0){if(dirty>0)dirty--;job={near:1,k:0,key:E.sunKey,pos:W.pos.clone(),dir:W.dir.clone()}}else if(q.sf&&farK!==''&&farK!==E.farKey)job={k:0,key:E.farKey,pos:E.farC.clone(),dir:E.sunQ.clone()}}
      if(job&&(q.sh<2||frame%q.sh)){const J=job;if(J.near){strip(s,P,SM.next,q.shadow,q.range,1,260,J.pos,J.dir,120,J.k,PARTS);if(++J.k>=PARTS){const t=SM.still;SM.still=SM.next;SM.next=t;now.pos.copy(J.pos);now.dir.copy(J.dir);key=J.key;job=null;aim();E.stats.still++;frame=0}}
        else{strip(s,P,SM.farN,q.sf,FAR,1,900,J.pos,J.dir,420,J.k,PARTF);if(++J.k>=PARTF){job=null;if(copyD(SM.farN,SM.far,q.sf)){fc.copy(J.pos);fd.copy(J.dir);farAim();farK=J.key;E.stats.far++}r.setRenderTarget(r.getRenderTarget());/* the copy left the wide map bound: without this the whole next picture went into it (one blink) */}}}
      if(q.sh>1&&frame%q.sh)return}
    // moving things over a copy of the still map
    proxy.l={mask:~seeStill};sun.shadow.map=SM.live;
    r.clear=()=>{if(!copyD(SM.still,SM.live,q.shadow))realClear()};
    try{orig.call(r.shadowMap,[sun],s,P)}finally{r.clear=realClear}E.stats.move++;
    // the first wide map is drawn whole
    if(q.sf&&farK===''){fc.copy(E.farC);fd.copy(E.sunQ);farAim();proxy.l={mask:seeStill};orig.call(r.shadowMap,[fsun],s,P);farK=E.farKey;E.stats.far++}
    if(q.sf&&farK){M.copy(sun.shadow.matrix).invert();FARU.uFarM.value.multiplyMatrices(fsun.shadow.matrix,M);FARU.uFarM.value.elements[14]-=.0014;FARU.uFarK.value.x=1}};
  const farAim=()=>{fsun.position.copy(fc).addScaledVector(fd,420);fsun.target.position.copy(fc);fsun.updateMatrixWorld();fsun.target.updateMatrixWorld();fsun.shadow.updateMatrices(fsun)};
  E.still=o=>{o.userData.still=true;o.layers.set(STILL);return o};
  // The merged city is never read again once the card has it: let go of the copy in memory (about 270 MB). Meshes that are read later set userData.keep; glass reads the windows.
  const slim=o=>{if(o.userData.slim||o.userData.keep||/_win$|_dgl$/.test(o.name))return;o.userData.slim=true;const n=o._geometryInfo.length;for(let i=0;i<n;i++)if(o._geometryInfo[i].active){o.getBoundingBoxAt(i,bb);o.getBoundingSphereAt(i,bs)}const g=o.geometry,l=[...Object.values(g.attributes)];if(g.index)l.push(g.index);for(const a of l)if(!a.isInterleavedBufferAttribute)a.onUpload(function(){this.array=new this.array.constructor(0)})};const bb=new THREE.Box3(),bs=new THREE.Sphere();
  r.domElement.addEventListener('webglcontextlost',()=>{const d=document.createElement('div');d.style.cssText='position:fixed;inset:0;z-index:9999;display:grid;place-items:center;background:#07090b;color:#c9d2d6;font:16px/1.5 sans-serif;text-align:center';d.textContent='The graphics card was reset. The game loads again from your last save.';document.body.append(d);setTimeout(()=>location.reload(),2500)});   // the city cannot be sent again: start from the last save
  let seen=0;const mark=()=>{if((seen=(seen+1)%60)!==1)return;scene.traverse(o=>{if(o.isBatchedMesh)slim(o);if(o.isBatchedMesh&&!o.renderOrder&&!o.material.transparent)o.renderOrder=/_ground/.test(o.name)?6:/^foliage|_snowg/.test(o.name)?4:/_win$/.test(o.name)?3:1;if(o.isMesh&&!o.customDepthMaterial&&o.material?.userData?.depth)o.customDepthMaterial=o.material.userData.depth;if(o.isMesh&&o.layers.mask!==seeStill&&(o.userData.still||o.isBatchedMesh&&o.userData.still!==false))E.still(o)})};
  // the near map covers what the camera looks at (most of it ahead, a little behind). Its place moves in steps of 8 m and the sun in steps of a quarter degree, so most frames can keep it
  const sx=new THREE.Vector3(),sy=new THREE.Vector3(),sd=new THREE.Vector3(),sc=new THREE.Vector3(),Y=new THREE.Vector3(0,1,0);E.sunQ=new THREE.Vector3(0,0,0);E.farC=new THREE.Vector3();E.sunKey=E.farKey='';let sunN=0,farN=0;const fq=new THREE.Vector3();
  E.want={pos:new THREE.Vector3(),dir:new THREE.Vector3(0,1,0)};E.held={a:1e9,b:0,c:0,s:-1,r:0,t:99};E.focus=(p,dir)=>{sd.copy(dir).normalize();if(sd.dot(E.sunQ)<.9999905){E.sunQ.copy(sd);sunN++}if(sd.dot(fq)<.99985){fq.copy(sd);farN++}sd.copy(E.sunQ);
    camera.getWorldDirection(sc).setY(0);const l=sc.length();sc.multiplyScalar(l>.05?q.range*.5/l:0).add(p);sx.crossVectors(Y,sd).normalize();sy.crossVectors(sd,sx);const g=(v,s)=>Math.round(v/s)*s,t=q.range*2/q.shadow,st=Math.round(8/t)*t,o=E.held;let a=g(sc.dot(sx),st),b=g(sc.dot(sy),st),c=g(sc.dot(sd),8);
    // looking around fast would ask for a new map almost every frame: keep the last one for a few frames while it still covers most of the view
    if(++o.t<8&&o.s===sunN&&o.r===q.range&&Math.hypot(a-o.a,b-o.b,c-o.c)<q.range*.45){a=o.a;b=o.b;c=o.c}else if(a!==o.a||b!==o.b||c!==o.c||o.s!==sunN||o.r!==q.range){o.a=a;o.b=b;o.c=c;o.s=sunN;o.r=q.range;o.t=0}
    E.sunKey=sunN+' '+a.toFixed(1)+' '+b.toFixed(1)+' '+c;sc.set(0,0,0).addScaledVector(sx,a).addScaledVector(sy,b).addScaledVector(sd,c);E.want.pos.copy(sc);E.want.dir.copy(sd);
    if(q.sf){const x=g(p.x,60),z=g(p.z,60);E.farC.set(x,0,z);E.farKey=farN+' '+x+' '+z}};
  // ---- keeping the frame rate ----
  // dynamic resolution looks at the typical frame, not at single hitches. When the graphics card can be timed it is only blamed for its own time
  const tq=gl.getExtension('EXT_disjoint_timer_query_webgl2');const Qs=[];let qOn=null;const T=new Float32Array(40),GT=[];let n=0,cool=3,fails=0,upT=-99,cap=1,bad=0;
  const timeStart=()=>{if(!tq||Qs.length>3)return;qOn=gl.createQuery();gl.beginQuery(tq.TIME_ELAPSED_EXT,qOn)},timeEnd=()=>{if(!qOn)return;gl.endQuery(tq.TIME_ELAPSED_EXT);Qs.push(qOn);qOn=null},timeRead=()=>{while(Qs.length&&gl.getQueryParameter(Qs[0],gl.QUERY_RESULT_AVAILABLE)){const o=Qs.shift();if(!gl.getParameter(tq.GPU_DISJOINT_EXT))GT.push(gl.getQueryParameter(o,gl.QUERY_RESULT)/1e6);gl.deleteQuery(o);if(GT.length>40)GT.shift()}};
  E.tick=dt=>{timeRead();cool-=dt;T[n++]=dt;if(n<40)return;n=0;T.sort();const mid=T[20];E.fps=1/mid;const gm=GT.length>12?[...GT].sort((a,b)=>a-b)[GT.length*.6|0]:0;E.gpuMs=gm;if(cool>0||document.visibilityState!=='visible'||G.settings.scale===false)return;const goal=(G.settings.fps?Math.max(1000/G.settings.fps,16.7):16.7),ms=mid*1000,old=E.scale,floor=E.name==='low'?.6:.62;let want=old;
    if(gm){if(gm>goal*.96||ms>goal*1.25&&gm>goal*.8)want=old*clamp(Math.sqrt(goal*.84/gm),.8,.97);else if(gm<goal*.68)want=old*clamp(Math.sqrt(goal*.80/gm),1.02,1.1)}
    else if(ms>goal*1.3){if(G.time-upT<20){fails++;cap=Math.max(old-.08,floor)}want=old*(ms>goal*1.8?.82:.92)}else if(ms<goal*1.08&&old<(fails>1?cap:1)){want=old+.05;upT=G.time}
    want=clamp(want,floor,1);bad=want<=floor+.01&&ms>goal*1.5&&(!gm||gm>goal)?bad+1:0;if(Math.abs(want-old)>.015){E.scale=want;view();cool=gm?.7:want>old?5:1.5}
    if(bad>4&&E.auto&&E.name!=='low'){bad=0;const k=E.name==='high'?'medium':'low';if(k==='low')E.auto=false;G.settings.quality=k;E.scale=.85;E.setQuality(k);cool=4;G.bus.emit('autoQuality',k)}};
  // a first guess from the graphics card, only when the player has not chosen
  E.guess=()=>{const x=gl.getExtension('WEBGL_debug_renderer_info'),g=x?gl.getParameter(x.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER)||'';E.gpu=g;
    if(/swiftshader|llvmpipe|software|basic render|mali|adreno|powervr|videocore/i.test(g)||/intel.*\bhd graphics|intel.*(4000|4[46]00|5[0-6]00|6000)\b|gma |radeon (hd|r[2-5])\b|geforce (gt )?[2-7]\d\dm?\b/i.test(g))return'low';
    if(/(rtx|rx) ?(20[678]|30[678]|40|50|5[67]00|66|67|68|69|7[6789]|90)\d*|apple m\d+ (pro|max|ultra)|apple m[3-9]\b|gtx (1070|1080)|arc.*a7/i.test(g))return'high';return'medium'};
  // build every shader the game will need while the loading picture is up, so nothing stops when you first walk outside
  // Pictures of models and materials, packed for the card (a fifth of the memory). Faces keep their full colour picture.
  // Pictures of models are packed (a quarter of the memory) once they have really been on the card. One that nobody has drawn stays a small file in memory.
  const pics=new Map(),want=new Set();let wantT=0;
  const wish=src=>{if(!pics.has(src))return;want.add(src);clearTimeout(wantT);wantT=setTimeout(()=>{const L=[];for(const q of want){const e=pics.get(q);for(const t of e.T)L.push([t,e.k]);pics.delete(q)}want.clear();squeeze(L).then(v=>{E.stats.packed=(E.stats.packed||0)+Math.round(v)})},700)};
  E.pack=()=>{const add=(t,k)=>{if(!t?.isTexture||t.isCompressedTexture||t.isRenderTargetTexture||t.isCanvasTexture&&!t.userData.once)return;const s=t.source;let e=pics.get(s);if(!e)pics.set(s,e={T:new Set(),k});if(k==='n')e.k='n';if(e.T.has(t))return;e.T.add(t);if(r.properties.get(t).__webglTexture)wish(s);else{const o=t.onUpdate;t.onUpdate=x=>{t.onUpdate=o||null;o?.(x);wish(t.source)}}};
    const see=(m,id)=>{if(!m||m.userData.rawN)return;for(const k of['map','normalMap','roughnessMap','metalnessMap','aoMap','emissiveMap'])if(m[k]&&!(k==='map'&&/^head/.test(id)))add(m[k],k==='normalMap'?'n':'c')};const go=(o,id)=>o.traverse(q=>q.material&&[q.material].flat().forEach(m=>see(m,id)));
    const A=G.assets;for(const id in A.models)go(A.models[id].scene,id);go(scene,'')};
  G.bus?.on?.('models',()=>E.pack());
  E.warm=async()=>{E.pack();await Promise.race([texReady(),new Promise(k=>setTimeout(k,12000))]);r.setRenderTarget(rt);let p;try{p=r.compileAsync(cur,cam)}finally{r.setRenderTarget(null)}await Promise.race([p,new Promise(k=>setTimeout(k,9000))])};
  const draw=(m,t)=>{quad.material=m;r.setRenderTarget(t);quad.render(r)};
  E.render=()=>{mark();r.info.reset();U.uT.value=(G.time*7)%10;U.uExp.value=r.toneMappingExposure;const ac=r.autoClear;timeStart();for(const f of E.pre)f(r);
    r.autoClear=true;r.setRenderTarget(rt);r.render(cur,cam);r.autoClear=false;
    if(aoT&&cam.isPerspectiveCamera){const y=Math.tan(cam.fov*Math.PI/360)/cam.zoom;U.uAO.value=.85*(E.aoK??1);aoM.uniforms.tD.value=rt.depthTexture;aoM.uniforms.uR.value.set(vw/W,vh/H,2/vw,2/vh);aoM.uniforms.uC.value.set(cam.near,cam.far,y*cam.aspect,y);draw(aoM,aoT[0]);aoB.uniforms.tC.value=aoT[0].texture;aoB.uniforms.uP.value.set(1/aoT[0].width,1/aoT[0].height);draw(aoB,aoT[1]);U.tA.value=aoT[1].texture}
    // E.dof={d,k}: only close-ups in talk and films set it
    const F=E.dof;U.uDof.value=0;U.tF.value=U.tD.value=blackT;if(F&&F.k>0&&q.dof&&cam.isPerspectiveCamera){dofT??=mk(W>>1,H>>1);U.uDof.value=1;U.uD.value.set(F.d,Math.min(1,F.k),cam.near,cam.far);U.tD.value=rt.depthTexture;const D=dofM.uniforms;D.tC.value=rt.texture;D.uR.value.set(vw/W,vh/H,vh*.021,0);D.uP.value.set(1/W,1/H);draw(dofM,dofT);U.tF.value=dofT.texture}
    let B=blackT;if(U.uBloom.value>0){const D=down.uniforms;mips.forEach((m,i)=>{const s=i?mips[i-1].d:rt;D.tC.value=s.texture;D.uFirst.value=i?0:1;if(i){D.uR.value.set(1,1,0,0);D.uP.value.set(.75/s.width,.75/s.height)}else{D.uR.value.copy(U.uR.value);D.uP.value.set(vw/W/m.d.width*.28,vh/H/m.d.height*.28)}draw(down,m.d)});
      let t=mips[mips.length-1].d;for(let i=mips.length-2;i>=0;i--){const m=mips[i],P=up.uniforms;P.tC.value=t.texture;P.tB.value=m.d.texture;P.uP.value.set(1/t.width,1/t.height);P.uK.value=.62;draw(up,m.u);t=m.u}B=t.texture}
    U.tC.value=rt.texture;U.tB.value=B;draw(final,null);timeEnd();r.autoClear=ac};
  {let w=0;addEventListener('resize',()=>{clearTimeout(w);w=setTimeout(()=>E.resize(),60)})}E.setQuality(G.settings.quality);return E}
