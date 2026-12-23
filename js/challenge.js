// Challenges next to the main game: one board without goals that runs until the PC crashes, or until the clock runs out. Points are all that counts.
// Cards and workshop are those of the main game at the start of a try. Nothing is written back to it.
import { build } from './levels.js';

export const MODES = {
  endless: { name: 'Endless', heat: 4, text: 'One board, no goals. It gets hotter every 10 moves. How many points can you make before the crash?' },
  timed: { name: 'Time attack', heat: 5, limit: 180, text: 'Three minutes. Make as many points as you can, and keep it below 100°. The clock starts with your first move.' },
};
const LEVEL = 12;   // the tiles and tools of this level, the same for everybody: none of the later hazards
export function board(mode, seed, cards, built) {
  const S = build(LEVEL, seed, cards, built);
  S.goals = [{ k: mode }];
  S.heatStep = MODES[mode].heat;
  return S;
}
export const minutes = seconds => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
