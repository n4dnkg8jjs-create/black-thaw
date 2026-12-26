// Rooms of the third act: the cellar under the clinic, where the dead lie until somebody has time for them.
import * as F from './furniture.js';import {P} from './roomprops.js';import {plan,front,back} from './roomplans.js';
const PI=Math.PI,H=PI/2;
// six drawers, two rows. o = the one that is pulled out a little
const drawers=(k,open)=>{const W=.92,Hh=.74,D=2.1;k.b('greyD',0,0,D/2,W*3+.22,.14,D,{r:.004});k.b('greyD',0,.14+Hh*2,D/2,W*3+.22,.10,D,{r:.004});for(const x of[-1.5*W-.07,1.5*W+.07])k.b('greyD',x,.14,D/2,.08,Hh*2,D,{r:.004});k.b('black',0,.14,D-.012,W*3,Hh*2,.02,{r:0,occ:0});
  for(let r=0;r<2;r++)for(let i=0;i<3;i++){const x=(i-1)*W,y=.14+r*Hh,n=r*3+i,z=D+(n===open?1.5:0);k.b('steel',x,y+.02,z+.02,W-.05,Hh-.05,.045,{r:.012});k.tube('chrome',[[x-.12,y+Hh*.52,z+.045],[x-.12,y+Hh*.52,z+.10],[x+.12,y+Hh*.52,z+.10],[x+.12,y+Hh*.52,z+.045]],.012,{seg:6});k.b('brass',x,y+Hh*.72,z+.046,.16,.07,.006,{r:.002,occ:0});k.b('paper',x,y+Hh*.72+.008,z+.050,.13,.05,.002,{r:0,occ:0});
    if(n===open){k.b('steel',x,y+.10,D-.4+.75,W-.16,.03,2.2,{r:.004});for(const s of[-1,1])k.b('steel',x+s*(W/2-.09),y+.10,D-.4+.75,.02,.09,2.2,{r:.003,occ:0});k.pad('linen',x,y+.13,D-.4+.75,W-.24,.03,1.9,{e:.1})}}
  k.solid(0,D/2,W*3+.22,D,1.75,{mat:'metal'});k.solid((open%3-1)*W,D+.75,W-.1,1.5,1.02,{mat:'metal',cam:0})};
plan('morgue',9.6,7.2,(k,o)=>{const m=k.room(0,0,9.6,7.2,2.6,{wall:'plasterW',wallT:.85,dado:{h:1.7,m:'tileG',rail:'greyD'},floor:'tileD',skirt:'greyD',amb:.24});
  front(k,1.5,7.2,{lc:'greyD',c:'greyD',w:1.05,h:2.1,solid:1});k.shell();
  k.on(m,'n',5.6,()=>drawers(k,4));for(let i=0;i<6;i++){const x=5.6+((i%3)-1)*.92;if(i%3!==1)k.goal('d'+(i+1),x,2.95,PI)}
  // the hatch the coal comes through, and the heap below it
  k.on(m,'e',5.4,()=>{k.b('iron',0,1.25,.05,1.15,.95,.09,{r:.01});k.b('greyD',0,1.32,.10,1.0,.80,.04,{r:.008});for(const s of[-.3,.3])k.cyl('iron',s,2.14,.12,.03,.03,.14,{rz:H,seg:8});k.tube('steel',[[-.12,1.45,.13],[-.12,1.45,.19],[.12,1.45,.19],[.12,1.45,.13]],.011,{seg:6});
    for(let i=0;i<46;i++){const a=k.R()*PI,r=Math.sqrt(k.R())*.95,s=.07+k.R()*.13;k.b('black',Math.cos(a)*r,Math.max(0,.62-r*.62)*k.R(),Math.sin(a)*r*.8+.08,s*1.2,s,s,{r:.02,occ:0,ry:k.R()*3,rz:k.R()*2})}k.solid(0,.35,1.7,.7,.42,{mat:'stone',cam:0});for(const[y]of[[.5],[.9]])k.b('iron',.62,y,.10,.06,.05,.2,{r:.006});k.at(.95,.34,.2,()=>{k.tube('walnut',[[0,.1,0],[0,1.25,-.16]],.016,{seg:7});k.b('iron',0,.02,.02,.24,.30,.03,{r:.01,rx:-.12})})});k.goal('coal',8.05,5.4,-H);
  // the table under the lamp, the surgeon's desk, a sink
  k.at(2.3,3.3,0,()=>{k.b('steel',0,.84,0,.80,.03,2.05,{r:.01});for(const s of[-1,1])k.b('steel',s*.39,.87,0,.02,.06,2.05,{r:.004,occ:0});for(const s of[-1,1])k.b('steel',0,.87,s*1.015,.80,.06,.02,{r:.004,occ:0});for(const[x,z]of[[-.3,-.85],[.3,-.85],[-.3,.85],[.3,.85]])k.cyl('steel',x,0,z,.025,.025,.84,{seg:10});k.b('steel',0,.22,0,.66,.02,1.75,{r:.004});for(const s of[-1,1])k.b('steel',0,.20,s*.85,.62,.025,.03,{r:0,occ:0});k.b('iron',0,.0,0,.18,.01,.18,{r:0,occ:0});k.pad('linen',.05,.885,-.7,.42,.05,.34,{e:.3});k.solid(0,0,.85,2.1,.95,{mat:'metal'})});
  k.on(m,'w',3.3,()=>{F.basin(k,{shelf:1});F.towel?.(k,.62,1.35,.4,'linen')});k.on(m,'w',5.2,()=>F.hooks(k,0,1.68,3,['white','white','rubber'],{c:'greyD'}));k.on(m,'w',1.3,()=>F.rack(k,1.7,2.0,.42,{fill:(k,i,y,w,d,q)=>F.goods(k,i,y,w,d,q,'medicine')}));
  k.at(6.4,6.55,PI,()=>{F.desk(k,1.4,'greyD');F.lampTable(k,-.48,.755,.05,{sc:0x4f7a63});F.papers(k,.12,.755,0,2,['list','typed']);F.mug(k,.52,.755,.10)});k.goal('book',6.4,5.65,0);k.at(4.4,6.3,H,()=>F.chairSteel(k,'greyD'));
  k.at(3.9,5.0,.35,()=>{for(const[x,z]of[[-.28,-.85],[.28,-.85],[-.28,.85],[.28,.85]]){k.tube('steel',[[x,.12,z],[x,.72,z]],.014,{seg:6});k.cyl('rubber',x,.06,z,.06,.06,.03,{rz:H,seg:12})}k.b('steel',0,.72,0,.62,.03,1.95,{r:.008});k.pad('linen',0,.75,0,.58,.05,1.85,{e:.12});k.pad('woolG',0,.80,.5,.50,.05,.55,{e:.3});k.solid(0,0,.65,2.0,.8,{mat:'metal',cam:0})});k.goal('trolley',3.0,5.0,H);
  F.pendant(k,2.3,3.3,2.6,1.95,{c:'white',i:1.7});F.tube(k,5.6,4.0,2.6,'x',{i:1.15});k.on(m,'s',8.3,()=>F.clock(k,0,2.05));
  return k.finish({name:o.name||'Cellar of the clinic',amb:1.55,wet:.3,theme:'room'})});
