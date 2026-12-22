// Saved game as a log (stack of events). Level, cards, slots,
// backups and a pending card choice are derived from it.
import { SECTOR, picksCard, hash } from './levels.js';
import { card, offers } from './cards.js';
import { pick, FROM } from './engine.js';
export const GOD = globalThis.location?.hash === '#god';   // test mode, see god.js
export const DAILY = globalThis.location?.hash === '#daily';
const MAIN = 'diskfieber.v1', KEY = GOD ? 'diskfieber.god' : DAILY ? 'diskfieber.daily' : MAIN;
export const BACKUPS = 3, MAX_SLOTS = 12, SAVE_POINT = 5;   // backups refill every SAVE_POINT levels

export function derive(log) {
  const wins = log.filter(e => 'win' in e).length;
  const point = log.reduce((at, e, i) => 'win' in e && log.slice(0, i + 1).filter(q => 'win' in q).length % SAVE_POINT === 0 ? i + 1 : at, 0);
  const last = log.filter(e => !e.crash).at(-1) || {};
  const cards = log.reduce((c, e) => e.card ? [...c.filter(id => id !== e.out), e.card] : c, []);
  const refill = Math.max(point, log.findLastIndex(e => e.buy) + 1);   // bought backups count like a save point
  const crashes = log.slice(refill).filter(e => e.crash).length;
  return {
    level: wins + 1, cards, checkpoint: point, crashes,
    slots: Math.min(MAX_SLOTS, 3 + Math.floor(wins / SECTOR)),
    backups: BACKUPS - crashes,
    score: log.reduce((s, e) => s + (e.win || 0) - (e.buy || 0), 0),
    price: 100 * (wins + 1) * 2 ** log.slice(log.findLastIndex(e => 'win' in e) + 1).filter(e => e.buy).length,   // doubles for each purchase in the same level
    choosing: 'win' in last && (picksCard(wins) || !!last.prize),   // prize: bonus game won
  };
}
export const fresh = () => ({ seed: Math.floor(Math.random() * 2 ** 31), log: [], run: null });

// A believable history up to a level: every card pick a player would have had by then, chosen from the seed.
export function history(level, withCards, seed) {
  const log = [], S = { rng: seed };
  for (let n = 1; n < level; n++) {
    log.push({ win: 100 * n });
    const p = derive(log);
    if (!p.choosing) continue;
    const own = new Set(p.cards);
    const list = withCards ? offers(n, p.cards, S.rng + n).filter(c => own.has(c.id) || own.size < p.slots) : [];
    log.push(list.length ? { card: pick(S, list).id } : { skip: 1 });
  }
  return log;
}

// Daily level: same board and cards for everybody on that date. It gets harder from Monday to Sunday.
export const DAILY_FROM = FROM.side + 1;   // unlocks once every feature it can contain has been explained
export function daily(date = new Date()) {
  const day = [date.getFullYear(), date.getMonth() + 1, date.getDate()], seed = Math.abs(hash(...day));
  const level = [20, 14, 15, 16, 18, 19, 19][date.getDay()];
  return { day: day.map(v => String(v).padStart(2, '0')).join('-'), seed, log: history(level, true, seed), run: null, result: null };
}

const read = key => { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } };   // blocked or broken storage: start over
export function load() {
  const own = read(KEY), today = DAILY && daily();
  const save = own?.game?.log && (!DAILY || own.game.day === today.day) ? own : { game: today || fresh(), best: { level: 1, score: 0 }, opts: { music: true, sfx: true, turbo: false } };
  if (KEY !== MAIN) save.opts = read(MAIN)?.opts || save.opts;   // sound settings follow the main game
  if (Array.isArray(save.game.run?.stack?.piece)) save.game.run = null;   // bonus game from before bent modules existed
  return save;
}
export function store(save) {
  try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* private mode: the game runs without saving */ }
}

// Save code: seed, log and best score as text. The board of a running level is left out to keep it short.
const PREFIX = 'DISKFEVER1.';
export const toCode = ({ game, best }) => PREFIX + btoa(JSON.stringify([game.seed, game.log, best.level, best.score]));
export function fromCode(text) {   // returns null unless every part is valid
  const whole = v => Number.isSafeInteger(v) && v >= 0;
  const event = e => e && (whole(e.win) || e.skip === 1 || (whole(e.buy) && e.buy > 0) || e.crash === 1 || (!!card(e.card) && (e.out === undefined || !!card(e.out))));
  try {
    const clean = text.replace(/\s/g, '');
    if (!clean.startsWith(PREFIX)) return null;
    const [seed, log, level, score] = JSON.parse(atob(clean.slice(PREFIX.length)));
    return whole(seed) && Array.isArray(log) && log.every(event) && whole(level) && whole(score) ? { game: { seed, log, run: null }, best: { level, score } } : null;
  } catch { return null; }
}
