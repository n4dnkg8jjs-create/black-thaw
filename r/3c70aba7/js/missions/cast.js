// The same person looks the same every time: body, coat and seed of the face for everybody the story knows by name.
import {A} from '../core/assets.js';import {MADE,fetchOwn} from '../actors/character.js';
export const CAST={
  Anton:['civ_m4',0x565b52,4101],Nils:['worker',0x8a7a5a,11],Tomas:['civ_m2',0x7a6a48,2208],Kirill:['civ_m1',0x2c3a52,4102],Pavel:['civ_m3',0x2f3338,1266],Ilya:['suit_m',0x5a5a4e,2761],Magnus:['worker',0x6a2f2a,3308],
  Sergei:['suit_m',0x23262b,614],Josef:['suit_m',0x6a665e,44],Matvei:['civ_m1',0x9fb0ae,3150],Misha:['civ_m1',0x5b5550,4418],Aksel:['civ_m1',0x5b5550,4418],Hanna:['civ_f1',0x9aa0a6,707],Lena:['civ_f1',0x7a3f4a,512],Ida:['civ_f1',0x5a5148,2020],
  Inger:['civ_f2',0x6b7a80,55],Sofie:['civ_f2',0x7d5a45,56],Agnes:['civ_f3',0x8a8078,57],Tove:['civ_f2',0xc9cfcb,58],Berg:['worker',0x51606a,59],Marsh:['suit_m',0xd8dcda,60],Valery:['suit_m',0x4b4d50,61],Gunnar:['civ_m5',0x4d5a5c,62],Novak:['suit_f',0x7a2f36,63],
  Holt:['officer',null,71],Reyes:['officer',null,72],Renner:['officer',null,73],Aldridge:['officer',null,74],Dahl:['trooper',null,75],Yuri:['bheem_m',null,76],Jonas:['jonas',null,1820],
  Eklund:['suit_m',null,97],
  // act 1
  Sandvik:['officer',null,71],Nilsen:['police',null,1105],Olle:['worker',0x4a5560,1111],Dahlin:['civ_f2',0x6b6f7a,1121],Holm:['trooper',null,1122],Nyberg:['trooper',null,1123],Lind:['trooper',null,1124],Falk:['trooper',null,1125],Bertil:['worker',0x6a5a3a,1126],Arne:['worker',0x3f4a50,1127],
  Wallin:['suit_m',0x6d7074,1128],Stina:['civ_f2',0xb9b2a4,1129],Hedin:['civ_m5',0x4a4238,1130],Ek:['trooper',null,1131],Norling:['suit_m',0x4a2f33,1132],Halla:['civ_m3',0x8d8676,1133],Emil:['trooper',null,1134],Jens:['civ_m2',0x55604a,1135],Aas:['civ_m2',0x39424a,1136],
  // act 2
  Ekman:['suit_m',0xd8dcda,60],Weiss:['civ_f1',0x9aa0a6,707],Ask:['civ_m2',0x6b6250,2101],Ivar:['bheem_m',0xa8a294,2102],Semyon:['bheem_m',0x5a5546,2103],Lev:['bheem_m',0x474c50,2104],Artem:['bheem_m',0x64553f,2105],Karl:['worker',0x46566a,2106],Olaf:['civ_m4',0x4a443a,2107],Karin:['civ_f4',0xe6eae6,2108],Halvorsen:['suit_m',0x6a6f74,2109],Moberg:['worker',0x5b6a52,2110],
  // act 3
  Lindqvist:['suit_m',0x4e545c,2301],barber:['worker',0xc6c2b6,2360],Vilma:['civ_f1',0x51606e,2302],Berta:['civ_f3',0x6d6154,2303],Nordahl:['police',null,2304],Krantz:['trooper',null,2305],Olsen:['trooper',null,2306],Arvid:['worker',0x56635a,2307],Torsten:['worker',0x6a5c46,2308],
  // the northern group: men from outside the city
  Stepan:['bheem_m',0x4a4f45,1977],Oleg:['bheem_m',0x3b3f46,2214],Timur:['bheem_m',0x6b5f4a,3380],Viktor:['bheem_m',0x55606a,708]
};
// 'Dr. Hanna Weiss', 'Tomas 2208', 'Col. Karen Holt' -> the entry of that person
export const who=name=>{if(!name)return null;for(const w of String(name).split(/[\s,]+/))if(CAST[w])return{key:w,char:CAST[w][0],tint:CAST[w][1],seed:CAST[w][2]};return null};
// those with a body of their own (PEOPLE). The others are one of the usual people with a seed
const OWN=new Set('Anton Tomas Sergei Jonas Matvei Misha Hanna Agnes Marsh Valery Novak Holt Reyes Aldridge Eklund'.split(' ')),TEAM=new Set('Stepan Oleg Timur Viktor'.split(' ')),PASS=/^(Anton|Tomas|Kirill|Pavel|Ilya|Magnus|Sergei|Matvei|Misha)$/;
// men of the cell in town: as long as their own model is not there they are ordinary people in ordinary coats, not whoever stands in for them
const CIV=/^(Misha|Tomas|Matvei|Sergei)$/,made=k=>{const m=A.models['char_'+k.toLowerCase()];return!!m&&!m.scene?.userData.missing};
// the files of everybody a job speaks of, asked for while you are still on the way to it
const asked=new Set();export const prep=(id,...d)=>{if(asked.has(id))return Promise.resolve();asked.add(id);const t=JSON.stringify(d),w=[];for(const k in CAST){const b=k==='Ekman'?'marsh':k==='Weiss'?'hanna':k.toLowerCase();if(MADE.has(b)&&new RegExp('\\b'+k+'\\b').test(t))w.push(fetchOwn(b))}return Promise.all(w)};
export const looks=(name,char)=>{const c=who(name),own=c&&(CIV.test(c.key)&&!/^bheem/.test(char||c.char)&&!made(c.key)?null:c.key==='Sandvik'?{body:'holt'}:c.key==='Ekman'?{body:'marsh'}:c.key==='Weiss'?{body:'hanna'}:TEAM.has(c.key)?{body:'agent',face:c.key.toLowerCase()}:OWN.has(c.key)?{body:c.key.toLowerCase(),...(PASS.test(c.key)?{human:!/^bheem/.test(char||c.char)}:{})}:null);let s=c?.seed;if(!s){s=7;for(const q of String(name||char))s=(s*31+q.charCodeAt(0))%9973}return{...own,seed:s,...(c?{known:true}:{}),...(c&&c.tint!=null&&c.char===char?{tint:{cloth:c.tint,cloth_scarf:c.tint}}:{})}};
