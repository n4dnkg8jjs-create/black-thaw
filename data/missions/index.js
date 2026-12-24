// All missions in order. MAIN = 50 story missions, SIDE = 25 side quests.
import act1 from './act1.js';
import act2 from './act2.js';
import act3 from './act3.js';
import act4 from './act4.js';
import act5 from './act5.js';
import side from './side.js';

export const ACTS = {
  1: { title: 'Slack Water', target: 'Col. Karen Holt', summary: 'Find out what happened to the seven delegates.' },
  2: { title: 'White Badge', target: 'Dr. Stephen Marsh', summary: 'Find out what Winterline is, and what it would cost them to start again.' },
  3: { title: 'Custody', target: 'Maj. Gen. Paul Renner', summary: 'Get the delegates out from under the Embassy. Get Misha out from under the Press.' },
  4: { title: 'Signal', target: 'Claire Novak', summary: 'Find who sold the delegation, and tell the city.' },
  5: { title: 'Black Thaw', target: 'Cmdr. Thomas Aldridge', summary: 'One dark night, one airfield, and forty drums that nobody has signed for.' },
};
export const MAIN = [...act1, ...act2, ...act3, ...act4, ...act5];
export const SIDE = side;
export const MISSIONS = [...MAIN, ...SIDE];
export const BY_ID = Object.fromEntries(MISSIONS.map(m => [m.id, m]));
