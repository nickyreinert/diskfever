// Recordings: the board at the start and every action since, enough to play a game again exactly, because the state brings its own random numbers.
// A recording: { id, mode, label, start, acts: [[seconds, score after it, kind, ...]], t: seconds, score, moves, chain: longest one, coach: played with its help }.
// The best ones are kept as records, for each mode on its own, together with the games the player wants to keep. They have their own place in the storage, so every mode can read them.
import { TOOLS, COMPILER, move, slide, shift, solveMove, use, bonus } from './engine.js';
import { deliver, second } from './free.js';
import { onTape, rewind } from './rewind.js';
import { program } from './ai.js';
import { flipAI } from './workshop.js';

const KEY = 'pwned.stats', TAPE_KEY = 'pwned.tape';
export const MAX_ACTS = 5000, MAX_KEPT = 20;   // a longer game still counts, but it cannot be watched
export const TOPS = { chain: 'Longest chain', burst: 'Best single move', score: 'Most points', moves: 'Longest game' };   // the first two keep only that one move
const copy = v => JSON.parse(JSON.stringify(v));

// ---------- Playing and playing again ----------
const DO = { swap: (S, a, b) => move(S, a, b), slide: (S, a, b) => slide(S, a, b), shift: (S, i, axis, n) => shift(S, i, axis, n), solve: (S, a, b) => solveMove(S, a, b), rewind: S => rewind(S), mind: (S, id) => program(S, id), ai: S => ({ S: flipAI(S), steps: [] }), auto: S => ({ S: { ...S, auto: S.auto ? 0 : 1 }, steps: [] }) };
export function perform(S, mode, [kind, ...what]) {   // every move and every tool goes through here, in a game as well as in its recording
  const { S: next, steps } = DO[kind] ? DO[kind](S, ...what) : use(S, [...TOOLS, COMPILER].find(t => t.id === kind), ...what);
  const paid = mode === 'free' ? deliver(next, steps) : 0;
  return { S: onTape(S, next), steps, paid };
}
export function wait(S, seconds) { const next = { ...S }; for (let n = 0; n < seconds; n++) second(next); return next; }   // the clock of the orders
export const again = (rec, S, [, , kind, ...what]) => kind === 'wait' ? { S: wait(S, ...what), steps: [] } : perform(S, rec.mode, [kind, ...what]);

// ---------- Recording ----------
export const untouched = S => !S.moves && !S.used && !S.score;
export const begin = (S, mode, label, coach) => bonus(S) ? undefined : { id: Date.now(), mode, label, start: copy(S), acts: [], t: 0, score: 0, moves: 0, chain: 0, ...(coach && { coach: 1 }) };
export function note(rec, before, after, steps, act) {
  if (rec.acts.length < MAX_ACTS) rec.acts.push([rec.t, after.score, ...act]); else rec.cut = 1;
  rec.score = after.score; rec.moves = after.moves;
  rec.chain = Math.max(rec.chain, ...steps.map(q => q.chain || 0));
  rec.tiles = (rec.tiles || 0) + steps.reduce((a, q) => a + (q.k === 'clear' ? q.gone.filter(g => g.t !== 'lock').length : 0), 0);
}
export function noteSecond(rec) {   // an order has lost a second
  const last = rec.acts.at(-1);
  if (last?.[2] === 'wait') last[3]++; else if (rec.acts.length < MAX_ACTS) rec.acts.push([rec.t, rec.score, 'wait', 1]); else rec.cut = 1;
}
export const canWatch = rec => !rec.cut;
export const scoreAt = (rec, t) => rec.acts.findLast(a => a[0] <= t)?.[1] ?? rec.start.score;   // the points this game had after so many seconds

// ---------- Records ----------
const read = key => { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } };   // blocked or broken storage: start over
export const stats = () => ({ modes: {}, kept: [], ...read(KEY) });
const write = (key, v) => { try { localStorage.setItem(key, JSON.stringify(v)); } catch { /* private mode or full: the game goes on without records */ } };
const group = (all, mode) => all.modes[mode] ||= { games: 0, moves: 0, time: 0, tops: {} };
export function noteMove(rec, before, after, steps, act) {   // a single move can be a record of its own
  const chain = Math.max(0, ...steps.map(q => q.chain || 0)), burst = after.score - before.score, all = stats(), { tops } = group(all, rec.mode);
  const news = Object.entries({ chain, burst }).filter(([k, v]) => v > (tops[k]?.value || 0));
  if (!news.length) return [];
  const { tape, ...start } = before;
  for (const [k, value] of news) tops[k] = { value, id: rec.id, mode: rec.mode, label: rec.label, start, acts: [[0, after.score, ...act]], t: 0, score: after.score, moves: 1, chain, ...(rec.coach && { coach: 1 }) };
  write(KEY, all);
  return news.map(([k]) => k);
}
// A game is over, or somebody looks at the records. It can be filed again as it goes on: only what is new since then is added.
export function file(rec) {
  if (!rec?.moves) return;
  const all = stats(), g = group(all, rec.mode), { moves = 0, t = 0, tiles = 0 } = rec.filed || {}, gone = rec.tiles || 0;
  g.games += rec.filed ? 0 : 1; g.moves += Math.max(0, rec.moves - moves); g.time += rec.t - t; g.tiles = (g.tiles || 0) + Math.max(0, gone - tiles);   // counted since V2.22
  rec.filed = { moves: Math.max(moves, rec.moves), t: rec.t, tiles: Math.max(tiles, gone) };
  for (const k of ['score', 'moves']) if (rec[k] > (g.tops[k]?.value || 0)) g.tops[k] = { ...rec, value: rec[k] };
  write(KEY, all);
}
export function keep(rec) { const all = stats(); all.kept = [...all.kept.filter(q => q.id !== rec.id), rec].slice(-MAX_KEPT); write(KEY, all); }
export function drop(id) { const all = stats(); all.kept = all.kept.filter(q => q.id !== id); write(KEY, all); }
// Puts a recording in for the page #tape, to watch it or to play against it. back: the page to return to.
export const load = (rec, watch, back, log) => write(TAPE_KEY, { game: { seed: 0, log, used: 0, run: copy(rec.start), against: rec, watch, back }, best: { level: 1, score: 0 } });
