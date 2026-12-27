// Big data: what the player has cleared, made and set off, and when they play. Counted since V2.85, on this device only.
import { MAGNET } from './engine.js';

const KEY = 'pwned.data';
const NONE = { tiles: {}, made: {}, fired: {}, chains: {}, acts: {}, broken: {}, minis: {}, areas: {}, lost: {}, runs: {}, hours: Array(24).fill(0), days: {}, longest: { s: 0 } };   // hours, days, longest: seconds. days: by date. areas: { tiles, cooled, s } for each area of the map, main game and replays, since V2.120. lost: replays that crashed, by level
export const data = () => { try { return { ...structuredClone(NONE), ...JSON.parse(localStorage.getItem(KEY)) }; } catch { return structuredClone(NONE); } };
export const keepData = d => { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch { /* private mode or full: the game goes on without counting */ } };

const add = (of, k, n = 1) => { if (n > 0) of[k] = (of[k] || 0) + n; };
const wall = S => (S.floor || []).reduce((a, b) => a + b, 0);
const special = c => c?.t === MAGNET ? 'magnet' : c?.s !== 'loop' && c?.s;
const placeIn = (d, area) => area === undefined ? {} : d.areas[area] ||= {};
export function tally(d, before, steps, [act, a, b], area) {   // one move of the player, with everything it set off
  const here = placeIn(d, area);
  let layers = wall(before), heat = before.heat;
  const pair = act === 'swap' ? [a, b].map(i => special(before.grid[i])).filter(Boolean) : [], one = pair.length === 2 && pair.filter(k => k === 'magnet').length !== 1 && steps.find(q => q.k === 'clear');   // two special tiles swapped with each other go off as one blast
  add(d.acts, act);
  for (const q of steps) {
    const now = wall(q.S);
    add(d.broken, 'floor', layers - now); layers = now;
    if (act !== 'rewind') add(here, 'cooled', Math.round(heat - q.S.heat)); heat = q.S.heat;   // rewind takes heat back, it does not cool
    if (q.k === 'armed') add(d.made, 'loop');
    if (q.k !== 'clear') continue;
    for (const { t } of q.gone) t === 'lock' ? add(d.broken, 'lock') : (add(d.tiles, t), add(here, 'tiles'));
    for (const c of q.made.map(i => q.S.grid[i])) if (c.s || c.t === MAGNET) add(d.made, c.s || 'magnet');
    for (const k of q === one ? [...pair, ...q.blasts.slice(1).map(z => z.k)] : q.blasts.map(z => z.k)) add(d.fired, k);
  }
  add(d.fired, 'loop', +steps.some(q => q.k === 'loop'));
  if (pair.length === 2) add(d.acts, 'pair');
  const chain = Math.max(0, ...steps.map(q => q.chain || 0));
  if (chain > 1) add(d.chains, chain);
}
export const won = (d, k) => add(d.minis, k);   // a mini-game
export const lost = (d, level) => add(d.lost, level);   // a replay. Crashes of the real game are in the log

// Every won game of a level, to compare them, the oldest first. key: see resultKey() in replay.js. run: { at, moves, heat, s, score, agi }. old: the best result from before V2.125, when only that was kept. It becomes a run without a date, n: best of how many.
const RUNS = 30;
export function noteRun(d, key, run, old) {
  const list = d.runs[key] ||= old ? [{ moves: old[0], heat: old[1], n: old[2] ?? 1 }] : [];
  list.push(run);
  if (list.length > RUNS) { const top = bestOf(list, 'moves', Math.min); list.splice(list.findIndex(q => q.moves !== top), 1); }   // the one with the fewest moves stays
}
export const bestOf = (list, k, least) => least(...list.map(q => q[k]).filter(v => v !== undefined));
export const dayOf = date => [date.getFullYear(), date.getMonth() + 1, date.getDate()].map(v => String(v).padStart(2, '0')).join('-');
export function clock(d, seconds, now, since, area) {   // since: when this sitting began. It ends with a break, see agents.js
  const date = new Date(now), day = dayOf(date), s = Math.round((now - since) / 1000);
  add(d.hours, date.getHours(), seconds); add(d.days, day, seconds); add(placeIn(d, area), 's', seconds);
  if (s > d.longest.s) d.longest = { s, day };
}
export function streak(days) {   // most days in a row
  const noon = Object.keys(days).sort().map(k => Math.round(new Date(`${k}T12:00`) / 864e5));
  let best = 0, run = 0;
  noon.forEach((n, i) => { run = n - noon[i - 1] === 1 ? run + 1 : 1; best = Math.max(best, run); });
  return best;
}
export const span = s => (s < 60 ? `${Math.round(s)} s` : s < 3600 ? `${Math.floor(s / 60)} min` : `${Math.floor(s / 3600).toLocaleString('en-US')} h ${Math.floor(s % 3600 / 60)} min`).replaceAll(' ', '\u00a0');
