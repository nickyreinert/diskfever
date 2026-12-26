// Ten levels with 0days: holes that nobody knows yet. Each lies hidden on one cell and flickers for a moment when the level starts.
// A match of the player's own on exactly that cell finds it. Chain reactions, blasts and tools do not count.
// cells: how many there are. All of them have to be found in the same try. art: the badge in the achievements.
export const ZERODAYS = [
  { id: 'ping', level: 8, cells: 1, name: 'Ping of death', text: 'One ping, a bit too big, and the PC falls over. It is 1996, everybody does it.', hint: 'Somewhere before the first boss.', art: ['.###.', '#####', '#.#.#', '#####', '.#.#.'] },
  { id: 'smash', level: 23, cells: 1, name: 'Smash the stack', text: 'For fun and profit. The buffer was full, we kept writing.', hint: 'Somewhere in the early twenties.', art: ['#####', '.....', '##.##', '.....', '#####'] },
  { id: 'joshua', level: 31, cells: 1, name: 'Joshua', text: 'The back door was open. The password was a first name.', hint: 'Around level 30. Shall we play a game?', art: ['.#.#.', '#####', '.#.#.', '#####', '.#.#.'] },
  { id: 'towel', level: 42, cells: 1, name: 'Do not panic', text: 'The answer fits into the buffer. The question does not.', hint: 'You know the level. You have always known the level.', art: ['#.#.###', '#.#...#', '###.###', '..#.#..', '..#.###'] },
  { id: 'offbyone', level: 53, cells: 2, name: 'Off by one', text: 'There are two hard things: names, caches and counting.', hint: 'One in the fifties. Or two.', art: ['.....#', '.#..##', '###..#', '.#...#', '.....#'] },
  { id: 'bobby', level: 61, cells: 2, name: 'Little Bobby Tables', text: 'His parents named him DROP TABLE. The school lost a whole year.', hint: 'Just past level 60, somebody trusts what users type.', art: ['#######', '#..#..#', '#######', '#..#..#', '#######'] },
  { id: 'race', level: 71, cells: 2, name: 'Race condition', text: 'Knock, knock. Race condition. Who is there?', hint: 'Two of them run through the early seventies.', art: ['##.##.#', '..#..#.', '##.##.#', '#......', '#......'] },
  { id: 'y2k', level: 81, cells: 2, name: 'Year 2000', text: 'The PC thinks it is 1900. It has never felt so young.', hint: 'Just past level 80, the calendar ends.', art: ['###.###', '#.#.#.#', '#.#.#.#', '#.#.#.#', '###.###'] },
  { id: 'default', level: 86, cells: 3, name: 'Default password', text: 'User: admin. Password: admin. Three times wrong, then right.', hint: 'Three in the eighties. Nobody changed them.', art: ['.###...', '#...###', '#...#.#', '.###...'] },
  { id: 'goto', level: 98, cells: 3, name: 'Goto fail', text: 'One line too many. It was the same line.', hint: 'The last ones before the admin.', art: ['#..#...', '.#..#..', '..#..#.', '.#..#..', '#..#...'] },
];
export const PICTURES = ['spot', 'glider', 'pi', 'answer', 'pnp', 'lambda', 'loop8', 'pong', 'invader', 'power'];   // the secrets before the 0days. Saves and save codes can still hold them
export const STAYS = 7;   // every win of a level makes its flicker longer and brighter, and after that many it stays until the 0day is found
export const zerodayAt = level => ZERODAYS.find(s => s.level === level);
