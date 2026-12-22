// The workshop: chips, costs, parts that finish by themselves, falling back, old saves and save codes. Usage: node test/workshop.js
import assert from 'node:assert/strict';
import * as E from '../js/engine.js';
import { build } from '../js/levels.js';
import { derive, fallBack, history, toCode, fromCode, daily } from '../js/progress.js';
import { STAGES, SWEEP, TYPICAL, MAX_CHIPS, part, nextStage, filled, assemble, inOrder, solderText, typical, strong, robotMove } from '../js/workshop.js';

const SOLDER = E.TOOLS.find(t => t.id === 'solder'), START = E.FROM.workshop;
const wins = (n, chips) => Array.from({ length: n }, () => ({ win: 10, ...(chips !== undefined && { chips }) }));
const builds = ids => ids.map(id => ({ build: id }));
const MAIN = STAGES.map(q => q[0].id), POCKET = STAGES.map(q => (q[1] || q[0]).id);
const cost = ids => ids.reduce((s, id) => s + part(id).cost, 0);

// Chips come from the log. Levels before SWEEP give none, levels without a count a typical amount.
assert.equal(derive([]).chips, 0);
assert.equal(derive(wins(SWEEP - 1, 50)).chips, 0);
assert.equal(derive([...wins(SWEEP - 1), ...wins(3, 20)]).chips, 60);
assert.equal(derive([...wins(SWEEP - 1), ...wins(1, 0)]).chips, 0);
assert.equal(derive(wins(59)).chips, (59 - SWEEP + 1) * TYPICAL);
assert.equal(derive([...wins(59), ...builds(['sand', 'silicon'])]).chips, (59 - SWEEP + 1) * TYPICAL - part('silicon').cost);

// Stages: one more each time, the first is free, prices rise, both boards cost the same
assert.equal(part('sand').cost, 0);
assert.deepEqual(STAGES.filter(q => q.length > 1).map(q => q.map(p => p.id)), [['board', 'pocket']]);
STAGES.forEach((q, i) => { assert.equal(new Set(q.map(p => p.cost)).size, 1); assert(!i || q[0].cost >= STAGES[i - 1][0].cost); });
assert.equal(nextStage(MAIN), undefined);
assert.equal(filled({ built: MAIN, chips: 1e9 }), false);
assert.equal(filled({ built: ['sand'], chips: part('silicon').cost - 1 }), false);
assert.equal(filled({ built: ['sand'], chips: part('silicon').cost }), true);

// A part finishes by itself with the win that brings its last chip, never before the workshop is open. The rest stays for the next part, a choice waits for the player.
{
  const need = part('silicon').cost, before = [...wins(SWEEP - 1), ...builds(['sand']), ...wins(1, need - 10)], go = log => { const l = [...log], done = assemble(l); return [done, derive(l).chips, l.length - log.length]; };
  assert.deepEqual(go(before), [[], need - 10, 0]);
  assert.deepEqual(go([...before, ...wins(1, 10)]), [['silicon'], 0, 1]);
  assert.deepEqual(go([...before, ...wins(1, 50)]), [['silicon'], 40, 1]);
  assert.deepEqual(go([...before.filter(e => !e.build), ...wins(9, 100)]), [[], need - 10 + 900, 0], 'closed');
  assert.deepEqual(go([...before, ...wins(10, 100)]), [['silicon', 'chip'], need - 10 + 1000 - cost(['silicon', 'chip']), 2], 'it stops at the choice');
  const rich = [...before, ...wins(30, 100)];
  assemble(rich); rich.push({ build: 'pocket' });
  assert.deepEqual([assemble(rich), derive(rich).built, assemble(rich)], [['pc', 'ai', 'robot', 'mind'], POCKET, []]);
  assert.equal(derive([...wins(24), ...builds(['sand', 'silicon']), { skip: 1 }]).choosing, false);
}
// Names and texts: nothing of the old theme, every part says where it comes from and what it does
for (const q of STAGES.flat()) assert(q.from.length > 15 && q.text(MAIN).length > 15 && !/sand|silicon/i.test(q.name + q.from + q.text(MAIN) + q.text(POCKET)), q.id);

// A build between the win and the card choice does not swallow the card; falling back keeps parts and chips
{
  assert.equal(derive([...wins(24), ...builds(['sand'])]).choosing, true);
  const log = [...wins(25), ...builds(['sand', 'silicon']), ...wins(3, 40), { crash: 1 }, { crash: 1 }, { crash: 1 }], p = derive(log);
  const back = derive(fallBack(log)), again = derive(fallBack([...fallBack(log), ...wins(1, 30), { crash: 1 }]));
  assert.deepEqual([back.level, back.built, back.chips, back.allCrashes], [26, ['sand', 'silicon'], p.chips, 3]);
  assert.deepEqual([again.level, again.built, again.chips, again.allCrashes], [26, ['sand', 'silicon'], p.chips + 30, 4]);
}

