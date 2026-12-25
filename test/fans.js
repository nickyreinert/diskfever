// A swap that lines up fans always cools by all of its fans, however hot the level is. Usage: node test/fans.js
import * as E from '../js/engine.js';
import { build, isBonus } from '../js/levels.js';
import { CARDS } from '../js/cards.js';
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
{   // The three cooling cards: every rank helps, and the later ones add less than the first. Heat stays a whole number
  const ranks = (id, value) => Array.from({ length: (CARDS.find(c => c.id === id).max || 8) + 1 }, (_, n) => value(Array(n).fill(id)));
  const total = (cards, wanted) => { let sum = 0; for (let seed = 0; seed < 12; seed++) for (const moves of [0, 1]) { const S = { ...build(E.FROM.workshop - 1, seed, [], []), cards, moves, heat: 500 }; for (const m of E.moves(S)) { const r = E.move(S, ...m); assert(Number.isInteger(r.S.heat), `${cards}: ${r.S.heat}`); if (wanted(S, m, r)) sum -= r.S.heat; } } return sum; };
  const lines = kind => (S, m, r) => E.groups(r.steps.find(q => q.k === 'swap').S.grid).some(g => g.t === kind);
  for (const [id, wanted] of [['sink', () => true], ['fan', lines(E.FAN)], ['cache', lines(E.CHIP)]]) {
    const cool = ranks(id, cards => total(cards, wanted)), more = cool.slice(1).map((v, i) => v - cool[i]);
    assert(more.every(v => v > 0) && Math.max(...more.slice(2)) < more[0], `${id}: ${more}`);
  }
}
console.log(`${checked} swaps that line up fans: all cool`);
