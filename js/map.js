// The map: every area (ten numbers) is a small maze. One main way leads to the boss. In two calm places it becomes a long way of three levels of the same kind, with a
// shortcut around them, and next to it lie dead ends: one extra level with something special in it, then back to where it branched off.
// The map follows from the seed of the game, the way through it from the log: { node: k } is a choice, see log.js for what follows it.
import { FROM, SERVER, WORLD, CD, QUBIT, rnd } from './engine.js';
import { SECTOR, HAZARDS, areaOf, span, isBoss, isBonus, picksCard, hash } from './levels.js';
import { offers, card, levelOf } from './cards.js';
import { holdsTrainer } from './trainer.js';
import { BACKUPS } from './progress.js';
import { SWEEP, MAX_CODE, nextStage } from './workshop.js';
import { cleared, rulesOf } from './log.js';
import { REGIONS, CENTRES, bots, inWorld } from './world.js';

export const MAP_FROM = 6, FORK_FROM = 11;   // first level with a map, first level with a choice
export const MAX_NODES = 3, LEGS = 3;   // MAX_NODES: older maps had up to three nodes on a step, and their choices are still in the logs. LEGS: levels of a long way
export const EXTRA = 15, TRADE = 20, CHARGE = 8;   // code of an overclocked node, of a deal; extra energy at the start of a charged level

// tilt: how much harder (1, 2) or easier (-1) a level is, see build() in levels.js. dead: a dead end. region: act three, its tilt follows from how well it is guarded.
export const KINDS = {
  normal: { name: 'Normal node' },
  short: { name: 'Shortcut', tilt: 2 },
  hot: { name: 'Overclocked node', tilt: 1, dead: 1 },
  repair: { name: 'Repair shop', dead: 1 },
  trader: { name: 'Trader', dead: 1 },
  mystery: { name: 'Mystery node', dead: 1 },
  region: { name: 'Region' },
};
const GIFTS = ['cards', 'code', 'charge', 'fix'];   // what a mystery node can hold

// Steps without a choice: everything new, bonus games, bosses and the server. No way leads around them.
const NOVEL = new Set(Object.values(FROM));
export const isNew = n => NOVEL.has(n);
export const single = n => !inWorld(n) && (n < FORK_FROM || areaOf(n) === SERVER.area || isNew(n) || isBonus(n) || isBoss(n));

