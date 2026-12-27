// Expansion cards (perks). from = first level they are offered, max = highest rank, only for cards that have nothing left to give, all others go on, tile = the kind they work with, short = what they do in two or three words, for the slots in the workshop.
import { AUTO_RANK, AUTO_FROM, COMPILER, COMPILE_MORE, FEW_KINDS, DISK, CHIP, JOY, TAPE, BAT, MAX_ENERGY, PAIRS, FROM, DRAG_COOL, COPIES, active, bonus, count, grade, lucky, chill, fanCool, room, MAGNET, JOKER, WORM, rnd } from './engine.js';
import { slotsAt } from './levels.js';

const times = n => n === 2 ? 'twice' : `${n} times`;
export const CARDS = [
  { id: 'sink', name: 'Heat sink', short: 'Less heat', from: 4, text: n => `Every move heats ${grade(n)}° less.` },
  { id: 'fan', name: 'Second fan', short: 'Fans cool more', from: 4, text: n => `Each fan cools ${fanCool(n)}° instead of 3°. From ${n < AUTO_RANK ? `rank ${AUTO_RANK} and ` : ''}level ${AUTO_FROM} on it also uses the ice spray by itself before the PC overheats.` },
  { id: 'akku', name: 'Battery pack', short: 'More energy', from: 9, tile: BAT, text: n => { const gives = `Each battery gives ${1 + 0.5 * n} instead of 1.`; return room(n) > room(n - 1) ? `Room for ${room(n)} energy instead of ${MAX_ENERGY}. ${gives}` : `${gives} The room stays at ${room(n)} energy, the most there is.`; } },
  { id: 'packer', name: 'Data packer', short: 'Goals count more', from: 1, text: n => { const k = Math.floor(lucky(n)), more = Math.round((lucky(n) - k) * 100); return k ? `Every goal tile counts ${times(k + 1)}.${more ? ` ${more}% chance of ${times(k + 2)}.` : ''}` : `${more}% chance that a goal tile counts twice.`; } },
  { id: 'boot', name: 'Boot floppy', short: 'Special tiles', from: 1, text: n => `Every level starts with ${n} special ${n === 1 ? 'tile' : 'tiles'}.` },
  { id: 'cache', name: 'Write cache', short: 'Chips stay cool', from: 6, max: 4, tile: CHIP, text: n => ['Moves that match chips heat only half as much.', 'Moves that match chips heat only a quarter as much.', 'Moves that match chips heat only a tenth as much.', 'Moves that match chips add no heat.'][n - 1] },
  { id: 'sound', name: 'Sound card', short: 'Chains cool', from: 6, text: n => `From the 3rd chain reaction on, each one cools ${chill(n)}°.` },
  { id: 'joy', name: 'Autofire', short: 'Shoots tiles', from: 1, tile: JOY, text: n => `Your joystick matches also shoot ${n} random ${n === 1 ? 'tile' : 'tiles'}. Chain reactions do not.` },
  { id: 'tape', name: 'Tape drive', short: 'Tapes give energy', from: 9, tile: TAPE, text: n => `Tape matches give ${n} energy.` },
  { id: 'turbo', name: 'Turbo module', short: '4+ give energy', from: 9, text: n => `Matches of 4 or more give ${n} energy.` },
  { id: 'scan', name: 'Rootkit', short: 'Deletes scanners', from: FROM.virus, max: 5, text: n => `Deletes a scanner every ${n < 5 ? `${6 - n} moves` : 'move'}.` },
  { id: 'wall', name: 'Stealth mode', short: 'Stops scanners', from: FROM.virus, max: 4, text: n => n < 4 ? `${25 * n}% chance that a scanner fails to spread.` : 'Scanners never spread.' },
  { id: 'box', name: 'Floppy box', short: 'Floppies cool', from: 6, tile: DISK, text: n => `Floppy matches of 4 or more cool ${6 * n}°.` },
  { id: 'defrag', name: 'Exploit', short: 'Breaks firewall', from: FROM.sector, text: n => `Every special tile you trigger breaks ${n} ${n === 1 ? 'firewall brick' : 'firewall bricks'}.` },
  { id: 'psu', name: 'Power supply', short: 'Cheaper tools', from: 10, max: 3, text: n => `Tools cost ${2 * n} less energy.` },
  { id: 'gfx', name: 'Graphics card', short: 'Wider read heads', from: 12, max: 1, text: () => 'Read heads clear three lines instead of one.' },
  { id: 'board', name: 'High-voltage board', short: 'Bigger blasts', from: 18, max: 1, text: () => 'Short circuits clear 5×5 instead of 3×3.' },
  { id: 'ups', name: 'Backup power', short: 'Stops a crash', from: 16, max: 2, text: n => `${n === 1 ? 'Once' : 'Twice'} per level: prevents a crash and sets heat to 60°.` },
  { id: 'pad', name: 'Patch panel', short: 'Free swaps', from: FROM.patch, text: n => `Every level starts with ${n === 1 ? 'a free swap' : `${n} free swaps`}: any two neighbours, no match needed.` },
  { id: 'himem', name: 'Double scan', short: 'Double moves', from: 36, text: n => n === 1 ? 'The first move of every level counts double.' : `The first ${n} moves of every level count double.` },
  { id: 'toner', name: 'Worm farm', short: 'More worm copies', from: FROM.worm, tile: WORM, text: n => `Worms copy onto ${COPIES + n} tiles instead of ${COPIES}.` },
  { id: 'tees', name: 'Box of wildcards', short: 'Wildcards', from: FROM.joker, text: n => `Every level starts with ${n} ${n === 1 ? 'wildcard' : 'wildcards'}. ${n === 1 ? 'It fits' : 'They fit'} into any line.` },
  { id: 'compiler', name: 'Compiler', short: 'Removes a kind', from: 12, max: 3, text: n => `New tool, ${n === 1 ? 'once' : times(n)} per level: takes one kind of tile out until the level ends. Costs ${Array.from({ length: n }, (_, k) => COMPILER.cost + k * COMPILE_MORE).join(', then ')} energy. ${FEW_KINDS} kinds always stay.` },
];
export const COMBOS = {
  water: { name: 'Water cooling', text: 'Every 5th move adds no heat.' },
  volley: { name: 'Volley', text: 'Autofire shoots 3 more random tiles.' },
  plant: { name: 'Power plant', text: 'Every level starts with 8 more energy.' },
  quarantine: { name: 'Blackout', text: 'When you delete a scanner, a second one goes with it.' },
  overkill: { name: 'Overkill', text: 'Every level starts with a magnet.' },
  mixtape: { name: 'Mixtape', text: 'From the 3rd chain reaction on, each one gives 2 energy.' },
  clean: { name: 'Back door', text: 'Levels start with a third of the firewall gone.' },
  drive: { name: 'Turbo drive', text: 'Matches of 5 or more cool 12°.' },
  drag: { name: 'Hot swap', text: `Every free swap cools ${DRAG_COOL}°.` },
  bypass: { name: 'Bypass', text: 'Backup power sets heat to 30° instead of 60°.' },
};
// The combo a card belongs to: its name and text, the partner card, and whether it is active with these cards.
export function comboOf(id, cards) {
  const key = Object.keys(PAIRS).find(k => PAIRS[k].includes(id));
  return key && { ...COMBOS[key], partner: PAIRS[key].find(c => c !== id), on: active(cards, key) };
}
// What the cards put into a level before its first move, read from the new board: name, what it is, and the cells or, without cells, where it shows on the page.
const some = (n, one, more) => `${n} ${n === 1 ? one : more}`;
export function gifts(S) {
  if (S.moves || S.used || S.score || bonus(S)) return [];
  const cells = (test, max) => S.grid.flatMap((c, i) => test(c) ? [i] : []).slice(0, max), on = key => active(S.cards, key);
  const boot = cells(c => c.s, count(S, 'boot')), tees = cells(c => c.t === JOKER, count(S, 'tees')), magnet = on('overkill') ? cells(c => c.t === MAGNET, 1) : [];
  return [
    boot.length && { name: card('boot').name, what: some(boot.length, 'special tile', 'special tiles'), cells: boot },
    tees.length && { name: card('tees').name, what: some(tees.length, 'wildcard', 'wildcards'), cells: tees },
    magnet.length && { name: COMBOS.overkill.name, what: 'a magnet', cells: magnet },
    count(S, 'pad') && S.free && { name: card('pad').name, what: some(S.free, 'free swap', 'free swaps'), point: 'held' },
    count(S, 'himem') && { name: card('himem').name, what: some(count(S, 'himem'), 'double move', 'double moves'), point: 'held' },
    on('plant') && { name: COMBOS.plant.name, what: 'more energy', point: 'held' },
    on('clean') && S.goals.some(g => g.k === 'sector') && { name: COMBOS.clean.name, what: 'a third of the firewall gone', point: 'goals' },
  ].filter(Boolean);
}
export const card = id => CARDS.find(c => c.id === id);
export const levelOf = (cards, id) => cards.filter(c => c === id).length;
export const topped = (cards, id) => levelOf(cards, id) >= card(id).max;

// At least one offer is an upgrade of an installed card, and at least two once all slots are full, as long as there are any. seen: cards that only come back when nothing else is left.
export function offers(level, cards, seed, amount = 3, seen = []) {
  const S = { rng: seed }, own = c => cards.includes(c.id);
  const list = CARDS.filter(c => c.from <= level && !topped(cards, c.id))
    .map(c => ({ c, r: rnd(S) + (cards.includes(c.id) ? 0.15 : cards.includes(comboOf(c.id, cards)?.partner) ? 0.2 : 0) - 2 * seen.includes(c) }))
    .sort((a, b) => b.r - a.r).map(o => o.c), top = list.slice(0, amount), up = list.filter(own).slice(0, new Set(cards).size < slotsAt(level) ? 1 : 2);
  return top.filter(own).length < up.length ? [...top.filter(c => !own(c)).slice(0, amount - up.length), ...up] : top;
}
// Other cards to pick from, for coins. Each time in the same pick costs twice as much.
export const shufflePrice = times => 10 * 2 ** times;
export const shuffled = (level, cards, seed, times) => times ? offers(level, cards, seed + times, 3, shuffled(level, cards, seed, times - 1)) : offers(level, cards, seed);
