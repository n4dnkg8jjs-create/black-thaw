// The people behind the glass: two rows of the gallery, light figures, who sit still and look, and look away when it happens.
import {G} from '../core/game.js';import {Actor,V,turn,lerp,damp,smooth} from './cine.js';import {model} from '../core/assets.js';import {Y0} from '../world/interior.js';
const D1=V(),D2=V(),Y=V(0,1,0),X=V(1,0,0),PI=Math.PI,seat=(r,j)=>[-.35+j*.45,.06+r*.20,4.73+r*.85];
const WHO=[['civ_f3',0,2,{coat:0x23211f,all:0x2a2725},.9],['civ_m2',0,3,{coat:0x2f2d2a},.45],['officer',1,5,null,0],['civ_m2',1,1,{coat:0x3b322a,trousers:0x24211e},.6]];
export class Witnesses{
  constructor(){this.l=[];this.t=0;this.n=0;this.k=0;this.hit=0;this.dead=false}
  async load(){await Promise.all([...new Set(WHO.map(w=>w[0]))].map(n=>model('char_'+n)));if(this.dead)return this;
    for(const[id,r,j,tint,soft]of WHO){const[x,y,z]=seat(r,j),a=new Actor(id,x,Y0+y,z,PI+(x-.3)*.10,{nolod:false,seed:3+j*7+r,...(tint?{tint}:{})}),c=a.ch;c.groundY=()=>Y0+y;a.lvl=0;a.fresh=1;c.pose?.('sit',{fade:0,at:j*.7});for(let i=0;i<8;i++)a.update(.05);if(c.lodM?.length)c.setLod(true);/* the gallery has hardly any light of its own: what falls through the glass is given to them */for(const m of c.lodM?.length?c.lodM:c.meshes)for(const mt of[].concat(m.material))if(mt.emissive&&mt.map){mt.emissive.set(0x8fa0a6);mt.emissiveMap=mt.map;mt.emissiveIntensity=.16;mt.needsUpdate=true}
      const o={a,s:j*1.7+r*2.3,soft,d:0};for(const m of[...c.meshes,...(c.lodM||[])])m.castShadow=false;a.post=()=>{const q=o.d*soft,n=Math.sin(this.t*.31+o.s)*.05;turn(c,'spine_02',X,-q*.16-.02*Math.sin(this.t*1.5+o.s));turn(c,'neck_01',X,-q*.30-.05);turn(c,'Head',X,-q*.34-.06);turn(c,'Head',Y,n+q*.35*(j&1?1:-1))};this.l.push(o)}
    // the small lamp by the far door of the gallery; it is nearly dark in there
    this.lamp=G.inside?.lamps&&{x:1.0,y:Y0+2.5,z:5.0,c:0xffdcb0,i:3.2,r:4.2};if(this.lamp)G.inside.lamps.push(this.lamp);return this}
  flinch(){this.hit=1}
  // they are drawn only while the window can be in the picture
  update(dt){this.t+=dt;this.k+=dt;const c=G.camera;if(c){c.getWorldDirection(D1);D2.set(1,Y0+1.6,3.6).sub(c.position).normalize();const on=D1.dot(D2)>.12&&c.position.z<3.75;if(on!==this.on){this.on=on;for(const o of this.l)o.a.ch.root.visible=on}if(!on){this.k=Math.min(this.k,.1);return}}if(++this.n%2)return;const d=this.k;this.k=0;for(const o of this.l){o.d=damp(o.d,this.hit,o.soft>.7?5:2.2,d);o.a.update(d)}}
  dispose(){this.dead=true;for(const o of this.l)o.a.dispose();this.l.length=0;const L=G.inside?.lamps,i=L?L.indexOf(this.lamp):-1;if(i>=0)L.splice(i,1)}}
