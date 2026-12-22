// Saved game as a log (stack of events). Level, cards, slots,
// backups and a pending card choice are derived from it.
import { SECTOR, picksCard } from './levels.js';
import { card } from './cards.js';
export const GOD = globalThis.location?.hash === '#god';   // test mode, see god.js
const KEY = GOD ? 'diskfieber.god' : 'diskfieber.v1';
export const BACKUPS = 3, MAX_SLOTS = 12, SAVE_POINT = 5;   // backups refill every SAVE_POINT levels

export function derive(log) {
  const wins = log.filter(e => 'win' in e).length;
  const point = log.reduce((at, e, i) => 'win' in e && log.slice(0, i + 1).filter(q => 'win' in q).length % SAVE_POINT === 0 ? i + 1 : at, 0);
  const last = log.filter(e => !e.crash).at(-1) || {};
  const cards = log.reduce((c, e) => e.card ? [...c.filter(id => id !== e.out), e.card] : c, []);
  const crashes = log.slice(point).filter(e => e.crash).length;
  return {
    level: wins + 1, cards, checkpoint: point, crashes,
    slots: Math.min(MAX_SLOTS, 3 + Math.floor(wins / SECTOR)),
    backups: BACKUPS - crashes,
    score: log.reduce((s, e) => s + (e.win || 0), 0),
    choosing: 'win' in last && (picksCard(wins) || !!last.prize),   // prize: bonus game won
  };
}
export const fresh = () => ({ seed: Math.floor(Math.random() * 2 ** 31), log: [], run: null });

export function load() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    if (s?.game?.log) return s;
  } catch { /* blocked or broken storage: start over */ }
  return { game: fresh(), best: { level: 1, score: 0 }, opts: { music: true, sfx: true, turbo: false } };
}
export function store(save) {
  try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* private mode: the game runs without saving */ }
}

// Save code: seed, log and best score as text. The board of a running level is left out to keep it short.
const PREFIX = 'DISKFEVER1.';
export const toCode = ({ game, best }) => PREFIX + btoa(JSON.stringify([game.seed, game.log, best.level, best.score]));
export function fromCode(text) {   // returns null unless every part is valid
  const whole = v => Number.isSafeInteger(v) && v >= 0;
  const event = e => e && (whole(e.win) || e.skip === 1 || e.crash === 1 || (!!card(e.card) && (e.out === undefined || !!card(e.out))));
  try {
    const clean = text.replace(/\s/g, '');
    if (!clean.startsWith(PREFIX)) return null;
    const [seed, log, level, score] = JSON.parse(atob(clean.slice(PREFIX.length)));
    return whole(seed) && Array.isArray(log) && log.every(event) && whole(level) && whole(score) ? { game: { seed, log, run: null }, best: { level, score } } : null;
  } catch { return null; }
}
