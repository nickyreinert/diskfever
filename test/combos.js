// Checks every card combo against the same board without it. Usage: node test/combos.js
import * as E from '../js/engine.js';
import { build } from '../js/levels.js';
import { CARDS, COMBOS, comboOf } from '../js/cards.js';
import assert from 'node:assert';

const on = k => ({ cards: E.PAIRS[k] });
const board = (n, cards = []) => build(n, 5, cards);
assert.deepEqual(Object.keys(COMBOS), Object.keys(E.PAIRS));
assert.equal(new Set(Object.values(E.PAIRS).flat()).size, 18);
for (const id of Object.values(E.PAIRS).flat()) assert(CARDS.some(c => c.id === id), id);
for (const k in E.PAIRS) assert(!E.active([E.PAIRS[k][0]], k) && E.active(E.PAIRS[k], k), k);
assert.equal(comboOf('ups', []), undefined);

const S = board(12);
assert.equal(E.heatPerMove({ ...S, ...on('water'), moves: 4 }), 0);
assert(E.heatPerMove({ ...S, ...on('water'), moves: 3 }) > 0);
assert.equal(E.heatPerMove({ ...S, ...on('sprint'), moves: 1 }), 0);
assert(E.heatPerMove({ ...S, ...on('sprint'), moves: 2 }) > 0);
assert.equal(board(12, E.PAIRS.plant).energy, 12);
assert.equal(board(19, E.PAIRS.overkill).grid.filter(c => c.t === E.MAGNET).length, 1);
assert.equal(board(13, E.PAIRS.clean).floor.filter(Boolean).length, board(13, ['boot']).floor.filter(Boolean).length - Math.floor(board(13, ['boot']).floor.filter(Boolean).length / 3));

// Combos inside a move: compare the same boards with one card and with both.
const total = (n, cards, value) => { let sum = 0; for (let r = 0; r < 60; r++) { const B = { ...build(n, r, []), cards, energy: 0, heat: 90 }; for (const m of E.moves(B)) sum += value(B, E.move(B, ...m)); } return sum; };
const gone = (B, m) => m.steps.filter(q => q.k === 'clear')[0].gone.length;
assert(total(12, E.PAIRS.volley, gone) > total(12, ['joy'], gone), 'volley');
assert(total(12, E.PAIRS.mixtape, (B, m) => m.S.energy) > total(12, ['tape'], (B, m) => m.S.energy), 'mixtape');
assert(total(12, E.PAIRS.drive, (B, m) => m.S.heat) < total(12, ['box'], (B, m) => m.S.heat), 'drive');
const viruses = (B, m) => m.S.grid.filter(c => c.t === E.VIRUS).length;
assert(total(21, E.PAIRS.quarantine, viruses) < total(21, ['wall'], viruses), 'quarantine');
console.log('All combos work.');
