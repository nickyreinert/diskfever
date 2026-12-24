// A swap that lines up fans always cools by all of its fans, however hot the level is. Usage: node test/fans.js
import * as E from '../js/engine.js';
import { build, isBonus } from '../js/levels.js';
import assert from 'node:assert';

let checked = 0;
for (let n = E.FROM.heat; n <= E.FROM.finale; n++) if (!isBonus(n)) for (let seed = 0; seed < 6; seed++) for (const tilt of [-1, 0, 1]) {
  const S = { ...build(n, seed, [], [], { seed, tilt }), heat: 90 };
  for (const m of E.moves(S).filter(m => !m.some(i => S.grid[i].s || [E.MAGNET, E.CD].includes(S.grid[i].t)))) {   // special tiles go off first
    const { steps } = E.move(S, ...m), swap = steps.find(q => q.k === 'swap').S, fans = E.groups(swap.grid).filter(g => g.t === E.FAN), first = steps.find(q => q.k === 'clear');
    if (!fans.length) { assert.equal(swap.heat, 90 + E.heatPerMove(S), `level ${n}: other moves still heat`); continue; }
    checked++;
    assert.equal(swap.heat, 90, `level ${n}: lining up fans adds no heat`);
    const open = fans.flatMap(g => g.cells).filter(i => swap.grid[i].t === E.FAN && !swap.grid[i].lock).length;
    assert(first.S.heat <= 90 - 3 * open, `level ${n}: ${open} fans, heat ${first.S.heat}`);
  }
}
assert(checked > 1000);
console.log(`${checked} swaps that line up fans: all cool`);
