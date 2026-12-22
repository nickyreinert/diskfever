// Plays runs with a greedy bot and prints the success rate per level. Usage: node test/bot.js [runs] [levels] [slips 0-1] [start seed]
// It builds workshop stages as soon as it can pay for them. Environment: PATHS=board or pocket fixes the choice, SHOP=0 closes the workshop, REWIND=0 and AI=0 leave these helpers alone, PROGRAM=chain, clean or build fixes the program, STAGES=1 prints when each stage was built.
// ROUTE decides where the traces split: normal (default, today's levels), safe, hard, smart (looks at backups, cards and sand) or random. TILT=1 or -1 makes all of these levels harder or easier. SUM=1 adds crashes, lost sets of backups and deals.
import * as E from '../js/engine.js';
import { build, isBoss, isBonus } from '../js/levels.js';
import { offers } from '../js/cards.js';
import { derive } from '../js/progress.js';
import { solve } from '../js/puzzle.js';
import { MINIS } from '../js/minis.js';
import { cells as disk } from '../js/defrag.js';
import { moves as fitting } from '../js/chain.js';
import { nodeAt, choices, ahead, stepAt, reward, spoils, deals, trading, single, CHARGE, FORK_FROM } from '../js/map.js';
import { nextStage, affordable, robotMove, strong, TYPICAL } from '../js/workshop.js';
import { ready, mess, program } from '../js/ai.js';
import { taped, onTape, rewind } from '../js/rewind.js';
const ONLY = process.env.ONLY?.split(',').map(Number);   // play only these levels, count all others as won
const RUNS = +process.argv[2] || 20, TOP = +process.argv[3] || 40, SLOPPY = +process.argv[4] || 0, FROM = +process.argv[5] || 0;
const PRIO = ['sink', 'cache', 'fan', 'gfx', 'board', 'ups', 'packer', 'joy', 'boot', 'defrag', 'sound', 'scan', 'wall', 'box', 'psu', 'akku', 'turbo', 'himem', 'tees', 'pad', 'tape', 'overclock'];
const need = S => S.goals.reduce((a, g) => a + E.left(S, g) * ({ collect: 1, sector: 1.6, virus: 3, mail: 4, boss: 0.5 })[g.k], 0);
const value = S => E.won(S) ? 1e6 : E.crashed(S) ? -1e6 : -need(S) - (Math.max(0, S.heat - E.lasts(S, 'still') * S.heatStep) / 100) ** 2 * 45 + S.energy * 0.2 + S.grid.filter(c => c.s || c.t === 'm').length * 2 + late(S) + store(S);
// Abilities in stock: free swaps, a doubled move, full hard disks, charged capacitors.
const store = S => (S.free || 0) * 2 + E.lasts(S, 'twice') * 4 + S.grid.reduce((a, c) => a + (c.full ? 1.5 : 0) + (c.t === E.LASER ? (c.n || 0) * 0.15 : 0), 0);
// A free swap is worth it when it sets up a line of five, or of four in a hot PC.
function slide(S) {
  let best = null, top = S.heat > 60 || S.free === E.MAX_FREE ? 3 : 4;
  for (let a = 0; a < 64; a++) for (const b of [a + 1, a + 8]) if (b < 64 && E.canSlide(S, a, b)) {
    const g = S.grid.slice(); [g[a], g[b]] = [g[b], g[a]];
    for (const c of [a, b]) for (const d of [c - 1, c + 1, c - 8, c + 8]) if (d >= 0 && d < 64 && E.adjacent(c, d) && !g[c].lock && !g[d].lock) {
      const h = g.slice(); [h[c], h[d]] = [h[d], h[c]];
      const long = Math.max(0, ...E.groups(h).map(q => q.cells.length));
      if (long > top) { top = long; best = [a, b]; }
    }
  }
  return best && E.slide(S, ...best).S;
}
// Later rules: bring letters down, close ad windows, open the heat pipe, start a trial CD while no other one runs.
const late = S => (S.mail ? E.lanes(S).reduce((a, lane) => a - lane.reduce((s, i, k) => s + (S.grid[i].t === E.MAIL ? k * 0.8 : 0), 0), 0) : 0) - (S.popups?.length || 0) * 3 + (S.pipe?.open.length || 0) * 1.5 + S.grid.filter(c => c.t === E.CD).length * 3 + E.trialLeft(S);

