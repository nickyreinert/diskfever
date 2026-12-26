// Achievements, save codes and closing scene. Usage: node test/awards.js
import assert from 'node:assert/strict';
import { AWARDS } from '../js/awards.js';
import { card } from '../js/cards.js';
import { build } from '../js/levels.js';
import { FROM, use, move, moves, won, TOOLS, PAIRS } from '../js/engine.js';
import { derive, fallBack, history, played, toCode, fromCode, FINAL } from '../js/progress.js';

const wins = n => Array.from({ length: n }, () => ({ win: 10 }));
const got = (s, steps = [], log = []) => AWARDS.filter(a => a.test({ s, steps, won: !!s && won(s), p: derive(log), log })).map(a => a.id);
const level = (n, change = {}) => ({ ...build(n, 5, []), goals: [], ...change });
const has = (list, ...ids) => ids.forEach(id => assert(list.includes(id), `${id} missing in ${list}`));
const not = (list, ...ids) => ids.forEach(id => assert(!list.includes(id), `${id} must not be earned`));

assert.equal(new Set(AWARDS.map(a => a.id)).size, AWARDS.length);
assert.deepEqual(got(null), []);

// Moves
const clear = (chain, amount, t = 0, made = []) => ({ k: 'clear', chain, made, gone: Array(amount).fill({ i: 0, t }) });
has(got(null, [clear(1, 4, 0, [3])]), 'spark');
has(got(null, [clear(4, 3)]), 'steps'); not(got(null, [clear(3, 3)]), 'steps');
has(got(null, [clear(8, 3)]), 'slide');
has(got(null, [clear(1, 30), clear(2, 30)]), 'sweep'); not(got(null, [clear(1, 59)]), 'sweep');
has(got(null, [clear(1, 4, 'v')]), 'virus'); not(got(null, [clear(1, 3, 'v')]), 'virus');
{
  const s = build(20, 5, []);
  s.grid[0] = { id: 900, t: 0, s: 'row' }; s.grid[1] = { id: 901, t: 'm' };
  has(got(null, move(s, 0, 1).steps), 'pair');
  s.grid[1] = { id: 901, t: 1 };
  not(got(null, move(s, 0, 1).steps), 'pair');
}

// Cleared levels
not(got(build(12, 5, [])), 'breeze');
has(got(level(12, { heat: 5 })), 'breeze'); not(got(level(2)), 'breeze'); not(got(level(12, { heat: 10 })), 'breeze');
has(got(level(12, { heat: 95 })), 'close'); not(got(level(12, { heat: 89 })), 'close');
has(got(level(31, { heat: 19 })), 'chill'); not(got(level(30, { heat: 5 })), 'chill'); not(got(level(37)), 'chill');
has(got(level(FROM.flip)), 'dizzy');
has(got(level(7)), 'stack');
has(got(level(10)), 'boss', 'hands');
{
  const s = build(10, 5, []); s.energy = 20;
  const after = use(s, TOOLS.find(t => t.id === 'spray')).S;
  not(got({ ...after, goals: [] }), 'hands');
  has(got({ ...move(s, ...moves(s)[0]).S, goals: [] }), 'hands');
  const { used, ...old } = s;   // level saved before tools were counted
  not(got({ ...old, goals: [] }), 'hands');
}

// The newer ones
has(got(null, [], [{ node: 1 }, { crash: 1 }, { node: 1 }, { win: 1 }]), 'dark', 'bsod'); not(got(null, [], [{ node: 0 }, { leg: 1 }, { leg: 1 }, { win: 1 }, { node: 2 }, { side: 1 }, { node: 0 }, { win: 1 }]), 'dark', 'bsod');
has(got(null, [], [{ node: 0 }, { leg: 1 }, { leg: 1 }, { win: 1 }]), 'scenic');
has(got(null, [], [{ pay: 5, charge: 1 }, { plug: 'calm' }, ...Array(10).fill({ side: 1 })]), 'deal', 'cheat', 'dead');
has(got(null, [{ k: 'shift' }, { k: 'loop' }, clear(12, 3, 0, [1, 2, 3])]), 'drag', 'zip', 'flood', 'triple');
has(got(level(12, { used: 5, moves: 8 })), 'handy', 'fast'); not(got(level(12, { used: 4, moves: 9 })), 'handy', 'fast', 'long'); has(got(level(12, { moves: 80 })), 'long');
has(got({ goals: [{ k: 'max' }], score: 1e5, heat: 0 }), 'meta'); not(got({ goals: [{ k: 'max' }], score: 99999, heat: 0 }), 'meta'); not(got({ goals: [{ k: 'endless' }], score: 1e6, heat: 0 }), 'meta');
has(got(null, [], wins(50)), 'uptime', 'half'); not(got(null, [], wins(49)), 'uptime', 'half');
has(got(null, [], [{ win: 1e6 }]), 'rich'); has(got(null, [], wins(100)), 'pwned'); not(got(null, [], wins(99)), 'pwned');

