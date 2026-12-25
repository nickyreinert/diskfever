// Puzzle book: numbered puzzles, the same for everybody and without an end. Everything about a puzzle comes from its number,
// so a change here or in the generator gives every player other puzzles.
import { DISK, CHIP, JOY, TAPE, FAN, BAT, STONE, OFF, N, pick, rnd } from './engine.js';
import { hash } from './levels.js';
import { generate } from './puzzle.js';

export const CHAPTER = 10;
export const isMaster = n => n % CHAPTER === 0;
// Twists: number of the first puzzle with it, name, and what Atto says there. look: tiles to point at.
export const TWISTS = {
  stones: { from: 11, name: 'Bolted blocks', text: 'Bolted blocks! They never move and never clear, so tiles pile up on them.', look: c => c?.t === STONE },
  side: { from: 21, name: 'Tilted', text: 'Tilted! Here tiles slide sideways instead of down. The small arrows show the way.' },
  locks: { from: 31, name: 'Locks', text: 'Grey tiles are locked, you cannot move them. A match opens the lock, a second one clears the tile.', look: c => c?.lock },
  off: { from: 41, name: 'Off switches', text: 'Off switches go last! They only clear once every other tile is gone.', look: c => c?.t === OFF },
  head: { from: 51, name: 'Read heads', text: 'A read head! Swap it with any neighbour and it clears its whole line.', look: c => c?.s },
};
const KEYS = Object.keys(TWISTS);
export const twistAt = n => KEYS.find(k => TWISTS[k].from === n);

// Hardness inside a chapter: starts easy, climbs, ends with the master puzzle.
const WAVE = [-1.6, -1, -0.6, -0.8, -0.2, 0, -0.3, 0.2, 0.4, 1.4];
// Swaps, chance to win by luck, colours and width for each step of hardness.
const STEPS = [
  [2, 0.5, 4, 4], [2, 0.35, 4, 4], [3, 0.25, 4, 4], [3, 0.18, 4, 5], [3, 0.13, 4, 5], [3, 0.09, 5, 5], [4, 0.06, 5, 5], [4, 0.04, 5, 6],
  [4, 0.028, 5, 6], [5, 0.02, 5, 6], [5, 0.014, 5, 6], [5, 0.01, 5, 7], [6, 0.007, 6, 7], [6, 0.005, 6, 7], [6, 0.0035, 6, 7], [6, 0.0025, 6, 8],
];
export function plan(n) {
  const S = { rng: hash(n, 1992) }, block = Math.floor((n - 1) / CHAPTER), at = (n - 1) % CHAPTER, first = twistAt(n);
  const hard = 1.5 + block * 1.35 - Math.max(0, block - 5) * 0.75 + WAVE[at] * (1 + Math.min(block, 5) * 0.25);
  const [swaps, target, colours, wide] = STEPS[first ? 0 : Math.max(0, Math.min(STEPS.length - 1, Math.floor(hard)))];
  // Twists: alone at first, every other puzzle of its chapter keeps the new one, then more and more are mixed.
  const known = KEYS.filter(k => TWISTS[k].from <= n), fresh = known.find(k => TWISTS[k].from > n - CHAPTER), use = fresh && (at % 2 === 0 || isMaster(n)) ? [fresh] : [];
  const many = first ? 1 : isMaster(n) ? 2 + (block > 6) : at < 5 ? 1 : 1 + Math.round(rnd(S));
  for (const rest = known.filter(k => !use.includes(k)); use.length < many && rest.length;) use.push(...rest.splice(Math.floor(rnd(S) * rest.length), 1));
  const has = k => use.includes(k);
  return { use, swaps, target, traps: hard < 3 ? [1, 2] : [Math.min(6, Math.floor(hard / 2)), N], wide: has('stones') ? Math.max(5, wide) : wide, kinds: [DISK, CHIP, JOY, TAPE, BAT, FAN].slice(0, colours - has('off')),
    dir: has('side') ? pick(S, ['left', 'right']) : 'down', stones: has('stones') ? 1 + (hard > 3) + (hard > 8) : 0, locks: has('locks') ? 1 + (hard > 6) + (hard > 10) : 0, off: has('off'), head: has('head') };
}
export function make(n) {
  const p = plan(n), S = { level: n, rng: hash(n, 5), next: 1, cards: [], types: p.kinds, floor: Array(N).fill(0), heat: 0, energy: 0, moves: 0, used: 0, score: 0, goals: [], boss: null, target: 0, heatStep: 0, dir: p.dir };
  S.puzzle = { n, left: p.swaps, prev: null };
  S.grid = generate(S, p).map(c => c && { id: S.next++, ...c });
  S.goals.push({ k: 'clear', have: 0, need: S.grid.filter(c => c && c.t !== STONE).length });
  return S;
}

export function bookTour(S) {
  if (S.puzzle.n === 1) return [
    { text: 'Welcome to the puzzle book! Clear every tile with the swaps you have.', point: 'goals' },
    { text: 'Undo, restart and skip are free, take all the time you want. Solve all ten to open the next ten. If you are stuck, tap me: I help in three small steps.', point: 'help' },
  ];
  const twist = TWISTS[twistAt(S.puzzle.n)];
  return twist ? [{ text: twist.text, look: q => twist.look ? q.grid.flatMap((c, i) => twist.look(c) ? [i] : []) : [] }] : [];
}

// Notes of the player, derived from the log: { solve: n }, { skip: n } and { help: n } (asked Atto about puzzle n).
export function notes(log) {
  const solved = new Set(), clean = new Set(), helped = new Set(), skipped = new Set();
  for (const { solve, skip, help } of log) {
    if (help) helped.add(help);
    if (solve) { solved.add(solve); if (!helped.delete(solve)) clean.add(solve); }
    if (skip) skipped.add(skip);
  }
  // Ten puzzles are open at a time. The next ten follow once all of these are solved, so skipping only leads around in them.
  let last = 0, rest = [];
  while (!rest.length) { last += CHAPTER; rest = Array.from({ length: CHAPTER }, (_, i) => last - CHAPTER + i + 1).filter(i => !solved.has(i)); }
  const next = rest.find(i => !skipped.has(i)) ?? rest[0], after = n => rest.find(i => i > n) ?? rest.find(i => i !== n);
  return { solved, clean, helped, skipped, last, next, after };   // last: the last open puzzle, next: the first open one that was never skipped, after(n): where skipping leads, undefined when n is the only one left
}
