// The office we break into: as the map of the whole way (the desk above, the open PC below), and as the closing scene.
const O = '#1d1428';   // outline
export const pen = g => (c, x, y, w = 1, h = 1) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
const box = (p, c, lit, dark, x, y, w, h) => { p(O, x - 1, y - 1, w + 2, h + 2); p(c, x, y, w, h); p(lit, x, y, w, 1); p(dark, x, y + h - 2, w, 2); };
const cream = (p, ...at) => box(p, '#e0d5ba', '#fff8e6', '#b8ab8c', ...at);

// Letters for the message, three pixels wide and five high. The W needs five.
const FONT = { ',': ['00', '00', '00', '01', '10'], '!': ['1', '1', '1', '0', '1'], G: ['011', '100', '101', '101', '011'], K: ['101', '101', '110', '101', '101'], L: ['100', '100', '100', '100', '111'], X: ['101', '101', '010', '101', '101'], R: ['110', '101', '110', '101', '101'], 0: ['111', '101', '101', '101', '111'], 1: ['010', '110', '010', '010', '111'], 2: ['110', '001', '010', '100', '111'], 4: ['101', '101', '111', '001', '001'], '.': ['0', '0', '0', '0', '1'], Y: ['101', '101', '111', '010', '010'], O: ['111', '101', '101', '101', '111'], U: ['101', '101', '101', '101', '111'], V: ['101', '101', '101', '101', '010'], A: ['010', '101', '111', '101', '101'], B: ['110', '101', '110', '101', '110'], C: ['011', '100', '100', '100', '011'], D: ['110', '101', '101', '101', '110'], E: ['111', '100', '110', '100', '111'], H: ['101', '101', '111', '101', '101'], I: ['111', '010', '010', '010', '111'], N: ['110', '101', '101', '101', '101'], P: ['110', '101', '110', '100', '100'], S: ['011', '100', '010', '001', '110'], T: ['111', '010', '010', '010', '010'], W: ['10101', '10101', '10101', '10101', '01010'] };
const MESSAGE = ['THIS PC', 'HAS BEEN', 'PWNED'];
export const wide = text => [...text].reduce((w, c) => w + (FONT[c]?.[0].length || 3) + 1, -1);
export function write(p, colour, x, y, text, z = 1) {
  for (const c of text) { FONT[c]?.forEach((line, v) => [...line].forEach((on, u) => +on && p(colour, x + u * z, y + v * z, z, z))); x += ((FONT[c]?.[0].length || 3) + 1) * z; }
}

function sky(p, x, y, w, h) {   // the window: night over the city
  p(O, x - 3, y - 3, w + 6, h + 6); p('#5e3f34', x - 2, y - 2, w + 4, h + 4); p('#0d1b3a', x, y, w, h); p('#122345', x, y + (h >> 1), w, h >> 1);
  for (const [a, b] of [[7, 5], [20, 12], [31, 4], [w - 9, 18], [w - 22, 7]]) p('#c9d3e6', x + a, y + b);
  p('#fff2b0', x + w - 16, y + 4, 7, 9); p('#fff2b0', x + w - 17, y + 5, 9, 7);
  for (let a = 0, k = 0; a < w; a += 9) {
    const q = 10 + a * 7 % 13;
    p('#070f22', x + a, y + h - q, Math.min(8, w - a), q);
    for (let b = 2; b < q - 2; b += 4) if (++k % 3 === 0 && a + 4 < w) p('#ffd447', x + a + 2 + k % 2 * 2, y + h - q + b, 2, 2);
  }
}
function isdnBox(p, x, y, s, lamp = true) {
  box(p, '#f4f7f8', '#ffffff', '#c9d3d8', x, y, s, s); const a = Math.round(s * 0.14), b = Math.round(s * 0.55), w = Math.round(s * 0.28);
  for (const [q, on] of [[x + a, lamp], [x + b, true]]) { p(on ? '#6be39a' : '#1f7f4a', q, y + 4, 4, 2); p(O, q, y + (s >> 1), w, w); for (let k = 1; k < w - 1; k += 2) p('#ffd447', q + k, y + (s >> 1), 1, 2); }
}