// Progress
has(got(null, [], wins(10)), 'boss'); not(got(null, [], wins(9)), 'boss');
has(got(null, [], wins(20)), 'steady'); not(got(null, [], [...wins(10), { crash: 1 }, ...wins(19)]), 'steady');
has(got(null, [], wins(99)), 'hundred'); not(got(null, [], wins(98)), 'hundred');
for (const ids of Object.values(PAIRS)) {
  const full = ids.flatMap(id => Array(Math.min(3, card(id).max || 3)).fill({ card: id }));
  has(got(null, [], full), 'match'); not(got(null, [], full.slice(1)), 'match');
}

// A game started from a later level: the given part earns nothing and shows no closing scene
{
  const given = [...wins(FINAL)], log = [{ start: given.length }, ...given];
  assert.deepEqual([derive(log).level, derive(log).ending, played(log).length], [FINAL + 1, false, 0]);
  not(got(null, [], played(log)), 'steady', 'match');
  const from96 = [{ start: 95 }, ...wins(95)];
  assert.deepEqual([derive([...from96, ...wins(5)]).ending, derive(fallBack([...from96, { crash: 1 }])).level], [true, 96]);
}

// Falling back to the save point keeps the number of crashes
{
  const crash = { crash: 1 };
  let log = fallBack([...wins(5), { skip: 1 }, ...wins(1), crash, crash, crash]);
  assert.deepEqual([derive(log).level, derive(log).backups, derive(log).allCrashes, derive(log).choosing], [6, 3, 3, false]);
  log = fallBack([...log, crash, crash, crash]);
  assert.deepEqual([derive(log).level, derive(log).allCrashes, log.length], [6, 6, 6]);
  // The card picked for the level of the save point stays, with the coins paid to shuffle for it. Later ones go
  const at10 = [...wins(10), { shuffle: 10 }, { met: 7 }, { card: 'fan' }], later = [...at10, { win: 100 }, crash, { win: 100 }, { shuffle: 20 }, { card: 'sink' }, crash, crash];
  let p = derive(fallBack(later));
  assert.deepEqual([p.level, p.choosing, p.cards, p.backups], [11, false, ['fan'], 3]);
  assert.deepEqual(fallBack(later).filter(e => e.shuffle), [{ shuffle: 10 }]);
  p = derive(fallBack([...fallBack(later), crash, crash, crash]));
  assert.deepEqual([p.level, p.choosing, p.cards, p.allCrashes], [11, false, ['fan'], 6]);
  assert.equal(derive(fallBack([...wins(10), { skip: 1 }, crash])).choosing, false);
}

// Closing scene: after level 100, until it was marked as shown, also after falling back to that save point
{
  const log = history(FINAL, true, 3);
  assert.equal(derive(log).ending, false);
  log.push({ win: 1 });
  assert.equal(derive(log).ending, true);
  log.at(-1).end = 1;
  assert.deepEqual([derive(log).ending, derive(log).choosing], [false, true]);
  assert.equal(derive(fallBack([...log, { card: 'fan' }, { crash: 1 }])).ending, false);
}

// Save codes
{
  const code = v => 'PWNED1.' + btoa(JSON.stringify(v)), log = [{ win: 5, prize: 1, end: 1 }, { card: 'fan', out: 'sink' }, { skip: 1 }, { crash: 1 }, { lost: 3 }, { buy: 900 }];
  const save = { game: { seed: 7, log, run: null }, best: { level: 2, score: 5 }, awards: ['spark', 'boss'] };
  assert.deepEqual(fromCode(toCode(save)), save);
  assert.deepEqual(fromCode(code([7, log, 2, 5])).awards, []);   // code from before achievements
  for (const bad of [['x'], ['<img>'], [1], [null], 'spark', { 0: 'spark' }, 5, null, ['constructor']]) assert.equal(fromCode(code([7, log, 2, 5, bad])), null, JSON.stringify(bad));
  for (const e of [{}, null, 'win', { lost: '3' }, { lost: -1 }, { skip: 1, win: '<img>' }, { end: 1 }, { buy: 0 }, { start: '1' }, { win: 1, end: '<b>' }, { win: 1, x: 1 }, { win: 1, constructor: 1 }, { card: 'nope' }]) assert.equal(fromCode(code([7, [e], 2, 5])), null, JSON.stringify(e));
}
console.log(`${AWARDS.length} achievements, save codes and closing scene: ok`);
