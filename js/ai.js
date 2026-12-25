// The AGI, last stage of the workshop. The code you mine charges it, then it runs one of three programs. Once per level, later versions more often.
// A whole program counts as one move without heat: the boss, scanners, log files and turning gravity get one turn after it, not one after each step.
// A boss takes only half the damage of each step. It counts together, so a program that hits hard also holds off the attack. The last boss can lose only the part it is in.
// Abilities in stock (next move counts double, time stands still) are not used up and stay for the player's next move.
import { W, N, FAN, SCANNER, MAGNET, LOG, area, row, col, plain, clone, newTurn, snap, clear, cascade, perform, answer, finish, deliver, settle, pick, moves, lasts, blocked, adjacent, won, left, phase, owns, bonus } from './engine.js';
import { AGI, CHILL, strong } from './workshop.js';

export const AI = { id: AGI, name: 'AGI', cost: 0, aim: false, text: 'Runs one of three programs. The coins you mine charge it.' };
export const FULL = 10;   // code to mine in the level
export const PROGRAMS = [
  { id: 'chain', name: 'Chain reaction', text: 'Five moves, bigger and bigger blasts. Good when it gets hot.' },
  { id: 'clean', name: 'Clean-up', text: 'Removes locks, fire, scanners, log files and warnings. Then four moves.' },
  { id: 'build', name: 'Builder', text: 'Two special pairs for you to swap. Good against bosses.' },
];
export const hasAI = S => owns(S, AI.id) && !bonus(S);
// S.mind: how often it ran in this level. Every run takes a full charge. The versions of the second act run more often and start charged.
export const charge = S => Math.max(0, Math.min(FULL, (S.code || 0) + FULL * (owns(S, 'mind3') - (S.mind || 0))));
export const spent = S => (S.mind || 0) >= (owns(S, 'mind4') ? Infinity : owns(S, 'mind2') ? 2 : 1);
export const ready = S => hasAI(S) && !spent(S) && charge(S) === FULL;

// Cells with something that the clean-up takes away.
const isMess = (S, c, i) => !!S.floor[i] || c.t === SCANNER || c.t === LOG || !!c.lock || !!c.hot || blocked(S, i);
export const mess = S => S.grid.flatMap((c, i) => isMess(S, c, i) ? [i] : []);
function cleanUp(S, turn) {
  const cells = mess(S), scanners = cells.filter(i => S.grid[i].t === SCANNER);
  if (S.popups) S.popups = [];
  S.floor = S.floor.map(() => 0); S.spark = 0;   // no new fires in this level
  for (const i of cells) {
    const c = S.grid[i];
    if (c.t === LOG) { deliver(S, turn); S.grid[i] = { id: c.id, t: pick(S, S.types) }; }
    else { const { lock, hot, ...rest } = c; S.grid[i] = rest; }
  }
  snap(S, turn, { k: 'sweep', cells });
  if (scanners.length) { turn.chain = 1; clear(S, turn, scanners); }
  cascade(S, turn);
}

// Blast after each step of the chain reaction, in tiles around the match: from nothing to 5×5.
const near = i => [i, i - 1, i + 1, i - W, i + W].filter(j => j === i || (j >= 0 && j < N && adjacent(i, j)));
const BLASTS = [() => [], () => [], near, i => area(i, 1), i => area(i, 2)];

// How much a tile is worth to the player right now.
const worth = (S, i) => { const c = S.grid[i]; return (S.floor[i] ? 1.6 : 0) + (S.goals.some(g => g.k === 'collect' && g.t === c.t && left(S, g)) ? 1 : 0) + (S.boss ? c.t === S.boss.weak ? 1.5 : 0.5 : 0) + (c.t === SCANNER ? 3 : 0) + (c.t === FAN ? S.heat / 40 : 0) + (c.hot ? 1 : 0); };
// Pairs of the builder: what the two tiles become, and which cells go off when they are swapped.
const PAIRS = [
  { a: { t: MAGNET }, b: { s: 'bomb' }, hits: (S, i) => S.grid.flatMap((c, j) => c.t === S.grid[i].t ? [j] : []) },
  { a: { s: 'bomb' }, b: { s: 'bomb' }, hits: (S, i) => area(i, 2) },
];
function build(S, turn) {
  const cells = [], taken = i => cells.some(j => j === i || adjacent(i, j)), free = i => plain(S.grid[i]) && !blocked(S, i) && !taken(i);
  for (const { a, b, hits } of PAIRS) {
    const spots = S.grid.flatMap((c, i) => free(i) ? [i + 1, i - 1, i + W, i - W].filter(j => S.grid[j] && adjacent(i, j) && free(j)).map(j => [i, j]) : []);
    if (!spots.length) continue;
    const [i, j] = spots.map(q => ({ q, v: hits(S, q[1]).reduce((v, k) => v + worth(S, k), 0) })).sort((p, q) => q.v - p.v)[0].q;
    S.grid[i] = { ...S.grid[i], ...a }; S.grid[j] = { ...S.grid[j], ...b };
    cells.push(i, j);
    snap(S, turn, { k: 'build', cells: [i, j] });
  }
  S.still = S.moves + lasts(S, 'still') + PAIRS.length;
}

export function program(from, id) {
  const S = clone(from), turn = newTurn(from), over = () => won(S) || phase(S) !== turn.phase;
  S.mind = (S.mind || 0) + 1; S.used++;
  if (owns(S, 'mind4')) S.heat = Math.max(0, S.heat - CHILL);
  snap(S, turn, { k: 'mind', id });
  if (id === 'build') { build(S, turn); return finish(S, turn); }
  const { trial } = from, wild = id === 'chain', steps = wild ? 5 : 4;
  S.moves++;
  for (const k of ['twice', 'still']) if (lasts(from, k)) S[k]++;
  turn.soft = true;
  if (!wild) cleanUp(S, turn);
  for (let n = 1; n <= steps && !over(); n++) {
    if (!moves(S).length) { settle(S); snap(S, turn, { k: 'shuffle' }); }
    const { m } = strong(S), blast = wild ? BLASTS[n - 1](m[1]) : [];
    turn.chain = 0;
    if (wild && n > 3 && !(S.trial > S.moves)) S.trial = S.moves;   // the last two matches leave at least a read head for the end
    snap(S, turn, { k: 'surge', n, of: steps, cells: m });
    perform(S, turn, ...m);
    if (blast.length && !over()) { clear(S, turn, blast, [], [{ k: 'bomb', i: m[1], cells: blast }]); cascade(S, turn); }
  }
  const special = S.grid.flatMap((c, i) => c.s || c.t === MAGNET ? [i] : []);
  if (wild && special.length && !over()) {
    snap(S, turn, { k: 'surge', n: steps + 1, of: steps, cells: special });
    clear(S, turn, special); cascade(S, turn);
  }
  if (wild && S.trial <= S.moves) S.trial = trial;
  answer(S, turn);
  return finish(S, turn);
}
