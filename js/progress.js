// Saved game as a log (stack of events). Level, cards, slots,
// backups and a pending card choice are derived from it.
import { SECTOR } from './levels.js';
const KEY = 'diskfieber.v1';
export const BACKUPS = 3, MAX_SLOTS = 8;

export function derive(log) {
  const wins = log.filter(e => 'win' in e).length;
  const boss = log.reduce((at, e, i) => 'win' in e && log.slice(0, i + 1).filter(q => 'win' in q).length % SECTOR === 0 ? i + 1 : at, 0);
  const cards = log.reduce((c, e) => e.card ? [...c.filter(id => id !== e.out), e.card] : c, []);
  const crashes = log.slice(boss).filter(e => e.crash).length;
  return {
    level: wins + 1, cards, checkpoint: boss, crashes,
    slots: Math.min(MAX_SLOTS, 3 + Math.floor(wins / SECTOR)),
    backups: BACKUPS - crashes,
    score: log.reduce((s, e) => s + (e.win || 0), 0),
    choosing: 'win' in (log.filter(e => !e.crash).at(-1) || {}),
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