// { steps, wires, rows }. steps: { n, nodes, plain: index of the main node }, nodes: { kind, seed, tilt, gift, legs, at }. at: a cell [column, row] for each leg, row 0 is the entry.
// wires: { from, to, path }, from and to are [n, k, leg], path the cells where the trace starts, bends and ends. from is missing at the entry.
const areas = new Map();   // an area follows from seed and number alone, so each one is made once
export function plan(seed, a) {
  const id = `${seed},${a}`;
  if (!areas.has(id)) areas.set(id, makeArea(seed, a));
  return areas.get(id);
}
export const area = (seed, a) => plan(seed, a).steps;
function makeArea(seed, a) {
  const R = { rng: hash(seed, a, 31) }, any = k => Math.floor(rnd(R) * k);
  const shuffled = list => list.map(v => ({ v, r: rnd(R) })).sort((p, q) => p.r - q.r).map(p => p.v);
  const [first, last] = span(a), numbers = Array.from({ length: last - first + 1 }, (_, i) => first + i), calm = numbers.slice(1).filter(n => !single(n));
  let long = [], dead = [];
  if (calm.length) do {   // a long way ends where the shortcut joins it again, so nothing can branch off right after it
    const list = shuffled(calm);
    long = list.slice(0, 2); dead = list.slice(2, 4);
  } while (long.some(n => long.includes(n + 1) || dead.includes(n + 1)));
  let kinds = [];
  do kinds = shuffled(['hot', 'repair', 'trader', 'mystery']); while (dead.some((n, i) => kinds[i] === 'repair' && n % 5 === 0));   // no repair shop where the backups fill up anyway
  const steps = numbers.map(n => {
    const make = (kind, k) => ({ kind, seed: hash(seed, n, k, 53) >>> 1, tilt: kind === 'mystery' ? any(3) - 1 : KINDS[kind]?.tilt || 0, legs: long.includes(n) && !k ? LEGS : 1, ...(kind === 'mystery' && { gift: GIFTS[any(GIFTS.length)] }), ...(kind === 'hot' && { gift: GIFTS[any(2)] }) });
    const main = isBoss(n) ? 'boss' : isBonus(n) ? 'bonus' : isNew(n) && n >= FORK_FROM ? 'new' : 'normal', beside = long.includes(n) ? 'short' : dead.includes(n) ? kinds[dead.indexOf(n)] : null;
    return { n, nodes: [main, ...(beside ? [beside] : [])].map(make), plain: 0 };
  });
  if (a === SERVER.area) return { steps, ...rack(steps) };
  for (;;) { const out = lay(steps, any); if (out) return { steps, ...out }; }
}
// The server: a rack with five units of three slots each, from the bottom up, there and back.
export const SLOTS = 3;
function rack(steps) {
  const wires = [], at = i => { const r = Math.floor(i / SLOTS), c = i % SLOTS; return [r % 2 ? SLOTS - 1 - c : c, r + 1]; };
  steps.forEach(({ n, nodes: [main] }, i) => { main.at = [at(i)]; wires.push({ from: i ? [n - 1, 0, 0] : undefined, to: [n, 0, 0], path: [i ? at(i - 1) : [at(0)[0], 0], at(i)] }); });
  return { wires, rows: steps.length / SLOTS };
}
// Gives every node a cell, four columns wide. Tries at random and returns nothing when it gets stuck. free: sides of the row where nothing lies yet.
export const COLUMNS = 4, ROWS = 11;
function lay(steps, any) {
  const wires = [], start = any(COLUMNS), inside = c => c >= 0 && c < COLUMNS;
  let c = start, r = 1, free = { '-1': true, 1: true }, from, placed = false;
  const wire = (from, to, ...path) => wires.push({ from, to, path }), pick = list => list[any(list.length)];
  for (const { n, nodes: [main, beside] } of steps) {
    const side = far => [-1, 1].filter(d => free[d] && inside(c + d * far)), here = [c, r];
    if (placed) { placed = false; continue; }   // the end of a long way, see below
    if (!from) { main.at = [here]; wire(undefined, [n, 0, 0], [c, 0], here); from = [n, 0, 0]; continue; }
    if (main.legs > 1) {   // a loop: straight up the shortcut, around it the long way
      const d = pick(side(2));
      if (!d) return;
      const far = c + d * (inside(c + d * 3) ? 2 + any(2) : 2), [x, u] = [0, 1].map(() => any(2) ? c + d : far);
      main.at = [[x, r], [far, r + 1], [u, r + 2]]; beside.at = [[c, r + 1]];
      wire(from, [n, 0, 0], here, [x, r]); wire([n, 0, 0], [n, 0, 1], [x, r], [far, r], [far, r + 1]); wire([n, 0, 1], [n, 0, 2], [far, r + 1], [far, r + 2], [u, r + 2]);
      wire(from, [n, 1, 0], here, [c, r + 1]);
      const join = r + 2, high = !!steps.find(s => s.n === n + 2)?.nodes[1];   // something branches off where the two meet: that needs a row of its own
      r = join + high; free = { [d]: high, [-d]: true }; placed = true; from = [n + 1, 0, 0];
      steps.find(s => s.n === n + 1).nodes[0].at = [[c, r]];
      wire([n, 0, 2], from, [u, join], [c, join], [c, r]); wire([n, 1, 0], from, [c, join - 1], [c, r]);
      continue;
    }
    if (beside) {
      const d = pick(side(1));
      if (!d) return;
      beside.at = [[c + d * (inside(c + d * 2) ? 1 + any(2) : 1), r]];
      wire(from, [n, 1, 0], here, beside.at[0]);
      free = { ...free, [d]: false };
    }
    const d = !isBoss(n) && any(3) && pick(side(1));   // two of three times sideways, where there is room
    if (d) { c += d * (inside(c + d * 2) ? 1 + any(2) : 1); free = { [d]: true, [-d]: false }; } else { r++; free = { '-1': true, 1: true }; }
    main.at = [[c, r]];
    wire(from, [n, 0, 0], here, [c, r]);
    from = [n, 0, 0];
  }
  return r <= ROWS - 1 && { wires, rows: r };
}
export const stepAt = (seed, n) => inWorld(n) ? regions(seed, n) : area(seed, areaOf(n))[n - span(areaOf(n))[0]];
// Act three: every level has all 30 regions as nodes, in any order. at: a cell of the world map. A boss waits in whichever is picked.
const worlds = new Map();
function regions(seed, n) {
  const id = `${seed},${n}`;
  if (!worlds.has(id)) worlds.set(id, { n, plain: 0, nodes: REGIONS.map(({ guard }, i) => ({ kind: isBoss(n) ? 'boss' : 'region', region: i, seed: hash(seed, n, i, 67) >>> 1, tilt: guard - 2, legs: 1, at: [CENTRES[i]] })) });
  return worlds.get(id);
}
// The region of every level won in act three. Until all are taken each one counts once: a choice that is missing (older saves) or not possible is the first free one.
export function conquered(log) {
  const out = [];
  let n = 1, k;
  for (const e of log) {
    if ('node' in e) k = e.node;
    if (!('win' in e)) continue;
    if (inWorld(n)) out.push(n > WORLD.last ? k ?? 0 : REGIONS[k] && !out.includes(k) ? k : free(out)[0]);
    n++; k = undefined;
  }
  return out;
}
const free = taken => REGIONS.flatMap((_, i) => taken.length < REGIONS.length && taken.includes(i) ? [] : [i]);
// One level of a node. The three of a long way have the same difficulty, but each its own goals. more: others follow before the number goes up.
export const legOf = (node, leg) => node.legs > 1 ? { ...node, seed: leg ? hash(node.seed, leg) >>> 1 : node.seed, leg, more: leg < node.legs - 1 } : node;
export const label = (n, node) => n + (node?.leg === undefined ? '' : 'abc'[node.leg]);

