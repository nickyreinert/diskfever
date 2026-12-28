// Level generator: same number + same seed = same level.
import { zerodayAt } from './secrets.js';
import { SERVER, WORLD, GLOW, shine, area, moves, nextBay, blocked, CALM_SCANNER, NEW, KIN, PATCH, SPEAKER, TAB, MONITOR, WORM, BUFFER, PAUSE, JOKER, MOUSE, N, W, DISK, CHIP, JOY, TAPE, FAN, BAT, SCANNER, MAGNET, TERM, LOG, CD, CODE, HOLE, QUBIT, FINALE, newTile, settle, aimVirus, nextIntent, MILD, pick, rnd, count, groups, FROM, ATTACKS, capacity, active, logsFit, openPopup, entangle, layPipe } from './engine.js';
import { generate } from './puzzle.js';
import { MINIS } from './minis.js';
import { holes } from './shapes.js';
import { WORLDS } from './worlds.js';
import { FULL } from './ai.js';
import { inWorld, WORTH } from './world.js';

export const SECTOR = 10;
export const isBonus = n => n >= FROM.bonus && n % 10 === FROM.bonus && !inWorld(n);   // the world has only real levels
// Bonus games, named after their key in FROM: each new one gets its own first level, soldering fills the gap, after the last one they take turns.
const BONUS = ['bonus', 'puzzle', 'defrag', 'scan', 'chain'];
export const bonusKind = n => !isBonus(n) ? null : n < FROM.puzzle ? 'bonus' : BONUS.find(k => FROM[k] === n) || (n < FROM.chain ? 'bonus' : BONUS[((n - FROM.chain) / 10 - 1) % BONUS.length]);
export const isPuzzle = n => bonusKind(n) === 'puzzle';
export const picksCard = n => n >= FROM.cards && n < SERVER.first && n % 2 === 0;   // after level 100 the PC is ours and the workshop goes on
export const MAX_SLOTS = 12, slotsAt = wins => Math.min(MAX_SLOTS, 3 + Math.floor(wins / SECTOR));   // for cards
// Difficulty comes in waves: each block of ten starts easier than the last one ended, then climbs to the boss.
const WAVE = [0, 1, 1, 2, 1, 2, 0, 3, 4, 3];
const block = n => Math.floor((n - 1) / 10), wave = n => WAVE[(n - 1) % 10], late = n => Math.max(0, block(n) - 4), extra = n => inServer(n) ? isFirst(n) || isRaid(n) ? 2 : 3 : n > 100 ? block(n) < 12 ? 2.8 : 1.8 : newTileAt(n) ? 1 : 1 + Math.max(0, block(n) - 7) * 0.2;   // extra: more to do from level 81 to 100, where abilities pile up. After level 100 there is even more to collect, as the AGI runs several times per level: measured with test/human.js, to last about twice as long as before V2.133, and up to level 120 also for a player who runs the AGI whenever it is charged. late: from level 51 on, extra heat and stronger bosses to match the workshop
// The abilities of the later tiles cool and clear more than the first six, so the PC runs hotter where the player knows many of them.
// The server is hotter than the levels after it, as the AGI grows there. Mirrored boards are hot anyway.
// In the world the AGI is complete and every region taken helps, so it is hotter still. After it the heat grows by itself with every ten levels.
const RANKED = 1.1;   // after the last card pick, with some 45 ranks in the PC: measured with test/human.js against the time when cards ended at rank 3
const hotter = n => n > WORLD.last ? isRaid(n) ? 1.2 : isBoss(n) ? 1.75 : 1.3 : inWorld(n) ? n === WORLD.last ? 1.75 : isRaid(n) ? 1.8 : isBoss(n) ? 2.1 : 1.85 : inServer(n) ? n === SERVER.last ? 2.3 : isRaid(n) ? 1.5 : isBoss(n) ? 1.4 : isFirst(n) ? n === FROM.dark ? 1.55 : 1.25 : 1.7 : n <= 60 || n > 100 || newTileAt(n) ? 1 : n <= 80 ? 1.1 : n === FROM.finale ? 1.2 : n % 10 ? 1.4 : 1.45;
// tilt: from the node on the map, 2 for shortcuts, 1 for overclocked ones, -1 for easy ones. Levels 81 to 100 are hot already, so there the tilt adds less heat.
const full = n => n > 80 && n <= 100;
const heatTilt = (n, tilt) => tilt > 0 ? tilt * (full(n) ? 3 : 2 + block(n) * 0.35) : tilt * (1.8 + block(n) * 0.3);
const goalTilt = (n, tilt) => 1 + tilt * (tilt < 0 ? 0.15 : isRaid(n) ? 0.1 : 0.2);   // mirrored levels have more to do already, see MIRRORED
// How much longer a level lasts: more to do and as much less heat per move. Level 1 stays short, from level 9 on it is the full length.
const long = n => n === FROM.finale ? 1 : 1 + Math.min(n - 1, 8) / 8 * 0.7;   // the last boss has an energy of its own, see FINALE_HP
// In late levels one move does a lot, as cards and tiles pile up. So from level 71 on there is more to do, or they are over after a few moves. From 81 to 99 cards and workshop are nearly complete, so they want another 0.6. Bosses and the server last long enough. Measured with test/human.js.
const more = n => isBoss(n) || inServer(n) ? 0 : Math.max(0, Math.min(n - 70, 30)) / 30 * 0.8 + (full(n) ? 0.6 : 0);
// Line drags do a lot, so levels with mice want more and run warmer. Measured with test/human.js, with and without drags.
const mice = n => kinds(n, true).includes(MOUSE), MORE = 1.35, WARMER = 1.12;
export const inServer = n => n >= SERVER.first && n <= SERVER.last;
// What each of them is about, instead of a random mix. Levels with something new and the bonus game need no entry.
const PLAN = { 101: ['trial'], 103: ['hot'], 105: ['mail', 'isdn'], 106: ['lock'], 109: ['bay', 'popup', 'pipe'], 110: ['flip'], 111: ['dark', 'isdn'], 112: ['bay', 'quant'], 113: ['hot', 'lock'], 114: ['dark', 'bay'], 115: ['bay', 'trial'] };
export const isBoss = n => n % SECTOR === 0 || n === SERVER.last || n === WORLD.last;
export const isRaid = n => n >= FROM.raid && n !== WORLD.first && [3, 6].includes(n % 10);   // mirrored boards: twice in every ten levels, on endings that are free of bonus games and bosses
export const MIRRORED = { goal: 1.6, heat: 1.3 };
export const sectorOf = n => Math.ceil(n / SECTOR);
export const areaOf = n => inWorld(n) ? WORLD.area : inServer(n) ? SERVER.area : sectorOf(n);   // the place on the map. After the tenth one: the server, then the world
export const span = a => a === WORLD.area ? [WORLD.first, WORLD.last] : a === SERVER.area ? [SERVER.first, SERVER.last] : [a * SECTOR - SECTOR + 1, a * SECTOR];   // first and last level of an area
export const isEntry = n => span(areaOf(n))[0] === n;
export const hash = (...v) => v.reduce((h, k) => Math.imul(h ^ (k + 0x9E3779B9), 0x5BD1E995) ^ (h >>> 13), 0x2F0B4C47) | 0;

