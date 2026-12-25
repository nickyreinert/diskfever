// Builds puzzles over all levels, proves each one by playing the solution in the real engine, prints the build times.
// Then the same for the puzzle book, with a difficulty table.
// Usage: node test/puzzle.js [puzzles per level] [highest level] [puzzles of the book]
import * as E from '../js/engine.js';
import { build, isPuzzle } from '../js/levels.js';
import { solve, measure } from '../js/puzzle.js';
import { make, plan, notes, isMaster, TWISTS } from '../js/book.js';
const PER = +process.argv[2] || 40, TOP = +process.argv[3] || 250, BOOK = +process.argv[4] || 200;
const cards = ['joy', 'joy', 'packer', 'boot', 'sound', 'turbo', 'fan', 'gfx', 'board'];   // must have no effect
const mid = (list, p) => list.sort((a, b) => a - b)[Math.floor((list.length - 1) * p)];
const luck = S => { for (let m; (m = E.moves(S)).length;) S = E.solveMove(S, ...m[Math.floor(Math.random() * m.length)]).S; return E.won(S); };
const all = [];
for (let n = 1; n <= TOP; n++) {
  if (!isPuzzle(n)) continue;
  const time = [], hint = [], tiles = [];
  let lucky = 0, swaps;
  for (let seed = 0; seed < PER; seed++) {
    const t = performance.now(), start = build(n, seed * 7919, cards);
    time.push(performance.now() - t);
    const fail = why => { throw Error(`Level ${n}, seed ${seed}: ${why}`); };
    if (JSON.stringify(build(n, seed * 7919, cards)) !== JSON.stringify(start)) fail('not the same board for the same seed');
    if (E.groups(start.grid).length || start.grid.some((c, i) => c && i < 56 && !start.grid[i + 8])) fail('match or gap at the start');
    swaps = start.puzzle.left; tiles.push(start.goals[0].need);
    let S = start;
    while (!E.won(S)) {
      const q = performance.now(), m = solve(S.grid, S.puzzle.left);
      hint.push(performance.now() - q);
      if (!m || !E.legal(S, ...m)) fail('no solution');
      const next = E.solveMove(S, ...m).S;
      if (E.undo(next) !== S || E.restart(next) !== start) fail('undo or restart broken');
      S = next;
    }
    if (S.grid.some(Boolean) || S.heat || S.moves !== swaps) fail('wrong end');
    for (let k = 0; k < 50; k++) lucky += luck(start);
  }
  all.push(...time);
  console.log(`Level ${String(n).padStart(3)}  ${swaps} swaps  ${mid(tiles, 0)}-${mid(tiles, 1)} tiles  random play wins ${(lucky / PER * 2).toFixed(1)} %  build ${mid(time, 0.5).toFixed(0)} ms, max ${mid(time, 1).toFixed(0)}  hint max ${mid(hint, 1).toFixed(0)} ms`);
}
console.log(`${all.length} puzzles, all solved. Build: median ${mid(all, 0.5).toFixed(0)} ms, 95 % under ${mid(all, 0.95).toFixed(0)}, max ${mid(all, 1).toFixed(0)}`);

// Puzzle book. The solver has its own copy of the rules, so the engine has to come to the same chance for a lucky win.
const chance = S => { if (E.won(S)) return 1; const m = E.moves(S); return m.reduce((sum, q) => sum + chance(E.solveMove(S, ...q).S), 0) / (m.length || 1); };
const time = [], rows = [];
let compared = 0;
for (let n = 1; n <= BOOK; n++) {
  const fail = why => { throw Error(`Puzzle ${n}: ${why}`); };
  const t = performance.now(), start = make(n), p = plan(n), has = f => start.grid.some(c => c && f(c));
  time.push(performance.now() - t);
  if (JSON.stringify(make(n)) !== JSON.stringify(start)) fail('not always the same board');
  if (E.groups(start.grid).length) fail('match at the start');
  const found = { stones: has(c => c.t === E.STONE), side: start.dir !== 'down', locks: has(c => c.lock), off: has(c => c.t === E.OFF), head: has(c => c.s) };
  for (const k in TWISTS) if (found[k] !== p.use.includes(k)) fail(`twist ${k} missing or not expected`);
  for (const k in TWISTS) if (TWISTS[k].from === n && (p.use.join() !== k || p.swaps > 2)) fail('a new twist must come alone and easy');
  const m = measure(start.grid, start.puzzle.left, start.dir);
  if (n <= 10 && (m.p < 0.2 || m.dead > 2)) fail('too hard for a beginner');
  if (m.first !== E.moves(start).length) fail('solver and engine see different swaps');
  if (p.swaps <= 4) { compared++; if (Math.abs(chance(start) - m.p) > 1e-9) fail(`solver ${m.p}, engine ${chance(start)}`); }
  let S = start;
  while (!E.won(S)) {
    const q = solve(S.grid, S.puzzle.left, S.dir);
    if (!q || !E.legal(S, ...q)) fail('no solution');
    S = E.solveMove(S, ...q).S;
  }
  if (S.grid.some(c => c && c.t !== E.STONE) || S.moves !== p.swaps || E.restart(S) !== start) fail('wrong end');
  rows.push({ n, p, m, tiles: start.goals[0].need });
}
for (const { n, p, m, tiles } of rows) if (n <= 11 || n % 10 < 2 || n % 10 === 5) console.log(`Puzzle ${String(n).padStart(3)}${isMaster(n) ? ' master' : '       '}  ${p.swaps} swaps  ${String(tiles).padStart(2)} tiles  random play wins ${(m.p * 100).toFixed(1).padStart(4)} %  dead first swaps ${m.dead} of ${m.first}  ${p.use.join(', ')}`);
console.log(`${BOOK} puzzles of the book, all solved, ${compared} compared swap by swap. Build: median ${mid(time, 0.5).toFixed(0)} ms, 95 % under ${mid(time, 0.95).toFixed(0)}, max ${mid(time, 1).toFixed(0)}`);
const seen = notes([{ solve: 1 }, { help: 2 }, { solve: 2 }, { skip: 3 }, { help: 4 }, { solve: 4 }, { solve: 4 }]);
if (seen.next !== 5 || [...seen.solved].join() !== '1,2,4' || [...seen.clean].join() !== '1,4') throw Error('Notes broken');
// Skipping only leads around in the ten that are open. The next ten open once all of them are solved.
const each = (k, from, to) => Array.from({ length: to - from + 1 }, (_, i) => ({ [k]: from + i })), where = log => { const { last, next } = notes(log); return `${last}/${next}`; };
for (const [log, want] of [[[], '10/1'], [each('skip', 1, 10), '10/1'], [[...each('solve', 1, 2), ...each('skip', 3, 10)], '10/3'], [each('solve', 1, 9), '10/10'], [each('solve', 1, 10), '20/11'], [[...each('solve', 1, 9), ...each('solve', 11, 25)], '10/10'], [each('solve', 1, 25), '30/26']]) if (where(log) !== want) throw Error(`Book: ${where(log)} instead of ${want}`);
const open = notes([...each('solve', 1, 2), { solve: 5 }]);
if ([3, 4, 10, 2, 11].map(open.after).join() !== '4,6,3,3,3' || notes(each('solve', 1, 9)).after(10) !== undefined || notes(each('solve', 1, 10)).after(10) !== 11) throw Error('Skipping leads to the wrong puzzle');
