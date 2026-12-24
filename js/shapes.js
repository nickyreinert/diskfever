// Boards with another outline on the same grid. '#' is a hole: nothing to swap or clear there, and tiles fall past it.
// From SHAPES_FROM on every third level has one, in this order, so the number of a level tells its shape.
export const SHAPES_FROM = 14, EVERY = 3;
export const NAMES = ['Round', 'Window', 'Cross', 'Pyramid', 'Hourglass', 'Four pins', 'Notches'];
export const SHAPES = [
  ['##....##', '#......#', '........', '........', '........', '........', '#......#', '##....##'],   // round
  ['........', '........', '........', '...##...', '...##...', '........', '........', '........'],   // window
  ['##....##', '##....##', '........', '........', '........', '........', '##....##', '##....##'],   // cross
  ['###..###', '##....##', '##....##', '#......#', '#......#', '........', '........', '........'],   // pyramid
  ['........', '........', '#......#', '##....##', '##....##', '#......#', '........', '........'],   // hourglass
  ['........', '........', '..#..#..', '........', '........', '..#..#..', '........', '........'],   // four pins
  ['...##...', '........', '........', '#......#', '#......#', '........', '........', '...##...'],   // notches
];
export const gaps = mask => [...mask.join('')].flatMap((c, i) => c === '#' ? [i] : []);
export function holes(level) {   // board indexes without a cell, none on most levels
  const step = (level - SHAPES_FROM) / EVERY;
  if (step < 0 || !Number.isInteger(step)) return [];
  return gaps(SHAPES[step % SHAPES.length]);
}
