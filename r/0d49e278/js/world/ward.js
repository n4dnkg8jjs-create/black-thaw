// The ward in St. Birgitta's church: since the harbour went dark the sick lie here, because the church has stoves and candles.
// It stands there from the end of the second act to the end of the third, in free roam as well. The benches are pushed against the walls meanwhile.
import {G} from '../core/game.js';import * as F from './furniture.js';import {P} from './roomprops.js';
const PI=Math.PI,H=PI/2,has=id=>(G.state?.done||[]).includes(id);
export const wardOn=()=>{const m=G.runner?.m?.id;if(m==='m21')return true;return has('m20')&&!has('m30')};
// is there current? (the generator of m21)
export const wardLit=()=>has('m21')||!!G.state?.flags?.ward_lit;
// [x,z,direction from head to feet,cover, who lies in it (kind, seed) or null: made up, or 0: a turned back under the blanket]
export const BEDS=[
 [.10,10.3,H,'woolG',['civ_f3',61]],[.10,12.3,H,'woolB',0],[.10,14.5,H,'wool',['civ_m4',62]],[.10,17.2,H,'plaidB',null],[.10,19.2,H,'woolG',['civ_m1',63]],
 [12.90,10.3,-H,'woolB',['civ_f2',64]],[12.90,12.3,-H,'woolG',0],[12.90,14.5,-H,'plaidB',['civ_m2',65]],[12.90,17.2,-H,'wool',['civ_f4',66]],[12.90,19.2,-H,'woolB',null],
 [3.75,14.2,H,'wool',['civ_f3',67]],[3.75,16.8,H,'woolG',['civ_m3',68]],[9.25,13.0,-H,'woolB',['civ_m5',69]],[9.25,17.4,-H,'wool',0]];
