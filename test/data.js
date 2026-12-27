// Big data: every cleared tile, special tile and zip bomb is counted once, and the clock knows hours, days and sittings. Usage: node test/data.js
import assert from 'node:assert/strict';
const box = {};
globalThis.localStorage = { getItem: k => box[k] ?? null, setItem: (k, v) => { box[k] = v; } };
const E = await import('../js/engine.js');
const { build } = await import('../js/levels.js');
const { perform } = await import('../js/record.js');
const { data, keepData, tally, clock, streak, span } = await import('../js/data.js');

const { visits } = await import('../js/progress.js');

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

{   // by area: the same tiles, and all heat that went away. Rewind does not cool, and without an area nothing is counted
  const q = data(); let S = { ...build(55, 2, [], []), heat: 60 }, cooled = 0;
  for (let n = 0; n < 12 && !E.won(S) && !E.crashed(S); n++) {
    const act = ['swap', ...E.moves(S)[0]], { S: next, steps } = perform(S, 'main', act);
    let heat = S.heat; for (const s of steps) { cooled += Math.max(0, heat - s.S.heat); heat = s.S.heat; }
    tally(q, S, steps, act, 6); S = next;
  }
  assert(cooled > 0); assert.deepEqual([q.areas[6].tiles, q.areas[6].cooled], [sum(q.tiles), cooled]);
  tally(q, { ...S, heat: 90 }, [{ k: 'rewind', S: { ...S, heat: 10 } }], ['rewind'], 7); clock(q, 30, Date.now(), Date.now(), 7); clock(q, 30, Date.now(), Date.now());
  assert.deepEqual([q.areas[7], Object.keys(d.areas)], [{ s: 30 }, []]);
}
{   // how often each level was played
  const log = [{ win: 1 }, { crash: 1 }, { crash: 1 }, { win: 1 }, { lost: 3, tries: [2, 3, 3] }, { crash: 1 }];
  assert.deepEqual(visits(log, { 2: [5, 5, 4, 1], 1: [3, 3, 3], 2.1: [4, 4, 1, 1], '2r': [1, 1, 1] }, { 1: 2 }), { 1: { won: 3, crashed: 2, mind: 0 }, 2: { won: 6, crashed: 3, mind: 2 }, 3: { won: 0, crashed: 3, mind: 0 } });
  assert.deepEqual(visits([{ start: 2 }, { win: 1 }, { win: 1 }, { win: 1 }]), { 3: { won: 1, crashed: 0, mind: 0 } }, 'skipped levels were not played');
}

const at = (day, h, m = 0) => +new Date(2026, 11, day, h, m), t = data();
clock(t, 40, at(24, 23, 58), at(24, 23)); clock(t, 100, at(25, 0, 1), at(24, 23)); clock(t, 60, at(26, 9), at(26, 9)); clock(t, 5, at(29, 9), at(29, 9)); clock(t, 0, at(31, 9), at(31, 9));
assert.deepEqual([t.hours[23], t.hours[0], t.hours[9]], [40, 100, 65]);
assert.deepEqual(t.days, { '2026-12-24': 40, '2026-12-25': 100, '2026-12-26': 60, '2026-12-29': 5 }, 'no time, no day');
assert.deepEqual(t.longest, { s: 61 * 60, day: '2026-12-25' });
assert.equal(streak(t.days), 3); assert.equal(streak({}), 0); assert.equal(streak({ '2026-03-28': 1, '2026-03-29': 1, '2026-03-30': 1 }), 3, 'the clock change is no gap');
assert.deepEqual([45, 700, 3700].map(s => span(s).replaceAll('\u00a0', ' ')), ['45 s', '11 min', '1 h 1 min']);
keepData(t); assert.deepEqual(data(), t); box['pwned.data'] = '{broken'; assert.equal(data().longest.s, 0);
{   // the wins of a level side by side: the old best comes along, and the best one is never dropped
  const { noteRun, bestOf } = await import('../js/data.js'), d = data();
  noteRun(d, '6', { at: 1, moves: 3, heat: 0, s: 20, score: 90 }, [5, 7, 4]);
  assert.deepEqual(d.runs['6'], [{ moves: 5, heat: 7, n: 4 }, { at: 1, moves: 3, heat: 0, s: 20, score: 90 }]);
  assert.equal(bestOf(d.runs['6'], 's', Math.min), 20, 'the old one has no time');
  for (let at = 2; at < 60; at++) noteRun(d, '6', { at, moves: 9, heat: 0, s: 9, score: 1 });
  assert(d.runs['6'].length === 30 && d.runs['6'].some(q => q.moves === 3) && d.runs['6'].at(-1).at === 59);
  noteRun(d, '6r', { at: 1, moves: 1 }); assert.equal(d.runs['6r'].length, 1);
}
console.log('Big data: ok');
