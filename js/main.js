// Connects logic, display, sound and storage.
import * as E from './engine.js';
import { isBoss, isEntry, areaOf, sectorOf, sectorName, hash, source, SECTOR, MAX_SLOTS, MAX_TIRED } from './levels.js';
import { card, offers, shuffled, shufflePrice, levelOf, topped, comboOf, gifts } from './cards.js';
import { cleared, storyOf, offIn, GIMMICKS } from './log.js';
import { derive, eased, visits, mainResults, wonIn, fresh, history, played, load, lookOf, store, storeOpts, toCode, fromCode, fallBack, FINAL, BACKUPS, SAVE_POINT, saves, GOD, branch, underway, DAILY, DAILY_FROM, BOOK, CHALLENGE, MINI, mainLog, mainBest } from './progress.js';
import { VERSION } from './version.js';
import { NEWS } from './news.js';
import { MODES, board, minutes } from './challenge.js';
import { perform, again, begin as beginTape, untouched, note as noteAct, noteSecond, noteMove, file, stats, keep, drop, scoreAt, canWatch, load as loadTape, TOPS } from './record.js';
import { coach } from './coach.js';
import { playScene } from './office.js';
import { playHall } from './hall.js';
import { playWorld } from './planet.js';
import { REGIONS } from './world.js';
import { BOARDS, TILES, FEWEST, tilesOf, DEFAULT, second, worth, holesOf, LEAST, SMALL_BOARD } from './free.js';
import { coin, unknown, tiles, zip, stages, locked as lockedArt, headArt, boltArt, tiltArt, tools as toolArt, sector, boss as bossArt, attackArt, machine, atto, badge, cardArt, intruder, signs, url, NAME, swaps, minis, modeArt, memeArt, popup, rules, programs, icons } from './sprites.js';
import { theme } from './themes.js';
import { createAudio } from './audio.js';
import { solve } from './puzzle.js';
import { make, notes, isMaster, CHAPTER, TWISTS } from './book.js';
import { createView, buzz, canBuzz } from './view.js';
import { MINIS, MINI_NAME, MINI_RULE } from './minis.js';
import { MEMES, quote, offer } from './memes.js';
import { UPGRADES } from './scan.js';
import { SIDES, SHARES, TRIES, FIRST } from './playroom.js';
import { any, anyBoard, anyMini } from './surprise.js';
import { createMini, facts, buttons } from './minigame.js';
import { createGuide, RAID_TEXT, TILE, HELPER, STORY, OFFERS, VR, GIFT, ZERODAY, strangers, meet, tour, WORKSHOP, partTour, advice, upcoming } from './guide.js';
import { fly } from './city.js';
import { AWARDS, HIDDEN, earned } from './awards.js';
import { facts as factsOf, toLink, fromLink, compare, cleanName } from './versus.js';
import { shot, drawCode } from './shot.js';
import { nodeAt, stepAt, position, route, visited, conquered, legOf, label, spoils, bonusGift, deals, trading, single, KINDS, MAP_FROM, FORK_FROM } from './map.js';
import { rigOn, WAYS, waySwitch, park, unpark, inWay, shareLevel, linkedLevel, knows, startShared, begin, before, startReplay, canReplay, untried, owing, startMax, canMax, resultKey, record, resultText, pays, sentHome, timesWon, wins } from './replay.js';
import { STAYS, GIFT_FROM, RETIRED, zerodayAt, allFound } from './secrets.js';
import { touch, due as agentsDue, visit as agentsVisit, hunter } from './agents.js';
import { trail as trailArt } from './trail.js';
import { data, keepData, tally, won as wonMini, lost as lostReplay, noteRun, bestOf, clock as clockIn, streak, span, dayOf } from './data.js';
import { nodes as nodeArt, cartridge } from './mapart.js';
import { createAtlas, quip } from './atlas.js';
import { about, curious } from './about.js';
import { loot, sheet, page, remarkable, nameOf } from './sheet.js';
import { minds, SWEEP, STAGES, mining, part, nextStage, filled, assemble, solderText, typical, strong, sealed, running, SWITCH, hasSwitch, AGI, MARKET } from './workshop.js';
import { AI, PROGRAMS, FULL, hasAI, charge, ready, spent, mess, program } from './ai.js';
import { createAttic } from './attic.js';
import { cheatName, options } from './trainer.js';
import { createArena } from './arena.js';
import { SERVER } from './net.js';
import { CARDS, aims } from './turns.js';
import { REWIND, REWIND_FROM, hasRewind, taped, rewind } from './rewind.js';

const $ = id => document.getElementById(id);
const save = load(), { opts } = save;
const audio = createAudio(opts), view = createView($('board'), audio, opts, () => !$('over').hidden);
const guide = createGuide($('guide'), view, audio);
document.documentElement.style.setProperty('--atto', `url(${url(atto)})`);
const faces = [0, 20, 40, 55, 70, 90].map(machine);
const CHAIN_MHZ = [16, 25, 33, 40, 50, 66, 80, 100, 133];
const clock = (chain = 0) => `${Math.round(CHAIN_MHZ[Math.min(chain, 8)] * opts.tempo / 100)} <small>MHz</small>`;   // follows the speed in the settings
const num = n => n.toLocaleString('en-US', { maximumFractionDigits: 1 });
const pic = c => `<img src="${url(c)}" alt="">`;
let god = null, later, due, wish, install = null, busy = false, reading = null, tool = null, down = -1, idle, asked, bossPics = {};

// The level on the screen: the running one, or a replay of an earlier one next to it. A replay sees the log of its time.
const slot = () => save.game.replay || save.game;
const S = () => slot().run;
const past = () => save.game.replay ? before(save.game.log, save.game.replay.level, save.game.replay.k === undefined ? save.game.replay.j : undefined) : save.game.log;
const progress = () => ({ ...derive(past()), ...(save.game.replay?.rig && rigOn(save.game.log, save.game.replay.level)) });
const told = id => derive(save.game.log).met.includes(id);   // what is explained only once. From the whole log: that of a replay ends before the explanation
const built = p => DAILY ? typical(p.level) : p.built;   // daily level: the same workshop for everybody
const toolsOf = s => [...E.TOOLS, ...(hasRewind(s) ? [REWIND] : []), ...(hasSwitch(s) ? [SWITCH] : []), ...(hasAI(s) ? [AI] : []), ...(E.count(s, 'compiler') && !E.bonus(s) ? [E.COMPILER] : [])];
const toolText = (s, t) => t.id === 'solder' ? solderText(s) : t.text;
const node = p => DAILY || BOOK || CHALLENGE || save.game.replay?.shared ? undefined : save.game.replay?.k !== undefined ? legOf(stepAt(save.game.seed, p.level).nodes[save.game.replay.k], save.game.replay.j || 0) : nodeAt(save.game.seed, past(), p.level);   // where the player is on the map
const TAPE = CHALLENGE === 'tape', against = () => save.game.against, watching = () => TAPE && !!save.game.watch;   // against: the recording to watch, or the ghost to play against
const mode = () => TAPE ? against()?.mode : CHALLENGE || 'main';
const timeUp = () => S() && mode() === 'timed' && save.game.used >= MODES.timed.limit;
const locked = () => busy || watching() || guide.open || !$('over').hidden || !S() || timeUp() || (CHALLENGE === 'duel' && !arena.mayMove(S()));

// ---------- Display ----------
// Tools for once per level say how far they are, the others what they cost.
const usable = (s, t) => t === SWITCH ? true : t === AI ? ready(s) : t === REWIND ? taped(s) > 0 : t === E.COMPILER || t.id === 'spray' ? E.canUse(s, { ...t, aim: false }) : s.energy >= E.toolCost(s, t);
const priced = (s, t) => t === SWITCH ? E.thinks(s) : ![AI, REWIND].includes(t) && !(t === E.COMPILER && !E.compiles(s));
const price = (s, t) => t === SWITCH ? s.cheat === 'energy' ? 0 : E.THINK : E.toolCost(s, t);   // the AI takes it with every move
const stateOf = (s, t) => t === SWITCH ? E.owns(s, SWITCH.id) ? 'No power' : 'Off' : t === AI ? spent(s) ? 'Done' : ready(s) ? 'Ready' : `${charge(s)}/${FULL}` : t === REWIND ? s.rewound ? 'Done' : `${taped(s)} back` : 'Done';
const PUZZLE = [['undo', 'Undo'], ['restart', 'Restart'], ['quit', BOOK ? 'Skip' : 'Give up']];   // buttons of the puzzle
// Boss attacks: name, and what they do with strength n.
const many = n => `${n} ${n === 1 ? 'tile' : 'tiles'}`;
const ATTACK = {
  virus: ['Scan', n => `Turns ${many(n)} into scanners.`], lock: ['Locks', n => `Locks ${many(n)}.`], heat: ['Heat wave', n => `Heats the PC by ${n}°.`],
  drain: ['Energy drain', n => `Takes ${n} energy from your tools.`], turn: ['Gravity turn', () => 'Tiles then come from another side.'], fire: ['Fire', n => `Sets ${many(n)} on fire.`],
  mail: ['Log files', n => `Writes up to ${n} log files.`], popup: ['Warnings', n => `Opens up to ${n} warning windows.`],
};
// After a win in the main game, and in a replay of one of its levels: a window over the tools asks where to go on. The chains go on behind it. It is there for every level Score Maxxing is possible with, and not before the map is. A replay of the level brings it back.
const asks = s => E.won(s) && (opts.asks || !$('won').hidden) && mode() === 'main' && !DAILY && !BOOK && !save.game.replay?.shared && !save.game.replay?.max && !E.bonus(s) && (save.game.replay || s.level >= MAP_FROM) && node(progress())?.kind !== 'mystery';
function ask(s) {
  if ($('won').hidden) $('won').querySelector('.gain').textContent = '';
  $('won').hidden = false;
  $('won').querySelector('h2').textContent = s.boss ? 'Boss defeated' : `Level ${label(s.level, node(progress()))} cleared`;
  $('won').querySelector('p').textContent = `${num(s.score)} points`;
}
// The left and the middle of the upper row, on the board and on every page. s: the running level, there is none between two levels of the main game.
function whereabouts(s, p) {
  const level = s?.level ?? p.level, spot = node(p), { replay: r, results = {} } = save.game, best = r && !r.shared && results[resultKey(r.level, r.k, r.rig, r.j)], place = REGIONS[spot?.region]?.name || sectorName(areaOf(level));
  const special = KINDS[spot?.kind]?.tilt || KINDS[spot?.kind]?.dead;
  const [name, detail] = r?.max ? [`Level ${level} in VR`, 'Score Maxxing'] : r && !untried(save.game, r) ? [`${r.shared ? 'Shared' : r.rig ? 'My rig' : 'Replay'}: level ${label(level, spot)}`, r.shared ? 'Just for fun' : s?.cheat ? 'With trainer' : best ? `Best: ${resultText(best, s)}` : pays(save.game.log, level) ? 'Your coins go home' : 'Just for fun'] : TAPE ? [watching() ? 'Playback' : 'Race', against().label] : MINI ? [MINI_NAME[s.mini.k], 'Mini-game'] : CHALLENGE ? [MODES[CHALLENGE].name, s.setup ? setupName(s.setup) : 'Challenge'] : BOOK ? [`${isMaster(s.puzzle.n) ? 'Master' : 'Puzzle'} ${s.puzzle.n}`, 'Puzzle book'] : DAILY ? ['Daily level', save.game.day] : [`Level ${label(level, spot)}`, s?.raid ? 'Mirrored' : special ? pic(nodeArt[spot.kind]) + KINDS[spot.kind].name : place];
  return `<b>${name}</b><span>${detail}</span>`;
}
const scored = (s, p) => BOOK ? `<b>${book().solved.size}</b>solved` : MINI ? `<b>${minutes(save.game.used)}</b>time` : `<b>${num(s?.table ? arena.total(s) : CHALLENGE ? s.score : p.score + (s?.score || 0))}</b>${s?.table?.fields ? 'fields' : 'points'}`;
function hud(s, chain = 0) {
  const asking = asks(s);
  if (asking) ask(s); else $('won').hidden = true;
  $('onward').hidden = !E.won(s) || asking || watching() || CHALLENGE === 'duel';   // won, but chains and zip bombs can still go on: watch them, or go on at once
  const heat = Math.min(100, Math.round(s.heat)), p = progress();
  const face = url(faces[[0, 20, 40, 55, 70, 90].findLastIndex(v => heat >= v)]);
  if ($('face').src !== face) for (const icon of document.querySelectorAll('link[rel=icon]')) icon.href = face;   // the browser tab shows how hot it is
  $('face').src = face;
  const look = theme(areaOf(s.level));
  $('screen').style.backgroundImage = `url(${look.frame})`;
  const { replay: r } = save.game;
  $('where').innerHTML = whereabouts(s, p); $('points').innerHTML = scored(s, p);
  if (TAPE && !watching()) ghost(s); else $('mhz').innerHTML = clock(chain);
  const goods = stock();
  $('rig').hidden = !goods; $('map').hidden = !mapped();
  if (goods) { $('rig').title = $('rig').ariaLabel = goods.name; $('rig').innerHTML = rigOf(goods); }
  const add = E.heatPerMove(s), tooled = (s.level >= E.FROM.tools || s.rig >= E.FROM.tools) && !E.bonus(s);
  $('heat').hidden = !s.heatStep;
  $('tools').hidden = !tooled && !E.bonus(s) && !watching() && !s.table?.hands;
  const wave = s.boss?.plan.act === 'heat' && s.boss.plan.in === 1 && s.cheat !== 'calm' ? E.force(s, 'heat') : 0, live = add && s.cable && E.linkUp(s) ? 3 * E.LINK_HEAT : 0;   // live: a match on the cable
  $('heat').className = [heat >= 70 && 'hot', heat + add + wave + live >= 100 && 'crit'].filter(Boolean).join(' ');   // crit: the next move can crash the PC
  $('heat').title = `+${add}° per move, crash at 100°`;
  $('heat').innerHTML = `<ol aria-hidden="true">${Array.from({ length: 20 }, (_, i) => `<li class="${heat > i * 5 ? 'on' : heat + add > i * 5 ? 'next' : ''}" style="--c:${i < 8 ? '#4fc98a' : i < 14 ? '#ffc928' : '#ff4b2e'}"></li>`).join('')}</ol><b>${heat}°</b><span aria-label="plus ${add} degrees per move">+${add}°</span>`;
  $('case').classList.toggle('boss', !!s.boss);
  $('goals').innerHTML = r?.max ? [[num(s.score), 'Points'], [s.moves, 'Moves'], [num(maxBest(s)), 'Best']].map(([n, what]) => `<div><span><b>${n}</b><br>${what}</span></div>`).join('') : CHALLENGE && mode() !== 'main' && !MINI ? challengeGoals(s) : s.mini ? facts(s.mini).map(([img, n, label], k) => `<div class="${!k && E.won(s) ? 'done' : ''}">${pic(img)}<span><b>${!k && E.won(s) ? 'Done' : n}</b><br>${label}</span></div>`).join('') : s.goals.map(g => {
    const n = E.left(s, g), done = n === 0 ? 'done' : '';
    if (g.k === 'boss') {
      const b = s.boss;
      const face = b.face + E.phase(s) * 104729;   // the last boss looks different in each part
      bossPics = bossPics.seed === face ? bossPics : { seed: face, img: bossArt(face) };
      const part = b.finale ? `, part ${E.phase(s) + 1} of ${E.FINALE.length}` : '', { act, in: left } = b.plan, [what] = ATTACK[act];
      return `<div class="boss ${done}">${pic(bossPics.img)}<div><p><span>${b.name}${part}</span><span>${num(Math.ceil(n))}</span></p><div class="life ${b.finale ? 'parts' : ''}"><i style="width:${n / b.max * 100}%"></i></div></div>
        <p class="you">${pic(tiles[b.weak])}<span><b>You: ${NAME[b.weak]}</b><br>triple damage</span></p>
        ${s.cheat === 'calm' ? `<p class="foe">${pic(cartridge)}<span><b>Boss: asleep</b><br>with trainer</span></p>` : `<p class="foe ${left === 1 ? 'soon' : ''}">${pic(attackArt[act])}<span><b>Boss: ${what}</b><br>${left === 1 ? 'after this move!' : `in ${left} moves`}</span></p>`}</div>`;
    }
    const [img, label] = { collect: () => [tiles[g.t], NAME[g.t]], sector: () => [sector[0], 'Firewall'], virus: () => [tiles[E.SCANNER], 'Scanners'], mail: () => [tiles[E.LOG], 'Log files'], clear: () => [tiles[E.MAGNET], 'Tiles to clear'] }[g.k]();
    return `<div class="${done}">${pic(img)}<span><b>${done ? 'Done' : n}</b><br>${label}</span></div>`;
  }).join('') + (s.puzzle ? `<div>${pic(swaps)}<span><b>${s.puzzle.left}</b><br>${s.puzzle.left === 1 ? 'Swap' : 'Swaps'} left</span></div>` : '');
  if (watching()) $('tools').innerHTML = [['pause', roll.paused ? 'Play' : 'Pause'], ['speed', `Speed ×${roll.fast ? 2 : 1}`], ['skip', 'Skip ahead'], ['stop', 'Stop']].map(([id, name]) => `<button data-tool="${id}"><b>${name}</b></button>`).join('');
  else if (s.table) $('tools').innerHTML = arena.hand(s);
  else if (s.mini) $('tools').innerHTML = buttons(s.mini).map(([id, name]) => `<button data-tool="${id}" ${s.mini.k === 'scan' && id !== 'quit' ? `aria-pressed="${view.ui.mark === ({ open: false, mark: true }[id] ?? id)}"` : ''} ${(s.mini.log?.length === 0 && id !== 'quit') || (id === 'probe' && !(s.mini.probes && s.mini.bad)) ? 'disabled' : ''}>${id === 'mark' ? pic(minis.scan) : ''}<b>${name}</b></button>`).join('');
  else if (s.puzzle) $('tools').innerHTML = PUZZLE.map(([id, name]) => `<button data-tool="${id}" ${(id === 'quit' ? BOOK && !skipTo(s.puzzle.n) : !s.puzzle.prev) ? 'disabled' : ''}><b>${name}</b></button>`).join('');
  else $('tools').innerHTML = toolsOf(s).map(t => `<button data-tool="${t.id}" aria-pressed="${t === SWITCH ? E.owns(s, t.id) : tool === t}" title="${toolText(s, t)}" ${usable(s, t) ? '' : 'disabled'} aria-label="${t.name}, ${priced(s, t) ? `costs ${price(s, t)} energy` : stateOf(s, t)}">${pic(toolArt[t.id] || stages[t.id])}<span>${priced(s, t) ? pic(tiles[E.BAT]) + price(s, t) : stateOf(s, t)}</span><b>${t.id === 'spray' && E.coolsAlone(s) ? 'Auto spray' : t.name}</b></button>`).join('');
  $('tools').className = ['', 'five', 'six', 'six seven'][Math.max(0, $('tools').children.length - 4)];
  $('held').innerHTML = (tooled ? `<span aria-label="${num(s.energy)} of ${E.capacity(s)} energy">${pic(tiles[E.BAT])}<b>${num(s.energy)}<small>/${E.capacity(s)}</small></b></span>` : '') + held(s).map(([img, n, text, id]) => `<button aria-label="${n && `${n}: `}${text}" ${id === DRAG.id ? `data-arm aria-pressed="${tool === DRAG}" title="${text}"` : `data-about="${text}" ${id ? 'data-loop' : ''}`}>${pic(img)}${n && `<b>${n}</b>`}</button>`).join('');
  audio.setHeat(heat);
}
// The ghost: how many points the old game had after the same time. Green while the player is ahead.
function ghost(s) {
  const { t = 0 } = slot().rec || {}, old = scoreAt(against(), t);
  $('mhz').innerHTML = `<span>Ghost ${num(old)}</span><small>${minutes(t)} of ${minutes(against().t)}</small>`;
  $('mhz').classList.toggle('ahead', s.score >= old);
}
const labelOf = s => s.setup ? setupName(s.setup) : CHALLENGE ? MODES[CHALLENGE].name : `Level ${s.level}${s.story ? ', story' : ''}`;
const setupName = setup => `${BOARDS[setup.board].name} ${setup.cols ? `${setup.cols}×${setup.rows}` : ''}, ${tilesOf(setup).length} kinds`;
function setupKey(setup) {   // free play keeps one best score for each. The first few kinds are known by their number, as in older saves
  const kinds = [...tilesOf(setup)].sort((a, b) => TILES.indexOf(a) - TILES.indexOf(b));
  const { board, cols = E.W, rows = E.W } = setup, size = `${cols}x${rows}`;   // size: older saves know only the full one and the board Small
  const where = size === `${E.W}x${E.W}` ? board : board === 0 && size === '6x6' ? SMALL_BOARD : `${board}/${size}`;
  return `${where}:${kinds.every((t, i) => t === TILES[i]) ? kinds.length : kinds.join('.')}`;
}
const maxBest = s => save.best.max?.[s.level] || 0;   // most points in virtual reality, per level
const freeBest = setup => save.best.free?.[setupKey(setup)] || 0;
function challengeGoals(s) {
  if (mode() === 'duel') return arena.goals();
  const top = TAPE ? against().score : mode() === 'free' ? freeBest(s.setup) : save.best.score;
  if (mode() === 'free') return `<div>${pic(tiles[s.order.t])}<span><b>${s.order.left} s</b><br>Wanted</span></div><div><span><b>+${num(worth(s.order))}</b><br>Bonus</span></div><div><span><b>${num(top)}</b><br>Best</span></div>`;
  const { limit } = MODES[mode()], used = save.game.used || 0;
  const list = [limit ? [minutes(Math.max(0, limit - used)), 'Time left'] : [minutes(used), 'Time'], [s.moves, 'Moves'], [num(top), 'Best']];
  return list.map(([n, label]) => `<div><span><b>${n}</b><br>${label}</span></div>`).join('');
}
// Cards for a tile also work with the later ones of its family. Named once the player knows them.
const cardText = (id, n) => {
  const also = Object.keys(E.NEW).filter(k => card(id).tile !== undefined && E.KIN[E.NEW[k]] === card(id).tile && progress().level >= E.FROM[k]).map(k => NAME[E.NEW[k]].toLowerCase());
  return card(id).text(n) + (also.length ? ` Also for ${also.join(' and ')}.` : '');
};
// Two lines next to the counters. A text that does not fit there covers them for a moment, then a button brings it back.
let covering;
function say(text, asked) {
  const row = $('support'), was = row.className, bare = t => t.replace(/\d+/g, ''), same = !asked && was && bare(text) === bare($('msg').textContent);   // after every move the same tip comes with another number
  row.className = ''; $('msg').textContent = text;
  if (!same) clearTimeout(covering);
  if ($('msg').offsetHeight <= row.offsetHeight) return clearTimeout(covering);
  row.className = same ? was : 'long';
  if (!same) covering = setTimeout(() => { row.className = 'short'; }, 4000);
}
const note = text => `<div class="note"><i class="atto"></i><p>${text}</p></div>`;
const puzzleTip = s => E.won(s) ? 'Solved!' : s.puzzle.left === 0 ? 'No swaps left. Undo or restart.' : solve(s.grid, s.puzzle.left, s.dir) ? s.puzzle.prev ? 'Good, it can still be solved from here.' : `Clear every tile in ${s.puzzle.left} swaps. ${['left', 'right'].includes(s.dir) ? `Tiles slide to the ${s.dir}.` : 'Each swap must line up three.'}` : 'Dead end: it cannot be solved from here. Undo your last swap.';
// A line drag is armed like a tool, but it comes from the mice.
const DRAG = { id: 'shift', text: 'Drag a whole row or column. It wraps around.' };
const loops = s => s.grid.flatMap((c, i) => c?.s === 'loop' ? [i] : []);
// Abilities waiting to be used and zip bombs on the board: picture, amount, what they do, and the id of the one that has to be armed or shown.
const held = s => [
  s.free > 0 && [tiles[E.PATCH], s.free, 'Free swap: swap any two neighbours, even without a match.'],
  s.drags > 0 && [tiles[E.MOUSE], s.drags, DRAG.text, DRAG.id],
  loops(s).length > 0 && [zip, '', LOOP_TEXT, 'loop'],   // never more than one
  E.lasts(s, 'twice') && [tiles[E.MONITOR], '×2', 'Your next move counts double.'],
  E.lasts(s, 'still') && [tiles[E.PAUSE], '0°', E.lasts(s, 'still') > 1 ? `Time stands still: your next ${E.lasts(s, 'still')} moves add no heat and nobody attacks.` : 'Time stands still: your next move adds no heat and nobody attacks.'],
].filter(Boolean);
const inMoves = (every, s) => { const n = every - s.moves % every; return `${n} ${n === 1 ? 'move' : 'moves'}`; };
const virusTip = s => s.grid.some(c => c?.t === E.SCANNER) && !s.boss ? `Match next to a scanner to delete it. ${s.target ? `The marked tile becomes a scanner ${E.untilSpread(s) > 1 ? `in ${E.untilSpread(s)} moves` : 'after this move'}.` : ''}` : '';
// The most urgent of the later rules, if one applies.
const lateTip = s => E.trialLeft(s) ? `Driver CD: matches leave a read head for ${E.trialLeft(s)} more ${E.trialLeft(s) === 1 ? 'move' : 'moves'}.`
  : s.popups?.length ? s.popups.length < E.MAX_POPUPS ? `Next warning in ${inMoves(E.POPUP, s)}. Clear a tile next to a window to close it.` : 'Clear a tile next to a warning window to close it.'
  : s.mail && s.grid.some(c => c.t === E.LOG) ? `New tiles come ${source(s)}. A log file copies itself in ${inMoves(E.COPY, s)}.`
  : s.lit ? 'Power cut: tap a tile to look around there.' : s.bay !== undefined ? `The marked row is replaced in ${inMoves(E.BAY, s)}.`
  : s.pipe ? `Vents: ${s.pipe.open.length} of ${E.PIPE} open.` : s.isdn ? `Clear ${E.CHANNEL} tiles on both sides in one move: duplex.` : s.grid.some(c => c?.t === E.QUBIT) ? 'Lines can jump over a quantum block.' : '';
