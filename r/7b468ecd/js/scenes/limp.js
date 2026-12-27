// What is left of a body in its straps when nobody holds it up any more. Every part is a weight on a joint: muscle holds it as a spring (tone 1..0), gravity and what the
// neighbour does pull at it, leather and wood stop it. Nothing here knows how it will end up lying; it falls there, hits the strap, springs back a little and settles.
const clamp=(x,a,b)=>x<a?a:x>b?b:x;
class Part{ // I is contained in the numbers: all of them are accelerations. lo, hi: where leather or wood stops it. kl: how hard that is. c: joint friction
  constructor(o){Object.assign(this,{x:0,v:0,k:90,cm:12,c:2.2,lo:-1,hi:1,kl:900,cl:18,w:1,tone:1,at:0},o);this.hit=0}
  step(dt,acc,want){this.tone+=((want<this.w0?want:1)-this.tone)*(1-Math.exp(-dt*this.w));let a=acc-this.tone*(this.k*this.x+this.cm*this.v)-this.c*this.v;this.hit*=Math.exp(-dt*7);if(this.x>this.hi){a-=this.kl*(this.x-this.hi)+this.cl*this.v;this.hit=Math.max(this.hit,Math.abs(this.v))}else if(this.x<this.lo){a-=this.kl*(this.x-this.lo)+this.cl*this.v;this.hit=Math.max(this.hit,Math.abs(this.v))}this.v+=a*dt;this.x+=this.v*dt;return this.x}}
export class Limp{
  constructor(){const P=(o)=>new Part({w0:.999,...o});this.t=0;this.p={
      // head: heavy, stands on end, so it topples; the band stops it in front, the hoop behind, the rolls at the sides
      nod:P({lo:-.15,hi:.105,k:130,w:16,c:3.0,kl:1500,cl:20}),roll:P({lo:-.21,hi:.21,k:110,w:16,c:2.6,kl:900,cl:22}),turn:P({lo:-.16,hi:.16,k:70,w:14,c:4.5,kl:500}),sink:P({lo:0,hi:.014,k:160,w:9,c:9,kl:2500,cl:30}),
      // trunk: slides together until the chest strap has it
      sl:P({lo:0,hi:1,k:60,w:5.5,c:5.5,kl:500,cl:16}),side:P({lo:-1,hi:1,k:60,w:5,c:4,kl:420}),
      shl:P({lo:0,hi:1,k:70,w:8,c:6,kl:500}),shr:P({lo:0,hi:.86,k:70,w:6.5,c:6,kl:500}),
      // forearms roll in two straps, hands hang from the wrist
      arl:P({lo:0,hi:1,k:80,w:7.5,c:5,kl:600}),arr:P({lo:0,hi:.9,k:80,w:6,c:5,kl:600}),hal:P({lo:0,hi:1,k:80,w:9,c:3.2,kl:260,cl:9}),har:P({lo:0,hi:1,k:80,w:7,c:3.2,kl:260,cl:9}),
      // a knee without strength falls outward until the ankle strap holds the shin, and swings back a little
      knl:P({lo:0,hi:1.0,k:80,w:4.6,c:1.9,kl:300,cl:7}),knr:P({lo:0,hi:.66,k:80,w:3.6,c:1.9,kl:300,cl:7}),ftl:P({lo:0,hi:1,k:80,w:4.6,c:3,kl:300}),ftr:P({lo:0,hi:.8,k:80,w:3.6,c:3,kl:300})};this.sd=1;this.cl=0;this.ph=0}
  // tone: what the nerves still give. free: 0 the head is in the clamp .. 1 only band and rolls hold it
  step(dt,tone,free){const n=Math.max(1,Math.ceil(dt/.006)),h=dt/n,p=this.p;for(let i=0;i<n;i++){this.t+=h;const s=p.sl.x,as=(s-(this.s0??s))/h;this.s0=s;const off=1-tone;
      p.sl.step(h,off*13*(1-p.sl.tone),tone);p.side.step(h,(p.sl.x*5+9*p.side.x)*(1-p.side.tone)*this.sd,tone);
      // the neck is carried forward under the head by the trunk, so the head topples forward; the strap round the brow is what it ends up hanging in
      p.nod.step(h,free*(1-p.nod.tone)*(66*Math.sin(p.nod.x+.26-.03*s)-as*1.4),free>.02?tone:1);p.roll.step(h,free*(1-p.roll.tone)*(58*Math.sin(p.roll.x+(.02+.05*Math.abs(p.side.x))*this.sd)),free>.02?tone:1);p.turn.step(h,free*(1-p.turn.tone)*(9*p.roll.x+2.2*this.sd*s),free>.02?tone:1);p.sink.step(h,free*(1-p.sink.tone)*(.35+.5*s),free>.02?tone:1);
      for(const q of['l','r']){const o=q==='l'?1:.93;p['sh'+q].step(h,off*12*o*(1-p['sh'+q].tone),tone);p['ar'+q].step(h,off*11*o*(1-p['ar'+q].tone),tone);p['ha'+q].step(h,off*30*(1-p['ha'+q].tone)*(1-p['ha'+q].x*.35)-(p['ar'+q].v*2),tone);p['kn'+q].step(h,off*21*Math.sin(p['kn'+q].x*.6+.10)*(1-p['kn'+q].tone),tone);p['ft'+q].step(h,off*(9+6*p['kn'+q].x)*(1-p['ft'+q].tone),tone)}}}
  // muscles that fire without him: stiff first, then beats that get slower and weaker and are never quite together
  clonus(dt,K){if(K<.25){this.on=0;this.amp=(this.amp||0)*Math.exp(-dt*9);return}this.on=(this.on||0)+dt;const a=this.on-.32;this.amp=a>0?Math.min(1,a*4)*Math.exp(-a/1.05):0;this.ph+=dt*(4.2+4.6*Math.exp(-Math.max(0,a)/.7))}
  beat(o=0){const s=Math.sin((this.ph-o)*Math.PI*2);return(this.amp||0)*(s>0?s*s*s:s*.12)}}
