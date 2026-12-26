// Trainer modules: where they come from, what each cheat does, what a win with one is worth, replays and save codes. Usage: node test/trainer.js
import assert from 'node:assert/strict';
import * as E from '../js/engine.js';
import { build, isBonus } from '../js/levels.js';
import { derive, fallBack, history, toCode, fromCode } from '../js/progress.js';
import { begin, record, startReplay } from '../js/replay.js';
import { reward, spoils, stepAt } from '../js/map.js';
import { strong } from '../js/workshop.js';
import { ATTIC, CHEATS, TRAINER_FROM, allowed, helped, holdsTrainer, options, waiting } from '../js/trainer.js';

const wins = n => Array.from({ length: n }, () => ({ win: 10 })), json = v => JSON.parse(JSON.stringify(v));

// Attic: one module for each boss from area 5 on, taken once
assert.deepEqual([wins(49), wins(50), wins(59), wins(60), wins(100)].map(waiting), [[], [5], [5], [5, 6], [5, 6, 7, 8, 9, 10]]);
assert.deepEqual(waiting([...wins(70), { find: 6 }]), [5, 7]);
let p = derive([...wins(60), { find: 5 }, { find: 6 }]);
assert.deepEqual([p.found, p.trainers, p.cheat], [2, 2, undefined]);

// In use until the level is won, also after a crash. Falling back returns the module, and the attic does not fill again.
const log = [...wins(52), { find: 5 }, { plug: 'cool' }, { crash: 1 }];
p = derive(log);
assert.deepEqual([p.trainers, p.cheat, p.backups], [0, 'cool', 2]);
assert.deepEqual([derive([...log, { win: 5 }]).cheat, [...helped([...log, { win: 5 }, { win: 5 }])]], [undefined, [53]]);
const back = fallBack(log);
assert.deepEqual([derive(back).trainers, derive(back).cheat, waiting(back), derive(back).level], [1, undefined, [], 51]);
assert(derive([...wins(56), { find: 5 }]).choosing === derive(wins(56)).choosing, 'a visit to the attic does not swallow a card');

// Mystery nodes: some hold a module, only from the first attic on, and nothing else on the map changes
let held = 0, all = 0;
for (let seed = 1; seed <= 200; seed++) for (let n = 12; n <= 100; n++) for (const node of stepAt(seed, n).nodes) {
  const has = holdsTrainer(node, n), r = reward(node, n, derive(wins(n - 1)));
  assert.equal(r.trainer, has);
  if (has) assert(n >= TRAINER_FROM && !r.extra && !r.charge && !r.fix);
  if (node.kind === 'mystery' && n >= TRAINER_FROM) { all++; held += has; }
}
assert(held / all > 0.18 && held / all < 0.32);
assert.equal(spoils({ kind: 'mystery', seed: 4 }, { level: 58, score: 100, code: 5 }, 0, derive(wins(57))).trainer, 1);
assert(derive([...wins(57), { side: 1, trainer: 1 }]).trainers === 1 && allowed([...wins(57), { side: 1, trainer: 1 }], 57));

