// World materials. Two families:
//  M       plain three.js materials by name (interiors, effects, missions)
//  BUCKET  the street materials used through kit.js. Vertices carry tint, shade, roughness, metal, glow and stains, so the whole
//          city needs only a dozen programs. Snow, damp, streaks and wide colour variation are added in the shader.
import * as THREE from 'three';
import {tex} from '../core/assets.js';
import {G} from '../core/game.js';
import {gpuTex,RELIEF} from '../core/texgpu.js';import {leafMat} from './leaf.js';
import {REFL,RU,carGlass} from './reflect.js';
export {carGlass,REFL,RU};
import {D_PARS,DU,glowOf,loadDetail,mat,detail,dress,layerOf,DET} from './detail.js';
export {mat,detail,dress,layerOf,glowOf,DET,DU};
export const U={snow:{value:.8},night:{value:0},wet:{value:0},time:{value:0},dk:{value:[0,1,2,3,4].map(()=>new THREE.Vector4(1,1,-1,-1))},dkS:{value:[-9,-9,-9,-9,-9]},dkK:{value:0},dim:{value:0}};// dim: how dark it is where he is. dk, dkK: the part of town without power and how far the cut has got, block by block from the east (js/world/power.js)
// one small picture of random numbers for every surface: reading it is several times cheaper than working the noise out
{const R=new Uint8Array(65536);let q=1234567;for(let i=0;i<65536;i++){q=(q*1103515245+12345)&0x7fffffff;R[i]=q>>16&255}const t=new THREE.DataTexture(R,256,256,THREE.RedFormat);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=t.minFilter=THREE.LinearFilter;t.unpackAlignment=1;t.needsUpdate=true;t.clone=()=>t;THREE.ShaderLib.standard.uniforms.uNz=THREE.ShaderLib.physical.uniforms.uNz={value:t};U.nz={value:t}}
const NOISE=`float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
uniform sampler2D uNz;float vn(vec2 p){vec2 i=floor(p),f=fract(p);return textureLod(uNz,(i+f*f*(3.-2.*f)+.5)/256.,0.).r;}`;
export function snowy(m,amt=1){m.onBeforeCompile=s=>{s.uniforms.uSnow=U.snow;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vWN,vWP;').replace('#include <worldpos_vertex>',`#include <worldpos_vertex>
 vec3 _n=objectNormal;vec4 _p=vec4(transformed,1.);
 #ifdef USE_INSTANCING
 _n=mat3(instanceMatrix)*_n;_p=instanceMatrix*_p;
 #endif
 vWN=normalize(mat3(modelMatrix)*_n);vWP=(modelMatrix*_p).xyz;`);
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform float uSnow;varying vec3 vWN,vWP;'+NOISE).replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
 float _s=smoothstep(.5,.9,vWN.y+(vn(vWP.xz*1.7)-.5)*.5)*clamp(uSnow*${amt.toFixed(2)}*1.35-.35+vn(vWP.xz*.6)*.35,0.,1.)*step(-20.,vWP.y);
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.80,.85,.91),_s);roughnessFactor=mix(roughnessFactor,.92,_s);`)};m.customProgramCacheKey=()=>'snow'+amt;return m}
const std=(id,o={},s=1,amt=1)=>{const m=new THREE.MeshStandardMaterial({map:tex(id+'_c.jpg',true),normalMap:tex(id+'_n.jpg'),roughnessMap:tex(id+'_r.jpg'),roughness:1,metalness:0,...o});m.normalScale.set(.6,.6);return amt?snowy(m,amt):m};
const flat=(c,o={},amt=1)=>{const m=new THREE.MeshStandardMaterial({color:c,roughness:.8,...o});return amt?snowy(m,amt):m};
export const M={},BUCKET={},KEYS={};
// painted keys: colour, roughness, metal, glow (1-99 follows the street lighting, 100+ always on)
const PAINT={trim:[0xb3aea2],trimD:[0x363c42,.7],stoneP:[0x8b8e8b],dark:[0x23282d,.6],concrete0:[0x7d8183,.9],jay:[0x3d444b,.7],jayD:[0x1d2125,.55],copper:[0x5d8178,.7],red:[0x7c2f2a],blue:[0x34506a],yellow:[0xb28a35],green:[0x46574d],white:[0xd2d5d6],cream:[0xcabf9f],ochre:[0xa5813f],
 gmetal:[0x6d757c,.5,.5],steel:[0x8f979d,.4,.65],iron:[0x2b3034,.55,.3],brass:[0xa98444,.4,.6],zinc:[0x868e94,.5,.4],woodP:[0x5f4836,.75],woodL:[0x8a6c4e,.8],rubber:[0x1c1e20,.9],canvas:[0x8a8468,.95],sand:[0x857a62,.98],olive:[0x4d5344,.9],orange:[0xa9592c,.75],
 lamp:[0xffc58a,.4,0,70],lampW:[0xdfeaff,.4,0,72],redL:[0xff2a1c,.4,0,150],greenL:[0x38d078,.4,0,120],glassD:[0x1a2228,.1,.5],leafR:[0x7a3f26,.9],leafO:[0x99703a,.9],leafB:[0x5d4330,.9],straw:[0x9c8a62,.95],barkP:[0x4d4239,.95],barkW:[0xc9c6bd,.85],paper:[0xc9c3b0,.9],bagB:[0x24272b,.45],bagW:[0xb9bdbf,.6],ice:[0xb9d3df,.12],glow:[0xffffff,.13,.38,20]};
