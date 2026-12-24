// Expansion cards (perks). from = first level they are offered, max = highest rank, tile = the kind they work with.
import { COMPILER, COMPILE_MORE, FEW_KINDS, DISK, CHIP, JOY, TAPE, BAT, PAIRS, FROM, DRAG_COOL, PRINTS, active, bonus, count, MAGNET, TEE, rnd } from './engine.js';

export const CARDS = [
  { id: 'sink', name: 'Heat sink', from: 4, max: 3, text: n => `Every move heats ${n}° less.` },
  { id: 'fan', name: 'Second fan', from: 4, max: 3, text: n => `Each fan cools ${3 + n}° instead of 3°.` },
  { id: 'akku', name: 'Battery pack', from: 9, max: 2, tile: BAT, text: n => `Each battery gives ${n === 1 ? '1.5' : '2'} energy instead of 1.` },
  { id: 'packer', name: 'Data packer', from: 1, max: 3, text: n => `${20 * n}% chance that a goal tile counts twice.` },
  { id: 'boot', name: 'Boot floppy', from: 1, max: 3, text: n => `Every level starts with ${n} special ${n === 1 ? 'tile' : 'tiles'}.` },
  { id: 'cache', name: 'Write cache', from: 6, max: 2, tile: CHIP, text: n => n === 1 ? 'Moves that match chips heat only half as much.' : 'Moves that match chips do not heat at all.' },
  { id: 'sound', name: 'Sound card', from: 6, max: 3, text: n => `From the 3rd chain reaction on, each one cools ${3 * n}°.` },
  { id: 'joy', name: 'Autofire', from: 1, max: 3, tile: JOY, text: n => `Joystick matches also shoot ${n} random ${n === 1 ? 'tile' : 'tiles'}.` },
  { id: 'tape', name: 'Tape drive', from: 9, max: 3, tile: TAPE, text: n => `Tape matches give ${n} energy.` },
  { id: 'turbo', name: 'Turbo module', from: 9, max: 3, text: n => `Matches of 4 or more give ${n} energy.` },
  { id: 'scan', name: 'Virus scanner', from: FROM.virus, max: 3, text: n => `Deletes a virus every ${6 - n} moves.` },
  { id: 'wall', name: 'Firewall', from: FROM.virus, max: 3, text: n => `${25 * n}% chance that a virus fails to spread.` },
  { id: 'box', name: 'Floppy box', from: 6, max: 2, tile: DISK, text: n => `Floppy matches of 4 or more cool ${6 * n}°.` },
  { id: 'defrag', name: 'Defragmenter', from: FROM.sector, max: 3, text: n => `Every special tile you trigger repairs ${n} ${n === 1 ? 'sector' : 'sectors'}.` },
  { id: 'psu', name: 'Power supply', from: 10, max: 2, text: n => `Tools cost ${2 * n} less energy.` },
  { id: 'overclock', name: 'Overclocker', from: 9, max: 2, text: n => `${50 * n}% more boss damage, but ${n}° more heat per move.` },
  { id: 'gfx', name: 'Graphics card', from: 12, max: 1, text: () => 'Read heads clear three lines instead of one.' },
  { id: 'board', name: 'High-voltage board', from: 18, max: 1, text: () => 'Short circuits clear 5×5 instead of 3×3.' },
  { id: 'ups', name: 'Backup power', from: 16, max: 1, text: () => 'Once per level: prevents a crash and sets heat to 60°.' },
  { id: 'pad', name: 'Mouse pad', from: FROM.mouse, max: 3, text: n => `Every level starts with ${n === 1 ? 'a free swap' : `${n} free swaps`}: any two neighbours, no match needed.` },
  { id: 'himem', name: 'Memory manager', from: 36, max: 3, text: n => n === 1 ? 'The first move of every level counts double.' : `The first ${n} moves of every level count double.` },
  { id: 'toner', name: 'Toner', from: FROM.printer, max: 3, text: n => `Printers copy onto ${PRINTS + n} tiles instead of ${PRINTS}.` },
  { id: 'tees', name: 'Box of T-pieces', from: FROM.tee, max: 3, text: n => `Every level starts with ${n} ${n === 1 ? 'T-piece' : 'T-pieces'}. ${n === 1 ? 'It fits' : 'They fit'} into any line.` },
  { id: 'compiler', name: 'Compiler', from: 12, max: 2, text: n => `New tool, ${n === 1 ? 'once' : 'twice'} per level: takes one kind of tile out until the level ends. Costs ${Array.from({ length: n }, (_, k) => COMPILER.cost + k * COMPILE_MORE).join(', then ')} energy. ${FEW_KINDS} kinds always stay.` },
];
export const COMBOS = {
  water: { name: 'Water cooling', text: 'Every 5th move adds no heat.' },
  volley: { name: 'Volley', text: 'Joystick matches shoot 3 more random tiles.' },
  plant: { name: 'Power plant', text: 'Every level starts with 8 more energy.' },
  quarantine: { name: 'Quarantine', text: 'When you delete a virus, a second one goes with it.' },
  overkill: { name: 'Overkill', text: 'Every level starts with a magnet.' },
  mixtape: { name: 'Mixtape', text: 'From the 3rd chain reaction on, each one gives 2 energy.' },
  sprint: { name: 'Sprint', text: 'The first two moves of a level add no heat.' },
  clean: { name: 'Clean install', text: 'Levels start with a third of the bad sectors repaired.' },
  drive: { name: 'Turbo drive', text: 'Matches of 5 or more cool 12°.' },
  drag: { name: 'Drag and drop', text: `Every free swap cools ${DRAG_COOL}°.` },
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
  const boot = cells(c => c.s, count(S, 'boot')), tees = cells(c => c.t === TEE, count(S, 'tees')), magnet = on('overkill') ? cells(c => c.t === MAGNET, 1) : [];
  return [
    boot.length && { name: card('boot').name, what: some(boot.length, 'special tile', 'special tiles'), cells: boot },
    tees.length && { name: card('tees').name, what: some(tees.length, 'T-piece', 'T-pieces'), cells: tees },
    magnet.length && { name: COMBOS.overkill.name, what: 'a magnet', cells: magnet },
    count(S, 'pad') && S.free && { name: card('pad').name, what: some(S.free, 'free swap', 'free swaps'), point: 'held' },
    count(S, 'himem') && { name: card('himem').name, what: some(count(S, 'himem'), 'double move', 'double moves'), point: 'held' },
    on('plant') && { name: COMBOS.plant.name, what: 'more energy', point: 'held' },
    on('clean') && S.goals.some(g => g.k === 'sector') && { name: COMBOS.clean.name, what: 'a third of the bad sectors repaired', point: 'goals' },
  ].filter(Boolean);
}
export const card = id => CARDS.find(c => c.id === id);
export const levelOf = (cards, id) => cards.filter(c => c === id).length;

// At least one offer is an upgrade of an installed card, as long as there is one.
export function offers(level, cards, seed, amount = 3) {
  const S = { rng: seed }, own = c => cards.includes(c.id);
  const list = CARDS.filter(c => c.from <= level && levelOf(cards, c.id) < c.max)
    .map(c => ({ c, r: rnd(S) + (cards.includes(c.id) ? 0.15 : cards.includes(comboOf(c.id, cards)?.partner) ? 0.2 : 0) }))
    .sort((a, b) => b.r - a.r).map(o => o.c), top = list.slice(0, amount), up = list.find(own);
  return up && !top.some(own) ? [...top.slice(0, -1), up] : top;
}
