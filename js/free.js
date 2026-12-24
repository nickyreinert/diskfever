// Free play: no heat, no goals, no end. Orders pay a bonus: clear the wanted tile with your next swap before the time is up.
// The state keeps setup { board, cols, rows, tiles: the kinds in play } and order { t: wanted tile, left: seconds, streak: orders filled in a row }.
import { build } from './levels.js';
import { W, N, DISK, CHIP, JOY, TAPE, BAT, FAN, PATCH, SPEAKER, TAB, MONITOR, WORM, BUFFER, PAUSE, CURSOR, HOLE, newTile, groups, moves, settle, pick } from './engine.js';
import { SHAPES, NAMES, gaps } from './shapes.js';

export const SECONDS = 10, BONUS = 200, TOP = 5;   // TOP: the longest streak that still raises the bonus
// Any of these can be in play, at least FEWEST. Special tiles keep what they do on the board; what they do for heat and energy has no use here.
export const TILES = [DISK, CHIP, JOY, TAPE, BAT, FAN, WORM, SPEAKER, TAB, PATCH, MONITOR, BUFFER, PAUSE, CURSOR], FEWEST = 3;   // with two kinds the chain reactions never come to an end
export const tilesOf = setup => setup.tiles || TILES.slice(0, setup.kinds);   // boards saved before the choice have only a number
export const LEAST = 4, SMALL_BOARD = 1;   // fewest columns and rows; the board Small of older saves is a square of 6 by 6
const SMALL = Array.from({ length: 8 }, (_, y) => y % 7 ? '#......#' : '########');
export const BOARDS = [['Square', []], ['Small', SMALL], ...SHAPES.map((mask, k) => [NAMES[k], mask])].map(([name, mask]) => ({ name, holes: gaps(mask) }));
export const DEFAULT = { board: 0, cols: W, rows: W, tiles: TILES.slice(0, 5) };
// Cells without a tile: everything outside the chosen size, and the outline of the board, stretched to that size. A cell is out when more than half of it is.
export function holesOf({ board, cols = W, rows = W }) {
  const { holes } = BOARDS[board], left = Math.floor((W - cols) / 2), top = Math.floor((W - rows) / 2), at = (u, a, size) => Math.floor((u + (a + 0.5) / W) * W / size);
  return Array.from({ length: N }, (_, i) => i).filter(i => {
    const u = i % W - left, v = Math.floor(i / W) - top;
    if (u < 0 || v < 0 || u >= cols || v >= rows) return true;
    let out = 0;
    for (let a = 0; a < W; a++) for (let b = 0; b < W; b++) out += holes.includes(at(v, b, rows) * W + at(u, a, cols));
    return out * 2 > N;
  });
}
export const worth = order => BONUS * Math.min(TOP, order.streak + 1);   // what filling this order pays

export function freeBoard(setup, seed) {
  const S = build(4, seed, []);   // an early level: special tiles, but no heat and no tools
  S.types = tilesOf(setup);
  S.goals = [{ k: 'free' }];
  S.setup = setup;
  for (let i = 0; i < N; i++) S.grid[i] = newTile(S);
  for (let g; (g = groups(S.grid)).length;) for (const r of g) S.grid[r.cells[1]] = newTile(S);
  for (const i of holesOf(setup)) S.grid[i] = { id: S.grid[i].id, t: HOLE };
  settle(S);
  S.order = order(S, 0);
  return S;
}
function order(S, streak) {   // a kind that one swap can clear right now, and another one than before if possible
  const open = moves(S).flatMap(([a, b]) => { const g = S.grid.slice(); [g[a], g[b]] = [g[b], g[a]]; return groups(g).map(r => r.t); });
  const all = [...new Set(open.filter(t => S.types.includes(t)))], others = all.filter(t => t !== S.order?.t);
  return { t: pick(S, others.length ? others : all.length ? all : S.types), left: SECONDS, streak };
}
// After a move: fills the order if the swap itself cleared the wanted tile. Returns the bonus paid.
export function deliver(S, steps) {
  if (!steps.find(q => q.k === 'clear')?.gone.some(c => c.t === S.order.t)) return 0;
  const paid = worth(S.order);
  S.score += paid;
  S.order = order(S, S.order.streak + 1);
  return paid;
}
export function second(S) {   // one second of the clock
  S.order = S.order.left > 1 ? { ...S.order, left: S.order.left - 1 } : order(S, 0);
}
