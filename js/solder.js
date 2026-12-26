// Mini-game: Solder. Lay board pieces so that a trace leads from the power source below the board to the lamp above it.
// Game: { k, w, h, from, to, block, parts, log }. from, to: columns of the source and the lamp. block: cells with a capacitor on them.
// parts: { cells: [[x, y], ...] along the trace, ends: [side, side] } where the trace leaves the first and the last cell (0 up, 1 right, 2 down, 3 left).
// log: [part, turns, cell of its top left corner] solders a part on, or moves it there if it is on already, [part] takes it off. The board follows from parts and log.
const STEP = [[0, -1], [1, 0], [0, 1], [-1, 0]];
export function shape(part, r) {   // the part after r quarter turns
  let cells = part.cells;
  for (let k = 0; k < r; k++) cells = cells.map(([x, y]) => [-y, x]);
  const a = Math.min(...cells.map(c => c[0])), b = Math.min(...cells.map(c => c[1]));
  return { cells: cells.map(([x, y]) => [x - a, y - b]), ends: part.ends.map(d => (d + r) % 4) };
}
export const placed = m => m.log.reduce((on, [p, r, at]) => { if (r === undefined) on.delete(p); else on.set(p, { r, at }); return on; }, new Map());
export const layout = (m, but) => {   // the part on each cell, -1 for none. but: leave this part out
  const grid = Array(m.w * m.h).fill(-1);
  for (const [p, { r, at }] of placed(m)) if (p !== but) for (const i of spots(m, p, r, at)) grid[i] = p;
  return grid;
};
export const spots = (m, p, r, at) => shape(m.parts[p], r).cells.map(([x, y]) => at % m.w + x < m.w && Math.floor(at / m.w) + y < m.h ? at + y * m.w + x : -1);
const free = (m, grid, list) => list.every(i => i >= 0 && grid[i] < 0 && !m.block.includes(i));
const next = (m, i, side) => { const x = i % m.w + STEP[side][0], y = Math.floor(i / m.w) + STEP[side][1]; return x >= 0 && y >= 0 && x < m.w && y < m.h ? x + y * m.w : -1; };
const start = m => (m.h - 1) * m.w + m.from;

export function trace(m) {   // { parts: those under power, done }
  const grid = layout(m), on = placed(m), live = [];
  let i = start(m), side = 2;
  while (i >= 0 && grid[i] >= 0 && !live.includes(grid[i])) {
    const p = grid[i], { r, at } = on.get(p), q = shape(m.parts[p], r), list = spots(m, p, r, at);
    const e = [0, 1].find(k => list.at(-k) === i && q.ends[k] === side);
    if (e === undefined) break;
    live.push(p);
    const last = list.at(e - 1), out = q.ends[1 - e];
    if (out === 0 && last === m.to) return { parts: live, done: true };
    i = next(m, last, out); side = (out + 2) % 4;
  }
  return { parts: live, done: false };
}
export const left = m => trace(m).done ? 0 : 1;

export function play(m, move) {   // null: not allowed
  const [p, r, at] = move, on = placed(m);
  if (r === undefined ? !on.has(p) : !free(m, layout(m, p), spots(m, p, r, at))) return null;
  return { ...m, log: [...m.log, move] };
}
// The move that puts part p, turned r times, over cell i: its middle if that fits, else one of its ends. Null if it does not fit.
export function fit(m, p, r, i) {
  const { cells } = shape(m.parts[p], r), grid = layout(m);
  for (const [x, y] of [cells[cells.length >> 1], cells[0], cells.at(-1)]) {
    const a = i % m.w - x, b = Math.floor(i / m.w) - y, at = b * m.w + a;
    if (a >= 0 && b >= 0 && free(m, grid, spots(m, p, r, at))) return [p, r, at];
  }
  return null;
}
// The move that turns a part on the board by one quarter, or by two or three where one does not fit. It turns around cell i, or around another of its cells. Null: no room.
export function turnOn(m, p, i) {
  const { r, at } = placed(m).get(p), now = spots(m, p, r, at), grid = layout(m, p);
  for (const k of [1, 2, 3]) for (const pin of [i, ...now]) {
    const [x, y] = shape(m.parts[p], (r + k) % 4).cells[now.indexOf(pin)], a = pin % m.w - x, b = Math.floor(pin / m.w) - y, to = b * m.w + a;
    if (a >= 0 && b >= 0 && free(m, grid, spots(m, p, (r + k) % 4, to))) return [p, (r + k) % 4, to];
  }
  return null;
}
// The move that puts part p down next to x, y: its top left corner, in cells. Null if nothing within reach is free.
export function land(m, p, r, x, y) {
  const grid = layout(m, p), near = [];
  for (let b = 0; b < m.h; b++) for (let a = 0; a < m.w; a++) near.push([Math.hypot(a - x, b - y), b * m.w + a]);
  const to = near.sort((a, b) => a[0] - b[0]).find(([far, at]) => far < 0.8 && free(m, grid, spots(m, p, r, at)));
  return to ? [p, r, to[1]] : null;
}
// Moves that still connect the lamp, given what is soldered on, with no more than most new parts. Null if there is no way.
export function solve(m, most = Infinity) {
  const grid = layout(m), on = placed(m), path = [], used = new Set(on.keys());
  return (function go(i, side) {
    if (i < 0) return false;
    const here = grid[i] >= 0 ? [grid[i]] : m.parts.map((_, p) => p).filter(p => !used.has(p));
    for (const p of here) {
      const laid = grid[i] >= 0 && on.get(p);
      if (!laid && path.length >= most) return false;
      for (const r of laid ? [laid.r] : [0, 1, 2, 3]) {
        const q = shape(m.parts[p], r);
        for (const e of [0, 1]) {
          if (q.ends[e] !== side) continue;
          const [x, y] = q.cells.at(-e), a = i % m.w - x, b = Math.floor(i / m.w) - y, at = laid ? laid.at : b * m.w + a;
          if (!laid && (a < 0 || b < 0)) continue;
          const list = spots(m, p, r, at);
          if (laid ? list.at(-e) !== i : !free(m, grid, list)) continue;
          if (!laid) { for (const c of list) grid[c] = p; used.add(p); path.push([p, r, at]); }
          const last = list.at(e - 1), out = q.ends[1 - e];
          if ((out === 0 && last === m.to) || (!(laid && grid[next(m, last, out)] === p) && go(next(m, last, out), (out + 2) % 4))) return true;
          if (!laid) { for (const c of list) grid[c] = -1; used.delete(p); path.pop(); }
        }
      }
    }
    return false;
  })(start(m), 2) ? path : null;
}
export const hint = m => solve(m)?.[0];

