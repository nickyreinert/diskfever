// The workshop: code, costs, parts that finish by themselves, falling back, old saves and save codes. Usage: node test/workshop.js
import assert from 'node:assert/strict';
import * as E from '../js/engine.js';
import { slotsAt, build } from '../js/levels.js';
import { derive, fallBack, history, toCode, fromCode, daily } from '../js/progress.js';
import { begin } from '../js/replay.js';
import { FULL } from '../js/ai.js';
import { offers, shuffled, shufflePrice } from '../js/cards.js';
import { STAGES, SWEEP, TYPICAL, MAX_CODE, part, nextStage, filled, assemble, inOrder, solderText, typical, sealed, running, flipAI, hasSwitch } from '../js/workshop.js';
import { onTape, rewind } from '../js/rewind.js';

const SOLDER = E.TOOLS.find(t => t.id === 'solder'), START = E.FROM.workshop;
const wins = (n, code) => Array.from({ length: n }, () => ({ win: 10, ...(code !== undefined && { code }) }));
const builds = ids => ids.map(id => ({ build: id }));
const MAIN = STAGES.map(q => q[0].id), POCKET = STAGES.map(q => (q[1] || q[0]).id);
const cost = ids => ids.reduce((s, id) => s + part(id).cost, 0);

// Chips come from the log. Levels before SWEEP give none, levels without a count a typical amount.
assert.equal(derive([]).code, 0);
assert.equal(derive(wins(SWEEP - 1, 50)).code, 0);
assert.equal(derive([...wins(SWEEP - 1), ...wins(3, 20)]).code, 60);
assert.equal(derive([...wins(SWEEP - 1), ...wins(1, 0)]).code, 0);
assert.equal(derive(wins(59)).code, (59 - SWEEP + 1) * TYPICAL);
assert.equal(derive([...wins(59), ...builds(['sand', 'silicon'])]).code, (59 - SWEEP + 1) * TYPICAL - part('silicon').cost);

// Stages: one more each time, the first is free, prices rise, both boards cost the same
assert.equal(part('sand').cost, 0);
assert.deepEqual(STAGES.filter(q => q.length > 1).map(q => q.map(p => p.id)), [['board', 'pocket']]);
STAGES.forEach((q, i) => { assert.equal(new Set(q.map(p => p.cost)).size, 1); assert(!i || q[0].cost >= STAGES[i - 1][0].cost); });
assert.equal(nextStage(MAIN), undefined);
assert.equal(filled({ built: MAIN, code: 1e9 }), false);
assert.equal(filled({ built: ['sand'], code: part('silicon').cost - 1 }), false);
assert.equal(filled({ built: ['sand'], code: part('silicon').cost }), true);

