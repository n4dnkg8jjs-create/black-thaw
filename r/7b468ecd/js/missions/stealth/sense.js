// Eyes and ears of the guards in a mission building. Low furniture hides a crouching man here (elsewhere only walls do).
import {G} from '../../core/game.js';import {GR} from '../../core/physics.js';import {clamp,wrapPi} from '../../core/util.js';
const BLOCK=GR.WORLD|GR.VEH|GR.PROP,E={x:0,y:0,z:0},T={x:0,y:0,z:0};
const ray=(a,b)=>G.phys.clear?G.phys.clear(a,b,BLOCK):!G.phys.ray(a,{x:(b.x-a.x),y:(b.y-a.y),z:(b.z-a.z)},1,BLOCK);
export const los=(a,b)=>ray(a,b);
// how fast this man notices him: 0 not at all, 1 = one second until he is sure. d: distance; the light and his posture decide
export function vis(site,n,o){/* o: what if he stood there: {x,y,z,cr,sp} (for tests) */const P=G.player;if(!o&&site.hid||P.dead||!P.ch)return 0;const c=n.ch.pos,p=o||P.ch.pos,dx=p.x-c.x,dz=p.z-c.z,d=Math.hypot(dx,dz);if(d>30*(n.B?.o?.eyes??1)||Math.abs(p.y-c.y)>2.2)return 0;
  const yaw=n.ch.yaw+clamp(n.ch.look||0,-1.2,1.2),a=Math.abs(wrapPi(Math.atan2(dx,dz)-yaw)),half=n.B?.st==='search'||n.B?.st==='alarm'?1.2:.98;if(d>1.15&&a>half)return 0;
  const cr=o?o.cr:P.crouching,sit=n.ch.seated;E.x=c.x+Math.sin(yaw)*.12;E.y=c.y+(sit?1.18:1.62);E.z=c.z+Math.cos(yaw)*.12;T.x=p.x;T.z=p.z;let s=0;T.y=p.y+(cr?1.02:1.52);if(ray(E,T))s+=.62;T.y=p.y+(cr?.5:.95);if(ray(E,T))s+=.38;if(!s)return 0;
  const L=site.light.level(p.x,p.y,p.z),sp=o?o.sp||0:Math.hypot(P.ch.vel?.x||0,P.ch.vel?.z||0);
  let k=clamp(1.55-d/(6+20*L),0,1.4)*(a>.62?.5:1)*(.22+.95*L)*(cr?.55:1)*(sp>5?1.45:sp<.3?.8:1);if(d<1.6)k=Math.max(k,1.3);if(P.carrying)k*=1.5;return k*s*1.2}
// how loud a noise is at his ear: walls and shut doors take most of it
export function heard(site,n,p,r){const c=n.ch.pos,d=Math.hypot(p.x-c.x,p.z-c.z);if(d>r||Math.abs(p.y-c.y)>4)return 0;let q=r;if(site.light.at(c.x,c.z)!==site.light.at(p.x,p.z)){E.x=c.x;E.y=c.y+1.5;E.z=c.z;T.x=p.x;T.y=(p.y||0)+1.1;T.z=p.z;q*=G.phys.clear(E,T,GR.WORLD)?.9:.52;const rm=site.light.room(site.light.at(c.x,c.z));if(rm?.o?.loud)q*=.4}else if(site.light.room(site.light.at(c.x,c.z))?.o?.loud)q*=.45;return d<q?1-d/q*.7:0}