function check(S) {
  const ids = S.grid.map(c => c?.id);
  if (ids.includes(undefined) || new Set(ids).size !== 64) throw Error('Broken board');
  if (S.back && (S.back.length !== 64 || S.back.some(c => ids.includes(c.id)))) throw Error('Broken back layer');
  if (E.groups(S.grid).length) throw Error('Match left over');
  if (S.floor.some(f => f < 0) || !(S.heat >= 0) || S.energy > 20 || S.energy < 0) throw Error('Broken values');
}
const USE = +process.env.USE || 1 - 2 * SLOPPY;   // chance per move that the bot thinks of the solder iron
// Where the solder iron helps most: counts useful tiles in the area that would go off.
const WORTH = (S, i) => { const c = S.grid[i]; return (S.floor[i] ? 1.6 : 0) + (S.goals.some(g => g.k === 'collect' && g.t === c.t && E.left(S, g)) ? 1 : 0) + (S.boss ? c.t === S.boss.weak ? 1.5 : 0.5 : 0) + (c.t === E.VIRUS ? 3 : 0) + (c.t === E.FAN ? S.heat / 40 : 0); };
function solder(S) {
  const spots = [...Array(64).keys()].filter(i => E.canUse(S, E.TOOLS[1], i));
  const around = i => new Set(E.reach(S, i).flatMap(j => [-9, -8, -7, -1, 0, 1, 7, 8, 9].map(d => j + d).filter(k => k >= 0 && k < 64 && Math.abs(k % 8 - j % 8) < 2)));
  const gain = i => [...around(i)].reduce((s, k) => s + WORTH(S, k), 0);
  const at = Math.random() < SLOPPY ? spots[Math.floor(Math.random() * spots.length)] : spots.map(i => ({ i, v: gain(i) })).sort((a, b) => b.v - a.v)[0].i;
  return E.use(S, E.TOOLS[1], at).S;
}
// Which program of the AI helps now? None as long as it can wait.
function think(S) {
  if (process.env.PROGRAM) return S.heat > 45 ? process.env.PROGRAM : null;
  return S.heat <= 45 ? null : mess(S).length >= 12 ? 'clean' : S.boss ? 'build' : 'chain';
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
  const fate = m => E.move({ ...S, rng: S.rng ^ 12345 }, ...m).S;
  for (let now = S, played = [], avoid; !E.won(S) && !E.crashed(S);) {
    if (process.env.REWIND !== '0') S = onTape(now, S);   // S is the state after the last action, now the one before
    now = S;
    const spray = E.TOOLS[2];
    if (process.env.AI !== '0' && ready(S) && think(S)) { S = program(S, think(S)).S; played.push(''); check(S); continue; }
    if (S.heat > 50 && E.canUse(S, E.ROBOT)) { S = robotMove(S).S; played.push(''); check(S); continue; }
    if (E.owns(S, 'silicon') && !S.grid.some(c => c.s) && Math.random() < USE && E.canUse(S, { ...E.TOOLS[1], aim: false }) && S.grid.some((c, i) => E.canUse(S, E.TOOLS[1], i))) { S = solder(S); continue; }
    if (S.heat > 60 && E.canUse(S, spray)) { S = E.use(S, spray).S; continue; }
    const slid = S.free && Math.random() > SLOPPY && slide(S);
    if (slid) { S = slid; check(S); continue; }
    let opts = E.moves(S);
    if (!opts.length) throw Error('No move possible');
    // Every way leads to a crash: take the last moves back and start with another one.
    if (taped(S) && process.env.REWIND !== '0' && opts.every(m => E.crashed(fate(m)))) { avoid = played.at(-taped(S)); S = rewind(S).S; now = S; check(S); continue; }
    if (avoid !== undefined) { opts = opts.length > 1 ? opts.filter(m => m.join() !== avoid) : opts; avoid = undefined; }
    const lapse = Math.random() < SLOPPY;
    if (lapse && E.owns(S, 'ai') && Math.random() < 0.5) { const { m } = strong(S); played.push(m.join()); S = E.move(S, ...m).S; check(S); continue; }   // half of the slips follow the marked move instead
    const best = lapse ? { m: opts[Math.floor(Math.random() * opts.length)] } : opts.map(m => ({ m, v: value(fate(m)) })).sort((a, b) => b.v - a.v)[0];
    played.push(best.m.join());
    S = E.move(S, ...best.m).S;
    check(S);
    if (S.moves > 2000) throw Error('Endless');
  }
  return S;
}
// Takes a node for level n. safe and hard go for the easiest or hardest one, smart also looks at the reward and at what it leads to.
const ROUTE = process.env.ROUTE || 'normal', TILT = { hot: 1, cool: -1 };
function choose(seed, log, n) {
  const { nodes, plain } = stepAt(seed, n), open = choices(seed, log, n), p = derive(log);
  if (ROUTE === 'normal') return plain;
  if (ROUTE === 'random') return open[Math.floor(Math.random() * open.length)];
  const worth = (node, m) => {
    const r = reward(node, m, p), t = TILT[node.kind] || 0;
    if (ROUTE !== 'smart') return (ROUTE === 'hard' ? t : -t) * 10;
    return r.cards * (m < 60 ? 1 : 0.3) + (r.sand + r.chips * 28) / 12 - t * (p.backups < 3 ? 3 : 1.5) + (r.fix ? (3 - p.backups) * 3 : 0) + (r.charge ? 1 : 0) + (node.kind === 'trader' ? 2 : 0);
  };
  const best = (k, m) => worth(stepAt(seed, m).nodes[k], m) + (m % 10 && !single(m + 1) ? 0.7 * Math.max(...ahead(seed, m, [k])[1].map(j => best(j, m + 1))) : 0);
  return open.sort((a, b) => best(b, n) - best(a, n))[0];
}
const stat = {}, reached = {}, sums = { crashes: 0, falls: 0, deals: 0 };
for (let r = FROM; r < FROM + RUNS; r++) {
  const log = [];
  for (let n = 1; n <= TOP; n++) {
    let S = { score: 100 * n };
    if (n >= FORK_FROM && !single(n)) log.push({ node: choose(r, log, n) });
    const node = { ...nodeAt(r, log, n), ...(process.env.TILT && !single(n) && { tilt: +process.env.TILT }) };
    if (ONLY && !ONLY.includes(n)) { log.push(isBonus(n) ? { win: S.score, prize: 1 } : spoils(node, { score: 200 * n, level: n, chips: TYPICAL }, 200 * n, derive(log))); install(n); continue; }
    for (let t = 0; t < (isBonus(n) ? 1 : 6); t++) {
      const p = derive(log);
      S = build(n, r * 977 + t, p.cards, p.built, node);
      if (p.charged) S.energy = Math.min(E.MAX_ENERGY, S.energy + CHARGE);
      S = play(S);
      (stat[n] ||= []).push({ ok: E.won(S), moves: S.moves, heat: S.heat, chips: S.chips });
      if (E.won(S)) break;
      if (isBonus(n)) continue;
      log.push({ crash: 1 }); sums.crashes++;
      const q = derive(log);
      if (q.backups <= 0) { sums.falls++; log.push({ buy: 1 }); }   // the bot goes on, but it counts
    }
    log.push(E.bonus(S) ? { win: S.score, chips: S.chips, ...(E.won(S) && { prize: 1 }) } : spoils(node, S, Math.max(0, 100 - S.heat) * 5 * n, derive(log)));
    install(n);
  }
  function install(n) {
    if (process.env.SHOP !== '0' && n + 1 >= E.FROM.workshop) for (let p; affordable(p = derive(log));) {
      const list = nextStage(p.built), it = list.find(q => q.id === process.env.PATHS) || list[r % list.length];
      log.push({ build: it.id }); (reached[it.id] ||= []).push(n + 1);
    }
    const d = derive(log);
    if (!d.choosing) return trade(log);
    const o = offers(n, d.cards, r * 31 + n, isBonus(n) ? 3 : reward(nodeAt(r, log, n), n, d).cards), uniq = [...new Set(d.cards)];
    const c = o.map(k => k.id).sort((a, b) => PRIO.indexOf(a) - PRIO.indexOf(b)).find(id => uniq.includes(id) || uniq.length < d.slots);
    if (c) log.push({ card: c });
    trade(log);
  }
  function trade(log) {   // the first deal the bot can pay for
    const p = derive(log), it = trading(r, log) && deals(r, p).find(d => d.pay <= p.score);
    if (it) { log.push({ pay: it.pay, ...(it.card ? { card: it.card } : it.chips ? { chips: it.chips } : { charge: 1 }) }); sums.deals++; }
  }
  if (process.env.SUM) { const p = derive(log); (sums.runs ||= []).push(`${p.score} points, ${p.cards.length} cards, ${p.built.length} stages`); }
}
const avg = l => l.reduce((a, b) => a + b, 0) / l.length;
for (const n in stat) { const s = stat[n]; console.log(process.env.RAW ? `${n} ${s.filter(q => q.ok).length} ${s.length} ${avg(s.map(q => q.moves)).toFixed(1)} ${avg(s.map(q => q.chips)).toFixed(1)}` : `${isBoss(+n) ? 'Boss ' : isBonus(+n) ? 'Bonus' : 'Level'} ${n.padStart(2)}  ${String(Math.round(100 * avg(s.map(q => +q.ok)))).padStart(3)} %  moves ${avg(s.map(q => q.moves)).toFixed(1)}  final heat ${avg(s.map(q => q.heat)).toFixed(0)}`); }
if (process.env.STAGES) for (const id in reached) console.log(`${id}: level ${avg(reached[id]).toFixed(1)} (${Math.min(...reached[id])} to ${Math.max(...reached[id])})`);
if (process.env.SUM) console.log(JSON.stringify({ route: ROUTE, ...sums }));
