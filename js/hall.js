// The end of act two: an open-plan office at night, drawn like the rooms of the old point-and-click adventures. It starts close to one PC, then the camera goes back
// until all 50 of them are in the picture. Every PC and every printer has a pace of its own: they fall one after the other, some crash first, one printer jams for good.
import { pen, write, wide } from './office.js';
import { hash } from './levels.js';

const O = '#1d1428', SIDE = 5, DEPTH = [0.4, 0.5, 0.63, 0.8, 1];   // desks left and right of the aisle. DEPTH: size of each row, from the back wall to the front
export const HALL_W = 512, HALL_H = 320;
const MID = HALL_W / 2, EYE = 104, FLOOR = 306, WALL = 0.33, PITCH = 45, AISLE = 28;   // where all lines meet, the floor in the front row, size of the back wall
const MESSAGE = ['YOU', 'HAVE', 'BEEN', 'PWNED'], LETTERS = MESSAGE.join('').length;
const PASS = 14, TYPED = 18, HOLD = 34, AWAY = 30, SPREAD = 90, ALL = HOLD + SPREAD + 40;   // pictures: one line of the printers, the message, close to the first PC, the way of the camera, until the last PC falls, until all is said
const FIRST = 4 * SIDE * 2 + 6, JAMMED = FIRST - 1, HICCUP = [150, 200];   // the PC it starts with, the printer next to it that jams for good, and when the first one jams for a moment
const odd = (k, salt, n) => (hash(k, salt, 91) >>> 4) % n;
const start = k => k === FIRST ? 0 : HOLD - 8 + Math.round((Math.abs(k % 10 - FIRST % 10) + (4 - Math.floor(k / 10)) * 2) / 14 * SPREAD * 0.6) + odd(k, 1, Math.round(SPREAD * 0.4));   // it spreads from desk to desk, but not evenly
const at = s => Math.round(EYE + (FLOOR - EYE) * s);
const jams = f => f >= HICCUP[0] && f < HICCUP[1];

