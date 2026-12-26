// Small helpers shared everywhere: random, noise, springs, geometry batching.
import * as THREE from 'three';
export const clamp=(v,a,b)=>v<a?a:v>b?b:v, lerp=(a,b,t)=>a+(b-a)*t, sat=v=>clamp(v,0,1);
export const damp=(a,b,l,dt)=>lerp(a,b,1-Math.exp(-l*dt));
export const smooth=(a,b,v)=>{const t=sat((v-a)/(b-a));return t*t*(3-2*t)};
export const wrapPi=a=>{a=(a+Math.PI)%(2*Math.PI);if(a<0)a+=2*Math.PI;return a-Math.PI};
export const dampAngle=(a,b,l,dt)=>a+wrapPi(b-a)*(1-Math.exp(-l*dt));
export const dist2=(ax,az,bx,bz)=>Math.hypot(ax-bx,az-bz);
export const pick=(a,r=Math.random)=>a[Math.floor(r()*a.length)];
export const rand=(a,b)=>a+Math.random()*(b-a);
export function rng(seed){let s=seed>>>0;return()=>{s=(s+0x6D2B79F5)|0;let t=Math.imul(s^(s>>>15),1|s);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296}}
const hash=(x,y)=>{let h=Math.imul(x,374761393)+Math.imul(y,668265263);h=Math.imul(h^(h>>>13),1274126177);return((h^(h>>>16))>>>0)/4294967296};
export function noise2(x,y){const xi=Math.floor(x),yi=Math.floor(y),xf=x-xi,yf=y-yi,u=xf*xf*(3-2*xf),v=yf*yf*(3-2*yf);
  return lerp(lerp(hash(xi,yi),hash(xi+1,yi),u),lerp(hash(xi,yi+1),hash(xi+1,yi+1),u),v)}
export function fbm(x,y,o=4){let s=0,a=.5,n=0;for(let i=0;i<o;i++){s+=a*noise2(x,y);n+=a;x*=2.03;y*=2.03;a*=.5}return s/n}
// critically controllable spring (used for recoil, camera, sway)
export class Spring{constructor(k=120,c=14,n=1){this.k=k;this.c=c;this.x=new Float64Array(n);this.v=new Float64Array(n);this.t=new Float64Array(n)}
  kick(i,v){this.v[i]+=v} step(dt){const n=Math.max(1,Math.ceil(dt/0.008)),h=dt/n;for(let s=0;s<n;s++)for(let i=0;i<this.x.length;i++){this.v[i]+=(-this.k*(this.x[i]-this.t[i])-this.c*this.v[i])*h;this.x[i]+=this.v[i]*h}}}
// Batches boxes/quads/geometries by material key into few meshes.
export class Batch{
  constructor(){this.b=new Map()}
  _(k){let o=this.b.get(k);if(!o)this.b.set(k,o={p:[],n:[],u:[],i:[]});return o}
  quad(k,a,b,c,d,n,uv){const o=this._(k),s=o.p.length/3;o.p.push(...a,...b,...c,...d);for(let i=0;i<4;i++)o.n.push(...n);o.u.push(...uv);o.i.push(s,s+1,s+2,s,s+2,s+3)}
  // axis box with yaw; UVs in metres/scale so textures keep real size. faces: string of +x-x+y-y+z-z flags
  box(k,cx,cy,cz,w,h,d,yaw=0,s=3,skip='',kTop){const c=Math.cos(yaw),q=Math.sin(yaw),x=w/2,y=h/2,z=d/2;
    const P=(a,b,e)=>[cx+a*c+e*q,cy+b,cz-a*q+e*c],N=(a,b,e)=>[a*c+e*q,b,-a*q+e*c],y0=cy-y;
    const V=[y0/s,(y0+h)/s];
    if(!skip.includes('f'))this.quad(k,P(-x,-y,z),P(x,-y,z),P(x,y,z),P(-x,y,z),N(0,0,1),[0,V[0],w/s,V[0],w/s,V[1],0,V[1]]);
    if(!skip.includes('b'))this.quad(k,P(x,-y,-z),P(-x,-y,-z),P(-x,y,-z),P(x,y,-z),N(0,0,-1),[0,V[0],w/s,V[0],w/s,V[1],0,V[1]]);
    if(!skip.includes('r'))this.quad(k,P(x,-y,z),P(x,-y,-z),P(x,y,-z),P(x,y,z),N(1,0,0),[0,V[0],d/s,V[0],d/s,V[1],0,V[1]]);
    if(!skip.includes('l'))this.quad(k,P(-x,-y,-z),P(-x,-y,z),P(-x,y,z),P(-x,y,-z),N(-1,0,0),[0,V[0],d/s,V[0],d/s,V[1],0,V[1]]);
    if(!skip.includes('t'))this.quad(kTop||k,P(-x,y,z),P(x,y,z),P(x,y,-z),P(-x,y,-z),[0,1,0],[0,0,w/s,0,w/s,d/s,0,d/s]);
    if(!skip.includes('u'))this.quad(k,P(-x,-y,-z),P(x,-y,-z),P(x,-y,z),P(-x,-y,z),[0,-1,0],[0,0,w/s,0,w/s,d/s,0,d/s]);}
  flat(k,x0,z0,x1,z1,y,s=4){this.quad(k,[x0,y,z1],[x1,y,z1],[x1,y,z0],[x0,y,z0],[0,1,0],[x0/s,-z1/s,x1/s,-z1/s,x1/s,-z0/s,x0/s,-z0/s])}
  geo(k,g,m){g=g.index?g:g.clone();const o=this._(k),s=o.p.length/3,p=g.attributes.position,n=g.attributes.normal,u=g.attributes.uv,v=new THREE.Vector3(),nm=new THREE.Matrix3().getNormalMatrix(m);
    for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(m);o.p.push(v.x,v.y,v.z);v.fromBufferAttribute(n,i).applyMatrix3(nm).normalize();o.n.push(v.x,v.y,v.z);u?o.u.push(u.getX(i),u.getY(i)):o.u.push(0,0)}
    if(g.index)for(let i=0;i<g.index.count;i++)o.i.push(s+g.index.getX(i));else for(let i=0;i<p.count;i++)o.i.push(s+i)}
  cyl(k,x,y,z,r0,r1,h,seg=12){this.geo(k,new THREE.CylinderGeometry(r1,r0,h,seg),new THREE.Matrix4().makeTranslation(x,y+h/2,z))}
  build(mats,parent,{shadow=true,receive=true}={}){const out=[];for(const[k,o]of this.b){if(!o.i.length)continue;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(o.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(o.n,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(o.u,2));
      g.setIndex(o.p.length/3>65535?new THREE.Uint32BufferAttribute(o.i,1):new THREE.Uint16BufferAttribute(o.i,1));g.computeBoundingSphere();const m=new THREE.Mesh(g,mats[k]||mats.concrete);m.castShadow=shadow&&!mats[k]?.transparent;m.receiveShadow=receive;m.matrixAutoUpdate=false;m.name=k;parent.add(m);out.push(m)}return out}
}
export class Emitter{constructor(){this.h={}}on(e,f){(this.h[e]??=[]).push(f);return()=>this.off(e,f)}off(e,f){this.h[e]=(this.h[e]||[]).filter(x=>x!==f)}emit(e,...a){for(const f of[...(this.h[e]||[])])f(...a)}}
export const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