// What the solder iron does with each stage. The first use is big, the next ones are single tiles.
const board = built => { const S = { ...build(12, 5, [], built), energy: 20 }; S.grid = S.grid.map((c, i) => ({ id: 1000 + i, t: (i % 8 + 2 * Math.floor(i / 8)) % 4 })); return S; };
const bombs = S => S.grid.flatMap((c, i) => c.s === 'bomb' ? [i] : []);
for (const [way, sizes] of [[MAIN, [1, 2, 4, 8, 15, 15, 15, 15]], [POCKET, [1, 2, 4, 4, 8, 8, 8, 8]]]) way.forEach((id, n) => {
  const built = way.slice(0, n + 1), S = board(built), price = built.includes('pocket') ? E.POCKET_COST : SOLDER.cost;
  for (const i of [0, 27, 63]) {
    const once = E.use(S, SOLDER, i).S, twice = E.use(once, SOLDER, once.grid.findIndex(c => !c.s)).S;
    assert.equal(bombs(once).length, sizes[n], `${built} at ${i}`);
    assert(bombs(once).includes(i));
    assert.equal(20 - once.energy, price);
    assert.equal(bombs(twice).length, sizes[n] + 1, `${built}, second use`);
  }
  assert.equal(E.toolCost({ ...S, cards: ['psu', 'psu'] }, SOLDER), Math.max(2, price - 4));
  assert(solderText(S).length > 10 && solderText({ built, soldered: 1 }) === part('sand').text());
});
{   // locked tiles stay locked, viruses stay viruses; a level saved before the workshop behaves as before
  const S = board(['sand', 'silicon']);
  S.grid[1].lock = 1; S.grid[10] = { id: 5, t: E.VIRUS };
  assert.deepEqual([bombs(E.use(S, SOLDER, 0).S), E.canUse(S, SOLDER, 10)], [[0], true]);
  const { built, chips, ...old } = board([]);
  assert.deepEqual([bombs(E.use(old, SOLDER, 27).S), E.canUse(old, E.ROBOT), solderText(old)], [[27], false, part('sand').text()]);
  const { built: b, chips: c, ...run } = build(60, 5, ['fan']);
  assert(E.move(run, ...E.moves(run)[0]).S.chips >= 0 || E.move(run, ...E.moves(run)[0]).S.chips === undefined);
}

// Robot: one legal move per level, no heat, never without the stage
for (let seed = 0; seed < 40; seed++) {
  const S = { ...build(83, seed, [], MAIN), heat: 50 };
  assert(E.canUse(S, E.ROBOT) && !E.canUse({ ...S, built: MAIN.filter(id => id !== 'robot') }, E.ROBOT) && E.legal(S, ...strong(S).m));
  const { S: after, steps } = robotMove(S);
  assert.deepEqual([after.moves, after.robot, after.used, steps[0].k, E.canUse(after, E.ROBOT), steps.find(q => q.k === 'swap').S.heat], [1, 1, 1, 'robot', false, 50]);
}

// Chips are counted while playing
{
  let S = build(24, 3, []), seen = 0;
  for (let n = 0; n < 5; n++) { const r = E.move(S, ...E.moves(S)[0]); seen += r.steps.filter(q => q.k === 'clear').flatMap(q => q.gone).filter(g => g.t === E.CHIP).length; S = r.S; }
  assert.equal(S.chips, seen);
}

// Average player, late start and daily level
assert.deepEqual([typical(START - 1), typical(START), typical(200)], [[], ['sand'], MAIN]);
for (let n = START; n < 150; n++) assert(typical(n).length <= typical(n + 1).length && inOrder(typical(n)));
assert.equal(derive(history(61, true, 4)).chips, (61 - SWEEP) * TYPICAL);
assert.deepEqual(derive(daily().log).built, []);

// Save codes: old ones load, new fields are checked
{
  const code = v => 'DISKFEVER1.' + btoa(JSON.stringify(v)), ok = log => fromCode(code([7, log, 2, 5, []]));
  const log = [...wins(3, 12), { win: 5, chips: MAX_CHIPS, prize: 1 }, ...builds(POCKET), { lost: 3, chips: 480 }];
  const save = { game: { seed: 7, log, run: null }, best: { level: 2, score: 5 }, awards: ['robot'] };
  assert.deepEqual(fromCode(toCode(save)), save);
  assert.equal(derive(ok(wins(40)).game.log).chips, (40 - SWEEP + 1) * TYPICAL);
  assert.equal(derive(ok(builds(MAIN)).game.log).chips, 0);   // never below zero
  assert(cost(MAIN) > 0);
  for (const e of [{ chips: 5 }, { win: 1, chips: -1 }, { win: 1, chips: 1.5 }, { win: 1, chips: '5' }, { win: 1, chips: null }, { win: 1, chips: MAX_CHIPS + 1 }, { crash: 1, chips: 5 }, { card: 'fan', chips: 5 }, { build: 'silicon' }, { build: 'nope' }, { build: '<img>' }, { build: 1 }, { build: ['sand'] }, { build: 'constructor' }, { lost: 1, chips: '<b>' }]) assert.equal(ok([e]), null, JSON.stringify(e));
  for (const ids of [['sand', 'sand'], ['silicon', 'sand'], ['sand', 'chip'], ['sand', 'silicon', 'chip', 'board', 'pocket'], [...MAIN, 'robot']]) assert.equal(ok(builds(ids)), null, ids.join());
}
console.log('Workshop: chips, parts, robot, falling back and save codes ok');
