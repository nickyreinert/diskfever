// Act two: power cuts, hot swaps, the CPUs that mine, and where the server lies on the map. Usage: node test/server.js
import assert from 'node:assert/strict';
import * as E from '../js/engine.js';
import { build, areaOf, span, isEntry, isBoss, isBonus, sectorName } from '../js/levels.js';
import { derive, fallBack } from '../js/progress.js';
import { mining, CPU, TYPICAL, STAGES, assemble, nextStage } from '../js/workshop.js';
import { plan, position, stepAt } from '../js/map.js';

const { SERVER, FROM, N, W } = E, wins = (n, code) => Array.from({ length: n }, () => ({ win: 10, code }));
const levels = Array.from({ length: 15 }, (_, i) => SERVER.first + i);
assert.deepEqual([SERVER.first, SERVER.last, span(SERVER.area), span(10)], [101, 115, [101, 115], [91, 100]]);
for (let n = 1; n <= SERVER.last; n++) { const [a, b] = span(areaOf(n)); assert(a <= n && n <= b && stepAt(3, n).n === n && isEntry(n) === (n === a), `level ${n}`); }
assert(isBoss(SERVER.last) && !isBonus(SERVER.last) && sectorName(SERVER.area) === 'The server' && plan(5, SERVER.area).steps.every(s => s.nodes.length === 1));
// Saves from before act two hold choices that are gone now
assert.deepEqual(position(7, [...wins(104, 0), { node: 1 }, { side: 5 }, { leg: 4 }]).open, [0]);

// The rules come where they should, and every level of the act is different
const has = k => levels.filter(n => k(build(n, 4, [], [], stepAt(4, n).nodes[0])));
assert.deepEqual([has(S => S.lit), has(S => S.bay !== undefined)], [[102, 111, 114], [104, 109, 112, 114, 115]]);
assert.deepEqual(has(S => S.quant), [108, 112]);
let swapped = 0;
for (const n of levels.filter(n => !isBonus(n))) for (let seed = 0; seed < 12; seed++) {
  let S = { ...build(n, seed, []), heatStep: 0 };
  if (S.lit) assert(E.seen(S).length, 'there is a move in the light');
  for (let k = 0; k < 9 && !E.won(S); k++) {
    const [a, b] = E.moves(S)[k % E.moves(S).length], old = S, { S: next, steps } = E.move({ ...S, heat: 0 }, a, b), at = steps.findIndex(q => q.k === 'bay');
    assert.deepEqual(old.lit, S.lit);
    S = next;
    if (S.lit) assert([a, b, ...steps.filter(q => q.k === 'clear').flatMap(q => q.gone.map(g => g.i))].every(i => E.bright(S, i)), 'a move lights its surroundings');
    if (S.lit && k > 2) assert(S.lit.some((_, i) => !E.bright(S, i)) || S.lit.every(v => v > S.moves - E.GLOW), 'and what lies further off goes dark again');
    if (old.bay === undefined || E.won(S)) continue;
    assert.equal(at >= 0, S.moves % E.BAY === 0, `level ${n}`);
    if (at < 0) { assert.equal(S.bay, old.bay); continue; }
    const before = steps[at - 1].S.grid, after = steps[at].S.grid;
    before.forEach((c, i) => assert.equal(after[i].id !== c.id, Math.floor(i / W) === old.bay && typeof c.t === 'number', 'only the tiles of the marked row are new'));
    assert(S.bay !== old.bay && new Set(S.grid.map(c => c.id)).size === N && !E.groups(S.grid, S.quant).length && E.moves(S).length);
    swapped++;
  }
}
assert(swapped > 60);

// Entanglement: a line jumps over a marked field, whatever lies there, and that tile stays
{
  const g = (...row) => E.groups([...row, ...Array(N - W).fill('-')].map(t => ({ t })), [3]).map(q => [q.t, q.cells.join(''), q.long]);
  assert.deepEqual(g(0, 1, 1, 0, 1, 0, 2, 0), [[1, '124', 3]]);
  assert.deepEqual(g(0, 1, 1, 'v', 1, 1, 2, 0), [[1, '1245', 4]], 'over a scanner, too');
  assert.deepEqual(g(1, 1, 1, 0, 1, 0, 2, 0), [[1, '0124', 4]], 'three without the field, four with it');
  assert.deepEqual(g(0, 2, 1, 0, 1, 0, 2, 0), [], 'two are not enough');
  assert.deepEqual(g(1, 1, 0, 1, 0, 1, 2, 0), [], 'only right next to the field');
  assert.deepEqual(g(0, 1, 1, 1, 1, 0, 2, 0), [[1, '1234', 4]], 'the same kind on the field: an ordinary line');
  assert.deepEqual(g(0, 1, E.JOKER, 0, 1, 0, 2, 0), [[1, '124', 3]]);
  let used = 0;
  for (let seed = 0; seed < 30; seed++) {
    const S = build(FROM.quant, seed, []), { quant } = S;
    assert(quant.length === E.QUANT && new Set(quant.map(i => i % W)).size === E.QUANT && new Set(quant.map(i => i / W | 0)).size === E.QUANT && !E.groups(S.grid, quant).length && E.moves(S).length);
    for (const m of E.moves(S).filter(m => !E.legal({ ...S, quant: undefined }, ...m))) {
      const { steps, S: next } = E.move(S, ...m), swap = steps.find(q => q.k === 'swap').S, gone = steps.find(q => q.k === 'clear').gone.map(q => q.i);
      assert(E.groups(swap.grid, quant).every(q => q.cells.every(i => gone.includes(i))) && quant.some(i => !gone.includes(i)) && next.quant === quant); used++;
    }
  }
  assert(used > 30);
}

// Every CPU mines with every win after it was taken over
assert.deepEqual([100, 101, 102, 115, 116, 500].map(mining), [0, 0, CPU, 14 * CPU, 15 * CPU, 15 * CPU]);
assert.equal(derive(wins(115, 0)).mined, 105 * CPU);
{
  const log = [...wins(112, 5), { crash: 1 }];
  assert.equal(derive(fallBack([...log, { crash: 1 }, { crash: 1 }])).mined, derive(log).mined, 'nothing is lost on the way back to the save point');
}
// The later versions of the AGI wait for the act, and an average player has all of them by the end of it
const first = STAGES.filter(q => !q[0].act).map(q => ({ build: q[0].id })), rich = [...wins(99, 50), ...first];
assert.deepEqual([nextStage(derive(rich).built, 100), assemble(rich)], [undefined, []]);
rich.push({ win: 1 });
assert.equal(assemble(rich)[0], 'mind2');
const cost = STAGES.filter(q => q[0].act).reduce((a, q) => a + q[0].cost, 0);
assert(cost <= 15 * 29 + 105 * CPU + 250, `${cost} coins`);

// Both acts end with a scene, once
assert.deepEqual([99, 100, 101, 114, 115, 116].map(n => derive(wins(n, 0)).ending), [false, true, false, false, true, false]);
assert(TYPICAL > 0 && FROM.dark < FROM.bay);
console.log(`Act two: ${swapped} hot swaps, power cuts, CPUs and the map of the server: ok`);
