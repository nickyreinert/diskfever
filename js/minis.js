// The calm mini-games: rules in one file each, names here. Pure logic, no display.
import * as solder from './solder.js';
import * as defrag from './defrag.js';
import * as scan from './scan.js';
import * as chain from './chain.js';
export const MINIS = { bonus: solder, defrag, scan, chain };
export const MINI_NAME = { bonus: 'Solder', defrag: 'Defrag', scan: 'Sector scan', chain: 'Daisy Chain' };
export const MINI_RULE = {   // what to do, in plain words
  bonus: 'Lay the parts so that the trace runs from the power at the bottom to the lamp at the top.',
  defrag: 'Each letter is a file. Put its parts next to each other in one row, in the order of their numbers.',
  scan: 'Open every good sector. A number tells how many of the sectors around it are bad.',
  chain: 'Put every card of the table onto the chain. A card fits if it shows the same symbol as the last one, or if its number is exactly one higher or one lower.',
};
export const lostMini = m => m.k === 'scan' && scan.lost(m);   // the others always offer undo and restart
