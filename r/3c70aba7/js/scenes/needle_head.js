// The head under the needle. Made at load from the head this person already has: the same face, the same paint and the same face morphs, with a finer
// skin, a wound that is part of the mesh (skin, torn edge, wall of soft tissue, the blood that stands in it) and no opening anywhere.
// Everything the wound does follows from one number, the depth of the tip under the skin (metres), so skin and needle can never disagree:
//   touch -> dent -> the skin gives way -> the edge tears and is carried inwards -> on the way out it is drawn after the steel and stays open.
// All of it is worked out in bind-pose space by nd() below, once in the shader and once in js (the blood runs on the same surface).
// The needle comes along the head's own x axis: whoever sets the head up keeps it square to the machine (js/scenes/press.js, Strapped).
import * as THREE from 'three';
import {eyes} from './cine.js';import {faceOf} from '../actors/face.js';import {tex} from '../core/assets.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),clamp=(x,a,b)=>x<a?a:x>b?b:x,ss=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)},lerp=(a,b,t)=>a+(b-a)*t;
// ---- the needle as it was turned: radius at a distance from the point ----
export const PROFILE=[[0,.0004],[.0775,.0072],[.0975,.0085],[.3615,.0095],[.3675,.013],[.3975,.020]];
export const needleR=z=>{if(z<=0)return 0;for(let i=1;i<PROFILE.length;i++)if(z<PROFILE[i][0]){const a=PROFILE[i-1],b=PROFILE[i];return lerp(a[1],b[1],(z-a[0])/(b[0]-a[0]))}return .02};
export const YIELD=.0085; // how far the skin lets itself be pushed in before it tears
const RB=.0010,RP=.0078,NT=72,WL=[.06,.14,.24,.36,.5,.66,.82,1],DEEP=.020,CAPR=[1,.8,.55,.28,0];
// where the skin splits: direction, half width, how far
const TEAR=[[.35,.42,.95],[1.62,.34,.55],[2.75,.46,1.],[-2.05,.36,.62],[-.92,.40,.85]];
const IX={blink:0,jaw:1,smile:2,frown:3,brow_up:4,brow_down:5,wide:6,narrow:7,ee:8,oh:9,look_l:10,look_r:11,look_u:12,look_d:13,fear:14,sneer:15},SCREAM={brow_down:.80,narrow:.10,ee:0,sneer:.62,brow_up:.22,fear:.40,wide:.10,frown:.18,oh:.16,smile:0};
const tear=th=>{let m=0;for(const[c,w,k]of TEAR){let d=Math.abs(th-c)%6.28318;if(d>Math.PI)d=6.28318-d;const x=Math.max(0,1-d/w);m=Math.max(m,x*x*(3-2*x)*x*k)}return m};
const GLT=`float nTear(float th){float m=0.,d,x;${TEAR.map(([c,w,k])=>`d=abs(mod(th-(${c.toFixed(3)})+3.14159265,6.2831853)-3.14159265);x=max(0.,1.-d/${w.toFixed(3)});m=max(m,x*x*(3.-2.*x)*x*${k.toFixed(3)});`).join('')}return m;}`;
// uN1 = dent, hole radius, tearing, rim out(+)/in(-) · uN2 = swelling, ridge on the brow, depth, unused
export const ND=`uniform vec3 uNA;uniform vec4 uN1,uN2;
${GLT}
vec3 nd(vec3 p,vec3 n){vec3 v=p-uNA;float r=length(v.yz);vec3 o=p;
 if(v.x>-.055&&r<.085){float g=smoothstep(-.050,-.030,v.x);vec2 e=r>1e-6?v.yz/r:vec2(1.,0.);float th=atan(e.y,e.x),q=max(0.,r-${RB.toFixed(4)}),tr=nTear(th),k=1.+uN1.z*tr*exp(-q/.006);
  float R=uN1.y*k,r2=r-${RB.toFixed(4)}*exp(-q/.005)+R*exp(-q/(2.1*R+.0022));o.yz=uNA.yz+e*mix(r,max(r2,0.),g);
  float h=-uN1.x*(.52*exp(-r/.0048)+.48*exp(-r*r/.00034));float b=(q-uN1.y*.55)/(uN1.y*.95+.0013);h+=uN1.w*exp(-b*b)*(1.-.75*tr*uN1.z);
  float s=(r-.017)/.013;h+=uN2.x*(.75*exp(-s*s)*(1.+.28*sin(th*2.+.8))+.45*exp(-r*r/.0011));o.x+=h*g;}
 if(uN2.y>0.){vec3 w=p-vec3(uNA.x-uN2.z,uNA.y+.004,uNA.z);float m=exp(-w.x*w.x/.00060)*exp(-w.y*w.y/.00042)*smoothstep(.0,.030,w.z);o+=n*uN2.y*m;}
 return o;}
`;
// ---- the same in js. out: Vector3 ----
export function nd(p,N,out){const A=N.A,vx=p.x-A.x,vy=p.y-A.y,vz=p.z-A.z,r=Math.hypot(vy,vz);out.copy(p);if(!(vx>-.055&&r<.085))return out;const[D,R0,T,H]=N.n1,S=N.n2[0],g=ss(-.05,-.03,vx),ey=r>1e-6?vy/r:1,ez=r>1e-6?vz/r:0,th=Math.atan2(ez,ey),q=Math.max(0,r-RB),tr=tear(th),R=R0*(1+T*tr*Math.exp(-q/.006)),r2=Math.max(0,r-RB*Math.exp(-q/.005)+R*Math.exp(-q/(2.1*R+.0022))),rr=lerp(r,r2,g);
  out.y=A.y+ey*rr;out.z=A.z+ez*rr;const b=(q-R0*.55)/(R0*.95+.0013),s=(r-.017)/.013;out.x+=g*(-D*(.52*Math.exp(-r/.0048)+.48*Math.exp(-r*r/.00034))+H*Math.exp(-b*b)*(1-.75*tr*T)+S*(.75*Math.exp(-s*s)*(1+.28*Math.sin(th*2+.8))+.45*Math.exp(-r*r/.0011)));return out}