// ---------- The map ----------
export const ART_W = 172, ART_H = 300;
// The stops in the order of the worlds: middle, width and height of the part, and where its number goes.
export const STOPS = [
  { at: [22, 80], size: [30, 30], tag: [22, 68] }, { at: [62, 254], size: [80, 21], tag: [62, 254] }, { at: [87, 181], size: [32, 32], tag: [87, 181] }, { at: [62, 232], size: [80, 21], tag: [62, 232] }, { at: [137, 263], size: [28, 32], tag: [137, 251] },
  { at: [76, 133], size: [66, 21], tag: [66, 133] }, { at: [130, 133], size: [21, 24], tag: [130, 138] }, { at: [62, 210], size: [80, 21], tag: [62, 210] }, { at: [149, 98], size: [38, 34], tag: [149, 90] }, { at: [95, 71], size: [64, 64], tag: [95, 42] },
];
// Our way in: one cable from stop to stop, the first one comes from outside. Later ones lie below.
const CABLES = [
  [[17, 36], [17, 67]], [[14, 93], [14, 104], [8, 104], [8, 254], [22, 254]], [[101, 254], [116, 254], [116, 176], [101, 176]], [[101, 186], [109, 186], [109, 232], [101, 232]], [[101, 237], [122, 237], [122, 262], [125, 262]],
  [[137, 277], [137, 286], [159, 286], [159, 148], [76, 148], [76, 141]], [[108, 133], [123, 133]], [[137, 130], [166, 130], [166, 210], [101, 210]], [[22, 210], [3, 210], [3, 112], [131, 112]], [[149, 82], [149, 72], [127, 72]],
];
function cable(p, points, lit) {
  for (const [c, r] of [[O, 2], [lit ? '#7deba8' : '#5b4a74', 1]]) points.slice(1).forEach(([u, v], k) => { const [x, y] = points[k]; p(c, Math.min(x, u) - r, Math.min(y, v) - r, Math.abs(x - u) + r * 2 + 1, Math.abs(y - v) + r * 2 + 1); });
}
const grey = c => { const [r, g, b] = [1, 3, 5].map(k => parseInt(c.slice(k, k + 2), 16)), v = Math.round((r * 0.3 + g * 0.59 + b * 0.11) * 0.62); return `rgb(${v}, ${v}, ${v})`; };
// w, h: size of the picture, at least that of the art. now: the stop the player is at, from 0. The rest of the room fills what is left.
export function office(g, w, h, now) {
  const ox = w - ART_W >> 1, top = h - ART_H, p = pen(g), wall = top + 106, part = k => k > now ? (c, ...at) => p(grey(c), ...at) : p, pc = part(1), board = part(2), disk = part(4), keys = part(5), mouse = part(6), printer = part(8), screen = part(9);   // parts we have not reached yet are monochrome
  g.save();
  p('#2d2140', 0, 0, w, wall); for (let y = 0; y < wall; y += 12) p('#30244a', 0, y, w, 1); p('#231938', 0, wall - 5, w, 5);
  p(O, 0, wall, w, 46); p('#a87848', 0, wall + 1, w, 38); p('#c99a62', 0, wall + 1, w, 1); for (const y of [14, 27]) p('#9c6e40', 0, wall + y, w, 1); p('#7a5230', 0, wall + 39, w, 5);   // desk
  p('#1a1226', 0, wall + 46, w, h);
  g.translate(ox, top);
  sky(p, 8, 14, 46, 40); p('#5e3f34', 30, 14, 2, 40); p(O, 16, 24, 3, 30); p('#7a5230', 17, 24, 1, 30); p('#7a5230', 12, 28, 11, 1);   // the pole outside, where the line comes from
  // the PC, open at the side: back on the left, drives on the right
  pc(O, 17, 155, 138, 142); pc('#b8ab8c', 18, 156, 136, 140); pc('#e0d5ba', 18, 156, 136, 2); pc('#241a33', 23, 161, 126, 130);
  board(O, 51, 163, 72, 126); board('#14532f', 52, 164, 70, 124); board('#1f7f4a', 52, 164, 70, 1);
  for (const [x, y, u, v] of [[56, 200, 40, 1], [56, 200, 1, 80], [70, 196, 1, 84], [56, 280, 60, 1], [104, 266, 1, 20], [82, 270, 30, 1]]) board('#2f9a5e', x, y, u, v);
  box(board, '#9fb0b8', '#e6ecee', '#6b7a82', 25, 163, 23, 27); board(O, 29, 168, 15, 15); board('#c9d3d8', 36, 170, 1, 11); board('#c9d3d8', 31, 175, 11, 1);   // power supply
  for (const x of [56, 63]) { board(O, x - 1, 165, 6, 32); board('#1f7f73', x, 166, 4, 30); for (let k = 0; k < 4; k++) board('#4a4358', x + 1, 168 + k * 7, 2, 4); }   // memory
  board(O, 73, 167, 29, 29); board('#8d9aa0', 75, 169, 25, 25); for (let k = 0; k < 5; k++) board('#c9d3d8', 76 + k * 5, 169, 2, 25);   // processor
  cream(board, 126, 164, 22, 10); board(O, 128, 168, 18, 2); cream(board, 126, 180, 22, 10); board(O, 129, 184, 16, 2); board('#3f6df0', 132, 184, 9, 2);   // CD and floppy drive
  box(disk, '#8d9aa0', '#e6ecee', '#4b5a60', 126, 249, 22, 27); disk('#c9d3d8', 128, 252, 17, 17); disk(O, 135, 259, 3, 3); disk('#4b5a60', 138, 255, 8, 2); disk('#d8361f', 143, 271, 3, 2);   // hard disk
  const card = (p, y, c, lit, chips) => { p(O, 23, y - 1, 78, 15); p(c, 24, y, 76, 12); p(lit, 24, y, 76, 1); for (let x = 54; x < 96; x += 3) p('#ffd447', x, y + 11, 2, 2); p('#c9d3d8', 21, y - 2, 3, 16); for (const [x, q] of chips) { p('#1d1830', x, y + 3, q, 5); p('#8d9aa0', x, y + 2, q, 1); } };
  card(part(7), 204, '#7a1f2c', '#e5636e', [[32, 12], [76, 8], [88, 8]]); card(part(3), 226, '#23489a', '#7fa4ff', [[34, 9], [76, 14]]); card(pc, 248, '#1f7f4a', '#6be39a', [[34, 14], [78, 10]]);
  for (let k = CABLES.length - 1; k > now; k--) cable(p, CABLES[k], false);
  for (let k = Math.min(now, CABLES.length - 1); k >= 0; k--) cable(p, CABLES[k], true);
  isdnBox(p, 10, 68, 24);
  screen(O, 78, 102, 34, 15); screen('#b8ab8c', 79, 102, 32, 14); cream(screen, 64, 40, 62, 62); screen(O, 69, 46, 52, 44); screen('#0a1a12', 71, 48, 48, 40); for (let y = 48; y < 88; y += 2) screen('#0d2418', 71, y, 48, 1); screen('#c9bfa2', 66, 94, 58, 3);
  if (now >= STOPS.length) MESSAGE.forEach((text, k) => write(p, '#7deba8', 95 - (wide(text) >> 1), 56 + k * 9, text));
  else for (const [y, w] of [[54, 22], [60, 34], [66, 16], [78, 4]]) screen('#2f6b4c', 76, y, w, 2);   // still somebody else's work
  printer('#f6f1df', 137, 72, 24, 12); cream(printer, 132, 84, 34, 26); printer(O, 136, 89, 26, 3); printer('#f6f1df', 139, 102, 20, 20); for (let k = 0; k < 4; k++) printer('#8d9aa0', 142, 106 + k * 4, 14, 1);
  cream(keys, 44, 126, 64, 14); for (let y = 0; y < 3; y++) for (let k = 0; k < 12; k++) keys('#8f8367', 47 + k * 5 + y % 2, 128 + y * 4, 4, 2);
  mouse(O, 123, 123, 14, 20); mouse('#e0d5ba', 124, 124, 12, 18); mouse('#fff8e6', 124, 124, 12, 1); mouse('#8f8367', 124, 131, 12, 1); mouse('#8f8367', 129, 124, 1, 7);
  g.restore();
}

