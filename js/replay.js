// Replays: any level that was won can be played again for fun, on the same board, with the cards, tools and node of that time.
// The nodes on the way that were not taken can be played too. Then the replay also has k, the index of that node. Until it is won it is a level like any other, with the rig of today, see untried().
// Each level of a long way can be played on its own: j is its leg. It is missing for the one that ends the way of the player, and for the first one of a long way that was not taken.
// Everything about that time is derived from the log. A replay lives next to the running level in the save, as game.replay = { level, run, k }. While the player goes on with the real game it waits in game.parked, see park(),
// and never writes to the log: no points, cards, backups or achievements. The exceptions are the coins, see sentHome(), and the first win of a node that was passed by: it pays like any other level, once, see owing(). It only records the best result per level, separately for a node that was not taken.
import { FROM, bonus, capacity, clone, settle, won } from './engine.js';
import { build, hash } from './levels.js';
import { derive, aside } from './progress.js';
import { GIMMICKS } from './log.js';
import { nodeAt, stepAt, route, armed, position, visited, legOf, CHARGE } from './map.js';
import { inWorld } from './world.js';
import { running, minds, SWEEP, MAX_CODE } from './workshop.js';

export const CLEAN = 30;   // a clean win: the PC stayed below that many degrees at the end
// Time spent in earlier levels makes the player stronger: the coins of a won replay go home, once the workshop is open. pays: does that level bring any?
export const pays = (log, level) => level >= SWEEP && derive(log).built.length > 0;
export const sentHome = (log, S) => won(S) && !S.cheat && pays(log, S.level) ? Math.min(MAX_CODE, S.code || 0) : 0;
// Back to the real game. A replay that is not over waits, there is room for one. Score Maxxing ends.
export function park(game) {
  const { replay: r } = game;
  if (r?.run && !r.max) game.parked = r;
  delete game.replay;
}
export function unpark(game) {
  game.replay = game.parked;
  delete game.parked;
}
// The game that has to end before another one can start. other: that one is a replay, too. Without it the player goes on with the real game, and only Score Maxxing is in the way.
export const inWay = ({ replay: r, parked }, other) => r?.run && (r.max || other) ? 'replay' : other && parked ? 'parked' : undefined;
export const wins = log => log.filter(e => 'win' in e).length;
// The log as it was while level n was played. j: while that leg of a long way was played.
export function before(log, n, j) {
  let k = 0, legs = 0;
  const at = log.findIndex(e => 'win' in e ? ++k === n : k === n - 1 && 'leg' in e && legs++ === j);
  return at < 0 ? log : log.slice(0, at);
}
// What fills the board of that level, and its node.
const boardOf = (seed, log, k, j = 0) => ({ fill: hash(seed, derive(log).crashes, log.filter(e => !aside(e)).length + (k === undefined ? 0 : j)), node: k === undefined ? nodeAt(seed, log, derive(log).level) : armed(log, derive(log).level, legOf(stepAt(seed, derive(log).level).nodes[k], j)) });
// The board of the level that comes after this log. Things that can also happen during a level (a stage built, a tile explained, a trainer module plugged in)
// do not count for the seed, so the same board can be built again later. fixed: workshop and node of the daily level. k: another node than the one on the way, j: its leg. rig: see rigOn().
export function begin(seed, log, fixed, k, rig, j) {
  const p = { ...derive(log), ...rig }, { fill, node } = boardOf(seed, log, k, j), S = build(p.level, fill, p.cards, fixed ? fixed.built : running(p), fixed ? undefined : node, p.failed, p.tired);
  if (!fixed) S.auto = p.auto;
  if (p.charged) S.energy = Math.min(capacity(S), S.energy + CHARGE);
  if (p.cheat && !fixed) S.cheat = p.cheat;
  return S;
}
// A replay comes in two ways: with the cards and parts of that time, or with rig: 1 and what the player owns today. What the rig brings. Before SWEEP a level has no coins to charge the AGI, so it stays out. run.rig is the level the player has reached: it tells which tools are there.
export function rigOn(log, level) {
  const { cards, slots, built, ai, auto } = derive(log);
  return { cards, slots, ai, auto, built: level < SWEEP ? built.filter(id => !minds(built).includes(id)) : built };
}
// The switch between the two ways, with what the chosen one means.
export const WAYS = [['My rig', 'With everything you own today.'], ['Back then', 'With the cards and parts you had then.']];
export const waySwitch = rig => `<div class="switch" role="group">${WAYS.map(([name], i) => `<button data-do="way" data-id="${1 - i}" aria-pressed="${!!rig === !i}">${name}</button>`).join('')}</div><p class="way" role="status">${WAYS[+!rig][1]}</p>`;
export function canReplay({ seed, log }, n, k, j) {
  if (!Number.isInteger(n) || n < 1 || n > wins(log) + 1) return false;
  if (n > wins(log)) return k === undefined ? Number.isInteger(j) && j >= 0 && j < position(seed, log).leg : j === undefined && visited(seed, log).has(`${n}.${k}`);   // the current level: what is done of it
  const { nodes } = stepAt(seed, n), way = route(seed, log)[n - 1], leg = (from, to) => j === undefined || Number.isInteger(j) && j >= from && j < to;
  return k === undefined ? leg(0, nodes[way].legs - 1) : k !== way && Number.isInteger(k) && !!nodes[k] && leg(1, nodes[k].legs);
}
// A node beside the way that still has its points and what lies in it. It can have been won before V2.131, when that paid only coins.
export const owing = ({ seed, log }, { level, k, j }) => k !== undefined && !inWorld(level) && !log.some(e => e.of === resultKey(level, k, 0, j)) && !visited(seed, log).has(`${level}.${k}`);
// The same, and it was never won. Wins with a trainer do not count.
export const untried = (game, { level, k, j }) => owing(game, { level, k, j }) && ![0, 1].some(rig => timesWon(game, level, k, rig, j));
export function startReplay(game, n, cheat, k, rig, j) {   // the running level stays in game.run. A replay has only the cheat that was picked for it
  if (!canReplay(game, n, k, j)) return;
  const { cheat: old, ...run } = begin(game.seed, before(game.log, n, k === undefined ? j : undefined), undefined, k, rig && rigOn(game.log, n), j), own = derive(game.log).level;
  if (rig && own >= FROM.tools && n < FROM.tools) run.energy = capacity(run);   // the first levels have no batteries, so the tools would never work
  game.replay = { level: n, run: { ...run, ...(cheat && { cheat }), ...(rig && { rig: own }) }, ...(k !== undefined && { k }), ...(j !== undefined && { j }), ...(rig && { rig: 1 }) };
}
// Links to a level: #level=83 is the player's own board, #level=83.fill.plan.tilt the board of somebody else, played with the own cards and workshop of that time.
// They only open what the player has played already, so nobody skips a level with them. A shared board is just for fun: no coins, no best result, no 0days, as the link would give those away.
// It lives in game.replay like a replay, with shared: { fill, plan, tilt, story, off }. The end of a link is the tilt, 4 more for story mode, and 8, 16 and 32 more for the GIMMICKS that are off.
const LINK = '#level=', TILTS = [-1, 0, 1, 2];
export function shareLevel({ seed, log, run, replay: r }, page) {   // of the board on the screen
  const level = r?.level ?? derive(log).level, { fill, plan, tilt, story = (r ? r.run : run)?.story, off = (r ? r.run : run)?.off || [] } = r?.shared || (({ fill, node }) => ({ fill: fill >>> 0, plan: node.seed, tilt: node.tilt || 0 }))(boardOf(seed, r ? before(log, level, r.k === undefined ? r.j : undefined) : log, r?.k, r?.j));
  return page + LINK + [level, fill.toString(36), plan.toString(36), (TILTS.indexOf(tilt) + (story ? TILTS.length : 0) + GIMMICKS.reduce((sum, k, i) => sum + (off.includes(k) ? 8 << i : 0), 0)).toString(36)].join('.');
}
export function linkedLevel(text) {   // { level, shared }, null for anything else
  const [, level, fill, plan, tilt] = /^#level=([1-9]\d{0,4})(?:\.([0-9a-z]{1,7})\.([0-9a-z]{1,7})\.([0-7]|[0-9a-z]{1,2}))?$/.exec(text) || [], rules = tilt ? parseInt(tilt, 36) : 0;
  return level && rules < 8 << GIMMICKS.length ? { level: +level, ...(fill && { shared: { fill: parseInt(fill, 36) >>> 0, plan: parseInt(plan, 36) >>> 0, tilt: TILTS[rules % 4], story: rules >> 2 & 1, off: GIMMICKS.filter((_, i) => rules & 8 << i) } }) } : null;
}
export function knows({ log, run }, n) {   // won, or begun
  const { level, failed } = derive(log);
  return n <= wins(log) || n === level && (failed > 0 || run?.level === n && run.moves > 0);
}
export function startShared(game, level, shared) {
  if (!knows(game, level)) return;
  const log = before(game.log, level), p = derive(log), { zero, ...run } = build(level, shared.fill, p.cards, running(p), { ...armed(log, level, { seed: shared.plan, tilt: shared.tilt }), story: shared.story, off: shared.off });
  game.replay = { level, run: { ...run, auto: p.auto }, shared };
}
// Score Maxxing: the level won last, also in a replay, goes on in virtual reality, for fun. The board stays as it is and so do the points, but there are no goals and no boss, and every ten moves it gets hotter.
// It ends with a crash that costs nothing. It lives in game.replay like a replay, with max: 1. game.last is the board at the end of that level.
export const canMax = game => !!game.last && game.last.level <= wins(game.log) + 1;   // after falling back to a save point it is too far ahead
export function startMax(game) {
  if (!canMax(game)) return;
  const { boss, loop, still, twice, trial, soldered, picked, compiled, upsUsed, mind, zero, ...S } = clone(game.last);
  Object.assign(S, { goals: [{ k: 'max' }], moves: 0, heat: 0, heatStep: S.heatStep || build(FROM.heat, 1, [], []).heatStep });   // the first levels have no heat, and it would never end
  settle(S);   // a level can end on a board without any move
  game.replay = { level: S.level, run: S, max: 1, ...(S.rig && { rig: 1 }) };
}
// Best result per level: [fewest moves, lowest final heat, how often it was won, how often with the AGI (since V2.120, missing for none)], each on its own. Lost bonus games and wins with a trainer do not count.
export const resultKey = (level, k, rig, j) => (k === undefined ? level : `${level}.${k}`) + ('abc'[j] || '') + (rig ? 'r' : '');   // k: a node that was not taken. j: a leg, see above. rig: a list of its own, or the old bests would be worth nothing
export function record(game, S, k = game.replay?.k, rig = game.replay?.rig, j = game.replay?.j) {
  if (!won(S) || S.cheat) return;
  const key = resultKey(S.level, k, rig, j), [moves, heat] = (game.results ||= {})[key] || [Infinity, Infinity];
  const mind = (game.results[key]?.[3] || 0) + (S.mind > 0);
  game.results[key] = [Math.min(moves, S.moves), Math.min(heat, bonus(S) ? 0 : Math.max(0, Math.floor(S.heat))), timesWon(game, S.level, k, rig, j) + 1, ...(mind ? [mind] : [])];
}
export function timesWon({ results = {} }, level, k, rig, j) {   // counted since V2.78, a result from before is one win
  const result = results[resultKey(level, k, rig, j)];
  return result ? result[2] ?? 1 : 0;
}
export const clean = result => !!result && result[1] < CLEAN;
export const resultText = ([moves, heat], S) => `${moves} ${moves === 1 ? 'move' : 'moves'}${S && !S.heatStep ? '' : `, ${heat}°`}`;