// Cheats: the same board, and only the cheat is different
assert.deepEqual([3, 6, 47, 55, 60].map(n => options(n).map(c => c.id)), [[], ['cool'], isBonus(47) ? [] : ['cool', 'energy', 'clip'], ['cool', 'energy', 'clip'], ['cool', 'energy', 'clip', 'calm']]);
for (const { id } of CHEATS) for (const n of [60, 80, 90, 100]) for (let seed = 1; seed <= 4; seed++) {
  const way = [...history(n, true, seed), { find: 5 }], { cheat, ...S } = begin(seed, [...way, { plug: id }]);
  assert.equal(cheat, id);
  assert.deepEqual(json(S), json(begin(seed, way)), 'same board as without');
  let T = { ...S, cheat }, kinds = [];
  for (let k = 0; k < 12 && !E.won(T) && !E.crashed(T); k++) {
    const r = E.move(T, ...strong(T).m); T = r.S; kinds.push(...r.steps.map(q => q.k));
    if (id === 'cool') assert.equal(T.heat, 0);
    if (id === 'energy') { const spray = E.use({ ...T, energy: 0 }, E.TOOLS[2]).S; assert.deepEqual([E.toolCost(T, E.TOOLS[0]), spray.energy], [0, 0]); }
  }
  if (id === 'clip') {   // two neighbours that fit nowhere: refused without the cheat, a blast of 3 by 3 with it. Heat as ever, and locked tiles stay where they are
    const plain = { ...S }, [a, b] = E.moves({ ...S, cheat }).find(([a, b]) => !E.legal(plain, a, b)), r = E.move({ ...S, cheat }, a, b), first = r.steps.find(q => q.k === 'clear');
    assert.deepEqual([first.blasts.length > 0, first.gone.some(g => g.i === b), r.steps[0].S.heat], [true, true, S.heat + E.heatPerMove(S)]);
    const c = S.grid.findIndex(c => c.lock); if (c >= 0) assert(!E.moves({ ...S, cheat }).some(m => m.includes(c)));
  }
  if (id === 'calm') assert(!kinds.includes('boss'));
}

// A win with a trainer leaves no best result. Replays are free, use nothing up and change nothing in the log.
{
  const way = [...history(56, true, 3), { find: 5 }, { plug: 'cool' }, { win: 50 }], game = { seed: 3, log: way, run: null }, before = json(way);
  startReplay(game, 56); assert.equal(game.replay.run.cheat, undefined, 'a replay does not repeat the cheat');
  startReplay(game, 53, 'energy'); assert.equal(game.replay.run.cheat, 'energy');
  const done = { ...game.replay.run, goals: [], heat: 0, moves: 3 };
  record(game, done); assert.equal(game.results, undefined);
  record(game, { ...done, cheat: undefined }); assert.deepEqual(game.results, { 53: [3, 0, 1] });
  assert.deepEqual(json(game.log), before);
}

// Save codes
const load = log => fromCode('PWNED1.' + btoa(JSON.stringify([7, log, 2, 5, []])));
const good = [...wins(52), { find: 5 }, { plug: 'energy' }, { crash: 1 }, { win: 5, trainer: 1 }, { plug: 'cool' }, { win: 7 }];
const save = { game: { seed: 7, log: good, run: null }, best: { level: 2, score: 5 }, awards: [] };
assert.deepEqual(fromCode(toCode(save)), save);
assert(good.every((_, i) => allowed(good, i)) && load(fallBack(log)));
const base = [...wins(52), { find: 5 }];
for (const bad of [
  [...wins(49), { find: 5 }], [...base, { find: 5 }], [...base, { find: 6 }], [...wins(52), { find: ATTIC - 1 }], [...wins(52), { find: '5' }], [...wins(52), { find: 5, win: 1 }], [...wins(52), { find: 5.5 }], [...wins(52), { find: null }],
  [...wins(52), { plug: 'cool' }], [...base, { plug: 'nope' }], [...base, { plug: 'toString' }], [...base, { plug: 1 }], [...base, { plug: 'calm' }], [...base, { plug: 'cool' }, { win: 1 }, { plug: 'cool' }], [...base, { plug: 'cool', win: 1 }],
  [...wins(62), { find: 5 }, { find: 6 }, { plug: 'cool' }, { plug: 'energy' }], [...wins(20), { win: 5, trainer: 1 }], [...wins(52), { win: 5, trainer: 2 }], [...wins(52), { crash: 1, trainer: 1 }], [...wins(52), { trainer: 1 }], [...wins(59), { win: 1, trainer: 1 }],
]) assert.equal(load(bad), null, JSON.stringify(bad.slice(-3)));
console.log(`Trainer modules: attic, ${Math.round(100 * held / all)} % of the late mystery nodes, cheats, replays and save codes ok`);
