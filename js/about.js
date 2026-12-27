// What is on one cell of the board, in a few words: the tile, its state, and whatever lies above, below or behind it. For the small help next to the finger or the mouse.
import { DISK, CHIP, JOY, TAPE, FAN, BAT, SCANNER, MAGNET, TERM, LOG, CD, OLD_CODE, PIXEL, STONE, OFF, HOLE, QUBIT, BUFFER, MAX_CHARGE, FLIP, POPUP, MAX_POPUPS, LOOP, TRIAL, COPY, LOG_COOL, RETURN, PIPE, PIPE_COOL, W, CHANNEL, BUNDLE_COOL, BUNDLE_ENERGY, LINK_HEAT, FROM, blocked, bonus, cableCells, capacity, count, fanCool, kin, untilBay, left, linkUp, tray, untilSpread } from './engine.js';
import { TILE } from './guide.js';
import { CARDS, levelOf } from './cards.js';

const EDGE = { up: 'top', left: 'left', right: 'right' };
const moves = n => `${n} ${n === 1 ? 'move' : 'moves'}`;
const plainly = name => S => `${name}: match three to clear them.${S.level < FROM.special || bonus(S) ? '' : ' Four in a row leave a read head, five a magnet.'}`;
const each = S => 1 + 0.5 * count(S, 'akku');   // energy of a battery
const KIND = {
  [DISK]: plainly('Floppy'), [CHIP]: plainly('Chip'), [JOY]: plainly('Joystick'), [TAPE]: plainly('Tape'),
  [FAN]: S => `Fan: each one you clear cools ${fanCool(count(S, 'fan'))}°. A swap that lines up three adds no heat.`,
  [BAT]: S => `Battery: each one you clear gives ${each(S)} energy for your tools. ${capacity(S)} fit in.`,
  [SCANNER]: () => 'Virus scanner: you cannot swap it. Match next to it to delete it. It spreads.',
  [MAGNET]: () => 'Magnet: needs no match. Swap it with any tile to clear all of that kind.',
  [TERM]: S => linkUp(S) ? 'Terminator: holds the end of the SCSI cable. Blast it off, and the cable is dead.' : 'Terminator: its cable is dead.',
  [LOG]: S => `Log file: bring it to the ${EDGE[S.dir] || 'bottom'} edge, into the trash. ${LOG_COOL}° cooler${S.boss ? `, and ${RETURN} damage` : ''}. One copies itself every ${COPY} moves.`,
  [CD]: () => `Driver CD: needs no match. Swap it with any neighbour, and for ${TRIAL} moves your matches leave read heads.`,
  [PIXEL]: () => 'A glowing pixel. A match next to it deletes it.',
  [OLD_CODE]: () => 'Code: match next to it to mine a coin.',
  [QUBIT]: () => 'Quantum block: nothing breaks it. But a line can jump over it, two on one side and one on the other.',
  [STONE]: () => 'Bolted down: it never moves.', [OFF]: () => 'Off switch: only clears when nothing else is left.',
};
// What a tile has turned into. All but the zip bomb go off without a match.
const head = (one, more) => S => `This one is a read head: swap it with any neighbour to clear ${count(S, 'gfx') ? `three ${more}` : `its ${one}`}, no match needed.`;
const SPECIAL = {
  row: head('row', 'rows'), col: head('column', 'columns'),
  bomb: S => { const n = 3 + 2 * count(S, 'board'); return `This one is a short circuit: swap it with any neighbour to blast ${n}×${n}, no match needed.`; },
  loop: () => `This one is a zip bomb: a swap alone does nothing. Match it, and the falling tiles fit together ${LOOP} times.`,
};
// What the installed cards add to this tile. The battery has its card in its own words.
const helped = (S, c) => CARDS.filter(({ id, tile }) => tile !== undefined && tile !== BAT && [c?.t, kin(c?.t)].includes(tile) && count(S, id))
  .map(({ id, name, tile, text }) => `${name}: ${text(levelOf(S.cards, id))}${tile === c.t ? '' : ' It counts for this one, too.'}`);
export function about(S, i) {
  const c = S.grid[i];
  if (!c || c.t === HOLE) return [];
  const goal = S.goals.find(g => g.k === 'collect' && g.t === c.t), n = goal ? left(S, goal) : 0;
  return [
    blocked(S, i) && `Warning window: you cannot swap the tiles below it. It adds no heat. Clear next to it to close it.`,
    blocked(S, i) && `As long as a window is open, another one opens every ${POPUP} moves, up to ${MAX_POPUPS}.`,
    KIND[c.t]?.(S) || TILE[c.t],
    SPECIAL[c.s]?.(S),
    c.s && c.s !== 'loop' && 'In a match it goes off as well, and you get the match on top.',
    c.full && 'This one is loud: it needs a match. Then it turns into a short circuit.',
    c.t === BUFFER && (c.n ? `This one holds ${c.n} of ${MAX_CHARGE}: clear it for ${c.n + each(S) - 1} energy.` : 'This one is empty: clear next to it to charge it.'),
    ...helped(S, c),
    n && `Your goal: ${n} more.`,
    S.boss?.weak === c.t && 'Weak spot: triple damage to the boss, however you clear it.',
    c.lock && (c.lock > 1 ? 'Two padlocks: a match, blast or magnet only opens one. Clear it after both.' : 'Locked: a match, blast or magnet only opens it. Clear it after that.'),
    c.hot && 'On fire: 1° more every move until you clear it.',
    S.target === c.id && `Marked: becomes a scanner in ${moves(untilSpread(S))}.`,
    S.floor[i] && `Firewall below: match here${S.floor[i] > 1 ? ' twice' : ''} to break it.`,
    S.pipe?.cells.includes(i) && `Vent: ${S.pipe.open.includes(i) ? 'open already' : 'clear a tile here to open it'}. All ${PIPE} open: ${PIPE_COOL}° cooler.`,
    cableCells(S).includes(i) && linkUp(S) && `SCSI cable: every tile cleared on it adds ${LINK_HEAT}°.${c.t === TERM ? '' : ' Blast a terminator at its end to stop that.'}`,
    S.mail && c.t !== LOG && tray(S).includes(i) && 'Trash: log files go in at this edge.',
    S.back && 'Behind it waits the next tile.',
    S.bay === Math.floor(i / 8) && typeof c.t === 'number' && `Hot swap: this row is replaced in ${moves(untilBay(S))}.`,
    S.isdn && i < W && 'The lamps up here: one for each tile your last move cleared on this half.',
    S.isdn && i < W && `Duplex: light all ${CHANNEL} on both halves in one move for ${BUNDLE_COOL}° less heat and ${BUNDLE_ENERGY} energy.`,
    S.flip && `Gravity turns in ${moves(FLIP - S.moves % FLIP)}.`,
  ].filter(Boolean);
}
// Is there more to say than that three in a row match?
export const curious = (S, i) => about(S, i).length > 1 + helped(S, S.grid[i]).length || S.grid[i]?.t > BAT || typeof S.grid[i]?.t === 'string';
