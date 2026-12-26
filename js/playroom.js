// The mini-games as a game mode: any that the main game has shown already, as often and as large as you like.
// Sector scan has upgrades here that the main game does not know: they are tried out first.
import { FROM, rnd } from './engine.js';
import { build } from './levels.js';
import { MINIS } from './minis.js';
import { PROBES } from './scan.js';

export const SIDES = [5, 6, 7, 8, 9, 10], SHARES = [['Few', 0.12], ['Some', 0.16], ['Many', 0.2]], TRIES = [1, 2, 3, 5];   // more bad sectors, or more than 10 by 10, and it takes seconds to find a board without guessing
export const FIRST = { k: 'scan', step: 1, w: 8, h: 8, share: 1, tries: 3, ups: [] };   // step: the size of the other three. ups: ids of UPGRADES
export function miniBoard(setup, seed) {
  const S = build(FROM[setup.k], seed, []), { k, step, w, h, share, tries, ups } = setup;
  S.setup = setup;
  S.mini = MINIS[k].make(() => rnd(S), step, k === 'scan' ? { w, h, count: Math.round(w * h * SHARES[share][1]), tries, ups, probes: PROBES } : undefined);
  return S;
}
