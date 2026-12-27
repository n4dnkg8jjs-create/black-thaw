// For the large kit buildings: only what lies in rooms that can be looked into from here is drawn. Same cutting as roomcull.js, but the plan is
// the list of rooms and doorways of the kit instead of a map of letters. shut: names of doors ({live:'name'}) that hide what is behind them just now.
import {Cull} from './roomcull.js';
const C=.25;
export class PlanCull extends Cull{
  constructor(k){const W=Math.ceil(k.W/C)+2,D=Math.ceil(k.D/C)+2;super(()=>'#',1,1,0,0);this.k=k;this.gw=W;this.gd=D;const R=this.reg=new Int16Array(W*D).fill(-1),O=this.dr=new Int16Array(W*D).fill(-1);this.x0=-k.W/2-C;this.z0=-k.D/2-C;this.shut=new Set();
    for(let j=0;j<D;j++)for(let i=0;i<W;i++){const x=this.x0+(i+.5)*C,z=this.z0+(j+.5)*C;const r=k.rooms.findIndex(q=>x>q.wx0-.02&&x<q.wx1+.02&&z>q.wz0-.02&&z<q.wz1+.02);if(r>=0)R[j*W+i]=r}
    this.doors=k.ops.filter(q=>q.kind!=='win'&&q.kind!=='pass'&&!q.solid);this.doors.forEach((q,n)=>{const x=q.x-k.W/2,z=q.z-k.D/2,X=q.ax==='x';for(let u=-q.w/2;u<=q.w/2+.01;u+=C/2)for(let v=-.2;v<=.2;v+=C/2){const i=Math.floor((x+(X?u:v)-this.x0)/C),j=Math.floor((z+(X?v:u)-this.z0)/C);if(i>=0&&j>=0&&i<W&&j<D&&R[j*W+i]<0)O[j*W+i]=n}});
    this.pts=k.rooms.map(q=>{const l=[],w=q.wx1-q.wx0,d=q.wz1-q.wz0,n=Math.max(2,Math.ceil(w/1.1)),m=Math.max(2,Math.ceil(d/1.1));for(let j=0;j<=m;j++)for(let i=0;i<=n;i++)l.push([q.wx0+.12+(w-.24)*i/n,q.wz0+.12+(d-.24)*j/m]);return l});this.seen=new Uint8Array(k.rooms.length);this.cells=[]}
  regAt(x,z){const i=Math.floor((x-this.x0)/C),j=Math.floor((z-this.z0)/C);return i<0||j<0||i>=this.gw||j>=this.gd?-1:this.reg[j*this.gw+i]}
  // walls stop the look, furniture does not
  clear(x,z,a,b){const dx=a-x,dz=b-z,n=Math.ceil(Math.hypot(dx,dz)/.16);for(let s=1;s<n;s++){const i=Math.floor((x+dx*s/n-this.x0)/C),j=Math.floor((z+dz*s/n-this.z0)/C),q=j*this.gw+i;if(i<0||j<0||i>=this.gw||j>=this.gd)return false;if(this.reg[q]>=0)continue;const d=this.dr[q];if(d<0||this.shut.size&&this.shut.has(this.doors[d].live))return false}return true}
  look(x,z){const S=this.seen;S.fill(0);const h=this.regAt(x,z);if(h<0){S.fill(1);return}S[h]=1;this.pts.forEach((l,g)=>{if(!S[g])for(const[a,b]of l)if(this.clear(x,z,a,b)){S[g]=1;return}})}
}
/** a shut leaf (js/missions/stealth/doors.js) hides the room behind it: called while a guarded house is played */
export function shutDoors(site,I){const c=(I?.kit||I?.lit)?.cull;if(!c?.shut)return;let ch=false;const L=site?.doors?.list||[];for(const d of L){const s=!d.glazed&&d.to===0&&d.a<.02;if(s!==c.shut.has(d.name)){s?c.shut.add(d.name):c.shut.delete(d.name);ch=true}}if(!L.length&&c.shut.size){c.shut.clear();ch=true}if(ch)c.last=null}
