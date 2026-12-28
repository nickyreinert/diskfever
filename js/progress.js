// Saved game as a log (stack of events). Level, cards, slots,
// backups and a pending card choice are derived from it.
import { cleared, storyOf, offIn, GIMMICKS } from './log.js';
import { MIRRORED, SECTOR, slotsAt, TIRED, MAX_TIRED, picksCard, hash } from './levels.js';
import { card, offers } from './cards.js';
import { pick, FROM, SERVER, WORLD, NEW, PIXEL } from './engine.js';
import { AWARDS, HIDDEN } from './awards.js';
import { PICTURES, RETIRED, zerodayAt } from './secrets.js';
import { shop, inOrder, part, MAX_CODE } from './workshop.js';
import { MINIS } from './minis.js';
import { meme, owned } from './memes.js';
import { stock, allowed, CHEATS } from './trainer.js';
import { REGIONS, inWorld } from './world.js';
import { MAX_NODES, LEGS, FORK_FROM, TRADE } from './map.js';
const GONE = ['overclock'];   // cards that are no longer in the game. Old saves stay valid, and the slot is free again
const HELPERS = ['rewind', 'ai', 'mind', 'compiler', 'loop', 'tired', 'zero', 'auto'];   // late tools, the zip bomb, tired defense, the first 0day and the thermostat, explained once
export const GOD = globalThis.location?.hash === '#god';   // test mode, see god.js
export const DAILY = globalThis.location?.hash === '#daily';
export const BOOK = ['#puzzles', '#god-puzzles'].includes(globalThis.location?.hash);   // puzzle book, see book.js. The second one is for testing: all puzzles open
export const MINI = Object.keys(MINIS).find(k => globalThis.location?.hash === `#${k}`);   // a mini-game on its own, each with a saved game of its own, see playroom.js
export const CHALLENGE = MINI ? 'minis' : { '#endless': 'endless', '#timed': 'timed', '#free': 'free', '#tape': 'tape', '#duel': 'duel' }[globalThis.location?.hash.split('=')[0]];   // see challenge.js. tape: a recording to watch or to play against, see record.js. duel: can have a code behind it, see arena.js
const MAIN = 'pwned.v1', KEY = GOD ? 'pwned.god' : DAILY ? 'pwned.daily' : CHALLENGE ? `pwned.${MINI || CHALLENGE}` : BOOK ? `pwned.${location.hash.slice(1)}` : MAIN;
export const FINAL = 100, BACKUPS = 3, SAVE_POINT = 5;   // backups refill every SAVE_POINT levels
export const saves = n => n % SAVE_POINT === 0 || n >= SERVER.last;   // in the world with every region, so none is ever lost