export const sectorKind = s => s === WORLD.area ? 'World' : s === SERVER.area ? 'Server' : WORLDS[(s - 1) % WORLDS.length].name;   // look and jingle of each kind: themes.js
export const sectorName = s => s === WORLD.area ? 'The world' : s === SERVER.area ? 'The server' : sectorKind(s);
const FRONT = ['Boot', 'Net', 'Disk', 'File', 'Data', 'Port', 'Root', 'Byte'];
const BACK = ['guard', 'shield', 'warden', 'doctor', 'sentry', 'marshal', 'keeper', 'sheriff'];

const FINALE_HP = 4500;   // three parts of the same size, so it must divide by three. Measured with test/human.js: about as long as the bosses before it
const FAMILIES = [[DISK, SPEAKER], [CHIP, MONITOR], [JOY, PATCH, WORM, PAUSE], [TAPE, TAB, MOUSE], [BAT, BUFFER]];
const since = t => FROM[Object.keys(NEW).find(k => NEW[k] === t)] || 0;
export const newTileAt = n => NEW[Object.keys(NEW).find(k => FROM[k] === n)];
export function world(n) {   // tiles next to the fans. After the last world every block of ten draws its own mix
  const S = { rng: hash(block(n), 64) };
  return (WORLDS[block(n)]?.tiles || [...FAMILIES.map(f => pick(S, f)), ...(rnd(S) < 0.5 ? [JOKER] : [])]).map(t => n < since(t) ? KIN[t] : t).map(t => t === CHIP && n >= FROM.workshop ? CODE : t).filter(t => t !== undefined);
}
export const kinds = (n, plain) => {   // normal types on the board, never more than six. plain: a level instead of a bonus game
  const mini = isBonus(n) && !plain, [a, b, c, d, e] = mini ? WORLDS[0].tiles : world(n);
  return [a, b, c, d, ...(n >= FROM.heat && !mini ? [FAN] : []), ...(n >= FROM.tools && !mini ? [e] : [])];
};
const WILD = 0.03;   // share of wildcards among new tiles
const virusTurn = n => (n - FROM.virus) % 3 === 0;   // scanners only every third level, so never several in a row
const isFirst = n => Object.values(FROM).includes(n);   // something is new here

