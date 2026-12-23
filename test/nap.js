// Time limit: when the animals get tired, how long they sleep, and what counts as a break. Usage: node test/nap.js
import assert from 'node:assert/strict';
globalThis.document ??= { createElement: () => ({ getContext: () => new Proxy({}, { get: () => () => ({ data: [] }), set: () => true }) }) };
const { FRESH, wakesAt, asleep, dusk, tired, spend, lieDown, LIMITS, RESTS, TASKS, offers, stayUp } = await import('../js/nap.js');
const MIN = 60000, noon = +new Date(2026, 5, 10, 12), on = { ...FRESH, limit: 10, rest: 10 };

const never = { ...FRESH, played: 999 * MIN, from: noon };
assert(!tired(never, true) && !asleep(never, noon) && dusk(never) === 0, 'off: nothing ever happens');
let n = on, now = noon;
for (let s = 0; s < 599; s++) n = spend(n, now += 1000, 1000);
assert(!tired(n, true)); n = spend(n, now += 1000, 1000);
assert(tired(n, true) && !tired(n, false), 'after 10 minutes only between two levels');
assert(tired({ ...n, played: 13 * MIN }, false), 'three minutes later in any case');
assert.deepEqual([0, 8, 9, 10, 12].map(m => dusk({ ...on, played: m * MIN })), [0, 0, 0.5, 1, 1]);
n = lieDown(n, now);
assert(asleep(n, now) && asleep(n, now + 10 * MIN - 1) && !asleep(n, now + 10 * MIN) && n.played === 0);
assert.equal(spend({ ...on, played: 8 * MIN, seen: noon }, noon + 9 * MIN, 1000).played, 8 * MIN + 1000, 'a short break does not count');
assert.equal(spend({ ...on, played: 8 * MIN, seen: noon }, noon + 10 * MIN, 1000).played, 1000, 'a break as long as a nap does');
assert.equal(wakesAt(noon, 0), +new Date(2026, 5, 11, 6), 'until the next morning');
assert.equal(wakesAt(+new Date(2026, 5, 10, 2), 0), +new Date(2026, 5, 10, 6), 'in the night: the same morning');
assert(LIMITS.includes(FRESH.limit) && RESTS.includes(FRESH.rest));
assert(TASKS.includes(FRESH.tasks) && offers(on) && !offers({ ...on, tasks: 0 }));
const more = stayUp({ ...on, played: 13 * MIN }, noon);
assert(!tired(more, true) && !offers(more) && tired({ ...more, played: more.played + 5 * MIN }, true), 'five minutes more, only once');
assert(offers(lieDown(more, noon)) && offers(spend(more, noon + 10 * MIN, 1000)), 'after a nap or a break again');
console.log('Nap: limit, evening light, sleep, breaks and mornings ok');
