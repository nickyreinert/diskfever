// Gimmicks that are turned off: no tiles from below, no power cuts, a normal level instead of a bonus game, and the rest of the level as before. Usage: node test/gimmicks.js
import assert from 'node:assert/strict';
import { FROM, bonus, moves, move, answer, groups } from '../js/engine.js';
import { build, isBonus } from '../js/levels.js';
import { derive, history, fallBack, fresh, toCode, fromCode } from '../js/progress.js';
import { armed, stepAt, spoils, nodeAt } from '../js/map.js';
import { begin, startReplay, startShared, shareLevel, linkedLevel } from '../js/replay.js';
import { GIMMICKS, offIn } from '../js/log.js';

// sprites.js draws its pictures when it loads: a stand-in for the canvas is enough here
const pen = new Proxy({}, { get: () => () => pen, set: () => true });
globalThis.document = { createElement: () => ({ getContext: () => pen, toDataURL: () => '' }) };
const { tour, OFFERS } = await import('../js/guide.js');
const copy = v => JSON.parse(JSON.stringify(v));
const seen = { below: 0, dark: 0, minis: 0 };
for (let n = 1; n <= 165; n++) for (let seed = 1; seed <= 12; seed++) {
  const A = build(n, seed, [], [], { seed }), S = build(n, seed, [], [], { seed, off: GIMMICKS });
  for (const q of OFFERS) { seen[q.of] += q.fits(A); assert(q.of === 'below' && S.flip || !q.fits(S), `level ${n}: ${q.of}`); }
  assert(!bonus(S) && S.dir !== 'up' && !S.lit && S.goals.length && !S.goals.some(g => g.k === 'mini') && moves(S).length && !groups(S.grid).length, `level ${n}: a normal level`);
  assert(n < FROM.heat || S.heatStep > 0, `level ${n}: heat`);
  tour(S);
  if (!isBonus(n)) { const { off, lit, dir, ...now } = copy(S), { lit: l, dir: d, ...then } = copy(A); if (!A.lit && A.dir === S.dir) assert.deepEqual(now, then, `level ${n}: the rest is the same`); }
}
assert(Object.values(seen).every(v => v > 0));
// Turning gravity goes around the bottom, also when a boss turns it
{
  const way = off => { let S = { ...build(FROM.flip, 3, [], [], { seed: 3, off }), goals: [{ k: 'collect', t: 0, have: 0, need: 1e6 }], heatStep: 0 }; const out = new Set(); for (let k = 0; k < 20; k++) { out.add(S.dir); S = { ...move(S, ...moves(S)[0]).S, heat: 0 }; } return [...out].sort(); };
  assert.deepEqual([way([]), way(['below'])], [['down', 'left', 'right', 'up'], ['down', 'left', 'right']]);
}
// The log keeps it: the next board, the board of a replay, a fall back, save codes, links
{
  const log = history(47, true, 9), without = [...log, { minis: 0 }], reward = (l, S) => spoils(nodeAt(9, l, S.level), { ...S, score: 5 }, 0, derive(l));
  assert.deepEqual([offIn(log), offIn(without), offIn([...without, { minis: 1 }])], [[], ['minis'], []]);
  assert(begin(9, log).mini && !bonus(begin(9, without)));
  assert.deepEqual(copy(begin(9, [...without, { minis: 1 }])), copy(begin(9, log)), 'on again: the same board');
  assert.equal(armed(without, 47, stepAt(9, 47).nodes[0]).kind, 'normal');
  assert.equal(reward(without, begin(9, without)).charge, 1);
  const first = [...history(7, true, 9), { minis: 0 }, { crash: 1 }];
  assert.equal(reward(first, begin(9, first)).fix, 1);
  assert.deepEqual(offIn(fallBack([...without, { crash: 1 }])), ['minis']);
  const game = { ...fresh(), seed: 9, log: [...without, { win: 5, charge: 1 }, { minis: 1 }, { dark: 0 }, { below: 0 }] };
  assert(fromCode(toCode({ game, best: { level: 48, score: 0 }, awards: [] })));
  for (const bad of [{ minis: 2 }, { dark: true }, { below: 0, win: 3 }]) assert.equal(fromCode(toCode({ game: { ...game, log: [...log, bad] }, best: { level: 47, score: 0 }, awards: [] })), null);
  startReplay(game, 47); assert(!bonus(game.replay.run), 'played as it was');
  const { level, shared } = linkedLevel(shareLevel(game, ''));
  assert.deepEqual(shared.off, ['minis']);
  const { zero, ...own } = copy(game.replay.run); startShared(game, level, shared); assert.deepEqual(copy(game.replay.run), own);
  startShared(game, 47, linkedLevel('#level=47.a.b.1').shared); assert(game.replay.run.mini, 'the board of somebody else stays as it is');
}
console.log('Gimmicks: turned off, on again, the log, replays and links: ok');
