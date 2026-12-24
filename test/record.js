// Recordings: every kind of game plays again exactly, also from storage, and records and kept games are filed as they should. Usage: node test/record.js
import assert from 'node:assert/strict';
const box = {};
globalThis.localStorage = { getItem: k => box[k] ?? null, setItem: (k, v) => { box[k] = v; } };
const E = await import('../js/engine.js');
const { build } = await import('../js/levels.js');
const { freeBoard, TILES } = await import('../js/free.js');
const { board } = await import('../js/challenge.js');
const { derive, history } = await import('../js/progress.js');
const { typical } = await import('../js/workshop.js');
const { taped } = await import('../js/rewind.js');
const { coach } = await import('../js/coach.js');
const R = await import('../js/record.js');

const same = (a, b, text) => assert.equal(JSON.stringify(a), JSON.stringify(b), text);
const used = new Set();
function play(mode, start, seed, length) {
  const rec = R.begin(start, mode, 'test');
  let S = start;
  for (let n = 0; n < length && !E.won(S) && !E.crashed(S); n++) {
    const list = E.moves(S), solid = S.grid.findIndex(E.plain), can = id => E.canUse(S, E.TOOLS.find(t => t.id === id), solid);
    const act = mode !== 'free' && n % 7 === 6 && taped(S) ? ['rewind'] : mode !== 'free' && n === 9 && E.owns(S, 'robot') && !S.robot ? ['robot'] : mode === 'main' && n === 11 && E.owns(S, 'ai') && !S.mind ? ['mind', 'chain']
      : mode !== 'free' && n % 5 === 4 && can('spray') ? ['spray'] : mode !== 'free' && n % 5 === 3 && can('pick') ? ['pick', solid] : ['swap', ...list[(n * 7 + seed) % list.length]];
    const { S: next, steps } = R.perform(S, mode, act);
    R.note(rec, S, next, steps, act); R.noteMove(rec, S, next, steps, act); used.add(act[0]);
    S = next; rec.t += 2;
    if (mode === 'free') for (let k = 0; k < n % 13; k++) { S = R.wait(S, 1); rec.t++; R.noteSecond(rec); }
  }
  let T = JSON.parse(JSON.stringify(rec.start));
  for (const act of JSON.parse(JSON.stringify(rec.acts))) { T = R.again(rec, T, act).S; assert.equal(T.score, act[1], 'the points on the way'); }
  same(T, S, `${mode}, seed ${seed}: played again exactly`);
  R.file(rec);
  return rec;
}
const all = [];
for (let s = 1; s <= 5; s++) {
  const p = derive(history(60, true, s));
  all.push(play('free', freeBoard({ board: s % 3 ? 0 : 3, cols: 8 - s % 3, rows: 7, tiles: TILES.slice(0, 4) }, s), s, 30));
  for (const mode of ['endless', 'timed']) all.push(play(mode, board(mode, s, p.cards, typical(60)), s, 25));
  for (const n of [44, 63, 66, 92]) all.push(play('main', build(n, s, p.cards, typical(n)), s, 25));
}
for (const k of ['swap', 'rewind', 'robot', 'mind', 'spray', 'pick', ]) assert(used.has(k), `${k} was tried`);

const { modes } = R.stats();
for (const mode of ['free', 'endless', 'timed', 'main']) {
  const mine = all.filter(r => r.mode === mode), { games, moves, tops } = modes[mode], max = k => Math.max(...mine.map(r => r[k]));
  assert.deepEqual([games, moves, tops.score.value, tops.moves.value, tops.chain.value], [mine.length, mine.reduce((a, r) => a + r.moves, 0), max('score'), max('moves'), max('chain')], mode);
  for (const k of ['chain', 'burst']) {   // the single move alone brings the same result
    const [act] = tops[k].acts, { S, steps } = R.again(tops[k], tops[k].start, act);
    assert.equal(k === 'chain' ? Math.max(...steps.map(q => q.chain || 0)) : S.score - tops[k].start.score, tops[k].value, `${mode}: ${k}`);
  }
}
const [rec] = all;
R.file(rec);
assert.equal(R.stats().modes.free.games, 5, 'a game counts once');
assert.equal(R.scoreAt(rec, -1), 0); assert.equal(R.scoreAt(rec, 1e6), rec.score);
R.keep(rec); R.keep(rec); assert.equal(R.stats().kept.length, 1); R.drop(rec.id); assert.equal(R.stats().kept.length, 0);

// The coach plays fair: another row of random numbers changes nothing about its advice, and its move is allowed
for (const { start } of all) {
  const a = coach(start);
  assert(E.legal(start, ...a.m));
  assert.deepEqual(coach({ ...start, rng: start.rng + 12345 }), a);
}
console.log(`${all.length} games recorded and played again, ${Math.round(JSON.stringify(rec).length / 1000)} KB for ${rec.moves} moves: ok`);
