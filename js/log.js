// Which events of the log end a level. win: the way goes on, the next number begins. leg: one of the levels of a long way is done, the number stays.
// side: a dead end is done, and the player is back where it branches off.
// late: a node beside the way was won after the player had passed it, of: its key, see resultKey() in replay.js. It pays once and moves nobody on the map. gift: 1 marks the card or the deal that came with it.
export const cleared = e => 'win' in e || 'leg' in e || 'side' in e;
// Story mode, { story: 1 } or 0: an easier game, see build() in levels.js. The player can switch at any time, and the log keeps what each level was played in.
export const storyOf = log => log.findLast(e => 'story' in e)?.story || 0;
// Gimmicks the player can do without: { below: 0 } turns one off, 1 on again, and either of them means that the question was answered. below: new tiles from below. dark: power cuts. minis: bonus games.
export const GIMMICKS = ['below', 'dark', 'minis'];
export const offIn = log => GIMMICKS.filter(k => log.findLast(e => k in e)?.[k] === 0);
export const rulesOf = log => ({ story: storyOf(log), off: offIn(log) });   // what the next board is built with
