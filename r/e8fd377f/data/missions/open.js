// Jobs that begin with somebody standing there. The conversation is written in the mission itself (`open: {who, lines}`);
// here each giver gets a body, a coat and a face, so that they look the same whenever they turn up.
import { MISSIONS } from './index.js';
import { who, looks } from '../../js/missions/cast.js';
import { FULL } from '../people.js';
export const OPEN = Object.fromEntries(MISSIONS.filter(m => m.open).map(m => { const c = who(m.open.who) || { char: 'civ_m1' }; return [m.id, { char: c.char, tint: c.tint, look: looks(m.open.who, c.char), key: m.open.who, who: FULL[m.open.who] || m.open.who, lines: m.open.lines }]; }));