// which grain the painted keys carry
const GRAIN={woodP:'wood',woodL:'wood',rubber:'rubber',canvas:'canvas',steel:'steel',gmetal:'metal',iron:'iron',zinc:'metal',copper:'iron',paper:'paper',bagB:'plastic',red:'metal',blue:'metal',yellow:'metal',green:'metal',olive:'metal',orange:'metal',jay:'metal',dark:'metal',concrete0:'concrete',stoneP:'concrete',brass:'steel'};
const TINT={stone:0xcfccc4,marble:0xd4dae4,plaster:0xe4e2e0,concrete:0xdcdcda,panel:0xd6d8d6};
const TEXED={brick:[.92],brick2:[.92],plaster:[.92],stone:[.88],concrete:[.92],panel:[.92,0,'concrete_panel'],corr:[.6,.3,'corrugated'],metal:[.5,.5],marble:[.7],rust:[.9,.2],roof:[.62],wood:[.85],rock:[.92]};
const VERT=s=>{s.uniforms.uDk=U.dk;s.uniforms.uDkS=U.dkS;s.uniforms.uDkK=U.dkK;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 aT,aX;varying vec4 vT,vX;varying vec3 vWN,vWP;').replace('#include <worldpos_vertex>',`#include <worldpos_vertex>
 {vec3 _n=normal;vec4 _p=vec4(transformed,1.);
 #ifdef USE_BATCHING
 _n=mat3(batchingMatrix)*_n;_p=batchingMatrix*_p;
 #endif
 vWN=normalize(mat3(modelMatrix)*_n);vWP=(modelMatrix*_p).xyz;vT=aT;vX=aX;}`)};
export const POWER='uniform vec4 uDk[5];uniform float uDkS[5];uniform float uDkK;float power(vec3 p){float o=1.;if(uDkK>.5)for(int i=0;i<5;i++){vec2 a=step(uDk[i].xy,p.xz)*step(p.xz,uDk[i].zw);/* block after block, see order() in power.js */vec2 c=floor((p.xz+420.)/84.)*84.-378.;float u=uDkS[i]-(uDk[i].z-clamp(c.x,uDk[i].x,uDk[i].z))*.0062-fract(c.x*.0137+c.y*.0071+.5)*.55;o*=1.-a.x*a.y*max(step(0.,u),.8*step(-.42,u)*step(u,-.29));}return o;}';
const HEAD='#include <common>\nuniform float uSnow,uNight;varying vec4 vT,vX;varying vec3 vWN,vWP;'+POWER+NOISE;
// cold fill in the shade, a warm edge in the light, and grains that catch the sun close to the eye
// the shade is not even: the low southern sky is brighter than the north, east a little more than west. Without it a corner in shade has no edge.
const SNOWLIT=`{reflectedLight.indirectDiffuse*=1.+(vWN.z*.21+vWN.x*.08)*(1.-.45*uNight);float sp=max(reflectedLight.directSpecular.r,max(reflectedLight.directSpecular.g,reflectedLight.directSpecular.b));reflectedLight.directSpecular*=1./(1.+sp*1.6); // the low sun on wet stone, rolled off so it does not white out the street\n float dl=dot(reflectedLight.directDiffuse,vec3(.33));vec3 cool=mix(vec3(.80,.98,1.24),vec3(1.),clamp(dl*1.5,0.,1.));reflectedLight.indirectDiffuse*=mix(vec3(1.),cool,SNW);
 vec3 vv=cameraPosition-vWP;float dd=length(vv);if(dd<16.){vec2 q=floor(vWP.xz*70.+vWP.y*31.);float g=h21(q),a=h21(q+floor(vv.xz/dd*22.));totalEmissiveRadiance+=vec3(.9,.95,1.)*step(.985,g)*step(.8,a)*SNW*(1.-dd/16.)*(.10+clamp(dl,0.,1.6)*.85);}}`;
// colour and relief (slope + roughness) of a tiling surface, packed small
const SET={};const pbr=(f,size)=>SET[f]??={c:gpuTex(`assets/textures/${f}_c.jpg`,{srgb:true,size,aniso:6}),r:gpuTex([`assets/textures/${f}_n.jpg`,`assets/textures/${f}_r.jpg`],{size,aniso:3})};
const BEND=RELIEF+`vec3 bend(vec3 N,vec2 uv,vec2 g){vec3 e0=dFdx(-vViewPosition),e1=dFdy(-vViewPosition),p1=cross(e1,N),p0=cross(N,e0);vec2 x=dFdx(uv),y=dFdy(uv);vec3 T=p1*x.x+p0*y.x,B=p1*x.y+p0*y.y;float d=max(dot(T,T),dot(B,B));return d>0.?normalize(N+(T*g.x+B*g.y)*inversesqrt(d)):N;}`;
export function surf(id,o={},wall=true){const T=TEXED[id],f=T?.[2]||id,P=T&&pbr(f,1024);const m=new THREE.MeshStandardMaterial({...(T?{map:P.c}:{}),...o});
  m.onBeforeCompile=s=>{if(T)s.uniforms.uRl={value:P.r};s.uniforms.uSnow=U.snow;s.uniforms.uNight=U.night;VERT(s);const det=id==='paint';if(det){Object.assign(s.uniforms,{dC:DU.dC,dN:DU.dN,dOn:DU.dOn});s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vDP,vDN;').replace('#include <begin_vertex>','#include <begin_vertex>\n vDP=position;vDN=normal;');s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>\n vec3 dNrm=normalize(vNormal);float dRgh=0.;if(vX.z>.786){vec3 c;dNrm=detailMap(vX.z*255.-201.,vDP,vDN,-vViewPosition,dNrm,1.,c,dRgh);diffuseColor.rgb*=c;}`).replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n normal=normalize(normal+dNrm-normalize(vNormal));')}s.fragmentShader=s.fragmentShader.replace('#include <common>',HEAD+(det?'\nvarying vec3 vDP,vDN;'+D_PARS:'')+(T?'\nuniform sampler2D uRl;vec3 rl;'+BEND:'')).replace('#include <map_fragment>',`#include <map_fragment>
 diffuseColor.rgb*=vT.rgb*vT.rgb*mix(.35,1.,vT.a);float wl=1.-abs(vWN.y);vec2 wq=vWP.xz+vWP.y*vec2(.31,.17);
 ${wall?`{float mac=vn(wq*.13)*.6+vn(wq*.43+7.)*.4;diffuseColor.rgb*=.84+.30*mac;diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.05,1.,.92),vn(wq*.09+31.)*.5);
 float along=dot(vWP.xz,vec2(vWN.z,-vWN.x));float gy=vWP.y-.15,dn=vn(vec2(along*.9,3.))*.8+vn(vec2(along*3.1,gy*2.))*.35;float damp=wl*smoothstep(1.35,.15,gy-dn)*step(-20.,vWP.y);diffuseColor.rgb*=mix(vec3(1.),vec3(.60,.63,.64),damp);
 float sk=vX.w*smoothstep(.30,.80,vn(vec2(along*5.5,vWP.y*.28))*.7+vn(vec2(along*13.,vWP.y*.5))*.3);diffuseColor.rgb*=1.-.55*sk;
 float spl=wl*smoothstep(.36,.02,gy-vn(vec2(along*2.3,9.))*.34)*uSnow*smoothstep(-.10,-.01,vWP.y);/* kicked up from a pavement: not on the quay walls below it */diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.62,.67,.73),spl*.72);}`:`diffuseColor.rgb*=.90+.20*vn(wq*1.9+vWP.y*1.3);`}`)
   .replace('#include <normal_fragment_maps>',T?'normal=bend(normal,vMapUv,rl.xy*.95*(1.-SNW*.8));':'#include <normal_fragment_maps>').replace('#include <roughnessmap_fragment>',`${T?'rl=relief(texture2D(uRl,vMapUv));':''}float roughnessFactor=clamp(vX.r+${det?'dRgh+':''}${T?'rl.z*1.15+':''}${wall?'(vn(wq*2.)-.5)*.10':'(vn(wq*5.)-.5)*.10'},.05,1.);
 float SNW=smoothstep(.52,.88,vWN.y+(vn(vWP.xz*1.7)-.5)*.45+(vn(vWP.xz*6.1)-.5)*.18)*clamp(uSnow*1.35-.35+vn(vWP.xz*.6)*.35,0.,1.)*step(-20.,vWP.y)*max(step(vX.z,.01),step(.786,vX.z))*${wall?'1.':'smoothstep(.2,.6,vT.a)'};diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.78,.84,.91),SNW);roughnessFactor=mix(roughnessFactor,.9,SNW);`)
   .replace('#include <metalnessmap_fragment>','float metalnessFactor=vX.g*(1.-SNW);')
   .replace('#include <emissivemap_fragment>',`{float e=vX.z*255.;if(e>.5&&e<200.5){float on=1.-smoothstep(.35,.75,1.-uNight);totalEmissiveRadiance+=power(vWP)*diffuseColor.rgb*(e<100.?on*6.5*(e/70.):e<160.?1.1:2.2);diffuseColor.rgb*=.5;}}`)
   .replace('#include <aomap_fragment>',SNOWLIT)};m.customProgramCacheKey=()=>'surf4'+(wall?1:0)+(id==='paint'?'d':'')+(T?'t':'');return m}
// sculpted snow: caps, banks, drifts, roof loads
// both sides: caps and roof snow are thin sheets, seen from below under eaves and bridges
function snowGeo(){const P=pbr('snow',1024),m=new THREE.MeshStandardMaterial({map:P.c,roughness:.88,side:THREE.DoubleSide});m.onBeforeCompile=s=>{s.uniforms.uRl={value:P.r};s.uniforms.uSnow=U.snow;s.uniforms.uNight=U.night;VERT(s);s.fragmentShader=s.fragmentShader.replace('#include <common>',HEAD+'\nuniform sampler2D uRl;'+RELIEF).replace('#include <map_fragment>',`float SNW=1.;vec3 aw=pow(abs(vWN),vec3(4.));aw/=aw.x+aw.y+aw.z;vec2 uy=vWP.xz*.30,ux=vWP.zy*.30,uz=vWP.xy*.30;diffuseColor.rgb*=(texture2D(map,uy)*aw.y+texture2D(map,ux)*aw.x+texture2D(map,uz)*aw.z).rgb;
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.80,.86,.92),.4)*vT.rgb*vT.rgb*mix(vec3(.50,.60,.74),vec3(1.),vT.a);diffuseColor.rgb*=.94+.10*vn(vWP.xz*.8+vWP.y);
 float dirt=vX.w*smoothstep(.35,.75,vn(vWP.xz*2.6+vWP.y*3.)*.6+vn(vWP.xz*7.+vWP.y*9.)*.4);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.23,.235,.24),dirt*.75);if(!gl_FrontFacing)diffuseColor.rgb*=vec3(.50,.54,.60);`).replace('#include <normal_fragment_maps>',`{float fd=1.-smoothstep(14.,45.,distance(cameraPosition,vWP));vec3 qy=relief(texture2D(uRl,uy)),qx=relief(texture2D(uRl,ux)),qz=relief(texture2D(uRl,uz));vec3 wn=normalize(vWN+(vec3(qy.x,0.,qy.y)*aw.y+vec3(0.,qx.y,qx.x)*aw.x+vec3(qz.x,qz.y,0.)*aw.z)*.34*fd);if(!gl_FrontFacing)wn=-wn;normal=normalize((viewMatrix*vec4(wn,0.)).xyz);}`).replace('#include <aomap_fragment>',SNOWLIT)};m.customProgramCacheKey=()=>'snowg3';return m}
// ground: aT = asphalt, slabs, cobbles weights + shade; aX = snow cover, wet, trodden, dirt
function ground(){const m=new THREE.MeshStandardMaterial({roughness:.9});m.onBeforeCompile=s=>{s.uniforms.uSnow=U.snow;s.uniforms.uNight=U.night;for(const[u,f]of[['a','asphalt'],['b','sidewalk'],['c','cobble'],['s','snow'],['t','snow_trodden']]){const P=pbr(f,1024);s.uniforms['c_'+u]={value:P.c};s.uniforms['n_'+u]={value:P.r}}
  VERT(s);s.fragmentShader=s.fragmentShader.replace('#include <common>',HEAD+'\nuniform sampler2D c_a,n_a,c_b,n_b,c_c,n_c,c_s,n_s,c_t,n_t;'+RELIEF).replace('#include <map_fragment>',`vec2 p=vWP.xz;vec3 w=vT.rgb/max(.01,vT.r+vT.g+vT.b);
 vec3 base=texture2D(c_a,p/5.).rgb*w.x+texture2D(c_b,p/3.).rgb*w.y+texture2D(c_c,p/3.4).rgb*w.z;vec3 bn=relief(texture2D(n_a,p/5.)*w.x+texture2D(n_b,p/3.)*w.y+texture2D(n_c,p/3.4)*w.z);
 float far=smoothstep(12.,60.,distance(cameraPosition,vWP));float n1=vn(p*.42),n2=vn(p*1.35+5.),n3=vn(p*4.3),n4=vn(p*13.);float n=n1*.34+n2*.30+n3*.24+n4*.12;float lum=dot(base,vec3(.33));
 float cov=vX.r*mix(.72,1.08,uSnow);float SNW=smoothstep(.0,.13+.1*far,cov*1.24-n-(lum-.2)*.22);float thin=smoothstep(.0,.27,cov*1.24-n+(n4-.5)*.10*(1.-far));
 float wet=clamp(vX.g*1.5-.35+n2*.5*step(.01,vX.g)+(1.-smoothstep(.0,.22,cov*1.24-n+.22))*0.,0.,1.);base*=.90+.22*vn(p*.07+3.);base*=mix(vec3(1.),vec3(.50,.53,.57),wet);
 float tr=smoothstep(.36,.56,vX.b*1.2+(n2-.5)*.42+((n3-.5)*.34+(n4-.5)*.22)*(1.-far));vec2 tu=p/6.,tv=vec2(p.x*.83-p.y*.55,p.x*.55+p.y*.83)/6.+.37;float tk=smoothstep(.42,.58,n1);vec3 tn=mix(relief(texture2D(n_t,tu)),relief(texture2D(n_t,tv))*mat3(.83,-.55,0.,.55,.83,0.,0.,0.,1.),tk);vec3 sc=mix(texture2D(c_s,p/4.).rgb,mix(texture2D(c_t,tu).rgb,texture2D(c_t,tv).rgb,tk),tr);vec3 sn=mix(relief(texture2D(n_s,p/4.)),tn,tr);sc=mix(sc,vec3(.80,.86,.92),.25)*(.93+.12*vn(p*.05+9.))*(.95+.08*n1);
 float dirt=vX.a*(.35+.65*smoothstep(.3,.7,n2*.6+n3*.4));sc=mix(sc,vec3(.30,.31,.32),dirt*.62);sc*=mix(vec3(.62,.68,.76),vec3(1.),thin);
 // slush: half-melted grey porridge along the edge of the snow on the road. ice: smooth dark patches where melt water froze again
 float slu=smoothstep(.10,.55,SNW)*(1.-smoothstep(.62,.97,SNW))*w.x*(1.-far*.6);float ice=smoothstep(.60,.72,vn(p*.21+31.))*(1.-SNW)*(1.-slu)*smoothstep(.15,.6,uSnow);
 base=mix(base,base*.62+vec3(.045,.060,.075)*(.6+.8*n4),ice*.8);// churned earth (weights that add up to half): dark brown, lumpy, with flat black pools
 float mud=1.-smoothstep(.55,.95,vT.r+vT.g+vT.b),pool=mud*smoothstep(.50,.60,n1*.62+n2*.38)*smoothstep(.3,.7,vX.g);{float clod=dot(texture2D(c_t,p/2.3).rgb,vec3(.33));vec3 mc=mix(vec3(.062,.050,.040),vec3(.150,.122,.096),clamp(clod*1.1-.25+(n3-.5)*.5,0.,1.));mc=mix(mc,vec3(.030,.031,.034),pool);base=mix(base,mc,mud*.92);bn=mix(bn,mix(tn*2.1,vec3(0.),pool),mud);ice*=1.-mud*.7;}
 vec3 gc=mix(mix(base,sc,SNW),vec3(.300,.318,.335)*(.72+.5*n3),slu*.72);diffuseColor.rgb=gc*mix(vec3(.45,.5,.58),vec3(1.),vT.a);`)
  .replace('#include <roughnessmap_fragment>','float roughnessFactor=clamp(mix(mix(mix(mix(.86+bn.z*.9,mix(.24+.2*n3+bn.z*.4,mix(.62,.07,pool),mud),wet),.09+.16*n4,ice),.88+sn.z*.5,SNW),.34+.25*n4,slu*.8),.05,1.);')
  .replace('#include <normal_fragment_maps>',`{vec2 q=mix(bn.xy*mix(1.1,.38,wet)*(1.-ice*.82),sn.xy*1.05,SNW)*(1.+slu*.5);float rim=SNW*(1.-SNW)*4.*(1.-far);vec2 g=vec2(dFdx(SNW),dFdy(SNW));normal=normalize((viewMatrix*vec4(normalize(vWN+vec3(q.x,0.,q.y)*(1.-far*.6)),0.)).xyz);normal.xy-=clamp(g*2.,-.35,.35)*rim*0.;}`)
  .replace('#include <aomap_fragment>',SNOWLIT)};m.customProgramCacheKey=()=>'ground6';return m}
export function initMaterials(){loadDetail();
  Object.assign(M,{brick:std('brick'),brick2:std('brick2'),plaster:std('plaster'),plaster2:std('plaster2'),concrete:std('concrete'),panel:std('concrete_panel'),
    corr:std('corrugated',{metalness:.25}),metal:std('metal',{metalness:.5}),marble:std('marble'),rust:std('rust',{metalness:.3}),
    asphalt:std('asphalt',{},1,0),road:std('asphalt_snow',{},1,0),walk:std('sidewalk',{},1,.75),snow:std('snow',{},1,0),trod:std('snow_trodden',{},1,0),rock:std('rock'),cobble:std('cobble'),
    trim:flat(0xc9c6bd),trimD:flat(0x3a4147),stone:std('stone'),dark:flat(0x23282d,{roughness:.6}),jay:flat(0x3d444b,{roughness:.7}),jayD:flat(0x1d2125,{roughness:.55}),roof:std('roof'),copper:flat(0x5d8178,{roughness:.7}),red:flat(0x7c2f2a),blue:flat(0x34506a),yellow:flat(0xb28a35),green:flat(0x46574d),white:flat(0xd7dadc),wood:std('wood'),
    gmetal:flat(0x6d757c,{metalness:.6,roughness:.45}),steel:flat(0x8f979d,{metalness:.75,roughness:.35},0),
    mark:new THREE.MeshStandardMaterial({color:0xc9cdd0,roughness:.9,transparent:true,opacity:.62,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,depthWrite:false}),
    ice:new THREE.MeshStandardMaterial({color:0xa9bac4,roughness:.25,normalMap:tex('snow_trodden_n.jpg'),normalScale:new THREE.Vector2(.3,.3)}),
    lamp:new THREE.MeshStandardMaterial({color:0x222222,emissive:0xffc58a,emissiveIntensity:0}),lampW:new THREE.MeshStandardMaterial({color:0x333333,emissive:0xdfeaff,emissiveIntensity:0}),redL:new THREE.MeshStandardMaterial({color:0x300000,emissive:0xff2a1c,emissiveIntensity:3}),
    dgl:new THREE.MeshPhysicalMaterial({color:0x9fb6bd,roughness:.15,transparent:true,opacity:.35,side:THREE.DoubleSide}),
    glassD:new THREE.MeshStandardMaterial({color:0x1a2228,roughness:.12,metalness:.6})});
  M.frame=flat(0xffffff,{roughness:.7},.9);
  for(const[k,t,c]of[['i_conc','concrete',0xdadddd],['i_paint','wall_paint',0xe8ebe8],['i_tile','tiles',0xe6eaea],['i_marble','marble',0xe2ded5],['i_lino','floor_lino',0xd6d9d6],['i_wood','floor_wood',0xd8c4b0],['i_carpet','carpet',0xb89a92],['i_metal','metal',0xa8b0b6],['i_corr','corrugated',0xb2babf],['i_rock','rock',0xb4b6b6],['i_brick','brick',0xd2c4ba]])M[k]=std(t,{color:c},1,0);
  M.i_ceil=flat(0x9ba0a2,{},0);M.i_light=new THREE.MeshStandardMaterial({color:0xffffff,emissive:0xf2f6ff,emissiveIntensity:2.4});M.i_trim=flat(0x4a5055,{},0);M.i_red=new THREE.MeshStandardMaterial({color:0x300000,emissive:0xff3020,emissiveIntensity:2});
  // every painted colour is a material of its own as well: mission things are built out of single meshes, and a key without a material came out as white concrete
  for(const k in PAINT){if(M[k])continue;const[c,r=.8,me=0,e]=PAINT[k];M[k]=e?new THREE.MeshStandardMaterial({color:0x222222,emissive:c,emissiveIntensity:e>=100?2.4:.5}):GRAIN[k]==='wood'?std('wood',{color:new THREE.Color(c).multiplyScalar(2.1)},1,0):flat(c,{roughness:r,metalness:me},0)}
  M.caseB=flat(0x5e3820,{roughness:.58},0);M.glassL=new THREE.MeshStandardMaterial({color:0xc4d2d4,roughness:.08,transparent:true,opacity:.42});M.mud=flat(0x3a2f26,{roughness:.97},0);M.greenD=flat(0x2f4036,{roughness:.8},0);
  // street buckets
  const C=new THREE.Color(),key=(k,m,c,r=.8,me=0,e=0)=>{C.set(c);KEYS[k]={m,c:[C.r,C.g,C.b],r:r*255,me:me*255,e}};
  for(const k in PAINT){const[c,r,me,e]=PAINT[k];key(k,'paint',c,r,me,e||glowOf(GRAIN[k]))}for(const k in TEXED){key(k,k,TINT[k]||0xffffff,TEXED[k][0],TEXED[k][1]||0);BUCKET[k]=surf(k)}KEYS.plaster2=KEYS.plaster;
  key('snowg','snowg',0xffffff,.9);key('ground','ground',0xffffff);key('groundO','groundO',0xffffff);key('win','win',0xffffff);key('dgl','dgl',0x9fb6bd,.12,.1);key('mark','mark',0xd4d7d8,.8);key('leaf','leaf',0xffffff,.92);
  BUCKET.paint=surf('paint',{},false);BUCKET.snowg=snowGeo();BUCKET.ground=ground();BUCKET.groundO=ground();Object.assign(BUCKET.groundO,{polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3});BUCKET.win=winMat();
  BUCKET.dgl=surf('dgl',{transparent:true,opacity:.34,side:THREE.DoubleSide,depthWrite:false},false);
  BUCKET.mark=markMat();BUCKET.leaf=leafMat({U,VERT,HEAD,SNOWLIT});M.win=BUCKET.win;
  return M}
// road paint: worn through, hidden where the snow lies
function markMat(){const m=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.8,transparent:true,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,depthWrite:false});m.onBeforeCompile=s=>{s.uniforms.uSnow=U.snow;s.uniforms.uNight=U.night;VERT(s);s.fragmentShader=s.fragmentShader.replace('#include <common>',HEAD).replace('#include <map_fragment>',`{vec2 p=vWP.xz;float n=vn(p*.42)*.34+vn(p*1.35+5.)*.30+vn(p*4.3)*.24+vn(p*13.)*.12;diffuseColor.rgb=vT.rgb*vT.rgb;diffuseColor.a=vT.a*smoothstep(.30,.52,vn(p*5.)*.55+vn(p*17.)*.45)*smoothstep(-.02,.10,n-vX.w*1.24*uSnow);}`)};m.customProgramCacheKey=()=>'mark';return m}
// Windows. uv = metres from the centre of the pane; aT = lit, warmth, seed, shade; aX = width/8, height/8, kind, frame colour.
// Frame, glazing bars and a small furnished room behind the glass are all drawn here, so near and far look the same.
export const FRAMES=[0xe6e3d9,0x3a4147,0x5b4636,0x4f5f58,0xa3a8aa,0x7a2f28,0x23282d,0xb7b09c];
function winMat(){const m=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.1,metalness:.1});const fc=FRAMES.map(h=>{const c=new THREE.Color(h);return`vec3(${c.r.toFixed(4)},${c.g.toFixed(4)},${c.b.toFixed(4)})`});m.onBeforeCompile=s=>{s.uniforms.uNight=U.night;s.uniforms.uSnow=U.snow;Object.assign(s.uniforms,RU);VERT(s);s.vertexShader=s.vertexShader.replace('varying vec4 vT,vX;','varying vec4 vT,vX;varying vec2 vQ;').replace('vT=aT;vX=aX;','vT=aT;vX=aX;vQ=uv;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>',HEAD+REFL+`varying vec2 vQ;const vec3 FC[8]=vec3[8](${fc.join()});
 float bar(float d,float w){return 1.-smoothstep(w-fwidth(d),w+fwidth(d),abs(d));}`).replace('#include <map_fragment>',`
 vec2 cd=floor((vQ+32.)/64.),q=vQ-cd*64.,S=vX.xy*8.;float kind=floor(vX.z*255.+.5),lit=vT.x*power(vWP),sd=floor(vT.z*255.+.5)/255.;vec3 nn=normalize(vWN),rr=vec3(nn.z,0.,-nn.x);vec3 e=normalize(vWP-cameraPosition);vec3 d=vec3(dot(e,rr),e.y,dot(e,nn));
 // ---- frame and bars
 vec2 ed=S*.5-abs(q);float fw=kind==3.?.035:kind==5.?.05:.075;float fm=max(1.-smoothstep(fw-fwidth(ed.x),fw+fwidth(ed.x),ed.x),1.-smoothstep(fw-fwidth(ed.y),fw+fwidth(ed.y),ed.y));float sideD=min(ed.x,ed.y)-fw;
 vec2 g=vec2(9.);if(kind==0.){g=vec2(q.x,q.y-S.y*.20);if(q.y>S.y*.20)g.x=q.x;}else if(kind==1.)g=vec2(q.x,q.y);else if(kind==2.)g=vec2(q.x-S.x*.18,9.);else if(kind==3.)g=vec2(9.,q.y+S.y*.5-1.05);else if(kind==4.){vec2 c=vec2(max(2.,floor(S.x/.62+.5)),max(2.,floor(S.y/.5+.5)));vec2 u=(q/S+.5)*c;vec2 f=abs(fract(u+.5)-.5)*S/c;g=f;}else if(kind==5.)g=vec2(9.,q.y-S.y*.5+.55);else if(kind==7.){vec2 u=(q/S+.5)*vec2(2.,4.);g=abs(fract(u+.5)-.5)*S/vec2(2.,4.);}else if(kind==8.)g=vec2(abs(q.x)-S.x*.25,9.);
 float bw=kind==4.?.022:kind==3.?.03:.034;fm=max(fm,max(bar(g.x,bw),bar(g.y,bw)));sideD=min(sideD,min(abs(g.x),abs(g.y))-bw);
 float bevel=(ed.y<fw&&q.y>0.)?.62:(ed.x<fw&&q.x>0.)?.8:1.;vec3 frame=FC[int(vX.w*255.+.5)]*bevel*(.9+.16*vn(vWP.xy*7.+vWP.z*5.));
 // ---- room
 vec3 hf=kind==5.?vec3(max(S.x*.5,1.2)+.4,S.y*.5+.25,2.6):vec3(1.9,1.35,3.1);float dz=min(d.z,-1e-3);vec3 p0=vec3(q,0.);vec3 t3=(sign(d)*hf-p0)/(d+vec3(1e-4));t3.z=-hf.z/dz;float t=min(t3.x,min(t3.y,t3.z));vec3 hp=p0+d*t;
 float s1=fract(sd*7.31),s2=fract(sd*3.17),s3=fract(sd*11.7),s4=fract(sd*17.3);vec3 wall=mix(vec3(.60,.54,.44),vec3(.42,.49,.53),step(.55,s1));wall=mix(wall,vec3(.52,.42,.38),step(.8,s1));
 if(t==t3.y)wall*=d.y>0.?1.2:.42;if(t==t3.z){float cab=step(.45,s2)*step(abs(hp.x-(s4-.5)*1.6),.62)*step(hp.y,.45+s3*.5);wall=mix(wall,vec3(.16,.12,.09),cab);float pic=step(s2,.6)*step(abs(hp.x+(s3-.5)*1.4),.34)*step(abs(hp.y-.35),.24);wall=mix(wall,mix(vec3(.3,.34,.3),vec3(.5,.36,.24),s4),pic);}
 vec3 lp=vec3(0.,hf.y-.35,-1.5);float fall=1./(1.+.55*dot(hp-lp,hp-lp));vec3 warm=mix(vec3(1.,.70,.40),vec3(.80,.90,1.),step(.8,vT.y));vec3 room=wall*(fall*2.1+.10)*warm;
 {float tl=(-1.5)/dz;vec3 h=p0+d*tl;float gl=length((h.xy-lp.xy)*vec2(1.,1.3));room+=warm*step(tl,t)*(smoothstep(.17,.12,gl)*1.6+.05/(gl*gl+.05)*.35);}
 // display shelves in shop windows
 if(kind==5.){float tz=-.55/dz;vec3 h=p0+d*tz;float row=floor((h.y+S.y*.5)/.52),yy=fract((h.y+S.y*.5)/.52)*.52,ix=floor(h.x/.27+sd*9.);float r1=h21(vec2(ix,row+sd*50.)),r2=h21(vec2(ix+7.,row*3.+sd*20.));float wd=.08+.05*r2,ht=.10+.30*r1;float it=step(abs(fract(h.x/.27+sd*9.)-.5)*.27,wd)*step(yy,ht)*step(.12,r2)*step(row,2.5);vec3 ic=mix(mix(vec3(.55,.30,.16),vec3(.75,.66,.46),r2),mix(vec3(.18,.28,.34),vec3(.58,.20,.16),r1),step(.55,fract(r1*7.+s2)));
  float shelf=step(.485,yy)*step(row,2.5);room=mix(room,ic*warm*(.5+.9*(1.-yy/.6)),it);room=mix(room,vec3(.13,.09,.06)*warm,shelf);}
 else{ // curtains, blinds, a plant on the sill
  float cw=S.x*(.16+.12*s3),fold=.72+.28*sin((abs(q.x)+s4)*46.);float cur=step(.35,s3)*step(S.x*.5-cw,abs(q.x));vec3 cc=mix(vec3(.72,.66,.54),mix(vec3(.45,.24,.20),vec3(.34,.42,.44),s1),step(.5,s2));room=mix(room,cc*fold*(warm*.75+.02),cur);
  float bl=step(s3,.35)*step(S.y*.5-S.y*(.2+.6*s4),q.y);room=mix(room,warm*vec3(.72,.66,.55)*(.78+.12*step(.5,fract(q.y*11.))),bl*.95);
  float pl=step(.72,s2)*step(length((q-vec2((s1-.5)*S.x*.5,-S.y*.5+.24))*vec2(1.,.75)),.15+.05*sin(atan(q.y+S.y*.5-.24,q.x-(s1-.5)*S.x*.5)*7.));room=mix(room,vec3(.03,.05,.035)+room*.12,pl);}
 float top=smoothstep(-.02,.16,S.y*.5-fw-q.y)*smoothstep(-.03,.05,sideD);room*=.45+.55*top;
 float fr=pow(1.-abs(d.z),4.);vec3 day=vec3(.05,.062,.07)+(wall*.10*(1.-fr)+vec3(.07,.085,.10)*smoothstep(-.9,1.3,q.y/S.y+vn(vWP.xz*.6+q*.7)*.8))*(1.-uNight);if(kind==5.)day=mix(day,room*.62,.75*(1.-uNight)*(1.-.6*fr));
 float frost=smoothstep(.62,1.05,1.-min(ed.x,ed.y)/.30+vn(q*9.+sd*40.)*.35)*uSnow*(kind==5.?.06:.55)*(1.-smoothstep(.05,.16,length(fwidth(vWP))));day=mix(day,vec3(.55,.62,.68),frost*(1.-uNight*.6));
 float hole=0.;if(cd.x>.5){ // struck: a web of cracks, then a jagged hole with shards left in the frame
  vec2 cc=(vec2(cd.x-1.,mod(cd.y,8.))/7.-.5)*S,cp=q-cc;float cr=length(cp),ca=atan(cp.y,cp.x)/6.2832+.5,N=13.,ck=floor(ca*N),cf=fract(ca*N),h1=h21(vec2(ck,sd*90.)),pw=length(fwidth(vWP));
  float ln=min(abs(cf-.5-(h1-.5)*.5)*6.2832/N*cr,9.),rg=.05*pow(1.75,floor(log(max(cr,.03)*(1.+.25*h1)/.05)/log(1.75)+.5)),rl=abs(cr*(1.+.25*h1)-rg);float cw=.004+pw*.7;float cr1=(1.-smoothstep(cw*.4,cw,ln))*step(cr,.35+1.4*h1)+(1.-smoothstep(cw*.4,cw,rl))*step(h21(vec2(ck,rg*77.)),.75-cr*.5);
  if(cd.y>7.5){vec2 cu=cp/max(cr,1e-3),lm=(sign(cu)*S*.5-cc)/(cu+vec2(1e-4)*sign(cu+1e-6));float ext=min(lm.x,lm.y),R1=ext*(.98-(.16+.42*h1)*(1.-abs(cf*2.-1.)));hole=smoothstep(R1+pw,R1-pw,cr);float rim=smoothstep(.022+pw,.004,abs(cr-R1));day=mix(day,wall*.05*(1.-uNight)+vec3(.012,.014,.017),hole);day=mix(day,vec3(.62,.72,.76)*(1.-uNight*.75),rim*.8);cr1*=1.-hole;frost*=1.-hole;}
  day=mix(day,vec3(.74,.82,.86)*(1.-uNight*.7),clamp(cr1,0.,1.)*.75);}
 diffuseColor.rgb=mix(day,frame,fm)*mix(.45,1.,vT.a);`).replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(mix(mix(.08,.5,frost),1.,hole),.75,fm);').replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=room*lit*mix(.16,1.2,uNight)*(1.-fr*.7)*(1.-fm)*(1.-frost*.35);{float cs=abs(d.z),F=.045+.955*pow(1.-cs,5.);F=max(F,kind==5.?.10:.16)*(1.-fm)*(1.-frost*.8)*(1.-hole);vec3 rr0=reflect(e,nn);rr0+=(vec3(vn(vWP.xy*1.7+sd*9.),vn(vWP.zy*1.9+sd*5.),.5)-.5)*.035;totalEmissiveRadiance=totalEmissiveRadiance*(1.-F)+street(vWP,normalize(rr0))*F;}').replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
 // the moon in a pane is a small glint; a whole wall of frosted panes must not turn white with it
 {float sp=max(reflectedLight.directSpecular.r,max(reflectedLight.directSpecular.g,reflectedLight.directSpecular.b));reflectedLight.directSpecular*=mix(1.,.10,uNight)/(1.+sp*mix(.25,2.,uNight));}`)};m.customProgramCacheKey=()=>'win6';return m}
