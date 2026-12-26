// The screen time reminder comes after the time from the settings without a break, once for each stretch, and never while nobody is there.
import { BREAK, touch, due, visit, hunter, HUNTERS } from '../js/agents.js';
const check = (ok, what) => { if (!ok) throw Error(what); };
const play = (q, from, to) => { for (let t = from; t <= to; t += 60e3) q = touch(q, t); return q; };
const HALF = 30 * 60e3, start = 1e12, half = play(null, start, start + HALF);
check(!due(null, start, HALF) && !due(play(null, start, start + HALF - 60e3), start + HALF - 57e3, HALF), 'too early');
check(due(half, start + HALF + 3e3, HALF) && !due(half, start + HALF + 500, HALF) && !due(half, start + HALF + 60e3, HALF), 'at a quiet moment, while somebody is there');
const seen = visit(half, start + HALF + 3e3);
check(seen.visits === 1 && !due(touch(seen, start + HALF + 6e3), start + HALF + 9e3, HALF), 'only once');
const hour = play(seen, start + HALF + 60e3, start + 2 * HALF + 60e3);
check(due(hour, start + 2 * HALF + 63e3, HALF) && visit(hour, start + 2 * HALF + 63e3).visits === 2, 'again after the same time');
const back = play(touch(half, start + HALF + BREAK + 1), start + HALF + BREAK + 60e3, start + 2 * HALF);
check(back.visits === 0 && !due(back, start + 2 * HALF + 3e3, HALF), 'a break starts over');
check(!due(half, start + HALF + 3e3, 2 * HALF) && due(half, start + HALF + 3e3, HALF / 3) && !due(half, start + HALF + 3e3, 0), 'as long as the settings say, 0 is off');
const all = HUNTERS.map((_, k) => hunter({ ...seen, visits: k + 1 }));
check(new Set(all).size === HUNTERS.length && all.every(v => v.head && v.text && v.art), 'nobody comes twice before all were there');
console.log('Agents: ok');
