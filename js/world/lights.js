// A fixed pool of real point lights that hop to the nearest lamps and fires, so shader cost never changes.
import * as THREE from 'three';
import {G} from '../core/game.js';import {LAMPS} from './landmarks.js';
export function initLights(E){const n=E.q===undefined?6:{low:3,medium:6,high:9}[G.settings.quality]||6,pool=[];for(let i=0;i<n;i++){const l=new THREE.PointLight(0xffc58a,0,24,1.7);E.scene.add(l);pool.push({l,t:null,k:0})}
  const flash=new THREE.PointLight(0xffd09a,0,16,1.8);E.scene.add(flash);const head=new THREE.SpotLight(0xe9f1ff,0,60,.5,.6,1.4);E.scene.add(head,head.target);
  // dyn: moving or flickering sources that compete with the lamps. {x,y,z,c,i,r,fire:1,pri}: change the fields freely, remove() when done
  const S={pool,flash,head,dyn:new Set(),add(o){S.dyn.add(o);tk=0;return o},remove(o){S.dyn.delete(o);tk=0},flashAt(p,i=60,c=0xffc890){if(i<flash.intensity*.5)return;flash.position.copy(p);flash.color.setHex(c);flash.intensity=i;flash.distance=i>300?34:16}};let tk=0,near=[];
  const d2=(s,p)=>((s.x-p.x)**2+(s.z-p.z)**2+(s.y-p.y)**2*.3)*(s.pri||1),flick=(t,x)=>.78+.13*Math.sin(t*11.3+x)+.09*Math.sin(t*23.7+x*2.1)+.06*Math.sin(t*41+x*.7);
  S.update=dt=>{flash.intensity*=Math.exp(-(flash.distance>20?9:28)*dt);if(flash.intensity<.05)flash.intensity=0;tk-=dt;const p=G.focus;if(!p)return;const src=G.inside?G.inside.lamps:LAMPS,on=G.inside?1:G.weather.lights;
    if(tk<0){tk=.25;const c=[];if(on>=.02)for(const s of src)if(!s.off&&Math.abs(s.x-p.x)<70&&Math.abs(s.z-p.z)<70)c.push(s);for(const s of S.dyn)if(!s.off&&Math.abs(s.x-p.x)<60&&Math.abs(s.z-p.z)<60)c.push(s);for(const s of c)s._d=d2(s,p);near=c.sort((a,b)=>a._d-b._d).slice(0,n);
      const used=new Set();for(const q of pool)if(q.t&&near.includes(q.t))used.add(q.t);for(const q of pool)if(!q.t||!near.includes(q.t)){const f=near.find(s=>!used.has(s));if(f){used.add(f);q.next=f}else q.next=null;q.swap=true}else q.swap=false}
    for(const q of pool){if(q.swap){q.k-=dt*5;if(q.k<=0){q.k=0;q.t=q.next;q.swap=false;if(q.t){q.l.color.setHex(q.t.c||(q.t.W?0xdfeaff:0xffb56b));q.l.distance=q.t.r||24;q.l.position.set(q.t.x,q.t.y,q.t.z)}}}else q.k=Math.min(1,q.k+dt*2.8);const t=q.t;if(!t){q.l.intensity=0;continue}if(S.dyn.has(t)){const f=t.fire?flick(G.time,t.x*3):1;q.l.position.set(t.x+(t.fire?.12*Math.sin(G.time*9+t.z):0),t.y+(t.fire?.16*Math.sin(G.time*13+t.x):0),t.z);q.l.distance=t.r||20;q.l.intensity=q.k*(t.off?0:t.i)*f}else q.l.intensity=q.k*on*(t.i||95)*(t.flick?(.7+.3*Math.sin(G.time*31+t.x)):1)}};
  G.lights=S;return S}
