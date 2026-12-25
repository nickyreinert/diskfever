// The rules of a duel: two players, the same board and the same time. Long chains send trouble to the other side. No cards and no workshop, so it is fair.
import { FAN, DISK, CHIP, JOY, TAPE, N, MAX_POPUPS, clone, newTurn, plain, openPopup, pick, snap, finish, crashed } from './engine.js';
import { freeBoard, BOARDS, TILES, FEWEST, LEAST, DEFAULT } from './free.js';

export const TIMES = [60, 180, 300], TURNS = [10, 15, 20], HEAT = 5;   // TURNS: for each player
export const MODES = { race: 'Race', points: 'In turns: points', fields: 'In turns: conquest' };   // the last two are in turns.js
export const RULES = { mode: 'race', setup: { ...DEFAULT, tiles: [DISK, CHIP, JOY, TAPE, FAN] }, limit: 180, heat: true, junk: true, turns: 15, cards: true };
export const fits = ({ mode, setup, heat }) => setup.tiles.length < FEWEST ? `Pick at least ${FEWEST} kinds.` : mode === 'race' && heat && !setup.tiles.includes(FAN) ? 'Heat needs fans on the board.' : '';
// What came over the line is checked, whoever sent it.
const whole = (n, low, high, other) => Number.isInteger(n) && n >= low && n <= high ? n : other;
export function readRules({ mode, setup, limit, heat, junk, turns, cards } = {}) {
  const { board, cols, rows, tiles } = setup || {}, kinds = TILES.filter(t => Array.isArray(tiles) && tiles.includes(t));
  const rules = { mode: Object.keys(MODES).includes(mode) ? mode : 'race', setup: { board: whole(board, 0, BOARDS.length - 1, 0), cols: whole(cols, LEAST, 8, 8), rows: whole(rows, LEAST, 8, 8), tiles: kinds }, limit: TIMES.includes(limit) ? limit : RULES.limit, heat: !!heat, junk: !!junk, turns: TURNS.includes(turns) ? turns : RULES.turns, cards: !!cards };
  return fits(rules) ? RULES : rules;
}
export function duelBoard(rules, seed) {
  const S = freeBoard(rules.setup, seed);
  delete S.order;
  S.goals = [{ k: 'duel' }];
  if (rules.heat) S.heatStep = HEAT;
  return S;
}

// What the other side gets to see of a board. A cell: the kind of tile, or LOCKED.
export const LOCKED = 'lock';
export const report = S => ({ score: S.score, heat: Math.round(S.heat), moves: S.moves, out: crashed(S), popups: S.popups || [], grid: S.grid.map(c => c.lock ? LOCKED : c.t) });
export const readReport = r => ({
  score: whole(r.score, 0, 1e12, 0), heat: whole(r.heat, 0, 1000, 0), moves: whole(r.moves, 0, 1e6, 0), out: !!r.out,
  popups: Array.isArray(r.popups) ? r.popups.filter(i => whole(i, 0, N - 1, -1) >= 0) : [], grid: Array.isArray(r.grid) ? r.grid.slice(0, N) : [],
});

// Trouble for the other side after a move, by its longest chain.
export const JUNK_CHAIN = 5, HOTTEST = 90;   // HOTTEST: an attack alone never crashes the PC
export function junkOf(steps, rules) {
  const chain = Math.max(0, ...steps.map(q => q.chain || 0));
  if (!rules.junk || chain < JUNK_CHAIN) return null;
  return chain === JUNK_CHAIN ? { act: 'lock', n: 3 } : chain === JUNK_CHAIN + 1 ? { act: 'popup', n: 1 } : rules.heat ? { act: 'heat', n: 15 } : { act: 'lock', n: 6 };
}
export const readJunk = ({ act, n }) => ['lock', 'popup', 'heat'].includes(act) ? { act, n: whole(n, 1, 15, 1) } : null;
export function suffer(from, { act, n }) {
  const S = clone(from), turn = newTurn(from), cells = [];
  if (act === 'heat') S.heat = Math.max(S.heat, Math.min(HOTTEST, S.heat + n));
  else if (act === 'popup') { S.popups ||= []; for (; n > 0 && S.popups.length < MAX_POPUPS; n--) cells.push(openPopup(S)); }
  else for (; n > 0; n--) {
    const free = S.grid.flatMap((c, i) => plain(c) ? [i] : []);
    if (!free.length) break;
    const i = pick(S, free);
    S.grid[i] = { ...S.grid[i], lock: 1 }; cells.push(i);
  }
  snap(S, turn, { k: 'junk', act, n: act === 'heat' ? Math.round(S.heat - from.heat) : cells.length, cells });
  return finish(S, turn);
}
// 1: a is the winner, -1: b is, 0: a tie. A crash loses, otherwise the points count.
export const judge = (a, b) => a.out !== b.out ? (a.out ? -1 : 1) : Math.sign(a.score - b.score);
