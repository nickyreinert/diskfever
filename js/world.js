// The big world of the map: sea, rivers, ponds, woods and hills, and the winding way through all ten places. Measured in pixels of the art, the page shows them twice as large.
import { sheet, inked, oval, O } from './sprites.js';
import { hash } from './levels.js';
import { PLACE_W, PLACE_H } from './mapart.js';

export const WORLD_W = 540, WORLD_H = 670;
// Where each place opens to the way, in the order of the worlds, and last the top of the hill where the fair is. The picture stands above that point.
const DOORS = [[88, 612], [232, 566], [424, 606], [452, 452], [300, 424], [92, 452], [84, 292], [222, 262], [448, 306], [412, 172], [250, 104]];
const BENDS = [-34, 40, -44, 30, -30, 40, 34, -40, 36, 30];   // how far each part of the way swings to the side
const RAISE = 29;                                               // from the door up to the middle of the picture
export const placeAt = i => [DOORS[i][0], DOORS[i][1] - RAISE];
export const HOLLOW = [330, 506];   // the old tree with the wishing stones

// The way from place i to the next: a wide bend with a few turns. off: steps to the side, where the way splits.
export function trail(i, t, off = 0) {
  const [x, y] = DOORS[i], [u, v] = DOORS[i + 1], far = Math.hypot(u - x, v - y), swing = Math.sin(t * Math.PI) * BENDS[i] + Math.sin(t * Math.PI * 3) * 9 + off;
  return [x + (u - x) * t - (v - y) / far * swing, y + (v - y) * t + (u - x) / far * swing];
}
export const levelAt = (i, step, k, amount) => trail(i, (step + 0.7) / 10.4, (k - (amount - 1) / 2) * 11);   // step: 0 to 9 within the place

