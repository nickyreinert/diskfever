// Level generator: same number + same seed = same level.
import { N, DISK, CHIP, JOY, TAPE, FAN, BAT, VIRUS, MAGNET, newTile, settle, aimVirus, nextIntent, pick, rnd, count, groups } from './engine.js';

export const SECTOR = 5;
export const isBoss = n => n % SECTOR === 0;
export const sectorOf = n => Math.ceil(n / SECTOR);
export const hash = (...v) => v.reduce((h, k) => Math.imul(h ^ (k + 0x9E3779B9), 0x5BD1E995) ^ (h >>> 13), 0x2F0B4C47) | 0;

const SECTORS = ['Boot sector', 'Cache', 'Print queue', 'Recycle bin', 'System core', 'Modem line', 'Video memory', 'Tape archive'];
export const sectorName = s => SECTORS[(s - 1) % SECTORS.length] + (s > SECTORS.length ? ` ${Math.ceil(s / SECTORS.length)}` : '');
const FRONT = ['Glitch', 'Buzz', 'Crackle', 'Flicker', 'Stutter', 'Static', 'Jam', 'Fuzz'];
const BACK = ['worm', 'maw', 'beard', 'fang', 'jelly', 'toad', 'moth', 'spud'];

export function build(n, seed, cards) {
  const S = { level: n, rng: hash(seed, n), next: 1, cards, types: [DISK, CHIP, ...(n >= 3 ? [JOY] : []), ...(n >= 6 ? [TAPE] : []), FAN, BAT],
    grid: Array(N).fill(null), floor: Array(N).fill(0), heat: 0, energy: 4, moves: 0, score: 0, goals: [], boss: null, target: 0,
    heatStep: 7 + Math.floor(Math.min(n, 30) / 3 + Math.max(0, n - 30) / 6) };
  for (let i = 0; i < N; i++) S.grid[i] = newTile(S);
  for (let g; (g = groups(S.grid)).length;) for (const r of g) S.grid[r.cells[1]] = newTile(S);

  // Where new tiles come from: first sideways at level 4, first from behind at level 7, mixed from 9 on
  const dir = { 4: 'right', 7: 'back' }[n] || (n < 9 ? 'down' : pick(S, ['down', 'up', 'left', 'right', 'back']));
  if (dir === 'back') S.back = S.grid.map(() => newTile(S)); else S.dir = dir;

  const place = (amount, fn) => {
    for (; amount > 0; amount--) fn(pick(S, S.grid.flatMap((c, i) => typeof c.t === 'number' && !c.s && !c.lock ? [i] : [])));
  };
  if (isBoss(n)) {
    const rank = sectorOf(n);
    const hp = Math.round(90 + 48 * (rank - 1) + rank * rank);
    S.boss = { hp, max: hp, rank, weak: pick(S, S.types), name: pick(S, FRONT) + pick(S, BACK), face: hash(seed, n, 7), plan: nextIntent(S) };
    S.goals.push({ k: 'boss' });
  } else {
    const kinds = ['collect', ...(n >= 2 ? ['collect'] : []), ...(n >= 3 ? ['sector', 'sector'] : []), ...(n >= 6 ? ['virus', 'virus'] : [])];
    const fresh = { 3: 'sector', 6: 'virus' }[n];   // a new mechanic is guaranteed the first time
    const want = Math.min(3, n < 4 ? 1 : n < 16 ? 2 : 2 + Math.round(rnd(S)));
    const colours = S.types.filter(t => t !== FAN && t !== BAT);
    for (let k = 0; k < want; k++) {
      const kind = k === 0 && fresh ? fresh : pick(S, kinds.filter(q => q === 'collect' || !S.goals.some(g => g.k === q)));
      if (kind === 'collect') {
        const t = pick(S, colours);
        colours.splice(colours.indexOf(t), 1);
        S.goals.push({ k: 'collect', t, have: 0, need: Math.round(Math.min(70, 13 + n * 0.9) / (want > 1 ? 1.25 : 1)) });
      } else S.goals.push({ k: kind });
      if (kind === 'sector') {
        const free = [...Array(N).keys()];
        for (let a = Math.min(36, 6 + Math.floor(n * 0.6)); a > 0; a--) S.floor[free.splice(Math.floor(rnd(S) * free.length), 1)[0]] = n >= 12 && rnd(S) < 0.35 ? 2 : 1;
      }
      if (kind === 'virus') place(Math.min(9, 2 + Math.floor(n / 7)), i => { S.grid[i] = { id: S.grid[i].id, t: VIRUS }; });
    }
    if (n >= 8 && (n === 8 || rnd(S) < 0.5)) place(Math.min(14, 4 + Math.floor(n / 5)), i => { S.grid[i].lock = 1; });
  }
  place(count(S, 'boot'), i => { S.grid[i].s = pick(S, ['row', 'col', 'bomb']); });
  settle(S);
  aimVirus(S);
  return S;
}

export const source = S => S.back ? 'from behind' : { up: 'from below', left: 'from the right', right: 'from the left' }[S.dir] || 'from above';

export const tip = n => ({
  1: 'Swap two neighbours to line up three of a kind. Fans cool, batteries charge your tools.',
  2: 'Four in a row: read head. L or T shape: short circuit. Five: magnet. Swap them to set them off.',
  3: 'Repair bad sectors by making matches right on top of them.',
  4: 'Gravity tilts: new tiles now come from the left. Check the direction before each level.',
  5: 'Boss. Its weak spot takes triple damage. One move with enough damage holds off its attack.',
  6: 'Viruses infect the marked tile. Clear it, or delete a virus by matching right next to it.',
  7: 'Depth: you can see the next tile behind each one. It moves forward when you clear the front tile.',
  8: 'Write protection: these tiles cannot be moved. A match removes the lock.',
}[n]);
