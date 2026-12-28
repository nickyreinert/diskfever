// Trainer modules: old cheat cartridges. One of them, plugged in before a level, switches on one cheat for that level.
// Everything follows from the log: { find: a } is the module that the boss of area a left in the attic, a win or side with trainer: 1 is one from a
// mystery node, and { plug: 'cool' } uses one up. It works until the level is won, also after a crash.
// A win with a trainer pays no cooling bonus and leaves no best result, so it can never be a clean win. Never in the daily level.
import { FROM } from './engine.js';
import { cleared } from './log.js';
import { SECTOR, isBoss, isBonus } from './levels.js';

export const ATTIC = 5;   // first area whose boss leaves a module
export const TRAINER_FROM = ATTIC * SECTOR + 1;   // not in FROM of the engine: it changes no board and no step on the map
export const CHEATS = [
  { id: 'cool', name: 'IDDQD', text: 'No heat: the PC stays at 0°.', fits: n => n >= FROM.heat },
  { id: 'energy', name: 'IDKFA', text: 'Free tools: they need no energy.', fits: n => n >= FROM.tools },
  { id: 'clip', name: 'IDCLIP', text: 'Swap anything: what does not match blows up 3×3 tiles.', fits: n => n >= FROM.tools },   // as strong as free tools, measured with test/human.js. A larger blast is too good against bosses
  { id: 'calm', name: 'Boss asleep', text: 'The boss never attacks.', fits: isBoss },
];
export const cheatName = id => CHEATS.find(c => c.id === id)?.name;
// Cheats that make sense in level n. A bonus game has none.
export const options = n => isBonus(n) ? [] : CHEATS.filter(c => c.fits(n));

// The mystery nodes that hold a module instead of what the map drew for them.
export const holdsTrainer = (node, n) => node.kind === 'mystery' && n >= TRAINER_FROM && node.seed % 4 === 0;

const wins = log => log.filter(e => 'win' in e).length;
// Areas whose module still lies in the attic.
export function waiting(log) {
  const taken = log.flatMap(e => e.find || []), beaten = Math.floor(wins(log) / SECTOR);
  return Array.from({ length: Math.max(0, beaten - ATTIC + 1) }, (_, i) => ATTIC + i).filter(a => !taken.includes(a));
}
export function stock(log) {
  const found = log.filter(e => e.find || e.trainer).length, since = log.slice(log.findLastIndex(cleared) + 1);
  return { found, trainers: found - log.filter(e => e.plug).length, cheat: since.find(e => e.plug)?.plug };   // cheat: in use in the current level
}
// Levels that were won with a trainer.
export function helped(log) {
  const out = new Set();
  let n = 1, on = false;
  for (const e of log) if ('win' in e) { if (on) out.add(n); n++; on = false; } else if (cleared(e)) on = false; else if (e.plug) on = true;
  return out;
}
// Is the entry at this place in the log possible? For save codes.
export function allowed(log, i) {
  const e = log[i], past = log.slice(0, i), alone = Object.keys(e).length === 1;
  if ('find' in e) return alone && waiting(past).includes(e.find);
  if ('plug' in e) return alone && stock(past).trainers > 0 && !stock(past).cheat && options(wins(past) + 1).some(c => c.id === e.plug);
  return !('trainer' in e) || ('win' in e || 'side' in e || 'late' in e) && (level => level >= TRAINER_FROM && !isBonus(level) && !isBoss(level))('late' in e ? parseInt(e.of) : wins(past) + 1);
}
