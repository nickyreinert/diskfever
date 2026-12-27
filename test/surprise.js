// Surprise me: random settings are always ones that can be picked, and always give a board that can be played. Usage: node test/surprise.js
import assert from 'node:assert/strict';
import { any, anyBoard, anyMini, anyRules } from '../js/surprise.js';
import { board } from '../js/challenge.js';
import { moves, won } from '../js/engine.js';
import { fits, readRules, duelBoard } from '../js/match.js';
import { SMALL_BOARD, FEWEST } from '../js/free.js';
import { MINIS } from '../js/minis.js';

const seen = {}, note = (what, v) => (seen[what] ||= new Set()).add(String(v));
for (let n = 0; n < 1500; n++) {
  const setup = anyBoard();
  assert(setup.board !== SMALL_BOARD && setup.tiles.length >= FEWEST && new Set(setup.tiles).size === setup.tiles.length);
  assert(moves(board('free', n, [], [], setup)).length, JSON.stringify(setup));
  const rules = anyRules();
  assert.equal(fits(rules), ''); assert.deepEqual(readRules(rules), rules, 'the other side takes them as they are');
  assert(moves(duelBoard(rules, n)).length);
  note('shape', setup.board); note('cols', setup.cols); note('mode', rules.mode); note('limit', rules.limit);
}
for (const k of Object.keys(MINIS)) for (let n = 0; n < 60; n++) {
  const setup = anyMini(k), S = board('minis', n, [], [], setup);
  assert(S.mini.k === k && !won(S)); note(k, k === 'scan' ? setup.w : setup.step);
}
assert(seen.shape.size === 8 && seen.cols.size === 5 && seen.mode.size === 3 && seen.limit.size === 3 && Object.keys(MINIS).every(k => seen[k].size >= 5), 'everything comes up');
assert(new Set(Array.from({ length: 200 }, () => any([1, 2, 3]))).size === 3);
console.log(`Surprise me: ${Object.entries(seen).map(([k, v]) => `${k} ${v.size}`).join(', ')}: ok`);
