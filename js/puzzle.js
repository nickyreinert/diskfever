// Puzzles, for the bonus game and the puzzle book: builds small boards backwards from the empty board, and solves them.
// Every swap must make a match, as everywhere in the game. This keeps the number of lines small enough to check all of them.
// The rules are those of engine.js, written again for speed: one number per cell, thousands of boards per puzzle.
import { N, W, STONE, OFF, lanes, pick, rnd } from './engine.js';

// Cell: 0 empty, 1 to 7 kind, plus LOCK, ROW or COL (read head), or BLOCK alone (bolted block).
const KIND = 7, LOCK = 8, ROW = 16, COL = 32, HEAD = ROW | COL, BLOCK = 64, LAST = OFF + 1;
const code = c => !c ? 0 : c.t === STONE ? BLOCK : c.t + 1 | (c.lock && LOCK) | (c.s && (c.s === 'row' ? ROW : COL));
const tile = v => !v ? null : v === BLOCK ? { t: STONE } : { t: (v & KIND) - 1, ...(v & LOCK && { lock: 1 }), ...(v & HEAD && { s: v & ROW ? 'row' : 'col' }) };
const PAIRS = [...Array(N).keys()].flatMap(i => [...(i % W < W - 1 ? [[i, i + 1]] : []), ...(i + W < N ? [[i, i + W]] : [])]);
const key = grid => String.fromCharCode.apply(null, grid);
const same = (a, b) => a.every((v, i) => v === b[i]);
const swapped = (grid, a, b) => { const g = grid.slice(); g[a] = grid[b]; g[b] = grid[a]; return g; };
const free = v => v && v < BLOCK && !(v & LOCK);   // can be swapped
const waiting = grid => { for (const v of grid) if (v && v !== LAST && v !== BLOCK) return true; return false; };   // off switches cannot clear yet

function inLine(grid, i, wait) {
  const t = grid[i] & KIND, x = i % W;
  if (!t || (wait && t === LAST)) return false;
  let n = 1, j;
  for (j = i - 1; j >= i - x && (grid[j] & KIND) === t; j--) n++;
  for (j = i + 1; j < i - x + W && (grid[j] & KIND) === t; j++) n++;
  if (n > 2) return true;
  for (n = 1, j = i - W; j >= 0 && (grid[j] & KIND) === t; j -= W) n++;
  for (j = i + W; j < N && (grid[j] & KIND) === t; j += W) n++;
  return n > 2;
}
function matches(grid) {   // all cells in lines of three or more
  const wait = waiting(grid), hits = [];
  for (let i = 0; i < N; i++) if (grid[i] && inLine(grid, i, wait)) hits.push(i);
  return hits;
}
function clear(grid, hits, way) {   // changes the grid: blasts, locks, then everything lands
  const wait = waiting(grid), done = new Set(hits);
  for (const i of done) {   // grows while it runs
    const v = grid[i];
    if (v & HEAD && !(v & LOCK)) for (let k = 0; k < W; k++) done.add(v & ROW ? i - i % W + k : i % W + k * W);
    if (v !== BLOCK && !(wait && v === LAST)) grid[i] = v & LOCK ? v ^ LOCK : 0;
  }
  for (const lane of way) for (let k = 0, to = 0; k < W; k++) {
    const v = grid[lane[k]];
    if (v === BLOCK) to = k + 1;
    else if (v) { grid[lane[k]] = 0; grid[lane[to++]] = v; }
  }
}
// Board after a swap, once all matches are cleared and all tiles have landed. null: the swap is not allowed.
function after(from, a, b, way) {
  const grid = swapped(from, a, b), wait = waiting(grid), lone = [a, b].filter(i => grid[i] & HEAD && !inLine(grid, i, wait));
  if (!lone.length && !inLine(grid, a, wait) && !inLine(grid, b, wait)) return null;
  for (let hits = lone.length ? lone : matches(grid); hits.length; hits = matches(grid)) clear(grid, hits, way);
  return grid;
}
const nexts = (grid, way) => PAIRS.flatMap(m => {
  const a = grid[m[0]], b = grid[m[1]], g = free(a) && free(b) && a !== b && after(grid, ...m, way);
  return g ? [{ m, g }] : [];
});
// Chance to win with random swaps: 0 means unsolvable. Looks at every line of play. limit: gives up after that many boards.
function odds(grid, left, way, seen, limit = Infinity) {
  const kinds = [0, 0, 0, 0, 0, 0, 0, 0];
  let tiles = 0, head = false;
  for (const v of grid) if (v && v !== BLOCK) { tiles++; kinds[v & KIND]++; head ||= v & HEAD; }
  if (!tiles) return 1;
  if (!left || (!head && kinds.some(n => n && n < 3))) return 0;   // one or two of a kind can only go in a blast
  const id = key(grid) + left;
  let p = seen.get(id);
  if (p === undefined) {
    if (seen.size > limit) return 0;
    const all = nexts(grid, way);
    p = all.reduce((sum, { g }) => sum + odds(g, left - 1, way, seen, limit), 0) / (all.length || 1);
    seen.set(id, p);
  }
  return p;
}
// Next swap on a way to the empty board, or undefined. Takes the one that leaves the most ways open.
export function solve(grid, left, dir) {
  const seen = new Map(), way = lanes({ dir });
  if (left < 1) return undefined;
  const best = nexts(Uint8Array.from(grid, code), way).map(({ m, g }) => ({ m, p: odds(g, left - 1, way, seen) })).sort((a, b) => b.p - a.p)[0];
  return best?.p ? best.m : undefined;
}
// How hard a board is: chance to win by luck, number of first swaps, and how many of them are dead ends.
function rate(grid, left, way, seen, limit) {
  const all = nexts(grid, way).map(({ g }) => odds(g, left - 1, way, seen, limit));
  return { p: all.reduce((a, b) => a + b, 0) / (all.length || 1), first: all.length, dead: all.filter(p => !p).length };
}
export const measure = (grid, left, dir) => rate(Uint8Array.from(grid, code), left, lanes({ dir }), new Map());

