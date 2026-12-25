// Pictures of the world: the map of act three with its blinking PCs, and the turning globe of the closing scene.
import { pen, write, wide } from './office.js';
import { REGIONS, CELLS, CENTRES, WIDE, HIGH } from './world.js';
import { hash } from './levels.js';

const O = '#0b1020', PIECE = 3;   // pixels of a cell
export const MAP_W = WIDE * PIECE, MAP_H = HIGH * PIECE;
const LAND = { far: ['#3a4660', '#2c374e'], won: ['#1f6b4a', '#17523a'], marked: ['#c08a2a', '#94681c'] };
const lamp = (x, y, f) => (hash(x, y, 5) >>> 3) % 6 === 0 && (f + (hash(x, y, 9) >>> 3) % 9) % 9 < 6;   // one of the many PCs in a region that is ours, blinking at its own pace
function pc(p, x, y, on, f) {
  p(O, x - 5, y - 5, 11, 9); p(on ? '#e0d5ba' : '#7d8296', x - 4, y - 4, 9, 7); p(on && f % 8 < 5 ? '#6be39a' : on ? '#2f9a5e' : '#1b2133', x - 3, y - 3, 7, 5); p(O, x - 3, y + 4, 7, 2); p(on ? '#b8ab8c' : '#5f6478', x - 2, y + 4, 5, 1);
}
// taken: regions in the order they fell. marked: the one that is picked. f: the time. fresh: pictures since the last one fell, it spreads from the middle.
export function drawWorld(g, { taken, marked, f, fresh = Infinity }) {
  const p = pen(g), won = new Set(taken), last = taken.at(-1);
  p('#101a33', 0, 0, MAP_W, MAP_H);
  for (let x = 0; x < MAP_W; x += 33) p('#16223f', x, 0, 1, MAP_H);
  for (let y = 18; y < MAP_H; y += 33) p('#16223f', 0, y, MAP_W, 1);
  CELLS.forEach((row, y) => row.forEach((c, x) => {
    if (c < 0) return;
    const [u, v] = CENTRES[c], ours = won.has(c) && (c !== last || Math.hypot(x - u, y - v) < fresh * 1.5), [light, dark] = LAND[c === marked ? 'marked' : ours ? 'won' : 'far'], X = x * PIECE, Y = y * PIECE;
    p(light, X, Y, PIECE, PIECE);
    if ((row[x + 1] ?? c) !== c) p(dark, X + 2, Y, 1, PIECE);
    if ((CELLS[y + 1]?.[x] ?? c) !== c) p(dark, X, Y + 2, PIECE, 1);
    if (ours && lamp(x, y, f)) p('#7deba8', X + 1, Y + 1);
  }));
  taken.slice(1).forEach((to, i) => {   // orders on their way from one to the next
    const [a, b] = [CENTRES[taken[i]], CENTRES[to]], t = (f + i * 7) % 40 / 24;
    if (t < 1) p('#c8ffe0', Math.round((a[0] + (b[0] - a[0]) * t) * PIECE), Math.round((a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * 5) * PIECE), 2, 2);
  });
  REGIONS.forEach((_, i) => pc(p, CENTRES[i][0] * PIECE + 1, CENTRES[i][1] * PIECE + 1, won.has(i) && (i !== last || fresh > 3), f + i * 3));
}