// ---------- Land and water ----------
const corners = Array.from({ length: 4096 }, (_, k) => (hash(k, 5) >>> 8 & 1023) / 1023);   // chance values, worked out once
const smooth = t => t * t * (3 - 2 * t);
function noise(x, y, size, seed) {   // soft hills between 0 and 1
  const i = Math.floor(x / size), j = Math.floor(y / size), a = smooth(x / size - i), b = smooth(y / size - j), at = (p, q) => corners[(seed * 131 + p * 37 + q * 1009) & 4095];
  return (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b;
}
const RIVER = [[160, 40], [142, 110], [150, 190], [160, 270], [196, 350], [190, 420], [196, 490], [262, 500], [330, 545], [352, 610], [350, 700]];
const PONDS = [[192, 490, 40, 22], [334, 298, 34, 20]];
function fromRiver(x, y) {   // plain loops here and below: this runs for every spot of the world
  let best = Infinity;
  for (let i = 1; i < RIVER.length; i++) {
    const a = RIVER[i - 1][0], b = RIVER[i - 1][1], p = RIVER[i][0] - a, q = RIVER[i][1] - b, t = Math.max(0, Math.min(1, ((x - a) * p + (y - b) * q) / (p * p + q * q))), u = x - a - p * t, v = y - b - q * t;
    best = Math.min(best, u * u + v * v);
  }
  return Math.sqrt(best);
}
// Below 0 is water, the more the deeper. Up to 1 is the shore.
function height(x, y) {
  const n = noise(x, y, 34, 5), coast = (Math.min(x, y, WORLD_W - x, WORLD_H - y) - 8 - n * 26) / 7, wave = (noise(x, y, 26, 9) - 0.5) * 16;
  let e = Math.min(coast, (fromRiver(x + wave, y) - 5) / 3);
  for (const o of PONDS) { const u = (x - o[0]) / o[2], v = (y - o[1]) / o[3]; e = Math.min(e, (Math.sqrt(u * u + v * v) - 0.9 - n * 0.25) * 9); }
  return e;
}
const GROUND = [   // two tones per place
  ['#a5dc78', '#98d16b'], ['#b9e682', '#abdb74'], ['#c9c878', '#bdbb6a'], ['#f0d884', '#e6cb72'], ['#93d886', '#86cc79'],
  ['#d5dfa0', '#c9d392'], ['#eedf94', '#e3d284'], ['#a9e0a4', '#9cd597'], ['#d3e48c', '#c6d97e'], ['#b6cf9c', '#a8c28f'],
];
function placeOf(x, y) {   // the nearest place, with crooked borders
  const u = x + (noise(x, y, 30, 21) - 0.5) * 44, v = y + (noise(x, y, 30, 22) - 0.5) * 44;
  let best = 0, near = Infinity;
  for (let i = 0; i < GROUND.length; i++) { const a = u - DOORS[i][0], b = v - DOORS[i][1] + 12, d = a * a + b * b; if (d < near) { near = d; best = i; } }
  return best;
}

// ---------- Things that stand around ----------
const tree = (c, l) => inked(20, p => { p('#8a5a34', 8, 13, 4, 7); oval(p, c, 10, 8, 8, 7); oval(p, l, 8, 6, 4.4, 3.4); }, 22);
const THING = {
  tree: tree('#4fae4a', '#7fd06a'), apple: inked(20, (p, g) => { g.drawImage(tree('#5cb84f', '#8bd873'), 0, 0); for (const [x, y] of [[5, 9], [12, 6], [13, 11], [9, 11]]) p('#e8394a', x, y, 2, 2); }, 22),
  fir: inked(16, p => { p('#8a5a34', 7, 17, 3, 5); for (const y of [2, 6, 10]) for (let k = 0; k < 7; k++) p(k > 4 ? '#2f7a4a' : '#3f9a5c', 8 - k * (1 + y / 24) * 0.8 | 0, y + k, (k * (1 + y / 24) * 0.8 | 0) * 2 + 1, 1); }, 22),
  bush: inked(16, p => { oval(p, '#5cb84f', 5, 7, 4, 3.6); oval(p, '#5cb84f', 10, 6, 4.6, 4.4); oval(p, '#8bd873', 9, 4.6, 2.4, 1.6); }, 12),
  pink: sheet(12, p => { for (const [x, y, c] of [[1, 2, '#ff7ab0'], [7, 0, '#ffd23f'], [8, 6, '#ffffff'], [3, 7, '#ff7ab0']]) { p('#4fa04a', x + 1, y + 3, 1, 3); p(c, x, y, 3, 3); p('#ffb200', x + 1, y + 1); } }),
  tulip: sheet(14, p => { for (const [x, c] of [[1, '#e8394a'], [5, '#ffd23f'], [9, '#ff7ab0']]) { p('#3f9a3c', x + 1, 5, 1, 5); p(c, x, 1, 3, 4); p('#ffffff', x + 1, 1, 1, 1); } }, 10),
  rock: inked(14, p => { oval(p, '#b4b0ac', 7, 6, 5.4, 3.8); oval(p, '#d8d4d0', 5.6, 4.6, 2.6, 1.6); }, 11),
  carrots: sheet(24, p => { for (const y of [1, 8]) { p('#9a6238', 0, y + 4, 24, 3); p('#b87a48', 0, y + 4, 24, 1); for (let x = 2; x < 22; x += 5) { p('#3f9a3c', x, y, 3, 3); p('#6ec04a', x + 1, y - 1, 1, 3); p('#ff8a2a', x, y + 3, 3, 2); } } }, 16),
  cabbage: sheet(20, p => { for (const x of [4, 14]) { oval(p, '#4f9a5a', x, 5, 4, 3.6); oval(p, '#a5e08a', x, 4.6, 2.6, 2.4); } }, 10),
  hay: inked(18, p => { oval(p, '#e0b040', 9, 7, 7, 5.6); oval(p, '#ffe08a', 7, 6, 4.4, 4); oval(p, '#e0b040', 7, 6, 2.2, 2); }, 15),
  corn: sheet(20, p => { for (let x = 1; x < 19; x += 3) { p('#c99a34', x, 4, 1, 6); p('#ffdc6a', x - 1 + x % 2, 1, 2, 4); } }, 10),
  house: inked(26, p => { p('#ffe8c8', 4, 11, 18, 12); for (let k = 0; k < 9; k++) p(k % 3 ? '#d9654c' : '#ef8a70', 12 - k * 1.3 | 0, 2 + k, 3 + (k * 1.3 | 0) * 2, 1); p('#7a4a28', 11, 16, 5, 7); p('#8fd6f5', 6, 14, 3, 3); p('#8fd6f5', 18, 14, 3, 3); }, 25),
  hen: inked(14, p => { oval(p, '#fffaf0', 6, 7, 4.4, 3.4); oval(p, '#fffaf0', 10, 4.4, 2.2, 2.2); p('#e8394a', 9, 1, 3, 2); p('#ff9a20', 12, 4); p(O, 10, 4); p('#ff9a20', 5, 10, 1, 2); p('#ff9a20', 8, 10, 1, 2); }, 13),
  chick: inked(10, p => { oval(p, '#ffe04a', 5, 5, 3, 3); p(O, 6, 4); p('#ff9a20', 8, 5); }, 10),
  mill: inked(22, p => { for (let k = 0; k < 13; k++) p('#fff0d8', 8 - (k >> 2), 9 + k, 6 + (k >> 2) * 2, 1); p('#e8604a', 8, 6, 6, 3); for (let k = 1; k < 8; k++) for (const [a, b] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) p('#a8642e', 10 + a * k, 8 + b * k, 2, 1); }, 23),
  ball: inked(10, p => { oval(p, '#e8394a', 5, 5, 3.6); p('#ffffff', 3, 3, 2, 1); }), paws: sheet(12, p => { for (const [x, y] of [[1, 7], [7, 1]]) { p('#5fae5a', x, y + 2, 3, 2); p('#5fae5a', x - 1, y, 1, 1); p('#5fae5a', x + 1, y - 1, 1, 1); p('#5fae5a', x + 3, y, 1, 1); } }),
  dog: inked(18, p => { oval(p, '#d99a5a', 8, 8, 5, 3); p('#d99a5a', 2, 4, 2, 4); for (const x of [4, 11]) p('#b87a40', x, 10, 2, 3); oval(p, '#d99a5a', 13, 5, 3, 3); p('#7a4a28', 10, 3, 2, 4); p(O, 15, 5); }, 15),
  hare: inked(12, p => { oval(p, '#fff6ec', 5, 9, 3.6, 3); oval(p, '#fff6ec', 8, 6, 2.4, 2.4); p('#fff6ec', 7, 1, 1, 4); p('#fff6ec', 9, 1, 1, 4); p(O, 9, 6); p('#ffb3c4', 1, 8, 2, 2); }, 14),
  sand: inked(22, p => { p('#e0a050', 1, 3, 20, 9); p('#ffe9b0', 3, 5, 16, 5); p('#e8394a', 6, 4, 3, 4); p('#2f7fe0', 13, 5, 4, 3); }, 14),
  lamp: inked(12, p => { p('#8a5a34', 5, 7, 2, 12); oval(p, '#ffb84a', 6, 5, 4, 4); p('#fff0a3', 4, 3, 3, 3); }, 20),
  hill: inked(48, p => { for (let k = 0; k < 26; k++) p('#8fa0b8', 23 - k * 0.8 | 0, 2 + k, 2 + (k * 0.8 | 0) * 2, 1); for (let k = 0; k < 26; k++) p('#a9b8cc', 23 - k * 0.8 | 0, 2 + k, (k * 0.8 | 0) + 1, 1); for (let k = 0; k < 9; k++) p('#ffffff', 23 - k * 0.8 | 0, 2 + k, 2 + (k * 0.8 | 0) * 2, 1); for (const x of [18, 23, 28]) p('#ffffff', x, 11, 2, 3); }, 30),
  boat: inked(24, p => { p('#8a5a34', 11, 2, 2, 13); for (let k = 0; k < 10; k++) p('#fffaf0', 13, 3 + k, 1 + k * 0.8 | 0, 1); for (let k = 0; k < 7; k++) p('#ffd23f', 10 - (k * 0.8 | 0), 5 + k, (k * 0.8 | 0) + 1, 1); p('#e8604a', 3, 15, 18, 2); p('#e8604a', 5, 17, 14, 2); }, 21),
  reed: sheet(8, p => { for (const x of [1, 4, 6]) { p('#3f9a5c', x, 3, 1, 7); p('#8a5a34', x, 1, 1, 3); } }, 10),
};
const AROUND = [   // what stands around in each place, common things more than once
  ['tree', 'bush', 'tulip', 'pink', 'bush', 'dog'], ['pink', 'tulip', 'pink', 'pink', 'bush', 'tree', 'hare'], ['carrots', 'carrots', 'cabbage', 'bush', 'apple', 'hare'], ['corn', 'corn', 'hay', 'hay', 'tree', 'dog'], ['paws', 'ball', 'tree', 'pink', 'dog', 'bush', 'paws'],
  ['house', 'house', 'tree', 'bush', 'tulip'], ['hen', 'chick', 'corn', 'bush', 'chick', 'apple'], ['tulip', 'tulip', 'mill', 'bush', 'pink', 'tree'], ['sand', 'tree', 'ball', 'bush', 'pink', 'apple'], ['fir', 'fir', 'rock', 'lamp', 'fir', 'hill'],
];
const thing = (g, name, x, y) => { const c = THING[name]; g.drawImage(c, Math.round(x - c.width / 2), Math.round(y - c.height)); };   // x, y: where it stands

// Puts things on free ground, from back to front. free(x, y, r): is there room?
function scatter(g, w, h, gap, seed, place, free) {
  for (let y = gap; y < h; y += gap) for (let x = gap / 2; x < w; x += gap) {
    const v = hash(seed, x | 0, y | 0) >>> 0, u = x + v % gap - gap / 2, z = y + (v >>> 6) % gap - gap / 2, list = AROUND[place(u, z)], name = list[(v >>> 12) % list.length], c = THING[name];
    if ((v >>> 18) % 100 < 72 && free(u, z - c.height / 2, c.width / 2)) thing(g, name, u, z);
  }
}

let ready;
// The whole world without the way. Drawn once.
export const world = () => ready ||= sheet(WORLD_W, (p, g) => {
  for (let y = 0; y < WORLD_H; y += 2) for (let x = 0; x < WORLD_W; x += 2) {
    const e = height(x, y), wave = noise(x * 0.5, y * 2, 9, 3) > 0.8;
    p(e < -1.6 ? wave ? '#7fcdf0' : '#6cc0ea' : e < -0.35 ? '#8fd8f2' : e < 0 ? '#e4f8fb' : e < 1 ? '#f6e4aa' : GROUND[placeOf(x, y)][noise(x, y, 13, 14) > 0.55 ? 1 : 0], x, y, 2, 2);
  }
  const way = DOORS.slice(1).flatMap((_, i) => Array.from({ length: 90 }, (_, k) => trail(i, k / 90)));
  for (const [x, y] of way) if (height(x, y) < 1) { p('#7a4a28', x - 13 | 0, y - 11 | 0, 26, 23); }   // bridges, wide enough for a split way
  for (const [x, y] of way) if (height(x, y) < 1) { p('#c98f5e', x - 12 | 0, y - 10 | 0, 24, 21); }
  for (const [x, y] of way) if (height(x, y) < 1 && (x + y | 0) % 5 === 0) p('#a8703f', x - 12 | 0, y - 10 | 0, 1, 21);
  const rooms = [...DOORS.slice(0, 10).map((_, i) => [...placeAt(i), PLACE_W / 2 + 14, PLACE_H / 2 + 16]), [DOORS[10][0], DOORS[10][1] - 14, 28, 24], [...HOLLOW, 20, 14]];
  const free = (x, y, r) => height(x, y + r) > 1.5 && height(x - r, y) > 1 && height(x + r, y) > 1 && y > 24 && !way.some(([u, v]) => Math.abs(u - x) < r + 13 && Math.abs(v - y) < r + 13) && !rooms.some(([u, v, a, b]) => Math.abs(u - x) < a + r && Math.abs(v - y) < b + r);
  scatter(g, WORLD_W, WORLD_H, 21, 77, placeOf, free);
  for (const [x, y] of [[16, 380], [526, 236], [150, 660], [525, 560]]) thing(g, 'boat', x, y);
  for (const [x, y] of [[150, 478], [232, 484], [300, 288], [372, 302], [176, 512]]) thing(g, 'reed', x, y);
  const [x, y] = DOORS[10]; thing(g, 'lamp', x - 20, y + 2); thing(g, 'lamp', x + 20, y + 2);   // the goal: a flag between lanterns
  p(O, x - 2, y - 32, 4, 32); p('#fffaf0', x - 1, y - 31, 2, 31); p(O, x + 2, y - 32, 18, 12); p('#ff7ab0', x + 2, y - 31, 17, 10); p('#ffd23f', x + 8, y - 28, 4, 4);
}, WORLD_H);

// The ground of one place, seen from close up. free: see scatter().
export function meadow(g, w, h, place, seed, free) {
  for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2) { g.fillStyle = GROUND[place][noise(x, y, 22, seed) > 0.55 ? 1 : 0]; g.fillRect(x, y, 2, 2); }
  scatter(g, w, h, 17, seed, () => place, free);
}
