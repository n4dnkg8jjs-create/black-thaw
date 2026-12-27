// The night at the old landing: he shows a light, the boat out there answers, comes in, throws a line, and the people in it climb ashore.
import * as THREE from 'three';import {G} from '../core/game.js';import {clamp,damp,dampAngle,lerp,rand,wrapPi} from '../core/util.js';import {looks,who} from './cast.js';import {Launch,Line,SEATS} from '../vehicles/launch.js';import {waterAt,LEVEL} from '../world/water.js';import {groundAt} from '../world/layout.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),hy=Math.hypot,PLACE=['mid','bow','aft'];
// where the line is made fast on the quay: the bollard nearest to the bow
export const BOLLARD={x:-66.4,y:-1.50,z:435};
/** the boat with its people, lying out at sea in the dark */
export function boatOut(S,names,b){if(S.launch&&!S.launch.gone){if(!S.launch.away)return S.launch;/* one that is on its way out does not come back for a second try */S.launch.remove()}const x=b.x-30,z=b.z+72,B=S.launch=new Launch(x,z,Math.atan2(b.x-x,b.z-z),{tint:0xffffff});B.berth=b;
  const mk=(w,c)=>{const n=G.spawner.make(c,V(x,LEVEL,z),{hostile:false,weapon:null,god:true,brave:true,...looks(w,c)});n.nm=who(w)?.key||w;n.keep=n.scripted=n.jayTalk=true;S.own(n);return n};
  B.gunnar=B.board(mk('Gunnar','civ_m5'),'tiller');B.men=names.map((w,i)=>B.board(mk(w,who(w)?.char||'civ_m1'),PLACE[i]||'aft'));B.onGone=()=>{if(S.launch===B)S.launch=null};S.bag.push(()=>{if(!B.away)B.remove()});return B}
/** three flashes with the torch, and the wait for the answer. One job of a `work` step */
export function signal(S,q,L){const P=G.player,B=boatOut(S,q.boat||['Misha','Tomas','Pavel'],q.berth||L),N=q.flashes||3,T0=1.75,/* when he opens the shutter and for how long: not a machine */AT=[0,.98,1.90],LEN=[.52,.47,.60],on=a=>{for(let i=0;i<N;i++){const s=i<3?AT[i]:AT[2]+(i-2)*.95,d=LEN[i%3];if(a>=s&&a<s+d)return 1}return 0},END=(N<=3?AT[N-1]:AT[2]+(N-3)*.95)+LEN[(N-1)%3];let st=0,t=0,lit=0,done=false,sh=0;const dir=V(),yaw=()=>Math.atan2(B.x-P.ch.pos.x,B.z-P.ch.pos.z);
  const aim=k=>{const c=P.ch.pos;dir.set(B.x-c.x,B.y+1.2-(c.y+1.5),B.z-c.z).normalize();if(k!==lit){lit=k;G.audio.play('cloth',{vol:k?.22:.16,rate:1.5})}P.sig??={};P.sig.t=G.time;P.sig.k=k;P.sig.up=st===0||t<.35;P.sig.dir=dir};
  const head=V(),look=(dt,k,a=0)=>{head.set(B.x,B.y+1.4,B.z);P.ch.lookAt?.(head);
    /* the view goes round to his left until both hands and the boat are in it (a = how far), and is his own again as soon as he moves it himself */if(t0===null)t0=G.rt;if((P.lookT??-9)>t0){own=G.rt;t0=G.rt}if(own!==null&&G.rt-own<4)return;P.cy=dampAngle(P.cy,yaw()-a,k,dt);P.cp=damp(P.cp,a?-.07:-.03,k,dt);if(a){P.sideV??={};P.sideV.t=G.time;P.sideV.dist=1.75;P.sideV.turn=.42;P.sideV.fwd=.42}};let t0=null,own=null;
  return{turned:()=>st>0||P.useT>0,hold:T0+END+.35,face:{get x(){return P.ch.pos.x},get z(){return P.ch.pos.z},get yaw(){return yaw()}},
    // while the key is held: u seconds
    during(u,dt){if(st)return;if(u<.12){t0=G.rt;own=null}if(P.cur&&!P.cur.def.melee)P.equip('hands');aim(on(u-T0));look(dt,1.9,1.18)},
    end(){st=1;t=0},
    // true once they have answered
    update(dt){if(!st)return false;t+=dt;if(t<1.8)aim(0);if(done)look(dt,3.2);else look(dt,1.6,1.18);if(st===1&&t>2.1){st=2;B.flash(N,()=>{done=true})}if(done&&(sh+=dt)>1.15){B.low=.32;return true}return false},
    get note(){return st?'Wait for an answer':null}}}
