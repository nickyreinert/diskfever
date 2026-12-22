// Plays runs with a greedy bot and prints the success rate per level. Usage: node test/bot.js [runs] [levels] [slips 0-1] [start seed]
import * as E from '../js/engine.js';
import { build, isBoss, isBonus } from '../js/levels.js';
import { offers } from '../js/cards.js';
import { derive } from '../js/progress.js';
import { solve } from '../js/puzzle.js';
import { MINIS } from '../js/minis.js';
import { cells as disk } from '../js/defrag.js';
import { moves as fitting } from '../js/chain.js';
const RUNS = +process.argv[2] || 20, TOP = +process.argv[3] || 40, SLOPPY = +process.argv[4] || 0, FROM = +process.argv[5] || 0;
const PRIO = ['sink', 'cache', 'fan', 'gfx', 'board', 'ups', 'packer', 'joy', 'boot', 'defrag', 'sound', 'scan', 'wall', 'box', 'psu', 'akku', 'turbo', 'tape', 'overclock'];
const need = S => S.goals.reduce((a, g) => a + E.left(S, g) * ({ collect: 1, sector: 1.6, virus: 3, boss: 0.5 })[g.k], 0);
const value = S => E.won(S) ? 1e6 : E.crashed(S) ? -1e6 : -need(S) - (S.heat / 100) ** 2 * 45 + S.energy * 0.2 + S.grid.filter(c => c.s || c.t === 'm').length * 2;
function check(S) {
  const ids = S.grid.map(c => c?.id);
  if (ids.includes(undefined) || new Set(ids).size !== 64) throw Error('Broken board');
  if (S.back && (S.back.length !== 64 || S.back.some(c => ids.includes(c.id)))) throw Error('Broken back layer');
  if (E.groups(S.grid).length) throw Error('Match left over');
  if (S.floor.some(f => f < 0) || !(S.heat >= 0) || S.energy > 20 || S.energy < 0) throw Error('Broken values');
}
function play(S) {
  if (S.mini) {   // a slip is a random move; the bot gives up once there is no way left
    const { play, hint } = MINIS[S.mini.k], any = l => l[Math.floor(Math.random() * l.length)], spots = t => disk(S.mini).flatMap((c, i) => t(c) ? [i] : []);
    const slip = { defrag: () => [any(spots(c => c && !c.fix)), any(spots(c => !c))], scan: () => ({ open: Math.floor(Math.random() * S.mini.w * S.mini.h) }), chain: () => any(fitting(S.mini)) }[S.mini.k];
    while (!E.bonusOver(S)) {
      const m = S.mini.k === 'scan' ? { open: hint(S.mini) } : hint(S.mini);
      if (m === undefined) break;
      S = { ...S, mini: play(S.mini, Math.random() < SLOPPY / 4 ? slip() : m) || S.mini, moves: S.moves + 1 };
    }
    return S;
  }
  if (S.puzzle) {   // a slip is a random swap; the bot gives up once it is stuck
    for (let opts; (opts = E.moves(S)).length;) S = E.solveMove(S, ...(Math.random() >= SLOPPY && solve(S.grid, S.puzzle.left) || opts[Math.floor(Math.random() * opts.length)])).S;
    return S;
  }
  if (S.stack) {
    while (!E.bonusOver(S)) {
      const opts = [0, 1, 2, 3].flatMap(k => { let P = S; for (; k > 0; k--) P = E.turnPiece(P); return [...Array(8).keys()].filter(at => E.canDrop(P, at)).map(at => E.drop(P, at).S); });
      const v = q => q.goals[0].have * 3 - Math.max(...[...Array(8).keys()].map(c => q.grid.filter((t, i) => t && i % 8 === c).length));
      S = Math.random() < SLOPPY ? opts[Math.floor(Math.random() * opts.length)] : opts.sort((a, b) => v(b) - v(a))[0];
    }
    return S;
  }
  check(S);
  while (!E.won(S) && !E.crashed(S)) {
    const spray = E.TOOLS[2];
    if (S.heat > 60 && E.canUse(S, spray)) { S = E.use(S, spray).S; continue; }
    const opts = E.moves(S);
    if (!opts.length) throw Error('No move possible');
    const lapse = Math.random() < SLOPPY;
    const best = lapse ? { m: opts[Math.floor(Math.random() * opts.length)] } : opts.map(m => ({ m, v: value(E.move({ ...S, rng: S.rng ^ 12345 }, ...m).S) })).sort((a, b) => b.v - a.v)[0];
    S = E.move(S, ...best.m).S;
    check(S);
    if (S.moves > 400) throw Error('Endless');
  }
  return S;
}
const stat = {};
for (let r = FROM; r < FROM + RUNS; r++) {
  const log = [];
  for (let n = 1; n <= TOP; n++) {
    let S;
    for (let t = 0; t < (isBonus(n) ? 1 : 6); t++) {
      S = play(build(n, r * 977 + t, derive(log).cards));
      (stat[n] ||= []).push({ ok: E.won(S), moves: S.moves, heat: S.heat });
      if (E.won(S)) break;
    }
    log.push({ win: S.score, ...(E.bonus(S) && E.won(S) && { prize: 1 }) });
    const d = derive(log);
    if (!d.choosing) continue;
    const o = offers(n, d.cards, r * 31 + n), uniq = [...new Set(d.cards)];
    const c = o.map(k => k.id).sort((a, b) => PRIO.indexOf(a) - PRIO.indexOf(b)).find(id => uniq.includes(id) || uniq.length < d.slots);
    if (c) log.push({ card: c });
  }
}
const avg = l => l.reduce((a, b) => a + b, 0) / l.length;
for (const n in stat) { const s = stat[n]; console.log(process.env.RAW ? `${n} ${s.filter(q => q.ok).length} ${s.length} ${avg(s.map(q => q.moves)).toFixed(1)}` : `${isBoss(+n) ? 'Boss ' : isBonus(+n) ? 'Bonus' : 'Level'} ${n.padStart(2)}  ${String(Math.round(100 * avg(s.map(q => +q.ok)))).padStart(3)} %  moves ${avg(s.map(q => q.moves)).toFixed(1)}  final heat ${avg(s.map(q => q.heat)).toFixed(0)}`); }