const attackTip = s => `${ATTACK[s.boss.plan.act][1](E.force(s, s.boss.plan.act))} ${E.STAGGER} damage in one move holds it off.`;
// Empty when there is nothing new to say.
const defaultTip = s => s.table ? arena.tip(s) : s.order ? `Wanted: ${NAME[s.order.t]}. Clear it with your next swap for a bonus.` : s.mini ? mini.tip(s.mini) : s.puzzle ? puzzleTip(s) : s.flip ? `New tiles come ${source(s)}. Gravity turns in ${E.FLIP - s.moves % E.FLIP} ${E.FLIP - s.moves % E.FLIP === 1 ? 'move' : 'moves'}.` : lateTip(s) || virusTip(s) || (s.level < E.FROM.special ? 'Line up three of a kind.' : source(s) === 'from above' ? '' : `New tiles come ${source(s)}.`);
function screen(html, handlers, look = '') {
  const o = $('over');
  o.className = look;
  o.innerHTML = html; frame(o); steppers(o); o.hidden = false; o.scrollTop = 0;
  const does = { on: resume, shop: () => workshop(title), map: () => atlas.open(title), ...handlers };   // the two rows, where a page has nothing of its own for them
  o.onclick = e => { const b = e.target.closest('button'); if (b) { audio.start(); does[b.dataset.do]?.(b.dataset.id); } };
  if (GOD) scrollTo(0, 0);
  (o.querySelector('.go:enabled') || o.querySelector('[data-do=back]') || o.querySelector('button'))?.focus({ preventScroll: true });
}
let closed = 0;   // when the last page was closed
const close = () => { closed = performance.now(); $('over').hidden = true; $('board').focus({ preventScroll: true }); };

// ---------- The two rows of every page ----------
// Every button is where the thumb expects it. Above, as on the board: the level, the points, the workshop, one action of the page, the map. Below: Back and going on. A place without use stays empty.
// A page without Back only leads on, so it has no upper row, except where it brings its own .head. What a page puts in there: its action, which comes before the workshop, and what it has in place of the map.
const inMain = () => mode() === 'main' && !DAILY && !BOOK;   // also in its replays
const mapped = () => inMain() && derive(save.game.log).level >= MAP_FROM;
const corner = (id, name, art) => `<button class="tool" data-do="${id}" aria-label="${name}" title="${name}">${pic(art)}</button>`;
function going() {   // what goes on at the bottom right. Empty while a mode has no game
  const { replay: r, log } = save.game, { level } = progress();
  if (inMain()) return r ? `Continue level ${r.level}${r.max ? ' in VR' : ''}` : log.length || S() ? `Continue level ${S() ? label(level, node(progress())) : level}` : 'Dial in';
  return !S() || TAPE || CHALLENGE === 'duel' ? '' : `Continue ${DAILY ? 'daily level' : BOOK ? `puzzle ${S().puzzle.n}` : MINI ? MINI_NAME[MINI] : MODES[CHALLENGE].name}`;
}
function frame(o) {
  const bar = o.querySelector('.bar'), back = bar?.querySelector('[data-do=back]'), own = o.querySelector('.head');
  if (!bar || o.className === 'watched') return;
  if (back && going() && !bar.querySelector('.go, .quiet')) bar.insertAdjacentHTML('beforeend', `<button class="go" data-do="on">${going()}</button>`);
  if (!own && !(inMain() && (back || o.querySelector('.logo')))) return;
  const head = own || document.createElement('div'), [act = '', place = mapped() ? corner('map', 'Map', icons.map) : ''] = [...head.children].map(b => b.matches('button') ? b.outerHTML : '');
  head.className = 'head'; head.innerHTML = `${inMain() ? `<p class="where">${whereabouts(S(), progress())}</p><p class="points">${scored(S(), progress())}</p>` : ''}<div class="ways">${act}${shopButton()}${place}</div>`;
  if (!own) o.prepend(head);
}
// Told once in a game, at the button it is about, for a few seconds.
function tell(id, at, text) {
  const { log } = save.game, b = $('over').querySelector(at);
  if (!inMain() || !log.length || told(id)) return;
  log.push({ met: id }); store(save);
  b.classList.add('new'); b.insertAdjacentHTML('beforeend', `<span class="bubble">${text}</span>`);
  setTimeout(() => { b.classList.remove('new'); b.querySelector('.bubble')?.remove(); }, 9000);
}
// Coins buy something only in the main game itself.
const trades = () => inMain() && !save.game.replay && progress().level >= E.FROM.workshop;
// What the button to the workshop shows: the part in the works and how much of it is paid. Before the workshop opens it leads to the cards, and there is none without any.
function stock() {
  const p = progress(), stage = trades() && p.built.length ? nextStage(p.built, p.level) : undefined, own = save.game.replay?.rig ? derive(save.game.log).level : p.level, parts = own >= E.FROM.workshop;
  if (TAPE || MINI || CHALLENGE === 'duel' || own <= E.FROM.cards) return;
  return { name: parts ? 'Workshop' : 'Cards', art: stage ? stages[stage[0].id] : parts ? stages.pc : signs.cards, stage, code: p.code, full: stage && Math.min(1, p.code / stage[0].cost) };
}
const rigOf = ({ art, stage, full }) => pic(art) + (stage ? `<i class="life"><i style="width:${full * 100}%"></i></i>` : '');
function shopButton() {
  const goods = inMain() && stock();
  return goods ? `<button class="tool" data-do="shop" aria-label="${goods.name}" title="${goods.name}">${rigOf(goods)}</button>` : '';
}
// Numbers to pick from get a minus and a plus. A choice of words stays as it is.
function steppers(o) {
  for (const list of o.querySelectorAll('select')) {
    if (![...list.options].every(q => /^[\d:]+$/.test(q.text))) continue;
    const box = document.createElement('span'), step = (by, sign, name) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = sign; b.ariaLabel = name; b.onclick = () => { list.selectedIndex += by; list.dispatchEvent(new Event('change', { bubbles: true })); }; return b; };
    const less = step(-1, '\u2212', 'Less'), more = step(1, '+', 'More'), ends = () => { less.disabled = list.selectedIndex <= 0; more.disabled = list.selectedIndex >= list.options.length - 1; };
    box.className = 'step'; list.replaceWith(box); box.append(less, list, more);
    list.addEventListener('change', ends); queueMicrotask(ends);   // a page sets the first value right after it is drawn
  }
}

// ---------- Flow ----------
// What comes next after a level. It waits while the player reads about an achievement.
// It never pushes away a screen that the player has opened meanwhile: Continue in the menu goes on with it.
const soon = (fn, ms) => { due = fn; later = setTimeout(() => { if (reading) reading = ahead; else if ($('over').hidden) ahead(); }, ms); };
const ahead = () => { const go = due || next; due = undefined; go(); };
function startLevel(mapped) {
  const p = progress();
  if (!DAILY && sealed(p)) return needAGI();
  save.game.run = begin(save.game.seed, save.game.log, DAILY && { built: built(p) });
  if (DAILY) delete save.game.run.zero;   // badges are only earned in the main game
  store(save);
  enter(mapped === true);
}
// Level 100 without the AGI: replays send their coins home, so nobody is stuck here.
function needAGI() {
  const { log } = save.game;
  if (!derive(log).built.length) log.push({ build: STAGES[0][0].id });
  if (filled(progress())) return finishParts(needAGI);
  const p = progress();
  if (!sealed(p)) return startLevel();
  store(save);
  screen(`<h2>Not yet, h4x0r!</h2><div class="ready">${pic(stages[AGI])}</div><p>The admin sits right in front of the PC. Only an AGI can outsmart them, and ours is not finished.</p>
    ${note('Replay any level: the coins you mine there go home, too.')}
    <div class="bar"><button data-do="back">Back</button><button class="go" data-do="mine">Mine in level ${p.level - 1}</button></div>`,
  { mine: () => leaving(() => replay(p.level - 1), needAGI, true), map: () => atlas.open(needAGI), back: title, shop: () => workshop(needAGI) });
}
// Between two levels: a trader, then the map. A level that was started once, also before a crash, just starts again.
function onward() {
  const p = progress();
  !DAILY && p.level >= MAP_FROM && !p.started ? atlas.open() : startLevel();
}
const visit = () => !DAILY && trading(save.game.seed, save.game.log) ? trader() : onward();
let seen = null;
const atlas = createAtlas($('over'), {
  screen, audio, opts, attacks: ATTACK, owns: id => save.awards.includes(id), note, menu: title, deal: trader, replay, shop: workshop, tell,
  going: () => { const { seed, log, run } = save.game, { level } = derive(log); return `Continue level ${run ? label(level, nodeAt(seed, log, level)) : level}`; },
  leaving,
  state: () => {   // drawing a map asks for this many times: the progress is worked out once per redraw
    const { seed, log, run, results = {} } = save.game;
    if (seen?.log !== log || seen.size !== log.length) { seen = { log, size: log.length, p: derive(log), pos: position(seed, log), way: route(seed, log), sides: visited(seed, log) }; queueMicrotask(() => { seen = null; }); }
    const settled = !!run || seen.p.started;
    return { ...seen, seed, results, settled, ready: !settled && !waits(seen.p) };   // ready: the next level can start from the map, also from a replay
  },   // of the real game, also during a replay
  attic: back => attic.open(back),
  trainer: ({ n, k, j, again, missed, choice }, back) => attic.menu(n, again, id => leaving(() => again ? replay(n, id, missed ? k : undefined, undefined, j) : plugIn(id, choice ? k : undefined), back, again), back),
  resume: () => { if (save.game.replay) toGame(); resume(); },
  start: k => { toGame(); if (k !== undefined) save.game.log.push({ node: k }); startLevel(true); },
});
const attic = createAttic({ screen, select, audio, note, log: () => save.game.log, stock: () => derive(save.game.log), take: a => { save.game.log.push({ find: a }); store(save); } });
function plugIn(id, k) {   // a trainer module goes in, and the level starts
  toGame();
  if (k !== undefined) save.game.log.push({ node: k });
  save.game.log.push({ plug: id }); audio.play('card');
  startLevel(true);
}
function trader(late) {   // late: the node of a trader the player had passed by, see owing(). A charge is for the next level on the way, so there is none
  const { seed, log } = save.game, p = derive(log), list = deals(seed, p).filter(d => !late || !d.charge);
  select(`<h2>Trader</h2><p>${quip(late || trading(seed, log))}</p><p>One deal. You have ${num(p.score)} points.</p>`, list.map(d => `<button data-do="take" data-id="${d.id}" ${d.pay > p.score ? 'disabled' : ''}>${pic(d.card ? cardArt[d.card] : d.code ? coin : tiles[E.BAT])}<b>${d.name}</b><span>${d.text}</span><em>${num(d.pay)} points</em></button>`).join(''), '<button data-do="pass">No deal</button>', id => {
    const { pay, card, code, charge } = list.find(d => d.id === id);
    log.push({ pay, ...(card && { card }), ...(code && { code }), ...(charge && { charge }), ...(late && { gift: 1 }) });
    store(save); show(earn(), 900); audio.play('card');
    late ? backToGame() : next();
  }, undefined, { pass: late ? backToGame : onward });
}
function enter(mapped) {   // show the current level, new or loaded
  const s = S();
  due = undefined; reading = null; tool = null; view.ui.sel = -1; view.ui.turns = {}; view.ui.hint = null; view.ui.mark = true; view.ui.best = null; view.ui.drag = null; view.ui.shift = null; view.ui.spots = s.zero && (trail(s) >= STAYS || gifted(s)) ? s.zero.cells : null;
  audio.compose(hash(save.game.seed, s.level, 5), isBoss(s.level) && !BOOK, s.level); player();
  if (untouched(s) || (TAPE && !slot().rec)) slot().rec = GOD || DAILY || BOOK || MINI || CHALLENGE === 'duel' || s.cheat ? undefined : beginTape(s, mode(), TAPE ? against().label : labelOf(s), save.coach);
  view.show(s); hud(s); say(defaultTip(s)); guide.close(); close(); rest();
  banner();
  if (!opts.look && !CHALLENGE) return chooseLook(() => enter(mapped));   // not in the challenges: some run against the clock
  if ((mapped || (DAILY && !s.moves)) && !E.bonus(s) && !tour(s).length) {   // only on the way in, and not where Atto explains the level anyway
    const rows = levelCard(s);
    if (remarkable(rows)) return showCard(s, rows, `<button class="go" data-do="go">${going()}</button>`, { go: () => { close(); putIn(s, mapped); } });
  }
  putIn(s, mapped);
}
// The level card, see sheet.js.
const levelCard = s => sheet(s, node(progress()), s.level, progress(), ATTACK);
function showCard(s, rows, buttons, handlers, act) {   // act: what the upper row has for it. Without one it has none on the way into a level
  const spot = node(progress());
  screen(`${act ? `<div class="head">${act}</div>` : ''}<div class="frame"><h2>Level ${label(s.level, spot)}</h2>${spot && !['normal', 'new'].includes(spot.kind) ? `<p>${nameOf(spot, s.level)}</p>` : ''}<dl class="sheet">${page(rows)}</dl></div><div class="bar">${buttons}</div>`, handlers, 'brief');
}
function putIn(s, mapped) {   // the cards go into the new level
  const list = save.game.replay?.max ? [] : gifts(s);   // in virtual reality they are in there already
  if (!list.length) return greet(s, mapped);
  busy = true; view.ui.best = null;
  view.arrive(list, q => {   // what the cards add to this level
    for (const id of ['held', 'goals']) $(id).classList.toggle('look', q?.point === id);
    say(q ? `Installing ${q.name}: ${q.what}.` : defaultTip(s));
  }).then(() => { busy = false; rest(); greet(s, mapped); });
}
// The 0days of a level flicker once, as soon as the board is free. The very first one can hardly be missed. trail: the wins that make them easier to see, as long as they are not found.
const trail = s => s.zero && !save.awards.includes(s.zero.id) ? [0, 1].reduce((n, rig) => n + timesWon(save.game, s.level, save.game.replay?.k, rig, save.game.replay?.j), 0) : 0;
// The first 0day is a gift: Atto explains it, and from then on it stays marked.
const gift = s => s.level >= GIFT_FROM && !earned(HIDDEN, save.awards);
const gifted = s => gift(s) && derive(save.game.log).met.includes('zero');
let flash;
function present(s) {   // Atto explains the first flicker, once the board is free
  const now = S();
  if (!now?.zero || now.level !== s.level || !gift(s)) return;
  if (locked()) { flash = setTimeout(() => present(s), 200); return; }
  clearTimeout(idle);
  guide.show(now, [GIFT], () => { save.game.log.push({ met: 'zero' }); store(save); view.ui.spots = now.zero.cells; rest(); $('board').focus({ preventScroll: true }); });
}
function flicker(s, free = 0) {
  clearTimeout(flash);
  if (s.zero && S()?.zero === s.zero) flash = setTimeout(() => free > 2 ? show0day(s) : flicker(s, locked() ? 0 : free + 1), 200);
}
function show0day(s) {
  const first = gift(s);
  view.flicker(s.zero.cells, first, trail(s));
  if (save.awards.includes(s.zero.id)) say(`0days: ${allFound(zerodayAt(s.level))} already.`);
  if (first) flash = setTimeout(() => present(s), 2000);
}
function greet(s, mapped) {   // jingle, name of the level and what Atto has to say
  if (!s.moves && !view.ui.spots) flicker(s);
  if (CHALLENGE) { audio.play('boot'); return view.announce(TAPE ? 'Race the ghost!' : MINI ? MINI_NAME[s.mini.k] : MODES[CHALLENGE].name); }
  if (save.game.replay?.max && !s.moves) return putOnGlasses(s);
  if (save.game.replay) { audio.play('boot'); return view.announce(save.game.replay.max ? 'Score Maxxing' : s.cheat ? `Trainer: ${cheatName(s.cheat)}` : save.game.replay.shared ? 'Shared level' : untried(save.game, save.game.replay) ? `Level ${label(s.level, node(progress()))}` : 'Replay'); }   // no explanations, nothing new to unlock
  const opening = !BOOK && !s.moves && isEntry(s.level) && theme(areaOf(s.level));   // first level of a sector
  audio.play(opening && !mapped ? 'sector' : 'boot', opening || {});   // the map has already played the jingle
  const strange = s.moves || E.bonus(s) || DAILY ? [] : strangers(s, progress().met);
  const intro = s.moves || (BOOK && book().solved.has(s.puzzle.n)) ? [] : [...(opening?.hello ? [{ text: opening.hello }] : []), ...tour(s), ...strange.map(meet)];
  const helper = DAILY || intro.length ? undefined : toolsOf(s).map(t => t.id).find(id => HELPER[id] && !progress().met.includes(id));   // also in a level that is already running
  if (helper) { intro.push(HELPER[helper]); strange.push(helper); }
  const asked = k => save.game.log.some(e => k in e), offer = s.moves || DAILY || BOOK ? undefined : s.boss && !asked('story') ? { ...STORY, of: 'story', keep: 0, name: 'Story mode' } : OFFERS.filter(q => q.fits(s) && !asked(q.of)).map(q => ({ ...q, keep: 1, name: 'Turn it off' }))[0];   // story: from before there was a choice
  if (offer) intro.push({ ...offer, text: offer.text.call ? offer.text(s) : offer.text });
  const known = () => { if (strange.length) { save.game.log.push(...strange.map(t => ({ met: t }))); store(save); } };
  const opens = !E.bonus(s) && !DAILY && progress().level >= E.FROM.workshop && !progress().built.length && (s.moves || !tour(s).length);   // one new thing at a time
  if (intro.length) guide.show(s, intro, spots => {
    known(); if (offer) setRule(offer.of, offer.keep);
    if (opens) return openWorkshop(s);
    if (s.level === 1 && spots.length) view.ui.hint = spots;
    rest(); $('board').focus({ preventScroll: true });
  }, offer && [offer.name, () => { known(); setRule(offer.of, +!offer.keep); enter(); }]);
  else if (opens) openWorkshop(s);
  else if (E.bonus(s)) view.announce(s.mini ? MINI_NAME[s.mini.k] : BOOK ? `${isMaster(s.puzzle.n) ? 'Master puzzle' : 'Puzzle'} ${s.puzzle.n}` : 'Puzzle');
  else if (s.cheat) view.announce(`Trainer: ${cheatName(s.cheat)}`);
  else if (s.level >= E.FROM.side) view.announce(`Tiles ${source(s)}`);
}
// ---------- Replay ----------
const pause = () => busy || !$('over').hidden || !S();   // no other screen may open now
// The buttons around the board work at any time: a move that is still being played out ends at once.
const meta = fn => () => { clearTimeout(wish); if (!busy || watching()) return fn(); view.hurry(); wish = setTimeout(meta(fn), 40); };
function openMap() {   // only looking: the level on the screen stays as it is
  if (DAILY || BOOK || CHALLENGE || pause()) return;
  clearTimeout(idle);
  atlas.open(() => { close(); rest(); });
}
function replay(n, cheat, k, rig, j) {
  if (!canReplay(save.game, n, k, j)) return;
  clearTimeout(later); guide.close();
  delete save.game.parked; startReplay(save.game, n, cheat, k, rig || +untried(save.game, { level: n, k, j }), j); store(save); enter();
}
function shared(level, board) {   // the board of somebody else, see startShared()
  clearTimeout(later); guide.close();
  delete save.game.parked; startShared(save.game, level, board); store(save); enter();
}
// Somebody opened a link to a level.
function follow({ level, shared: board }) {
  const p = derive(save.game.log), back = title, bar = go => `<div class="bar"><button data-do="back">Back</button><button class="go" data-do="go">${go}</button></div>`;
  if (!knows(save.game, level)) return screen(`<h2>Level ${level} is locked</h2><p>Links only open levels you have played already. You are at level ${p.level}.</p>${bar(going())}`, { back, go: resume });
  if (board) return screen(`<h2>Level ${level}</h2><p>Somebody shared this board with you, in ${board.story ? 'story' : 'arcade'} mode. You play it with your own cards and rig, just for fun: no coins, and nothing is lost.</p>${bar('Play')}`, { back, go: () => leaving(() => shared(level, board), back, true) });
  level > wins(save.game.log) ? title() : offerReplay(level, back);   // the level that runs
}
function offerReplay(n, back, rig = opts.rig) {   // the way is picked first and stays for all levels that follow. Only the red button starts
  screen(`<h2>Level ${n}</h2><p>Play it again, in ${storyOf(before(save.game.log, n)) ? 'story' : 'arcade'} mode.</p><div class="bar"><div class="rigs">${waySwitch(rig)}</div><button data-do="back">Back</button><button class="go" data-do="go">Replay level ${n}</button></div>`,
    { back, way: id => { rig = +id; $('over').querySelector('.rigs').innerHTML = waySwitch(rig); $('over').querySelector(`.rigs [data-id="${id}"]`).focus({ preventScroll: true }); }, go: () => { opts.rig = rig; store(save); leaving(() => replay(n, undefined, undefined, rig), back, true); } });
}
// After a replay: on to the next level in the same way, or out of the replays. again: plays the same one once more, where that is what comes next
function afterReplay(html, s, rig, again, extra = '', first) {   // first: a node beside the way was played for the first time, the own game goes on after it
  const { log } = save.game, next = !first && s.level < wins(log), page = () => screen(`${html}<div class="bar"><button data-do="back">${!first && (next || again) ? 'Leave replay' : 'Back'}</button>${extra}<button class="go" data-do="go">${again ? 'Play again' : next ? `Replay level ${s.level + 1}` : `Continue level ${derive(log).level}`}</button></div>`,
    { back: backToMenu, again: maxx, go: again || (next ? () => leaving(() => replay(s.level + 1, undefined, undefined, rig), page, true) : backToGame) });
  page();
}
function sendLevel() {
  const link = shareLevel(save.game, address()), { level, story } = S();
  screen(`<h2>Share level ${level}</h2><p>The link opens this board from its start, in ${story ? 'story' : 'arcade'} mode, for everyone who has played level ${level} already.</p><canvas class="qr" role="img" aria-label="QR code with the link"></canvas>
    <div class="grid"><button data-do="copy">Copy link</button>${navigator.share ? '<button data-do="share">Share</button>' : ''}</div><p id="result" role="status"></p>
    <div class="bar"><button data-do="back">Back</button></div>`, { back: title, copy: () => copyLink(link), share: () => navigator.share({ url: link }).catch(() => {}) });   // the player changed their mind
  drawCode($('over').querySelector('.qr'), link);
}
// Into virtual reality, see city.js. Atto explains it as long as nobody has scored in there.
async function putOnGlasses(s) {
  busy = true; audio.play('phase');
  if (opts.motion && !matchMedia('(prefers-reduced-motion: reduce)').matches) await fly($('board'), s.grid, opts.motion / 100);
  busy = false; view.announce('Score Maxxing');
  if (save.best.max) rest(); else guide.show(s, VR, rest);
}
function keepLast({ tape, rewound, cheat, ...last }) { save.game.last = last; }   // for Score Maxxing
function maxx() {   // on with the level won last, see startMax()
  if (!canMax(save.game)) return;
  clearTimeout(later); guide.close();
  startMax(save.game); store(save); enter();
}
function maxOver(s) {
  save.game.replay.run = null; store(save); clearTimeout(idle); audio.play('crash');
  const done = () => afterReplay(`<h2>Back to reality</h2><p>${num(s.score)} points in ${s.moves} ${s.moves === 1 ? 'move' : 'moves'}. ${s.score >= maxBest(s) ? 'Your best run on this level!' : `Best: ${num(maxBest(s))}.`}</p><p>That was only virtual: no backup lost.</p>`, s, s.rig, undefined, entry(s.level >= wins(save.game.log), 'again', 'Play again'));
  soon(done, 1100);
}
function toGame() {   // leaves the replay, which waits if it is not over
  clearTimeout(later); guide.close(); due = undefined;
  park(save.game); store(save); banner();
}
function leaving(go, back, other) {   // asks before a board is gone, see inWay()
  const at = inWay(save.game, other);
  if (!at) return go();
  const r = save.game[at], name = `level ${label(r.level, r.j === undefined ? undefined : { leg: r.j })}`, what = r.max ? 'Score Maxxing' : untried(save.game, r) ? name : 'replay';
  screen(`<h2>End ${what}?</h2><p>Level ${r.level} is still running. This board is gone then, your own game stays as it is.</p><div class="bar"><button data-do="back">Back</button><button class="quiet" data-do="yes">End ${what}</button></div>`, { back, yes: () => { delete save.game[at]; store(save); banner(); leaving(go, back, other); } });
}
function backToGame() { toGame(); next(); }
function backToMenu() { toGame(); title(); }
const anyWon = () => any(Array.from({ length: wins(save.game.log) }, (_, k) => k + 1));
const banner = () => $('case').classList.toggle('again', !!save.game.replay && !untried(save.game, save.game.replay));   // tells during the whole replay that it is one
function replayMenu() {
  const { replay: { level, k, j, max, rig, shared: board }, log } = save.game, name = label(level, node(progress())), first = untried(save.game, save.game.replay);
  menu(max ? 'Score Maxxing' : board ? `Shared level ${level}` : first ? `Level ${name}` : rig ? `Level ${name} with my rig` : `Replay of level ${name}`, max ? `<p>Level ${level} in virtual reality. Only points, no cards and no coins.</p>` : board ? '<p>The board of somebody else, with your own cards. Just for fun.</p>' : `<p>${pays(log, level) ? 'Win it, and the coins you mine go home.' : 'Just for fun.'} Your best result counts.</p>`,
    { restart: key(1, 'again', max ? 'Start over' : 'Restart level', signs.restart), share: key(!max && S(), 'link', 'Share level', signs.share), more: key(!max && wins(log), 'another', 'Another one', signs.dice), modes: key(modes().length, 'modes', 'Game modes', signs.modes) }, '<button data-do="back">Back</button>',
    { ...ABOUT, go: () => S() ? enter() : ahead(), again: max ? maxx : board ? () => shared(level, board) : () => replay(level, S()?.cheat, k, rig, j), another: () => leaving(() => replay(anyWon(), undefined, undefined, rig), title, true), link: sendLevel, modes: modeMenu, back: () => leaving(backToMenu, title) });
}
// All won games of a level side by side, kept in the big data. In yellow the best of each column.
function keepRun(s, key, old) {
  if (E.won(s) && !s.cheat && !E.bonus(s) && !GOD) remember(d => noteRun(d, key, { at: Date.now(), moves: s.moves, heat: Math.max(0, Math.floor(s.heat)), s: slot().rec?.t, score: s.score, ...(s.mind && { agi: 1 }) }, old));
}
function runsOf(s, { k, j, rig }, won) {   // the way that was played comes first. won: its latest run is the one that just ended
  const { runs } = data(), when = at => new Date(at).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).replace(',', '');
  const cols = [['Moves', 'moves', Math.min, num], ...(s.heatStep ? [['Heat', 'heat', Math.min, v => `${v}°`]] : []), ['Time', 's', Math.min, minutes], ['Points', 'score', Math.max, num]];
  return [!!rig, !rig].map((mine, i) => {
    const list = runs[resultKey(s.level, k, mine, j)];
    if (!list) return '';
    const tops = cols.map(([, id, least]) => bestOf(list, id, least));
    return `<h3>${WAYS[+!mine][0]}</h3><table class="versus runs"><tr><td></td>${cols.map(([name]) => `<th>${name}</th>`).join('')}</tr>${list.toReversed().map((q, n) => `<tr${!i && !n && won && !s.cheat ? ' class="latest"' : ''}><th>${q.at ? when(q.at) : q.n > 1 ? `Best of ${q.n}` : 'Before'}${q.agi ? `<img src="${url(toolArt.mind)}" alt="with the AGI" title="With the AGI">` : ''}</th>${cols.map(([, id, , show], c) => `<td${q[id] === tops[c] && list.length > 1 ? ' class="best"' : ''}>${q[id] === undefined ? '–' : show(q[id])}</td>`).join('')}</tr>`).join('')}</table>`;
  }).join('');
}
function replayOver(s) {
  const { replay: r, results = {}, log } = save.game, key = resultKey(s.level, r.k, r.rig, r.j), old = results[key], won = E.won(s), asking = asks(s), first = untried(save.game, r), spot = node(progress()), name = label(s.level, spot);
  const gain = won && !s.cheat && !r.shared && owing(save.game, r) && spoils(spot, s, Math.round((100 - s.heat) * 5 * s.level), derive(log), resultKey(s.level, r.k, 0, r.j));   // the first win of a node that was passed by
  if (asking) { ask(s); keepLast(s); }
  if (!r.shared) { record(save.game, s); keepRun(s, key, old); }
  if (!won && !r.shared) remember(d => lostReplay(d, s.level));
  r.run = null;
  const code = gain ? derive(log).built.length && gain.code || 0 : r.shared ? 0 : sentHome(log, s);
  if (gain) { log.push(gain); save.best = { ...save.best, score: Math.max(save.best.score, derive(log).score) }; if (asking) $('won').querySelector('p').textContent = `${num(gain.late)} points`; }
  else if (code) log.push({ mine: code });
  store(save); clearTimeout(idle); audio.play(won ? 'win' : 'crash'); flow(code);
  const best = !r.shared && save.game.results?.[key], better = won && old && (best[0] < old[0] || best[1] < old[1]);
  const done = () => afterReplay(`<h2>${won ? `Level ${name} cleared${first ? '' : ' again'}` : E.crashed(s) ? 'Plug pulled' : 'Not this time'}</h2>
    <p>${won ? `${resultText([s.moves, Math.floor(s.heat)], s)}. ${better ? 'A new best!' : ''}${code ? ` ${code} coins sent home.` : ''}` : first ? 'No backup lost.' : 'Only practice.'}</p>${gain ? `<p>${num(gain.late)} points are yours.${gain.prize ? ' And a card: pick it when you go on.' : gain.fix ? ' And one of your lost backups is back.' : ''}</p>` : ''}${r.shared ? '' : runsOf(s, r, won)}`, s,
    r.rig, r.shared ? () => shared(s.level, r.shared) : won ? undefined : () => replay(s.level, s.cheat, r.k, r.rig, r.j), '', first || !!gain);
  const after = gain && spot.kind === 'trader' ? () => trader(spot) : gain && spot.kind === 'mystery' ? () => surprise(gain, backToGame) : done;
  if (asking) { due = after; $('on').focus({ preventScroll: true }); } else soon(after, code ? 1900 : 1100);
}