// Later features of a level. A new one comes alone. From the mouse world on there are at most two hazards and one helper, those of the same world more often.
export const HAZARDS = ['flip', 'hot', 'lock', 'virus', 'mail', 'popup', 'dark', 'bay', 'quant', 'cable'], HELPERS = ['trial', 'isdn', 'pipe'];
const some = (S, n, list, amount) => list.filter(k => FROM[k] <= n && (k !== 'virus' || virusTurn(n))).map(k => ({ k, r: rnd(S) + (block(FROM[k]) === block(n) ? 0.5 : 0) })).sort((a, b) => b.r - a.r).slice(0, amount).map(q => q.k);
function mix(S, n) {
  if (newTileAt(n)) return [];
  if (PLAN[n]) return PLAN[n];
  const odds = { flip: 0.35, hot: 0.5, cable: isBoss(n) || isFirst(n) ? 0 : 0.33 };
  if (n < FROM.mail) return Object.keys(odds).filter(k => n === FROM[k] || (n > FROM[k] && rnd(S) < odds[k]));
  if (isFirst(n)) return n === FROM.twin ? ['lock'] : Object.keys(FROM).filter(k => FROM[k] === n);
  return [...some(S, n, isBoss(n) ? ['flip', 'hot'] : HAZARDS, isBoss(n) || wave(n) < 1 ? 1 : 2), ...some(S, n, HELPERS, rnd(S) < 0.6 && !isRaid(n) ? 1 : 0)];   // the mirror is already help enough
}

