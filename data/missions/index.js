// All missions in order. MAIN = 50 story missions, SIDE = 25 side quests.
import act1 from './act1.js';
import act2 from './act2.js';
import act3 from './act3.js';
import act4 from './act4.js';
import act5 from './act5.js';
import side from './side.js';

export const ACTS = {
  1: { title: 'Entry', target: 'Col. Karen Holt', summary: 'Find out what happened to the delegation.' },
  2: { title: 'Neutraliser', target: 'Dr. Stephen Marsh', summary: 'Stop the weapon called Winterline from being made.' },
  3: { title: 'Custody', target: 'Maj. Gen. Paul Renner', summary: 'Get the delegates out from under the Embassy.' },
  4: { title: 'Signal', target: 'Claire Novak', summary: 'Find who sold the delegation, and tell the city.' },
  5: { title: 'Winterline', target: 'Cmdr. Thomas Aldridge', summary: 'Stop the flight, and decide what comes after.' },
};
export const MAIN = [...act1, ...act2, ...act3, ...act4, ...act5];
export const SIDE = side;
export const MISSIONS = [...MAIN, ...SIDE];
export const BY_ID = Object.fromEntries(MISSIONS.map(m => [m.id, m]));
