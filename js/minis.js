// The calm mini-games: rules in one file each, names here. Pure logic, no display.
import * as solder from './solder.js';
import * as defrag from './defrag.js';
import * as scan from './scan.js';
import * as chain from './chain.js';
export const MINIS = { bonus: solder, defrag, scan, chain };
export const MINI_NAME = { bonus: 'Solder', defrag: 'Defrag', scan: 'Sector scan', chain: 'Daisy Chain' };
export const lostMini = m => m.k === 'scan' && scan.lost(m);   // the others always offer undo and restart