// ---------- The end ----------
export const SCENE_W = 320, SCENE_H = 200;
const PASS = 14;    // pictures the print head takes from one side to the other
const TYPED = 20;   // pictures until the message stands on the screen
function scene(g, f) {
  const p = pen(g);
  p('#2d2140', 0, 0, SCENE_W, SCENE_H); for (let y = 0; y < 132; y += 12) p('#30244a', 0, y, SCENE_W, 1);
  p('#231938', 0, 128, SCENE_W, 6); p('#3b2723', 0, 134, SCENE_W, 66); for (const y of [148, 164, 182]) p('#33211e', 0, y, SCENE_W, 1);
  sky(p, 16, 16, 74, 62); p('#5e3f34', 52, 16, 2, 62); p('#5e3f34', 12, 80, 82, 4);
  ['#33254a', '#3a2a52', '#432f5c'].forEach((c, k) => p(c, 124 + k * 5, 14 + k * 4, 132 - k * 10, 104 - k * 4));   // glow of the screen
  p(O, 101, 63, 3, 70); p('#1f7f73', 102, 63, 1, 70); isdnBox(p, 94, 44, 20, f % 16 < 8);
  p(O, 232, 49, 74, 5); p('#7a5230', 233, 50, 72, 3); ['#c22a1c', '#3f6df0', '#1f7f4a', '#e0d5ba', '#6a2f86', '#3f6df0', '#c22a1c'].forEach((c, k) => { p(O, 236 + k * 8, 25, 8, 24); p(c, 237 + k * 8, 26, 6, 23); p('#fff8e6', 238 + k * 8, 30, 4, 6); });
  p(O, 295, 37, 9, 12); p('#d8361f', 296, 40, 7, 9); p('#1fa35a', 297, 30, 2, 9); p('#1fa35a', 300, 33, 2, 6); p('#1fa35a', 294, 34, 2, 4);
  p(O, 20, 136, 270, 10); p('#a87848', 21, 137, 268, 5); p('#c99a62', 21, 137, 268, 1); p('#7a5230', 21, 142, 268, 3); for (const x of [28, 274]) { p(O, x, 146, 10, 46); p('#7a5230', x + 1, 146, 8, 45); }   // desk
  p(O, 38, 146, 54, 42); p('#7a5230', 39, 146, 52, 41); for (const y of [149, 162, 175]) { p('#94683e', 41, y, 48, 11); p('#ffd447', 62, y + 4, 6, 2); }
  cream(p, 130, 113, 112, 23); p(O, 194, 117, 40, 6); p('#3f6df0', 206, 119, 16, 3); p(O, 194, 126, 40, 3); p('#d8361f', 134, 128, 5, 3); p(f % 12 < 6 ? '#6be39a' : '#1f7f4a', 142, 129, 3, 2); for (let k = 0; k < 9; k++) p('#b8ab8c', 150 + k * 4, 118, 2, 14);
  p(O, 160, 106, 52, 8); p('#b8ab8c', 161, 107, 50, 5); cream(p, 134, 20, 104, 86); p('#c9bfa2', 136, 98, 100, 4); p(O, 141, 27, 90, 68); p('#0a1a12', 143, 29, 86, 64); for (let y = 29; y < 93; y += 2) p('#0d2418', 143, y, 86, 1);
  let left = f;
  MESSAGE.forEach((text, k) => { write(p, '#7deba8', 185 - wide(text), 38 + k * 15, text.slice(0, Math.max(0, left)), 2); left -= text.length; });
  if (f >= TYPED && f % 10 < 6) p('#7deba8', 210, 68, 7, 10);
  p('#6be39a', 228, 99, 3, 2); cream(p, 146, 132, 62, 8); for (let x = 149; x < 205; x += 4) { p('#8f8367', x, 134, 3, 1); p('#8f8367', x + 1, 136, 3, 1); }
  p(O, 215, 133, 11, 7); p('#e0d5ba', 216, 134, 9, 5); p(O, 220, 134, 1, 2); p('#8f8367', 224, 126, 1, 8); p(O, 113, 124, 12, 12); p('#3f6df0', 114, 125, 9, 10); p('#7fa4ff', 114, 125, 9, 1); p(O, 109, 127, 4, 6);
  const sway = Math.floor(f / 5) % 2; p('#5b4a74', 116 + sway, 118, 1, 3); p('#5b4a74', 119 - sway, 115, 1, 3);
  p('#ffd447', 233, 58, 14, 12); p('#8a6a10', 235, 61, 10, 1); p('#8a6a10', 235, 64, 7, 1);   // the note with the password
  p('#f6f1df', 254, 96, 28, 12);
  const down = Math.max(0, f - TYPED) % 24;   // the paper comes out one line at a time, for ever
  p(O, 249, 128, 38, 54); g.save(); g.beginPath(); g.rect(250, 128, 36, 53); g.clip(); p('#f6f1df', 250, 128, 36, 53);
  for (let y = 124 + down % 4; y < 181; y += 4) { p('#b8ab8c', 251, y); p('#b8ab8c', 284, y); }
  if (f >= TYPED) for (let b = -1; b < 3; b++) { p('#d8cfb4', 250, 128 + b * 24 + down, 36, 1); MESSAGE.forEach((text, k) => write(p, '#4a3f5c', 268 - (wide(text) >> 1), 131 + b * 24 + down + k * 6, text)); }
  g.restore();
  cream(p, 244, 106, 48, 24); p(O, 249, 111, 38, 3); p('#5f5646', 249, 122, 38, 5); p('#7fbf1f', 285, 117, 3, 2); p(O, 250 + Math.abs(f * 2 % 56 - 28), 110, 7, 4);
  for (let k = 0; k < Math.min(6, 1 + Math.floor(f / 24)); k++) { const x = 242 - k % 2 * 7, y = 194 - k * 3; p(O, x - 1, y - 1, 54, 5); p('#f6f1df', x, y, 52, 3); p('#c9bfa2', x, y + 2, 52, 1); for (let j = 0; j < 7; j++) p('#8f86a0', x + 6 + j * 6, y + 1, 4, 1); }
  p(O, 120, 150, 44, 26); p('#6a2f86', 121, 151, 42, 24); p('#8c4aa8', 121, 151, 42, 2); p(O, 139, 176, 6, 12); p(O, 126, 188, 32, 4);   // chair
}
// Plays on a canvas for as long as it is on the page. Without motion: the finished picture.
export function playScene(canvas, still, line) {   // line: the print head starts across the paper, with the text and how often it did so before
  const g = canvas.getContext('2d');
  canvas.width = SCENE_W; canvas.height = SCENE_H;
  if (still || matchMedia('(prefers-reduced-motion: reduce)').matches) return scene(g, 140);
  let f = 0;
  scene(g, f);
  const timer = setInterval(() => {
    if (!canvas.isConnected) return clearInterval(timer);
    scene(g, ++f);
    if (f >= TYPED && f % PASS === 0) line(MESSAGE.join(' '), Math.floor((f - TYPED) / PASS));
  }, 130);
}
