// Ten hidden pictures, each drawn with glowing pixels in one level and one move short of being finished. The achievements give a hint for each, the help of a pixel says what to do.
// art: # a pixel, * the pixel that is out of place, o the cell where it belongs, right next to it. The other tiles are random as always.
export const SECRETS = [
  { id: 'spot', level: 8, name: 'The spot', text: 'X never, ever marks the spot. Except in level 8.', hint: 'Before the first boss, somebody forgot to finish a treasure map.', art: ['#...#', '.#.#.', '..#..', '.#.#*', '#...o'] },
  { id: 'glider', level: 23, name: 'It is alive, too', text: 'A glider. Five cells that walk forever. Conway sends his regards.', hint: 'Five cells in the twenties would like to go for a walk.', art: ['.#.', '..#', 'o##', '*..'] },
  { id: 'pi', level: 31, name: 'Irrational behaviour', text: 'Pi, in level 31. Of course. The other digits are left to you.', hint: 'Around level 30 things get irrational.', art: ['######', '.#..#.', '.#..#.', '.#..#*', '.#..#o'] },
  { id: 'answer', level: 42, name: 'Do not panic', text: 'The answer. We are still working on the question.', hint: 'You know the level. You have always known the level.', art: ['#.#.###', '#.#...#', '###.###', '..#.#..', '..#.##o', '......*'] },
  { id: 'pnp', level: 53, name: 'One million dollars', text: 'P is not NP. The proof does not fit into this text box.', hint: 'Is finding an answer harder than checking it? Ask in the fifties.', art: ['...o*', '#####', '..#..', '#####', '.#...'] },
  { id: 'lambda', level: 61, name: 'Unforeseen consequences', text: 'Lambda. The right man in the wrong place.', hint: 'Just past level 60, a physicist with a crowbar would feel at home.', art: ['*o...', '..#..', '..#..', '.#.#.', '#...#'] },
  { id: 'loop8', level: 71, name: 'while (true)', text: 'Infinity. See: infinity.', hint: 'In the seventies an eight has fallen over.', art: ['.##.##*', '#..#..o', '.##.##.'] },
  { id: 'pong', level: 81, name: 'Insert coin', text: 'It is 1972 again. Two paddles, one ball, no updates.', hint: 'Just past level 80. Beep. Boop. Beep. You missed.', art: ['#..#...', '#....#.', '#..#..#', '......#', '...#.*o'] },
  { id: 'invader', level: 86, name: 'Take me to your admin', text: 'They come in peace, one row at a time, faster and faster.', hint: 'Something lands in the eighties. It moves sideways first.', art: ['.#.#.', '#####', '#.#.#', '#####', '#..*o'] },
  { id: 'power', level: 98, name: 'Have you tried turning it off?', text: 'And on again? Two levels to go.', hint: 'The last switch before the admin.', art: ['.*o..', '#.#.#', '#.#.#', '#...#', '.###.'] },
];
export const secretAt = level => SECRETS.find(s => s.level === level);
const cells = (art, signs) => art.flatMap((row, y) => [...row].flatMap((c, x) => signs.includes(c) ? [[x, y]] : []));
export const begun = s => cells(s.art, '#*'), done = s => cells(s.art, '#o'), whole = s => cells(s.art, '#*o');
// The same picture, wherever it is on the board: pixels are [x, y].
const key = list => { const left = Math.min(...list.map(c => c[0])), top = Math.min(...list.map(c => c[1])); return list.map(([x, y]) => (y - top) * 8 + x - left).sort((a, b) => a - b).join(); };
export const shows = (id, list) => list.length > 0 && key(list) === key(done(SECRETS.find(s => s.id === id)));