// node: from the map, see map.js. Its seed decides what the level is about (goals, hazards, direction, boss), so the map can show it in advance.
// seed fills the board and changes with every try. tilt: 1 for a harder level, -1 for an easier one.
// crashes: how often this level crashed already. Each one makes the PC run a little cooler, so nobody is stuck for good: tired defense, by that many percent (tired). The player can change it in the settings.
export const TIRED = 3, MAX_TIRED = 10;
// People do not play like the bot: how much of the heat above they get, per block of ten levels, and in the boss fight at its end. Tuned with test/human.js: up to level 145 that player wins about 70 % at the first try.
const GENTLE = [[2.7, 3.7], [2.5, 2.4], [2.55, 2.7], [2.08, 1.92], [2.45, 1.94], [1.83, 2.25], [1.44, 1.17], [1.17, 0.57], [1.42, 1.3], [1.39, 0.84], [0.56, 0.5]];
const HEAT = 0.75;   // share of that heat every level gets, so cooling needs attention less often
const climb = n => n > 100 ? 1 : 0.5;   // how much of the wave the heat follows. With all of it the levels before a boss took three tries
const gentle = n => GENTLE[Math.min(block(n), GENTLE.length - 1)][+isBoss(n)];
// Story mode: that share of the heat and of a boss, firewalls with one layer, and none of the HAZARDS. Nothing keeps the player from swapping tiles.
const STORY = { heat: 0.5, boss: 0.5 };
// off: gimmicks the player has turned off, see log.js. The rest of the level stays as it is, and a bonus game becomes a level like those around it.
export function build(n, seed, cards, built = [], { seed: plan = seed, tilt = 0, bots = {}, story, off = [] } = {}, crashes = 0, tired = TIRED) {
  const plain = off.includes('minis');
  const D = { rng: hash(plan, n, 3) };
  const S = { level: n, rng: hash(seed, n), next: 1, cards, built, types: kinds(n, plain),
    grid: Array(N).fill(null), floor: Array(N).fill(0), heat: 0, energy: n === FROM.tools ? 9 : 4, moves: 0, used: 0, code: 0, score: 0, goals: [], boss: null, target: 0, unaided: 1,
    heatStep: n < FROM.heat ? 0 : Math.round((HEAT * (mice(n) ? WARMER : 1) * hotter(n) * (n >= SERVER.first ? RANKED : 1) * gentle(n) * (6 + block(n) * 1.9 + block(n) ** 2 * 0.15 + Math.min(0, block(n) - 5) * 0.4 + late(n) * 0.4 + late(n) ** 2 * 0.25 + wave(n) * climb(n) * (1 + block(n) * 0.12)) + heatTilt(n, tilt)) / long(n) ** (isBoss(n) ? 0.75 : 0.5) / (1 + more(n) / 8)) };
  if (story) S.story = 1;
  if (off.length) S.off = off;
  if (isPuzzle(n) && !plain) {
    const r = Math.round((n - FROM.puzzle) / 50), swaps = r ? Math.min(6, 3 + r) : 2;   // r: how many puzzles came before. The first one is a warm-up
    S.dir = 'down'; S.heatStep = 0; S.cards = [];   // cards have no effect here
    S.puzzle = { left: swaps, prev: null };
    S.grid = generate(S, { swaps, kinds: [DISK, CHIP, JOY, TAPE, BAT, FAN].slice(0, Math.min(6, 4 + (r >> 1))), wide: Math.min(6, 4 + r), target: Math.max(0.02, 0.3 * 0.6 ** r) }).map(c => c && { id: S.next++, ...c });
    S.goals.push({ k: 'clear', have: 0, need: S.grid.filter(Boolean).length });
    return S;
  }
  if (MINIS[bonusKind(n)] && !plain) {
    const k = bonusKind(n);
    S.heatStep = 0; S.cards = [];
    S.mini = MINIS[k].make(() => rnd(S), k === 'bonus' ? n === FROM.bonus ? 0 : 2 + Math.floor(n / 40) : Math.round((n - FROM[k]) / 50));   // one step harder each time it comes back. Only the first soldering is tiny
    S.goals.push({ k: 'mini' });
    return S;
  }
  if (isRaid(n)) S.raid = 2;
  for (let i = 0; i < N; i++) S.grid[i] = newTile(S);
  for (let g; (g = groups(S.grid)).length;) for (const r of g) S.grid[r.cells[1]] = newTile(S);

  const parts = mix(D, n).filter(k => !story || !HAZARDS.includes(k)), has = k => parts.includes(k), flat = (n >= FROM.mail && wave(n) > 2) || ['mail', 'flip', 'popup', 'pipe', 'dark', 'bay'].some(has);   // too much to read on two layers
  // Where new tiles come from: sideways and from behind each have a first level, from any side after that
  const dir = { [FROM.side]: 'right', [FROM.depth]: 'back' }[n] || (n < FROM.side || isFirst(n) ? 'down' : n < FROM.depth ? pick(D, ['down', 'right']) : pick(D, ['down', 'up', 'left', 'right', ...(flat ? [] : ['back'])]));
  if (has('flip') && !has('mail')) S.flip = true;   // log files need a tray that stays where it is
  if (has('hot')) S.spark = Math.min(0.08, 0.03 + (n - FROM.hot) / 1000);
  if (dir === 'back') S.back = S.grid.map(() => newTile(S)); else S.dir = dir === 'up' && off.includes('below') ? 'down' : dir;

  // Another outline, but not together with a rule that needs particular cells
  if (!['cable', 'mail', 'pipe', 'popup', 'isdn'].some(has) && !S.back) for (const i of holes(n)) S.grid[i] = { id: S.grid[i].id, t: HOLE };

  if (has('quant')) {
    for (const i of entangle(S)) S.grid[i] = { id: S.grid[i].id, t: QUBIT };
    for (let g; (g = groups(S.grid)).length;) for (const r of g) S.grid[r.cells[1]] = newTile(S);
  }
  if (has('cable')) {
    const at = 2 + Math.floor(rnd(S) * 4);
    S.cable = n === FROM.cable || rnd(S) < 0.5 ? [at * W, at * W + W - 1] : [at, N - W + at];
    for (const i of S.cable) S.grid[i] = { id: S.grid[i].id, t: TERM };
  }

  const place = (amount, fn) => {
    for (; amount > 0; amount--) fn(pick(S, S.grid.flatMap((c, i) => typeof c.t === 'number' && !c.s && !c.lock ? [i] : [])));
  };
  if (has('mail')) {
    S.mail = 1;
    S.goals.push({ k: 'mail' });
    for (let k = isFirst(n) ? 3 : 4 + (wave(n) >> 1); k > 0; k--) { const i = pick(S, logsFit(S)); S.grid[i] = { id: S.grid[i].id, t: LOG }; }
  }
  if (has('popup')) { S.popups = []; for (let k = isFirst(n) ? 1 : 2; k > 0; k--) openPopup(S); }
  if (has('trial')) place(2, i => { S.grid[i] = { id: S.grid[i].id, t: CD }; });
  if (has('isdn')) S.isdn = 1;
  if (has('bay')) S.bay = nextBay(S);
  if (has('pipe')) S.pipe = layPipe(S);
  if (isBoss(n)) {
    const rank = sectorOf(n);
    const hp = Math.round(long(n) * (mice(n) ? MORE : 1) * (110 + 58 * (rank - 1) + late(n) * 45 + (n === SERVER.last ? 1700 : n === WORLD.last ? 1500 : inWorld(n) ? 500 : rank > 10 ? 160 : rank > 8 ? 680 : 0)));
    // Each boss knows up to three attacks: always the newest one the player has met, the others at random.
    const known = Object.keys(ATTACKS).filter(a => ATTACKS[a] <= n && !(a === 'turn' && S.back)), acts = [known.pop()];
    if (rank > 8) acts.push(...known.splice(known.indexOf('drain'), 1));   // the strongest ones go for the tools
    while (acts.length < 3 && known.length) acts.push(...known.splice(Math.floor(rnd(D) * known.length), 1));
    S.boss = { acts, hp, max: hp, rank, weak: pick(D, S.types), name: pick(D, FRONT) + pick(D, BACK), face: hash(plan, n, 7), plan: nextIntent(acts, undefined, rank) };
    if (n === SERVER.last) S.boss.name = 'The BOFH';
    if (n === WORLD.last) S.boss.name = 'The WOPR';
    if (n === FROM.finale) {
      Object.assign(S.boss, { finale: 1, hp: FINALE_HP, max: FINALE_HP, name: 'The Admin', acts: FINALE[0].acts, plan: nextIntent(FINALE[0].acts) });
      S.mail = 1;
    }
    if (story) { Object.assign(S.boss, { hp: S.boss.max * STORY.boss, max: S.boss.max * STORY.boss, acts: MILD, plan: nextIntent(MILD, undefined, rank) }); delete S.mail; }
    S.goals.push({ k: 'boss' });
  } else {
    const calm = newTileAt(n) || (n >= FROM.mail && isFirst(n));   // plain goals next to a new rule
    const kinds = ['collect', 'collect', ...(n >= FROM.sector && !calm && !S.pipe ? ['sector', 'sector'] : []), ...(n >= FROM.virus && n < FROM.mail && virusTurn(n) && !story ? ['virus', 'virus'] : [])];
    const fresh = has('virus') ? 'virus' : { [FROM.sector]: 'sector', [FROM.virus]: story ? undefined : 'virus' }[n];   // a new mechanic is guaranteed the first time
    const want = Math.min(3, n < 12 ? 1 : n < 45 || calm ? 2 : n >= FROM.mail ? 2 + (wave(n) > 0) : 2 + Math.round(rnd(D)));
    const colours = S.types.filter(t => t !== FAN && t !== BAT && t !== BUFFER);
    for (let k = S.goals.length; k < want; k++) {
      const kind = calm && !fresh ? 'collect' : !S.goals.some(g => g.k === fresh) && fresh ? fresh : pick(D, kinds.filter(q => q === 'collect' || !S.goals.some(g => g.k === q)));
      if (kind === 'collect') {
        const t = colours.includes(newTileAt(n)) ? newTileAt(n) : pick(D, colours);   // a new tile is wanted in its first level
        colours.splice(colours.indexOf(t), 1);
        S.goals.push({ k: 'collect', t, have: 0, need: Math.round((long(n) + more(n)) * (mice(n) ? MORE : 1) * extra(n) * Math.min(95, 12 + Math.min(n, 12) * 1.1 + block(n) * 4 + wave(n) * (n < FROM.mail ? 2 : 6) + (n > FROM.trial && !calm ? 10 : 0)) / (want > 1 ? 1.25 : 1) * goalTilt(n, tilt)) });
      } else S.goals.push({ k: kind });
      if (kind === 'sector') {
        const free = [...Array(N).keys()].filter(i => !S.cable?.includes(i) && ![HOLE, QUBIT].includes(S.grid[i].t));
        for (let a = Math.min(48, Math.round((long(n) + more(n)) * (6 + block(n) * 3 + wave(n) * 2))); a > 0; a--) S.floor[free.splice(Math.floor(rnd(S) * free.length), 1)[0]] = !story && n >= 34 && rnd(S) < (n < FROM.mail ? 0.35 : 0.5) ? 2 : 1;
      }
      if (kind === 'virus') place(Math.min(9, n > CALM_SCANNER ? 1 + block(n) : block(n)), i => { S.grid[i] = { id: S.grid[i].id, t: SCANNER }; });
    }
    if (!story && (has('lock') || n === FROM.lock || (!isFirst(n) && n > FROM.lock && n < FROM.mail && rnd(D) < 0.5))) place(Math.min(16, 4 + block(n)), i => { S.grid[i].lock = n >= FROM.twin && (n === FROM.twin || rnd(S) < 0.4) ? 2 : 1; });
  }
  // The PCs of the world that work for us: a cooler level, more energy, less to do
  const less = (v, k) => Math.round(v * (1 - (bots[k] || 0) * WORTH[k] / 100));
  S.heatStep = less(S.heatStep, 'cool'); S.energy = Math.min(capacity(S), S.energy + Math.floor((bots.energy || 0) * WORTH.energy));
  for (const g of S.goals) if (g.k === 'collect') g.need = less(g.need, 'force');
  if (S.boss) S.boss.hp = S.boss.max = less(S.boss.max, 'force');
  S.free = count(S, 'pad'); S.twice = count(S, 'himem');
  for (const c of S.grid) if (c.t === BUFFER) c.n = Math.floor(rnd(S) * 3);   // some charge to start with
  if (world(n).includes(JOKER)) S.wild = WILD;
  if (active(cards, 'plant')) S.energy = Math.min(capacity(S), S.energy + 8);
  if (active(cards, 'clean')) {
    const bad = S.floor.flatMap((f, i) => f ? [i] : []);
    for (let k = Math.floor(bad.length / 3); k > 0; k--) S.floor[bad.splice(Math.floor(rnd(S) * bad.length), 1)[0]] = 0;
  }
  if (active(cards, 'overkill')) place(1, i => { S.grid[i] = { id: S.grid[i].id, t: MAGNET }; });
  place(count(S, 'boot'), i => { S.grid[i].s = pick(S, ['row', 'col', 'bomb']); });
  if (n === FROM.finale) S.code = FULL;   // the AGI has waited for this day: charged from the first move
  if (n === FROM.hot && !story) place(4, i => { S.grid[i].hot = 1; });
  if (n === FROM.special) {   // one of each to try out
    place(1, i => { S.grid[i].s = 'row'; });
    place(1, i => { S.grid[i].s = 'bomb'; });
    place(1, i => { S.grid[i] = { id: S.grid[i].id, t: MAGNET }; });
  }
  settle(S);
  for (let k = count(S, 'tees') + (n === FROM.joker ? 4 : S.wild ? 1 : 0); k > 0; k--) {   // wildcards fit anywhere, so they go where they do not match at once
    const put = i => S.grid.map((c, j) => i === j ? { id: c.id, t: JOKER } : c), spots = logsFit(S).filter(i => S.grid[i].t !== JOKER && !groups(put(i)).length);
    if (spots.length) S.grid = put(pick(S, spots));
  }
  if (zerodayAt(n) && !isBonus(n)) hide(S, zerodayAt(n));
  aimVirus(S);
  if (has('dark') && !off.includes('dark')) { S.lit = Array(N).fill(-GLOW); shine(S, area(pick(S, moves(S))[0], 2)); }   // one move is in the light from the start
  if (S.raid) {   // a match clears both halves, so there is more to do: measured with test/human.js, to last as long as the levels around it
    for (const g of S.goals) if (g.k === 'collect') g.need = Math.round(g.need * MIRRORED.goal);
    if (!story) S.floor = S.floor.map(f => f && 2);
    S.heatStep = Math.round(S.heatStep * MIRRORED.heat);
  }
  if (story) S.heatStep = Math.round(S.heatStep * STORY.heat);
  if (S.heatStep && crashes) S.heatStep = Math.max(2, Math.round(S.heatStep * (1 - tired / 100) ** crashes * 100) / 100);   // not whole degrees: heatPerMove() spreads them over the moves
  return S;
}

// The 0days of a level, see secrets.js: S.zero = { id, cells, open }. Never two in one row or column, so each needs a match of its own, and none where the first move could already find it.
function hide(S, { id, cells }) {
  const near = moves(S).flatMap(([a, b]) => { const g = S.grid.slice(); [g[a], g[b]] = [g[b], g[a]]; return groups(g).flatMap(q => q.cells); });
  S.zero = { id, cells: [], open: [] };
  for (; cells > 0; cells--) {
    const free = S.grid.flatMap((c, i) => typeof c.t === 'number' && !c.lock && !blocked(S, i) && !near.includes(i) && !S.zero.cells.some(j => i % W === j % W || Math.floor(i / W) === Math.floor(j / W)) ? [i] : []);
    if (free.length) S.zero.cells.push(pick(S, free));
  }
}

export const source = S => S.back ? 'from behind' : { up: 'from below', left: 'from the right', right: 'from the left' }[S.dir] || 'from above';
