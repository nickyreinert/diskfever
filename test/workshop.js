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
import { MEMES, quote, offer } from '../js/memes.js';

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

{   // a part paid for at a lower price: the coins since then stay, and nobody owes anything. Coins kept in a fall back come after the parts in the log
  const now = part('ai').cost, all = ['sand', 'silicon', 'chip', 'board', 'pc'], paid = [...wins(SWEEP - 1), ...wins(1, cost(all)), ...builds(all), ...wins(1, now - 100), ...builds(['ai'])];
  assert.deepEqual([[], wins(1, 30), wins(3, 30)].map(w => derive([...paid, ...w]).code), [0, 30, 90]);
  assert.equal(derive([...wins(SWEEP - 1), ...builds(all), { lost: 1, tries: [19], code: cost(all) + 20 }, ...wins(1, 30)]).code, 50);
  assert.equal(derive([...wins(SWEEP - 1), ...wins(1, cost(all) + now + 40), ...builds([...all, 'ai']), { shuffle: 10 }, ...wins(1, 5)]).code, 35);
}
{   // Ranks bought with coins from V2.76 to V2.92 stay: aside from the way, paid from the same coins, and they stay after a fall back as long as the card does
  const rank = (card, coins) => ({ card, coins }), base = [...wins(3, 0), { win: 1 }, { card: 'sink' }, ...wins(20, 20), ...builds(['sand'])], p = derive(base), log = [...base, rank('sink', 30)], q = derive(log);
  assert.deepEqual([q.cards, p.code - q.code, q.level, q.choosing], [['sink', 'sink'], 30, p.level, p.choosing]);
  assert.equal(derive([...wins(24, 20), ...builds(['sand']), { card: 'sink', coins: 15 }]).choosing, true, 'no pick is lost');
  assert.deepEqual(begin(5, log).grid, begin(5, base).grid, 'the same board');
  const at25 = [...base, ...wins(1, 20), { skip: 1 }], after = [rank('sink', 30), ...wins(1, 20), { card: 'fan' }, rank('fan', 30), { crash: 1 }, { crash: 1 }, { crash: 1 }], back = derive(fallBack([...at25, ...after]));
  assert.deepEqual([back.level, back.cards, back.code], [26, ['sink', 'sink'], derive([...at25, ...after]).code + 30], 'a rank for a card that is gone is paid back');
  const load = l => fromCode(toCode({ game: { seed: 5, log: l, run: null }, best: { level: 30, score: 9 }, awards: [] }));
  assert(load(log) && [{ coins: 30 }, { card: 'sink', coins: 0 }, { card: 'sink', coins: '30' }, { card: 'sink', coins: 30, out: 'fan' }, { win: 1, coins: 3 }].every(e => !load([...base, e])));
}
{   // NFTs: paid from the coins, aside from the way, kept in a fall back and in a save code
  const base = [...wins(SWEEP - 1), ...wins(90, 40), ...builds(MAIN)], { id } = MEMES[0], log = [...base, { nft: id, coins: 95 }], p = derive(base), q = derive(log);
  assert.deepEqual([q.nfts, p.code - q.code, q.level, q.choosing, q.mined, q.cards], [[{ nft: id, coins: 95, held: 0 }], 95, p.level, p.choosing, p.mined, p.cards]);
  assert.deepEqual(begin(5, log).grid, begin(5, base).grid, 'the same board');
  const back = derive(fallBack([...log, { crash: 1 }, { crash: 1 }, { crash: 1 }]));
  assert.deepEqual([back.nfts, back.code], [q.nfts, q.code], 'neither the picture nor its price comes back');
  // sold: the coins come back, once, also after a fall back. Only who has it can sell it
  const sold = [...log, ...wins(1, 7), { sell: id, coins: 30 }], s = derive(sold), then = derive(fallBack([...sold, { crash: 1 }, { crash: 1 }, { crash: 1 }]));
  assert.deepEqual([derive(sold.slice(0, -1)).nfts[0].held, s.nfts, s.code - q.code - 30, then.nfts, then.code, s.choosing], [1, [], derive([...base, ...wins(1, 7)]).code - p.code, [], s.code, derive(sold.slice(0, -1)).choosing]);
  assert.deepEqual(derive([...sold, { nft: id, coins: 9 }]).nfts, [{ nft: id, coins: 9, held: 0 }]);
  // offers: none at once, and even who waits for the best moment loses on average, but now and then somebody wins
  assert.equal(offer(1000, 0, 0, 5, 50), 0);
  const all = Array.from({ length: 20 }, (_, h) => Array.from({ length: 2000 }, (_, seed) => offer(1000, h + 1, seed % 10, seed, 50 + h))), best = all.reduceRight((later, now) => now.reduce((a, v) => a + Math.max(v, later), 0) / now.length, 0), gain = all[0].filter(v => v > 1000).length / 2000;
  assert(best < 1000 && gain > 0.08 && gain < 0.17 && Math.max(...all.flat()) <= 1400, `${best}, ${gain}`); console.log(`NFTs: 1,000 coins come back as ${Math.round(best)} at best, ${Math.round(gain * 100)}% of first offers win`);
  const load = l => fromCode(toCode({ game: { seed: 5, log: l, run: null }, best: { level: 30, score: 9 }, awards: [] }));
  assert(load(log) && load(sold) && !load([...sold, { sell: id, coins: 30 }]) && !load([...log, { sell: id }]) && !load([...log, { sell: id, coins: 0 }]) && !load([...base, { sell: id, coins: 5 }]) && [{ nft: 'no', coins: 5 }, { nft: id }, { nft: id, coins: 0 }, { nft: id, coins: 5, card: 'fan' }, { win: 1, nft: id, coins: 5 }].every(e => !load([...base, e])));
  assert.equal(new Set(MEMES.map(m => m.id)).size, MEMES.length);
  // the market of a day: whole coins, always moving, cheap and dear next to each other
  const day = Array.from({ length: 1440 }, (_, t) => MEMES.map((_, k) => quote(k, 1.8e9 + t * 60))), spread = day.map(l => Math.max(...l) / Math.min(...l)).sort((a, b) => a - b);
  assert(day.flat().every(v => v === Infinity || Number.isInteger(v) && v > 0) && Math.min(...day.flat()) < 10 && spread[720] > 100);
  assert([42, 1337, 9001, Infinity].every(v => day.flat().includes(v)), 'numbers everybody knows');
  const minute = Array.from({ length: 60 }, (_, t) => quote(3, 1.8e9 + t));
  assert(new Set(minute).size > 30 && minute.every((v, t) => v === quote(3, 1.8e9 + t)));
}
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
  const rich = [...before, ...wins(30, 100)];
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