// start: a new game from a later level begins with that many events nobody played.
export const played = log => log[0]?.start ? log.slice(log[0].start + 1) : log;
export const aside = e => !!(e.build || e.met || e.find || e.plug || e.mine || e.shuffle || e.nft || e.coins || 'tired' in e || 'ai' in e || 'auto' in e || 'story' in e || 'late' in e || e.gift || GIMMICKS.some(k => k in e));   // can happen at any time and changes no board
export function derive(log) {
  const wins = log.filter(e => 'win' in e).length;
  let nth = 0;
  const point = log.reduce((at, e, i) => 'win' in e && saves(++nth) ? i + 1 : at, 0);
  const last = log.filter(e => !e.crash && !e.lost && !aside(e)).at(-1) || {};
  const cards = log.reduce((c, e) => e.card ? [...c.filter(id => id !== e.out), e.card] : c, []).filter(id => !GONE.includes(id));
  const refill = Math.max(point, log.findLastIndex(e => e.buy) + 1);   // bought backups count like a save point
  const { built, mined, code } = shop(log), lastWin = log.findLastIndex(e => 'win' in e), lastDone = log.findLastIndex(cleared);
  const presents = log.filter(e => 'late' in e && e.prize), gift = presents.length > log.filter(e => e.gift && !e.pay).length ? presents.at(-1) : undefined, due = 'win' in last && picksCard(wins) || cleared(last) && !!last.prize;
  const since = log.slice(refill), crashes = since.filter(e => e.crash).length;
  return {
    level: wins + 1, cards, checkpoint: point, crashes,
    failed: log.slice(lastDone + 1).filter(e => e.crash).length + log.flatMap(e => e.tries || []).filter(n => n === wins + 1).length,   // tries of this level so far, also those from before a fall back to the save point
    tired: log.findLast(e => 'tired' in e)?.tired ?? TIRED,   // tired defense: how many percent each of them takes off the heat, from the settings
    ai: log.findLast(e => 'ai' in e)?.ai ?? 1,   // the AI from the workshop: 0 while it is switched off
    auto: log.findLast(e => 'auto' in e)?.auto ?? 1,   // the thermostat: 0 while it is switched off
    off: offIn(log),   // gimmicks that are turned off
    story: storyOf(log), easy: wonIn(log)[1],   // easy: levels won in story mode
    slots: slotsAt(wins),
    backups: since.reduce((b, e) => e.crash ? b - !e.back : e.fix ? Math.min(BACKUPS, b + 1) : b, BACKUPS),   // back: a dead end costs none. fix: a repair shop brought one back
    allCrashes: log.reduce((s, e) => s + (e.crash || e.lost || 0), 0),   // lost: crashes from before a fall back to the save point
    score: log.reduce((s, e) => s + (e.win || e.leg || e.side || e.late || 0) - (e.buy || 0) - (e.pay || 0), 0),   // pay: a deal with the trader
    price: 100 * (wins + 1) * 2 ** log.slice(log.findLastIndex(e => 'win' in e) + 1).filter(e => e.buy).length,   // doubles for each purchase in the same level
    due, gift: gift?.of, choosing: due || !!gift,   // due: a card for the way so far. gift: one from a node that was won late, it comes first. prize: bonus game won, or found in a dead end
    shuffles: log.slice(Math.max(lastDone, gift ? log.lastIndexOf(gift) : 0) + 1).filter(e => e.shuffle).length,   // how often the cards of this pick were changed for coins
    built, mined, code, ...stock(log),
    nfts: owned(log),   // pictures from the workshop, see memes.js
    met: log.flatMap(e => e.met || []),   // tiles and late tools Atto has explained
    charged: lastDone >= 0 && log.slice(lastDone).some(e => e.charge),   // the current level starts with more energy
    started: log.slice(lastWin + 1).reduce((on, e) => 'node' in e || e.crash && !e.back ? true : cleared(e) || e.back ? false : on, false),   // the node of the current level is settled. back: a crash in a dead end, the player stands before it again
    ending: [FINAL, SERVER.last, WORLD.last].includes(wins) && played(log).filter(e => 'win' in e).slice(-1).some(e => !e.end),   // end: closing scene was shown
  };
}
// Levels won in each mode, [arcade, story]. Those a later start skipped were not played and do not count.
export function wonIn(log) {
  const won = [0, 0];
  let story = 0;
  for (const e of played(log)) { if ('story' in e) story = e.story; if ('win' in e) won[story]++; }
  return won;
}
// How often each level was won and crashed: { level: { won, crashed, mind } }, mind: wins with the AGI. Wins of replays and of nodes beside the way are in the results, crashes of replays in lost, see data.js. Levels a later start skipped were not played.
export function visits(log, results = {}, lost = {}) {
  const at = {}, of = n => at[n] ||= { won: 0, crashed: 0, mind: 0 }, first = log.length - played(log).length;
  let n = 1;
  log.forEach((e, i) => {
    for (const k of e.crash ? [n] : e.tries || []) of(k).crashed++;
    if ('win' in e) { if (i >= first) of(n).won = 1; n++; }
  });
  for (const [key, [, , times = 1, mind = 0]] of Object.entries(results)) { const q = of(Math.floor(parseFloat(key))); q.won = /[.abcr]/.test(key) ? q.won + times : Math.max(q.won, times); q.mind += mind; }   // whole numbers come first
  for (const [k, times] of Object.entries(lost)) of(k).crashed += times;
  return at;
}
// How often tired defense helped: tries that ran cooler, and levels won in one of them.
export function eased(log) {
  let n = 1, tired = TIRED, tries = 0, won = 0;
  const failed = [];   // the levels of all crashes
  for (const e of log) {
    const more = e.crash ? [n] : e.tries || [];
    if ('tired' in e) tired = e.tired;
    failed.push(...more); if (tired) tries += more.length;
    if ('win' in e) { won += !!tired && failed.includes(n); n++; }
  }
  return { tries, won };
}
// All backups gone: forget everything since the save point, except the card picked for that level, how often each level crashed, the parts built, the pictures, their code and what was in the attic.
export function fallBack(log) {
  const { checkpoint, allCrashes, mined } = derive(log), kept = log.slice(0, checkpoint), then = derive(kept);
  let n = then.level;
  const since = log.slice(checkpoint), picked = then.due ? since.findIndex(e => (e.card || e.skip) && !e.coins && !e.gift) : -1;   // nothing can come before that pick but what happens aside, like a shuffle
  const { cards } = derive([...kept, ...since.slice(picked, picked + 1)]);   // a rank for a card that is gone is paid back
  const tries = since.flatMap(e => { n += 'win' in e; return e.crash ? [n] : e.tries || []; });
  return [...kept, ...since.filter((e, i) => i === picked || i < picked && e.shuffle || e.coins && cards.includes(e.card) || e.build || e.nft || e.sell || e.met || e.find || 'tired' in e || 'ai' in e || 'auto' in e || 'story' in e || GIMMICKS.some(k => k in e) || inWorld(then.level) && (e.card || e.skip) && !e.coins && !e.gift), { lost: allCrashes - then.allCrashes, tries, code: mined - then.mined }];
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
export const DAILY_FROM = FROM.workshop + 1;   // unlocks once every feature it can contain has been explained
export function daily(date = new Date()) {
  const day = [date.getFullYear(), date.getMonth() + 1, date.getDate()], seed = Math.abs(hash(...day));
  const level = [20, 14, 15, 16, 18, 19, 19][date.getDay()];
  return { day: day.map(v => String(v).padStart(2, '0')).join('-'), seed, log: history(level, true, seed), run: null, result: null };
}

// Margin and color of the tiles. opts.look is missing until the player has chosen, see chooseLook() in main.js.
const LOOK = { margin: 75, colour: 75 };
export const lookOf = opts => opts.look || LOOK;

const read = key => { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } };   // blocked or broken storage: start over
export const underway = id => { const { game } = read(`pwned.${id}`) || {}; return !!game?.run && (id !== 'daily' || game.day === daily().day); };   // a mode with a game that is not over yet
export const mainLog = () => read(MAIN)?.game?.log || [];
export const mainResults = () => read(MAIN)?.game?.results;
export const mainBest = () => read(MAIN)?.best || { level: 1, score: 0 };
export function load() {
  const own = read(KEY), today = DAILY && daily();
  const save = own?.game?.log && (!DAILY || own.game.day === today.day) ? own : { game: today || fresh(), best: { level: 1, score: 0 }, opts: { music: true, sfx: true } };
  save.awards ||= [];
  if (!save.game.replay?.run) delete save.game.replay;   // a replay that was over when the page closed
  if (KEY !== MAIN) save.opts = read(MAIN)?.opts || save.opts;   // sound settings follow the main game
  if (KEY !== MAIN && !GOD) save.awards = read(MAIN)?.awards || [];   // earned only there, shown everywhere
  const { margin, colour, ...opts } = save.opts;   // from before there was a look. Whoever changed one of them keeps both
  save.opts = { musicVol: 70, sfxVol: 70, vibrate: true, slow: true, messages: true, motion: 100, alarm: 30, rest: 30, asks: true, tempo: opts.turbo ? 200 : 100, ...((margin > 0 || colour < 100) && { look: { margin, colour } }), ...opts };
  if (save.game.run?.stack) save.game.run = null;   // a module drop, the bonus game before soldering
  for (const run of [save.game.run, save.game.last, save.game.replay?.run, save.game.parked?.run]) if (run?.zero && zerodayAt(run.level)?.id !== run.zero.id) delete run.zero;   // the 0days have moved to other levels since then
  for (const slot of [save.game, save.game.replay, save.game.parked]) if (slot?.run?.raid === 1 && !DAILY && !CHALLENGE) {   // a mirrored board from before V2.108 goes on with the new rules and less to do. What is still open stays open, one tile at least
    const { tape, ...run } = slot.run;
    slot.run = { ...run, raid: 2, heatStep: Math.round(run.heatStep * MIRRORED.heat / 1.5), goals: run.goals.map(g => g.k === 'collect' && g.have < g.need ? { ...g, need: Math.max(g.have + 1, Math.round(g.need * MIRRORED.goal / 4)) } : g) };
    delete slot.rec;   // played by two sets of rules
  }
  if (save.game.last?.raid) save.game.last.raid = 2;
  for (const slot of [save.game, save.game.replay, save.game.parked]) if (slot?.run && !slot.run.unaided && !DAILY && !CHALLENGE) {   // a board from before V2.113 goes on with the new rule for zip bombs
    const { tape, ...run } = slot.run;
    slot.run = { ...run, unaided: 1 };
    delete slot.rec;   // played by two sets of rules
  }
  for (const slot of [save.game, save.game.replay, save.game.parked]) if (slot?.run && slot.run.auto === undefined && !DAILY && !CHALLENGE && !BOOK) {   // a board from before V2.116 gets the thermostat. In its recording that is a switch turned on here
    slot.run = { ...slot.run, auto: 1 };
    slot.rec?.acts.push([slot.rec.t, slot.run.score, 'auto']);
  }
  if (save.game.last) save.game.last.unaided = 1;
  for (const k of ['run', 'last']) if (save.game[k]?.grid?.some(c => c?.t === PIXEL)) save.game[k] = null;   // a picture of glowing pixels, from before the 0days: the level starts again with a new board
  return save;
}
export function storeOpts(save) {   // the settings are the same everywhere, and the main game keeps them
  store(save);
  const main = KEY !== MAIN && read(MAIN);
  if (main) try { localStorage.setItem(MAIN, JSON.stringify({ ...main, opts: save.opts })); } catch { /* as in store */ }
}
export const branch = () => localStorage.setItem('pwned.god', localStorage.getItem(MAIN));   // god mode starts as a copy of the real game, which stays as it is
export function store(save) {
  try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* private mode: the game runs without saving */ }
}

