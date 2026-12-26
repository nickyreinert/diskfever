// Checks every card combo against the same board without it. Usage: node test/combos.js
import * as E from '../js/engine.js';
import { build } from '../js/levels.js';
import { CARDS, COMBOS, comboOf, gifts } from '../js/cards.js';
import assert from 'node:assert';

const on = k => ({ cards: E.PAIRS[k] });
const board = (n, cards = []) => build(n, 5, cards);
assert.deepEqual(Object.keys(COMBOS), Object.keys(E.PAIRS));
assert.equal(new Set(Object.values(E.PAIRS).flat()).size, 20);
for (const id of Object.values(E.PAIRS).flat()) assert(CARDS.some(c => c.id === id), id);
for (const k in E.PAIRS) assert(!E.active([E.PAIRS[k][0]], k) && E.active(E.PAIRS[k], k), k);
assert.equal(comboOf('gone', []), undefined);
{   // the Battery pack promises more room only where a rank brings more
  const { text } = CARDS.find(c => c.id === 'akku');
  for (let n = 1; n < 9; n++) assert.equal(text(n).includes('instead of 20'), E.room(n) > E.room(n - 1), `rank ${n}`);
  assert(text(4).startsWith('Each battery gives 3 instead of 1.') && text(4).includes('35'));
}

const S = board(12);
assert.equal(E.heatPerMove({ ...S, ...on('water'), moves: 4 }), 0);
assert(E.heatPerMove({ ...S, ...on('water'), moves: 3 }) > 0);
assert.equal(board(12, E.PAIRS.plant).energy, 12);
assert.equal(board(19, E.PAIRS.overkill).grid.filter(c => c.t === E.MAGNET).length, 1);
assert.equal(board(E.FROM.sector, E.PAIRS.clean).floor.filter(Boolean).length, board(E.FROM.sector, ['boot']).floor.filter(Boolean).length - Math.floor(board(E.FROM.sector, ['boot']).floor.filter(Boolean).length / 3));

// Combos inside a move: compare the same boards with one card and with both.
const total = (n, cards, value) => { let sum = 0; for (let r = 0; r < 60; r++) { const B = { ...build(n, r, []), cards, energy: 0, heat: 90 }; for (const m of E.moves(B)) sum += value(B, E.move(B, ...m)); } return sum; };
const gone = (B, m) => m.steps.filter(q => q.k === 'clear')[0].gone.length;
assert(total(12, E.PAIRS.volley, gone) > total(12, ['joy'], gone), 'volley');
assert(total(12, E.PAIRS.mixtape, (B, m) => m.S.energy) > total(12, ['tape'], (B, m) => m.S.energy), 'mixtape');
assert(total(12, E.PAIRS.drive, (B, m) => m.S.heat) < total(12, ['box'], (B, m) => m.S.heat), 'drive');
const viruses = (B, m) => m.S.grid.filter(c => c.t === E.SCANNER).length;
assert(total(E.FROM.virus, E.PAIRS.quarantine, viruses) < total(E.FROM.virus, ['wall'], viruses), 'quarantine');
{   // drag and drop, bypass
  const m = E.moves(board(60)).length && [...Array(63).keys()].map(i => [i, i + 1]), S = { ...board(60), heat: 50, free: 1 }, swap = m.find(q => E.canSlide(S, ...q));
  assert.deepEqual([[], E.PAIRS.drag].map(cards => E.slide({ ...S, cards }, ...swap).S.heat), [50, 50 - E.DRAG_COOL], 'drag');
  assert.deepEqual([['ups'], E.PAIRS.bypass].map(cards => E.slide({ ...S, cards, heat: 120 }, ...swap).S.heat), [60, 30], 'bypass');
}
// Autofire: only the match of the player shoots. In a chain reaction nothing goes that is not part of a line.
{
  let first = 0, later = 0;
  for (let r = 0; r < 40; r++) for (const m of E.moves(board(12))) {
    const B = { ...build(12, r, []), cards: Array(6).fill('joy') };
    if (!E.moves(B).some(q => `${q}` === `${m}`)) continue;
    let before = B;
    for (const q of E.move(B, ...m).steps) {
      const lines = new Set(E.groups(before.grid).flatMap(g => g.cells));
      if (q.k === 'clear' && !q.blasts.length) { const shot = q.gone.filter(g => !lines.has(g.i)).length; if (q.chain === 1) first += shot; else { assert.equal(shot, 0, `chain ${q.chain}`); later++; } }
      before = q.S;
    }
  }
  assert(first > 0 && later > 0, 'autofire');
}
// What the cards add to a new level is shown before the first move, and only then
{
  const all = ['boot', 'boot', 'defrag', 'tees', 'pad', 'himem', 'gfx', 'board', 'akku', 'psu'], names = S => gifts(S).map(q => q.name);
  for (let seed = 0; seed < 30; seed++) for (const n of [19, 45, 60, 100]) {
    const S = build(n, seed, all), [boot, tees, magnet] = gifts(S);
    assert(boot.cells.length === 2 && boot.cells.every(i => S.grid[i].s) && tees.cells.length === 1 && S.grid[tees.cells[0]].t === E.JOKER && S.grid[magnet.cells[0]].t === E.MAGNET);
    assert.equal(names(S).includes('Back door'), S.goals.some(g => g.k === 'sector'));
    assert.deepEqual([gifts(E.move(S, ...E.moves(S)[0]).S), gifts(build(n, seed, ['sink']))], [[], []]);
  }
  assert.deepEqual(gifts(build(17, 1, all)), []);   // bonus game
}
console.log('All combos work.');
