// Everything to load, gathered from the lanes' own lists. LEAD.
import people from './people.js';import vehicles from './vehicles.js';import weapons from './weapons.js';import city from './city.js';import rooms from './rooms.js';import scenes from './scenes.js';import gore from './gore.js';import render from './render.js';
const pair=(p,l)=>l.flatMap(i=>[p+i,p+i+'_lod']),one=(p,l)=>l.map(i=>p+i),PR=[city,rooms,scenes,gore,render],uniq=a=>[...new Set(a)];
const pick=k=>uniq([...pair('char_',people[k]),...pair('veh_',vehicles[k]),...one('wpn_',weapons[k]),...PR.flatMap(p=>one('prop_',p[k]))]);
const files=k=>[people,vehicles,weapons,...PR].flatMap(p=>p[k]||[]);
export const NOW=uniq([...pick('now'),...files('files'),'anims']),LATER=uniq([...pick('later'),...files('filesLater')]).filter(f=>!NOW.includes(f));
