// Ten levels with 0days: holes that nobody knows yet. Each lies hidden on one cell and flickers for a moment when the level starts.
// A match of the player's own on exactly that cell finds it. Chain reactions, blasts and tools do not count.
// Every level has a number that means something, the hint is a riddle about it.
// cells: how many there are. All of them have to be found in the same try. art: the badge in the achievements.
export const ZERODAYS = [
  // 3.14
  { id: 'circle', level: 3, cells: 1, name: 'Pi', text: 'We only needed the first digit. The others are still loading.', hint: 'It starts with this digit, and it never ends.', art: ['#####', '.#.#.', '.#.#.', '.#.#.', '.#.##'] },
  // a ping is message type 8 of ICMP, and a byte has 8 bits
  { id: 'ping', level: 8, cells: 1, name: 'Ping of death', text: 'One ping, a bit too big, and the PC falls over. It is 1996, everybody does it.', hint: 'A byte has that many bits.', art: ['.###.', '#####', '#.#.#', '#####', '.#.#.'] },
  // the bug in the phones and PCs of Apple, 2014
  { id: 'goto', level: 14, cells: 1, name: 'Goto fail', text: 'One line too many. It was the same line.', hint: 'In that year of this century a famous phone trusted everybody.', art: ['#..#...', '.#..#..', '..#..#.', '.#..#..', '#..#...'] },
  // the number the hacker Karl Koch saw everywhere, and the film about him, 1998
  { id: 'hagbard', level: 23, cells: 1, name: 'Twenty-three', text: 'Once you look for it, it is everywhere.', hint: 'One hacker saw this number everywhere. There is a film about it.', art: ['###.###', '..#...#', '###..##', '#.....#', '###.###'] },
  // the answer
  { id: 'towel', level: 42, cells: 1, name: 'Do not panic', text: 'The answer fits into the buffer. The question does not.', hint: 'You know the level. You have always known the level.', art: ['#.#.###', '#.#...#', '###.###', '..#.#..', '..#.###'] },
  // Area 51
  { id: 'area51', level: 51, cells: 2, name: 'Area 51', text: 'There is nothing here. Please stop looking at the nothing.', hint: 'In the desert, officially not there.', art: ['.#####.', '#######', '#..#..#', '##...##', '.#####.', '..###..'] },
  // 64 numbers, counted from 0
  { id: 'offbyone', level: 63, cells: 2, name: 'Off by one', text: 'There are two hard things: names, caches and counting.', hint: 'Count 64 things like a computer does. Where do you end?', art: ['.....#', '.#..##', '###..#', '.#...#', '.....#'] },
  // WarGames, 1983
  { id: 'joshua', level: 83, cells: 2, name: 'Joshua', text: 'The back door was open. The password was a first name.', hint: 'Shall we play a game? It was in the cinema that year.', art: ['.#.#.', '#####', '.#.#.', '#####', '.#.#.'] },
  // Smashing the Stack for Fun and Profit, 1996
  { id: 'smash', level: 96, cells: 3, name: 'Smash the stack', text: 'For fun and profit. The buffer was full, we kept writing.', hint: 'The year of the famous article. For fun and profit.', art: ['#####', '.....', '##.##', '.....', '#####'] },
  // the last year before 2000
  { id: 'y2k', level: 99, cells: 3, name: 'Year 2000', text: 'The PC thinks it is 1900. It has never felt so young.', hint: 'The last year the calendar understood.', art: ['###.###', '#.#.#.#', '#.#.#.#', '#.#.#.#', '###.###'] },
];
// 0days up to V2.101 whose level had no meaning. Nobody can find them any more, but who has one keeps it.
export const RETIRED = [
  { id: 'bobby', name: 'Little Bobby Tables', text: 'His parents named him DROP TABLE. The school lost a whole year.', art: ['#######', '#..#..#', '#######', '#..#..#', '#######'] },
  { id: 'race', name: 'Race condition', text: 'Knock, knock. Race condition. Who is there?', art: ['##.##.#', '..#..#.', '##.##.#', '#......', '#......'] },
  { id: 'default', name: 'Default password', text: 'User: admin. Password: admin. Three times wrong, then right.', art: ['.###...', '#...###', '#...#.#', '.###...'] },
];
export const PICTURES = ['spot', 'glider', 'pi', 'answer', 'pnp', 'lambda', 'loop8', 'pong', 'invader', 'power'];   // the secrets before the 0days. Saves and save codes can still hold them
export const STAYS = 7;   // every win of a level makes its flicker longer and brighter, and after that many it stays until the 0day is found
export const GIFT_FROM = 8;   // from here on Atto explains and marks the first one. In level 3 there is enough to learn already
export const zerodayAt = level => ZERODAYS.find(s => s.level === level);
