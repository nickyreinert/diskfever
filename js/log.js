// Which events of the log end a level. win: the way goes on, the next number begins. leg: one of the levels of a long way is done, the number stays.
// side: a dead end is done, and the player is back where it branches off.
export const cleared = e => 'win' in e || 'leg' in e || 'side' in e;
// Story mode, { story: 1 } or 0: an easier game, see build() in levels.js. The player can switch at any time, and the log keeps what each level was played in.
export const storyOf = log => log.findLast(e => 'story' in e)?.story || 0;
