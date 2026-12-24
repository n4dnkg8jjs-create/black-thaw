// The three wide streets: a second row of trees between the walkers and the house fronts, benches, cycle racks, hedges round the trees,
// and the water tower that closes the view along Bankgatan. The light that closes Kungsgatan stands in harbour.js.
import {noise2} from '../core/util.js';import * as L from './layout.js';import {Kit} from './kit.js';import {G} from '../core/game.js';import {place,placedNear} from './props.js';import {DOORS} from './buildings.js';import {SPOTS} from './setpieces.js';
const hash=(a,b,c=0)=>{const v=Math.sin(a*127.1+b*311.7+c*74.7)*43758.5;return v-Math.floor(v)};
export function buildAvenues(parent){const K=new Kit('av',{far:230}),D=new Kit('avd',{far:110,shadow:false,cell:42}),P=G.phys,pois=Object.values(L.POI),at=(x,z)=>{K.at(x,z);D.at(x,z)};
  const near=(x,z,r)=>{for(const d of DOORS){const n=[Math.sin(d.yaw),Math.cos(d.yaw)],a=(x-d.x)*n[0]+(z-d.z)*n[1],b=Math.abs((x-d.x)*n[1]-(z-d.z)*n[0]);if(a>-1&&a<9&&b<r+1.5)return true}
    for(const b of L.BUILDINGS)if(Math.abs(b.x-x)<b.w/2+r+.9&&Math.abs(b.z-z)<b.d/2+r+.9)return true;for(const p of pois)if(Math.hypot(p.x-x,p.z-z)<r+3.5)return true;
    for(const id in SPOTS)for(const p of SPOTS[id])if(p[1]<2.5&&Math.hypot(p[0]-x,p[2]-z)<r+2.5)return true;return placedNear(x,z,r+.7)};
  for(const o of L.BOUL)for(const s of[-1,1])for(let u=o.a+18;u<o.b-10;u+=7){const lz=((u+420)%84+84)%84;if(lz<13||lz>71)continue;const x=o.ax?o.v+s*13.1:u,z=o.ax?u:o.v+s*13.1,i=Math.floor((x+420)/84),j=Math.floor((z+420)/84),q=L.SPECIAL[i+','+j]||{};
    if(Math.abs(x-L.lineAt(L.CANAL))<13||L.district(x,z)==='Foundry'||L.district(x,z)==='Harbour'&&o.v===84||q.hq||q.embassy||q.church&&u%2)continue;const yaw=o.ax?(s>0?-Math.PI/2:Math.PI/2):(s>0?Math.PI:0),h=hash(x,z),k=Math.round((u-o.a)/7)%2;
    if(!k){if(near(x,z,1))continue;at(x,z);const id=q.church||q.park?(h<.5?'oak_a':'oak_leaf'):h<.3?'linden_leaf':h<.65?'linden_a':'linden_b';place(id,x,.15,z,h*6.28,.92+hash(z,x)*.22);
      // a square bed with a low clipped hedge rail and dry stalks under the snow
      const w=1.05;for(const[a,b,c,d]of[[0,w,2*w+.12,.12],[0,-w,2*w+.12,.12],[w,0,.12,2*w-.12],[-w,0,.12,2*w-.12]]){K.bb('stone',x+a,.235,z+b,c,.17,d,{b:.03})}P.box(x,.22,z,w+.06,.1,w+.06,0,{mat:'snow'});
      const rows=[];for(const[t,y]of[[1,.2],[.72,.27],[.3,.33],[.03,.35]]){const r=[];for(let c=0;c<12;c++){const a=c/12*6.2832,e=t*w*.98/Math.max(Math.abs(Math.cos(a)),Math.abs(Math.sin(a)));r.push([x+Math.cos(a)*e,y+(t<1?.05*noise2(x+a,z):0),z-Math.sin(a)*e])}rows.push(r)}K.sheet('snowg',rows,{closed:true});if(h>.4)place('grass_a',x+.45,.24,z-.4,h*9,.55)}
    else if(h<.30){if(!near(x,z,1.1))place('bench',x,.15,z,yaw)}
    else if(h<.40){if(!near(x,z,.8))place('planter',x,.15,z,yaw)}
    else if(h<.50){if(near(x,z,1.3))continue;at(x,z);for(let n=-2;n<=2;n++)place('bike',x+(o.ax?0:n*.72),.15,z+(o.ax?n*.72:0),yaw+.06*n)}
    else if(h<.58){if(!near(x,z,.6))place('bin',x,.15,z,yaw)}}
  waterTower(K,D,506,-6);
  K.build(parent);D.build(parent)}
