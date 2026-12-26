// Checks the tiles that join later: their worlds, their first levels and every ability. Usage: node test/tiles.js
import * as E from '../js/engine.js';
import { build, kinds, world, newTileAt, isBonus, isBoss } from '../js/levels.js';
import { WORLDS } from '../js/worlds.js';
import { derive, fallBack, toCode, fromCode } from '../js/progress.js';
import assert from 'node:assert/strict';
// guide.js draws its pictures when it loads: a stand-in for the canvas is enough here
const pen = new Proxy({}, { get: (_, k) => k === 'getImageData' ? () => ({ data: [] }) : () => {}, set: () => true });
globalThis.document = { createElement: () => ({ getContext: () => pen }) };
const { TILE, strangers, tour } = await import('../js/guide.js');

const { FROM, NEW, KIN, W, N, DISK, CHIP, JOY, TAPE, FAN, BAT, PATCH, SPEAKER, TAB, MONITOR, WORM, BUFFER, PAUSE, JOKER, MOUSE, LOG, SCANNER } = E, PICK = E.TOOLS[0];
const FAMILIES = [DISK, CHIP, JOY, TAPE];

// Worlds: at most six kinds, one per family, fans where there is heat, energy where there are tools
for (let n = 1; n <= 160; n++) {
  const list = kinds(n), family = list.map(E.kin);
  assert(list.length <= 6 && new Set(family).size === list.length && FAMILIES.every(t => family.includes(t)), `level ${n}: ${list}`);
  if (isBonus(n)) { assert.deepEqual(list, FAMILIES); continue; }
  if (n >= FROM.heat) assert(list.includes(FAN), `fans in level ${n}`);
  if (n >= FROM.tools) assert(family.includes(BAT), `energy in level ${n}`);
  for (const [k, t] of Object.entries(NEW)) if (n < FROM[k]) assert(!world(n).includes(t), `${k} too early in level ${n}`);
  for (let seed = 0; seed < 8; seed++) {
    const S = build(n, seed, []);
    assert(E.moves(S).length && !E.groups(S.grid).length && !E.won(S), `level ${n} is playable`);
    assert(S.grid.every(c => typeof c.t !== 'number' || S.types.includes(c.t) || (c.t === JOKER && S.wild)), `level ${n} holds only its own tiles`);
    assert(!S.boss || list.includes(S.boss.weak));
  }
}
assert.deepEqual([kinds(4), kinds(5), kinds(9), kinds(11)], [FAMILIES, [...FAMILIES, FAN], [...FAMILIES, FAN, BAT], [...FAMILIES, FAN, BAT]], 'the first world stays as it was');
assert.equal(new Set(WORLDS.map((_, i) => kinds(i * 10 + 10) + world(i * 10 + 10))).size, WORLDS.length, 'every world has its own mix');

// First levels: alone, calm, in the world of the table, with an explanation of at most two sentences
for (const [k, t] of Object.entries(NEW)) {
  const n = FROM[k], home = WORLDS[Math.floor((n - 1) / 10)];
  assert(newTileAt(n) === t && Object.values(FROM).filter(v => v === n).length === 1 && !isBonus(n) && !isBoss(n), k);
  assert(home.news.some(q => q.t === t && q.first === n) && home.tiles.includes(t), `${k} lives in ${home.name}`);
  assert(TILE[t].split(/[.!?](?: |$)/).filter(q => q.length > 20).length <= 2 && !tour({ level: n }).length, k);
  for (let seed = 0; seed < 20; seed++) {
    const S = build(n, seed, []);
    assert(S.grid.some(c => c.t === t) && S.goals.every(g => g.k === 'collect') && !S.flip && !S.spark && !S.cable && S.dir === 'down' && !S.grid.some(c => c.lock), k);
    assert(t === BUFFER || t === JOKER || S.goals.some(g => g.t === t), `${k} is wanted`);
    assert(strangers(S, []).includes(t) && strangers(S, []).length <= 2 && !strangers(S, Object.values(NEW)).length);
  }
}
assert(Math.max(...Object.entries(NEW).filter(([k]) => k !== 'monitor').map(([k]) => FROM[k])) >= 70, 'something new until level 75');

