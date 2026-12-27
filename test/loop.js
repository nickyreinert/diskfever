// Checks the endless loop and the compiler. Usage: node test/loop.js
import * as E from '../js/engine.js';
import { build } from '../js/levels.js';
import { card } from '../js/cards.js';
import { toCode, fromCode } from '../js/progress.js';
import { rewind, onTape } from '../js/rewind.js';
import assert from 'node:assert';

const LEVELS = [12, 25, E.FROM.depth, 55, 63, 81];   // from above, the side and behind
const pairs = [...Array(E.N).keys()].flatMap(i => [i + 1, i + E.W].filter(j => j < E.N && E.adjacent(i, j)).map(j => [i, j]));
const loops = S => S.grid.filter(c => c?.s === 'loop').length;

// A swap needs a match, whether a loop is part of it or not. A loop in the match starts, one that is only moved stays.
for (const n of LEVELS) {
  let rounds = 0, started = 0, moved = 0;
  for (let seed = 0; seed < 120; seed++) {
    const S = build(n, seed, []), at = S.grid.findIndex((c, i) => i > 20 && E.plain(c) && S.types.includes(c.t)), T = E.clone(S);
    T.grid[at].s = 'loop';
    for (const [a, b] of pairs.filter(p => p.includes(at))) {
      assert.equal(E.legal(T, a, b), E.legal(S, a, b), `level ${n}: the loop makes no swap legal`);
      if (!E.legal(T, a, b) || [T.grid[a], T.grid[b]].some(c => c.s && c.s !== 'loop' || [E.MAGNET, E.CD].includes(c.t))) continue;
      const { steps } = E.move(T, a, b), swap = steps.find(q => q.k === 'swap').S, inside = E.groups(swap.grid).some(g => g.cells.some(i => swap.grid[i].s === 'loop')), first = steps.find(q => q.k === 'clear');
      if (inside) { started++; assert.equal(first.S.loop, E.LOOP); rounds += Math.min(E.LOOP, steps.filter(q => q.k === 'loop').length); }
      else if (!first.gone.some(g => swap.grid[g.i].s === 'loop')) { moved++; assert.equal(loops(first.S), 1); }
    }
  }
  assert(started > 5 && moved > 5 && rounds / started > 2.2, `level ${n}: ${rounds} rounds in ${started} loops`);
}
// With another special tile only that one goes off, and it takes the loop with it.
{
  const S = build(12, 3, []), a = 27, b = 28;
  S.grid[a] = { ...S.grid[a], s: 'loop' }; S.grid[b] = { ...S.grid[b], s: 'bomb' };
  assert.equal(E.move(S, a, b).steps.find(q => q.k === 'clear').S.loop, E.LOOP);
}
// A long chain leaves the loop where it ended.
{
  let made = 0;
  for (let seed = 0; made < 10; seed++) {
    const S = build(12, seed, []);
    for (const m of E.moves(S)) {
      const { steps } = E.move(S, ...m), q = steps.find(s => s.k === 'armed');
      if (!q) continue;
      made++;
      assert(q.chain >= E.LOOP_CHAIN && q.S.grid[q.i].s === 'loop');
      const end = steps.slice(0, steps.indexOf(q)).findLast(s => s.k === 'clear').gone.map(g => g.i);
      assert(end.includes(q.i) || !end.some(i => E.plain(q.S.grid[i]) && q.S.types.includes(q.S.grid[i].t)));
    }
  }
}
// Only what the match builds by itself counts: no step before the last one that counts cleared more than its lines. Boards from before that rule go on as they did.
let before = 0, now = 0;
for (const n of [12, 63, 86]) {
  for (let seed = 0; seed < 150; seed++) {
    const S = build(n, seed, []), { unaided, ...old } = S;
    for (const m of E.moves(S)) {
      const { steps } = E.move(S, ...m), armed = steps.find(q => q.k === 'armed'), was = E.move(old, ...m).steps.find(q => q.k === 'armed');
      if (was) { before++; assert.equal(was.chain, steps.filter(q => q.k === 'clear' && !q.S.loop).length); }
      if (!armed) continue;
      now++;
      assert(was && armed.chain <= was.chain);
      const clears = steps.filter(q => q.k === 'clear').slice(0, E.LOOP_CHAIN - 1);
      assert(clears.every(q => !q.blasts.length), `level ${n}: a blast helped`);
    }
  }
}
assert(before > now && now > 0, `${now} zip bombs, ${before} before`);
// Compiler: price, limits, and the kind really stays away
const tool = E.COMPILER, armed = { ...tool, aim: false }, ranks = n => Array(n).fill('compiler');
assert(!E.canUse({ ...build(25, 1, []), energy: 20 }, armed));
for (const n of [...LEVELS, 70, 74, 76, 94, E.FROM.finale]) for (let seed = 0; seed < 8; seed++) {
  let S = { ...build(n, seed, ranks(2)), energy: E.MAX_ENERGY };
  const wanted = S.goals.filter(g => g.k === 'collect').map(g => g.t), kinds = S.types.length, costs = [];
  for (let k; (k = E.spare(S)[0]) !== undefined;) {
    S.energy = E.MAX_ENERGY; S.goals = S.goals.map(g => g.k === 'collect' ? { ...g, have: 0 } : g);
    const i = S.grid.findIndex(c => c.t === k), before = S;
    if (i < 0) break;
    costs.push(E.toolCost(S, tool));
    S = E.use(S, tool, i).S;
    assert.equal(before.types.length - S.types.length, 1);
    assert.equal(S.moves, before.moves);
    assert(!S.types.includes(k) && ![...S.grid, ...(S.back || [])].some(c => c.t === k) && S.boss?.weak !== k, `level ${n}: kind ${k} is gone`);
    for (let m = 0; m < 5 && !E.won(S); m++) { S = E.move({ ...S, heat: 0 }, ...E.moves(S)[0]).S; assert(!S.grid.some(c => c.t === k), `level ${n}: kind ${k} came back`); }
    assert.equal(new Set(S.grid.map(c => c.id)).size, E.N);
    assert(!E.groups(S.grid).length && !S.grid.some(c => c.s === 'loop'));
  }
  assert(wanted.every(t => S.types.includes(t)) && S.types.length >= E.FEW_KINDS && kinds - S.types.length <= 2);
  assert.deepEqual(costs, [10, 15].slice(0, costs.length));
}
{   // rewind brings the kind back together with the move before
  const S = { ...build(60, 3, ranks(1)), energy: 20 }, moved = onTape(S, E.move(S, ...E.moves(S)[0]).S), T = { ...moved, energy: 20 }, k = E.spare(T).find(t => T.grid.some(c => c.t === t));
  const used = onTape(T, E.use(T, tool, T.grid.findIndex(c => c.t === k)).S), back = rewind(used).S;
  assert(!used.types.includes(k) && back.types.includes(k) && E.compiles(back) === 1);
}
assert.match(card('compiler').text(2), /10, then 15 energy/);
const save = { game: { seed: 7, log: [{ win: 1 }, { met: 'loop' }, { met: 'compiler' }], run: null }, best: { level: 2, score: 5 }, awards: [] };
assert.deepEqual(fromCode(toCode(save)), save);
console.log('Endless loop and compiler ok');