export function landing(H){const{place,spot}=H;
  return(S,s)=>{const p=place(s.at),b=s.berth||{x:p.x,z:p.z+5,yaw:Math.PI/2},P=G.player,B=boatOut(S,s.who,b),fx=Math.sin(b.yaw),fz=Math.cos(b.yaw),IN={x:b.x,z:s.side??436.72};let st='come',t=0,pr=null,k=0,out=[],next=0;const rope=B.rope=new Line(30,.0125),end=V(),a=V(),c=V(),v0=V(),hand=V();rope.m.visible=false;B.low=.32;
    // the loose ends behind the two who pull
    const tails=rope.tails=[new Line(26,.0125),new Line(26,.0125)],f0=V(),f1=V(),q0=V(),fist=(ch,h,o)=>{wrist(ch,h,o);const q=ch.b?.['middle_01_'+h];return q?o.lerp(q0.setFromMatrixPosition(q.matrixWorld),.85):o},tail=(i,ch,on)=>{const m=tails[i].m;if(m.visible=!!on)tails[i].loose(fist(ch,'l',f0),fist(ch,'r',f1),ch.pos.y)};tail(0);tail(1);
    const deck=(x,z)=>z<435.42?groundAt(x,z):z<436?null:(waterAt(x,z)?.y??LEVEL)-.05,post=o=>B.at(...bow(),o),bow=()=>{const q=B.k?.at.bow;return q?[q.x,q.y,q.z]:[0,1.2,2.4]};
    // round in a wide bend and along the quay with the bow to the east, slower and slower, two metres off
    B.sail([[B.x,B.z],[b.x-34,b.z+44],[b.x-21,b.z+15],[b.x-10,b.z+2.2],[b.x-4.5,b.z+.25],[b.x,b.z]],s.speed||5.4,()=>{st='near';t=0});
    const tomas=B.men[1]||B.men[0],me=()=>P.ch.pos,head=V(),wrist=(ch,h,o)=>{const q=ch.b?.['hand_'+h];return q?o.setFromMatrixPosition(q.matrixWorld):o.copy(ch.pos).setY(ch.pos.y+1)};
    const eyes=on=>{for(const r of B.riders)r.ch.lookAt?.(on?head:null)};
    // over the thwart and the gunwale and onto the stone, on their own feet
    const ashore=r=>{const n=r.n,w=(x,z)=>{B.at(x,0,z,c);return[c.x,c.z]};B.off(r);r.stay=true;n.gy=(x,z)=>z<435.4?groundAt(x,z):B.footAt(x,z)??groundAt(x,435.3)-.05;n.path=[...(r.k0?[]:[]),w(.46,-.30),w(.98,-.22),[B.at(.98,0,-.22,c).x+.15,434.55]];n.pi=0;n.gs=1.05;n.ghost=n.pin=true;n.arr=false;out.push({r,n,t:0})};
    const landed=o=>{const n=o.n,q=spot(p,2.4,.6);o.ok=true;n.ghost=n.pin=false;delete n.gy;n.scripted=false;n.ally=n.o.ally=n.o.follow=true;n.o.god=true;n.state='idle';n.maxHp=n.hp=170;n.o.idx=S.crew.length;S.crew.push(n);n.goal(q.x,q.z,1.2);G.audio.play('step_concrete',{pos:n.ch.pos,vol:.7});n.ch.lookAt?.(null)};
    return{at:p,update(dt){t+=dt;head.copy(me());head.y+=1.62;const D=hy(B.x-me().x,B.z-me().z);
        if(st==='come'){if(D<38&&!B.seen){B.seen=1;eyes(true)}if(B.mode==='sail'&&B.way.L-B.way.s<9&&!B.up){B.up=1;B.rise(tomas)}return false}
        if(st==='near'){/* he has the line ready, looks for him, and throws */if(!B.up){B.up=1;B.rise(tomas)}if(t>1.3&&D<14||t>9){st='throw';t=0;tomas.ch.pose('throw_under');G.audio.play('cloth',{pos:tomas.ch.pos,vol:.6})}return false}
        if(st==='throw'){wrist(tomas.ch,'l',a);if(t<.36){rope.m.visible=true;wrist(tomas.ch,'r',end);v0.copy(end);rope.set(a,end,.18,deck);return false}
          const u=Math.min(1,(t-.36)/.78);if(!B.aim){const m=me(),near=hy(m.x-b.x,m.z-434.4)<6;B.aim=V(clamp(near?lerp(b.x+.6,m.x,.7):b.x+.6,b.x-3.6,b.x+3.4),-1.93,near?clamp(m.z+.55,433.6,434.9):434.4)}end.lerpVectors(v0,B.aim,u);end.y+=1.25*4*u*(1-u);rope.set(a,end,.05+.35*u,deck);if(u>=1){st='lies';t=0;G.audio.play('cloth',{pos:end,vol:.8});tomas.ch.pose('rope_pull',{loop:true,rate:.35,fade:.4});
            pr=S.prompt({x:B.aim.x,y:p.y,z:B.aim.z,r:4.2,hold:3.4,pri:-1,anim:'rope_pull',label:'Take the line and pull them in',at:{get x(){return me().x},get z(){return Math.min(me().z,434.7)},get yaw(){return Math.atan2(B.x+1.4-me().x,B.z-me().z)}},fn(m){m.dead=true;st='fast';t=0}})}return false}
        if(st==='lies'){const on=P.prompt===pr&&P.useT>0;if(on){k=Math.max(k,P.useT/pr.hold);if((B.pT=(B.pT||0)-dt)<0){B.pT=.95;G.audio.play('cloth',{pos:me(),vol:.5,rate:.8})}}const e=k*k*(3-2*k);B.to={x:lerp(b.x,IN.x,e),z:lerp(b.z,IN.z,e),yaw:b.yaw-.05*Math.sin(Math.PI*e),soft:.05*(1-e)};
          fist(tomas.ch,'l',a);tail(0,tomas.ch,t>.35);if(on){hand.copy(fist(P.ch,'l',c));end.lerp(hand,1-Math.exp(-14*dt))}else end.lerp(c.set(B.aim.x,B.aim.y,B.aim.z),1-Math.exp(-7*dt));tail(1,P.ch,on&&end.distanceToSquared(hand)<.02);rope.set(a,end,on?.06:.42,deck);return false}
        if(st==='fast'){/* round the bollard; the fenders give, and it lies still */if(!B.fast){B.fast=1;tail(0);tail(1);B.to={...IN,yaw:b.yaw,soft:.02};G.audio.play('impact_wood',{pos:V(B.x,-2,435.6),vol:.55,rate:.7});tomas.ch.pose(null,{fade:.5})}
          end.lerp(c.set(BOLLARD.x,BOLLARD.y,BOLLARD.z),1-Math.exp(-6*dt));post(a);rope.set(a,end,.10,deck);if(t>1.1&&next<B.men.length&&t>1.1+next*2.5){const r=[tomas,...B.men.filter(r=>r!==tomas)][next++];if(r===tomas)ashore(r);else{B.rise(r);r.going=1}}
          for(const r of[...B.riders])if(r.going&&r.k>=1){r.going=0;ashore(r)}
          for(const o of out)if(!o.ok){o.t+=dt;if(o.n.ch.pos.z<434.95||o.t>7)landed(o)}
          if(next>=B.men.length&&out.length>=B.men.length&&out.every(o=>o.ok)){st='bye';t=0}return false}
        if(st==='bye'){end.lerp(c.set(a.x,LEVEL-.2,435.8),1-Math.exp(-3*dt));post(a);rope.set(a,end,.2,deck);if(t>1.2){st='gone';rope.m.visible=false;B.gunnar.ch.lookAt?.(null);B.low=0;const w=B;w.leave([[w.x,w.z],[w.x+3,w.z+1.2],[w.x+13,w.z+9],[w.x+26,w.z+34],[w.x+30,w.z+90],[w.x+10,w.z+190]])}return false}
        return st==='gone'},
      end(){rope.dispose();B.rope=null;if(st!=='gone'&&!B.away)for(const o of out)if(!o.ok&&!o.n.gone)landed(o)},
      marks:()=>[{x:pr&&!pr.dead?pr.x:p.x,y:p.y,z:pr&&!pr.dead?pr.z:p.z,r:1.4}],prog:()=>st==='come'?`The boat is ${Math.round(hy(B.x-p.x,B.z-p.z))} m away`:null,allies:()=>S.crew,get note(){return st==='come'?'They are coming in':st==='fast'?'They are climbing out':null}}}}
