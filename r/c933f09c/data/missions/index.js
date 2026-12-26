// All missions in order. MAIN = 50 story missions, SIDE = 25 side quests.
import act1 from './act1.js';
import act2 from './act2.js';
import act3 from './act3.js';
import act4 from './act4.js';
import act5 from './act5.js';
import side from './side.js';

export const ACTS = {
  1: { title: 'The Port', target: 'Colonel Marit Sandvik', summary: 'Forty thousand men on the coast live off this harbour until April. Take away what it needs, one thing after another, and then the woman who keeps it running.' },
  2: { title: 'The Laboratory', target: 'Dr. Paul Ekman', summary: 'There are gates on the pavements now, and they find us by our breath. Find out what is in the bottles, who makes it, and what it takes to stop it.' },
  3: { title: 'Forty Names', target: 'Aksel Lindqvist', summary: 'For every job there is a list on the wall now. Take away what the army needs, and find the man who signs.' },
  4: { title: 'Signal', target: 'Claire Novak', summary: 'Somebody has been selling us since January. Find him, and tell the city.' },
  5: { title: 'Black Thaw', target: 'The city commander', summary: 'One dark night, one airfield, and forty drums that nobody has signed for.' },
};
export const MAIN = [...act1, ...act2, ...act3, ...act4, ...act5];
export const SIDE = side;
// Most orders wait for the one before. These come together, and the player picks which one he does first; the one after them waits for all of them.
export const AFTER = { m16: ['m15'], m17: ['m15'], m18: ['m15'], m19: ['m16', 'm17', 'm18'], m21: ['m20'], m22: ['m20'], m23: ['m20'], m24: ['m21', 'm22', 'm23'], m41: ['m40'], m42: ['m40'], m43: ['m41', 'm42'] };
export const openMain = done => MAIN.filter((m, i) => !done.includes(m.id) && (AFTER[m.id] || (i ? [MAIN[i - 1].id] : [])).every(q => done.includes(q)));
export const MISSIONS = [...MAIN, ...SIDE];
export const BY_ID = Object.fromEntries(MISSIONS.map(m => [m.id, m]));
