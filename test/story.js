// Story mode: no trouble and weak bosses on any board, less heat, arcade as before, and the log keeps the mode. Usage: node test/story.js
import assert from 'node:assert/strict';
import { FROM, SERVER, WORLD, SCANNER, LOG, TERM, QUBIT, MILD, force, moves, move } from '../js/engine.js';
import { build, isBonus, isBoss } from '../js/levels.js';
import { derive, wonIn, history, fallBack, fresh, toCode, fromCode } from '../js/progress.js';
import { armed, stepAt, missing } from '../js/map.js';
import { begin, before, startReplay, startShared, shareLevel, linkedLevel } from '../js/replay.js';

// sprites.js draws its pictures when it loads: a stand-in for the canvas is enough here
const pen = new Proxy({}, { get: () => () => pen, set: () => true });
globalThis.document = { createElement: () => ({ getContext: () => pen, toDataURL: () => '' }) };
const { tour } = await import('../js/guide.js');
const copy = v => JSON.parse(JSON.stringify(v));
for (let n = 1; n <= 165; n++) for (let seed = 1; seed <= 12; seed++) {
  const S = build(n, seed, [], [], { seed, story: 1 }), A = build(n, seed, [], [], { seed });
  assert(!A.story && !!A.boss === isBoss(n), `level ${n}: arcade`);
  if (isBonus(n)) continue;
  assert.deepEqual([S.boss?.max, S.boss?.hp, S.boss?.acts], A.boss ? [Math.round(A.boss.max / 2), Math.round(A.boss.max / 2), MILD] : [undefined, undefined, undefined], `level ${n}: boss`);
  assert(!S.grid.some(c => c.lock || c.hot || [SCANNER, LOG, TERM, QUBIT].includes(c.t)) && !S.flip && !S.spark && !S.mail && !S.popups && !S.cable && !S.lit && S.bay === undefined, `level ${n}: trouble`);
  assert(S.goals.length && S.goals.every(g => ['collect', 'sector', 'boss'].includes(g.k)) && S.floor.every(f => f < 2), `level ${n}: goals`);
  assert(n < FROM.heat ? !S.heatStep : S.heatStep === Math.round(A.heatStep / 2), `level ${n}: ${S.heatStep} and ${A.heatStep} degrees`);
  assert(moves(S).length, `level ${n}: a move`);
  tour(S);
}
// A boss attacks half as hard and blocks no tile, and the last one brings no trouble in its later parts
for (const n of [10, 40, 90, FROM.finale, SERVER.last, 130, WORLD.last]) {
  let hits = 0;
  let S = build(n, 4, [], [], { seed: 4, story: 1 });
  for (let k = 0; k < 40 && S.boss.hp > 0; k++) {
    const { S: next, steps } = move({ ...S, heat: 0 }, ...moves(S)[0]);
    for (const q of steps.filter(q => q.k === 'boss')) { hits++; assert(MILD.includes(q.act)); }
    assert(!next.popups?.length && !next.grid.some(c => c.lock || c.hot || c.t === SCANNER || c.t === LOG), `boss of level ${n}`);
    S = next;
  }
  assert(hits > 0 && MILD.every(act => force(S, act) === Math.ceil(force({ ...S, story: 0 }, act) / 2)));
}
// The log: the switch counts from its place on, changes no seed, and survives a fall back and a save code
{
  const log = history(52, true, 9), story = [...log, { story: 1 }], game = { ...fresh(), seed: 9, log: story };
  assert.deepEqual([derive(log).story, derive(story).story, derive([...story, { story: 0 }]).story, derive(fallBack([...story, { crash: 1 }])).story], [0, 1, 0, 1]);
  assert.equal(begin(9, story).rng === undefined, false);
  assert.deepEqual([begin(9, log).story, begin(9, story).story], [undefined, 1]);
  assert.deepEqual(copy(begin(9, [...story, { story: 0 }])), copy(begin(9, log)), 'back to arcade: the same board');
  startReplay(game, 40);
  assert(game.replay.run.boss && !game.replay.run.story, 'a level from before is replayed as it was');
  const later = { ...game, log: [...story, { win: 5 }, { story: 0 }], replay: undefined };
  startReplay(later, 52);
  assert.equal(later.replay.run.story, 1);
  const link = shareLevel(later, ''), { level, shared } = linkedLevel(link);
  assert.equal(shared.story, 1);
  startShared(game, 40, linkedLevel('#level=40.a.b.5').shared); assert(game.replay.run.story && game.replay.run.boss);
  startShared(game, 40, linkedLevel('#level=40.a.b.1').shared); assert(!game.replay.run.story && game.replay.run.boss);
  assert.equal(level, 52);
  const load = l => fromCode(toCode({ game: { seed: 9, log: l }, best: { level: 52, score: 1 }, awards: [] }));
  assert.equal(derive(load(story).game.log).story, 1);
  for (const bad of [{ story: 2 }, { story: true }, { story: 1, win: 3 }]) assert.equal(load([...log, bad]), null);
  assert.equal(before(story, 52).length, story.length);
}
// Levels won in each mode, without those a later start skipped
{
  const log = history(6, false, 1), n = log.length;
  assert.deepEqual([wonIn([]), wonIn(log), wonIn([...log, { story: 1 }, { win: 1 }, { win: 1 }, { story: 0 }, { win: 1 }])], [[0, 0], [5, 0], [6, 2]]);
  assert.deepEqual(wonIn([{ start: n }, ...log, { story: 1 }, { win: 1 }]), [0, 1]);
  assert.equal(derive([...log, { story: 1 }, { win: 1 }]).easy, 1);
}
// The map: nodes without the new trouble are like any other
{
  const kind = (n, ...log) => armed([...history(n, true, 3), ...log], n, stepAt(3, n).nodes[0]).kind;
  assert.deepEqual([kind(40), kind(40, { story: 1 }), kind(100, { story: 1 }), kind(FROM.mail), kind(FROM.mail, { story: 1 }), kind(FROM.depth, { story: 1 }), kind(130), kind(130, { story: 1 })], ['boss', 'boss', 'boss', 'new', 'normal', 'new', 'boss', 'boss']);
  assert(!missing(FROM.mail, {}) && missing(FROM.mail, { story: 1 }) && !missing(40, { story: 1 }) && !missing(FROM.sector, { story: 1 }));
}
console.log('Story mode: no trouble, weak bosses, less heat, the log and the map: ok');
