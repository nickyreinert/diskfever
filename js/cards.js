// Expansion cards (perks). from = first level they are offered, max = highest rank.
import { PAIRS, active, DISK, CHIP, JOY, TAPE, FAN, BAT, VIRUS, MAGNET, rnd } from './engine.js';

export const CARDS = [
  { id: 'sink', name: 'Heat sink', icon: FAN, from: 4, max: 3, text: n => `Every move heats ${n}° less.` },
  { id: 'fan', name: 'Second fan', icon: FAN, from: 4, max: 3, text: n => `Each fan cools ${2 + n}° instead of 2°.` },
  { id: 'akku', name: 'Battery pack', icon: BAT, from: 9, max: 2, text: n => `Each battery gives ${n === 1 ? '1.5' : '2'} energy instead of 1.` },
  { id: 'packer', name: 'Data packer', icon: DISK, from: 1, max: 3, text: n => `${20 * n}% chance that a goal tile counts twice.` },
  { id: 'boot', name: 'Boot floppy', icon: DISK, from: 1, max: 3, text: n => `Every level starts with ${n} special ${n === 1 ? 'tile' : 'tiles'}.` },
  { id: 'cache', name: 'Write cache', icon: CHIP, from: 6, max: 2, text: n => n === 1 ? 'Moves that match chips heat only half as much.' : 'Moves that match chips do not heat at all.' },
  { id: 'sound', name: 'Sound card', icon: TAPE, from: 6, max: 3, text: n => `From the 3rd chain reaction on, each one cools ${3 * n}°.` },
  { id: 'joy', name: 'Autofire', icon: JOY, from: 1, max: 3, text: n => `Joystick matches also shoot ${n} random ${n === 1 ? 'tile' : 'tiles'}.` },
  { id: 'tape', name: 'Tape drive', icon: TAPE, from: 9, max: 3, text: n => `Tape matches give ${n} energy.` },
  { id: 'turbo', name: 'Turbo module', icon: CHIP, from: 9, max: 3, text: n => `Matches of 4 or more give ${n} energy.` },
  { id: 'scan', name: 'Virus scanner', icon: VIRUS, from: 20, max: 3, text: n => `Deletes a virus every ${6 - n} moves.` },
  { id: 'wall', name: 'Firewall', icon: VIRUS, from: 20, max: 3, text: n => `${25 * n}% chance that a virus fails to spread.` },
  { id: 'box', name: 'Floppy box', icon: DISK, from: 6, max: 2, text: n => `Floppy matches of 4 or more cool ${6 * n}°.` },
  { id: 'defrag', name: 'Defragmenter', icon: MAGNET, from: 13, max: 3, text: n => `Every special tile you trigger repairs ${n} ${n === 1 ? 'sector' : 'sectors'}.` },
  { id: 'psu', name: 'Power supply', icon: BAT, from: 10, max: 2, text: n => `Tools cost ${2 * n} less energy.` },
  { id: 'overclock', name: 'Overclocker', icon: CHIP, from: 9, max: 2, text: n => `${50 * n}% more boss damage, but ${n}° more heat per move.` },
  { id: 'gfx', name: 'Graphics card', icon: MAGNET, from: 12, max: 1, text: () => 'Read heads clear three lines instead of one.' },
  { id: 'board', name: 'High-voltage board', icon: BAT, from: 18, max: 1, text: () => 'Short circuits clear 5×5 instead of 3×3.' },
  { id: 'ups', name: 'Backup power', icon: BAT, from: 16, max: 1, text: () => 'Once per level: prevents a crash and sets heat to 60°.' },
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
};
// The combo a card belongs to: its name and text, the partner card, and whether it is active with these cards.
export function comboOf(id, cards) {
  const key = Object.keys(PAIRS).find(k => PAIRS[k].includes(id));
  return key && { ...COMBOS[key], partner: PAIRS[key].find(c => c !== id), on: active(cards, key) };
}
export const card = id => CARDS.find(c => c.id === id);
export const levelOf = (cards, id) => cards.filter(c => c === id).length;

export function offers(level, cards, seed) {
  const S = { rng: seed };
  return CARDS.filter(c => c.from <= level && levelOf(cards, c.id) < c.max)
    .map(c => ({ c, r: rnd(S) + (cards.includes(c.id) ? 0.15 : cards.includes(comboOf(c.id, cards)?.partner) ? 0.2 : 0) }))
    .sort((a, b) => b.r - a.r).slice(0, 3).map(o => o.c);
}
