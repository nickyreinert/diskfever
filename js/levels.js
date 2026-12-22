// Level generator: same number + same seed = same level.
import { N, DISK, CHIP, JOY, TAPE, FAN, BAT, VIRUS, MAGNET, newTile, settle, aimVirus, nextIntent, pick, rnd, count, groups, FROM } from './engine.js';

export const SECTOR = 5;
export const isBoss = n => n % SECTOR === 0;
export const sectorOf = n => Math.ceil(n / SECTOR);
export const hash = (...v) => v.reduce((h, k) => Math.imul(h ^ (k + 0x9E3779B9), 0x5BD1E995) ^ (h >>> 13), 0x2F0B4C47) | 0;

const SECTORS = ['Boot sector', 'Cache', 'Print queue', 'Recycle bin', 'System core', 'Modem line', 'Video memory', 'Tape archive'];
export const sectorName = s => SECTORS[(s - 1) % SECTORS.length] + (s > SECTORS.length ? ` ${Math.ceil(s / SECTORS.length)}` : '');
const FRONT = ['Glitch', 'Buzz', 'Crackle', 'Flicker', 'Stutter', 'Static', 'Jam', 'Fuzz'];
const BACK = ['worm', 'maw', 'beard', 'fang', 'jelly', 'toad', 'moth', 'spud'];

export function build(n, seed, cards) {
  const S = { level: n, rng: hash(seed, n), next: 1, cards, types: [DISK, CHIP, JOY, ...(n < FROM.heat || n >= 6 ? [TAPE] : []), ...(n >= FROM.heat ? [FAN] : []), ...(n >= FROM.tools ? [BAT] : [])],
    grid: Array(N).fill(null), floor: Array(N).fill(0), heat: 0, energy: n === FROM.tools ? 9 : 4, moves: 0, score: 0, goals: [], boss: null, target: 0,
    heatStep: n < FROM.heat ? 0 : 7 + Math.floor(Math.min(n, 30) / 3 + Math.max(0, n - 30) / 6) };
  for (let i = 0; i < N; i++) S.grid[i] = newTile(S);
  for (let g; (g = groups(S.grid)).length;) for (const r of g) S.grid[r.cells[1]] = newTile(S);

  // Where new tiles come from: sideways and from behind each have a first level, mixed after that
  const dir = { [FROM.side]: 'right', [FROM.depth]: 'back' }[n] || (n < FROM.mixed ? 'down' : pick(S, ['down', 'up', 'left', 'right', 'back']));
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
    const kinds = ['collect', 'collect', ...(n >= FROM.sector ? ['sector', 'sector'] : []), ...(n >= FROM.virus ? ['virus', 'virus'] : [])];
    const fresh = { [FROM.sector]: 'sector', [FROM.virus]: 'virus' }[n];   // a new mechanic is guaranteed the first time
    const want = Math.min(3, n < FROM.tools ? 1 : n < 16 ? 2 : 2 + Math.round(rnd(S)));
    const colours = S.types.filter(t => t !== FAN && t !== BAT);
    for (let k = 0; k < want; k++) {
      const kind = k === 0 && fresh ? fresh : pick(S, kinds.filter(q => q === 'collect' || !S.goals.some(g => g.k === q)));
      if (kind === 'collect') {
        const t = pick(S, colours);
        colours.splice(colours.indexOf(t), 1);
        S.goals.push({ k: 'collect', t, have: 0, need: Math.round(Math.min(70, Math.max(18, 13 + n * 0.9)) / (want > 1 ? 1.25 : 1)) });
      } else S.goals.push({ k: kind });
      if (kind === 'sector') {
        const free = [...Array(N).keys()];
        for (let a = Math.min(36, 6 + Math.floor(n * 0.6)); a > 0; a--) S.floor[free.splice(Math.floor(rnd(S) * free.length), 1)[0]] = n >= 12 && rnd(S) < 0.35 ? 2 : 1;
      }
      if (kind === 'virus') place(Math.min(9, 2 + Math.floor(n / 7)), i => { S.grid[i] = { id: S.grid[i].id, t: VIRUS }; });
    }
    if (n >= FROM.lock && (n === FROM.lock || rnd(S) < 0.5)) place(Math.min(14, 4 + Math.floor(n / 5)), i => { S.grid[i].lock = 1; });
  }
  place(count(S, 'boot'), i => { S.grid[i].s = pick(S, ['row', 'col', 'bomb']); });
  if (n === FROM.special) place(1, i => { S.grid[i].s = 'row'; });   // one to try out
  settle(S);
  aimVirus(S);
  return S;
}

export const source = S => S.back ? 'from behind' : { up: 'from below', left: 'from the right', right: 'from the left' }[S.dir] || 'from above';
