// The calm mini-games: rules in one file each, names here. Pure logic, no display.
import * as defrag from './defrag.js';
import * as scan from './scan.js';
import * as chain from './chain.js';
export const MINIS = { defrag, scan, chain };
export const MINI_NAME = { defrag: 'Dackelsalat', scan: 'Maulwürfe', chain: 'Kartenkette' };
export const lostMini = m => m.k === 'scan' && scan.lost(m);   // the other two always offer undo and restart
