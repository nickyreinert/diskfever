// 0days: where they are, that only a match of the player's own finds them, and that nothing else happens to the level. Usage: node test/secrets.js
import assert from 'node:assert/strict';
import * as E from '../js/engine.js';
import { build, isBonus, isBoss } from '../js/levels.js';
import { ZERODAYS, PICTURES, RETIRED, zerodayAt } from '../js/secrets.js';
import { AWARDS, HIDDEN, earned } from '../js/awards.js';
import { FORK_FROM, stepAt } from '../js/map.js';
import { derive, toCode, fromCode } from '../js/progress.js';
import { program } from '../js/ai.js';
import { startMax } from '../js/replay.js';

const { N, W } = E, at = (S, ...cells) => ({ ...S, zero: { id: 'ping', cells, open: [] } }), zero = q => q.steps.filter(s => s.k === 'zero');
assert.equal(new Set([...AWARDS, ...HIDDEN].concat(RETIRED).map(a => a.id).concat(PICTURES)).size, AWARDS.length + ZERODAYS.length + RETIRED.length + PICTURES.length);
for (const s of ZERODAYS) {
  assert(!isBonus(s.level) && !isBoss(s.level) && s.art.every(r => r.length === s.art[0].length), s.id);
  for (let seed = 1; seed <= 60; seed++) for (const node of s.level >= FORK_FROM ? stepAt(seed, s.level).nodes.filter(q => q.kind !== 'bonus') : [undefined]) {
    const S = build(s.level, seed, [], [], node), { id, cells, open } = S.zero;
    assert(id === s.id && cells.length === s.cells && !open.length && !E.groups(S.grid).length && E.moves(S).length, s.id);
    assert(cells.every(i => typeof S.grid[i].t === 'number' && !E.blocked(S, i)) && new Set(cells.map(i => i % W)).size === s.cells && new Set(cells.map(i => i / W | 0)).size === s.cells);
    assert(!E.moves(S).some(m => zero(E.move(S, ...m)).length), 'not found by the first move');
  }
}
for (let n = 1; n < 160; n++) if (!zerodayAt(n)) assert(!build(n, 3, []).zero);
assert(new Set(ZERODAYS.map(s => s.hint)).size === ZERODAYS.length && ZERODAYS.every(s => !s.hint.includes(`level ${s.level}`)), 'every 0day has a hint of its own that does not name the level');

// Found exactly by the tiles of the player's own match: not by the chain after it, not by a blast, a tool or the AGI
let own = 0, later = 0, blasts = 0;
for (let seed = 1; seed <= 40; seed++) {
  const S = { ...build(31, seed, []), heatStep: 0 };
  for (const m of E.moves(S).slice(0, 4)) {
    const { steps } = E.move(S, ...m), line = E.groups(steps[0].S.grid).flatMap(g => g.cells), [first, ...chain] = steps.filter(q => q.k === 'clear').map(q => q.gone.map(g => g.i)), rest = chain.flat().find(i => !line.includes(i)), blown = first.find(i => !line.includes(i));
    const q = E.move(at(S, line[0]), ...m), [step] = zero(q);
    assert(zero(q).length === 1 && step.id === 'ping' && step.cells.join() === `${line[0]}` && q.steps.indexOf(step) === 1 && q.S.zero.open.length === 1); own++;
    assert.deepEqual(q.S.grid, E.move(S, ...m).S.grid, 'the level goes on as without it');
    assert.deepEqual(HIDDEN.filter(a => a.test(q)).map(a => a.id), ['ping']);
    if (rest !== undefined) { assert(!zero(E.move(at(S, rest), ...m)).length); later++; }
    if (blown !== undefined) { assert(!zero(E.move(at(S, blown), ...m)).length); blasts++; }
  }
  const all = at(S, ...Array(N).keys());
  for (const id of ['chain', 'clean']) assert(!zero(program({ ...all, level: 96, code: 99 }, id)).length, 'a program finds nothing');
  assert(!zero(E.use({ ...all, energy: 20 }, E.TOOLS[0], S.grid.findIndex(E.plain))).length);
}
for (let seed = 1; seed <= 200; seed++) { const S = build(28, seed, []); S.grid[27].s = 'bomb'; for (const m of E.moves(S).filter(m => m.includes(27))) { const line = E.groups(E.move(S, ...m).steps[0].S.grid).flatMap(g => g.cells), far = [18, 19, 20, 26, 27, 28, 34, 35, 36].find(i => !line.includes(i)); assert(!zero(E.move(at(S, far), ...m)).length); blasts++; } }
assert(own > 100 && later > 20 && blasts > 100);
// Several: one after the other, and only the last one counts
{
  const S = { ...build(31, 4, []), heatStep: 0 }, m = E.moves(S)[0], hit = E.groups(E.move(S, ...m).steps[0].S.grid)[0].cells[0], miss = (hit + 4) % N;
  const q = E.move(at(S, hit, miss), ...m), T = q.S, next = E.moves(T)[0], other = E.groups(E.move(T, ...next).steps[0].S.grid)[0].cells[0];
  assert(!('id' in zero(q)[0]) && !HIDDEN.some(a => a.test(q)));
  const end = E.move({ ...T, zero: { ...T.zero, cells: [hit, other === hit ? E.groups(E.move(T, ...next).steps[0].S.grid)[0].cells[1] : other] } }, ...next);
  assert(zero(end)[0].id === 'ping' && end.S.zero.open.length === 2);
}
// Not in virtual reality. Saves with the pictures from before stay good, but the pictures do not count
{
  const log = Array.from({ length: 8 }, () => ({ win: 1 })), game = { seed: 1, log, last: build(8, 1, []) };
  startMax(game); assert(game.last.zero && !game.replay.run.zero);
  const save = { game: { seed: 7, log: [{ win: 1 }], run: null }, best: { level: 2, score: 5 }, awards: ['spark', 'pi', 'ping'] };
  assert.deepEqual(fromCode(toCode(save)), save);
  assert.equal(fromCode(toCode({ ...save, awards: ['nope'] })), null);
  assert(fromCode(toCode({ ...save, awards: ['race'] })) && !earned(HIDDEN, ['race']) && !zerodayAt(71), 'a retired one stays, but does not count');
  assert(fromCode(toCode({ ...save, game: { ...save.game, log: [...save.game.log, { met: 'zero' }] } })), 'the gift is remembered in a save code');
}
assert.deepEqual([earned(AWARDS, ['spark', 'pi', 'ping']), earned(HIDDEN, ['spark', 'pi', 'ping']), derive([]).level], [1, 1, 1]);
console.log(`0days: ${ZERODAYS.map(s => `${s.level} ${s.id}${s.cells > 1 ? ` ×${s.cells}` : ''}`).join(', ')}: ok`);
