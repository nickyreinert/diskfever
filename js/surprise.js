// Surprise me: random settings for the game modes. Everything that can be picked on their pages can come up, and only that.
import { FAN } from './engine.js';
import { BOARDS, TILES, FEWEST, LEAST, SMALL_BOARD } from './free.js';
import { MODES, TIMES, TURNS } from './match.js';
import { MINIS } from './minis.js';
import { FIRST, SIDES, SHARES, TRIES } from './playroom.js';
import { UPGRADES } from './scan.js';

const MOST = 8;   // kinds of tiles: with more of them hardly anything lines up
export const any = list => list[Math.floor(Math.random() * list.length)];
const upTo = (low, high) => low + Math.floor(Math.random() * (high - low + 1)), coin = () => Math.random() < 0.5;
function some(list, n) {   // n of them, in their old order
  const left = [...list], out = [];
  while (out.length < n) out.push(...left.splice(Math.floor(Math.random() * left.length), 1));
  return list.filter(q => out.includes(q));
}
export const anyBoard = () => ({ board: any(BOARDS.map((_, k) => k).filter(k => k !== SMALL_BOARD)), cols: upTo(LEAST, 8), rows: upTo(LEAST, 8), tiles: some(TILES, upTo(FEWEST, MOST)) });
export const anyMini = k => k === 'scan' ? { ...FIRST, w: any(SIDES), h: any(SIDES), share: upTo(0, SHARES.length - 1), tries: any(TRIES), ups: Object.keys(UPGRADES).filter(coin) } : { ...FIRST, k, step: upTo(0, MINIS[k].sizes.length - 1) };
export function anyRules() {   // of a duel
  const setup = anyBoard(), mode = any(Object.keys(MODES)), heat = coin();
  if (mode === 'race' && heat && !setup.tiles.includes(FAN)) setup.tiles = TILES.filter(t => t === FAN || setup.tiles.includes(t));   // see fits()
  return { mode, setup, limit: any(TIMES), heat, junk: coin(), turns: any(TURNS), cards: coin() };
}
