// Going in and out of closed interiors. Mission plans are drawn by roomcells.js; whole rooms come from BUILDERS (rooms.js).
import * as THREE from 'three';
import {G} from '../core/game.js';import {cellSteps} from './roomcells.js';import {take,maker} from './roomprep.js';
import {INTERIORS} from '../../data/interiors.js';import {MARK_POS} from '../../data/room_marks.js';
export const Y0=-80,C=2;
// Other modules can supply whole interiors: BUILDERS['rm_'](id) returns a finished space with the same fields as the ones built here.
export const BUILDERS={};const builder=id=>{for(const k in BUILDERS)if(id.startsWith(k))return BUILDERS[k]};
// ---- the street above while someone is indoors: hide the city, keep parked cars and the player's last vehicle ----
let lastV=null,held=[],hidden=[];G.bus.on('exited',v=>lastV=v);export const lastVehicle=()=>lastV&&!lastV.gone?lastV:null;
function holdStreet(){hidden=G.scene.children.filter(o=>o.visible&&o.children.some(c=>(c.name==='bld'||c.name==='city_buildings')));for(const o of hidden)o.visible=false;const p=G.player?.ch.pos;held=[];for(const v of G.vehicles){if(v.keep||!p)continue;if(v===lastV||v.owned||!(v.traffic&&v.auto)&&Math.hypot(v.pos.x-p.x,v.pos.z-p.z)<70){v.keep=true;held.push(v)}}}
function freeStreet(){for(const o of hidden)o.visible=true;hidden=[];const hv=held;held=[];/* the player lands outside a moment later */setTimeout(()=>{if(G.inside){held.push(...hv);return}for(const v of hv)if(v!==G.player?.vehicle&&v!==lastV&&!v.owned&&!v.mission)v.keep=false},1500)}
function show(S){holdStreet();G.scene.add(S.group);G.inside=S;G.scope?.enter(S);const f=G.engine.scene.fog;f.color.setHex(S.fog??0x14130f);f.density=S.fogD??.014;G.engine.scene.background=new THREE.Color(S.fog??0x14130f);G.audio.room(S.wet??.32);return S}
// where a point of a room is, known before anybody goes in. yaw: how a person there faces the thing; stand: where to stand for something that lies on a surface
export function markerPos(id,ch){if(id.startsWith('in_')){const q=MARK_POS[id]?.[ch];if(!q)return null;const v=new THREE.Vector3(q[0],Y0+q[1],q[2]);v.yaw=q[3];if(q.length>4)v.stand={x:q[4],y:Y0,z:q[5]};if(q[6])v.what=q[6];if(q[7])v.hang=true;return v}const I=INTERIORS[id];if(!I)return null;for(let j=0;j<I.map.length;j++){const i=I.map[j].indexOf(ch);if(i>=0)return cell(I,i,j)}return null}
const cell=(I,i,j)=>new THREE.Vector3((i-I.map[0].length/2+.5)*C,Y0,(j-I.map.length/2+.5)*C);
const made=id=>{const g=making(id);for(;;){const r=g.next();if(r.done)return r.value}};
const making=function*(id){const bf=builder(id);if(bf)return bf.steps?yield*bf.steps(id):bf(id);const I=INTERIORS[id];if(!I){console.warn('no interior',id);return null}
  const S=yield*cellSteps(id,I);S.at=ch=>markerPos(id,ch);S.hides=(S.lit?.stores||[]).filter(q=>q.hide).map(q=>({x:q.x,y:q.y,z:q.z,label:q.hide}));return S};maker(making);
export function enterInterior(id){if(G.inside?.id===id)return G.inside;leaveInterior();const S=take(id)||made(id);return S?show(S):null}
export function leaveInterior(){const S=G.inside;if(!S)return;G.scope?.leave(S);G.bus.emit('leaveInterior',S);for(const c of S.cols)G.phys.drop(c);S.dispose?.();G.scene.remove(S.group);freeStreet();S.group.traverse(o=>{if(o.isMesh&&o.matrixAutoUpdate===false&&!o.userData.shared)o.geometry.dispose()});G.inside=null;G.engine.scene.background=null;G.audio.room(.12)}
