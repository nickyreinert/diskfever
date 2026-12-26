// Big data: what the player has cleared, made and set off, and when they play. Counted since V2.85, on this device only.
import { MAGNET } from './engine.js';

const KEY = 'pwned.data';
const NONE = { tiles: {}, made: {}, fired: {}, chains: {}, acts: {}, broken: {}, minis: {}, hours: Array(24).fill(0), days: {}, longest: { s: 0 } };   // hours, days, longest: seconds. days: by date
export const data = () => { try { return { ...structuredClone(NONE), ...JSON.parse(localStorage.getItem(KEY)) }; } catch { return structuredClone(NONE); } };
export const keepData = d => { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch { /* private mode or full: the game goes on without counting */ } };

const add = (of, k, n = 1) => { if (n > 0) of[k] = (of[k] || 0) + n; };
const wall = S => (S.floor || []).reduce((a, b) => a + b, 0);
const special = c => c?.t === MAGNET ? 'magnet' : c?.s !== 'loop' && c?.s;
export function tally(d, before, steps, [act, a, b]) {   // one move of the player, with everything it set off
  let layers = wall(before);
  const pair = act === 'swap' ? [a, b].map(i => special(before.grid[i])).filter(Boolean) : [], one = pair.length === 2 && pair.filter(k => k === 'magnet').length !== 1 && steps.find(q => q.k === 'clear');   // two special tiles swapped with each other go off as one blast
  add(d.acts, act);
  for (const q of steps) {
    const now = wall(q.S);
    add(d.broken, 'floor', layers - now); layers = now;
    if (q.k === 'armed') add(d.made, 'loop');
    if (q.k !== 'clear') continue;
    for (const { t } of q.gone) t === 'lock' ? add(d.broken, 'lock') : add(d.tiles, t);
    for (const c of q.made.map(i => q.S.grid[i])) if (c.s || c.t === MAGNET) add(d.made, c.s || 'magnet');
    for (const k of q === one ? [...pair, ...q.blasts.slice(1).map(z => z.k)] : q.blasts.map(z => z.k)) add(d.fired, k);
  }
  add(d.fired, 'loop', +steps.some(q => q.k === 'loop'));
  if (pair.length === 2) add(d.acts, 'pair');
  const chain = Math.max(0, ...steps.map(q => q.chain || 0));
  if (chain > 1) add(d.chains, chain);
}
export const won = (d, k) => add(d.minis, k);   // a mini-game

export const dayOf = date => [date.getFullYear(), date.getMonth() + 1, date.getDate()].map(v => String(v).padStart(2, '0')).join('-');
export function clock(d, seconds, now, since) {   // since: when this sitting began. It ends with a break, see agents.js
  const date = new Date(now), day = dayOf(date), s = Math.round((now - since) / 1000);
  add(d.hours, date.getHours(), seconds); add(d.days, day, seconds);
  if (s > d.longest.s) d.longest = { s, day };
}
export function streak(days) {   // most days in a row
  const noon = Object.keys(days).sort().map(k => Math.round(new Date(`${k}T12:00`) / 864e5));
  let best = 0, run = 0;
  noon.forEach((n, i) => { run = n - noon[i - 1] === 1 ? run + 1 : 1; best = Math.max(best, run); });
  return best;
}
export const span = s => (s < 60 ? `${Math.round(s)} s` : s < 3600 ? `${Math.floor(s / 60)} min` : `${Math.floor(s / 3600).toLocaleString('en-US')} h ${Math.floor(s % 3600 / 60)} min`).replaceAll(' ', '\u00a0');