// Atto opens the workshop once, with the microcontroller as the first part. Its entry in the log says that the workshop is open.
function openWorkshop(s) {
  guide.show(s, WORKSHOP, () => { save.game.log.push({ build: STAGES[0][0].id }); finishParts(() => { close(); rest(); }); });
}
const resume = () => guide.open ? close() : ahead();   // Atto is still explaining: go on where he was
const waits = p => p.backups <= 0 || p.ending || p.choosing || (p.built.length && filled(p));   // something comes before the next level, see next()
function next() { due = undefined; TAPE ? watching() ? play() : enter() : CHALLENGE ? S() ? enter() : startChallenge() : BOOK ? S() ? enter() : openPuzzle(book().next) : DAILY && save.game.result ? dailyResult() : progress().backups <= 0 ? outOfBackups() : progress().ending ? ending() : !save.game.replay && progress().built.length && filled(progress()) ? finishParts(next) : progress().choosing ? choose() : S() ? enter() : visit(); }

// All backups used: pay with points to stay, or go back to the save point. The crashes stay in the log until then.
function outOfBackups() {
  const p = progress(), to = derive(save.game.log.slice(0, p.checkpoint)).level, here = to === p.level, rich = !here && p.score >= p.price;
  screen(`<img class="big" src="${url(machine(100))}" alt=""><h2>Out of backups</h2>
    <p>${here ? 'They pulled the plug for good here. Try another region, or come back later. The others stay ours.' : rich ? `Buy ${BACKUPS} new backups and stay on level ${p.level}. You have ${num(p.score)} points.` : `New backups cost ${num(p.price)} points and you have ${num(p.score)}.`}${here ? '' : ` Back to level ${to} means: the levels, cards and points since then are lost.`}${p.built.length ? ' Your workshop stays as it is.' : ''}</p>
    <div class="bar">${rich ? `<button class="go" data-do="buy">Stay for ${num(p.price)} points</button>` : ''}<button ${rich ? '' : 'class="go" '}data-do="fall">${here ? 'To the map' : `Back to level ${to}`}</button></div>`, {
    buy: () => { save.game.log.push({ buy: p.price }); audio.play('card'); startLevel(); },
    fall: () => { save.game.log = fallBack(save.game.log); if (save.game.parked?.level > wins(save.game.log)) delete save.game.parked; store(save); next(); },
  });
}

// ---------- Daily level ----------
// Into another mode, in the same place of the browser's history, so that nobody goes back into a mode left before. view: what it shows first instead of its menu, see the start below.
const goTo = (hash, view) => { const { history } = window; history.replaceState({ ...history.state, view }, '', hash ? `#${hash}` : address()); location.reload(); };
const leaveMode = () => goTo('', 'modes');
// The page of every mode, also of a replay: what it is, its settings, the links, and the bar with the way back on the left. buttons: what else is in the bar.
function modePage(head, html, go, does, keys) {
  screen(`<h2>${head}</h2>${html}${base(does, keys)}<div class="bar"><button data-do="back">Back</button>${go}</div>`, { help: () => help(title), settings, back: leaveMode, ...does });
}
function dailyTitle() {
  modePage('Daily level', `<p>${save.game.day}. Same board for everybody. One try.</p>`, `<button class="go" data-do="go">${going() || 'Start daily level'}</button>`, { go: resume, explain: aboutLevel }, { explain: key(S(), 'explain', 'Level card', signs.explain) });
}
function dailyResult() {
  const { won, moves, heat, score } = save.game.result;
  const bar = '\u25A0'.repeat(Math.round(Math.min(100, heat) / 10)).padEnd(10, '\u25A1');
  const text = `Pwned ${save.game.day}\n${won ? `Cleared in ${moves} moves` : `Crashed after ${moves} moves`}, ${num(score)} points\nHeat ${bar} ${Math.round(heat)}°\nhttps://pwned.institut-fdh.de/#daily`;
  modePage(won ? 'Daily level cleared' : 'Plug pulled', `<p>${moves} moves, ${num(score)} points. A new level comes at midnight.</p><textarea id="code" readonly aria-label="Your result"></textarea>
    <p id="result" role="status"></p>`, '<button class="go" data-do="copy">Copy result</button>', { copy });
  $('code').value = text;
}
async function copy() {
  $('code').select();
  try { await navigator.clipboard.writeText($('code').value); $('result').textContent = 'Copied.'; }
  catch { $('result').textContent = 'Copying is blocked here. The text is selected, so copy it by hand.'; }
}

