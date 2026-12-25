// What is on one cell of the board, in a few words: the tile, its state, and whatever lies above, below or behind it. For the small help next to the finger or the mouse.
import { DISK, CHIP, JOY, TAPE, FAN, BAT, SCANNER, MAGNET, TERM, LOG, CD, OLD_CODE, PIXEL, STONE, OFF, HOLE, SPEAKER, BUFFER, MAX_CHARGE, FLIP, POPUP, LOOP, TRIAL, COPY, LOG_COOL, RETURN, PIPE, PIPE_COOL, LINK_COOL, LINK_HEAT, blocked, cableCells, count, fanCool, untilBay, left, linkUp, tray, untilSpread } from './engine.js';
import { TILE } from './guide.js';
import { SECRETS, begun } from './secrets.js';

const EDGE = { up: 'top', left: 'left', right: 'right' };
const moves = n => `${n} ${n === 1 ? 'move' : 'moves'}`;
const KIND = {
  [DISK]: () => 'Floppy: line up three.', [CHIP]: () => 'Chip: line up three.', [JOY]: () => 'Joystick: line up three.', [TAPE]: () => 'Tape: line up three.',
  [FAN]: S => `Fan: cools ${fanCool(count(S, 'fan'))}°. A swap that lines up fans adds no heat.`,
  [BAT]: () => 'Battery: charges the energy for your tools.',
  [SCANNER]: () => 'Virus scanner: match next to it to delete it. It spreads.',
  [MAGNET]: () => 'Magnet: swap it with a tile to take that whole kind.',
  [TERM]: () => 'Terminator: holds the end of the SCSI cable. Only a blast knocks it off.',
  [LOG]: S => `Log file: bring it to the ${EDGE[S.dir] || 'bottom'} edge, into the trash. ${LOG_COOL}° cooler${S.boss ? `, and ${RETURN} damage` : ''}. One copies itself every ${COPY} moves.`,
  [CD]: () => `Driver CD: swap it with any neighbour. For ${TRIAL} moves your matches leave read heads.`,
  [PIXEL]: () => 'A glowing pixel. Somebody was drawing here and stopped one move too early.',
  [OLD_CODE]: () => 'Code: match next to it to mine a coin.',
  [STONE]: () => 'Bolted down: it never moves.', [OFF]: () => 'Off switch: only clears when nothing else is left.',
};
const SPECIAL = {
  row: () => 'Read head: match or swap it to clear its row.', col: () => 'Read head: match or swap it to clear its column.',
  bomb: S => { const n = 3 + 2 * count(S, 'board'); return `Short circuit: match or swap it to blast ${n}×${n}.`; },
  loop: () => `Zip bomb: line it up with two of its kind. It unpacks ${LOOP} times.`,
};
export function about(S, i) {
  const c = S.grid[i];
  if (!c || c.t === HOLE) return [];
  const goal = S.goals.find(g => g.k === 'collect' && g.t === c.t), n = goal ? left(S, goal) : 0;
  return [
    blocked(S, i) && `Warning window: clear next to it to close it. Another one opens every ${POPUP} moves.`,
    KIND[c.t]?.(S) || TILE[c.t],
    c.t === PIXEL && (S.grid.filter(q => q?.t === PIXEL).length < begun(SECRETS.find(q => q.id === S.secret)).length ? 'Some pixels are gone: the picture cannot be finished in this try. You can replay the level later.' : 'One pixel is a cell off. Swap it into place and you have found a secret.'),
    c.t === PIXEL && 'A match next to a pixel deletes it. Your goals do not need the picture.',
    n && `Your goal: ${n} more.`,
    S.boss?.weak === c.t && 'Weak spot: triple damage to the boss.',
    SPECIAL[c.s]?.(S),
    c.t === SPEAKER && c.full && 'This one is loud: match it for a blast.',
    c.t === BUFFER && `Charge: ${c.n || 0} of ${MAX_CHARGE}.`,
    c.lock && (c.lock > 1 ? 'Two padlocks: needs two matches.' : 'Locked: a match opens it.'),
    c.hot && 'On fire: 1° more every move until you clear it.',
    S.target === c.id && `Marked: becomes a scanner in ${moves(untilSpread(S))}.`,
    S.floor[i] && `Firewall below: match here${S.floor[i] > 1 ? ' twice' : ''} to break it.`,
    S.pipe?.cells.includes(i) && `Vent: ${S.pipe.open.includes(i) ? 'open already' : 'clear a tile here to open it'}. All ${PIPE} open: ${PIPE_COOL}° cooler.`,
    S.quant?.includes(i) && 'Entangled field: a line jumps over it, whatever lies here.',
    cableCells(S).includes(i) && c.t !== TERM && (linkUp(S) ? `SCSI cable: every tile cleared on it cools ${LINK_COOL}°.` : S.cable.includes(i) ? 'Terminator missing: clear this tile to put it back.' : `SCSI cable is down: ${LINK_HEAT}° more every move.`),
    S.mail && c.t !== LOG && tray(S).includes(i) && 'Trash: log files go in at this edge.',
    S.back && 'Behind it waits the next tile.',
    S.bay === Math.floor(i / 8) && typeof c.t === 'number' && `Hot swap: this row is replaced in ${moves(untilBay(S))}.`,
    S.flip && `Gravity turns in ${moves(FLIP - S.moves % FLIP)}.`,
  ].filter(Boolean);
}
// Is there more to say than that three in a row match?
export const curious = (S, i) => about(S, i).length > 1 || S.grid[i]?.t > BAT || typeof S.grid[i]?.t === 'string';
