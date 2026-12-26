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

// Live: a cleared tile on the cable heats, one next to it does not. Terminators stay where they are.
const heat = q => q.steps.find(q => q.k === 'clear').S.heat;
assert.equal(heat(E.use(S, E.TOOLS[0], c)), 50 + E.LINK_HEAT);
assert.equal(heat(E.use(S, E.TOOLS[0], c - W)), 50);
const below = E.use(S, E.TOOLS[0], a + W).S;
assert(below.grid[a].t === TERM && below.grid[a].id === S.grid[a].id, 'terminators do not fall');

// A move adds the heat of the cable on top of its own, but none if it has none of its own: fans in line stay cool
const three = t => { const S = board(); for (const i of [c, d, d + 1 - W]) S.grid[i].t = t; return E.move(S, d + 1 - W, d + 1); };
assert.equal(heat(three(E.BAT)), 50 + E.heatPerMove(S) + 3 * E.LINK_HEAT, 'three on the cable');
assert(heat(three(E.FAN)) < 50, 'fans on the cable');

// Dead: a blast knocks one terminator off without any heat from the cable, and it never comes back.
const lit = board();
lit.grid[a + W + 1].s = 'bomb';
const cut = E.use(lit, E.TOOLS[0], a + W + 1), dead = cut.S;
assert(!E.linkUp(dead) && dead.grid[a].t !== TERM && dead.grid[b].t === TERM, 'a blast knocks one terminator off');
assert.equal(heat(cut), 50, 'the blast that cuts it adds no heat');
assert.equal(E.heatPerMove(dead), E.heatPerMove(lit) + dead.grid.filter(q => q.hot).length);
const after = E.use({ ...dead, heat: 50, energy: 20 }, E.TOOLS[0], a);
assert(!E.linkUp(after.S) && heat(after) <= 50, 'a dead cable stays dead and adds no heat');
assert(d < b);
console.log('The SCSI cable works.');
