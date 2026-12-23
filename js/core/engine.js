// Renderer, post-processing and quality scaling.
import * as THREE from 'three';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {GTAOPass} from 'three/addons/postprocessing/GTAOPass.js';
import {FXAAShader} from 'three/addons/shaders/FXAAShader.js';
import {G} from './game.js';
import {clamp} from './util.js';
export const QUALITY={low:{px:.75,mp:.95,shadow:1024,range:32,bloom:0,ao:0,npc:15,cars:9,far:300,snow:2500},medium:{px:1,mp:2.1,shadow:2048,range:44,bloom:1,ao:0,npc:26,cars:17,far:460,snow:5000},high:{px:1.5,mp:4.2,shadow:4096,range:62,bloom:1,ao:1,npc:38,cars:24,far:640,snow:9000}};
const Grade={uniforms:{tDiffuse:{value:null},uHurt:{value:0},uSat:{value:1.10},uT:{value:0},uVig:{value:.42},uDead:{value:0},uTint:{value:new THREE.Color(1,1,1)}},
 vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`uniform sampler2D tDiffuse;uniform float uHurt,uSat,uT,uVig,uDead;uniform vec3 uTint;varying vec2 vUv;
 float h(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}
 void main(){vec2 d=vUv-.5;float r=dot(d,d);vec3 c=texture2D(tDiffuse,vUv).rgb;
 float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,uSat*(1.-uDead));c*=uTint;c=mix(c,c*c*(3.-2.*c),.34);
 // cold shadows, warm lights
 c*=mix(vec3(.90,.985,1.09),vec3(1.035,1.,.945),smoothstep(.10,.72,l));
 c*=1.-uVig*smoothstep(.12,.62,r);c=mix(c,vec3(l*.55,l*.05,l*.04),uHurt*smoothstep(.06,.42,r));c+=(h(vUv*917.+uT)-.5)*.018;gl_FragColor=vec4(c,1.);}`};