// Where the player is, from the log. n: number of the current level. k: the node taken, undefined while there is a choice. leg: levels of a long way that are done.
// main: the node that counts without a choice. done: dead ends already visited here. open: nodes to choose from. A choice that this map does not have counts as the main way: new features move things, and nobody should lose a game over that.
export function position(seed, log) {
  const n = log.filter(e => 'win' in e).length + 1, { nodes, plain } = stepAt(seed, n), done = [];
  let k, leg = 0;
  if (inWorld(n)) {
    const open = free(conquered(log)), pick = log.slice(log.findLastIndex(e => 'win' in e) + 1).findLast(e => 'node' in e)?.node;
    if (pick !== undefined) k = open.includes(pick) ? pick : open[0];
    return { n, k, leg, done, main: open[0], open: k === undefined ? open : [k] };
  }
  for (const e of log.slice(log.findLastIndex(e => 'win' in e) + 1)) {
    if ('node' in e) k = nodes[e.node] && !done.includes(e.node) ? e.node : plain;
    if ('leg' in e) { k = plain; leg = Math.min(leg + 1, nodes[plain].legs - 1); }
    if ('side' in e && KINDS[nodes[k]?.kind]?.dead) done.push(k);
    if ('side' in e || e.back) k = undefined;
  }
  return { n, k, leg, done, main: plain, open: k === undefined ? nodes.flatMap((_, i) => done.includes(i) ? [] : [i]) : [k] };
}
// The way so far: one node index per level that was won, plus the one chosen for the current level. Levels without an entry (older saves, no choice) count as the main way.
export function route(seed, log) {
  const picks = [undefined];
  for (const e of log) if ('win' in e) picks.push(undefined); else if ('node' in e) picks[picks.length - 1] = e.node; else if ('side' in e || e.back) picks[picks.length - 1] = undefined;
  const world = conquered(log), now = picks.pop(), out = picks.map((k, i) => { if (inWorld(i + 1)) return world[i + 1 - WORLD.first]; const { nodes, plain } = stepAt(seed, i + 1); return nodes[k] && !KINDS[nodes[k].kind]?.dead ? k : plain; });
  return now === undefined ? out : [...out, position(seed, log).k];
}
// Dead ends that were visited, as 'n.k', each with its entry in the log.
export function visited(seed, log) {
  const out = new Map();
  log.forEach((e, i) => { if ('side' in e) { const past = log.slice(0, i + 1), { n, done } = position(seed, past); for (const k of done) if (!out.has(`${n}.${k}`)) out.set(`${n}.${k}`, e); } });
  return out;
}
export function nodeAt(seed, log, n) {
  const { nodes, plain } = stepAt(seed, n), at = position(seed, log), node = nodes[at.n === n ? at.k ?? at.main : route(seed, log)[n - 1] ?? plain];
  return armed(log, n, legOf(node, at.n === n ? at.leg : node.legs - 1));
}

// A region together with the help of those taken before level n.
export const armed = (log, n, node) => tuned(rulesOf(log), n, inWorld(n) ? { ...node, bots: bots(conquered(log).slice(0, n - WORLD.first)) } : node);
// Story mode, and gimmicks that are turned off: the same map, but a node without its new trouble or its bonus game is like any other.
export const missing = (n, { story, off = [] }) => !!story && [...HAZARDS, 'twin'].some(k => FROM[k] === n) || off.includes('dark') && n === FROM.dark || off.includes('minis') && isBonus(n);
export const tuned = ({ story, off }, n, node) => story || off.length ? { ...node, ...(story && { story }), ...(off.length && { off }), ...(missing(n, { story, off }) && { kind: 'normal' }) } : node;

