// Ten hidden pictures, each drawn with glowing pixels in one level and one move short of being finished. Nobody tells the player.
// art: # a pixel, * the pixel that is out of place, o the cell where it belongs, right next to it. The other tiles are random as always.
export const SECRETS = [
  { id: 'spot', level: 8, name: 'The spot', text: 'X never, ever marks the spot. Except in level 8.', art: ['#...#', '.#.#.', '..#..', '.#.#*', '#...o'] },
  { id: 'glider', level: 23, name: 'It is alive, too', text: 'A glider. Five cells that walk forever. Conway sends his regards.', art: ['.#.', '..#', 'o##', '*..'] },
  { id: 'pi', level: 31, name: 'Irrational behaviour', text: 'Pi, in level 31. Of course. The other digits are left to you.', art: ['######', '.#..#.', '.#..#.', '.#..#*', '.#..#o'] },
  { id: 'answer', level: 42, name: 'Do not panic', text: 'The answer. We are still working on the question.', art: ['#.#.###', '#.#...#', '###.###', '..#.#..', '..#.##o', '......*'] },
  { id: 'pnp', level: 53, name: 'One million dollars', text: 'P is not NP. The proof does not fit into this text box.', art: ['...o*', '#####', '..#..', '#####', '.#...'] },
  { id: 'lambda', level: 61, name: 'Unforeseen consequences', text: 'Lambda. The right man in the wrong place.', art: ['*o...', '..#..', '..#..', '.#.#.', '#...#'] },
  { id: 'loop8', level: 71, name: 'while (true)', text: 'Infinity. See: infinity.', art: ['.##.##*', '#..#..o', '.##.##.'] },
  { id: 'pong', level: 81, name: 'Insert coin', text: 'It is 1972 again. Two paddles, one ball, no updates.', art: ['#..#...', '#....#.', '#..#..#', '......#', '...#.*o'] },
  { id: 'invader', level: 86, name: 'Take me to your admin', text: 'They come in peace, one row at a time, faster and faster.', art: ['.#.#.', '#####', '#.#.#', '#####', '#..*o'] },
  { id: 'power', level: 98, name: 'Have you tried turning it off?', text: 'And on again? Two levels to go.', art: ['.*o..', '#.#.#', '#.#.#', '#...#', '.###.'] },
];
export const secretAt = level => SECRETS.find(s => s.level === level);
const cells = (art, signs) => art.flatMap((row, y) => [...row].flatMap((c, x) => signs.includes(c) ? [[x, y]] : []));
export const begun = s => cells(s.art, '#*'), done = s => cells(s.art, '#o'), whole = s => cells(s.art, '#*o');
// The same picture, wherever it is on the board: pixels are [x, y].
const key = list => { const left = Math.min(...list.map(c => c[0])), top = Math.min(...list.map(c => c[1])); return list.map(([x, y]) => (y - top) * 8 + x - left).sort((a, b) => a - b).join(); };
export const shows = (id, list) => list.length > 0 && key(list) === key(done(SECRETS.find(s => s.id === id)));