// haze takes on the colour of the sun when you look towards it
THREE.ShaderChunk.fog_fragment=`#ifdef USE_FOG
 {float fogFactor=1.-exp(-fogDensity*fogDensity*vFogDepth*vFogDepth);vec3 fc=fogColor;
 #if defined(STANDARD)&&NUM_DIR_LIGHTS>0
 fc+=directionalLights[0].color*pow(max(dot(normalize(-vViewPosition),directionalLights[0].direction),0.),6.)*.045;
 #endif
 gl_FragColor.rgb=mix(gl_FragColor.rgb,fc,fogFactor);}
#endif`;
export function createEngine(canvas){
  const r=new THREE.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance',stencil:false});
  r.outputColorSpace=THREE.SRGBColorSpace;r.toneMapping=THREE.ACESFilmicToneMapping;r.toneMappingExposure=1;r.shadowMap.enabled=true;r.shadowMap.type=THREE.PCFShadowMap;r.info.autoReset=false;
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(62,1,.08,1200);scene.fog=new THREE.FogExp2(0xaab4bd,.004);
  const sun=new THREE.DirectionalLight(0xffffff,2);sun.castShadow=true;sun.shadow.bias=-.0004;sun.shadow.normalBias=.05;sun.shadow.radius=1.25;scene.add(sun,sun.target);
  const hemi=new THREE.HemisphereLight(0xbfd0e0,0x6a6f75,.8);scene.add(hemi);
  const E={r,scene,camera,sun,hemi,scale:1,fps:60};let comp,grade,bloom,fxaa,ao,q;
  E.setQuality=name=>{q=QUALITY[name]||QUALITY.medium;E.q=q;E.name=name;sun.shadow.mapSize.set(q.shadow,q.shadow);sun.shadow.map?.dispose();sun.shadow.map=null;const s=sun.shadow.camera;s.left=s.bottom=-q.range;s.right=s.top=q.range;s.near=1;s.far=260;s.updateProjectionMatrix();build();E.resize()};
  function build(){comp?.dispose();const rt=new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType,samples:q===QUALITY.high?4:0});comp=new EffectComposer(r,rt);comp.addPass(new RenderPass(scene,camera));ao=null;
    if(q.ao){ao=new GTAOPass(scene,camera,4,4);ao.blendIntensity=.8;ao.updateGtaoMaterial({radius:.5,distanceExponent:1.5,thickness:1,scale:1,samples:8});comp.addPass(ao)}
    bloom=null;if(q.bloom){bloom=new UnrealBloomPass(new THREE.Vector2(4,4),.28,.55,1.05);bloom.materialHighPassFilter.fragmentShader=bloom.materialHighPassFilter.fragmentShader.replace('vec4 texel = texture2D( tDiffuse, vUv );','vec4 texel = texture2D( tDiffuse, vUv );if(any(isnan(texel))||any(isinf(texel)))texel=vec4(0.);{float mx=max(texel.r,max(texel.g,texel.b));texel.rgb*=min(1.,9./max(mx,1e-3));}');comp.addPass(bloom)}
    comp.addPass(new OutputPass());grade=new ShaderPass(Grade);comp.addPass(grade);fxaa=new ShaderPass(FXAAShader);comp.addPass(fxaa);E.grade=grade.uniforms;E.bloom=bloom}
  E.resize=()=>{const w=innerWidth,h=innerHeight,p=Math.min((devicePixelRatio||1)*q.px,2,Math.sqrt(q.mp*1e6/(w*h)))*E.scale;const pr=clamp(p,.4,2);r.setPixelRatio(pr);r.setSize(w,h,false);comp.setPixelRatio(pr);comp.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix();fxaa.uniforms.resolution.value.set(1/(w*pr),1/(h*pr))};
  // dynamic resolution keeps the frame time steady: reacts to the typical frame, not to single hitches, and stops hunting up and down
  const T=new Float32Array(60);let n=0,cool=3,fails=0,up=0,cap=0;E.tick=dt=>{cool-=dt;T[n++]=dt;if(n<60)return;n=0;T.sort();const mid=T[30];E.fps=1/mid;if(cool>0||document.visibilityState!=='visible'||G.settings.scale===false)return;const goal=G.settings.fps?Math.max(1/G.settings.fps,1/60):1/60,old=E.scale;
    if(mid>goal*1.3){if(up>0&&G.time-up<20){fails++;cap=Math.max(old-.12,.55)}E.scale=Math.max(.55,old*(mid>goal*1.8?.8:.9))}else if(mid<goal*1.08&&old<(fails>1?cap:1)){E.scale=Math.min(1,old+.08);up=G.time}
    if(old!==E.scale){E.resize();cool=up===G.time?6:2.5}else if(E.scale<=.56&&mid>goal*1.9&&E.auto&&E.name!=='low'){E.auto=false;G.settings.quality='low';E.scale=.9;E.setQuality('low');cool=4;G.bus.emit('autoQuality','low')}};
  // a first guess from the graphics card, only when the player has not chosen
  E.guess=()=>{const x=r.getContext().getExtension('WEBGL_debug_renderer_info'),g=x?r.getContext().getParameter(x.UNMASKED_RENDERER_WEBGL):'';E.gpu=g;if(/swiftshader|llvmpipe|software|basic render/i.test(g)||/intel.*(hd|uhd) graphics/i.test(g)&&!/iris|arc/i.test(g)||/mali|adreno [1-6]\d\d|powervr/i.test(g))return'low';if(/(rtx|rx) ?(20[78]|30[678]|40|50|67|68|69|7[789]|90)\d*|apple m[1-9] (pro|max|ultra)/i.test(g))return'high';return'medium'};
  // build every shader the game will need while the loading picture is up, so nothing stops when you first walk outside
  E.warm=async()=>{const rt=comp.readBuffer;r.setRenderTarget(rt);let p;try{p=r.compileAsync(scene,camera)}finally{r.setRenderTarget(null)}await Promise.race([p,new Promise(q=>setTimeout(q,9000))])};
  // the shadow map covers what the camera looks at (most of it ahead, a little behind) and moves in whole texels of its own, so edges stay still
  const sx=new THREE.Vector3(),sy=new THREE.Vector3(),sd=new THREE.Vector3(),sc=new THREE.Vector3(),UP=new THREE.Vector3(0,1,0);
  E.focus=(p,dir)=>{const t=q.range*2/q.shadow;camera.getWorldDirection(sc).setY(0);const l=sc.length();sc.multiplyScalar(l>.05?q.range*.55/l:0).add(p);sd.copy(dir).normalize();sx.crossVectors(UP,sd).normalize();sy.crossVectors(sd,sx);
    const a=sc.dot(sx),b=sc.dot(sy);sc.addScaledVector(sx,Math.round(a/t)*t-a).addScaledVector(sy,Math.round(b/t)*t-b);sun.target.position.copy(sc);sun.position.copy(sc).addScaledVector(sd,120);sun.target.updateMatrixWorld()};
  E.render=()=>{r.info.reset();grade.uniforms.uT.value=(G.time*7)%10;comp.render()};
  {let w=0;addEventListener('resize',()=>{clearTimeout(w);w=setTimeout(()=>E.resize(),60)})}E.setQuality(G.settings.quality);return E}