// A part finishes by itself with the win that brings its last chip, never before the workshop is open. The rest stays for the next part, a choice waits for the player.
{
  const need = part('silicon').cost, before = [...wins(SWEEP - 1), ...builds(['sand']), ...wins(1, need - 10)], go = log => { const l = [...log], done = assemble(l); return [done, derive(l).code, l.length - log.length]; };
  assert.deepEqual(go(before), [[], need - 10, 0]);
  assert.deepEqual(go([...before, ...wins(1, 10)]), [['silicon'], 0, 1]);
  assert.deepEqual(go([...before, ...wins(1, 50)]), [['silicon'], 40, 1]);
  assert.deepEqual(go([...before.filter(e => !e.build), ...wins(9, 100)]), [[], need - 10 + 900, 0], 'closed');
  assert.deepEqual(go([...before, ...wins(10, 100)]), [['silicon', 'chip'], need - 10 + 1000 - cost(['silicon', 'chip']), 2], 'it stops at the choice');
  const early = [...before, ...wins(30, 100)];   // coins alone do not bring the AI and the AGI early
  assemble(early); early.push({ build: 'pocket' });
  assert.deepEqual([assemble(early), nextStage(derive(early).built, derive(early).level)[0].id, filled(derive(early))], [['pc'], 'ai', false]);
  const { code } = derive(early);
  for (const [id, at] of [['ai', 70], ['mind', 90]]) {
    early.push(...wins(at - 1 - derive(early).level, 0)); assert.deepEqual([derive(early).level, assemble(early)], [at - 1, []]);
    early.push(...wins(1, 0)); assert.deepEqual([derive(early).level, assemble(early)], [at, [id]]);
  }
  assert.equal(derive(early).code, code - cost(['ai', 'mind']), 'what came in while waiting is kept');
  assert.deepEqual([69, 70, 89, 90].map(n => typical(n).at(-1)), ['pc', 'ai', 'ai', 'mind']);
  assert(derive([...wins(50), ...builds(['sand', 'silicon', 'chip', 'board', 'pc', 'ai'])]).built.includes('ai'), 'who has it keeps it');
  const rich = [...before, ...wins(80, 100)];
  assemble(rich); rich.push({ build: 'pocket' });
  assert.deepEqual([assemble(rich), derive(rich).built, assemble(rich)], [['pc', 'ai', 'mind'], POCKET.filter(id => !part(id).act), []]);
  assert.equal(derive([...wins(24), ...builds(['sand', 'silicon']), { skip: 1 }]).choosing, false);
}
// Names and texts: nothing of the old theme, every part says where it comes from and what it does
for (const q of STAGES.flat()) assert(q.from.length > 15 && q.text(MAIN).length > 15 && !/sand|silicon/i.test(q.name + q.from + q.text(MAIN) + q.text(POCKET)), q.id);

// A build between the win and the card choice does not swallow the card; falling back keeps parts and code
{
  assert.equal(derive([...wins(24), ...builds(['sand'])]).choosing, true);
  const log = [...wins(25), ...builds(['sand', 'silicon']), ...wins(3, 40), { crash: 1 }, { crash: 1 }, { crash: 1 }], p = derive(log);
  const back = derive(fallBack(log)), again = derive(fallBack([...fallBack(log), ...wins(1, 30), { crash: 1 }]));
  assert.deepEqual([back.level, back.built, back.code, back.allCrashes], [26, ['sand', 'silicon'], p.code, 3]);
  assert.deepEqual([again.level, again.built, again.code, again.allCrashes], [26, ['sand', 'silicon'], p.code + 30, 4]);
}