// brick water tower: a narrowing shaft with pilasters and slit windows, a wider tank storey with a cornice, a copper cone with a vane
function waterTower(K,D,x,z){const y=L.heightAt(x,z)-.6,P=G.phys;K.at(x,z);D.at(x,z);K.cyl('stone',x,y-1.5,z,6.2,5.7,3,20);K.cyl('brick',x,y+1.5,z,5.1,4.5,22,20,{cap:false});P.box(x,y+13,z,4,14,4);P.box(x,y+13,z,4,14,4,Math.PI/4);for(let k=0;k<5;k++)P.box(x,y,z,6.05,1.5,1.9,k*Math.PI/5,{mat:'stone'});
  for(let k=0;k<10;k++){const a=k*.6283,c=Math.sin(a),n=Math.cos(a);K.rod('brick2',[x+c*5.15,y+1.4,z+n*5.15],[x+c*4.6,y+23.6,z+n*4.6],.42,5);if(k%2===0)for(const h of[6,12,18]){const r=5.1-(h-1.5)/22*.6;K.bb('stoneP',x+c*(r-.02),y+h-.95,z+n*(r-.02),1.0,.16,.34,{yaw:a,b:.03});K.box('trimD',x+c*r*.985,y+h,z+n*r*.985,.62,1.7,.12,a);K.box(h===12&&k===4?'lamp':'glassD',x+c*(r-.01),y+h,z+n*(r-.01),.5,1.56,.1,a)}}
  for(const[a,b,h,r0,r1]of[['stoneP',23.2,.5,5.0,5.9],['brick',23.7,7.6,5.9,5.9],['stoneP',31.1,.45,6.0,6.35]])K.cyl(a,x,y+b,z,r0,r1,h,20);for(let k=0;k<20;k++){const a=(k+.5)*.31416,c=Math.sin(a),n=Math.cos(a);K.bb('stoneP',x+c*5.55,y+22.9,z+n*5.55,.3,.9,.7,{yaw:a,b:.04});K.box('trimD',x+c*5.9,y+27.6,z+n*5.9,.95,2.7,.16,a);K.box(k%7===3?'lamp':'glassD',x+c*5.92,y+27.6,z+n*5.92,.78,2.5,.16,a);K.box('trimD',x+c*5.96,y+27.8,z+n*5.96,.8,.06,.16,a)}
  K.cyl('green',x,y+31.55,z,6.5,.9,6.2,20);K.cyl('green',x,y+37.75,z,.95,.8,1.5,10);K.cyl('green',x,y+39.25,z,1.05,.05,1.5,10);K.rod('iron',[x,y+40.4,z],[x,y+43.4,z],.05,5);K.box('iron',x+.45,y+42.6,z,1.3,.34,.03);K.box('redL',x,y+43.5,z,.26,.3,.26);
  for(let k=0;k<7;k++){const a=k*.9+.4,c=Math.sin(a),n=Math.cos(a);K.blob('snowg',x+c*5.1,y+32.5,z+n*5.1,1.7,.4,1.1,k,8)}
  K.bb('stoneP',x-5.35,y+1.4,z,.5,3.6,2.3,{b:.06});K.box('wood',x-5.62,y+1.3,z,.1,2.7,1.5);for(const e of[-.37,.37])K.box('iron',x-5.69,y+1.4,z+e,.05,.08,.6)}