// What is on a screen, f pictures after its PC was hit.
function monitor(p, k, f, s) {
  const say = (c, n) => {
    if (s === 1) return void MESSAGE.reduce((left, text, i) => { write(p, c, 16 - (wide(text) >> 1), 6 + i * 6, text.slice(0, Math.max(0, left))); return left - text.length; }, n);
    MESSAGE.forEach((text, i) => n >= (i + 1) * 4 && p(c, 16 - (wide(text) >> 1), 7 + i * 6, wide(text), 3));   // too far away to read
  };
  const back = c => p(c, 5, 5, 22, 25), again = f > 60 ? (f + odd(k, 2, 400)) % (260 + odd(k, 3, 160)) : 99, blink = odd(k, 4, 3) === 0 && f > 40 && f % 22 < 5;
  if (f < 0) {   // still somebody's work, or switched off
    const kind = odd(k, 5, 4);
    if (!kind) return back('#0c0914');
    if (kind === 1) { back('#0b0b2a'); for (let i = 0; i < 4; i++) p('#c9d3e6', 6 + (odd(k, 6 + i, 20) + Math.floor((f + 999) / 2) * (1 + i % 2)) % 20, 7 + odd(k, 11 + i, 20)); return; }   // the stars of a screen saver
    back('#1a4a5c'); p('#c9d3e6', 7, 8, 18, 14); p('#3f6df0', 7, 8, 18, 3); for (let i = 0; i < 3; i++) p('#8d9aa0', 9, 13 + i * 3, 13 - i * 3); return;
  }
  if (f < 3) return back(f % 2 ? '#0c0914' : '#e6fff0');   // it flickers
  if (again < 14 || f < 12 && odd(k, 7, 4) === 0 && k !== FIRST) { back('#1c2fb8'); for (let i = 0; i < 5; i++) p('#dfe6ff', 7, 8 + i * 4, 17 - i * i % 9); return; }   // a blue screen, now and then
  back('#0a1a12');
  if (!blink) say(k % 7 === 3 ? '#ffd447' : '#7deba8', again < 14 + LETTERS ? again - 14 : f - 3);
  if (f % 10 < 6) p('#7deba8', 24, 28, 2, 1);
}
// A printer in frame f after its first line. The paper climbs out and falls behind the desk.
function printer(p, k, f, all) {
  const stuck = k === JAMMED ? f > 40 : k === FIRST && jams(all), empty = k !== FIRST && odd(k, 8, 9) === 0, t = k === FIRST && all >= HICCUP[1] ? f - HICCUP[1] + HICCUP[0] : k === FIRST && jams(all) ? HICCUP[0] - TYPED : k === JAMMED ? Math.min(f, 40) : f;
  const shake = stuck && all % 6 < 2 ? 1 : 0, pace = 3 + odd(k, 9, 4), out = f < 0 || empty ? 2 : 4 + Math.floor(t / pace) % 15, X = 31 + shake;
  p(O, X, 24, 16, 11); p('#e0d5ba', X + 1, 25, 14, 9); p('#5f5646', X + 2, 28, 12, 2);
  p(stuck || empty && f > 0 ? all % 10 < 5 ? '#ff5a3c' : '#5a1a14' : '#7fbf1f', X + 12, 31, 2, 1);
  if (stuck) { p('#f6f1df', X + 2, 21, 10, 4); p('#f6f1df', X + 4, 17, 6, 4); p('#c9bfa2', X + 3, 19, 3, 2); p('#c9bfa2', X + 8, 22, 3, 2); p('#c9bfa2', X + 6, 17, 1, 5); return; }   // crumpled
  p('#f6f1df', X + 3, 25 - out, 10, out); for (let i = 2; i < out - 1; i += 3) p('#8f86a0', X + 4, 25 - out + i, i % 2 ? 7 : 5, 1);
  p(O, X + 2 + (f < 0 || empty ? 0 : Math.abs((t * 2 + k) % 18 - 9)), 24, 3, 2);
}
function desk(p, k, f, all, s) {
  p(O, 0, 34, 46, 10); p('#a87848', 1, 35, 44, 3); p('#c99a62', 1, 35, 44, 1); p('#7a5230', 1, 38, 44, 5); p(O, 1, 43, 44, 13); p('#4c3427', 2, 43, 42, 12);
  p('#6b4a35', 30, 44, 13, 11); for (const y of [45, 50]) { p('#7a5640', 31, y, 11, 4); p('#d9b35a', 35, y + 1, 3, 1); }
  p(O, 9, 33, 14, 3); p('#b8ab8c', 10, 33, 12, 2);
  p(O, 2, 2, 28, 31); p('#e0d5ba', 3, 3, 26, 29); p('#fff8e6', 3, 3, 26, 1); p('#b8ab8c', 28, 4, 1, 28); p('#b8ab8c', 3, 31, 26, 1); p(O, 4, 4, 24, 27);
  monitor(p, k, f, s);
  printer(p, k, f - TYPED, all);
  const thing = odd(k, 10, 5);   // everybody has something on the desk
  if (thing === 0) { p(O, 24, 36, 5, 5); p('#d8361f', 25, 36, 3, 4); } else if (thing === 1) { p('#2f9a5e', 1, 28, 3, 5); p('#6be39a', 0, 30, 2, 2); p('#a04a2a', 1, 33, 3, 3); } else if (thing === 2) p('#ffd447', 25, 24, 4, 4); else if (thing === 3) { p('#f6f1df', 3, 36, 8, 2); p('#c9bfa2', 5, 37, 8, 1); }
  if (odd(k, 12, 3)) { const x = 8 + odd(k, 13, 9); p(O, x, 38, 16, 14); p(['#6a2f86', '#23489a', '#8a3a2c'][k % 3], x + 1, 39, 14, 12); p('#ffffff22', x + 1, 39, 14, 1); p(O, x + 6, 52, 4, 5); p(O, x + 2, 57, 12, 2); }   // the chair
  if (f >= 0) p('#7deba81c', -1, 36, 32, 8);   // the screen shines on the desk
}
// The night watchman comes in, stops, and has seen enough.
const WATCH = 96, STOP = 150;
function guard(p, f) {
  const step = f < STOP && f % 6 < 3 ? 1 : 0;
  p('#0000004d', -8, -1, 17, 3); p(O, -5, -14, 4, 14 - step); p(O, 1, -14, 4, 13 + step); p('#23345c', -4, -14, 3, 12 - step); p('#23345c', 1, -14, 3, 11 + step);
  p(O, -7, -31, 14, 18); p('#3a5590', -6, -30, 12, 16); p('#5f7dc0', -6, -30, 12, 2); p('#ffd447', 2, -27, 2, 2); p(O, 0, -30, 1, 16); p(O, -6, -16, 12, 2);
  p(O, -5, -42, 10, 12); p('#e0a878', -4, -38, 8, 7); p('#23345c', -5, -42, 10, 4); p(O, -6, -39, 12, 1); p(O, -2, -36); p(O, 2, -36); if (f >= STOP) p(O, -1, -33, 3, 2);
  const up = f >= STOP ? 8 : 0; p('#3a5590', 6, -29 - up / 2, 3, 9); p(O, 7, -22 - up, 5, 3); p('#fff2b0', 12, -22 - up, 2, 3);
}
function checker(g, c, x, y, w, h, step) {   // two colours that melt into each other, as with 16 colours
  g.fillStyle = c;
  for (let v = 0; v < h; v++) for (let u = v % 2 * (step >> 1); u < w; u += step) g.fillRect(x + u, y + v, 1, 1);
}
function shape(g, c, ...points) { g.fillStyle = c; g.beginPath(); points.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.fill(); }
const edge = (side, s) => Math.round(MID + side * (SIDE * PITCH + AISLE + 6) * s), TOP = -132, high = s => Math.round(EYE + TOP * s);   // the walls and the ceiling, in the size of a row

