// The worlds: every block of ten levels is a place in the PC, and what lives there comes from there. The levels, the look (themes.js) and the map read this table.
// name: also the key of its look in themes.js. tiles: normal tiles next to the fans, one per family (see KIN in engine.js), plus T-pieces in some worlds.
// news: tiles the player meets here for the first time, with the level. Before that level the older tile of the family fills in.
import { FROM, DISK, CHIP, JOY, TAPE, BAT, FAN, MOUSE, MONITOR, MODEM, RAM, PRINTER, LASER, PAGER, STAMP, TEE } from './engine.js';

const now = (key, t) => ({ t, first: FROM[key] });
export const WORLDS = [
  { name: 'Boot sector', tiles: [DISK, CHIP, JOY, TAPE, BAT], news: [now('heat', FAN), now('tools', BAT)] },
  { name: 'Serial port', tiles: [DISK, CHIP, MOUSE, MODEM, BAT], news: [now('mouse', MOUSE), now('modem', MODEM)] },
  { name: 'Print queue', tiles: [DISK, CHIP, PRINTER, MODEM, BAT], news: [now('printer', PRINTER)] },
  { name: 'Graphics card', tiles: [MONITOR, CHIP, MOUSE, TAPE, BAT], news: [now('monitor', MONITOR)] },
  { name: 'Coax network', tiles: [MONITOR, CHIP, PRINTER, TAPE, BAT, TEE], news: [now('tee', TEE)] },
  { name: 'Dial-up line', tiles: [DISK, CHIP, PAGER, MODEM, BAT], news: [now('pager', PAGER)] },
  { name: 'Mailbox', tiles: [DISK, CHIP, MOUSE, STAMP, BAT], news: [now('stamp', STAMP)] },
  { name: 'CD drive', tiles: [MONITOR, CHIP, JOY, TAPE, LASER], news: [now('laser', LASER)] },
  { name: 'ISDN', tiles: [DISK, CHIP, PAGER, STAMP, LASER, TEE], news: [] },
  { name: 'System core', tiles: [MONITOR, RAM, PRINTER, MODEM, BAT, TEE], news: [now('ram', RAM)] },
];
