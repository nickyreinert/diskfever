// Puzzle bonus game: builds small boards backwards from the empty board, and solves them.
// Every swap must make a match, as everywhere in the game. This keeps the number of lines small enough to check all of them.
import { N, W, groups, adjacent, pick, rnd } from './engine.js';

const COLS = [...Array(W).keys()].map(a => [...Array(W).keys()].map(b => N - W * (b + 1) + a));   // bottom to top
const fall = grid => { for (const col of COLS) { const stack = col.map(i => grid[i]).filter(Boolean); for (const i of col) grid[i] = stack.shift() || null; } };
const swap = (grid, a, b) => { [grid[a], grid[b]] = [grid[b], grid[a]]; };
const key = grid => grid.map(c => c ? c.t : '.').join('');
const pairs = grid => grid.flatMap((c, i) => [i + 1, i + W].filter(j => c && grid[j] && c.t !== grid[j].t && adjacent(i, j)).map(j => [i, j]));

// Board after a swap, once all matches are cleared and all tiles have landed. null: the swap makes no match.
function after(from, a, b) {
  const grid = from.slice();
  swap(grid, a, b);
  let found = groups(grid);
  if (!found.length) return null;
  for (; found.length; found = groups(grid)) { for (const g of found) for (const i of g.cells) grid[i] = null; fall(grid); }
  return grid;
}
// Chance to win with random swaps: 0 means unsolvable. Looks at every line of play.
function odds(grid, left, seen = new Map()) {
  if (!grid.some(Boolean)) return 1;
  const kinds = {}, id = key(grid) + left;
  for (const c of grid) if (c) kinds[c.t] = (kinds[c.t] || 0) + 1;
  if (!left || Object.values(kinds).some(n => n < 3)) return 0;
  if (!seen.has(id)) {
    const all = pairs(grid).map(m => after(grid, ...m)).filter(Boolean);
    seen.set(id, all.reduce((sum, g) => sum + odds(g, left - 1, seen), 0) / (all.length || 1));
  }
  return seen.get(id);
}
// Next swap on a way to the empty board, or undefined.
export function solve(grid, left) {
  const seen = new Map();
  return left > 0 ? pairs(grid).find(m => { const g = after(grid, ...m); return g && odds(g, left - 1, seen) > 0; }) : undefined;
}

// One step back: puts one or two rows of three into the board and swaps two tiles, so that the reverse swap leads to `goal` again.
function before(S, goal, kinds, from, wide) {
  const want = key(goal);
  for (let tries = 0; tries < 60; tries++) {
    const cols = COLS.map(col => col.map(i => goal[i]).filter(Boolean));
    for (let n = goal.some(Boolean) && rnd(S) < 0.7 ? 1 : 2; n > 0; n--) {
      const c = { t: pick(S, kinds) }, flat = rnd(S) < 0.6, at = from + Math.floor(rnd(S) * (flat ? wide - 2 : wide));
      const over = flat ? [at, at + 1, at + 2] : [at];
      const y = Math.floor(rnd(S) * (Math.min(...over.map(a => cols[a].length)) + 1));
      for (const a of over) cols[a].splice(y, 0, ...Array(flat ? 1 : 3).fill(c));
    }
    if (cols.some(c => c.length > W - 1)) continue;
    const grid = Array(N).fill(null);
    cols.forEach((c, a) => c.forEach((t, b) => { grid[COLS[a][b]] = t; }));
    const all = pairs(grid);
    for (let k = 0; k < 6 && all.length; k++) {
      const m = pick(S, all), g = grid.slice();
      swap(g, ...m);
      if (!groups(g).length && key(after(g, ...m) || [1]) === want) return g;
    }
  }
  return null;
}
// Board for a number of swaps. target: wanted chance to win by luck. The best of a few boards is taken, and all of them are solved first.
export function generate(S, swaps, kinds, wide, target) {
  const from = (W - wide) >> 1, off = p => Math.abs(Math.log(p / target));
  let best;
  for (let n = 0; !best || (n < 12 && off(best.p) > 0.3); n++) {
    let grid = Array(N).fill(null);
    for (let k = 0; k < swaps && grid; k++) grid = before(S, grid, kinds, from, wide);
    if (!grid || odds(grid, swaps - 1)) continue;   // dead end, or fewer swaps would do
    const p = odds(grid, swaps);
    if (!best || off(p) < off(best.p)) best = { grid, p };
  }
  return best.grid;
}
