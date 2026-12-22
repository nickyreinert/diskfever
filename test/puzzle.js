// Builds puzzles over all levels, proves each one by playing the solution in the real engine, prints the build times.
// Usage: node test/puzzle.js [puzzles per level] [highest level]
import * as E from '../js/engine.js';
import { build, isPuzzle } from '../js/levels.js';
import { solve } from '../js/puzzle.js';
const PER = +process.argv[2] || 40, TOP = +process.argv[3] || 250;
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
