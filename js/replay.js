// Replays: any level that was won can be played again for fun, on the same board, with the cards, tools and node of that time.
// Everything about that time is derived from the log. A replay lives next to the running level in the save, as game.replay = { level, run },
// and never writes to the log: no points, cards, chips, backups or achievements. It only records the best result per level.
import { MAX_ENERGY, bonus, won } from './engine.js';
import { build, hash } from './levels.js';
import { derive, aside } from './progress.js';
import { nodeAt, CHARGE } from './map.js';

export const CLEAN = 30;   // a clean win: the PC stayed below that many degrees at the end
export const wins = log => log.filter(e => 'win' in e).length;
// The log as it was while level n was played.
export function before(log, n) {
  let k = 0;
  const at = log.findIndex(e => 'win' in e && ++k === n);
  return at < 0 ? log : log.slice(0, at);
}
// The board of the level that comes after this log. Things that can also happen during a level (a stage built, a tile explained, a trainer module plugged in)
// do not count for the seed, so the same board can be built again later. fixed: workshop and node of the daily level.
export function begin(seed, log, fixed) {
  const p = derive(log), S = build(p.level, hash(seed, p.crashes, log.filter(e => !aside(e)).length), p.cards, fixed ? fixed.built : p.built, fixed ? undefined : nodeAt(seed, log, p.level), log.slice(log.findLastIndex(e => 'win' in e) + 1).filter(e => e.crash).length);
  if (p.charged) S.energy = Math.min(MAX_ENERGY, S.energy + CHARGE);
  if (p.cheat && !fixed) S.cheat = p.cheat;
  return S;
}
export const canReplay = (game, n) => Number.isInteger(n) && n > 0 && n <= wins(game.log);
export function startReplay(game, n, cheat) {   // the running level stays in game.run. A replay has only the cheat that was picked for it
  if (!canReplay(game, n)) return;
  const { cheat: old, ...run } = begin(game.seed, before(game.log, n));
  game.replay = { level: n, run: { ...run, ...(cheat && { cheat }) } };
}
// Best result per level: [fewest moves, lowest final heat], each on its own. Lost bonus games and wins with a trainer do not count.
export function record(game, S) {
  if (!won(S) || S.cheat) return;
  const { [S.level]: [moves, heat] = [Infinity, Infinity] } = game.results ||= {};
  game.results[S.level] = [Math.min(moves, S.moves), Math.min(heat, bonus(S) ? 0 : Math.max(0, Math.floor(S.heat)))];
}
export const clean = result => !!result && result[1] < CLEAN;
export const resultText = ([moves, heat], S) => `${moves} ${moves === 1 ? 'move' : 'moves'}${S && !S.heatStep ? '' : `, ${heat}°`}`;
