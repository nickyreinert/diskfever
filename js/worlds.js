// The worlds: every block of ten levels is a stop on our way from the internet to the monitor, and its tiles belong there. The levels, the look (themes.js) and the map read this table.
// name: also the key of its look in themes.js. tiles: normal tiles next to the fans, one per family (see KIN in engine.js), plus wildcards in some worlds.
// news: tiles the player meets here for the first time, with the level. Before that level the older tile of the family fills in, for chips that is code once the workshop is open.
import { FROM, DISK, CHIP, JOY, TAPE, BAT, FAN, PATCH, SPEAKER, TAB, MONITOR, WORM, BUFFER, PAUSE, MOUSE, JOKER, CODE } from './engine.js';

const now = (key, t) => ({ t, first: FROM[key] });
export const WORLDS = [
  { name: 'ISDN line', tiles: [DISK, CHIP, JOY, TAPE, BAT], news: [now('heat', FAN), now('tools', BAT)] },
  { name: 'Network card', tiles: [DISK, CODE, PATCH, TAPE, BAT], news: [now('patch', PATCH), now('workshop', CODE)] },
  { name: 'Mainboard', tiles: [DISK, CODE, WORM, TAPE, BAT], news: [now('worm', WORM)] },
  { name: 'Sound card', tiles: [SPEAKER, CODE, PATCH, TAPE, BAT], news: [now('speaker', SPEAKER)] },
  { name: 'Hard disk', tiles: [SPEAKER, CODE, WORM, TAPE, BAT, JOKER], news: [now('joker', JOKER)] },
  { name: 'Keyboard', tiles: [DISK, CODE, PAUSE, TAB, BAT], news: [now('pause', PAUSE), now('tab', TAB)] },
  { name: 'Mouse', tiles: [DISK, CODE, PATCH, MOUSE, BAT], news: [now('mouse', MOUSE)] },
  { name: 'Graphics card', tiles: [SPEAKER, CODE, JOY, TAPE, BUFFER], news: [now('buffer', BUFFER)] },
  { name: 'Printer', tiles: [DISK, CODE, PAUSE, MOUSE, BUFFER, JOKER], news: [] },
  { name: 'Monitor', tiles: [SPEAKER, MONITOR, WORM, TAB, BAT, JOKER], news: [now('monitor', MONITOR)] },
];
