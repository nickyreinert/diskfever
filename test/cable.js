// Checks the coax cable rule. Usage: node test/cable.js
import * as E from '../js/engine.js';
import { build } from '../js/levels.js';
import assert from 'node:assert';

const at = E.FROM.cable, { TERM, W } = E;
const quiet = S => { S.grid.forEach((c, i) => { if (c.t !== TERM) S.grid[i] = { id: c.id, t: (i % 2 + (i / W | 0) % 2 * 2) }; }); return S; };   // board without matches
const board = () => quiet({ ...build(at, 5, []), dir: 'down', back: undefined, flip: false, floor: Array(E.N).fill(0), heat: 50, energy: 20 });

for (let seed = 0; seed < 50; seed++) {
  const S = build(at, seed, []);
  assert(S.cable && E.linkUp(S) && E.moves(S).length, 'every first cable level starts connected');
  for (let n = 1; n < at; n++) assert(!build(n, seed, []).cable, 'no cable before its level');
  assert(!build(100, seed, []).cable, 'no cable in boss levels');
}
const later = [...Array(400).keys()].filter(k => build(at + 1 + k, k, []).cable).length;
assert(later > 30 && later < 160, `cable in some later levels only: ${later} of 400`);

const S = board(), [a, b] = S.cable, [c, d] = [a + 3, a + 4];
assert(!E.legal(S, a, a + 1) && !E.legal(S, a, a - W), 'terminators cannot be swapped');
assert(!E.canUse(S, E.TOOLS[0], a), 'tweezers cannot take a terminator');

// Up: a cleared tile on the cable cools, one next to it does not. Terminators stay where they are.
assert.equal(E.use(S, E.TOOLS[0], c).steps.find(q => q.k === 'clear').S.heat, 50 - E.LINK_COOL);
assert.equal(E.use(S, E.TOOLS[0], c - W).steps.find(q => q.k === 'clear').S.heat, 50);
const below = E.use(S, E.TOOLS[0], a + W).S;
assert(below.grid[a].t === TERM && below.grid[a].id === S.grid[a].id, 'terminators do not fall');

// Down: a blast knocks one off, every move heats more, clearing the open end repairs it.
const lit = board();
lit.grid[a + W + 1].s = 'bomb';
const down = E.use(lit, E.TOOLS[0], a + W + 1).S;
assert(!E.linkUp(down) && down.grid[a].t !== TERM && down.grid[b].t === TERM, 'a blast knocks one terminator off');
assert.equal(E.heatPerMove(down), E.heatPerMove(lit) + E.LINK_HEAT + down.grid.filter(q => q.hot).length);
assert(E.linkUp(E.use(down, E.TOOLS[0], a).S), 'clearing the open end repairs the network');

// A match on the open end repairs it too, and a special tile made there moves over.
const four = board();
four.grid[a] = { id: 9001, t: 5 };
for (const i of [a + 1, a + 2]) four.grid[i].t = 5;
four.grid[c - W].t = 5;
const fixed = E.move(four, c - W, c).steps.find(q => q.k === 'clear').S;
assert(E.linkUp(fixed) && fixed.grid[c].s === 'row', 'match of four over the open end');
assert(d < b);
console.log('The coax cable works.');