// Walks a random trace first, cuts it into parts and only then places the capacitors, so there is always a way.
// Shortcuts with fewer parts get a capacitor too; a trace that has one which cannot be blocked is thrown away.
const PLAN = [{ w: 4, h: 4, len: 6, block: 3, spare: 0 }, { w: 4, h: 5, len: 8, block: 4, spare: 0 }, { w: 5, h: 5, len: 11, block: 5, spare: 1 }, { w: 5, h: 6, len: 12, block: 6, spare: 1 }, { w: 6, h: 6, len: 14, block: 8, spare: 2 }];
export const sizes = PLAN.map(q => `${q.w} × ${q.h}`);   // by step
export function make(rand, step) {
  for (;;) {
    const m = deal(rand, PLAN[Math.min(step, PLAN.length - 1)]);
    if (m) return m;
  }
}
function deal(rand, { w, h, len, block, spare }) {
  const any = n => Math.floor(rand() * n), mix = list => { for (let k = list.length - 1; k > 0; k--) { const j = any(k + 1); [list[k], list[j]] = [list[j], list[k]]; } return list; };
  const m = { k: 'bonus', w, h, from: 0, to: 0, block: [], parts: [], log: [] };
  let way = null;
  while (!way) {
    m.from = any(w); m.to = any(w);
    const path = [start(m)];
    let budget = 400;
    way = (function go(i) {
      if (path.length === len) return i === m.to;
      for (const side of mix([0, 1, 2, 3])) {
        const n = next(m, i, side);
        if (n < 0 || path.includes(n) || budget-- < 0) continue;
        path.push(n);
        if (go(n)) return true;
        path.pop();
      }
      return false;
    })(path[0]) ? path : null;
  }
  const side = (a, b) => STEP.findIndex(([x, y]) => x === b % w - a % w && y === Math.floor(b / w) - Math.floor(a / w));
  const part = (cells, ends) => shape({ cells: cells.map(i => [i % w, Math.floor(i / w)]), ends }, any(4));
  for (let k = 0, size; k < len; k += size) {
    const rest = len - k;
    size = rest <= 3 ? rest : rest === 4 ? 2 : 2 + any(2);
    const cells = way.slice(k, k + size);
    m.parts.push(part(cells, [k ? side(cells[0], way[k - 1]) : 2, k + size < len ? side(cells.at(-1), way[k + size]) : 0]));
  }
  for (let k = 0; k < spare; k++) {   // parts that are not needed
    const turn = any(2);
    m.parts.push(part(turn ? [0, 1, w + 1] : [0, 1, 2], [3, turn ? 2 : 1]));
  }
  const needed = m.parts.length - spare;
  mix(m.parts);
  m.block = mix(Array.from({ length: w * h }, (_, i) => i).filter(i => !way.includes(i))).slice(0, block);
  for (let short; (short = solve(m, needed - 1));) {
    const open = short.flatMap(([p, r, at]) => spots(m, p, r, at)).filter(i => !way.includes(i));
    if (!open.length) return null;
    m.block.push(open[any(open.length)]);
  }
  m.block.sort((a, b) => a - b);
  return m;
}