// Working area: `wide` lanes in the middle. For each cell the part of the lane it lies in (up to a bolted block or the end) and its place there.
function area(way, wide, stones) {
  const from = (W - wide) >> 1, spots = [];
  way.slice(from, from + wide).forEach((lane, x) => {
    let part = [];
    lane.slice(0, W - 1).forEach((i, y) => {
      if (stones.includes(i)) { part = []; return; }
      part.push(i); spots[i] = { x, y, part, at: part.length - 1 };
    });
  });
  return spots;
}
const open = (grid, q) => q && !grid[q.part.at(-1)] && (!q.at || grid[q.part[q.at - 1]] > 0);   // a tile can be put in here
function put(grid, q, v) {   // moves the tiles above it up by one
  if (!open(grid, q)) return false;
  for (let k = q.part.length - 1; k > q.at; k--) grid[q.part[k]] = grid[q.part[k - 1]];
  grid[q.part[q.at]] = v;
  return true;
}
// One step back: puts tiles into the board that one swap clears, then undoes that swap. use: 'lock' or 'head' for a step with that twist.
function before(S, goal, plan, way, spots, use, last) {
  const empty = !matches(goal).length && !goal.some(v => v && v !== BLOCK), across = Math.abs(way[1][0] - way[0][0]), along = Math.abs(way[0][1] - way[0][0]);
  const cells = Object.keys(spots).map(Number);
  for (let tries = 0; tries < 60; tries++) {
    const grid = goal.slice();
    let hot = null, ok = true;
    if (use === 'head') {   // a whole line of mixed tiles, one of them is the read head
      const at = pick(S, cells), flat = rnd(S) < 0.6, line = cells.filter(i => flat ? spots[i].y === spots[at].y : spots[i].x === spots[at].x).sort((a, b) => spots[a].y - spots[b].y);
      const spot = line.filter(i => flat ? open(grid, spots[i]) && (grid[i] || rnd(S) < 0.8) : !grid[i]).slice(0, flat ? W : 3 + Math.floor(rnd(S) * 2));
      if (spot.length < 3 || line.some(i => grid[i] && (!flat || !spot.includes(i)))) continue;
      for (const i of spot) ok &&= put(grid, spots[i], pick(S, plan.kinds) + 1);
      hot = pick(S, spot); grid[hot] |= (flat ? across : along) === 1 ? ROW : COL;
    } else for (let n = !empty && rnd(S) < 0.7 ? 1 : 2; n > 0 && ok; n--) {
      const reach = cells.filter(i => open(grid, spots[i])), flat = rnd(S) < 0.6;
      let v = last && n === 1 ? LAST : pick(S, plan.kinds) + 1;
      if (use === 'lock' && n === 1) {   // two tiles next to one that stays, and stays locked until then
        const old = cells.filter(i => free(grid[i]) && !(grid[i] & HEAD) && grid[i] !== LAST);
        if (!old.length) { ok = false; break; }
        const i = pick(S, old), start = i - across * Math.floor(rnd(S) * 3);
        v = grid[i]; grid[i] |= LOCK;
        for (const j of flat ? [start, start + across, start + 2 * across].filter(j => j !== i) : [i, i]) ok &&= put(grid, spots[j], v);
        continue;
      }
      const at = reach.filter(i => !flat || (spots[i].x + 2 < plan.wide && [1, 2].every(k => open(grid, spots[i + k * across]))));
      if (!at.length) { ok = false; break; }
      const i = pick(S, at);
      for (const j of flat ? [i, i + across, i + 2 * across] : [i, i, i]) ok &&= put(grid, spots[j], v);
    }
    if (!ok) continue;
    const hits = hot === null ? matches(grid) : [hot];
    const all = PAIRS.filter(([a, b]) => (hits.includes(a) || hits.includes(b)) && free(grid[a]) && free(grid[b]) && grid[a] !== grid[b]);
    for (let k = 0; k < 6 && all.length; k++) {
      const m = pick(S, all), g = swapped(grid, ...m);
      if (matches(g).length) continue;
      const back = after(g, ...m, way);
      if (back && same(back, goal)) return g;
    }
  }
  return null;
}
// Does the twist matter? Without bolted blocks the board has to play differently, without the read head it must be unsolvable.
function matters(grid, plan, p, way) {
  const without = bits => { const g = grid.map(v => v & ~bits); clear(g, [], way); return matches(g).length ? -1 : odds(g, plan.swaps, way, new Map(), LIMIT); };
  return !(plan.stones && without(BLOCK) === p) && !(plan.head && without(HEAD));
}
// Board for a plan { swaps, kinds, wide, target, traps, dir, stones, locks, off, head }. target: wanted chance to win by luck,
// traps: fewest and most first swaps that are dead ends. The best of some boards is taken, and all of them are solved first.
// Only plain arithmetic, so every browser gets the same board.
const LIMIT = 6000, TRIES = 40;   // LIMIT: boards looked at per puzzle, TRIES: puzzles to choose from
export function generate(S, plan) {
  const { swaps, wide, target, traps = [0, N], dir, stones = 0, locks = 0, off, head } = plan, way = lanes({ dir });
  const miss = ({ p, dead }) => Math.max(p / target, target / p) + 0.3 * Math.max(0, traps[0] - dead, dead - traps[1]);
  let best;
  for (let n = 0; !best || (n < TRIES && miss(best) > 1.15); n++) {
    const blocks = [];
    for (let k = 0; k < stones; k++) blocks.push(way[((W - wide) >> 1) + Math.floor(rnd(S) * wide)][Math.floor(rnd(S) * 3)]);
    const spots = area(way, wide, blocks), headAt = head ? Math.floor(rnd(S) * swaps) : -1;
    let grid = new Uint8Array(N), todo = locks;
    for (const i of blocks) grid[i] = BLOCK;
    for (let k = 0; k < swaps && grid; k++) {
      const use = k === headAt ? 'head' : k && todo && rnd(S) < todo / (swaps - k) ? 'lock' : '';
      if (use === 'lock') todo--;
      grid = before(S, grid, plan, way, spots, use, off && !k);
    }
    if (!grid || (locks && !grid.some(v => v & LOCK))) continue;
    const seen = new Map();
    if (odds(grid, swaps - 1, way, seen, LIMIT)) continue;   // fewer swaps would do
    const found = { grid, ...rate(grid, swaps, way, seen, LIMIT) };
    if (found.p && seen.size <= LIMIT && (!best || miss(found) < miss(best)) && matters(grid, plan, found.p, way)) best = found;
  }
  return [...best.grid].map(tile);
}
