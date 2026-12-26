// The agents turn up after half an hour without a break, once for each one, and never while nobody is there.
import { HALF, BREAK, touch, due, visit, says } from '../js/agents.js';
const check = (ok, what) => { if (!ok) throw Error(what); };
const play = (q, from, to) => { for (let t = from; t <= to; t += 60e3) q = touch(q, t); return q; };
const start = 1e12, half = play(null, start, start + HALF);
check(!due(null, start) && !due(play(null, start, start + HALF - 60e3), start + HALF - 57e3), 'too early');
check(due(half, start + HALF + 3e3) && !due(half, start + HALF + 500) && !due(half, start + HALF + 60e3), 'at a quiet moment, while somebody is there');
const seen = visit(half, start + HALF + 3e3);
check(seen.visits === 1 && !due(touch(seen, start + HALF + 6e3), start + HALF + 9e3), 'only once');
const hour = play(seen, start + HALF + 60e3, start + 2 * HALF);
check(due(hour, start + 2 * HALF + 3e3) && visit(hour, start + 2 * HALF + 3e3).visits === 2, 'again after an hour');
check(play(touch(half, start + HALF + BREAK + 1), start + HALF + BREAK + 60e3, start + 2 * HALF).visits === 0 && !due(play(touch(half, start + HALF + BREAK + 1), start + HALF + BREAK + 60e3, start + 2 * HALF), start + 2 * HALF + 3e3), 'a break starts over');
check([1, 2, 3, 9].every(n => says(n).length === 2), 'has something to say');
console.log('Agents: ok');
