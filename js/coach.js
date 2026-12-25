// The coach: finds the best swap two moves ahead. It plays fair: it knows the board and how the tiles fall, but not which new ones come.
import { moves, move, left, won, crashed, lasts, MAGNET } from './engine.js';
import { worth } from './free.js';

const WIDE = 5, LATER = 0.8;   // first moves that are thought through, and what a second move counts, because it is less certain
const open = S => S.goals.reduce((a, g) => a + (left(S, g) || 0), 0);
const stock = S => (S.free || 0) + (S.drags || 0) + lasts(S, 'twice') + lasts(S, 'still') + S.grid.filter(c => c?.s || c?.t === MAGNET).length;
const points = S => ['free', 'endless', 'timed'].includes(S.goals[0]?.k);   // only the score counts there
const chain = steps => Math.max(0, ...steps.map(q => q.chain || 0));

function value(S, after, steps) {   // what a move is worth, from what can be seen
  const cool = (S.heat - after.heat) * (S.heat / 40), more = (stock(after) - stock(S)) * 2;
  if (crashed(after)) return -1000;
  const order = S.order && steps.find(q => q.k === 'clear')?.gone.some(c => c.t === S.order.t) ? worth(S.order) : 0;
  return points(S) ? (after.score - S.score + order) / 30 + cool + more : (won(after) ? 1000 : 0) + (open(S) - open(after)) * 2 + cool + more;
}
const tries = S => moves(S).map(m => { const { S: after, steps } = move(S, ...m); return { m, after, steps, v: value(S, after, steps) }; }).sort((a, b) => b.v - a.v);
// The best swap: { m: its two cells, chain and points it is sure to bring, then: is a second move part of the plan }
export function coach(S) {
  const { tape, ...rest } = S, blind = { ...rest, blind: 1, rng: 1 };   // another row of random numbers, so nothing about the real one slips through
  const list = tries(blind).slice(0, WIDE).map(q => {
    const next = won(q.after) || crashed(q.after) ? 0 : Math.max(0, tries({ ...q.after, order: undefined })[0]?.v ?? 0);
    return { ...q, next, all: q.v + next * LATER };
  }).sort((a, b) => b.all - a.all);
  const [best] = list;
  return best && { m: best.m, chain: chain(best.steps), points: best.after.score - S.score, then: best.next > best.v };
}
