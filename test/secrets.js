// Secret pictures: where they are, that one move finishes them, and that nothing else happens to the level. Usage: node test/secrets.js
import assert from 'node:assert/strict';
import * as E from '../js/engine.js';
import { build, isBonus, isBoss } from '../js/levels.js';
import { SECRETS, begun, done, shows, secretAt } from '../js/secrets.js';
import { AWARDS, HIDDEN, earned } from '../js/awards.js';
import { FORK_FROM, stepAt } from '../js/map.js';
import { derive } from '../js/progress.js';

assert.equal(new Set([...AWARDS, ...HIDDEN].map(a => a.id)).size, AWARDS.length + SECRETS.length);
const pixels = S => S.grid.flatMap((c, i) => c?.t === E.PIXEL ? [i] : []);
for (const s of SECRETS) {
  const flat = s.art.join('');
  assert(!isBonus(s.level) && !isBoss(s.level) && flat.split('*').length === 2 && flat.split('o').length === 2 && s.art.every(r => r.length === s.art[0].length), s.id);
  let there = 0, all = 0;
  for (let seed = 1; seed <= 60; seed++) for (const node of s.level >= FORK_FROM ? stepAt(seed, s.level).nodes.filter(q => q.kind !== 'bonus') : [undefined]) {
    const S = build(s.level, seed, [], [], node), cells = pixels(S);
    all++;
    if (!S.secret) { assert(!cells.length); continue; }
    there++;
    assert(cells.length === begun(s).length && !E.groups(S.grid).length && !shows(s.id, cells.map(i => [i % 8, i >> 3])), s.id);
    const end = E.moves(S).filter(m => E.move(S, ...m).steps.some(q => q.k === 'secret'));
    assert(end.length >= 1 && E.moves(S).length > end.length, `${s.id}: one move finishes it, and there are others`);
    const { S: T, steps } = E.move(S, ...end[0]), q = steps.find(q => q.k === 'secret');
    assert(q.id === s.id && q.cells.length === done(s).length && !pixels(T).length && T.moves === 1);
    assert.deepEqual(HIDDEN.filter(a => a.test({ steps })).map(a => a.id), [s.id]);
  }
  assert(there >= all * 0.9, `${s.id}: on ${there} of ${all} boards`);
}
for (let n = 1; n < 130; n++) if (!secretAt(n)) assert(!build(n, 3, []).secret && !pixels(build(n, 3, [])).length);
// The picture may move as a whole, but not change
assert(new Set(SECRETS.map(s => s.hint)).size === SECRETS.length && SECRETS.every(s => s.hint && !s.hint.includes(`level ${s.level}`)), 'every picture has a hint of its own that does not name the level');
assert(shows('glider', done(SECRETS[1]).map(([x, y]) => [x + 3, y + 2])) && !shows('glider', begun(SECRETS[1])) && !shows('glider', []));
assert.deepEqual([earned(AWARDS, ['spark', 'pi']), earned(HIDDEN, ['spark', 'pi']), derive([]).level], [1, 1, 1]);
console.log(`Secrets: ${SECRETS.map(s => `${s.level} ${s.id}`).join(', ')}: ok`);