const bump=(k,q)=>{k.pad(q,0,.47,1.25,.46,.26,1.25,{e:.7,ev:.8,nu:14,nv:6});k.pad(q,.05,.50,.66,.50,.30,.50,{e:.8,ev:.8,nu:12,nv:6});k.ball('leatherB',.02,.62,.32,.105,.10,.12,{seg:12,seg2:8})};
const drip=k=>{for(let i=0;i<3;i++)k.b('steel',Math.sin(i*2.094)*.12,.02,Math.cos(i*2.094)*.12,.03,.03,.26,{ry:i*2.094,r:0,occ:0});k.cyl('steel',0,.03,0,.011,.011,1.72,{seg:7});k.tube('steel',[[-.10,1.72,0],[0,1.76,0],[.10,1.72,0]],.006,{seg:5});k.b([0xdfe9e6,'smooth'],.10,1.46,0,.10,.20,.035,{r:.012});k.tube([0xe8efec,'smooth'],[[.10,1.46,0],[.12,1.1,.05],[.05,.75,.22]],.004,{seg:4})};
const screen=(k,w=1.5)=>{for(const s of[-1,0,1])k.b('steel',s*w/2,.05,s===0?.06:-.06,.025,1.70,.025,{r:0});for(const s of[-1,1])k.at(s*w/4,0,s*.17,()=>k.b('linen',0,.30,0,w/2-.05,1.36,.008,{r:0}));k.solid(0,0,w,.2,1.7,{cam:0,mat:'cloth'})};
const table=k=>{F.table(k,1.5,.62,.78,'pine');k.b('linen',0,.782,0,1.44,.006,.56,{r:0,occ:0});for(let i=0;i<5;i++)P.jar(k,-.55+i*.12,.79,-.16,{i});k.lathe('inox',.28,.79,.04,[[0,0],[.12,0],[.16,.07],[.155,.07],[.115,.006],[0,.006]],{seg:18});for(let i=0;i<4;i++)k.b('sheet',.56,.79+i*.03,-.02,.24,.028,.32,{r:.008,occ:0});F.papers(k,-.1,.79,.12,2,['list','typed'])};
const bucket=(k,c='inox')=>k.lathe(c,0,0,0,[[0,0],[.12,0],[.155,.28],[.15,.28],[.115,.012],[0,.012]],{seg:16});
export function ward(k){const m=k.rooms[0];k.lo=1;
  BEDS.forEach(([x,z,yaw,q,who],i)=>k.at(x,z,yaw,()=>{F.bed(k,.86,'iron',{q,hb:.9,mess:who===null?0:1});if(who===0)bump(k,q);
    // the chart at the foot, a stool or a box beside it
    k.b('paper',0,.52,2.075,.18,.24,.004,{r:0,occ:0,rx:-.08});k.at(.70,.38,0,()=>{k.b('pine',0,0,0,.36,.42,.32,{r:.006});if(i%3===0)F.mug(k,0,.425,.02);else if(i%3===1)F.candle(k,0,.425,0,1,.09);else P.bookFlat(k,0,.425,0);k.solid(0,0,.36,.32,.45,{cam:0})})}));
  for(const[x,z,a]of[[.45,11.2,0],[12.5,15.4,0],[3.72,14.95,0]])k.at(x,z,a,()=>drip(k));
  // screens round the bed nobody speaks of
  k.at(1.3,18.22,0,()=>screen(k,1.3));k.at(10.5,16.1,.1,()=>screen(k,1.3));
  // the benches that were in the way
  for(const[x,z,y]of[[2.0,22.6,PI],[10.9,22.6,PI]])for(let i=0;i<2;i++)k.at(x,z+i*.02,y,()=>i?k.b('woolT',.3,.46,-.02,.7,.10,.34,{r:.03}):F.bench(k,2.1,'walnut',{back:1}));
  // two stoves made of oil drums, their pipes out through the windows
  for(const s of[-1,1])k.at(6.5+s*1.95,21.2,0,()=>{for(const a of[-1,1])k.b('stone',a*.2,0,0,.12,.12,.4,{r:.01});k.lathe('iron',0,.12,0,[[0,0],[.29,0],[.30,.02],[.29,.28],[.305,.30],[.29,.32],[.29,.60],[.305,.62],[.29,.64],[.29,.88],[0,.90]],{seg:20});k.b([0xff8a3a,'glow'],0,.30,-.292,.16,.10,.008,{r:0,occ:0,glow:2.4});k.tube('greyD',[[0,1.0,0],[0,2.7,0],[s*.4,3.0,0],[s*4.2,3.3,0]],.06,{seg:9,sm:1,n:14});k.lamp(0,.6,-.6,0xff9a4a,1.5,{r:5,live:2.4});k.solid(0,0,.62,.62,1.0,{mat:'metal',cam:0});F.kettle?.(k,.02,1.02,0)});
  k.on(m,'w',21.0,()=>{k.at(0,.36,0,()=>table(k))});k.on(m,'e',21.0,()=>{k.at(0,.30,0,()=>{for(let i=0;i<3;i++)k.at((i-1)*.36,0,0,()=>k.pad(['wool','woolG','woolB'][i],0,.0,0,.34,.46+.1*(i%2),.42,{e:.3,ev:.4,nu:10,nv:6}));k.solid(0,0,1.1,.5,.6,{cam:0})})});
  k.at(5.35,18.9,0,()=>bucket(k));k.at(7.7,15.3,0,()=>bucket(k,'paintB'));
  // a line with washed bandages between two pillars
  k.tube('black',[[3.2,2.35,15.6],[3.2,2.22,17.8],[3.2,2.35,20]],.005,{seg:4});for(let i=0;i<9;i++)k.b('linen',3.2,1.72+.02*(i%3)-.0,16.2+i*.40,.004,.52,.10+.05*(i%2),{r:0,occ:0});
  // lamps on a wire: dark, until somebody brings current
  k.tube('black',[[3.4,3.05,7.0],[3.4,2.85,9],[3.4,3.0,11.2],[3.4,2.8,13.4],[3.4,3.0,15.6],[3.4,2.8,17.8],[3.4,3.0,20]],.006,{seg:4});k.tube('black',[[9.6,3.05,7.0],[9.6,2.85,9],[9.6,3.0,11.2],[9.6,2.8,13.4],[9.6,3.0,15.6],[9.6,2.8,17.8],[9.6,3.0,20]],.006,{seg:4});
  const on=wardLit();for(const x of[3.4,9.6])for(const z of[9,13.4,17.8]){k.b('black',x,2.72,z,.05,.10,.05,{r:0,occ:0});k.ball(on?[0xffe6bc,'glow']:[0xb9b6a8,'smooth'],x,2.66,z,.045,.055,.045,on?{glow:2.4,seg:10,seg2:7}:{seg:10,seg2:7});if(on)k.lamp(x,2.5,z,0xffdca4,1.7,{r:7,live:3.4})}
  k.lo=0;return k}
// those who lie in the beds. They are real people: they can be spoken to by a mission, and they are gone when he leaves the room
export function patients(S){const k=S.kit,W=k.W/2,D=k.D/2,out=[];BEDS.forEach(([x,z,yaw,,who],i)=>{if(!who)return;const X=x+Math.sin(yaw)*1.0-W,Z=z-D,n=G.spawner.make(who[0],{x:X,y:S.y,z:Z},{state:'hold',hostile:false,brave:true,weapon:null,seed:who[1]});n.keep=n.scripted=n.pin=n.asleep=true;n.patient=i;n.gy=()=>S.y+.58;n.ch.pos.set(X,S.y+.58,Z);n.ch.yaw=yaw;n.ch.seated=true;n.ch.play('LayToIdle',{rate:.0001,hold:true,fade:.01});out.push(n)});return out}