// What the solder iron does with each stage. The first use is big, the next ones are single tiles.
{   // The switch of the AI: it takes a little energy per move while it is on, marks nothing without energy, and is remembered in the log
  const seed = 5, log = [...history(60, true, 3), { build: 'sand' }, { build: 'silicon' }, { build: 'chip' }, { build: 'board' }, { build: 'pc' }, { build: 'ai' }], S = { ...begin(seed, log), energy: 10 }, gain = T => E.move(T, ...E.moves(T)[0]).S.energy;
  const off = flipAI(S), empty = { ...S, energy: 0 };
  assert.deepEqual([S, off, empty, flipAI(off), { ...S, cheat: 'energy' }].map(E.thinks), [true, false, false, true, true]);
  assert.deepEqual([gain(off) - gain(S), gain(empty) >= 0, gain({ ...S, cheat: 'energy' })], [E.THINK, true, gain(off)]);
  assert(hasSwitch(S) && hasSwitch(off) && !hasSwitch(build(60, 1, [], ['sand', 'pc'])) && E.owns(off, 'pc') && solderText(off) === solderText(S));
  const later = [...log, { ai: 0 }], game = l => ({ game: { seed, log: l, run: null }, best: { level: 60, score: 9 }, awards: [] }), load = l => fromCode(toCode(game(l)));
  assert.deepEqual([derive(log).ai, derive(later).ai, derive([...later, { win: 1 }]).ai, derive([...later, { ai: 1 }]).ai, derive(fallBack([...later, { crash: 1 }])).ai], [1, 0, 0, 1, 0]);
  assert.deepEqual({ ...begin(seed, later), built: 0 }, { ...begin(seed, log), built: 0 }, 'the switch changes no board');
  assert(!E.thinks(begin(seed, later)) && derive(later).built.includes('ai') && running(derive(log)).includes('ai'));
  assert(load(later) && load([...later, { met: 'ai' }]) && [{ ai: 2 }, { ai: '1' }, { ai: 0, win: 1 }].every(e => !load([...log, e])));
  let T = S; for (let n = 0; n < 3; n++) T = onTape(T, E.move(T, ...E.moves(T)[0]).S);
  const back = rewind(onTape(T, flipAI(T))).S;
  assert.deepEqual([back.energy, E.thinks(back), hasSwitch(back)], [10, false, true], 'rewind gives the energy back and leaves the switch alone');
}
const board = built => { const S = { ...build(12, 5, [], built), energy: 20 }; S.grid = S.grid.map((c, i) => ({ id: 1000 + i, t: (i % 8 + 2 * Math.floor(i / 8)) % 4 })); return S; };
const bombs = S => S.grid.flatMap((c, i) => c.s === 'bomb' ? [i] : []);
for (const [way, sizes] of [[MAIN, [1, 2, 4, 8, 15, 15, 15, 15, 15, 15]], [POCKET, [1, 2, 4, 4, 8, 8, 8, 8, 8, 8]]]) way.forEach((id, n) => {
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
  S.grid[1].lock = 1; S.grid[10] = { id: 5, t: E.SCANNER };
  assert.deepEqual([bombs(E.use(S, SOLDER, 0).S), E.canUse(S, SOLDER, 10)], [[0], true]);
  const { built, code, ...old } = board([]);
  assert.deepEqual([bombs(E.use(old, SOLDER, 27).S), solderText(old)], [[27], part('sand').text()]);
  const { built: b, code: c, ...run } = build(60, 5, ['fan']);
  assert(E.move(run, ...E.moves(run)[0]).S.code >= 0 || E.move(run, ...E.moves(run)[0]).S.code === undefined);
}

// The AGI opens level 100. Until then code from replays counts, too, and changes no board
{
  const log = [...wins(99, 1), ...builds(MAIN.slice(0, MAIN.indexOf('mind')))], p = derive(log), more = derive([...log, { mine: 9 }]);
  assert.deepEqual([sealed(p), sealed(derive([...log, { build: 'mind' }])), sealed(derive(wins(98)))], [true, false, false]);
  assert.deepEqual([more.mined - p.mined, more.level, more.checkpoint, derive(fallBack([...log, { mine: 9 }])).mined], [9, 100, p.checkpoint, more.mined]);
  assert.deepEqual(begin(5, [...log, { mine: 9 }]).grid, begin(5, log).grid);
  assert(build(100, 1, [], MAIN).code >= FULL);
  assert.equal(derive([...wins(30), { build: 'sand' }, { build: 'robot' }]).built.length, 1);   // from an older game
}

// Chips are counted while playing
{
  let S = build(24, 3, []), seen = 0;
  for (let n = 0; n < 5; n++) { const r = E.move(S, ...E.moves(S)[0]); seen += r.steps.filter(q => q.k === 'clear').flatMap(q => q.did).filter(d => d.t === E.CODE).reduce((a, d) => a + d.n, 0); S = r.S; }
  assert.equal(S.code, seen);
}

// Shuffle: other cards to pick from, paid with coins. It changes no board and does not swallow the pick
{
  const log = [...wins(26, 20), { build: 'sand' }], p = derive(log), one = derive([...log, { shuffle: 10 }]), two = derive([...log, { shuffle: 10 }, { shuffle: 20 }]);
  assert.deepEqual([p.shuffles, one.shuffles, two.shuffles, p.code - one.code, p.code - two.code, two.choosing, two.mined - p.mined], [0, 1, 2, 10, 30, true, 0]);
  assert.deepEqual([0, 1, 2].map(shufflePrice), [10, 20, 40]);
  const done = [...log, { shuffle: 10 }, { card: 'fan' }];
  assert.deepEqual([derive(done).choosing, derive([...done, { win: 5, code: 0 }]).shuffles], [false, 0]);
  assert.deepEqual(begin(5, done).grid, begin(5, [...log, { card: 'fan' }]).grid);
  assert.equal(derive(fallBack([...log, { shuffle: 10 }, { crash: 1 }])).code, p.code, 'without the cards the coins are back, too');
  let pools = 0;
  for (let n = START; n <= 100; n++) for (let seed = 0; seed < 40; seed++) {
    const { cards } = derive(history(n, true, seed)), all = offers(n, cards, seed, Infinity), own = c => cards.includes(c.id);
    for (let k = 0; k < 4; k++) {
      const now = shuffled(n, cards, seed, k), then = shuffled(n, cards, seed, k + 1), again = then.filter(c => now.includes(c));
      assert.equal(new Set(then).size, Math.min(3, all.length));
      const ups = all.filter(own).length, least = Math.min(ups, new Set(cards).size < slotsAt(n) ? 1 : 2);
      assert(ups && then.filter(own).length >= least, 'there is always an upgrade, and two once the slots are full');
      if (all.length >= 6) { pools++; assert(again.every(own) && (!again.length || all.filter(own).every(c => now.includes(c) || then.includes(c))), `level ${n}, seed ${seed}: ${again.map(c => c.id)}`); }
      else if (all.length > 3) assert(then.some(c => !now.includes(c)), `level ${n}, seed ${seed}: something new for the money`);
    }
  }
  assert(pools > 1000);
}

// Average player, late start and daily level
assert.deepEqual([typical(START - 1), typical(START), typical(200)], [[], ['sand'], MAIN]);
for (let n = START; n < 150; n++) assert(typical(n).length <= typical(n + 1).length && inOrder(typical(n)));
assert.equal(derive(history(61, true, 4)).code, (61 - SWEEP) * TYPICAL);
assert.deepEqual(derive(daily().log).built, []);

// Save codes: old ones load, new fields are checked
{
  const code = v => 'PWNED1.' + btoa(JSON.stringify(v)), ok = log => fromCode(code([7, log, 2, 5, []]));
  const log = [...wins(3, 12), { win: 5, code: MAX_CODE, prize: 1 }, ...builds(POCKET), { lost: 3, code: 480 }];
  const save = { game: { seed: 7, log, run: null }, best: { level: 2, score: 5 }, awards: ['agi'] };
  assert.deepEqual(fromCode(toCode(save)), save);
  assert.equal(derive(ok(wins(40)).game.log).code, (40 - SWEEP + 1) * TYPICAL);
  assert.equal(derive(ok(builds(MAIN)).game.log).code, 0);   // never below zero
  assert(ok([{ win: 1 }, { shuffle: 10 }]));
  assert(cost(MAIN) > 0);
  for (const e of [{ code: 5 }, { win: 1, code: -1 }, { win: 1, code: 1.5 }, { win: 1, code: '5' }, { win: 1, code: null }, { win: 1, code: MAX_CODE + 1 }, { crash: 1, code: 5 }, { card: 'fan', code: 5 }, { build: 'silicon' }, { build: 'nope' }, { build: '<img>' }, { build: 1 }, { build: ['sand'] }, { build: 'constructor' }, { lost: 1, code: '<b>' }, { shuffle: 0 }, { shuffle: '5' }, { shuffle: 5, win: 1 }, { shuffle: 5, card: 'fan' }]) assert.equal(ok([e]), null, JSON.stringify(e));
  for (const ids of [['sand', 'sand'], ['silicon', 'sand'], ['sand', 'chip'], ['sand', 'silicon', 'chip', 'board', 'pocket'], [...MAIN, 'mind']]) assert.equal(ok(builds(ids)), null, ids.join());
}
console.log('Workshop: code, parts, AGI, falling back and save codes ok');