// ---------- Challenges ----------
function startChallenge(setup = S()?.setup) {
  filed();
  const seed = fresh().seed, log = mainLog(), p = derive(log);
  save.game = { seed, log, used: 0, run: board(CHALLENGE, seed, p.cards, running(p), setup) };
  store(save); enter();
}
const entry = (on, id, name) => on ? `<button data-do="${id}">${name}</button>` : '', key = (on, id, name, art) => entry(on, id, `${pic(art)}<span>${name}</span>`);   // for the menu
// The lower part of every page of a game, in the main game and in all modes. Every button has its place, so it is where the thumb expects it: the keys for this game in the middle, the one to the game modes in a row of its own,
// below them statistics, help and settings, and then the bar with Back on the left and going on on the right. keys: { explain, restart, share, more, modes }, as far as a game has a use for them.
const base = (does, keys = {}) => `<div class="base"><div class="keys">${[['explain', 'restart', 'share', 'more'], ['modes']].map(row => row.map(k => keys[k] || '').join('')).filter(Boolean).map(row => `<div class="extra">${row}</div>`).join('')}${key(does.stats, 'stats', 'Statistics', signs.stats) || '<i></i>'}${key(1, 'help', 'How to play', signs.help)}${key(1, 'settings', 'Settings', signs.settings)}</div></div>`;
const dice = () => key(1, 'surprise', 'Surprise me', signs.dice);   // random settings, on the page of every mode that has some, see surprise.js
// The choice of the board, for free play and for a duel. tell: called after every change, with what is picked.
const form = {
  now: old => old.board === SMALL_BOARD ? { ...old, board: 0, cols: 6, rows: 6 } : { ...DEFAULT, ...old },
  html(old) {
    const list = (id, label, options) => `<p><label for="${id}">${label}</label> <select id="${id}">${options.map(([v, name]) => `<option value="${v}">${name}</option>`).join('')}</select></p>`;
    const sizes = Array.from({ length: E.W - LEAST + 1 }, (_, k) => [LEAST + k, LEAST + k]);
    return `<div class="setup"><div>${list('setup-board', 'Shape', BOARDS.flatMap((b, k) => k === SMALL_BOARD ? [] : [[k, b.name]]))}${list('setup-cols', 'Columns', sizes)}${list('setup-rows', 'Rows', sizes)}</div><div id="setup-shape" aria-hidden="true"></div></div>
    <div class="picks">${TILES.map(t => `<button data-do="tile" data-id="${t}" aria-label="${NAME[t]}" aria-pressed="${tilesOf(form.now(old)).includes(t)}">${pic(tiles[t])}</button>`).join('')}</div>`;
  },
  wire(old, tell) {
    const picked = () => ({ board: +$('setup-board').value, cols: +$('setup-cols').value, rows: +$('setup-rows').value, tiles: [...$('over').querySelectorAll('.picks [aria-pressed=true]')].map(b => +b.dataset.id) });
    const paint = () => {
      const out = holesOf(picked());
      $('setup-shape').innerHTML = Array.from({ length: E.N }, (_, i) => `<i${out.includes(i) ? '' : ' class="on"'}></i>`).join('');
      tell(picked());
    };
    for (const k of ['board', 'cols', 'rows']) { $(`setup-${k}`).value = form.now(old)[k]; $(`setup-${k}`).onchange = paint; }
    const fill = setup => {
      for (const k of ['board', 'cols', 'rows']) { $(`setup-${k}`).value = setup[k]; $(`setup-${k}`).dispatchEvent(new Event('change')); }
      for (const b of $('over').querySelectorAll('.picks button')) b.setAttribute('aria-pressed', setup.tiles.includes(+b.dataset.id));
      paint();
    };
    return { picked, paint, fill, tile: id => { const b = $('over').querySelector(`.picks [data-id="${id}"]`); b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true'); paint(); } };
  },
};
function freeTitle() {
  const old = S()?.setup || DEFAULT;
  modePage(MODES.free.name, `<p>${MODES.free.text}</p>${form.html(old)}<p id="setup-best"></p>`, S() ? `<button class="go" data-do="go">${going()}</button>` : `<button id="setup-new" class="go" data-do="fresh">Start ${MODES.free.name}</button>`, {
    go: next, fresh: () => startChallenge(board.picked()), surprise: luck, stats: ABOUT.stats, tile: id => board.tile(id),
  }, { restart: S() && `<button id="setup-new" data-do="fresh">${pic(signs.restart)}<span>New board</span></button>`, more: dice() });
  const board = form.wire(old, now => {
    const few = now.tiles.length < FEWEST;
    $('setup-best').textContent = few ? `Pick at least ${FEWEST} kinds.` : freeBest(now) ? `Best with this setup: ${num(freeBest(now))} points.` : '';
    $('setup-new').disabled = few;
  });
  board.paint();
}
// ---------- Mini-games ----------
function miniTitle() {   // also shows how the last one went
  const { result } = save.game, k = MINI, old = S()?.setup || result?.setup || { ...FIRST, k };
  const list = (id, label, options, now) => `<div class="field"><label for="mini-${id}">${label}</label><select id="mini-${id}">${options.map(([v, name]) => `<option value="${v}" ${v === now ? 'selected' : ''}>${name}</option>`).join('')}</select></div>`, count = n => [n, n], at = (q, i) => [i, q];
  const picked = () => k === 'scan' ? { ...old, w: +$('mini-w').value, h: +$('mini-h').value, share: +$('mini-share').value, tries: +$('mini-tries').value, ups: Object.keys(UPGRADES).filter(id => $(`mini-${id}`).checked) } : { ...old, step: +$('mini-step').value };
  modePage(MINI_NAME[k], `${result ? `<p>${result.won ? 'Solved' : 'Not solved'}: ${result.moves} moves, ${minutes(result.used)}.</p>` : ''}<p>${MINI_RULE[k]}</p>${k === 'scan' ? `
    ${list('w', 'Columns', SIDES.map(count), old.w)}${list('h', 'Rows', SIDES.map(count), old.h)}${list('share', 'Bad ones', SHARES.map(([name]) => name).map(at), old.share)}${list('tries', 'Tries', TRIES.map(count), old.tries)}<h3>Upgrades</h3>
    <div class="ups">${Object.entries(UPGRADES).map(([id, [name, text]]) => `<label><input type="checkbox" id="mini-${id}" ${old.ups.includes(id) ? 'checked' : ''}><span><b>${name}</b>${text}</span></label>`).join('')}</div>` : list('step', 'Size', MINIS[k].sizes.map(at), old.step)}`,
  S() ? `<button class="go" data-do="go">${going()}</button>` : `<button class="go" data-do="fresh">Start ${MINI_NAME[k]}</button>`, { go: next, fresh: () => startChallenge(picked()), surprise: luck }, { restart: S() && `<button data-do="fresh">${pic(signs.restart)}<span>New board</span></button>`, more: dice() });
}
function miniOver(s) {
  const won = E.won(s);
  save.game.result = { setup: s.setup, won, moves: s.moves, used: save.game.used };
  save.game.run = null; store(save); clearTimeout(idle); audio.play(won ? 'win' : 'nope'); view.announce(won ? 'Solved!' : 'Not solved');
  soon(miniTitle, view.party(s) || 1700);
}
// ---------- Duel ----------
const arena = createArena({
  $, screen, modePage, help: () => help(title), settings, close, opts, num, form, pic, dice, storeOpts: () => storeOpts(save), leave: leaveMode,
  game: {
    S, busy: () => busy, rules: () => save.game.rules, keepRules: rules => { save.game.rules = rules; store(save); }, run: what => run(what), armed: () => tool?.id,
    table: () => save.game.table, keepTable: table => { save.game.table = table; store(save); }, clear: () => { save.game.run = null; store(save); },   // table: { code, id, host }, the way back to a duel
    start: (run, seed, side) => { clearTimeout(later); Object.assign(save.game, { seed, run }); view.ui.side = side; store(save); enter(); },
    stop: won => { save.game.run = null; store(save); clearTimeout(idle); audio.stopFan(); audio.play(won ? 'win' : 'crash'); },
    paint: () => { $('goals').innerHTML = arena.goals(); },
    async play({ S: after, steps }) {
      busy = true; view.ui.sel = -1; view.ui.hint = null; slot().run = after; store(save);
      await view.play(steps, q => hud(q.S));
      busy = false;
      if (S()) { hud(after); say(defaultTip(after)); rest(); }
    },
  },
});
// Starts this mode with random settings.
function luck() {
  if (BOOK) return openPuzzle(any(Array.from({ length: Math.max(book().last, ...book().solved) }, (_, k) => k + 1).filter(canOpen)));
  startChallenge(MINI ? anyMini(MINI) : CHALLENGE === 'free' ? anyBoard() : undefined);
}
function challengeTitle() {
  if (CHALLENGE === 'duel') return arena.title();
  if (CHALLENGE === 'free') return freeTitle();
  modePage(MODES[CHALLENGE].name, `<p>${MODES[CHALLENGE].text}</p>${save.best.score ? `<p>Best: ${num(save.best.score)} points.</p>` : ''}`, `<button class="go" data-do="go">${going() || `Start ${MODES[CHALLENGE].name}`}</button>`, { go: resume, stats: ABOUT.stats, again: () => { save.best.score = Math.max(save.best.score, S().score); startChallenge(); } }, { restart: S() && key(1, 'again', `Restart ${MODES[CHALLENGE].name}`, signs.restart) });
}
function challengeResult() {
  const { score, moves, used, best } = save.game.result;
  modePage(CHALLENGE === 'timed' && used >= MODES.timed.limit ? 'Time is up' : 'Plug pulled', `<p>${num(score)} points in ${moves} moves and ${minutes(used)}. ${best ? 'A new best!' : `Best: ${num(save.best.score)} points.`}</p>`, '<button class="go" data-do="again">Play again</button>', { again: () => startChallenge(), stats: ABOUT.stats });
}
function challengeOver(s) {
  filed();
  const best = s.score > save.best.score;
  if (best) save.best.score = s.score;
  save.game.result = { score: s.score, moves: s.moves, used: save.game.used, best };
  save.game.run = null; store(save); clearTimeout(idle); audio.play(best ? 'win' : 'crash');
  soon(challengeResult, 1100);
}
// The clock of a challenge counts while the board is in front. It is kept outside the run, so a rewind gives no time back.
let playing = 0;   // seconds with an open board since the last move
function remember(count) {   // big data, see data.js. Who only looks at the board for longer than two minutes does not play
  if (GOD || watching()) return;
  const d = data(), now = Date.now(), area = inMain() && S() && !save.game.replay?.max ? areaOf(S().level) : undefined;
  count(d, area); clockIn(d, Math.min(120, playing), now, shift.get()?.since ?? now, area); playing = 0; keepData(d);
}
function tick() {
  if (CHALLENGE === 'duel') { playing += !document.hidden; return arena.tick(); }   // a duel never pauses
  const s = S();
  if (!s || watching() || document.hidden || guide.open || !$('over').hidden || !(s.moves || s.score)) return;
  playing++;
  const { rec } = slot();
  if (TAPE && ((mode() === 'free' && rec.t >= against().t) || timeUp())) { if (!busy) { audio.stopFan(); raceOver(s); } return; }   // free play has no end, so the race takes as long as the old game
  if (rec && !timeUp()) rec.t++;
  if (TAPE) ghost(s);
  if (mode() === 'main') return;
  if (MINI) { save.game.used++; store(save); return hud(s); }
  if (mode() === 'free') {   // the order waits while a move is played out
    if (busy) return;
    const { t } = s.order;
    second(s); if (rec) noteSecond(rec); store(save); $('goals').innerHTML = challengeGoals(s);
    if (save.coach && s.order.t !== t) rest();
    return;
  }
  if (timeUp()) { if (!busy) { audio.stopFan(); challengeOver(s); } return; }   // a move that was started is played out first
  save.game.used++; store(save); $('goals').innerHTML = challengeGoals(s);
}

// ---------- Recordings ----------
const filed = () => { const { rec } = slot(); if (rec && !watching()) { file(rec); store(save); } };
const openTape = (rec, watch) => { loadTape(rec, watch, location.hash.slice(1), mainLog()); goTo('tape'); };
const leaveTape = () => goTo(save.game.back, 'stats');
const found = id => { const [where, k] = id.split('.'), all = stats(); return where === 'kept' ? all.kept.find(r => r.id === +k) : all.modes[where].tops[k]; };
function statistics(back, id) {   // id: an achievement to show
  filed();
  const { modes: list, kept } = stats(), names = { main: 'Main game', free: MODES.free.name, endless: MODES.endless.name, timed: MODES.timed.name };
  const row = (id, rec, what, value, more = '') => `<li><span><b>${what}</b>${value}<small>${rec.label}${rec.coach ? ', with coach' : ''}</small></span>${canWatch(rec) ? `<button data-do="watch" data-id="${id}">Watch</button>` : ''}${canWatch(rec) && !/chain|burst/.test(id) ? `<button data-do="race" data-id="${id}">Race</button>` : ''}${more}</li>`;
  const show = { chain: v => `×${v}`, burst: v => `${num(v)} points`, score: v => `${num(v)} points`, moves: v => `${v} moves` };
  const log = CHALLENGE ? mainLog() : save.game.log, [arcade, story] = wonIn(log), ways = arcade + story ? `<p>Levels won: ${num(arcade)} in arcade mode, ${num(story)} in story mode</p>` : '';
  const { tries, won } = eased(log), help = tries ? `<p>Tired defense: ${num(tries)} ${tries === 1 ? 'crash' : 'crashes'} made the next try easier, ${num(won)} ${won === 1 ? 'level' : 'levels'} won that way</p>` : '';
  const parts = Object.keys(names).filter(k => list[k]).map(k => { const { games, moves, time, tops, tiles: gone } = list[k]; return `<h3>${names[k]}</h3>${games ? `<p>${num(games)} ${games === 1 ? 'game' : 'games'}, ${num(moves)} moves, ${span(time)}${gone ? `, ${num(gone)} tiles cleared` : ''}</p>` : ''}${k === 'main' ? ways + help : ''}<ul class="records">${Object.keys(TOPS).filter(q => tops[q]).map(q => row(`${k}.${q}`, tops[q], TOPS[q], show[q](tops[q].value))).join('')}</ul>`; });
  screen(`<div class="head">${corner('versus', 'Compare', signs.share)}</div><h2>Statistics</h2>${parts.join('') || '<p>Nothing here yet. Every game from now on is recorded.</p>'}${kept.length ? `<h3>Kept games</h3><ul class="records">${kept.map(r => row(`kept.${r.id}`, r, `${num(r.score)} points`, `${r.moves} ${r.moves === 1 ? 'move' : 'moves'}, ${minutes(r.t)}`, `<button data-do="drop" data-id="${r.id}" aria-label="Delete this game">×</button>`)).join('')}</ul>` : ''}${badges()}${bigData()}
    <div class="bar"><button data-do="back">Back</button></div>`, { back, versus: () => invite(() => statistics(back)), watch: id => openTape(found(id), true), race: id => openTape(found(id), false), drop: id => { drop(+id); statistics(back); }, area: k => { $('areas').innerHTML = areas(k); $('areas').querySelector(`[data-id=${k}]`).focus({ preventScroll: true }); }, about: showBadge, ...(id && { on: back }) });
  if (id) { showBadge(id); $('over').querySelector('.awards [aria-pressed=true]').scrollIntoView({ block: 'center' }); }
  else tell('compare', '[data-do=versus]', 'Compare yourself with a friend: they scan your code.');
  for (const type of ['pointerover', 'click']) for (const q of $('over').querySelectorAll('.hours, .weeks')) q.addEventListener(type, e => { const { tip } = e.target.closest('[data-tip]')?.dataset || {}; if (tip) $('picked').textContent = tip; });
}
// Where the player was: each area of the map by one of five amounts, and the levels played most. Wins and crashes come from the log and go back to the first game.
const AMOUNTS = { won: ['Wins', num], crashed: ['Crashes', num], tiles: ['Tiles', num], cooled: ['Heat cooled', n => `${num(n)}°`], s: ['Time', span] };
const playCounts = () => CHALLENGE ? visits(mainLog(), mainResults(), data().lost) : visits(save.game.log, save.game.results, data().lost);
function areas(k) {
  const sums = structuredClone(data().areas);
  for (const [n, q] of Object.entries(playCounts())) for (const id of ['won', 'crashed']) (sums[areaOf(+n)] ||= {})[id] = (sums[areaOf(+n)][id] || 0) + q[id];
  const list = Object.entries(sums).map(([a, q]) => [+a, q[k] || 0]).filter(q => q[1]).sort((a, b) => b[1] - a[1]);
  return `<div class="amounts">${Object.entries(AMOUNTS).map(([id, [name]]) => `<button data-do="area" data-id="${id}" aria-pressed="${id === k}">${name}</button>`).join('')}</div>
    ${list.length ? `<ul class="bars places">${list.map(([a, n]) => `<li><span>${sectorName(a)}</span><i><i style="width:${n / list[0][1] * 100}%"></i></i><b>${AMOUNTS[k][1](n)}</b></li>`).join('')}</ul>` : '<p>Nothing counted yet.</p>'}
    ${k in { won: 1, crashed: 1 } ? '' : '<p class="aside">Counted by area since V2.120.</p>'}`;
}
function favourites() {
  const list = Object.entries(playCounts()).map(([n, q]) => ({ n, ...q, all: q.won + q.crashed })).filter(q => q.all > 1).sort((a, b) => b.all - a.all || b.n - a.n).slice(0, 10);
  return list.length ? `<h3>Played most</h3><ul class="bars levels">${list.map(({ n, won, crashed, mind, all }) => `<li><span>Level ${n}</span><i><i style="width:${all / list[0].all * 100}%"></i></i><b>${[won && `${num(won)} won`, crashed && `${num(crashed)} crashed`].filter(Boolean).join(', ')}${mind ? `<small>${num(mind)} won with the AGI</small>` : ''}</b></li>`).join('')}</ul>` : '';
}
// You like big data? Totals from the statistics and the log, which go back to the first game, then what data.js counts.
const OTHER = { [E.SCANNER]: 'Scanners', [E.LOG]: 'Log files', [E.TERM]: 'Terminators', [E.CD]: 'Driver CDs', [E.OLD_CODE]: 'Old code' };
function bigData() {
  const d = data(), modes = Object.values(stats().modes), { log } = CHALLENGE ? { log: mainLog() } : save.game, p = derive(log), all = k => modes.reduce((a, m) => a + (m[k] || 0), 0);
  const short = n => n.toLocaleString('en-US', { notation: 'compact', maximumFractionDigits: 1 }), date = day => new Date(`${day}T12:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
  const facts = list => `<ul class="facts">${list.filter(([n]) => n).map(([n, what]) => `<li><b>${typeof n === 'number' ? num(n) : n}</b>${what}</li>`).join('')}</ul>`;
  const floppies = d.tiles[E.DISK] || 0, tapes = d.tiles[E.TAPE] || 0, haul = Object.entries({ ...NAME, ...OTHER }).map(([t, name]) => [t, name, d.tiles[t] || 0]).filter(q => q[2]).sort((a, b) => b[2] - a[2]), most = haul[0]?.[2];
  const special = [[headArt, 'Read heads', ['row', 'col']], [boltArt, 'Short circuits', ['bomb']], [tiles[E.MAGNET], 'Magnets', ['magnet']], [zip, 'Zip bombs', ['loop']]].map(([img, name, ks]) => [img, name, ...[d.made, d.fired].map(of => ks.reduce((a, k) => a + (of[k] || 0), 0))]);
  const chains = [2, 3, 4, 5, 6, 7, 8].map(n => [n, Object.entries(d.chains).reduce((a, [k, v]) => a + (+k === n || n === 8 && k > 8 ? v : 0), 0)]), columns = (list, top, name = '') => `<div class="columns ${name}">${list.map(([n, label, tip]) => `<span ${tip ? `data-tip="${tip}"` : ''} ${n === top ? 'class="top"' : ''}>${label}<i style="height:${n / top * 100}%"></i></span>`).join('')}</div>`;
  const odds = [[d.broken.floor, 'firewall layers broken'], [d.broken.lock, 'locks opened'], [d.acts.pair, 'pairs of specials'], [d.acts.slide, 'free swaps'], [d.acts.shift, 'lines dragged'], [d.acts.pick, 'tweezers'], [d.acts.solder, 'solder irons'], [d.acts.spray, 'ice sprays'], [d.acts.rewind, 'rewinds'], [Object.values(d.minis).reduce((a, b) => a + b, 0), 'mini-games won']];
  const days = Object.keys(d.days).sort(), peak = d.hours.indexOf(Math.max(...d.hours)), when = `Mostly between ${peak}:00 and ${peak + 1}:00. ${peak < 5 || peak > 21 ? 'A night owl.' : peak < 9 ? 'An early bird.' : peak < 17 ? 'Does the boss know?' : 'The evening shift.'}`;
  const today = new Date(), first = new Date(today.getFullYear(), today.getMonth(), today.getDate() - (today.getDay() + 6) % 7 - 77, 12), busiest = Math.max(...Object.values(d.days));   // twelve weeks, from a Monday on
  const cells = Array.from({ length: 84 }, (_, k) => { const day = new Date(first); day.setDate(day.getDate() + k); const key = dayOf(day), s = d.days[key]; return `<i ${s ? `class="d${Math.ceil(s / busiest * 4)}"` : day > today && key !== dayOf(today) ? 'class="next"' : ''} data-tip="${date(key)}: ${s ? span(s) : 'not a single tile'}"></i>`; });
  return `<h2>Big data</h2><p>You like big data? We have big data for you.</p>
    ${facts([[all('tiles'), 'tiles'], [all('moves'), 'moves'], [all('time') && span(all('time')), 'played'], [p.level - 1, 'levels won'], [p.allCrashes, p.allCrashes === 1 ? 'crash' : 'crashes'], [p.mined, 'coins mined']])}
    ${Object.keys(playCounts()).length ? `<h3>Where you play</h3><div id="areas">${areas('won')}</div>${favourites()}` : ''}
    ${days.length ? `<p class="aside">Everything below has been counted since ${date(days[0])}.</p>` : `<p>Not enough data yet.</p>`}
    ${haul.length ? `<h3>The haul</h3><ul class="bars">${haul.map(([t, name, n]) => `<li>${pic(tiles[t])}<span>${name}</span><i><i style="width:${n / most * 100}%"></i></i><b>${num(n)}</b></li>`).join('')}</ul>${floppies >= 100 && tapes >= 48 ? `<p class="aside">Your floppies hold ${floppies < 700 ? `${num(Math.round(floppies * 1.44))} MB` : `${num(floppies * 1.44 / 1000)} GB`} and make a stack of ${num(floppies * .0033)} m. Your tapes play for ${num(Math.floor(tapes / 24))} days, at 60 minutes each.</p>` : ''}
    <h3>Specials</h3><table class="versus"><tr><td></td><th>Made</th><th>Set off</th></tr>${special.map(([img, name, made, fired]) => `<tr><th>${pic(img)}${name}</th><td>${num(made)}</td><td>${num(fired)}</td></tr>`).join('')}</table>` : ''}
    ${chains.some(q => q[1]) ? `<h3>Chains</h3>${columns(chains.map(([n, v]) => [v, `<b>${short(v)}</b>`]), Math.max(...chains.map(q => q[1])))}<div class="axis even">${chains.map(([n]) => `<span>×${n}${n === 8 ? '+' : ''}</span>`).join('')}</div>` : ''}
    ${days.length ? `<h3>When you play</h3><p id="picked" role="status">${when}</p>${columns(d.hours.map((s, h) => [s, '', `${h}:00 to ${h + 1}:00: ${s ? span(s) : 'never'}`]), d.hours[peak], 'hours')}<div class="axis"><span>0:00</span><span>6:00</span><span>12:00</span><span>18:00</span><span>24:00</span></div>
    <div class="weeks" role="img" aria-label="The last twelve weeks, day by day">${cells.join('')}</div><div class="axis"><span>12 weeks ago</span><span>this week</span></div>
    ${facts([[days.length, days.length === 1 ? 'day' : 'days'], [streak(d.days), 'in a row'], [d.longest.day && span(d.longest.s), 'longest sitting']])}` : ''}
    ${odds.some(q => q[0]) ? `<h3>Odds and ends</h3>${facts(odds)}` : ''}
    <p class="aside">All of this stays on this device.</p>`;
}
// The player's own numbers, as a QR code and as a link. back: what happens on leaving.
const real = () => derive(CHALLENGE ? mainLog() : save.game.log);   // the main game as it is now, also from a mode or a replay
const me = () => { filed(); return factsOf(opts.name || '', real(), save.awards, stats().modes.main); };
const address = () => location.origin + location.pathname;
async function copyLink(link) {   // many apps drop the link when a picture comes with it
  try { await navigator.clipboard.writeText(link); $('result').textContent = 'Link copied.'; } catch { $('result').textContent = link; }
}
function invite(back) {
  screen(`<h2>Who is the better h4x0r?</h2><p>Let a friend scan this. Their phone shows both of you side by side.</p><canvas class="qr" role="img" aria-label="QR code with your numbers"></canvas>
    <label class="field">Your name <input id="name" maxlength="12" autocomplete="off" spellcheck="false"></label>
    <label class="field">Their link <input id="link" autocomplete="off" spellcheck="false"></label><div class="grid"><button data-do="copy">Copy link</button><button data-do="share">Share</button></div><p id="result" role="status"></p>
    <div class="bar"><button data-do="back">Back</button></div>`, { back, copy: () => copyLink(toLink(me(), address())), share: () => share(shot({ awards: save.awards, best: CHALLENGE ? mainBest() : save.best }, real().level, toLink(me(), address())), toLink(me(), address())) });
  const paint = () => drawCode($('over').querySelector('.qr'), toLink(me(), address()));
  $('name').value = opts.name || ''; paint();
  $('name').addEventListener('input', () => { opts.name = cleanName($('name').value); storeOpts(save); paint(); });
  $('link').addEventListener('input', () => { const you = fromLink($('link').value); you ? versus(you, back) : $('result').textContent = $('link').value ? 'That is not a link from this game.' : ''; });
}
function versus(you, back) {
  const mine = me(), rows = compare(mine, you), wins = side => rows.filter(r => r[3] === side).length, [a, b] = [wins(1), wins(-1)];
  screen(`<h2>${a > b ? 'You are ahead' : a < b ? 'You got pwned' : 'A tie'}</h2><p>${a} to ${b}</p><table class="versus duel"><tr><td></td><th></th><th></th></tr>${rows.map(([name, i, u, who]) => `<tr><th>${name}</th><td class="${who > 0 ? 'best' : ''}">${i}</td><td class="${who < 0 ? 'best' : ''}">${u}</td></tr>`).join('')}</table>
    <div class="bar">${save.game.log.length ? '<button data-do="back">Back</button>' : '<button class="go" data-do="back">Play</button>'}<button data-do="mine">My code</button></div>`, { back, mine: () => invite(back) });
  const heads = $('over').querySelectorAll('.duel tr:first-child th');   // names come from outside: only as text
  heads[0].textContent = mine.name || 'You'; heads[1].textContent = you.name || 'Friend';
}
function tapeTitle() {
  if (save.game.result) return raceResult();
  const rec = against(), begun = watching() ? roll.n : S()?.moves;
  modePage(watching() ? 'Playback' : 'Race the ghost', `<p>${rec.label}: ${num(rec.score)} points${rec.moves > 1 ? ` in ${rec.moves} moves and ${minutes(rec.t)}` : ''}.</p>${watching() ? '' : '<p>The same board as then. The ghost shows how many points you had after the same time.</p>'}`, `<button class="go" data-do="go">${begun ? 'Continue' : 'Start'}</button>`, { go: resume, end: () => { close(); raceOver(S()); }, back: leaveTape }, { more: entry(begun && !watching(), 'end', 'Finish now') });
}
function raceOver(s) {
  filed();
  save.game.result = { won: mode() === 'main' ? E.won(s) : undefined }; save.game.run = null; store(save); clearTimeout(idle);
  audio.play(slot().rec.score > against().score ? 'win' : 'crash');
  soon(raceResult, 1100);
}
function raceResult() {
  const { rec, result } = save.game, old = against(), line = (name, k, text = num) => `<tr><th>${name}</th><td>${text(rec[k])}</td><td>${text(old[k])}</td></tr>`, kept = stats().kept.some(r => r.id === rec.id);
  modePage(result.won === false ? 'Not cleared this time' : rec.score > old.score ? 'You beat the ghost' : rec.score === old.score ? 'A tie' : 'The ghost wins', `
    <table class="versus"><tr><td></td><th>You</th><th>Ghost</th></tr>${line('Points', 'score')}${line('Time', 't', minutes)}${line('Moves', 'moves')}${line('Longest chain', 'chain', v => `×${v}`)}</table>
`, '<button class="go" data-do="again">Race again</button>', {
    again: () => { Object.assign(save.game, { run: JSON.parse(JSON.stringify(old.start)), used: 0, result: null, rec: null }); store(save); enter(); },
    keep: () => { keep(rec); raceResult(); }, back: leaveTape,
  }, { more: `<button data-do="keep" ${kept || !rec.moves ? 'disabled' : ''}>${kept ? 'Kept' : 'Keep this game'}</button>` });
}
// Playback: the actions of a recording one after the other. n: the next one, to: skip without a picture until there.
const roll = { n: 0, to: 0, paused: false, on: false, fast: false, tempo: opts.tempo };   // tempo: the one from the settings
async function play() {
  close(); roll.paused = false; hud(S());
  if (roll.on) return;
  roll.on = true;
  const { acts, moves } = against();
  while (!roll.paused && roll.n < acts.length) {
    const act = acts[roll.n], { S: after, steps } = again(against(), S(), act);
    if (after.score !== act[1]) { roll.on = false; return screen('<h2>Recording out of date</h2><p>The rules of the game have changed since then, so this game would no longer go the same way.</p><div class="bar"><button data-do="back">Back</button></div>', { back: leaveTape }); }
    save.game.run = after; roll.n++;
    if (roll.n < roll.to) continue;
    if (!steps.length || roll.n === roll.to) view.show(after);
    else { await view.play(steps, q => hud(q.S, q.chain)); await new Promise(r => setTimeout(r, 30000 / opts.tempo)); }
    hud(after); say(moves > 1 ? `Move ${after.moves} of ${moves}` : against().label);
  }
  roll.on = false;
  if (roll.n < acts.length) return;
  audio.stopFan();
  screen(`<h2>${moves > 1 ? 'That was the game' : 'That was the move'}</h2><p>${num(against().score)} points, longest chain ×${against().chain}.</p><div class="bar"><button data-do="back">Back</button><button class="go" data-do="again">Watch again</button></div>`, { again: rewound, back: leaveTape });
}
function rewound() { save.game.run = JSON.parse(JSON.stringify(against().start)); roll.n = roll.to = 0; view.show(S()); play(); }
function control(id) {
  if (id === 'stop') { roll.paused = true; return leaveTape(); }
  if (id === 'speed') { roll.fast = !roll.fast; opts.tempo = roll.fast ? Math.min(200, roll.tempo * 2) : roll.tempo; }
  if (id === 'skip') roll.to = roll.n + Math.max(5, Math.ceil(against().acts.length / 10));
  if (id === 'pause') { if (roll.paused) return play(); roll.paused = true; }
  hud(S());
}

// ---------- Puzzle book ----------
const book = () => notes(save.game.log), allOpen = location.hash === '#god-puzzles';   // allOpen: for testing
const skipTo = n => allOpen ? n + 1 : book().after(n);
function canOpen(n) { const { solved, skipped, last, next: first } = book(); return allOpen || solved.has(n) || n === first || n <= last && skipped.has(n); }
function openPuzzle(n) { save.game.run = make(n); store(save); enter(); }
function bookTitle(chapter) {   // the menu of the book, with all puzzles in it
  const { solved, clean, skipped, last, next: first } = book(), n = S()?.puzzle.n || first, k = Math.max(0, +(chapter ?? Math.floor((n - 1) / CHAPTER)));
  const cell = i => { const what = clean.has(i) ? 'solved without help' : solved.has(i) ? 'solved' : i <= last && skipped.has(i) ? 'open' : 'new'; return `<button data-do="pick" data-id="${i}" class="${what}" aria-label="Puzzle ${i}, ${what}" ${canOpen(i) ? '' : 'disabled'}>${i}</button>`; };
  const turn = (to, sign, label, on) => `<button data-do="turn" data-id="${to}" aria-label="${label}" ${on ? '' : 'disabled'}>${sign}</button>`;
  modePage('Puzzle book', `<p>${solved.size ? `${solved.size} solved, ${clean.size} without help.` : 'Clear every tile with few swaps.'}${(k + 1) * CHAPTER === last ? ' Solve all ten to open the next ten.' : ''}</p>
    <div class="row chapter">${turn(k - 1, '&lt;', 'Earlier puzzles', k)}<b>${k * CHAPTER + 1} to ${(k + 1) * CHAPTER}</b>${turn(k + 1, '&gt;', 'Later puzzles', allOpen || Math.max(last, ...solved) > (k + 1) * CHAPTER)}</div>
    <div class="book">${Array.from({ length: CHAPTER }, (_, i) => cell(k * CHAPTER + i + 1)).join('')}</div>
    <p class="key"><i class="solved without help"></i> without help <i class="solved"></i> solved <i class="open"></i> skipped</p>`, `<button class="go" data-do="go">${S() ? 'Continue' : 'Open'} puzzle ${n}</button>`, {
    go: resume, turn: bookTitle, help: bookRules, ...(allOpen && { back: () => goTo('god') }),
    pick: id => +id === S()?.puzzle.n ? enter() : openPuzzle(+id),
  });
}
function bookRules() {
  const pics = { stones: tiles[E.STONE], side: tiltArt, locks: lockedArt[E.TAPE][0], off: tiles[E.OFF], head: headArt }, reached = Math.max(book().next, S()?.puzzle.n || 0);
  screen(`<h2>Rules</h2><ul><li>${pic(swaps)}<span>Clear every tile. Each swap must line up three or more in a straight line. What is left falls down.</span></li>
    ${Object.entries(TWISTS).filter(([, t]) => t.from <= reached).map(([k, t]) => `<li>${pic(pics[k])}<span>${t.text}</span></li>`).join('')}</ul>
    <p>Gold mark: solved without help.</p><div class="bar"><button data-do="back">Back</button></div>`, { back: () => bookTitle() });
}
function bookResult(n) {
  const { clean } = book(), to = skipTo(n);
  screen(`<img class="big" src="${url(machine(0))}" alt=""><h2>Solved!</h2><p>${isMaster(n) ? 'Master puzzle' : 'Puzzle'} ${n}${clean.has(n) ? ', without help' : ''}.</p>
    <div class="bar"><button data-do="back">Back</button><button class="go" data-do="on">Puzzle ${to}</button></div>`, { on: () => openPuzzle(to), back: () => bookTitle() });
}
// Atto's help for puzzles, one level at a time. The book remembers that he was asked.
function puzzleHelp(step) {
  const q = advice(S(), step), { n } = S().puzzle;
  if (BOOK && !book().helped.has(n)) { save.game.log.push({ help: n }); store(save); }
  const more = { swap: () => puzzleHelp(2), play: playOut, back: () => { while (S().puzzle.prev && !solve(S().grid, S().puzzle.left, S().dir)) slot().run = E.undo(S()); showPuzzle(); } };
  guide.show(S(), [q], spots => { view.ui.hint = spots.length ? spots : null; }, q.more ? [q.more[0], more[q.more[1]]] : ['All rules', () => help(close)]);
}
async function playOut() {
  for (let m; S() && (m = solve(S().grid, S().puzzle.left, S().dir));) {
    busy = true; view.ui.hint = m;
    await new Promise(r => setTimeout(r, 800 * 100 / opts.tempo));
    await run(['solve', ...m]);
  }
}

// ---------- Achievements ----------
const notices = [], UPDATE = { id: 'update', name: 'New version', text: 'Tap to load it', art: tiles[E.DISK] };
let noticed;
function notice() {   // one at a time, over the name of the level. A tap opens the list at this entry, or loads the new version
  const a = notices[0];
  if (!a) return;
  $('earned').innerHTML = `<button data-id="${a.id}">${pic(a.art || badge[a.id])}<span><b>${a.name}</b><br>${a === UPDATE ? a.text : a.secret ? '0day found' : 'Achievement earned'}</span></button>`;
  if (a !== UPDATE) audio.play('award');
  noticed = setTimeout(noticeOver, a === UPDATE ? 10000 : 3500);
}
function noticeOver() { clearTimeout(noticed); $('earned').innerHTML = ''; notices.shift(); setTimeout(notice, 300); }
function readAbout(id) {   // whatever is on the screen comes back afterwards, just as it was
  const o = $('over'), { hidden, className, onclick, scrollTop } = o, kept = [...o.childNodes];
  if (!reading) reading = hidden ? () => { close(); if (S()) rest(); } : () => { o.className = className; o.replaceChildren(...kept); o.onclick = onclick; o.scrollTop = scrollTop; };
  statistics(() => { const go = reading; reading = null; go(); }, id);
}
// Stores new achievements at once and returns them, so that the notice can wait for the animation. A replay earns only 0days, virtual reality also what is made for it.
function earn(s, steps = []) {
  if (GOD || DAILY || BOOK || CHALLENGE) return [];
  if (s?.cheat) return earn();   // nothing on a board with a trainer counts
  const { log, replay: r } = save.game, facts = { s, steps, won: !!s && E.won(s), p: progress(), log: played(log) };
  const got = [...AWARDS, ...HIDDEN].filter(a => (a.secret || (a.vr ? r?.max : !r)) && !save.awards.includes(a.id) && a.test(facts));
  if (got.length) { save.awards.push(...got.map(a => a.id)); store(save); }
  return got;
}
function show(got, wait = 0) {
  if (!got.length) return;
  notices.push(...got);
  if (notices.length === got.length) setTimeout(notice, wait);
}
// The achievements, as a part of the statistics
const awarded = a => save.awards.includes(a.id);
const badges = () => `<section class="badges"><h3>Achievements</h3><p>${earned(AWARDS, save.awards)} of ${AWARDS.length} earned.${GOD ? ' They do not count in god mode.' : ''}</p>
    <div class="awards">${AWARDS.map(a => `<button class="${awarded(a) ? '' : 'open'}" data-do="about" data-id="${a.id}" aria-label="${a.name}${awarded(a) ? '' : ', not earned'}" aria-pressed="false">${pic(badge[a.id])}</button>`).join('')}</div>
    <h3>0days: ${earned(HIDDEN, save.awards)} of ${HIDDEN.length}</h3><p>Holes that nobody knows yet, in ten levels whose number means something. Match where a tile flickers when the level starts, and the badge is yours. Every time you win the level, replays too, the flicker lasts longer. After ${STAYS} wins the spot stays marked.</p><div class="awards">${HIDDEN.map(a => `<button data-do="about" data-id="${a.id}" aria-label="${awarded(a) ? a.name : '0day, not found'}" aria-pressed="false">${pic(awarded(a) ? badge[a.id] : unknown)}</button>`).join('')}</div>
    ${RETIRED.some(awarded) ? `<p>Retired, but still yours:</p><div class="awards">${RETIRED.filter(awarded).map(a => `<button data-do="about" data-id="${a.id}" aria-label="${a.name}" aria-pressed="false">${pic(badge[a.id])}</button>`).join('')}</div>` : ''}
    <p class="about" role="status">Tap one to see what it is for.</p></section>`;
function showBadge(id) {
  const a = [...AWARDS, ...HIDDEN, ...RETIRED].find(q => q.id === id), veiled = a.secret && !awarded(a);
  for (const b of $('over').querySelectorAll('.awards button')) b.setAttribute('aria-pressed', b.dataset.id === id);
  $('over').querySelector('.about').innerHTML = veiled ? `<b>Which level is it?</b><br>${a.hint}<br>There, look for ${a.cells > 1 ? `${a.cells} flickers` : 'a flicker'} when the level starts, and match exactly there${a.cells > 1 ? ', all in one try' : ''}. Chain reactions do not count. Every win of the level makes it last longer, after ${STAYS} it stays.` : `<b>${a.name}</b><br>${a.text}${a.level ? `<br>Level ${a.level}: ${a.hint}` : ''}`;
}
async function share(canvas, link) {   // to any app the phone knows, or as a file where that does not work
  const blob = await new Promise(r => canvas.toBlob(r)), file = new File([blob], 'pwned.png', { type: 'image/png' });
  if (navigator.canShare?.({ files: [file] })) return navigator.share({ files: [file], ...(link && { text: link }) }).catch(() => {});   // the player changed their mind
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = file.name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

// ---------- Ending ----------
function ending() {
  if (progress().level > E.WORLD.last) return worldEnding();
  if (progress().level > E.SERVER.last) return officeEnding();
  const p = progress(), ranks = [...new Set(p.cards)].map(id => [id, levelOf(p.cards, id)]).sort((a, b) => b[1] - a[1]), top = ranks[0];
  audio.compose(hash(save.game.seed, FINAL, 9), false, 3); audio.setHeat(0); audio.play('ending');
  const stats = [['Levels cleared', num(p.level - 1)], ['Points', num(p.score)], ['Crashes', num(p.allCrashes)], ['Favourite card', top ? `${card(top[0]).name}, rank ${top[1]}` : 'None'], ['Achievements', `${earned(AWARDS, save.awards)} of ${AWARDS.length}`], ['Secrets', `${earned(HIDDEN, save.awards)} of ${HIDDEN.length}`]];
  const lines = ['One carrier, ten hops, root on the whole box. All their base are belong to us! And listen to that printer.', 'The admin still sits in front of the screen. Our AGI told them that everything is fine. LOL.', 'GG, h4x0r. You did most of it. There are more boxes out there. Stay logged in if you like.'];
  screen(`<canvas class="scene" role="img" aria-label="The office at night. The monitor says: This PC has been pwned. The printer prints the same message again and again."></canvas><h2>Pwned!</h2><div class="talk"></div><div class="bar"><button data-do="printer">Mute printer</button><button class="go" data-do="on">Next</button></div>`, { on: () => lines[++said] ? talk(said) : report(), printer: () => { loud = !loud; $('over').querySelector('[data-do=printer]').textContent = loud ? 'Mute printer' : 'Printer on'; } });
  playScene($('over').querySelector('.scene'), opts.motion === 0, (text, n) => { if (loud) audio.play('needles', { text, n }); });
  let said = 0, loud = true;
  const talk = n => {   // the picture goes on while Atto talks
    $('over').querySelector('.talk').innerHTML = note(lines[n]);
    audio.play('talk', { size: lines[n].length });
  };
  const report = () => screen(`<h2>Final report</h2><dl>${stats.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl><div class="bar"><button class="go" data-do="go">Keep playing</button></div>`, {
    go: () => { save.game.log.findLast(e => 'win' in e).end = 1; store(save); next(); },
  });
  talk(0);
}

// Act three is over: the globe, and all regions fall once more in the order they were taken.
function worldEnding() {
  let said = 0;
  const lines = ['30 regions, one botnet. The WOPR says it was a strange game. We say GG.', 'And somewhere out there, one person still has a backup on a floppy disk. Respect.', 'All your planet are belong to us! You can infiltrate every region again, as often as you like.'];
  audio.compose(hash(save.game.seed, E.WORLD.last, 9), false, 3); audio.setHeat(0); audio.play('ending');
  screen(`<canvas class="scene" role="img" aria-label="The globe turns. One region after the other lights up in green. Then it says: Hello, world!"></canvas><h2>World domination!</h2><div class="talk"></div><div class="bar"><button class="go" data-do="on">Next</button></div>`, {
    on: () => { if (lines[++said]) return talk(); save.game.log.findLast(e => 'win' in e).end = 1; store(save); next(); },
  });
  playWorld($('over').querySelector('.scene'), opts.motion === 0, conquered(save.game.log).slice(0, REGIONS.length));
  const talk = () => { $('over').querySelector('.talk').innerHTML = note(lines[said]); audio.play('talk', { size: lines[said].length }); };
  talk();
}

// Act two is over: every PC and every printer in the office at once.
function officeEnding() {
  let loud = true, said = 0;
  const lines = ['The server is ours. And look who has a network drive on it: everybody.', '50 PCs, 50 printers, one message. That was the last paper in the building.', 'The BOFH has handed in the keys. Our AGI runs the place now. GG, h4x0r!'];
  audio.compose(hash(save.game.seed, E.SERVER.last, 9), false, 3); audio.setHeat(0); audio.play('ending');
  screen(`<canvas class="scene" role="img" aria-label="An open-plan office at night. All 50 PCs say: You have been pwned. All 50 printers print it."></canvas><h2>The whole office!</h2><div class="talk"></div><div class="bar"><button data-do="printer">Mute printers</button><button class="go" data-do="on">Next</button></div>`, {
    on: () => { if (lines[++said]) return talk(); save.game.log.findLast(e => 'win' in e).end = 1; store(save); next(); },
    printer: () => { loud = !loud; $('over').querySelector('[data-do=printer]').textContent = loud ? 'Mute printers' : 'Printers on'; },
  });
  playHall($('over').querySelector('.scene'), opts.motion === 0, (text, n) => { if (loud) audio.play('needles', { text, n }); });
  const talk = () => { $('over').querySelector('.talk').innerHTML = note(lines[said]); audio.play('talk', { size: lines[said].length }); };
  talk();
}

// ---------- Music ----------
function player() {   // name of the track, whether it plays, and the list of all tracks
  const list = audio.tracks;
  $('track').textContent = list.find(t => t.on)?.name || 'Music';
  $('tracks').innerHTML = list.map(({ name, on, hidden, last }, n) => `<div class="${hidden ? 'hidden' : ''}"><button data-pick="${n}" aria-pressed="${on}">${name}</button><button data-hide="${n}" aria-pressed="${hidden}" aria-label="Never play ${name}" ${last ? 'disabled' : ''}>${pic(signs[hidden ? 'unseen' : 'seen'])}</button></div>`).join('');
  $('sound').innerHTML = pic(signs[opts.music ? 'on' : 'off']); $('sound').setAttribute('aria-pressed', opts.music);
  $('note').firstElementChild.src = url(signs[opts.music ? 'on' : 'off']); $('note').classList.toggle('on', opts.music);
}
// ---------- Settings ----------
const dye = () => { const { colour } = lookOf(opts); document.documentElement.style.filter = colour < 100 ? `saturate(${colour}%)` : ''; };   // on the root: anywhere else a filter would move what is position: fixed
dye();
function lookRows() {   // margin and color with two rows of tiles, in the settings and before the first level
  const { margin, colour } = lookOf(opts);
  return `<label for="colour">Color</label><input id="colour" type="range" min="20" max="100" step="5" value="${colour}" aria-label="Color: less is easier on the eye"><output class="clock" id="tint" for="colour">${colour}%</output><label for="margin">Margin</label><input id="margin" type="range" min="0" max="100" step="5" value="${margin}" aria-label="Margin: space between the tiles"><output class="clock" id="space" for="margin">${margin}%</output><div class="sample" aria-hidden="true">${[0, 1, 2, 3, 4, 0, 1, 2, 3, 4, 1, 0, 2, 4, 3, 1].map(t => `<i>${pic(tiles[t])}</i>`).join('')}</div>`;
}
function wireLook() {
  const fit = () => $('over').querySelector('.sample').style.setProperty('--snug', 1 - lookOf(opts).margin / 400);   // the same size as on the board, see snug in view.js
  const set = change => { opts.look = { ...lookOf(opts), ...change }; storeOpts(save); };
  $('margin').addEventListener('input', e => { set({ margin: +e.target.value }); $('space').textContent = `${e.target.value}%`; fit(); });
  $('colour').addEventListener('input', e => { set({ colour: +e.target.value }); $('tint').textContent = `${e.target.value}%`; dye(); });
  fit();
}
// Story or arcade mode, and each of the GIMMICKS in log.js. Like tired defense it belongs to the game and is in the log. A level without a move starts in the new mode at once, any other stays as it is.
function setRule(key, on) {
  const { log, seed } = save.game;
  if (key in (log.at(-1) || {})) log.pop();
  log.push({ [key]: on });
  if (save.game.run && untouched(save.game.run)) save.game.run = begin(seed, log);
  store(save);
}
const MODE = ['Arcade is the full game: heat, strong bosses and new trouble all the way.', 'Story is much easier: half the heat, weak bosses, and nothing that blocks your tiles.'];
function chooseLook(done) {   // once, in front of the first board
  const main = inMain() && !save.game.log.some(e => 'story' in e);
  screen(`<div class="frame">${main ? `<h2>How do you want to play?</h2><div class="grid">${['Arcade', 'Story'].map((name, k) => `<button data-do="play" data-id="${k}" aria-pressed="${!k}">${name}</button>`).join('')}</div><p id="mode" role="status">${MODE[0]}</p>` : ''}<h2>How do you like your tiles?</h2><div class="options">${lookRows()}</div><p>You can change this at any time: Menu, Settings.</p><div class="bar"><button class="go" data-do="go">Looks good</button></div></div>`, {
    play: id => { for (const b of $('over').querySelectorAll('[data-do=play]')) b.setAttribute('aria-pressed', b.dataset.id === id); $('mode').textContent = MODE[id]; },
    go: () => { opts.look = lookOf(opts); storeOpts(save); if (main) setRule('story', +$('over').querySelector('[data-do=play][aria-pressed=true]').dataset.id); done(); } }, 'brief');
  wireLook();
}
// Tired defense, in the settings and once after a crash. It belongs to the game and not to the device, so it is in the log.
const tiredRow = () => `<label for="tired">Tired defense</label><input id="tired" type="range" min="0" max="${MAX_TIRED}" step="1" value="${progress().tired}" aria-label="Tired defense: less heat with every new try of a level"><output class="clock" id="relief" for="tired"></output><span class="wide">Every new try of a level heats up that much less. Bosses, too.</span>`;
function wireTired() {
  const show = () => { const { tired } = progress(); $('relief').textContent = tired ? `${tired}%` : 'Off'; };
  $('tired').addEventListener('input', e => {
    const { log } = save.game;
    if (log.length && 'tired' in log.at(-1)) log.pop();
    log.push({ tired: +e.target.value }); store(save); show();
  });
  show();
}
const storyRow = () => '<label for="story">Story mode</label><span>Much easier</span><button id="story" data-do="story" aria-label="Story mode"></button><span class="wide" id="calmer"></span>';
function showStory() {
  const { story } = derive(save.game.log), { run } = save.game;
  $('story').setAttribute('aria-pressed', !!story); $('story').textContent = story ? 'On' : 'Off';
  $('calmer').textContent = `Half the heat, weak bosses, and no padlocks, scanners or anything else that blocks your tiles.${run && !untouched(run) && !!run.story !== !!story ? ' Starts with the next board.' : ' Off is arcade mode, the full game.'}`;
}
// What not everybody likes and nobody needs: each can be left out, see GIMMICKS in log.js.
const EXTRAS = { minis: ['Mini-games', 'Off: a normal level instead'], dark: ['Power cuts', 'You only see part of the board'], below: ['From below', 'New tiles that rise'] };
const extraRows = () => `${GIMMICKS.toReversed().map(id => `<label for="${id}">${EXTRAS[id][0]}</label><span>${EXTRAS[id][1]}</span><button id="${id}" data-do="gimmick" data-id="${id}" aria-label="${EXTRAS[id][0]}"></button>`).join('')}<span class="wide" id="without"></span>`;
function showExtras() {
  const off = offIn(save.game.log), { run } = save.game, stays = run && !untouched(run) && GIMMICKS.some(k => off.includes(k) !== !!run.off?.includes(k));
  for (const id of GIMMICKS) { $(id).setAttribute('aria-pressed', !off.includes(id)); $(id).textContent = off.includes(id) ? 'Off' : 'On'; }
  $('without').textContent = `Points and rewards stay the same without them.${stays ? ' Starts with the next board.' : ''}`;
}
const GROUPS = ['Sound', 'Display', 'Game', 'Time', 'Extras'];
function settings() {   // all groups lie on the same spot and one is visible, so the page keeps its height
  let taps = 0;   // nine on the version turn god mode on, or off again
  if (roll.fast) { roll.fast = false; opts.tempo = roll.tempo; }   // a playback at double speed is no setting
  const row = (id, name, what) => `<label for="${what ? id : `${id}Vol`}">${name}</label>${what ? `<span>${what}</span>` : `<input id="${id}Vol" type="range" min="0" max="100" step="5" value="${opts[`${id}Vol`]}" aria-label="${name}, volume">`}<button id="${id}" data-do="flip" data-id="${id}" aria-label="${name}"></button>`;
  const show = id => { $(id).setAttribute('aria-pressed', opts[id]); $(id).textContent = opts[id] ? 'On' : 'Off'; if (id === 'music') player(); };
  const main = !DAILY && !BOOK && !CHALLENGE, ids = ['music', 'sfx', 'messages', 'slow', ...(canBuzz ? ['vibrate'] : []), ...(main ? ['asks'] : [])];
  const group = (k, html) => `<div class="options" data-group="${k}">${html}</div>`, turn = k => { for (const b of $('over').querySelectorAll('[data-do=group]')) b.setAttribute('aria-pressed', b.dataset.id === String(k)); for (const g of $('over').querySelectorAll('[data-group]')) g.classList.toggle('off', g.dataset.group !== String(k)); };
  screen(`<h2>Settings</h2><div class="amounts tabs">${GROUPS.slice(0, main ? 5 : 4).map((name, k) => `<button data-do="group" data-id="${k}">${name}</button>`).join('')}</div><div class="groups">
    ${group(0, `${row('music', 'Music')}${row('sfx', 'Effects')}${canBuzz ? row('vibrate', 'Vibration', 'On hits and crashes') : ''}`)}
    ${group(1, `<label for="tempo">Speed</label><input id="tempo" type="range" min="25" max="200" step="5" value="${opts.tempo}" aria-label="Speed of the animations"><output class="clock" id="speed" for="tempo">${opts.tempo}%</output><label for="motion">Motion</label><input id="motion" type="range" min="0" max="100" step="10" value="${opts.motion}" aria-label="Motion: shaking, sparks and shock waves"><output class="clock" id="much" for="motion">${opts.motion}%</output>${lookRows()}${row('slow', 'Slow motion', 'When a zip bomb unpacks')}`)}
    ${group(2, `${main ? storyRow() + tiredRow() : ''}${main ? row('asks', 'After a win', 'Ask: Score Maxxing or go on') : ''}${row('messages', 'Messages', 'What a move did, on the board')}`)}
    ${group(3, `<label for="alarm">Screen time</label><input id="alarm" type="range" min="0" max="120" step="5" value="${opts.alarm}" aria-label="Screen time: minutes without a break until a reminder"><output class="clock" id="after" for="alarm"></output><label for="rest">Break</label><input id="rest" type="range" min="5" max="120" step="5" value="${opts.rest}" aria-label="Break: minutes away until the screen time starts over"><output class="clock" id="off" for="rest"></output><span class="wide">A reminder after that much screen time. A break that long starts it over, a shorter one only stops the clock.</span>`)}${main ? group(4, extraRows()) : ''}</div>${main ? `<h3><button class="version" data-do="version">Pwned V${VERSION}</button></h3>
    <div class="grid three"><button data-do="code">Save code</button>${entry(save.game.log.length || S(), 'reset', 'New game')}<button data-do="news">What's new</button>${entry(install, 'install', 'Install app')}</div>` : ''}<div class="bar"><button data-do="back">Back</button></div>`, {
    back: title, group: turn, code: saveCode, reset: askReset, news: () => whatsNew(NEWS, settings), story: () => { setRule('story', +!derive(save.game.log).story); showStory(); }, gimmick: id => { setRule(id, +offIn(save.game.log).includes(id)); showExtras(); },
    version: () => { if (++taps === 9) { if (GOD) return goTo(''); store(save); branch(); goTo('god'); } },
    install: () => { install.prompt(); install = null; settings(); },
    flip: id => { opts[id] = !opts[id]; audio.apply(); storeOpts(save); show(id); if (id === 'vibrate') buzz(opts, 30); },
  });
  turn(0); ids.forEach(show); wireLook(); if (main) { wireTired(); showStory(); showExtras(); }
  $('tempo').addEventListener('input', e => { roll.tempo = opts.tempo = +e.target.value; $('speed').textContent = `${opts.tempo}%`; if (S()) hud(S()); storeOpts(save); });
  $('motion').addEventListener('input', e => { opts.motion = +e.target.value; $('much').textContent = `${opts.motion}%`; storeOpts(save); });
  const alarm = () => { $('after').textContent = opts.alarm ? `${opts.alarm} min` : 'Off'; $('off').textContent = `${opts.rest} min`; $('rest').disabled = !opts.alarm; };
  $('rest').addEventListener('input', e => { opts.rest = +e.target.value; storeOpts(save); alarm(); });
  $('alarm').addEventListener('input', e => { opts.alarm = +e.target.value; storeOpts(save); alarm(); }); alarm();
  for (const id of ['music', 'sfx']) {
    const el = $(`${id}Vol`);
    el.addEventListener('input', () => {   // moving a slider also turns its sound on
      opts[el.id] = +el.value; opts[id] = true;
      audio.start(); audio.apply(); show(id);
    });
    el.addEventListener('change', () => { storeOpts(save); if (id === 'sfx') audio.play('made'); });
  }
}

// Levels a new game may start from: 1 and the level after every save point reached so far.
const starts = () => Array.from({ length: Math.floor((save.best.level - 1) / SAVE_POINT) + 1 }, (_, i) => i * SAVE_POINT + 1);
// The other ways to play, as far as the main game has opened them: [hash, name, what it is, picture].
function modes() {
  const { level } = progress();
  return [
    level >= DAILY_FROM && ['daily', 'Daily level', 'The same board for everybody, one try.', modeArt.daily],
    level > SECTOR && ['endless', MODES.endless.name, 'It gets hotter until the crash.', modeArt.endless],
    level > SECTOR && ['timed', MODES.timed.name, 'As many points as you can in three minutes.', modeArt.timed],
    level > SECTOR && ['free', MODES.free.name, 'No heat, no end, timed orders.', modeArt.free],
    ...Object.entries({ bonus: 'Connect the power with the lamp.', defrag: 'Line up each file in order.', scan: 'Open all good sectors.', chain: 'The same symbol, or one higher or lower.' }).map(([k, text]) => mainBest().level >= E.FROM[k] && [k, MINI_NAME[k], text, minis[k]]),
    level > SECTOR && SERVER && ['duel', MODES.duel.name, MODES.duel.text, modeArt.duel],
    Math.max(level, save.best.level) >= E.FROM.puzzle && [GOD ? 'god-puzzles' : 'puzzles', 'Puzzle book', 'Clear the board with a few swaps.', modeArt.puzzles],
  ].filter(Boolean);
}
function modeMenu() {
  const { log } = save.game, r = [save.game.replay, save.game.parked].find(q => q?.run && !q.max), item = ([id, name, text, art], does = 'take', on = underway(id)) => `<button data-do="${does}" data-id="${id}">${pic(art)}<b>${name}</b>${on ? '<i>Running</i>' : ''}<span>${text}</span></button>`;
  const lucky = modes().map(([id]) => id).filter(id => !['daily', 'duel'].includes(id));   // the daily level has only one try, and a duel needs somebody else
  screen(`<h2>Game modes</h2><div class="modes">${lucky.length ? item(['', 'Surprise me', 'Any game, any settings.', modeArt.dice], 'surprise', false) : ''}${wins(log) ? item(['', 'Random replay', r ? `Level ${r.level} waits where you left it.` : 'Any level you have won, once more.', modeArt.again], 'again', !!r) : ''}${modes().map(q => item(q)).join('')}</div><div class="bar"><button data-do="back">Back</button></div>`, {
    take: id => goTo(id), back: title,
    surprise: () => { const free = lucky.filter(id => !underway(id)); goTo(any(free.length ? free : lucky), 'surprise'); },   // a game that still runs is never thrown away
    again: () => !r ? offerReplay(anyWon(), modeMenu) : r === save.game.replay ? title() : leaving(() => { unpark(save.game); store(save); banner(); title(); }, modeMenu),
  });
}
const LOOP_TEXT = `Zip bomb: match it, and the falling tiles fit together ${E.LOOP} times.`;
const loopHelp = () => ({ text: `A chain of ${E.LOOP_CHAIN}! ${LOOP_TEXT}`, look: loops });
// What Atto told about the level on the screen, to hear it again from the menu.
function levelHelp(s) {
  const hello = isEntry(s.level) && theme(areaOf(s.level)).hello;
  return [...(hello ? [{ text: hello }] : []), ...tour(s), ...(s.raid && s.level !== E.FROM.raid ? [{ text: RAID_TEXT }] : []), ...Object.values(E.NEW).filter(t => s.grid.some(c => c?.t === t)).map(meet), ...(s.grid.some(c => c?.s === 'loop') ? [loopHelp()] : [])];
}
const askReset = () => screen(`<h2>Format C:?</h2><p>You lose your level, cards and points. Your best score and achievements stay.</p>${starts().length > 1 ? `<p><label for="start">Start at level</label> <select id="start">${starts().map(n => `<option>${n}</option>`).join('')}</select></p><p>From a later start you get a typical set of cards, and coins for the workshop.</p>` : ''}<div class="bar"><button data-do="back">Back</button><button class="quiet" data-do="yes">Delete</button></div>`, { back: settings, yes: () => { const game = fresh(); const kept = save.game.log.filter((e, i, log) => ['story', ...GIMMICKS].some(k => k in e && i === log.findLastIndex(q => k in q))), given = history(+($('start')?.value || 1), true, game.seed); save.game = { ...game, log: given.length ? [{ start: given.length }, ...given, ...kept] : kept }; store(save); banner(); next(); } });
function askRestart() {
  const dead = !!KINDS[node(progress())?.kind]?.dead, { k } = position(save.game.seed, save.game.log);
  screen(`<h2>Restart level?</h2><p>A new board. It costs ${dead ? 'no' : 'one'} backup.</p><div class="bar"><button data-do="back">Back</button><button class="quiet" data-do="yes">Restart level ${label(S().level, node(progress()))}</button></div>`, { back: title, yes: () => {
    filed(); record(save.game, S()); save.game.run = null; save.game.log.push(...(dead ? [{ crash: 1, back: 1 }, { node: k }] : [{ crash: 1 }])); store(save);
    progress().backups <= 0 ? outOfBackups() : startLevel();
  } });
}
// The start page: a page of a game like all others, see base(), with what only the main game has above the keys, as far as does has something for it.
const ABOUT = { stats: () => statistics(title) };   // of the main game
function menu(head, text, keys, side, does) {   // side: the button at the bottom left. The start page has none, everything else leads back to it, and Continue is the way on
  screen(`<p class="logo">Pwned</p><img class="big" src="${url(intruder)}" alt="Somebody in a black hoodie behind a laptop">${head && `<h2>${head}</h2>`}
    ${text}${base(does, keys)}
    <div class="bar">${side}<button class="go" data-do="go">${going()}</button></div>`, { help: () => help(title), settings, ...does });
}
function title() {
  if (DAILY) return save.game.result ? dailyResult() : dailyTitle();
  if (BOOK) return bookTitle();
  if (TAPE) return tapeTitle();
  if (MINI) return miniTitle();
  if (CHALLENGE) return save.game.result ? challengeResult() : challengeTitle();
  if (save.game.replay) return replayMenu();
  const p = progress(), begun = save.game.log.length || S();
  const s = S(), keys = {
    explain: s && key(!E.bonus(s) || levelHelp(s).length, 'explain', E.bonus(s) ? 'Level help' : 'Level card', signs.explain),
    restart: s && key(s.moves && !E.bonus(s), 'restart', 'Restart level', signs.restart),
    share: s && key(1, 'link', 'Share level', signs.share),
    modes: key(modes().length, 'modes', 'Game modes', signs.modes),
  };
  menu(begun ? `Level ${p.level}` : '', begun ? `<p>${sectorName(areaOf(p.level))} · ${p.backups} ${p.backups === 1 ? 'backup' : 'backups'} left</p>` : '<p>Get in from outside and take over the PC.</p>', keys, '', {
    ...ABOUT, go: resume, restart: askRestart, explain: aboutLevel, link: sendLevel, modes: modeMenu });
}
function aboutLevel() {
  const s = S(), tips = () => { close(); guide.show(s, levelHelp(s), () => { rest(); $('board').focus({ preventScroll: true }); }); };
  E.bonus(s) ? tips() : showCard(s, levelCard(s), '<button data-do="back">Back</button>', { back: title, tips }, levelHelp(s).length ? corner('tips', 'Help', signs.ask) : '');
}
function saveCode() {
  screen(`<h2>Save code</h2><p>Moves your game to another device.</p>
    <textarea id="code" readonly aria-label="Your save code"></textarea><button data-do="copy">Copy code</button>
    <p id="result" role="status">Pasting a code replaces this game.</p>
    <textarea id="paste" aria-label="Paste a save code" spellcheck="false"></textarea><button data-do="load">Load code</button><div class="bar"><button data-do="back">Back</button></div>`, {
    back: settings,
    copy,
    load: () => {
      const got = fromCode($('paste').value);
      if (!got) { $('result').textContent = 'That is not a valid save code. Your game is unchanged.'; return; }
      const awards = [...new Set([...save.awards, ...got.awards])];   // achievements only ever add up
      Object.assign(save, got, { awards }); store(save); banner(); show(earn()); next();
    },
  });
  $('code').value = toCode(save);
}
// The versions since the one the player saw last. opts.seen is missing until the first list was open.
const unread = () => { const at = NEWS.findIndex(([v]) => v === opts.seen); return at < 0 ? NEWS : NEWS.slice(0, at); };
function whatsNew(list, back = title) {
  opts.seen = VERSION; storeOpts(save);
  screen(`<h2>What's new</h2><ul class="records">${list.map(([v, text]) => `<li><span><b>V${v}</b>${text}</span></li>`).join('')}</ul><div class="bar"><button data-do="back">Back</button></div>`, { back });
}
function help(back) {
  const { level } = progress(), soon = upcoming(level);
  const li = (img, text) => `<li>${pic(img)}<span>${text}</span></li>`;
  screen(`<h2>How to play</h2><ul>
    ${li(tiles[E.DISK], 'Swap neighbours to line up three. Reach all goals.')}
    ${level < E.FROM.heat ? '' : li(tiles[E.FAN], 'Moves add heat, fans cool 3° each. A swap that lines up fans adds no heat. At 100° somebody pulls the plug.')}
   
    ${level < E.FROM.tools ? '' : li(tiles[E.BAT], 'Batteries charge energy. Tools cost energy, not moves.')}
    ${level < E.FROM.special ? '' : li(tiles[E.MAGNET], '4 in a row clears a line, L or T clears 3×3, 5 takes one kind. Two specials: stronger.')}
    ${level < E.FROM.virus ? '' : li(tiles[E.SCANNER], `Match next to a scanner to delete it. Every ${E.SLOW} moves (after level ${E.CALM_SCANNER}: every move) the marked tile becomes one.`)}
    ${level < E.FROM.sector ? '' : li(sector[0], 'Firewall: match on top of the bricks to break them.')}
    ${Object.keys(E.NEW).filter(k => level >= E.FROM[k]).map(k => li(tiles[E.NEW[k]], TILE[E.NEW[k]])).join('')}
    ${level < GIFT_FROM ? '' : li(unknown, '0days: in some levels a tile flickers at the start. Make a match of your own right there for a badge. Every time you win the level, the flicker lasts longer.')}
    ${level < E.FROM.workshop ? '' : li(stages.pc, 'Workshop: your coins buy parts that make you stronger for good.')}
    ${level < REWIND_FROM ? '' : li(toolArt.rewind, REWIND.text)}
    ${progress().found ? li(cartridge, 'Trainer module (attic, mystery nodes): one cheat for one level. Not a clean win.') : ''}
    ${progress().built.includes(SWITCH.id) ? li(stages.ai, HELPER.ai.text) : ''}
    ${progress().built.includes(AI.id) ? li(toolArt.mind, `AGI: mine ${FULL} coins in a level to charge it. A program counts as one move.`) : ''}
    ${level < E.FROM.lock ? '' : li(tiles[E.TAPE], 'Grey tiles are locked. A match opens them.')}
    ${level < E.FROM.raid ? '' : li(tiles[E.DISK], RAID_TEXT)}
    ${level < E.FROM.side ? '' : li(tiles[E.JOY], 'New tiles can come from any side, or from behind.')}
    ${level < E.FROM.flip ? '' : li(tiles[E.FAN], `In some levels gravity turns every ${E.FLIP} moves.`)}
    ${level < E.FROM.cable ? '' : li(tiles[E.TERM], `SCSI cable: each tile cleared on it adds ${E.LINK_HEAT}°. Blast a terminator off to stop that.`)}
    ${level < E.FROM.hot ? '' : li(tiles[E.BAT], 'Burning tiles add 1° each to every move until you clear them.')}
    ${level < E.FROM.special ? '' : li(swaps, `Build a chain of ${E.LOOP_CHAIN} with a match for a zip bomb. What blasts and other effects set off does not count. ${LOOP_TEXT}`)}
    ${level < E.FROM.mail ? '' : li(tiles[E.LOG], `Log files: drop them into the trash (${E.LOG_COOL}° cooler). One copies itself every ${E.COPY} moves.`)}
    ${level < E.FROM.trial ? '' : li(tiles[E.CD], `Driver CD: swap it, then matches leave read heads for ${E.TRIAL} moves.`)}
    ${level < E.FROM.popup ? '' : li(popup, `Warnings: you cannot swap the tiles below. Clear next to one to close it. As long as one is open, another one opens every ${E.POPUP} moves, up to ${E.MAX_POPUPS}.`)}
    ${level < E.FROM.isdn ? '' : li(rules.isdn, `Duplex: ${E.CHANNEL}+ tiles left and right in one move: -${E.BUNDLE_COOL}°, +${E.BUNDLE_ENERGY} energy. The green lamps at the top count along for each half.`)}
    ${level < E.FROM.twin ? '' : li(lockedArt[E.CHIP][1], 'Two padlocks: this tile needs two matches.')}
    ${level < E.FROM.pipe ? '' : li(rules.pipe, `Vents: open all ${E.PIPE} slats to lose ${E.PIPE_COOL}°.`)}
    ${level < E.FROM.finale ? '' : li(bossArt(7), `The admin has ${E.FINALE.length} parts.`)}
    ${level < E.FROM.dark ? '' : li(rules.dark, 'Power cut: you only see what is close to your last moves. Tap a tile to look around there.')}
    ${level < E.FROM.bay ? '' : li(rules.bay, `Hot swap: every ${E.BAY} moves the marked row is replaced.`)}
    ${level < E.FROM.quant ? '' : li(tiles[E.QUBIT], 'Quantum computer: its blocks stand in the way and nothing breaks them. But a line can jump over one.')}
    ${level < E.FROM.bonus ? '' : li(minis.bonus, 'Solder: connect the power below to the lamp. Win: a tool charge.')}
    ${level < E.FROM.puzzle ? '' : li(swaps, 'Puzzle: clear every tile with few swaps. Win: a card.')}
    ${level < E.FROM.defrag ? '' : li(minis.defrag, 'Defrag: line up each file in order. Win: a card.')}
    ${level < E.FROM.scan ? '' : li(minis.scan, 'Sector scan: open all good ones. Numbers count bad neighbours.')}
    ${level < E.FROM.chain ? '' : li(minis.chain, 'Daisy Chain: the next card needs the same symbol, or a number exactly one higher or lower.')}
    ${level <= E.FROM.cards ? '' : li(tiles[E.CHIP], `A card every second level up to 100, a slot per boss (max ${MAX_SLOTS}). Gold frame: active combo.`)}
    ${level < FORK_FROM ? '' : li(nodeArt.hot, 'Map: the long way brings more points and coins, a shortcut saves time. Dead ends hold something special, and a crash there costs no backup.')}
    ${level < E.FROM.heat ? '' : li(tiles[E.DISK], `A crash costs a backup. Save point and refill every ${SAVE_POINT} levels${level < E.WORLD.first ? '' : ', in the world after every region'}.`)}
    </ul>${soon ? `<p>${soon[0]} unlock${soon[0].endsWith('s') ? '' : 's'} at level ${soon[1]}.</p>` : ''}<p>Keyboard: arrows and space, 1 to ${toolsOf(S() || { level, built: progress().built, cards: progress().cards }).length} for tools, M for the map, Escape to go back.</p><div class="bar"><button data-do="back">Back</button></div>`, { back });
}
// A tap only marks a card. Confirm installs it, so a quick tap meant for the board changes nothing.
function select(head, cards, more, done, back = choose, also) {
  let marked;
  const mark = id => {
    marked = id === marked ? undefined : id;   // a second tap takes it back
    for (const b of $('over').querySelectorAll('.cards button')) b.setAttribute('aria-pressed', b.dataset.id === marked);
    $('confirm').disabled = marked === undefined;
    audio.play('select');
    also?.chosen?.(marked);
  };
  screen(`${head}<div class="cards">${cards}</div><div class="bar"><button id="confirm" class="go" data-do="ok" disabled>Confirm</button>${more}</div>`, { ...also, take: mark, back, shop: () => workshop(back), ok: () => done(marked) });
}
// ---------- Workshop ----------
// Parts are finished as soon as they have all their code, nobody has to buy them. Only a choice asks. then: what comes after, done: parts finished just now.
function finishParts(then, done = []) {
  const { log } = save.game, all = [...done, ...assemble(log)], p = progress(), go = filled(p) ? () => pickPart(then) : then;
  if (S()) S().built = running(p);   // works at once in the running level
  store(save); show(earn(), 900); if (S()) hud(S());
  all.length ? finished(all, go) : go();
}
const effect = (q, own) => (q.solder ? 'Solder iron: ' : '') + q.text(own);
const ladder = own => `<ol class="stages">${STAGES.filter(q => !(q[0].act > progress().level) || own.includes(q[0].id)).map((q, i) => { const mine = q.find(v => own.includes(v.id)), it = mine || q[0]; return `<li class="${mine ? 'done' : i === own.length && !save.game.replay ? 'next' : ''}">${pic(stages[it.id])}${it.name}</li>`; }).join('')}</ol>`;
// What was finished and what it does from now on. Several at once only when much code was waiting, as in older saves.
function finished(ids, then) {
  const own = progress().built, last = part(ids.at(-1)), others = ids.slice(0, -1).map(id => part(id).name);
  screen(`<h2>${last.name} bought!</h2><div class="ready">${pic(stages[last.id])}</div><p>${others.length ? `Your coins paid for more than one part: ${others.join(', ')} and ${last.name}.` : last.from}</p>
    <div class="now"><b>From now on</b>${(others.length ? ids.map(part).filter(q => !q.solder || q.id === ids.findLast(id => part(id).solder)) : [last]).map(q => `<span>${effect(q, own)}</span>`).join('')}</div>${ladder(own)}
    <div class="bar"><button class="go" data-do="go">Continue</button></div>`, { go: then });
  audio.play('build', { n: own.length - 1 }); buzz(opts, [40, 60, 80]);
}
function pickPart(then) {
  const { built: own, level } = progress(), list = nextStage(own, level);
  select(`<h2>Your next part</h2>${ladder(own)}<p>You have the ${list[0].cost} coins. Which one do you buy? You cannot change it later.</p>`, list.map(q => `<button data-do="take" data-id="${q.id}">${pic(stages[q.id])}<b>${q.name}</b><span>${q.from}</span><em>${effect(q, own)}</em></button>`).join(''), '', id => { save.game.log.push({ build: id }); finishParts(then, [id]); });
}
const rankOf = (cards, id) => `rank ${levelOf(cards, id)}${topped(cards, id) ? ', max' : ''}`;
// Every slot with what is in it. A tap tells more, see detail(). short: with a few words on what each card does.
const rackOf = (p, have, short) => `<ol class="rack">${Array.from({ length: Math.max(p.slots, have.length) }, (_, i) => have[i] ? `<li><button data-do="card" data-id="${have[i]}" aria-pressed="false">${pic(cardArt[have[i]])}<span>${card(have[i]).name}, ${rankOf(p.cards, have[i])}</span>${short ? `<small>${card(have[i]).short}</small>` : ''}</button></li>` : '<li class="free"><span>Free</span></li>').join('')}</ol>`;
const markSlot = id => { for (const b of $('over').querySelectorAll('.rack button')) b.setAttribute('aria-pressed', b.dataset.id === id); };
// The workshop: the cards and the parts, to look at. Coins buy the parts on their own, ranks only come with a card that is picked. Below them the NFTs. back: what happens on leaving.
function workshop(back) {
  const { log } = save.game, open = trades();
  if (open && !derive(log).built.length) log.push({ build: STAGES[0][0].id });   // opened from the menu before Atto explained it
  if (open && filled(derive(log))) return finishParts(() => workshop(back));
  const p = progress(), idle = save.game.replay?.rig && p.level < SWEEP ? minds(derive(log).built) : [], own = [...built(p), ...idle], stage = open && nextStage(p.built, p.level), solder = own.findLast(id => part(id).solder), have = [...new Set(p.cards)];
  store(save);
  const detail = id => {
    const c = comboOf(id, p.cards), auto = id === 'fan' && inMain() && !save.game.replay && E.hasAuto(p.level, p.cards);
    markSlot(id);
    $('over').querySelector('.about').innerHTML = `<b>${card(id).name}, ${rankOf(p.cards, id)}:</b> ${cardText(id, levelOf(p.cards, id))}${c ? c.on ? ` <em>${c.name} with ${card(c.partner).name}: ${c.text}</em>` : ` <em class="off">Pairs with ${card(c.partner).name}.</em>` : ''}${auto ? ` <em>Thermostat: ${AUTO_TEXT}</em><button data-do="auto" aria-pressed="${!!p.auto}">Thermostat: ${p.auto ? 'on' : 'off'}</button>` : ''}`;
  };
  screen(`<div class="head">${corner('about', 'Help', signs.ask)}</div><h2>${stock().name}</h2>${save.game.replay ? `<p>${save.game.replay.rig ? 'What you own today.' : 'As it was back then.'}</p>` : ''}
    <section class="room"><h3>Cards<small>${have.length} of ${p.slots} slots used</small></h3>${rackOf(p, have, true)}${have.length ? '<p class="about" role="status">Tap a card to see what it does.</p>' : ''}</section>${own.length ? `<section class="room"><h3>Parts${open ? `<small>${pic(coin)}${num(p.code)}</small>` : ''}</h3>${stage ? `<div class="shop">${pic(stages[stage[0].id])}<span>Next: ${stage.map(q => q.name).join(' or ')}, ${num(p.code)} of ${stage[0].cost}</span><i class="life"><i style="width:${Math.min(1, p.code / stage[0].cost) * 100}%"></i></i></div>` : ''}${ladder(own)}
    <ul class="parts">${own.filter(id => !part(id).solder || id === solder).map(id => `<li>${pic(stages[id])}<span><b>${part(id).name}</b><br>${idle.includes(id) ? `Only from level ${SWEEP} on. Before that there are no coins to charge it.` : effect(part(id), own)}</span></li>`).join('')}</ul></section>` : ''}${open ? gallery(p) : ''}
    <div id="about" popover>${open ? `<p>${stage ? `Coins buy the next part on their own.${stage.length > 1 ? ' You will pick one of the two.' : ''}` : 'You own every part there is.'}</p>` : ''}<p>A card comes every second level up to 100. The same card again ranks it up.</p>${p.slots < MAX_SLOTS ? `<p>Boss ${sectorOf(p.level) * SECTOR} adds one more slot.</p>` : ''}<button popovertarget="about" popovertargetaction="hide">Got it</button></div>
    <div class="bar"><button data-do="back">Back</button></div>`, { back, shop: () => workshop(back), about: () => $('about').showPopover(), card: detail,
    auto: () => { switchAuto(); p.auto = +!p.auto; detail('fan'); $('over').querySelector('[data-do=auto]').focus(); },
    mint: id => deal({ nft: id, coins: +$('over').querySelector(`[data-do=mint][data-id=${id}]`).dataset.price }),   // the price that was on the screen
    sell: id => deal({ sell: id, coins: bid(p, id) }) });
  function deal(e) {
    const top = $('over').scrollTop;
    log.push(e); store(save); audio.play('card'); workshop(back);
    $('over').scrollTop = top;
  }
  market(p);
  $('over').querySelector('.head [data-do=shop]')?.setAttribute('aria-current', 'page');
}
// Pictures without any use, see memes.js. On sale from the fourth part on: whoever buys one waits longer for the next part. market() fills in the prices.
const bid = (p, id) => { const { coins, held } = p.nfts.find(e => e.nft === id); return offer(coins, held, MEMES.findIndex(m => m.id === id), save.game.seed, p.level); };
function gallery(p) {
  const sale = p.built.length >= MARKET;
  const li = (m, k) => {
    const mine = p.nfts.find(e => e.nft === m.id), now = mine && bid(p, m.id);
    return `<li class="${mine ? 'mine' : ''}"><i class="meme${m.frames && opts.motion ? ' dances' : ''}" style="--n:${m.frames || 1};background-image:url(${url(memeArt[m.id])})"></i><b>${m.name}</b><span>${m.text}</span>
    ${mine ? `<em>Certificate No. ${Math.abs(hash(save.game.seed, k)) % 9000 + 1000}<br>Paid ${num(mine.coins)}, list price:</em>` : ''}<p class="rate">${pic(coin)}<b></b><span></span></p>
    <div>${mine ? `<button data-do="sell" data-id="${m.id}" ${now ? `aria-label="Sell ${m.name} for ${num(now)} coins">Sell for ${num(now)}` : 'disabled>No offer yet'}</button>` : `<button data-do="mint" data-id="${m.id}" aria-label="Buy ${m.name}" ${sale ? '' : 'disabled'}>Buy</button>`}</div></li>`;
  };
  return `<section class="room"><h3>NFTs<small>${p.nfts.length} of ${MEMES.length} yours</small></h3><p>${sale ? 'They do nothing. Every level you win brings a new offer for yours, mostly a bad one. It follows what you paid, not the list price. Coins you spend here are missing for the next part.' : `On sale once you own this part: ${STAGES[MARKET - 1].map(q => q.name).join(' or ')}.`}</p><ul class="memes">${MEMES.map(li).join('')}</ul></section>`;
}
function market({ code: coins, built }) {   // a new price every second while the page is open, and what the last minute has made of it
  const list = $('over').querySelector('.memes'), sale = built.length >= MARKET, show = () => {
    const now = Math.floor(Date.now() / 1000);
    [...list.children].forEach((li, k) => {
      const cost = quote(k, now), gain = Math.round((cost / quote(k, now - 60) - 1) * 100) || 0, rate = li.querySelector('.rate'), buy = li.querySelector('[data-do=mint]');
      rate.className = `rate ${gain < 0 ? 'down' : 'up'}`; rate.querySelector('b').textContent = cost === Infinity ? 'Googolplex' : num(cost); rate.querySelector('span').textContent = `${gain < 0 ? '' : '+'}${gain.toLocaleString('en-US', { notation: 'compact' })}%`;
      if (buy) { buy.dataset.price = cost; buy.disabled = !sale || cost > coins; }
    });
  };
  if (!list) return;
  show();
  const timer = setInterval(() => list.isConnected && !$('over').hidden ? show() : clearInterval(timer), 1000);
}
// After a win: the coins fly from the board to the part they are for, and its bar fills.
function flow(code) {   // in the window after a win it stays
  const p = progress(), stage = nextStage(p.built, p.level);
  if (!code || !p.built.length || !stage) return;
  const { id, cost } = stage[0], box = document.createElement('div'), to = Math.min(1, p.code / cost);
  box.className = `flow${to === 1 ? ' full' : ''}`;
  box.innerHTML = `${pic(stages[id])}<span>${stage.map(q => q.name).join(' or ')}<b>+${code}</b></span><i class="life"><i style="width:${Math.min(1, Math.max(0, p.code - code) / cost) * 100}%"></i></i>${Array.from({ length: Math.min(12, code) }, (_, k) => `<img class="chip" src="${url(coin)}" alt="" style="--x:${(k * 37 % 80)}vmin;--y:${-15 - k * 23 % 60}vmin;--t:${k * 50}ms">`).join('')}`;
  const stays = !$('won').hidden;
  (stays ? $('won').querySelector('.gain') : $('screen')).append(box);
  setTimeout(() => { box.querySelector('.life i').style.width = `${to * 100}%`; audio.play('tick', { size: 8 }); }, 450);
  if (!stays) setTimeout(() => box.remove(), 2200);
}
function choose() {
  const p = progress(), have = [...new Set(p.cards)], full = have.length >= p.slots;
  const { gift } = p, from = parseInt(gift), side = gift || 'side' in save.game.log.findLast(cleared), at = gift ? from : side ? p.level : p.level - 1, seed = gift ? hash(save.game.seed, from, 97) : hash(save.game.seed, p.level, side ? 98 : 99), list = shuffled(at, p.cards, seed, p.shuffles);   // side: a dead end held the card. gift: one that was won late
  const price = shufflePrice(p.shuffles), more = p.built.length && offers(at, p.cards, seed, Infinity).length > list.length;   // more: there are coins, and cards that are not on offer
  const replaces = id => full && !!id && !have.includes(id), slot = () => $('over').querySelector('.rack [aria-pressed=true]').dataset.id;
  const put = (id, out) => { save.game.log.push({ card: id, ...(out && { out }), ...(gift && { gift: 1 }) }); store(save); audio.play('card'); show(earn(), 900); next(); };
  const pairing = id => {
    const c = comboOf(id, p.cards);
    if (!c) return '';
    return c.on ? `<em>Part of ${c.name}.</em>` : have.includes(c.partner) ? `<em class="hit">Combo with ${card(c.partner).name}! ${c.name}: ${c.text}</em>` : `<em>Pairs with ${card(c.partner).name}.</em>`;
  };
  // What taking it means is on every offer: a better card you own, a new one, or one that needs the place of another.
  const tag = (id, n) => have.includes(id) ? `<i class="tag up">Upgrade to rank ${n}</i>` : full ? '<i class="tag swap">Replaces a card</i>' : '<i class="tag">New card</i>';
  const btn = (id, n) => `<button data-do="take" data-id="${id}">${pic(cardArt[id])}<b>${card(id).name}${tag(id, n)}</b><span>${cardText(id, n)}</span>${pairing(id)}</button>`;
  // Every slot with what is in it, so the choice can be made with the whole set in sight.
  const rack = `${rackOf(p, have)}${have.length ? '<p class="about" role="status">Tap a slot to see what it does.</p>' : ''}`;
  select(`<div class="head"></div><h2>${side ? 'Dead end cleared' : isBoss(p.level - 1) ? 'Boss defeated' : `Level ${p.level - 1} cleared`}</h2>${!side && saves(p.level - 1) ? '<p>Backups refilled.</p>' : ''}
    <h3 class="part">Your slots, ${have.length} of ${p.slots} used</h3>${rack}
    ${p.cards.length ? '' : note('Take one! The same card again ranks it up.')}<h3 class="part">Install one</h3>`,
  `${list.map(c => btn(c.id, levelOf(p.cards, c.id) + 1)).join('')}<button class="none" data-do="take" data-id="">Install nothing</button>`, more ? `<button data-do="shuffle" aria-label="Other cards for ${price} coins" ${price > p.code ? 'disabled' : ''}>Shuffle: ${pic(coin)} ${price}</button>` : '', id => {
    if (!id) { save.game.log.push({ skip: 1, ...(gift && { gift: 1 }) }); store(save); return next(); }
    put(id, replaces(id) ? slot() : undefined);
  }, choose, {
    shuffle: () => {
      const top = $('over').scrollTop;
      save.game.log.push({ shuffle: price }); store(save); audio.play('card'); choose();
      $('over').scrollTop = top;
    },
    chosen: id => {   // with all slots full, a new card first needs the slot it goes into
      const swapping = replaces(id), about = $('over').querySelector('.about');
      for (const b of $('over').querySelectorAll('.rack button')) b.setAttribute('aria-pressed', false);
      $('over').querySelector('.rack').classList.toggle('pick', swapping);
      about.textContent = swapping ? `Tap the slot that ${card(id).name} replaces.` : 'Tap a slot to see what it does.';
      if (swapping) $('confirm').disabled = true;
      if (swapping) $('over').querySelector('.part').scrollIntoView({ block: 'start' });
    },
    card: id => {   // what is built in; while replacing, this is also the one that goes
      const c = comboOf(id, p.cards), swapping = !!$('over').querySelector('.rack.pick');
      markSlot(id);
      $('over').querySelector('.about').innerHTML = `<b>${card(id).name}:</b> ${cardText(id, levelOf(p.cards, id))}${c?.on ? ` <em>${swapping ? `Removing it ends ${c.name}.` : `${c.name} with ${card(c.partner).name}: ${c.text}`}</em>` : ''}`;
      if (swapping) $('confirm').disabled = false;
    },
  });
}
function surprise(gain, go = next) {   // a mystery node opens
  const { art, name, text } = loot(gain);
  audio.play('made');
  screen(`<h2>Mystery solved!</h2><div class="ready">${pic(art)}</div><h3>${gain.prize ? 'A card for you' : name}</h3><p>${gain.prize ? 'Pick one of three.' : text}</p><div class="bar"><button class="go" data-do="go">${gain.prize ? 'Show me' : 'Take it'}</button></div>`, { go });
}
function finish() {
  const s = S();
  audio.stopFan();   // the level is over: no fan noise behind the screens that follow
  if (BOOK) {
    save.game.log.push({ solve: s.puzzle.n });
    save.game.run = null; store(save); hud(s); audio.stopFan(); audio.play('win');   // hud() sets the fan again
    soon(() => bookResult(s.puzzle.n), 1100);
    return;
  }
  if (DAILY) {
    const won = E.won(s), score = s.score + (won ? Math.round((100 - s.heat) * 5 * s.level) : 0);
    save.game.result = { won, moves: s.moves, heat: Math.round(s.heat), score };
    save.game.run = null; store(save); audio.play(won ? 'win' : 'crash');
    soon(dailyResult, 1100);
    return;
  }
  filed();
  if (save.game.replay) return save.game.replay.max ? maxOver(s) : replayOver(s);
  if (TAPE) return raceOver(s);
  if (CHALLENGE === 'duel') return arena.end();
  if (MINI) return miniOver(s);
  if (CHALLENGE) return challengeOver(s);
  const spot = node(progress()), dead = !!KINDS[spot?.kind]?.dead, k = position(save.game.seed, save.game.log).k;
  const leg = spot?.more ? spot.leg : undefined, key = resultKey(s.level, dead ? k : undefined, 0, leg), old = save.game.results?.[key];
  record(save.game, s, dead ? k : undefined, 0, leg); keepRun(s, key, old);
  save.game.run = null;
  if (E.won(s) || E.bonus(s)) {   // a bonus game never costs a backup
    const asking = asks(s);
    if (asking) ask(s);
    const extra = E.bonus(s), bonus = s.mini ? E.won(s) ? 1000 : 0 : s.puzzle ? E.won(s) ? s.moves * 200 : 0 : s.cheat ? 0 : Math.round((100 - s.heat) * 5 * s.level);
    save.game.log.push(extra ? { win: s.score + bonus, ...(s.code >= 0 && { code: s.code }), ...(E.won(s) && bonusGift(s.level)) } : spoils(spot, s, bonus, progress()));
    const p = progress();
    if (!extra) keepLast(s);
    save.best = { ...save.best, level: Math.max(save.best.level, p.level), score: Math.max(save.best.score, p.score) };
    store(save); show(earn(), 900); audio.play(extra && !E.won(s) ? 'nope' : 'win');
    say(extra ? E.won(s) ? `Bonus game won: ${num(bonus)} extra points and ${bonusGift(s.level).fix ? 'a backup' : 'a tool charge'}.` : s.mini ? `${E.bonusOver(s) ? 'Too many bad sectors opened.' : `${MINI_NAME[s.mini.k]} skipped.`} No reward this time.` : 'Puzzle skipped. No reward this time.' : s.cheat ? 'Won with a trainer, so there is no cooling bonus.' : s.heatStep && spot.kind !== 'repair' ? `Cooling bonus: ${num(bonus)} points.` : 'Level cleared!');
    const code = p.built.length ? (save.game.log.at(-1).code || 0) + ('win' in save.game.log.at(-1) && mining(s.level)) : 0;
    if (asking) { const { win, leg, side } = save.game.log.at(-1); $('won').querySelector('p').textContent = `${num(win ?? leg ?? side)} points`; }
    flow(code);
    if (!p.choosing && !asking) view.announce(extra && !E.won(s) ? s.puzzle || (s.mini && !E.bonusOver(s)) ? 'Skipped' : 'Game over' : dead ? 'Dead end cleared' : `Level ${label(s.level, spot)} cleared`);
    const gain = save.game.log.findLast(cleared);
    if (asking) { due = next; $('on').focus({ preventScroll: true }); return; }
    soon(spot?.kind === 'mystery' ? () => surprise(gain) : next, view.party(s) || (code ? 1900 : p.choosing ? 1100 : 1700));
    return;
  }
  save.game.log.push({ crash: 1, ...(dead && { back: 1 }) });   // a dead end is no trap: no backup lost, and the player can go another way
  const p = progress();
  store(save); audio.play('crash'); buzz(opts, [80, 60, 120]);
  const news = p.failed > 1 && p.tired && !p.met.includes('tired');   // the first level ever that needs a third try
  soon(() => {
    if (p.backups <= 0) return outOfBackups();
    if (news) { save.game.log.push({ met: 'tired' }); store(save); }
    screen(`<img class="big" src="${url(machine(100))}" alt=""><h2>Plug pulled</h2><p>Too hot, somebody noticed. ${dead ? 'A dead end costs no backup, you are back where it branches off.' : `${p.backups} ${p.backups === 1 ? 'backup' : 'backups'} left.`} A new board${p.tired ? ', a bit cooler' : ''}.</p>${save.game.log.filter(e => e.crash).length === 1 ? note(`That happens. Backups refill every ${SAVE_POINT} levels.`) : ''}${news ? `${note('Third try? They get tired of watching you, so every new try of a level heats up a tiny bit less. More, less or off: here or in the settings.')}<div class="options">${tiredRow()}</div>` : ''}<div class="bar"><button class="go" data-do="go">${dead ? 'To the map' : 'Restore backup'}</button>${!dead && p.trainers && !p.cheat && options(p.level).length ? '<button data-do="trainer">Trainer</button>' : ''}</div>`, { go: next, trainer: () => attic.menu(p.level, false, plugIn, next) });
    if (news) wireTired();
  }, 1100);
}
// Whoever taps away the messages of a move HUSHES times is asked once whether they are wanted at all. opts.hushed counts, one more than that: asked already.
const HUSHES = 3;
function offerSilence() {
  if (opts.hushed !== HUSHES || !opts.messages || !S() || CHALLENGE === 'duel' || !$('over').hidden) return;   // a duel does not wait
  clearTimeout(idle);
  opts.hushed++; storeOpts(save);
  const done = () => { close(); rest(); };
  screen(`<h2>Turn the messages off?</h2><p>You have tapped them away ${HUSHES} times: the texts on the board that tell what a move did. You can change this at any time in the settings.</p><div class="bar"><button data-do="back">Keep them</button><button class="go" data-do="off">Turn off</button></div>`, { back: done, off: () => { opts.messages = false; storeOpts(save); done(); } });
}
async function run(act) {   // act: what the player does, see perform in record.js
  const from = S(), { S: after, steps, paid } = from.table ? arena.make(from, act) : perform(from, mode(), act), { rec } = slot();
  busy = true; hideTip(); clearTimeout(idle); view.ui.hint = null; view.ui.best = null; view.ui.sel = -1; tool = null; view.ui.aim = false;
  if (god?.safe && after.heat >= 100) after.heat = 99;
  if (save.game.replay?.max && after.score > maxBest(after)) (save.best.max ||= {})[after.level] = after.score;
  if (CHALLENGE === 'free' && after.score > freeBest(after.setup)) (save.best.free ||= {})[setupKey(after.setup)] = after.score;
  if (rec) { noteAct(rec, from, after, steps, act); noteMove(rec, from, after, steps, act); }
  slot().run = after; store(save);   // save at once, reloading does not undo a move
  remember((d, area) => tally(d, from, steps, act, area));
  if (CHALLENGE === 'duel') arena.moved(steps);
  const got = earn(after, steps[0].k === 'mind' ? [] : steps), changed = steps.some(q => q.k === 'phase');
  await view.play(steps, q => hud(q.S, q.chain));
  if (steps.some(q => q.k === 'boss') && !E.won(after)) view.tell(`Weak spot now: ${NAME[after.boss.weak]}`);
  hud(after); say(paid ? `Order filled: ${num(paid)} extra points.` : defaultTip(after));
  if (paid) audio.play('made');
  if (E.bonus(after) ? E.bonusOver(after) : E.won(after) || E.crashed(after)) finish(); else rest();
  show(got, S() ? 0 : 900);
  busy = false;
  if (CHALLENGE === 'duel') return arena.drain();
  const news = changed ? partTour(after) : [];
  if (S() && steps.some(q => q.k === 'armed') && !told('loop')) { news.push(loopHelp()); save.game.log.push({ met: 'loop' }); store(save); }
  if (S() && steps.some(q => q.auto) && inMain() && !told('auto')) { news.push({ text: `That was the thermostat of your second fan: it ${AUTO_TEXT} The switch is in the workshop, at the card.`, point: 'tools' }); save.game.log.push({ met: 'auto' }); store(save); }
  if (got.some(a => a.secret) && earned(HIDDEN, save.awards) === 1) news.push(...ZERODAY);
  if (S() && news.length) guide.show(after, news, () => { rest(); $('board').focus({ preventScroll: true }); });
  else if (!got.length) offerSilence();
}
function rest() {   // hint at a move after 8 idle seconds, the assistant marks a strong one right away
  clearTimeout(idle);
  if (save.coach && S() && !E.bonus(S())) coached();
  else if (S() && E.thinks(S())) view.ui.best = strong(S(), E.seen(S()))?.m;   // it cannot see in the dark either
  idle = setTimeout(() => { if (!locked() && !save.coach && !E.bonus(S())) view.ui.hint = E.seen(S())[0] || E.moves(S())[0]; }, 8000);
}

// The coach marks the best move. Only in the game modes and in races: in the main game that is what the workshop is for.
const lesson = {};   // the last advice, and the board it is for
function coached() {
  const s = S(), key = `${s.moves},${s.used},${s.rng},${s.free},${s.order?.t}`;
  const tell = () => { view.ui.best = lesson.best?.m; if (lesson.best) say(`Best move: ${num(lesson.best.points)} points or more${lesson.best.chain > 1 ? `, chain ×${lesson.best.chain}` : ''}${lesson.best.then ? ', and a better one after it' : ''}.`); };
  if (lesson.key === key) return tell();
  setTimeout(() => { if (S() !== s || busy || !save.coach) return; Object.assign(lesson, { key, best: coach(s) }); tell(); }, 30);   // the screen first
}
// ---------- Input ----------
const mini = createMini(view, audio, say, after => {
  slot().run = { ...S(), mini: after, moves: S().moves + 1 }; store(save);
  remember(d => { if (E.won(S())) wonMini(d, after.k); });
  view.show(S()); hud(S()); say(defaultTip(S()));
  if (E.bonusOver(S())) finish();
});
const whyNot = (...two) => two.some(c => c?.t === E.STONE) ? 'Bolted blocks never move.' : two.some(c => c?.t === E.QUBIT) ? 'Quantum blocks never move. A line can jump over them.' : two.some(c => c?.lock) ? 'Grey tiles are locked. A match opens the lock.' : `That swap makes no match.${two.some(c => c?.t === E.OFF) ? ' Off switches go last.' : ''}`;
async function trySwap(a, b) {
  if (S().puzzle && E.legal(S(), a, b)) return run(['solve', a, b]);
  if (E.legal(S(), a, b)) return run(['swap', a, b]);
  if (E.canSlide(S(), a, b)) return run(['slide', a, b]);
  busy = true; view.ui.sel = -1;
  await view.refuse(a, b);
  if ([a, b].some(i => S().grid[i]?.s === 'loop')) say('A swap alone does not set off a zip bomb.');
  if (S().puzzle) say(S().puzzle.left ? whyNot(S().grid[a], S().grid[b]) : defaultTip(S()));
  busy = false;
}
function tap(i) {
  if (tool && S().table) { if (aims(S(), tool.id, i)) run(['card', tool.id, i]); else { audio.play('nope'); say('That tile will not work.'); } return; }
  if (tool) {
    if (E.canUse(S(), tool, i)) run([tool.id, i]); else { audio.play('nope'); say(tool === E.COMPILER && S().types.includes(S().grid[i]?.t) ? 'Your goal still needs that kind.' : 'That tile will not work.'); }
    return;
  }
  if (!S().grid[i] || S().grid[i].t === E.HOLE) { view.ui.sel = -1; return; }   // empty cell in a puzzle, or a hole
  const { sel } = view.ui;
  if (sel < 0 && S().grid[i].t === E.STONE) { audio.play('nope'); return say(whyNot(S().grid[i])); }
  if (sel >= 0 && E.adjacent(sel, i)) trySwap(sel, i);
  else { view.ui.sel = sel === i ? -1 : i; audio.play('select'); }
}
function showPuzzle() {   // after undo or restart
  store(save);
  view.ui.sel = -1; view.ui.hint = null;
  view.show(S()); hud(S()); say(defaultTip(S())); audio.play('swap');
}
function puzzleButton(id) {
  if (id === 'quit' && BOOK) {   // a skipped puzzle stays open
    const { n } = S().puzzle, { solved, skipped } = book(), to = skipTo(n);
    if (!to) return;
    if (!solved.has(n) && !skipped.has(n)) save.game.log.push({ skip: n });
    openPuzzle(to);
    if (to < n) say(`Solve ${book().last - CHAPTER + 1} to ${book().last} to open the next ten.`);
    return;
  }
  if (id === 'quit') return screen(`<h2>Give up?</h2><p>${save.game.replay ? 'This ends the replay.' : MINI ? 'This board is gone then.' : 'No reward, no backup lost.'}</p><div class="bar"><button data-do="back">Back</button><button class="quiet" data-do="yes">Give up</button></div>`, { back: close, yes: () => { close(); finish(); } });
  if (S().mini) { mini.button(S().mini, id); if (S()) hud(S()); return; }
  if (!S().puzzle.prev) return;
  slot().run = E[id](S());
  showPuzzle();
}
// Both helpers work once per level, so they ask first.
function askRewind() {
  const s = S(), n = taped(s), then = rewind(s).S, list = [['Heat', `${Math.round(s.heat)}°`, `${Math.round(then.heat)}°`], ...(s.boss ? [['Boss', num(Math.ceil(s.boss.hp)), num(Math.ceil(then.boss.hp))]] : [])];
  audio.play('select');
  screen(`<h2>Rewind</h2><p>Take back ${n === 1 ? 'your last move' : `your last ${n} moves`} with everything they did? This works once per level.</p>
    <dl>${list.map(([k, a, b]) => `<dt>${k}</dt><dd>${a} → ${b}</dd>`).join('')}</dl><div class="bar"><button data-do="back">Back</button><button class="go" data-do="ok">Rewind</button></div>`, { back: () => { close(); rest(); }, ok: () => { close(); run(['rewind']); } });
}
function askAI() {
  const s = S(), idle = q => q.id === 'clean' && !mess(s).length;
  audio.play('select');
  select(`<h2>Pick a program</h2>`, PROGRAMS.map(q => `<button data-do="take" data-id="${q.id}" ${idle(q) ? 'disabled' : ''}>${pic(programs[q.id])}<b>${q.name}</b><span>${q.text}</span>${idle(q) ? '<em>Nothing to clean here.</em>' : ''}</button>`).join(''), '<button data-do="back">Back</button>', id => { close(); run(['mind', id]); }, () => { close(); rest(); });
}
const noteSwitch = (kind, on) => { const { log } = save.game; if (log.length && kind in log.at(-1)) log.pop(); log.push({ [kind]: +on }); };
// The thermostat on or off, from the workshop. A level that runs gets it at once, and its recording knows.
const AUTO_TEXT = `uses the ice spray by itself when the next move would overheat the PC, for ${E.AUTO_MORE} more energy than by hand.`;
function switchAuto() {
  const on = !progress().auto, from = S(), { rec } = slot();
  if (from) {
    const { S: after, steps } = perform(from, mode(), ['auto']);
    if (rec) noteAct(rec, from, after, steps, ['auto']);
    slot().run = after; hud(after);
  }
  noteSwitch('auto', on); store(save); audio.play('select');
}
// The AI on or off. The main game remembers it in the log, a mode or a replay only until it ends.
function switchAI() {
  const from = S(), { rec } = slot(), { S: after, steps } = perform(from, mode(), [SWITCH.id]), on = E.owns(after, SWITCH.id);
  if (rec) noteAct(rec, from, after, steps, [SWITCH.id]);
  slot().run = after;
  if (!CHALLENGE && !save.game.replay) noteSwitch('ai', on);
  store(save); view.ui.best = null;
  hud(after); say(on ? `AI on: it marks a move for ${price(after, SWITCH)} energy.` : 'AI off: no marks, no energy used.'); audio.play('select'); rest();
}
function arm(id) {
  if (watching()) return control(id);
  if (S()?.puzzle || S()?.mini) { if (!locked()) puzzleButton(id); return; }
  if (S()?.table) {   // an action in a duel in turns
    if (locked()) return;
    tool = tool?.id === id ? null : { ...CARDS[id], id };
    view.ui.aim = !!tool; view.ui.sel = -1;
    hud(S()); say(tool ? `${tool.text} Pick a tile.` : defaultTip(S())); return audio.play('select');
  }
  const t = S() && toolsOf(S()).find(q => q.id === id);
  if (!t || locked() || !E.canUse(S(), { ...t, aim: false })) return;
  if (!usable(S(), t)) return;
  if (t === REWIND) return askRewind();
  if (t === AI) return askAI();
  if (t === SWITCH) return switchAI();
  if (!t.aim) return run([t.id]);
  tool = tool === t ? null : t;
  view.ui.aim = !!tool; view.ui.sel = -1;
  hud(S()); say(tool ? `${toolText(S(), t)} Pick a target.` : defaultTip(S())); audio.play('select');
}
// Small help on what is under the finger or the mouse: long press, right click, or rest the mouse there. It goes away with the next touch, or when the mouse moves on.
let asking, over = -1;
const hideTip = () => { clearTimeout(asking); $('tip').hidden = true; over = -1; };
function showTip(e, i) {
  if (locked() || S().mini) return;
  const lines = [...about(S(), i), ...(view.ui.best?.includes(i) ? [`Blue line: ${save.coach ? 'the coach' : 'your AI'} suggests swapping these two tiles.`] : [])], tip = $('tip'), box = $('screen').getBoundingClientRect(), x = e.clientX - box.left, y = e.clientY - box.top;
  if (!lines.length) return;
  tip.innerHTML = lines.map(text => `<p>${text}</p>`).join(''); tip.hidden = false;
  tip.style.left = `${Math.max(2, Math.min(box.width - tip.offsetWidth - 10, x - tip.offsetWidth / 2))}px`;
  tip.style.top = `${y > box.height / 2 ? y - tip.offsetHeight - 36 : y + 36}px`;   // never below the finger
  over = i;
}
addEventListener('pointerdown', hideTip, true);
addEventListener('keydown', hideTip, true);
$('board').addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') hideTip(); });
// Sector scan: a tap marks and holding opens, or the other way round after a tap on Open. The right mouse button does the same as holding.
function dig(held) {
  const i = down;
  clearTimeout(asking); down = -1;
  if (i >= 0 && !locked()) mini.tap(S().mini, i, view.ui.mark === 'probe' ? 'probe' : view.ui.mark !== held);
}
$('board').addEventListener('pointerdown', e => {
  audio.start();
  const { covers, hit } = view.hush(view.cellAt(e));
  if (hit && (covers || busy) && (opts.hushed || 0) < HUSHES) { opts.hushed = (opts.hushed || 0) + 1; storeOpts(save); if (!locked()) offerSilence(); }   // otherwise the tap was meant for the tile below
  if (covers || locked()) return;
  if (!S().mini) {
    if (e.button === 2 || e.ctrlKey) return;   // contextmenu follows
    const i = view.cellAt(e);
    asking = setTimeout(() => { if (down !== i || tool) return; down = -1; view.ui.sel = -1; showTip(e, i); }, 450);
  }
  rest(); view.ui.hint = null; view.ui.cursor = -1;
  down = view.cellAt(e);
  $('board').setPointerCapture(e.pointerId);
  if (S().mini?.k === 'scan') { if (e.button === 2 || e.ctrlKey) dig(true); else asking = setTimeout(() => { buzz(opts, [20]); dig(true); }, 350); return; }
  if (S().mini) { if (down >= 0) mini.tap(S().mini, down); return; }
  if (tool === DRAG) { if (down >= 0) view.grab(down, e); return; }
  if (down >= 0) tap(down);
});
$('board').addEventListener('pointermove', e => {
  if (e.pointerType === 'mouse' && !e.buttons && !locked() && !S().mini) {
    const i = view.cellAt(e);
    if (i !== over) { hideTip(); over = i; asking = setTimeout(() => { if (i >= 0 && view.ui.sel < 0 && !locked() && curious(S(), i)) showTip(e, i); }, 700); }
  }
  if (view.ui.shift && down >= 0 && !locked()) { if (!view.tugAt(e)) { down = -1; stuck(); } return; }
  if (down < 0 || locked() || tool) return;
  const i = view.cellAt(e);
  if (S().mini?.k === 'scan') { if (i !== down) { clearTimeout(asking); down = -1; } return; }
  if (S().mini) return mini.drag(S().mini, down, e);
  if (i >= 0 && i !== down && E.adjacent(down, i)) { const a = down; down = -1; trySwap(a, i); }
});
for (const t of ['pointerup', 'pointercancel']) $('board').addEventListener(t, e => {
  if (S()?.mini?.k === 'scan') { if (e.type === 'pointerup') dig(false); }
  else if (down >= 0 && !locked() && S().mini) mini.drop(S().mini, e);
  if (view.ui.shift && down >= 0 && !locked()) letGo();
  if (down >= 0) clearTimeout(asking);
  down = -1;
});
$('board').addEventListener('contextmenu', e => {   // right button: what is this?
  e.preventDefault();
  if (S() && !S().mini && e.pointerType !== 'touch') { clearTimeout(asking); showTip(e, view.cellAt(e)); }
});
$('board').addEventListener('keydown', e => {
  const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -E.W, ArrowDown: E.W }[e.key];
  if (locked()) return;
  audio.start();
  if (S().mini && !'123'.includes(e.key)) return mini.key(S().mini, e);
  const { shift } = view.ui;
  if (shift && step) {   // Enter takes hold of the line, the arrows drag it, Enter lets go
    e.preventDefault();
    const by = shift.axis ? shift.o : 0, across = Math.abs(step) === 1;
    if (shift.axis && (shift.axis === 'row') !== across) return;
    if (!view.tug(across ? by + step : 0, across ? 0 : by + step / E.W)) stuck();
    return;
  }
  if (tool === DRAG && [' ', 'Enter'].includes(e.key) && view.ui.cursor >= 0) { e.preventDefault(); return shift ? letGo() : view.grab(view.ui.cursor); }
  if (step) {
    e.preventDefault();
    const c = Math.max(0, view.ui.cursor), n = c + step;
    view.ui.cursor = view.ui.cursor < 0 ? 0 : n >= 0 && n < E.N && E.adjacent(c, n) ? n : c;
  } else if ((e.key === ' ' || e.key === 'Enter') && view.ui.cursor >= 0) { e.preventDefault(); view.ui.hint = null; rest(); tap(view.ui.cursor); }
  else if (toolsOf(S())['1234567'.indexOf(e.key)]) arm(S().mini ? buttons(S().mini)['123'.indexOf(e.key)]?.[0] : S().puzzle ? PUZZLE['123'.indexOf(e.key)]?.[0] : toolsOf(S())['1234567'.indexOf(e.key)].id);
});
$('tools').addEventListener('click', e => { const b = e.target.closest('[data-tool]'); if (b) { audio.start(); arm(b.dataset.tool); } });
function explain(text) {   // what is it? tap it, and the answer goes away again
  audio.start(); audio.play('select'); say(text, true);
  clearTimeout(asked);
  asked = setTimeout(() => { if (S() && !busy) say(defaultTip(S())); }, 4000);
}
function point(cells) {   // here it is: everything else goes dark for a moment
  view.ui.look = cells; setTimeout(() => { if (view.ui.look === cells) view.ui.look = null; }, 1500);
}
function armDrag() {
  if (locked() || !S().drags) return;
  audio.start(); audio.play('select');
  tool = tool === DRAG ? null : DRAG;
  view.ui.aim = !!tool; view.ui.sel = -1;
  hud(S()); say(tool ? DRAG.text : defaultTip(S()));
}
function letGo() {   // the line drops into its new place
  const d = view.drop();
  if (d) run(['shift', d.i, d.axis, d.n]);
}
const stuck = () => { audio.play('nope'); say('Something in that line is stuck.'); };
$('held').addEventListener('click', e => { if (e.target.closest('[data-arm]')) return armDrag(); const b = e.target.closest('[data-about]'); if (!b) return; explain(b.dataset.about); if ('loop' in b.dataset && !locked()) point(loops(S())); });
$('more').addEventListener('click', () => explain($('msg').textContent));
$('goals').addEventListener('click', e => { if (e.target.closest('.boss') && S()?.boss && !locked()) explain(attackTip(S())); });
$('note').innerHTML = pic(signs.on); $('skip').innerHTML = pic(signs.skip);
$('player').addEventListener('click', e => {
  const b = e.target.closest('button'), { pick, hide } = b?.dataset || {};
  if (!b || b.id === 'track') return;   // the title only opens the list
  if (hide) audio.hide(+hide);
  else {
    if (pick) audio.choose(+pick); else if (b.id === 'skip') audio.next();
    opts.music = !!pick || b.id === 'skip' || !opts.music;   // whoever picks a track wants to hear it
    audio.start(); audio.apply();
  }
  storeOpts(save); player();
  if (pick || hide) $('tracks').querySelector(pick ? `[data-pick="${pick}"]` : `[data-hide="${hide}"]`).focus();   // the list was drawn anew
});
$('tracks').addEventListener('beforetoggle', e => {   // right above the player, wherever that is
  const { top, right, width } = $('player').getBoundingClientRect();
  if (e.newState === 'open') Object.assign($('tracks').style, { bottom: `${innerHeight - top + 4}px`, right: `${document.documentElement.clientWidth - right}px`, width: `${width}px`, maxHeight: `${top - 12}px` });
});
for (const [id, art] of Object.entries(icons)) $(id).insertAdjacentHTML('afterbegin', pic(art));
if (GOD) document.body.className = 'god';
// Hint lies where Continue was on the page before: the second half of a double tap is not meant for it.
$('help').addEventListener('click', e => { if (performance.now() - closed < 600) e.stopImmediatePropagation(); });
$('help').addEventListener('click', meta(() => {
  audio.start();
  if (locked()) return;
  if (CHALLENGE && !MINI) {
    save.coach = !save.coach; $('help').setAttribute('aria-pressed', save.coach); if (save.coach && slot().rec) slot().rec.coach = 1;
    store(save); view.ui.best = null; say(defaultTip(S())); return rest();
  }
  view.ui.sel = -1;
  if (S().puzzle) return puzzleHelp(1);
  guide.show(S(), [advice(S())], spots => { view.ui.hint = spots.length ? spots : null; rest(); }, ['All rules', () => help(() => { close(); rest(); })]);
}));
$('onward').addEventListener('click', meta(() => { clearTimeout(later); ahead(); }));
$('on').addEventListener('click', meta(ahead));
$('stay').addEventListener('click', meta(maxx));
$('rig').addEventListener('click', meta(() => { if (!locked()) { clearTimeout(idle); workshop(() => { close(); rest(); }); } }));
$('menu').addEventListener('click', meta(() => { if ($('over').hidden) { roll.paused = true; title(); } }));
if (CHALLENGE && !MINI) { $('help').hidden = watching() || CHALLENGE === 'duel'; $('help').lastChild.data = 'Coach'; $('help').ariaLabel = 'Coach: marks the best move'; $('help').setAttribute('aria-pressed', !!save.coach); }   // no goal to hint at
$('case').classList.toggle('race', TAPE && !watching());
setInterval(tick, 1000);
// ---------- Screen time ----------
// The shift goes on through the game modes, which load the page again, and when the game was closed for a moment.
const shift = { get: () => JSON.parse(localStorage.getItem('pwned.shift')), set: q => localStorage.setItem('pwned.shift', JSON.stringify(q)) };
for (const t of ['pointerdown', 'keydown']) addEventListener(t, () => shift.set(touch(shift.get(), Date.now(), opts.rest * 60e3)), true);
setInterval(() => {
  const q = shift.get(), now = Date.now();
  if (locked() || document.hidden || CHALLENGE === 'duel' || !agentsDue(q, now, opts.alarm * 60e3)) return;   // a duel does not wait
  const met = agentsVisit(q, now), { head, text, art } = hunter(met);
  shift.set(met); clearTimeout(idle); audio.play('phase'); buzz(opts, [60, 80, 60]);
  screen(`<p class="rec">Tracing ${minutes(Math.floor((now - q.since) / 1000))}</p><img class="big" src="${url(trailArt(art))}" alt=""><h2>${head}</h2><p>${text}</p><p>Go underground until it has cooled down? Or stay on the line?</p><p class="aside">Only a reminder that there is a real life out there. Put the phone down for a bit, touch some grass.</p>
    <div class="bar"><button data-do="back">Go underground</button><button class="go" data-do="go">Risk it</button></div>`, { back: hangUp, go: () => { close(); rest(); } }, 'watched');
}, 1000);
function hangUp() {   // closes the game. Only the installed app may do that, a browser keeps the page: then the line is dead until the player comes back
  store(save); shift.set(null); audio.sleep(); window.close();
  screen('<h2>Underground</h2><p>The line is dead, and nobody finds you here. Everything is saved, so you can close this window.</p><p class="grass">First some grass has to grow over it. Go and see how it is doing.</p><p class="cooling" role="timer"></p><div class="bar"><button class="go" data-do="go">Dial in again</button></div>', { go: title }, 'watched');
  const clock = $('over').querySelector('.cooling'), until = Date.now() + opts.rest * 60e3, count = () => {   // the break from the settings. By the clock, as a page in the background is slow
    const left = Math.max(0, Math.ceil((until - Date.now()) / 1000));
    clock.textContent = minutes(left);
    if (!left) $('over').querySelector('.grass').textContent = 'The grass has grown. Nobody is looking for you any more.';
    if (!left || !clock.isConnected) clearInterval(timer);
  }, timer = setInterval(count, 1000);
  count();
}
$('map').addEventListener('click', meta(openMap));
$('earned').addEventListener('click', e => { const b = e.target.closest('button'); if (b?.dataset.id === UPDATE.id) location.reload(); else if (b) { noticeOver(); readAbout(b.dataset.id); } });
addEventListener('keydown', e => { if (e.key.toLowerCase() === 'm' && !e.ctrlKey && !e.metaKey && !e.altKey && !e.target.closest('input, textarea, select') && !$('over').contains(e.target)) meta(openMap)(); });

// ---------- App ----------
const tapped = on => document.documentElement.classList.toggle('tap', on);
tapped(matchMedia('(pointer: coarse)').matches);
addEventListener('pointerdown', () => tapped(true), true);
addEventListener('keydown', () => tapped(false), true);
addEventListener('beforeinstallprompt', e => { e.preventDefault(); install = e; if ($('over').querySelector('[data-do=code]')) settings(); });
if (self === top && 'serviceWorker' in navigator) {
  const { serviceWorker } = navigator;
  if (serviceWorker.controller) serviceWorker.addEventListener('controllerchange', () => { if (navigator.userActivation?.hasBeenActive) show([UPDATE]); else location.reload(); });   // a new version is there. It shows at once if nobody has touched anything yet, otherwise with a tap on the note or at the next start
  serviceWorker.register('sw.js').then(reg => document.addEventListener('visibilitychange', () => { if (!document.hidden) reg.update().catch(() => { /* no network */ }); })).catch(() => { /* works without offline mode */ });
}

// ---------- God mode ----------
addEventListener('hashchange', e => { if (location.hash !== new URL(e.oldURL).hash) location.reload(); });
if (GOD) {
  const { createGod } = await import('./god.js');
  const ready = fn => () => { if (!busy && S()) { guide.close(); close(); fn(S()); } };
  god = createGod($('god'), {
    level: () => progress().level,
    jump: log => { if (busy) return; clearTimeout(later); guide.close(); save.game = { ...fresh(), log: log || save.game.log }; startLevel(); },
    map: () => { if (busy || derive(save.game.log).level < MAP_FROM) return; delete save.game.replay; banner(); clearTimeout(later); guide.close(); save.game.log = save.game.log.filter((e, i, l) => i <= l.findLastIndex(q => 'win' in q) || !('node' in e || e.crash || e.plug || 'leg' in e || 'side' in e)); save.game.run = null; store(save); atlas.open(); },
    // The next level from here on that has such a node. The seed is tried until one is within reach.
    kind: kind => {
      if (busy) return;
      let n = kind === 'region' ? Math.max(E.WORLD.first, progress().level) : progress().level >= E.SERVER.first ? FORK_FROM : Math.max(FORK_FROM, progress().level);
      while (isBoss(n) && kind === 'region' || single(n) || isEntry(n) || (kind === 'repair' && n % 5 === 0)) n++;
      const log = history(n, true, n);
      for (let seed = 1; ; seed++) {
        const at = stepAt(seed, n).nodes.findIndex(q => q.kind === kind);
        if (at < 0 || nodeAt(seed, [...log, { node: at }], n).kind !== kind) continue;
        clearTimeout(later); guide.close(); save.game = { ...fresh(), seed, log: [...log, { node: at }] }; return startLevel();
      }
    },
    end: log => { if (busy) return; clearTimeout(later); guide.close(); save.game = { ...fresh(), log }; store(save); audio.start(); ending(); },
    change: fn => ready(s => { fn(s); store(save); hud(s); })(),
    win: ready(s => { s.goals = []; finish(); }),
    crash: ready(s => { s.heat = 100; finish(); }),
  });
}

// ---------- Start ----------
if (TAPE && !against()) goTo('');   // no recording put in
else {
  if (CHALLENGE === 'duel') save.game.run = null;   // the other player is gone after a reload
  if (BOOK && !allOpen && S()?.puzzle.n > book().last) save.game.run = null;   // from before the next ten puzzles had to be opened
  const p = progress(), s = S() || (TAPE ? against().start : BOOK ? make(book().next) : CHALLENGE ? board(CHALLENGE, save.game.seed, derive(mainLog()).cards, running(derive(mainLog())), MINI && { ...FIRST, k: MINI }) : begin(save.game.seed, save.game.log, DAILY && { built: built(p) }));
  view.show(s); hud(s); say(defaultTip(s));
  audio.compose(hash(save.game.seed, s.level, 5), isBoss(s.level) && !BOOK, s.level); player();
  const rival = fromLink(location.hash), linked = linkedLevel(location.hash), first = { modes: modeMenu, stats: () => statistics(title), surprise: S() ? title : luck }[window.history.state?.view];   // rival: somebody's code was scanned. first: see goTo()
  window.history.replaceState({ ...window.history.state, view: undefined }, '');
  if (!save.game.log.length && !S()) opts.seen = VERSION;   // a new player has missed nothing
  const missed = GOD || DAILY || BOOK || CHALLENGE ? [] : unread();
  banner(); rival ? versus(rival, () => { window.history.replaceState(null, '', address()); title(); }) : linked ? (window.history.replaceState(window.history.state, '', address()), follow(linked)) : missed.length ? whatsNew(missed) : (first || title)(); show(earn(), 900);
}

// ---------- The way back ----------
// The back gesture of the phone, Escape and the Back button do the same: one view back. Atto is skipped, and from the board it goes to the menu. The start page has no Back, there they lead to the board if one is running. Only on the start page in a browser the gesture leaves the game. The installed app stays open: a swipe from the edge happens by accident, and coming back showed an empty screen. Where something has to be picked first, nothing happens.
function goBack() {
  const o = $('over');
  (!o.hidden ? o.querySelector('[data-do=back]') || S() && o.querySelector('.logo ~ .bar .go') : guide.open ? $('guide').querySelector('[data-go=skip]') || $('guide').querySelector('[data-go=next]') : $('menu'))?.click();
}
const leaves = () => matchMedia('(display-mode: browser)').matches && !$('over').hidden && !!$('over').querySelector('.logo') && !$('over').querySelector('[data-do=back]');
if ('CloseWatcher' in self) {   // Chrome: hears both, the gesture and Escape. One use each
  let watcher;
  const listen = () => {
    if (leaves()) { watcher?.destroy(); watcher = undefined; }
    else if (!watcher) { watcher = new CloseWatcher(); watcher.onclose = () => { watcher = undefined; goBack(); listen(); }; }
  };
  new MutationObserver(listen).observe($('over'), { childList: true, attributes: true }); listen();
} else {   // the gesture uses up an entry in the history. Browsers count an entry only after a tap, so each tap puts it back
  const here = location.href, guard = () => { if (self === top && !window.history.state?.guard) window.history.pushState({ guard: true }, '', here); };
  for (const type of ['pointerup', 'keydown']) addEventListener(type, guard, true);
  addEventListener('popstate', e => { if (e.state?.guard || self !== top) return; if (leaves()) return window.history.back(); guard(); goBack(); });
  addEventListener('keydown', e => { if (e.key === 'Escape') goBack(); });
}
