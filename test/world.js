// Act three, the world: the map, every region once and in any order, what the regions give, old saves, falling back, save codes. Usage: node test/world.js
import assert from 'node:assert/strict';
import { WORLD, SERVER } from '../js/engine.js';
import { build, areaOf, span, isBoss, isBonus, sectorName } from '../js/levels.js';
import { derive, fallBack, history, toCode, fromCode, BACKUPS } from '../js/progress.js';
import { stepAt, position, route, conquered, nodeAt, armed, single } from '../js/map.js';
import { REGIONS, CELLS, CENTRES, WIDE, HIGH, WORTH, bots, gift, inWorld, regionAt } from '../js/world.js';
import { begin, before } from '../js/replay.js';

const wins = n => Array.from({ length: n }, () => ({ win: 10 })), ALL = REGIONS.map((_, i) => i);
// The map: all rows are as long, every region has land, its middle lies on it and is found again from there
assert.equal(REGIONS.length, WORLD.last - WORLD.first + 1);
assert(CELLS.every(row => row.length === WIDE) && CELLS.length === HIGH);
assert.deepEqual([...new Set(CELLS.flat())].sort((a, b) => a - b), [-1, ...ALL]);
CENTRES.forEach(([x, y], i) => assert.deepEqual([CELLS[y][x], regionAt(x + 0.5, y + 0.5)], [i, i], REGIONS[i].name));
assert.equal(regionAt(5, 45), -1, 'nothing in the middle of the Pacific');
for (const [x, y] of CENTRES) assert(CENTRES.filter(([u, v]) => Math.hypot(u - x, v - y) < 5.5).length === 1, 'far enough apart for a finger');
for (const { gives, guard, quip } of REGIONS) assert(WORTH[gives] && [1, 2, 3].includes(guard) && quip && gift(gives, guard));
// Levels
assert.deepEqual([areaOf(SERVER.last), areaOf(WORLD.first), areaOf(500), span(WORLD.area), sectorName(WORLD.area)], [SERVER.area, WORLD.area, WORLD.area, [WORLD.first, WORLD.last], 'The world']);
assert(isBoss(WORLD.last) && !single(WORLD.first) && build(WORLD.last, 1, [], [], stepAt(1, WORLD.last).nodes[3]).boss.name === 'The WOPR');
for (let n = WORLD.first; n < WORLD.last + 12; n++) for (const q of stepAt(5, n).nodes) {
  assert.equal(q.kind, isBoss(n) ? 'boss' : isBonus(n) ? 'bonus' : 'region');
  const about = S => [S.goals.map(g => [g.k, g.t, g.need]), S.heatStep, S.boss?.name];
  if (!isBonus(n)) assert.deepEqual(about(build(n, 1, [], [], q)), about(build(n, 9, [], [], q)), 'the map keeps its word');
}
// Any order: each region once until all are taken, then any of them again
for (let seed = 1; seed < 12; seed++) {
  const log = wins(SERVER.last), order = [];
  let r = seed;
  while (derive(log).level <= WORLD.last + 5) {
    const p = position(seed, log), k = p.open[(r = r * 16807 % 2147483647) % p.open.length], n = p.n;
    assert.deepEqual([p.open.length, p.k], [n > WORLD.last ? 30 : WORLD.last - n + 1, undefined]);
    log.push({ node: k });
    assert.deepEqual([derive(log).started, position(seed, log).open, nodeAt(seed, log, n).region], [true, [k], k]);
    if (r % 5 === 0) { log.push({ crash: 1 }); assert.equal(position(seed, log).k, k, 'a crash keeps the region'); }
    log.push({ win: 5 }); order.push(k);
    if (derive(log).choosing) log.push({ skip: 1 });
  }
  assert.deepEqual([conquered(log), route(seed, log).slice(SERVER.last)], [order, order]);
  assert.deepEqual(order.slice(0, 30).toSorted((a, b) => a - b), ALL);
  assert.deepEqual(begin(seed, before(log, 120)).goals, build(120, 1, derive(before(log, 120)).cards, [], nodeAt(seed, before(log, 120), 120)).goals, 'a replay has the help of that time');
  assert(fromCode(toCode({ game: { seed, log }, best: { level: 151, score: 1 }, awards: [] })), 'fits into a save code');
}
// Saves without choices, or with one that is not possible
assert.deepEqual(conquered(wins(SERVER.last + 4)), [0, 1, 2, 3]);
assert.deepEqual(conquered([...wins(SERVER.last), { node: 1 }, { win: 1 }, { node: 1 }, { win: 1 }, { win: 1 }]), [1, 0, 2]);
assert.equal(nodeAt(3, [...wins(SERVER.last + 2), { crash: 1 }], WORLD.first + 2).region, 2);
assert.deepEqual(conquered(history(SERVER.last, true, 3)), []);
const code = log => fromCode('PWNED1.' + btoa(JSON.stringify([7, log, 2, 5, []])));
assert(code([...wins(SERVER.last), { node: 29 }]) && !code([...wins(SERVER.last), { node: 30 }]) && !code([...wins(SERVER.last - 1), { node: 29 }]));
// What they give: nothing for the level in which it is taken, then for good, and never twice
assert.deepEqual(Object.values(bots(ALL)), Object.values(bots([...ALL, 3, 4])));
const node = stepAt(4, 118).nodes[7], bare = build(118, 2, [], [], node), full = build(118, 2, [], [], { ...node, bots: bots(ALL) }), need = S => S.goals.find(g => g.k === 'collect').need;
assert(full.heatStep < bare.heatStep && need(full) < need(bare) && full.energy > bare.energy);
const log = [...wins(SERVER.last), { node: 0 }, { win: 1 }, { node: 3 }];
assert.deepEqual([armed(log, WORLD.first, node).bots.cool, armed(log, WORLD.first + 1, node).bots.cool, armed(log, 50, node).bots], [0, REGIONS[0].guard, undefined]);
// The closing scenes, and falling back to the save point: in the world no region is ever lost, only the choice is open again
assert(derive(wins(WORLD.last)).ending && !derive([...wins(WORLD.last - 1), { win: 1, end: 1 }]).ending && !derive(wins(WORLD.last + 1)).ending);
assert.equal(derive([...wins(SERVER.last + 2), { crash: 1 }, { win: 1 }]).backups, BACKUPS);
const back = fallBack([...wins(SERVER.last), ...[9, 8, 7, 6, 5, 4].flatMap(k => [{ node: k }, { win: 1 }]), { node: 2 }, { crash: 1 }, { crash: 1 }, { crash: 1 }]);
assert.deepEqual([conquered(back), derive(back).started, inWorld(derive(back).level)], [[9, 8, 7, 6, 5, 4], false, true]);
const kept = fallBack([...wins(SERVER.last + 3), { card: 'fan' }, { node: 7 }, { crash: 1 }, { crash: 1 }, { crash: 1 }]);
assert.deepEqual([derive(kept).cards, derive(kept).choosing], [['fan'], false], 'the card of the last level is not picked twice');
console.log(`Act three: ${REGIONS.length} regions in any order, together ${Object.entries(bots(ALL)).map(([k, v]) => gift(k, v)).join(', ')}: ok`);
