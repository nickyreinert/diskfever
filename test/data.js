// Big data: every cleared tile, special tile and zip bomb is counted once, and the clock knows hours, days and sittings. Usage: node test/data.js
import assert from 'node:assert/strict';
const box = {};
globalThis.localStorage = { getItem: k => box[k] ?? null, setItem: (k, v) => { box[k] = v; } };
const E = await import('../js/engine.js');
const { build } = await import('../js/levels.js');
const { perform } = await import('../js/record.js');
const { data, keepData, tally, clock, streak, span } = await import('../js/data.js');

const d = data(), sum = o => Object.values(o).reduce((a, b) => a + b, 0), sure = { tiles: 0, lock: 0, floor: 0, moves: 0, loops: 0, armed: 0 };
for (let seed = 1; seed <= 12; seed++) for (const level of [18, 31, 55, 66]) {
  let S = build(level, seed, ['gfx', 'board'], []);
  for (let n = 0; n < 30 && !E.won(S) && !E.crashed(S); n++) {
    const act = ['swap', ...E.moves(S).at(-1 - n % 3 % E.moves(S).length)], { S: next, steps } = perform(S, 'main', act), gone = steps.flatMap(q => q.gone || []);
    tally(d, S, steps, act);
    sure.moves++; sure.tiles += gone.filter(g => g.t !== 'lock').length; sure.lock += gone.filter(g => g.t === 'lock').length;
    sure.floor += E.left(S, { k: 'sector' }) - E.left(next, { k: 'sector' }); sure.armed += steps.filter(q => q.k === 'armed').length; sure.loops += steps.some(q => q.k === 'loop');
    S = next;
  }
}
assert.deepEqual([sum(d.tiles), d.broken.lock || 0, d.acts.swap, d.made.loop || 0, d.fired.loop || 0], [sure.tiles, sure.lock, sure.moves, sure.armed, sure.loops]);
assert(d.broken.floor >= sure.floor && sure.floor > 0, 'a wall that grows again hides nothing');
assert(['row', 'col', 'bomb'].every(k => d.made[k] && d.fired[k]) && d.made.loop, 'all kinds of special tiles came up');
assert(sum(d.chains) < sure.moves && Object.keys(d.chains).every(n => n > 1));

for (const [x, y] of [['row', 'col'], ['row', 'bomb'], ['bomb', 'bomb'], ['m', 'm'], ['m', 'row']]) {   // both count, although they go off as one
  const S = build(31, 3, [], []), q = data(), [a, b] = [27, 28];
  S.floor.fill(0);
  for (const [i, k] of [[a, x], [b, y]]) S.grid[i] = { id: S.grid[i].id, t: k === 'm' ? 'm' : S.grid[i].t, ...(k !== 'm' && { s: k }) };
  const { steps } = perform(S, 'main', ['swap', a, b]); tally(q, S, steps, ['swap', a, b]);
  for (const k of [x, y].map(v => v === 'm' ? 'magnet' : v)) assert(q.fired[k] >= [x, y].filter(v => (v === 'm' ? 'magnet' : v) === k).length, `${x} and ${y}`);
  assert(!q.fired.cross && q.acts.pair === 1);
}
assert(!d.fired.cross);

const at = (day, h, m = 0) => +new Date(2026, 11, day, h, m), t = data();
clock(t, 40, at(24, 23, 58), at(24, 23)); clock(t, 100, at(25, 0, 1), at(24, 23)); clock(t, 60, at(26, 9), at(26, 9)); clock(t, 5, at(29, 9), at(29, 9)); clock(t, 0, at(31, 9), at(31, 9));
assert.deepEqual([t.hours[23], t.hours[0], t.hours[9]], [40, 100, 65]);
assert.deepEqual(t.days, { '2026-12-24': 40, '2026-12-25': 100, '2026-12-26': 60, '2026-12-29': 5 }, 'no time, no day');
assert.deepEqual(t.longest, { s: 61 * 60, day: '2026-12-25' });
assert.equal(streak(t.days), 3); assert.equal(streak({}), 0); assert.equal(streak({ '2026-03-28': 1, '2026-03-29': 1, '2026-03-30': 1 }), 3, 'the clock change is no gap');
assert.deepEqual([45, 700, 3700].map(s => span(s).replaceAll('\u00a0', ' ')), ['45 s', '11 min', '1 h 1 min']);
keepData(t); assert.deepEqual(data(), t); box['pwned.data'] = '{broken'; assert.equal(data().longest.s, 0);
console.log('Big data: ok');