// ---- a finer mesh ----
// Reads one skinned mesh with morphs into plain arrays, splits edges until they are short enough (short near the wound, longer away from it), rounds the new points
// onto the curve of their neighbours, then swaps a disc round the entry for rings that can open.
class Soup{
  constructor(g){const P=g.attributes.position,n=P.count,f=(a,k)=>{const o=new Array(n*k);for(let i=0;i<n;i++)for(let j=0;j<k;j++)o[i*k+j]=a?a.getComponent(i,j):0;return o};this.n=n;this.p=f(P,3);this.m=f(g.attributes.normal,3);this.uv=f(g.attributes.uv,2);this.ji=f(g.attributes.skinIndex,4);this.jw=f(g.attributes.skinWeight,4);
    const M=g.morphAttributes.position||[],rel=g.morphTargetsRelative;this.mp=M.map(a=>{const o=f(a,3);if(!rel)for(let i=0;i<n*3;i++)o[i]-=this.p[i];return o});this.mn=(g.morphAttributes.normal||[]).map(a=>{const o=f(a,3);if(!rel)for(let i=0;i<n*3;i++)o[i]-=this.m[i];return o});
    const I=g.index;this.t=I?Array.from(I.array):Array.from({length:n},(_,i)=>i);this.w=[];this.key=new Map();for(let i=0;i<n;i++)this.weld(i);this.smooth()}
  weld(i){const p=this.p,k=Math.round(p[i*3]*1e5)+','+Math.round(p[i*3+1]*1e5)+','+Math.round(p[i*3+2]*1e5);let w=this.key.get(k);if(w===undefined){w=this.key.size;this.key.set(k,w)}this.w[i]=w}
  // one normal for each place, whatever the seams of the paint do
  smooth(){const N=this.key.size,s=new Float64Array(N*3);for(let i=0;i<this.n;i++){const w=this.w[i]*3;for(let j=0;j<3;j++)s[w+j]+=this.m[i*3+j]}for(let i=0;i<N;i++){const l=Math.hypot(s[i*3],s[i*3+1],s[i*3+2])||1;s[i*3]/=l;s[i*3+1]/=l;s[i*3+2]/=l}this.wn=s}
  // a point from up to three others: w = [[vertex, weight], ...]
  add(L){const i=this.n++,mix=(a,k,nrm)=>{let l=0;for(let j=0;j<k;j++){let s=0;for(const[v,w]of L)s+=a[v*k+j]*w;a[i*k+j]=s;l+=s*s}if(nrm){l=Math.sqrt(l)||1;for(let j=0;j<k;j++)a[i*k+j]/=l}};mix(this.p,3);mix(this.m,3,true);mix(this.uv,2);for(const a of this.mp)mix(a,3);for(const a of this.mn)mix(a,3);
    const b=new Map();for(const[v,w]of L)for(let j=0;j<4;j++){const q=this.jw[v*4+j]*w;if(q>0)b.set(this.ji[v*4+j],(b.get(this.ji[v*4+j])||0)+q)}const o=[...b].sort((x,y)=>y[1]-x[1]).slice(0,4);let t=0;for(const x of o)t+=x[1];for(let j=0;j<4;j++){this.ji[i*4+j]=o[j]?.[0]??0;this.jw[i*4+j]=(o[j]?.[1]??0)/(t||1)}return i}
  refine(size,pass){const p=this.p,w=this.w,T=this.t,cut=new Map(),mid=new Map(),O=[];const long=(a,b)=>{const x=w[a],y=w[b],k=x<y?x*4e6+y:y*4e6+x;let c=cut.get(k);if(c===undefined){const l=Math.hypot(p[a*3]-p[b*3],p[a*3+1]-p[b*3+1],p[a*3+2]-p[b*3+2]);c=l>1.35*size((p[a*3]+p[b*3])/2,(p[a*3+1]+p[b*3+1])/2,(p[a*3+2]+p[b*3+2])/2);cut.set(k,c)}return c};
    const M=(a,b)=>{const k=a<b?a*4e6+b:b*4e6+a;let i=mid.get(k);if(i===undefined){i=this.add([[a,.5],[b,.5]]);mid.set(k,i);const q=i*3,A=w[a]*3,B=w[b]*3,N=this.wn;/* round it: the middle of the two tangent planes */let da=0,db=0;for(let j=0;j<3;j++){da+=(p[q+j]-p[a*3+j])*N[A+j];db+=(p[q+j]-p[b*3+j])*N[B+j]}const dd=N[A]*N[B]+N[A+1]*N[B+1]+N[A+2]*N[B+2];if(dd>.55)for(let j=0;j<3;j++)p[q+j]-=.34*(da*N[A+j]+db*N[B+j]);this.weld(i)}return i};
    let any=false;for(let t=0;t<T.length;t+=3){const a=T[t],b=T[t+1],c=T[t+2],x=long(a,b),y=long(b,c),z=long(c,a),n=x+y+z;if(!n){O.push(a,b,c);continue}any=true;const ab=x&&M(a,b),bc=y&&M(b,c),ca=z&&M(c,a);
      if(n===3)O.push(a,ab,ca,ab,b,bc,ca,bc,c,ab,bc,ca);else if(n===1){if(x)O.push(a,ab,c,ab,b,c);else if(y)O.push(a,b,bc,a,bc,c);else O.push(a,b,ca,b,c,ca)}
      else if(!x)O.push(ca,bc,c,a,b,bc,a,bc,ca);else if(!y)O.push(a,ab,ca,ab,b,c,ab,c,ca);else O.push(b,bc,ab,a,ab,bc,a,bc,c)}
    this.t=O;if(any)this.smooth();return any}
}
// where a line along x meets the skin on the outside: [triangle start, weights, x]
const hitX=(S,y,z,L)=>{const p=S.p,T=S.t;let best=null;for(const t of L){const a=T[t]*3,b=T[t+1]*3,c=T[t+2]*3,ay=p[a+1]-y,az=p[a+2]-z,by=p[b+1]-y,bz=p[b+2]-z,cy=p[c+1]-y,cz=p[c+2]-z,d1=ay*bz-az*by,d2=by*cz-bz*cy,d3=cy*az-cz*ay,e=-1e-12;if(!(d1>=e&&d2>=e&&d3>=e||d1<=-e&&d2<=-e&&d3<=-e))continue;const s=d1+d2+d3;if(Math.abs(s)<1e-14)continue;const x=(p[a]*d2+p[b]*d3+p[c]*d1)/s;if(!best||x>best[2])best=[t,[d2/s,d3/s,d1/s],x]}return best};

