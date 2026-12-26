// Challenges next to the main game: one board without goals that runs until the PC crashes, or until the clock runs out. Points are all that counts.
// Cards and workshop are those of the main game at the start of a try. Nothing is written back to it.
import { owns, CHIP, CODE } from './engine.js';
import { build } from './levels.js';
import { AGI } from './workshop.js';
import { freeBoard, DEFAULT } from './free.js';
import { duelBoard, RULES } from './match.js';
import { miniBoard, FIRST } from './playroom.js';

export const MODES = {
  endless: { name: 'Endless', heat: 4, text: 'Hotter every 10 moves. Score until the crash.' },
  timed: { name: 'Time attack', heat: 5, limit: 180, text: 'Three minutes. Score, and stay below 100°.' },
  free: { name: 'Free play', text: 'No heat, no end. Swap away the wanted tile within 10 seconds for a bonus.' },
  minis: { name: 'Mini-games', text: 'The bonus games, in the size you like.' },   // see playroom.js
  duel: { name: 'Duel', text: 'Two players, two devices, the same board.' },   // see arena.js
};
const LEVEL = 12;   // the tiles and tools of this level, the same for everybody: none of the later hazards
export function board(mode, seed, cards, built, setup = mode === 'minis' ? FIRST : DEFAULT) {
  if (mode === 'free') return freeBoard(setup, seed);   // no cards there
  if (mode === 'minis') return miniBoard(setup, seed);
  if (mode === 'duel') return duelBoard(RULES, seed);
  const S = build(LEVEL, seed, cards, built);
  S.goals = [{ k: mode }];
  S.heatStep = MODES[mode].heat;
  if (owns(S, AGI)) { const code = t => t === CHIP ? CODE : t; S.types = S.types.map(code); S.grid = S.grid.map(c => ({ ...c, t: code(c.t) })); }   // it runs on code
  return S;
}
export const minutes = seconds => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
