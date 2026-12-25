// Tries per level of a simple human player, the main guide for difficulty (test/bot.js plays far too well). Usage: node test/human.js 32,34,40 [runs] [node: 1 overclocked, 0.5 shortcut, -1 easy mystery]. HELP=0 in front leaves all helpers alone
// A player who looks at one thing: sees a few of the possible matches, takes the one that helps the goals, cools only when it is late, rarely uses tools.
// Later levels bring helpers, and a person uses them now and then: the workshop of an average player, Robot, AI, Rewind, letters, ad windows and pipes in sight.
import * as E from '../js/engine.js';
import { build, isBonus } from '../js/levels.js';
import { history, derive } from '../js/progress.js';
import { typical, strong } from '../js/workshop.js';
import { ready, mess, program } from '../js/ai.js';
import { taped, onTape, rewind } from '../js/rewind.js';

const SEE = 4, OFTEN = 0.7, NOW = process.env.HELP === '0' ? 0 : 0.25;   // matches noticed per move. How likely a player thinks of the spray when it is hot, and of any other helper
const need = S => S.goals.reduce((a, g) => a + E.left(S, g) * ({ collect: 1, sector: 1.6, virus: 3, mail: 4, boss: 0.5 })[g.k], 0);
// What a glance at the board tells: letters closer to the tray, fewer ad windows, open pieces of the pipe.
const sight = S => (S.mail ? E.lanes(S).reduce((a, lane) => a - lane.reduce((s, i, k) => s + (S.grid[i]?.t === E.LOG ? k * 0.5 : 0), 0), 0) : 0) - (S.popups?.length || 0) * 2 + (S.pipe?.open.length || 0);
const any = list => list[Math.floor(Math.random() * list.length)], maybe = p => Math.random() < p;
function step(S) {
  const [, solder, spray] = E.TOOLS, tools = S.level >= E.FROM.tools;
  if (tools && S.heat > 70 && E.canUse(S, spray) && maybe(OFTEN)) return E.use(S, spray).S;
  if (S.heat > 50 && ready(S) && maybe(NOW)) return program(S, mess(S).length > 12 ? 'clean' : S.boss ? 'build' : 'chain').S;
  if (S.heat > 85 && taped(S) === 3 && maybe(NOW)) return rewind(S).S;
  if (tools && S.heat < 70 && S.energy > 14 && maybe(NOW)) { const i = any([...Array(E.N).keys()].filter(i => E.canUse(S, solder, i))); if (i !== undefined) return E.use(S, solder, i).S; }
  if (E.canUse(S, { ...E.COMPILER, aim: false }) && maybe(NOW)) { const i = S.grid.findIndex((c, i) => E.canUse(S, E.COMPILER, i) && ![E.FAN, E.BAT, S.boss?.weak].includes(c.t)); if (i >= 0) return E.use(S, E.COMPILER, i).S; }   // a kind that is of no use
  if (E.owns(S, 'ai') && maybe(NOW)) return E.move(S, ...strong(S, E.seen(S).length ? E.seen(S) : undefined).m).S;   // the move that the assistant marks
  if (S.drags && maybe(OFTEN)) {   // a line drag: tries some lines in the mind and takes the best one, if it is worth it
    const lines = Array.from({ length: 8 }, () => [Math.floor(Math.random() * E.N), any(['row', 'col']), 1 + Math.floor(Math.random() * 7)]).filter(([i, axis]) => E.track(S, i, axis)).map(d => E.shift(S, ...d).S).sort((a, b) => need(a) - need(b));
    if (lines.length && need(S) - need(lines[0]) >= 3) return lines[0];
  }
  const light = E.seen(S), all = light.length ? light : E.moves(S), worth = m => { const q = E.move(S, ...m).steps.find(q => q.k === 'clear'); return q ? need(S) - need(q.S) + sight(q.S) - sight(S) + (S.heat > 55 ? (S.heat - q.S.heat) * 0.25 : 0) : 0; };
  return E.move(S, ...Array.from({ length: SEE }, () => any(all)).map(m => ({ m, v: worth(m) })).sort((a, b) => b.v - a.v)[0].m).S;
}
export function play(S) {
  for (let k = 0; !E.won(S) && !E.crashed(S) && k < 400; k++) S = onTape(S, step(S));
  return E.won(S);
}
// Average tries until level n is won, with tired defense after each crash. At most TOP of them.
const TOP = 8;
export function tries(n, runs, tilt = 0) {
  let sum = 0, worst = 0, first = 0;
  for (let r = 0; r < runs; r++) {
    const { cards } = derive(history(n, true, r * 31 + 5));
    let t = 0, ok = false;
    while (!ok && t < TOP) { ok = play(build(n, r * 977 + t, cards, typical(n), { seed: r, tilt }, t)); t++; }
    sum += t; worst = Math.max(worst, t); first += ok && t === 1;
  }
  return { mean: sum / runs, worst, first: first / runs };
}
if (process.argv[1].endsWith('human.js')) for (const n of process.argv[2].split(',').map(Number).filter(n => !isBonus(n))) {
  const { mean, worst, first } = tries(n, +process.argv[3] || 40, +process.argv[4] || 0);
  console.log(`Level ${n}: ${mean.toFixed(1)} tries, worst ${worst}, ${Math.round(first * 100)} % at once, ${build(n, 1, [], [], { seed: 1, tilt: +process.argv[4] || 0 }).heatStep}° per move`);
}