// Save code: seed, log, best score, achievements and best results as text. The board of a running level is left out to keep it short.
const PREFIX = 'PWNED1.';
export const toCode = ({ game, best, awards }) => PREFIX + btoa(JSON.stringify([game.seed, game.log, best.level, best.score, awards, ...(game.results ? [game.results] : [])]));
export function fromCode(text) {   // returns null unless every part is valid
  const whole = v => Number.isSafeInteger(v) && v >= 0;
  const one = v => v === 1, known = v => !!card(v) || GONE.includes(v);
  const kinds = { late: whole, win: whole, leg: whole, side: whole, skip: one, crash: one, card: known, lost: whole, start: whole, buy: v => whole(v) && v > 0, pay: v => whole(v) && v > 0, shuffle: v => whole(v) && v > 0, node: v => whole(v) && v < REGIONS.length, build: v => !!part(v), nft: v => !!meme(v), sell: v => !!meme(v), find: v => whole(v) && v > 0, mine: v => whole(v) && v > 0 && v <= MAX_CODE, plug: v => CHEATS.some(c => c.id === v), met: v => [...Object.values(NEW), ...HELPERS].includes(v), tired: v => whole(v) && v <= MAX_TIRED, ai: v => v === 0 || v === 1, auto: v => v === 0 || v === 1, story: v => v === 0 || v === 1, ...Object.fromEntries(GIMMICKS.map(k => [k, v => v === 0 || v === 1])) }, extras = { of: v => /^[1-9]\d{0,5}\.[0-2][bc]?$/.test(v), gift: one, tries: v => Array.isArray(v) && v.every(n => whole(n) && n > 0), back: one, prize: one, end: one, fix: one, charge: one, trainer: one, out: known, coins: v => whole(v) && v > 0, code: whole, chips: whole };   // chips: what the workshop took before there was code
  const valid = { ...kinds, ...extras };
  const amount = e => e.code === undefined || 'lost' in e || ((cleared(e) || 'late' in e) && e.code <= MAX_CODE) || ('pay' in e && e.code === TRADE);
  const deal = e => (!('fix' in e) || 'win' in e || 'side' in e || 'late' in e) && 'late' in e === 'of' in e && (!('late' in e) || !cleared(e) && !('charge' in e)) && (!('gift' in e) || 'card' in e || 'skip' in e || 'pay' in e) && (!('charge' in e) || 'win' in e || 'side' in e || 'pay' in e) && (!('back' in e) || 'crash' in e && Object.keys(e).length === 2) && (!('nft' in e || 'sell' in e) || 'coins' in e) && (!('shuffle' in e || 'tired' in e || 'ai' in e || 'auto' in e || 'story' in e || GIMMICKS.some(k => k in e)) || Object.keys(e).length === 1) && (!('coins' in e) || ('card' in e || 'nft' in e || 'sell' in e) && Object.keys(e).length === 2) && (!('tries' in e) || e.tries.length <= e.lost) && (!('pay' in e) || Object.keys(e).length === 2 + ('gift' in e) && ['card', 'code', 'charge'].some(k => k in e));
  // Choices on the map: one per level and another after a dead end, none before the traces split. At most one dead end and all but the last leg of a long way next to a number. Whether the node exists is up to route() in map.js, because the map may change with new features.
  const once = log => log.every((e, i) => {
    if (!('node' in e || 'leg' in e || 'side' in e)) return true;
    const before = log.slice(0, i), current = before.slice(before.findLastIndex(q => 'win' in q) + 1);
    if (before.filter(q => 'win' in q).length + 1 < FORK_FROM) return false;
    if ('leg' in e) return !('win' in e || 'side' in e || 'prize' in e) && current.filter(q => 'leg' in q).length < LEGS - 1;
    if ('side' in e) return !('win' in e) && !current.some(q => 'side' in q);
    return Object.keys(e).length === 1 && (e.node < MAX_NODES || inWorld(before.filter(q => 'win' in q).length + 1)) && !current.slice(current.findLastIndex(q => 'side' in q || q.back) + 1).some(q => 'node' in q);
  });
  const event = e => e && Object.keys(e).some(k => Object.hasOwn(kinds, k)) && Object.entries(e).every(([k, v]) => Object.hasOwn(valid, k) && valid[k](v)) && amount(e) && deal(e);
  // Best results: { level: [moves, heat, wins, wins with the AGI] }, only for levels below the highest one reached. 'level.k' is a node beside the way, which can also lie next to the current level, an a, b or c after it a level of a long way. An r at the end: won with the rig of today.
  const scores = (v, top) => v === undefined || (!!v && typeof v === 'object' && !Array.isArray(v) && Object.entries(v).every(([n, q]) => /^[1-9]\d{0,5}(\.[0-2])?[abc]?r?$/.test(n) && (/[.abc]/.test(n) ? Math.floor(parseFloat(n)) <= top && parseFloat(n) >= FORK_FROM : parseFloat(n) < top) && Array.isArray(q) && (q.length === 2 || [3, 4].includes(q.length) && q[2] > 0 && q[2] < 1e5 && !(q.length === 4 && !(q[3] > 0 && q[3] <= q[2]))) && q.every(whole) && q[0] < 1e5 && q[1] < 100));   // codes from before V2.78 have no wins, and the last one is only there if it is not 0
  try {
    const clean = text.replace(/\s/g, '');
    if (!clean.startsWith(PREFIX)) return null;
    const [seed, log, level, score, awards = [], results] = JSON.parse(atob(clean.slice(PREFIX.length)));
    return whole(seed) && Array.isArray(log) && log.every(event) && once(log) && log.every((_, i) => allowed(log, i)) && log.every((e, i) => !e.sell || owned(log.slice(0, i)).some(q => q.nft === e.sell)) && inOrder(log.flatMap(e => e.build || [])) && whole(level) && whole(score) && Array.isArray(awards) && awards.every(id => [...AWARDS, ...HIDDEN, ...RETIRED].some(a => a.id === id) || PICTURES.includes(id)) && scores(results, level) ? { game: { seed, log, run: null, ...(results && { results }) }, best: { level, score }, awards } : null;
  } catch { return null; }
}