// ---------- Rewards ----------
// What a bonus game gives. No card: the levels before and after it bring one already. The first one comes before the tools, so it repairs.
export const bonusGift = n => n < FROM.tools ? { fix: 1 } : { charge: 1 };
// What a node gives on top of points and code. p is the derived progress. cards: how many to pick from, 0 for none. late: the node was passed by and won later. There is no next level to charge then, so it holds something else. A level instead of a bonus game gives the same as the game.
export function reward(node, n, p, late) {
  const dead = !!KINDS[node.kind]?.dead, due = !late && !dead && !node.more && picksCard(n), open = n >= SWEEP && !!nextStage(p.built, p.level), full = p.backups >= BACKUPS, rest = late ? open ? 'code' : 'cards' : 'charge';
  const gift = isBonus(n) ? Object.keys(bonusGift(n))[0] : holdsTrainer(node, n) ? 'trainer' : node.gift === 'fix' && full || node.gift === 'charge' ? rest : node.gift !== 'code' || open ? node.gift : node.kind === 'hot' ? 'cards' : rest;
  return {
    cards: gift === 'cards' || due ? 3 : 0,
    code: node.kind === 'repair' ? 0 : 1,     // share of the mined code that reaches the workshop
    points: node.kind === 'repair' ? 0 : 1,   // share of the cooling bonus
    extra: gift === 'code' ? EXTRA : 0,
    charge: gift === 'charge', fix: node.kind === 'repair' || gift === 'fix', trainer: gift === 'trainer',
  };
}
// The entry in the log for a level that was won. points: bonus for a cool PC. late: the key of a node that was passed by.
export function spoils(node, S, points, p, late) {
  const r = reward(node, S.level, p, !!late), dead = !!KINDS[node.kind]?.dead;
  return { ...(late && { of: late }), [late ? 'late' : dead ? 'side' : node.more ? 'leg' : 'win']: S.score + Math.round(points * r.points), ...(S.code >= 0 && { code: Math.min(MAX_CODE, Math.floor(S.code * r.code) + r.extra) }),
    ...(r.cards && (late || dead || !picksCard(S.level)) && { prize: 1 }), ...(r.fix && { fix: 1 }), ...(r.charge && { charge: 1 }), ...(r.trainer && { trainer: 1 }) };
}

// ---------- Trader ----------
// One deal per visit: { pay: points } together with what was bought.
export function deals(seed, p) {
  const n = p.level, up = offers(n, p.cards, hash(seed, n, 71), Infinity).find(c => p.cards.includes(c.id));
  return [
    ...(up ? [{ id: 'card', pay: 2500 * n, card: up.id, name: `${card(up.id).name}, rank ${levelOf(p.cards, up.id) + 1}`, text: card(up.id).text(levelOf(p.cards, up.id) + 1) }] : []),
    { id: 'charge', pay: 500 * n, charge: 1, name: 'Tool charge', text: `The next level starts with ${CHARGE} more energy, crash or not.` },
    ...(p.built.length && nextStage(p.built, p.level) ? [{ id: 'code', pay: 1200 * n, code: TRADE, name: `${TRADE} coins`, text: `For your workshop: ${nextStage(p.built, p.level).map(q => q.name).join(' or ')}.` }] : []),
  ];
}
// The trader the player still stands at, without a deal so far.
export function trading(seed, log) {
  const at = log.findLastIndex(cleared);
  if (at < 0 || !('side' in log[at]) || log.slice(at).some(e => e.pay || e.crash || e.lost || 'node' in e)) return;
  const { n, done } = position(seed, log.slice(0, at + 1)), node = stepAt(seed, n).nodes[done.at(-1)];
  return node?.kind === 'trader' ? node : undefined;
}

// What a level brings, read from its board. Named after the keys in FROM.
export function traits(S) {
  const has = t => S.grid.some(c => c?.t === t), locks = Math.max(0, ...S.grid.map(c => c?.lock || 0));
  return [['flip', S.flip], ['hot', S.spark], ['lock', locks === 1], ['twin', locks > 1], ['popup', S.popups], ['cable', S.cable], ['trial', has(CD)], ['isdn', S.isdn], ['pipe', S.pipe], ['quant', has(QUBIT)], ['dark', S.lit], ['bay', S.bay !== undefined]].flatMap(([k, on]) => on ? [k] : []);
}