// Special tiles: one of each lies on the board, and Atto points at each on its own
for (let seed = 0; seed < 50; seed++) {
  const S = build(FROM.special, seed, []), looks = tour(S).map(q => q.look(S));
  assert.deepEqual(looks.map(l => l.length), [1, 1, 1, 3]);
  assert.deepEqual(looks.slice(0, 3).map(([i]) => S.grid[i].s || S.grid[i].t), ['row', 'bomb', E.MAGNET]);
  assert(E.moves(S).length && !E.groups(S.grid).length && !E.won(S));
}

// Board without matches. put: { cell: tile }
const bare = (change = {}, put = {}) => {
  const S = { ...build(60, 5, []), types: [0, 1, 2, 3, 4, 5], wild: 0, dir: 'down', back: undefined, flip: false, spark: 0, cable: undefined, boss: null, floor: Array(N).fill(0), goals: [{ k: 'collect', t: 0, have: 0, need: 99 }], heat: 50, energy: 5, ...change };
  S.grid = S.grid.map((c, i) => ({ id: c.id, t: i % 2 + (i / W | 0) % 2 * 2 }));
  for (const i in put) S.grid[i] = { id: S.grid[i].id, ...(put[i].t === undefined ? { t: put[i] } : put[i]) };
  return S;
};
// Three of kind t in the lowest row at 56, 57, 58: the third comes from above, where tile up was swapped away.
const line = (t, change, put) => { const S = bare(change, { 56: t, 57: t, 50: t, 58: 0, ...put }); assert(E.legal(S, 50, 58)); return E.move(S, 50, 58); };
const clear = turn => turn.steps.find(q => q.k === 'clear'), did = (turn, t) => clear(turn).did.find(d => d.t === t);