// ---------- The end ----------
const SCENE_W = 320, SCENE_H = 200, R = 74, MID = [160, 88], TURN = 2.4, HIT = 5, WAIT = 14;   // degrees and pictures: the globe per picture, from one region to the next
const TEXT = 'HELLO, WORLD!';
const row = lat => Math.floor((1.25 * Math.log(Math.tan(Math.PI / 4 + 0.4 * 79 * Math.PI / 180)) - 1.25 * Math.log(Math.tan(Math.PI / 4 + 0.4 * lat))) / (2 * Math.PI / WIDE));   // the rows of the map, 79 degrees north at the top
const CUT = [57, 6];   // empty rows of the sea that the map leaves out
const cellAt = (lat, lon) => { let y = row(lat); if (y >= CUT[0]) y = Math.max(CUT[0], y - CUT[1]); return y < 0 ? -1 : CELLS[Math.min(y, HIGH - 1)][Math.floor(((lon / 360 + 0.5) % 1 + 1) % 1 * WIDE)]; };
// Every pixel of the globe: place, latitude, and how far it lies to the east.
const ball = (R) => Array.from({ length: (R * 2) ** 2 }, (_, i) => {
  const x = i % (R * 2) - R + 0.5, y = Math.floor(i / (R * 2)) - R + 0.5, d = Math.hypot(x, y) / R;
  if (d >= 1) return;
  const lat = Math.asin(-y / R), z = Math.sqrt(1 - d * d);
  return { x: Math.floor(x), y: Math.floor(y), lat, lon: Math.atan2(x / R, z) * 180 / Math.PI, light: z + -x / R * 0.4 - y / R * 0.2 };
}).filter(Boolean);
// A small picture of it, for the head of the map.
let small;
export function earth() {
  if (small) return small;
  small = Object.assign(document.createElement('canvas'), { width: 44, height: 44 });
  const p = pen(small.getContext('2d'));
  for (const { x, y } of ball(22)) p(O, x + 22, y + 22);
  for (const { x, y, lat, lon, light } of ball(20)) p(cellAt(lat, lon + 15) < 0 ? light < 0.4 ? '#16305f' : '#23489a' : light < 0.4 ? '#1f7f4a' : '#6be39a', x + 22, y + 22);
  return small;
}
function space(g, dots, order, f) {
  const p = pen(g), end = WAIT + order.length * HIT, turn = -100 + f * TURN;
  p('#07060f', 0, 0, SCENE_W, SCENE_H);
  for (let k = 0; k < 90; k++) { const v = hash(k, 77) >>> 1; p((v + f) % 23 ? ['#5b5478', '#8d86a8', '#c9d3e6'][k % 3] : '#ffffff', v % SCENE_W, (v >> 10) % SCENE_H); }
  for (const { x, y, lat, lon, light } of dots) {
    const c = cellAt(lat, lon + turn), when = order.indexOf(c), hit = when >= 0 && f >= WAIT + when * HIT, new_ = hit && f < WAIT + when * HIT + 4, dim = light < 0.35 + (x + y & 1) * 0.12;
    const cell = Math.floor(lat * 21), spot = hit && (hash(cell, Math.floor((lon + turn) / 2.7), 3) >>> 3) % 5 === 0 && (f + cell) % 7 < 5;
    p(new_ ? '#c8ffe0' : spot ? '#7deba8' : c < 0 ? dim ? '#0c1730' : '#16305f' : hit ? dim ? '#14402c' : '#1f7f4a' : dim ? '#262c40' : '#46526e', MID[0] + x, MID[1] + y);
  }
  for (const [k, far, speed] of [[0, 92, 0.05], [1, 100, -0.035], [2, 86, 0.028]]) {   // satellites, in front of the globe and behind it
    const a = f * speed + k * 2.1, x = Math.round(MID[0] + Math.cos(a) * far), y = Math.round(MID[1] + Math.sin(a) * far * 0.3 + (k - 1) * 14);
    if (Math.sin(a) < 0 && Math.hypot(x - MID[0], y - MID[1]) < R) continue;
    p('#3f6df0', x - 6, y - 1, 4, 3); p('#3f6df0', x + 3, y - 1, 4, 3); p('#c9d3d8', x - 1, y - 2, 3, 5); p(f % 10 < 5 ? '#ff5a3c' : '#5a1a14', x, y - 3);
  }
  const typed = TEXT.slice(0, Math.max(0, Math.floor((f - end) / 2))), x = SCENE_W / 2 - Math.round(wide(TEXT) * 1.5);
  write(p, '#7deba8', x, 176, typed, 3);
  if (f % 8 < 5) p('#7deba8', x + (typed ? wide(typed) + 2 : 0) * 3, 176, 9, 15);
}
// Plays on a canvas for as long as it is on the page. Without motion: the finished picture. order: the regions as they fell.
export function playWorld(canvas, still, order) {
  const g = canvas.getContext('2d'), dots = ball(R), end = WAIT + order.length * HIT + TEXT.length * 2 + 2;
  canvas.width = SCENE_W; canvas.height = SCENE_H;
  if (still || matchMedia('(prefers-reduced-motion: reduce)').matches) return space(g, dots, order, end);
  let f = 0;
  space(g, dots, order, f);
  const timer = setInterval(() => canvas.isConnected ? space(g, dots, order, ++f) : clearInterval(timer), 100);
}