// turning about the hinge: angle, height, depth of the axis, how far the joint slides forward
const JG=`attribute float aJ;uniform vec4 uJw;vec3 jT(vec3 n,float k){float a=uJw.x*k,s=sin(a),c=cos(a);return vec3(n.x,c*n.y-s*n.z,s*n.y+c*n.z);}vec3 jP(vec3 p,float k){vec3 d=jT(p-vec3(0.,uJw.yz),k);d.yz+=uJw.yz+vec2(-.35,1.)*uJw.w*k;return d;}
`;
export class NeedleHead{
  // at: {y, z} of the entry measured from the middle of the eyes (metres, up / forward)
  constructor(ch,at={}){this.ch=ch;const m=this.mesh=ch.meshes.find(m=>m.isSkinnedMesh&&m.morphTargetDictionary?.blink!==undefined&&/^skin/.test([].concat(m.material)[0].name)&&(m.parent?.name==='head'||/^head/.test(m.name)))||ch.meshes.find(m=>m.morphTargetDictionary?.blink!==undefined);
    const e=eyes(ch),B=m.skeleton.bones.indexOf(ch.b.Head),I=m.skeleton.boneInverses[B];this.inv=I.clone().multiply(m.bindMatrix);const o=V().setFromMatrixPosition(I.clone().invert());this.rest=o; // where the head bone sits in the bind pose
    this.eye=V(0,o.y+e.y,o.z+e.z);const t0=performance.now();this.n1=[0,0,0,0];this.n2=[0,0,0,0];this.make(m,o.y+e.y+(at.y??.030),o.z+e.z+(at.z??-.045));this.ms=performance.now()-t0;
    this.u={uNA:{value:this.A},uN1:{value:new THREE.Vector4()},uN2:{value:new THREE.Vector4()},uNF:{value:new THREE.Vector4(0,0,0,0)},uNZ:{value:tex('gore_noise.png',false,true)}};
    this.uJ={value:new THREE.Vector4(0,this.HG[1],this.HG[2],0)};this.u.uJw=this.uJ;this.teeth();
    this.s=-1;this.max=0;this.drag=0;this.bl=0;this.life=1;this.f=faceOf(ch);this.w={};this.depth(-1,0)}
  make(m,ey,ez){const S=new Soup(m.geometry),HB=m.skeleton.bones.indexOf(this.ch.b.Head);
    // lips and chin hang on the skull here, not one quarter on the neck: with the neck bent back they slid off the teeth
    for(let i=0;i<S.n;i++){const f=ss(ey-.127,ey-.092,S.p[i*3+1]+.35*(S.p[i*3+2]-.03));if(!f)continue;let h=0,k=-1;for(let j=0;j<4;j++){if(S.ji[i*4+j]===HB){h+=S.jw[i*4+j];k=j}}if(h>=f)continue;if(k<0){k=0;for(let j=1;j<4;j++)if(S.jw[i*4+j]<S.jw[i*4+k])k=j;S.ji[i*4+k]=HB;S.jw[i*4+k]=0}let r=0;for(let j=0;j<4;j++)if(j!==k){if(S.ji[i*4+j]===HB)S.jw[i*4+j]=0;r+=S.jw[i*4+j]}for(let j=0;j<4;j++)S.jw[i*4+j]=j===k?f:S.jw[i*4+j]*(1-f)/(r||1)}
    // the jaw is a hinge in front of the ear, not a sliding shape: how much of it each point takes comes from the jaw morph the head already has
    const HG=this.HG=[.306,ey-.0434,.0113],hw=this.hw=(p,d,i)=>{const l=Math.hypot(d[i*3+1],d[i*3+2]);if(l<2e-5)return 0;const r=Math.hypot(p[i*3+1]-HG[1],p[i*3+2]-HG[2])*HG[0];return Math.min(1,l/Math.max(r*.97,1e-4))},ji=m.morphTargetDictionary.jaw,J=S.mp[ji];
    // the whole lower jaw belongs to the skull. A quarter of the chin hung on the neck: when the head sank, the face was pulled out of shape
    for(let i=0;i<S.n;i++){const f=ss(.12,.62,hw(S.p,J,i))*ss(ey-.150,ey-.128,S.p[i*3+1]);if(!f)continue;let h=0,k=-1;for(let j=0;j<4;j++)if(S.ji[i*4+j]===HB){h+=S.jw[i*4+j];k=j}if(h>=f)continue;if(k<0){k=0;for(let j=1;j<4;j++)if(S.jw[i*4+j]<S.jw[i*4+k])k=j;S.ji[i*4+k]=HB;S.jw[i*4+k]=0}let r=0;for(let j=0;j<4;j++)if(j!==k){if(S.ji[i*4+j]===HB)S.jw[i*4+j]=0;r+=S.jw[i*4+j]}for(let j=0;j<4;j++)S.jw[i*4+j]=j===k?f:S.jw[i*4+j]*(1-f)/(r||1)}
    const A=this.A=V(0,ey,ez),all=()=>{const L=[];for(let t=0;t<S.t.length;t+=3){const i=S.t[t]*3;if(S.p[i]>0&&Math.hypot(S.p[i+1]-ey,S.p[i+2]-ez)<.05)L.push(t)}return L};let h=hitX(S,ey,ez,all());if(!h)throw new Error('needle: no skin at the temple');A.x=h[2];
    /* finer and rounder only round the wound: spread over the whole face it bent the lips out of shape */const size=(x,y,z)=>{const d=Math.hypot(x-A.x,y-A.y,z-A.z);return d>.062?1:Math.max(.0011,.0011+(d-.010)*.075)};for(let k=0;k<7;k++)if(!S.refine(size,k))break;
    const L=all();h=hitX(S,ey,ez,L);A.x=h[2];const R=i=>Math.hypot(S.p[i*3+1]-ey,S.p[i*3+2]-ez),ang=i=>Math.atan2(S.p[i*3+2]-ez,S.p[i*3+1]-ey),near=new Set(L);
    // rings on the old surface, before the disc is taken out
    const T0=S.t,rr=[];{const n=15;for(let k=0;k<n;k++)rr.push(RB+(RP-RB)*Math.pow(k/(n-1),1.35))}const ring=rr.map(r=>{const o=[];for(let j=0;j<NT;j++){const a=-Math.PI+(j+.5)/NT*2*Math.PI,q=hitX(S,ey+Math.cos(a)*r,ez+Math.sin(a)*r,L);if(!q)throw new Error('needle: ring off the skin');o.push(S.add([0,1,2].map(i=>[T0[q[0]+i],q[1][i]])))}return o});
    // take out what lies inside, keep the loose edge
    const keep=[],E=new Map(),w=S.w,gone=new Uint8Array(T0.length/3);for(const t of L){const a=T0[t],b=T0[t+1],c=T0[t+2];if(Math.min(R(a),R(b),R(c))<RP+.0004)gone[t/3]=1}
    if(!gone[h[0]/3])gone[h[0]/3]=1;for(let t=0;t<T0.length;t+=3){if(!gone[t/3]){keep.push(T0[t],T0[t+1],T0[t+2]);continue}for(let j=0;j<3;j++){const a=T0[t+j],b=T0[t+(j+1)%3],k=w[a]+'_'+w[b],r=w[b]+'_'+w[a];if(E.has(r))E.delete(r);else E.set(k,[a,b])}}
    const next=new Map();for(const[,[a,b]]of E)next.set(w[a],[a,b]);let q=[...next.values()][0][0];const loop=[];for(let k=0;k<E.size;k++){const x=next.get(w[q]);if(!x)break;loop.push(x[0]);q=x[1]}if(loop.length!==E.size||w[q]!==w[loop[0]])console.warn('needle: the edge of the disc is not one loop',loop.length,E.size);
    // which way round the loop runs, and the seam between it and the outermost ring
    {let s=0;for(let i=0;i<loop.length;i++){let d=ang(loop[(i+1)%loop.length])-ang(loop[i]);if(d>Math.PI)d-=6.2832;if(d<-Math.PI)d+=6.2832;s+=d}if(s<0)loop.reverse();this.flip=s<0;let k=0;for(let i=1;i<loop.length;i++)if(ang(loop[i])<ang(loop[k]))k=i;loop.push(...loop.splice(0,k))}
    // facing: the outside looks to +x. angle grows from y to z; (y,z,x) is right-handed, so counter-clockwise in angle seen from +x is the front
    const tri=(a,b,c)=>keep.push(a,b,c),O=ring.at(-1),nl=loop.length,un=(a,b)=>{while(a<b-3.5)a+=6.28319;return a};{let i=0,j=0;const LA=loop.map(ang),OA=O.map(ang);for(let k=1;k<nl;k++)LA[k]=un(LA[k],LA[k-1]);LA.push(LA[0]+6.28319);OA.push(OA[0]+6.28319);while(i<nl||j<NT){if(j>=NT||i<nl&&LA[i+1]-LA[0]<OA[j+1]-OA[0]){tri(loop[i],loop[(i+1)%nl],O[j%NT]);i++}else{tri(O[j],loop[i%nl],O[(j+1)%NT]);j++}}}
    for(let k=0;k<ring.length-1;k++)for(let j=0;j<NT;j++){const a=ring[k][j],b=ring[k][(j+1)%NT],c=ring[k+1][j],d=ring[k+1][(j+1)%NT];tri(a,c,b);tri(b,c,d)}
    // the wall of the wound and the surface of the blood in it: every point of a column starts from the same point of the edge, the shader moves it
    const aW=new Array(S.n).fill(0),dup=(i,k)=>{const v=S.add([[i,1]]);aW[v]=k;return v};let up=ring[0];for(const k of WL){const lo=ring[0].map(i=>dup(i,k));for(let j=0;j<NT;j++){const a=up[j],b=up[(j+1)%NT],c=lo[j],d=lo[(j+1)%NT];tri(a,b,c);tri(b,d,c)}up=lo}
    {let out=null;for(const k of CAPR){const c0=k?0:dup(ring[0][0],2),r=ring[0].map(i=>k?dup(i,2+k):c0);if(!out)for(let j=0;j<NT;j++){tri(up[j],up[(j+1)%NT],r[j]);tri(up[(j+1)%NT],r[(j+1)%NT],r[j])}if(out)for(let j=0;j<NT;j++){tri(out[j],out[(j+1)%NT],r[j]);tri(out[(j+1)%NT],r[(j+1)%NT],r[j])}out=r}}
    const g=this.geo=new THREE.BufferGeometry(),F=(a,k)=>new THREE.BufferAttribute(new Float32Array(a),k);g.setAttribute('position',F(S.p,3));g.setAttribute('normal',F(S.m,3));g.setAttribute('uv',F(S.uv,2));g.setAttribute('skinIndex',new THREE.BufferAttribute(new Uint16Array(S.ji),4));g.setAttribute('skinWeight',F(S.jw,4));g.setAttribute('aW',F(aW,1));{const a=new Float32Array(S.n);for(let i=0;i<S.n;i++)a[i]=hw(S.p,J,i);g.setAttribute('aJ',new THREE.BufferAttribute(a,1));J.fill(0);S.mn[ji]?.fill(0)}if(S.mp.length)g.morphAttributes.position=S.mp.map(a=>F(a,3));if(S.mn.length)g.morphAttributes.normal=S.mn.map(a=>F(a,3));g.morphTargetsRelative=true;g.setIndex(keep);g.userData.own=true;g.userData.coarse=m.geometry; // the straps go round the simple one
    
    this.stat={v:S.n,t:keep.length/3,was:m.geometry.index?m.geometry.index.count/3:0,loop:nl};this.old=m.geometry;const inf=m.morphTargetInfluences,dic=m.morphTargetDictionary;m.geometry=g;m.morphTargetInfluences=inf;m.morphTargetDictionary=dic}
  // teeth and tongue turn on the same hinge
  teeth(){this.un=[];const d=this.mesh.morphTargetDictionary;for(const m of this.ch.meshes){if(m===this.mesh||!m.isSkinnedMesh||m.morphTargetDictionary?.jaw===undefined||!(m.parent===this.mesh.parent||/^head/.test(m.name))||!m.geometry.morphAttributes.position||/hair/.test([].concat(m.material)[0].name))continue;const o=m.geometry,g=o.clone(),i0=m.morphTargetDictionary.jaw,D=g.morphAttributes.position[i0].clone(),P=g.attributes.position,n=P.count,p=new Float32Array(n*3),q=new Float32Array(n*3),a=new Float32Array(n);if(!g.morphTargetsRelative)continue;for(let i=0;i<n*3;i++){const v=i/3|0,c=i%3;p[i]=P.getComponent(v,c);q[i]=D.getComponent(v,c)}for(let i=0;i<n;i++)a[i]=this.hw(p,q,i)>.4?1:0;g.setAttribute('aJ',new THREE.BufferAttribute(a,1));g.morphAttributes.position[i0]=new THREE.BufferAttribute(new Float32Array(n*3),3);if(g.morphAttributes.normal?.[i0])g.morphAttributes.normal[i0]=new THREE.BufferAttribute(new Float32Array(n*3),3);const inf=m.morphTargetInfluences,dic=m.morphTargetDictionary;m.geometry=g;m.morphTargetInfluences=inf;m.morphTargetDictionary=dic;
      const ms=[].concat(m.material).map(x=>{const c=x.clone(),f=x.onBeforeCompile,k=x.customProgramCacheKey;c.onBeforeCompile=(s,r)=>{f.call(x,s,r);s.uniforms.uJw=this.uJ;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+JG).replace('#include <morphnormal_vertex>','#include <morphnormal_vertex>\nobjectNormal=jT(objectNormal,aJ);').replace('#include <morphtarget_vertex>','#include <morphtarget_vertex>\ntransformed=jP(transformed,aJ);')};c.customProgramCacheKey=()=>k.call(x)+'|jaw';return c});this.un.push([m,m.material,o]);m.material=Array.isArray(m.material)?ms:ms[0]}}
  // no opening anywhere: every edge belongs to two triangles (edges of the original's own openings, neck and lids, are counted apart)
  check(){const g=this.geo,I=g.index.array,P=g.attributes.position,W=g.attributes.aW,k=i=>W.getX(i)>0?'w'+i:Math.round(P.getX(i)*1e5)+','+Math.round(P.getY(i)*1e5)+','+Math.round(P.getZ(i)*1e5),K=[];for(let i=0;i<P.count;i++)K.push(k(i));const E=new Map();for(let t=0;t<I.length;t+=3)for(let j=0;j<3;j++){const a=K[I[t+j]],b=K[I[t+(j+1)%3]];if(a===b)continue;const q=a<b?a+'|'+b:b+'|'+a;E.set(q,(E.get(q)||0)+1)}let far=0,near=0;const v=V();for(const[q,n]of E)if(n===1){const c=q.split('|').find(x=>x[0]!=='w');if(!c){near++;continue}const[x,y,z]=c.split(',').map(Number);v.set(x,y,z).multiplyScalar(1e-5);v.distanceTo(this.A)<.03?near++:far++}return{near,far}}
  // ---- one number moves everything. s: tip under the undented skin (negative: still in the air), dt: only for how the edge is carried along ----
  depth(s,dt=0){const n=this.n1,q=this.n2,v=dt>0?(s-this.s)/dt:0;this.v=v;this.s=s;this.max=Math.max(this.max,s);const M=this.max,back=M-s,in_=ss(YIELD,YIELD+.0022,M);
    // the edge is dragged the way the needle goes, and lets go slowly
    const want=in_*clamp(v*24,-1,1);this.drag+=(want-this.drag)*(1-Math.exp(-(Math.abs(want)>Math.abs(this.drag)?22:3.2)*dt));
    const rs=needleR(Math.max(0,s)),rm=needleR(M),D0=Math.max(0,Math.min(s,YIELD));
    // dent: follows the tip, springs back when the skin gives way, a little of it stays as long as the steel is in
    n[0]=M<YIELD?D0:lerp(YIELD,.0026+.0016*Math.max(0,this.drag)-.0012*ss(0,.03,back),ss(YIELD,YIELD+.007,M));
    n[1]=in_*(Math.max(rs+.00022,rm*(.56-.10*ss(0,.10,back)))); // hole: never narrower than the steel in it
    n[2]=in_*(.25+.95*ss(.0018,.0070,rm));                         // tears run on as it gets thicker
    n[3]=in_*(rm*.20-.42*rm*Math.max(0,this.drag)+.34*rm*Math.max(0,-this.drag)+.0004);
    q[0]=.0032*ss(.012,.085,M)*this.life+.0010*ss(0,YIELD,M);q[1]=0;/* nothing travels under the brow: it pulled the face out of shape */q[2]=clamp(M<.02?.02:s,0,.13);
    // how full the wound stands, how strongly the skin is pressed white
    const u=this.u;if(u){u.uN1.value.set(...n);u.uN2.value.set(...q);u.uNF.value.set(this.bl,D0/YIELD*(1-in_),in_,ss(.01,.09,M))}return this}
  // ---- the face: from the same number ----
  // w: weights of the face morphs, replaced or added. Muscles pull before the touch, hold through the dent, and let go once the depth is past what they can answer to
  face(on=true){const f=this.f;if(!f||this.pt0)return;const S=this;this.pt0=f.put;f.put=function(){const j=this.w[1];S.act(this.w);S.pt0.call(this);this.w[1]=j}}
  act(w){const M=this.max,a=this.brace||0,c=ss(-.002,YIELD,M),p=ss(YIELD,YIELD+.012,M),scr=(this.scr||0)*(1-p),T=this.tt||0,J=this.uJ.value,wj=w[1];w[1]=0;
    J.x=wj*.306;J.w=0;if(!a&&!M&&!scr)return;const k=1-p,tr=Math.sin(T*57)*.04+Math.sin(T*39)*.03,m=Math.max(a*.9,c),R=(n,v,q)=>{const i=IX[n];w[i]=lerp(w[i],v,q)};
    // braced: teeth together, brows down, waiting for it
    R('brow_down',.55*a+.45*c+tr*c,m*k);R('narrow',.35*a+.5*c,m*k);R('ee',.30*a+.40*c+tr,m*k);R('sneer',.25*a+.35*c,m*k);R('brow_up',.10*a,m*k);R('fear',.45*a,m*k);for(const n of['wide','frown','smile','oh'])R(n,0,m*k);let jaw=lerp(wj*.306,.012,m);
    // the scream: the jaw is dropped as far as the joint lets it, lips drawn back off the teeth, eyes screwed up
    if(scr>.001){for(const n in SCREAM)R(n,SCREAM[n],scr);w[0]=lerp(w[0],.40+.10*Math.sin(T*9),scr);jaw=lerp(jaw,.455+.020*Math.sin(T*37)+.014*Math.sin(T*61),scr)}
    // the stroke: every muscle lets go at once. Nothing pulls at the face any more; the jaw hangs by its own weight, a little more when he is gone
    if(p>0){const d=this.slack||0;for(const n in IX)if(IX[n]>1&&IX[n]!==14)R(n,0,p);R('fear',0,p);R('look_u',.22+.10*d,p);R('look_l',.60,p);/* the eyes stay where they drifted to and look at nobody; the lids come halfway down by their own weight */w[0]=lerp(w[0]*(1-p),clamp(.52+.12*d+(this.blinkT||0),0,1),p);jaw=lerp(jaw,(this.jw0??.27)*(1-d)+.17*d,p)}
    J.x=Math.max(0,jaw);J.w=.0075*ss(.12,.45,jaw)}
  // ---- shader ----
  hook(blood){const S=this;for(const m of[].concat(this.mesh.material)){const f=m.onBeforeCompile,k=m.customProgramCacheKey;m.onBeforeCompile=(s,r)=>{f.call(m,s,r);Object.assign(s.uniforms,S.u,blood.u);
      s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>\nattribute float aW;varying float vNW;varying vec4 vNP;\n${ND}${JG}`).replace('#include <morphnormal_vertex>',`#include <morphnormal_vertex>
 vec3 nP=nd(position,objectNormal);vNW=aW;{vec3 c=position-uNA;float r=length(c.yz);vec2 e=r>1e-6?c.yz/r:vec2(1.,0.);vNP=vec4(max(0.,r-${RB.toFixed(4)}),e,step(-.055,c.x));
 if(aW>0.){float th=atan(e.y,e.x),R=uN1.y*(1.+uN1.z*nTear(th));vec3 rim=nP;float bump=.5+.5*sin(th*7.+aW*9.)*sin(th*3.-aW*14.);
  if(aW<=1.){float inner=uN1.y*(1.02-.10*bump*(1.-aW))+.00004;nP=vec3(rim.x-aW*${DEEP.toFixed(3)}*smoothstep(0.,.0035,uN1.y),uNA.yz+e*mix(length(rim.yz-uNA.yz),inner,smoothstep(0.,.42,aW)));objectNormal=normalize(vec3(.25,-e));}
  else{float k=aW-2.,lv=uNF.x;float wl=mix(.40,.03,lv),R1=mix(length(rim.yz-uNA.yz),uN1.y*1.02,smoothstep(0.,.42,wl));nP=vec3(rim.x-wl*${DEEP.toFixed(3)}*smoothstep(0.,.0035,uN1.y)+(1.-k*k)*uN1.y*.16*lv,uNA.yz+e*R1*k);objectNormal=normalize(vec3(1.,e*k*.55*lv));}}
 else if(abs(c.x)<.09&&r<.075||uN2.y>0.){vec3 t=normalize(abs(objectNormal.y)<.9?cross(objectNormal,vec3(0.,1.,0.)):cross(objectNormal,vec3(1.,0.,0.))),b=cross(objectNormal,t);const float h=.00045;vec3 n2=cross(nd(position+t*h,objectNormal)-nP,nd(position+b*h,objectNormal)-nP);if(dot(n2,n2)>1e-20)objectNormal=normalize(n2);}objectNormal=jT(objectNormal,aJ);}`).replace('#include <morphtarget_vertex>','transformed+=nP-position;\n#include <morphtarget_vertex>\ntransformed=jP(transformed,aJ);').replace('#include <common>','#include <common>\nuniform vec4 uNF;');
      s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>\nvarying float vNW;varying vec4 vNP;uniform vec4 uN1,uN2,uNF;uniform sampler2D uNZ;float nBump=0.;${blood.GLSL}`)
        .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
 {float r=vNP.x,th=atan(vNP.z,vNP.y);vec3 z1=textureLod(uNZ,vRest.zy*21.,0.).rgb,z2=textureLod(uNZ,vRest.yz*63.+.3,0.).rgb;vec3 raw=vec3(.046,.021,.0125),deep=vec3(.0052,.0058,.0030),fat=vec3(.105,.088,.037);
 if(vNW<=0.&&vNP.w>.5&&r<.06){float R=uN1.y;
  // pressed: white where it is stretched, dark round it where the blood has gone to
  float pr=uNF.y;diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*1.55+vec3(.035,.036,.026),pr*exp(-r*r/.000045)*.85);diffuseColor.rgb*=1.-pr*.34*exp(-pow((r-.013)/.006,2.));
  // folds that run towards the point
  float fo=sin(th*17.+sin(th*3.)*2.+z1.r*2.)*.6+sin(th*29.+1.)*.4;nBump+=fo*.00030*(pr+.30*uNF.z)*smoothstep(.0006,.0035,r)*exp(-r/.0075);
  // bruise: spreads with the depth, never even
  float br=uNF.z*smoothstep(.006+.024*uNF.w,.002,r-(z1.g-.5)*.016);diffuseColor.rgb*=mix(vec3(1.),vec3(.40,.42,.33),br*.8);
  // the torn edge: scraped, wet, thin dark cracks in line with the splits
  float ed=uNF.z*smoothstep(.0007+R*.34,.0001+R*.05,r+(z2.g-.5)*.0014);diffuseColor.rgb=mix(diffuseColor.rgb,mix(raw*1.5,raw*.6,z2.r),ed);roughnessFactor=mix(roughnessFactor,.20,ed);nBump+=(z2.b-.5)*.00035*ed;}
 else if(vNW>0.&&vNW<=1.){float w=vNW+(z2.r-.5)*.05;vec3 c=mix(raw*2.0,raw*1.2,smoothstep(.0,.05,w));c=mix(c,fat*(.6+.7*z2.g),smoothstep(.05,.11,w)*smoothstep(.34,.24,w));c=mix(c,raw*(.55+.9*z2.b),smoothstep(.24,.34,w));c=mix(c,deep,smoothstep(.45,.85,w));diffuseColor.rgb=c;roughnessFactor=.18;nBump+=(z2.g-.5)*.0006;}
 else if(vNW>1.){diffuseColor.rgb=deep*1.2;roughnessFactor=.05;}
 if(vNW<=0.)bloodOn(vRest,diffuseColor.rgb,roughnessFactor,nBump,1.);}`).replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\n if(vNW>0.||uBG>0.)metalnessFactor*=1.-max(step(.0001,vNW),uBG);').replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
 {vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx);float dt=dot(sx,r1),l=abs(dt);vec2 dh=vec2(dFdx(nBump),dFdy(nBump))+uBD;if(l>1e-14){vec3 q=sign(dt)*(dh.x*r1+dh.y*r2)/l;q*=min(1.,1.6/max(1e-4,length(q)));normal=normalize(normal-q);}}`)};
      m.customProgramCacheKey=()=>k.call(m)+'|needle';m.needsUpdate=true}}
  dispose(){for(const[m,a,o]of this.un||[]){for(const x of[].concat(m.material))x.dispose();m.geometry.dispose();m.material=a;m.geometry=o}this.un=[];if(this.pt0&&this.f)this.f.put=this.pt0;this.pt0=null}
}