// Everything that never moves: the empty room.
function room(g) {
  const p = pen(g), [l, r] = [-1, 1].map(d => edge(d, WALL)), t = high(WALL), b = at(WALL), F = 1.4;
  p('#241a3c', 0, 0, HALL_W, HALL_H);
  shape(g, '#1b142e', [l, t], [r, t], [edge(1, F), high(F)], [edge(-1, F), high(F)]);
  shape(g, '#2b2030', [l, b], [r, b], [edge(1, F), at(F)], [edge(-1, F), at(F)]);
  shape(g, '#2c2148', [l, t], [l, b], [edge(-1, F), at(F)], [edge(-1, F), high(F)]);
  shape(g, '#33264f', [r, t], [r, b], [edge(1, F), at(F)], [edge(1, F), high(F)]);
  g.strokeStyle = '#231a29'; g.lineWidth = 1;   // carpet tiles
  for (let k = -8; k <= 8; k++) { g.beginPath(); g.moveTo(MID + k * 34 * WALL, b); g.lineTo(MID + k * 34 * F, at(F)); g.stroke(); }
  for (let s = WALL; s < F; s *= 1.13) p('#231a29', edge(-1, s), at(s), edge(1, s) - edge(-1, s), 1);
  for (const [x, u] of [[-0.62, 0.34], [0, 0.34], [0.62, 0.34]]) for (const [q, v] of [[0.4, 0.47], [0.56, 0.68], [0.82, 1.0]]) {   // lamps in the ceiling, one of them still on
    const on = x === 0.62 && q === 0.4, X = (a, s) => MID + a * SIDE * PITCH * s;
    shape(g, on ? '#e6ecee' : '#2a2142', [X(x - u / 2, q), high(q)], [X(x + u / 2, q), high(q)], [X(x + u / 2, v), high(v)], [X(x - u / 2, v), high(v)]);
  }
  for (const [q, v] of [[0.38, 0.46], [0.51, 0.62], [0.69, 0.85], [0.94, 1.15]]) {   // tall windows on the left, and the moon on the floor
    const W = (s, a) => [edge(-1, s), EYE + a * s];
    shape(g, O, W(q * 0.985, -98), W(v * 1.015, -98), W(v * 1.015, 44), W(q * 0.985, 44)); shape(g, '#0d1b3a', W(q, -92), W(v, -92), W(v, 38), W(q, 38)); shape(g, '#16305f', W(q, -10), W(v, -10), W(v, 38), W(q, 38));
    const m = (q + v) / 2, [mx] = W(m, 0); for (let k = 0; k < 6; k++) { const s = q + (v - q) * (k + 0.5) / 6, [x] = W(s, 0), up = (12 + k * 17 % 26) * s; p('#070f22', x - 2 * s, EYE + 38 * s - up, 6 * s, up); p('#ffd447', x, EYE + 38 * s - up * 0.7, 1, 1 + s); p('#c9d3e6', x, EYE - (40 + k * 23 % 48) * s); }
    p('#5e3f34', mx, EYE - 92 * m, 2 * m, 130 * m);
    shape(g, '#5f7dc01f', [edge(-1, q) + 6, at(q)], [edge(-1, v) + 6, at(v)], [edge(-1, v) + 120 * v, at(v * 1.08)], [edge(-1, q) + 120 * q, at(q * 1.08)]);
  }
  p('#372a56', l, t, r - l, b - t); checker(g, '#2f244a', l, t, r - l, 12, 2); checker(g, '#40325f', l, b - 22, r - l, 14, 4); p('#1a1226', l, b - 3, r - l, 3);   // the back wall
  p(O, l + 12, b - 45, 24, 45); p('#6b4a35', l + 14, b - 43, 20, 43); p('#7f5a42', l + 16, b - 40, 16, 15); p('#7f5a42', l + 16, b - 21, 16, 16); p('#ffd447', l + 30, b - 22, 2, 2);   // the door
  p(O, l + 14, b - 56, 20, 9); p('#1f7f4a', l + 15, b - 55, 18, 7); write(p, '#c8ffe0', l + 17, b - 54, 'EXIT');
  p(O, l + 46, t + 20, 58, 25); p('#e6ecee', l + 47, t + 21, 56, 23); p('#8d9aa0', l + 50, t + 45, 50, 1); write(p, '#23489a', l + 50, t + 24, 'DAYS SINCE'); write(p, '#23489a', l + 50, t + 32, 'LAST HACK');   // the whiteboard
  p(O, r - 23, b - 27, 13, 27); p('#d6e6f0', r - 22, b - 15, 11, 14); p('#7fb8e6', r - 21, b - 26, 9, 11); p('#c4e4ff', r - 20, b - 25, 2, 8); p('#d8361f', r - 20, b - 12, 2, 2); p('#3f6df0', r - 16, b - 12, 2, 2);   // water
  p(O, MID + 40, t + 12, 11, 11); p('#f6f1df', MID + 41, t + 13, 9, 9); p(O, MID + 45, t + 14, 1, 4); p(O, MID + 45, t + 17, 3, 1);
  const poster = (s, v, c, d) => { const x = edge(1, s), u = edge(1, v); shape(g, O, [x, EYE - 72 * s], [u, EYE - 72 * v], [u, EYE - 8 * v], [x, EYE - 8 * s]); shape(g, c, [x + 2, EYE - 68 * s], [u - 2, EYE - 68 * v], [u - 2, EYE - 12 * v], [x + 2, EYE - 12 * s]); shape(g, d, [x + 3, EYE - 26 * s], [(x + u) / 2, EYE - 56 * (s + v) / 2], [u - 3, EYE - 26 * v]); };
  poster(0.44, 0.52, '#23489a', '#7fa4ff'); poster(0.6, 0.72, '#8a3a2c', '#ffd447'); poster(0.84, 1.0, '#1f7f73', '#c8ffe0');
}
function plant(p) {
  p(O, -9, -16, 18, 16); p('#a04a2a', -8, -15, 16, 14); p('#c8643c', -8, -15, 16, 3);
  for (const [x, y, w, h] of [[-2, -52, 4, 38], [-14, -44, 5, 18], [-10, -34, 8, 6], [9, -48, 5, 20], [4, -36, 8, 6], [-8, -58, 6, 14], [4, -60, 6, 16]]) { p('#14532f', x - 1, y - 1, w + 2, h + 2); p('#2f9a5e', x, y, w, h); p('#6be39a', x, y, 1, h); }
}
function hall(g, back, f) {
  g.drawImage(back, 0, 0);
  const scaled = (x, y, s) => (c, u, v, w = 1, h = 1) => { const [a, b, d, e] = [x + u * s, y + v * s, x + (u + w) * s, y + (v + h) * s].map(Math.round); g.fillStyle = c; g.fillRect(a, b, Math.max(1, d - a), Math.max(1, e - b)); };
  const p = pen(g), days = write.bind(null, p, f < TYPED ? '#1f7f4a' : '#d8361f'); days(edge(-1, WALL) + 92, high(WALL) + 32, f < TYPED ? '412' : '0');
  const s = WALL + 0.02 + Math.min(1, Math.max(0, f - WATCH) / (STOP - WATCH)) * 0.24, watch = () => {
    if (f < WATCH) return;
    shape(g, '#fff2b024', [MID + 13 * s, at(s) - 24 * s], [MID + 120 * s, at(s * 1.35)], [MID + 20 * s, at(s * 1.5)]);
    guard(scaled(MID, at(s), s * 1.25), f);
  };
  plant(scaled(edge(-1, 0.37) + 9, at(0.37), 0.6));
  DEPTH.forEach((q, row) => {
    if (s < q && (!row || s >= DEPTH[row - 1])) watch();
    const fallen = Array.from({ length: SIDE * 2 }, (_, x) => f >= start(row * 10 + x));
    for (let x = 0; x < SIDE * 2; x++) {
      const k = row * SIDE * 2 + x, left = x < SIDE ? -AISLE - (SIDE - x) * PITCH : AISLE + (x - SIDE) * PITCH, X = MID + left * q, Y = at(q);
      if (fallen[x]) shape(g, '#7deba814', [X, Y], [X + 40 * q, Y], [X + 52 * q, Y + 15 * q], [X - 12 * q, Y + 15 * q]);   // the light of the screen on the floor
      desk(scaled(X, Y - 56 * q, q), k, f - start(k), f, q);
    }
  });
  if (f > STOP + 4 && f < STOP + 60) {   // he talks as they did in those days: letters over the head
    const text = f < STOP + 32 ? 'OH NO.' : 'NOT AGAIN.', x = MID - wide(text), y = Math.round(at(s) - 74 * s);
    for (const [u, v] of [[-1, 0], [1, 0], [0, -1], [0, 1], [2, 1], [1, 2]]) write(p, O, x + u, y + v, text, 2);
    write(p, '#8fd0ff', x, y, text, 2);
  }
}
// Plays on a canvas for as long as it is on the page. Without motion: the whole office at once. line: the printer in front starts a line, with the text and how often it did so before. The others stay silent, one is enough.
export function playHall(canvas, still, line) {
  const g = canvas.getContext('2d'), make = () => Object.assign(document.createElement('canvas'), { width: HALL_W, height: HALL_H }), all = make(), a = all.getContext('2d'), back = make();
  canvas.width = HALL_W * 2; canvas.height = HALL_H * 2;
  room(back.getContext('2d'));
  const show = f => {
    const t = Math.min(1, Math.max(0, (f - HOLD) / AWAY)), far = t * t * (3 - 2 * t), zoom = 6 ** (1 - far), w = HALL_W / zoom, h = HALL_H / zoom;
    const x = MID + AISLE + (FIRST % 10 - SIDE + 0.5) * PITCH - w / 2, y = FLOOR - 36 - h / 2;
    hall(a, back, f);
    g.imageSmoothingEnabled = false;
    g.drawImage(all, Math.max(0, Math.min(HALL_W - w, x)), Math.max(0, Math.min(HALL_H - h, y)), w, h, 0, 0, canvas.width, canvas.height);
  };
  if (still || matchMedia('(prefers-reduced-motion: reduce)').matches) return show(ALL + 70);
  let f = 0, lines = 0;
  show(f);
  const timer = setInterval(() => {
    if (!canvas.isConnected) return clearInterval(timer);
    show(++f);
    if (f >= TYPED && f % PASS === 0 && !jams(f)) line(MESSAGE.join(' '), lines++);
  }, 100);
}