// T-pieces
{
  const g = (...row) => E.groups(row.map(t => ({ t }))).map(q => [q.t, q.cells.join('')]);
  assert.deepEqual(g(1, JOKER, 1, 0, 0, 2, 0, 0), [[1, '012']]);
  assert.deepEqual(g(1, 1, JOKER, 0, 0, 2, 0, 1), [[1, '012'], [0, '234']]);
  assert.deepEqual(g(JOKER, JOKER, 1, 0, 2, 0, 2, 0), [[1, '012']]);
  assert.deepEqual(g(1, JOKER, 0, 2, 0, 1, 0, 1), []);
  assert.deepEqual(g(1, JOKER, 1, 1, 1, 0, 2, 0), [[1, '01234']]);
  const S = bare({}, { 56: DISK, 57: JOKER, 58: 1, 50: DISK });
  assert.equal(E.move(S, 50, 58).S.goals[0].have >= 3, true, 'it counts as the kind of its line');
}
// Mouse: free swaps
{
  const S = line(PATCH).S, pair = [0, 1];
  assert.equal(S.free, 1);
  const free = bare({ free: 1 });
  assert(!E.legal(free, ...pair) && E.canSlide(free, ...pair) && !E.canSlide({ ...free, free: 0 }, ...pair) && !E.canSlide(free, 0, 2));
  const same = (more, t = 4) => E.canSlide({ ...free, grid: free.grid.map((c, i) => i < 2 ? { ...c, t: i ? t : 4, ...(i && more) } : c) }, ...pair);
  for (const more of [{}, { s: 'loop' }, { hot: 1 }, { n: 2 }, { full: 1 }]) assert(!same(more) && same(more, 3), 'no free swap for two of the same kind, whatever else is on them');
  const after = E.slide(free, ...pair).S;
  assert.deepEqual([after.free, after.heat, after.moves, after.grid[0].t, after.grid[1].t], [0, 50, free.moves, 1, 0]);
  assert(!E.canSlide(bare({ free: 1 }, { 0: { t: 0, lock: 1 } }), 0, 1) && !E.canSlide(bare({ free: 1, popups: [0] }), 0, 1), 'locked and covered tiles stay');
  assert.equal(line(PATCH, { free: E.MAX_FREE }).S.free, E.MAX_FREE);
}
// Modem: the other side of the same row
{
  const turn = line(TAB);
  assert.deepEqual(did(turn, TAB).cells, [63, 62, 61]);
  assert([61, 62, 63].every(i => clear(turn).gone.some(g => g.i === i)));
  assert(!clear(line(TAB, { mail: 1, dir: 'up' }, { 62: { t: LOG } })).gone.some(g => g.i === 62), 'letters stay');
}
// Printer: copies the tile it was swapped with, only by hand
{
  const turn = line(WORM, {}, { 58: FAN }), { cells } = did(turn, WORM);
  assert.equal(cells.length, E.COPIES);
  assert(cells.every(i => clear(turn).S.grid[i].t === FAN));
  assert.equal(did(line(WORM, {}, { 58: { t: 0, s: 'row' } }), WORM)?.cells.length || 0, 0, 'special tiles cannot be copied');
}
// Monitor: dark, then warm, then a blast
{
  const S = clear(line(SPEAKER)).S;
  assert.deepEqual(S.grid.filter(c => c?.full).map(c => c.t), [SPEAKER]);
  const bang = clear(line(SPEAKER, {}, { 56: { t: SPEAKER, full: 1 } })).S;
  assert.deepEqual([bang.grid.filter(c => c?.full).length, bang.grid.filter(c => c?.s === 'bomb').length], [0, 1]);
}
// Pager and memory: only for the next move
{
  const calm = line(PAUSE).S;
  assert.deepEqual([E.lasts(calm, 'still'), E.heatPerMove(calm), E.heatPerMove({ ...calm, moves: calm.moves + 1 }) > 0], [1, 0, true]);
  const boss = { hp: 500, max: 500, rank: 3, weak: BAT, name: 'x', acts: ['heat'], plan: { act: 'heat', in: 1 } };
  const go = still => line(DISK, { moves: 4, still, boss, goals: [{ k: 'boss' }] });
  assert.deepEqual([go(5), go(4)].map(q => q.steps.some(s => s.k === 'boss')), [false, true], 'nobody attacks');
  const have = twice => clear(line(DISK, { moves: 4, twice })).S.goals[0].have;
  assert.deepEqual([have(5), have(4)], [6, 3]);
  assert.equal(E.lasts(line(MONITOR).S, 'twice'), 1);
  assert.equal(clear(line(FAN, { moves: 4, twice: 5, heatStep: 0 })).S.heat, 50 - 18);
}
// Laser: charges next to clears, gives what it holds
{
  const near = clear(line(DISK, {}, { 48: BUFFER, 59: { t: BUFFER, n: 3 }, 0: BUFFER })).S.grid;
  assert.deepEqual([near[48].n, near[59].n, near[0].n], [1, 3, undefined]);
  const energy = (...n) => clear(line(BUFFER, {}, { 56: { t: BUFFER, n: n[0] }, 57: { t: BUFFER, n: n[1] }, 50: { t: BUFFER, n: n[2] } })).S.energy;
  assert.deepEqual([energy(0, 0, 0), energy(1, 2, 3)], [5, 11]);
}
// Energy stops at 20, and the first three ranks of the battery pack make room for 5 more each
{
  const full = ranks => clear(line(BAT, { cards: Array(ranks).fill('akku'), energy: 19.5 + 5 * Math.min(ranks, 3) })).S.energy;
  assert.deepEqual([0, 1, 2, 6].map(full), [20, 25, 30, 35]);
}
// The weak spot of a boss: a magnet hurts it three times per tile as well, but a locked tile only opens
{
  const hit = lock => { const S = bare({ boss: { ...build(50, 5, []).boss, weak: WORM, hp: 500, max: 500 } }, { 27: E.MAGNET, 28: WORM, 1: { t: WORM, ...(lock && { lock }) }, 14: WORM }); return 500 - clear(E.move(S, 27, 28)).S.boss.hp; };
  assert.deepEqual([hit(0), hit(1)], [9, 6]);
}
// Mouse: a match gives a line drag. The line turns round, what leaves on one side comes back on the other, and whatever fits then is cleared
{
  assert.equal(clear(line(MOUSE)).S.drags, 1);
  assert.equal(line(MOUSE, { drags: E.MAX_DRAGS }).S.drags, E.MAX_DRAGS);
  let drags = 0;
  for (let seed = 1; seed <= 60; seed++) {
    const S = { ...build(66, seed, []), drags: 1 };
    for (const axis of ['row', 'col']) for (let k = 0; k < W; k++) {
      const i = axis === 'row' ? k * W + 3 : 2 * W + k, way = E.track(S, i, axis), stuck = [...Array(W).keys()].map(j => axis === 'row' ? k * W + j : j * W + k).some(j => S.grid[j].lock || [SCANNER, E.TERM].includes(S.grid[j].t) || E.blocked(S, j));
      assert.equal(!way, stuck, 'a line with something stuck in it does not move');
      if (!way) continue;
      for (const n of [1, -3, 7]) {
        const { S: T, steps } = E.shift(S, i, axis, n), moved = steps[0].S;
        way.forEach((j, at) => assert.equal(moved.grid[way[(at + n + W) % W]].id, S.grid[j].id));
        assert(moved.grid.every((c, j) => way.includes(j) || c.id === S.grid[j].id) && T.moves === S.moves && moved.drags === 0);
        assert(!E.groups(T.grid).length && (E.won(T) || E.moves(T).length), 'the board is ready for the next move');
        drags++;
      }
    }
  }
  assert(drags > 500, `${drags} drags`);
  const holes = bare({ drags: 1 }, { 0: { t: E.HOLE }, 7: { t: E.HOLE } });
  assert.deepEqual(E.track(holes, 3, 'row'), [1, 2, 3, 4, 5, 6], 'holes at the edge are left out');
}
// Code: a normal tile that takes the place of the chips. A match gives one, each tile more another one. Old levels still mine it next to a match
assert.deepEqual([line(E.CODE, { code: 0 }), line(MONITOR, { code: 0 }), line(TAB, { code: 0 }), line(MONITOR, { code: 0 }, { 49: { t: E.OLD_CODE } })].map(r => r.S.code), [1, 1, 0, 2]);
assert.equal(line(E.CODE, { code: 0 }, { 59: E.CODE }).S.code, 2);
for (let n = 1; n < 130; n++) if (!isBonus(n)) assert.equal(kinds(n).includes(CHIP) || !kinds(n).some(t => t === E.CODE || t === MONITOR), n < E.FROM.workshop, `level ${n}`);
// Families: cards count the later tiles too
assert.equal(clear(line(TAB, { cards: ['tape'] })).S.energy >= 6, true);
// Cards
{
  const S = build(80, 3, ['pad', 'pad', 'himem', 'tees']);
  assert.deepEqual([S.free, E.lasts(S, 'twice')], [2, 1]);
  assert(build(64, 3, ['tees', 'tees']).grid.filter(c => c.t === JOKER).length === 2);
}
// Log: a tile is explained once, also after falling back and in save codes
{
  const log = [{ win: 1 }, { win: 1 }, { win: 1 }, { win: 1 }, { win: 1 }, { met: PATCH }, { win: 1 }];
  assert.deepEqual([derive(log).met, derive(fallBack(log)).met, derive(log).choosing], [[PATCH], [PATCH], true]);
  assert.equal(derive([...log.slice(0, 4), { met: PATCH }]).choosing, true);
  const save = { game: { seed: 1, log, run: null }, best: { level: 7, score: 6 }, awards: [] };
  assert.deepEqual(fromCode(toCode(save)), save);
  for (const met of [0, 99, '7', null]) assert.equal(fromCode(toCode({ ...save, game: { seed: 1, log: [{ met }] } })), null);
}
// A game saved before the new tiles goes on with its own ones
{
  const { free, twice, wild, ...old } = build(14, 3, []);
  old.types = [0, 1, 2, 3, 4, 5]; old.grid = old.grid.map((c, i) => ({ id: c.id, t: [0, 1, 2, 3, 4, 5][(i + (i >> 3) * 2) % 6] }));
  E.settle(old);
  let S = old;
  for (let k = 0; k < 12 && !E.won(S) && E.moves(S).length; k++) S = E.move({ ...S, heat: 0 }, ...E.moves(S)[0]).S;
  assert(S.moves > 0 && S.grid.every(c => c.t < 6 || typeof c.t === 'string') && !E.canSlide(S, 0, 1) && S.heat >= 0);
}
console.log('Worlds, first levels and all abilities of the new tiles work.');
