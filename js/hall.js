// The end of act two: an open-plan office at night. It starts close to one PC, then the camera goes back until all 50 of them are in the picture, each with its own printer.
import { pen, write, wide } from './office.js';

const O = '#1d1428', DESKS = 10, ROWS = 5, DESK_W = 48, DESK_H = 56, WALL = 24;
export const HALL_W = DESKS * DESK_W, HALL_H = WALL + ROWS * DESK_H;
const MESSAGE = ['YOU', 'HAVE', 'BEEN', 'PWNED'];
const PASS = 14, TYPED = 18, HOLD = 34, AWAY = 26;   // pictures: one line of the printers, the message, close to the first PC, the way of the camera
const FIRST = [4, 2];   // the PC it starts with

function desk(p, x, y, f) {
  p('#130d1f', x + 2, y + 43, 45, 5);
  p(O, x + 1, y + 34, 46, 9); p('#a87848', x + 2, y + 35, 44, 4); p('#7a5230', x + 2, y + 39, 44, 3);
  p(O, x + 2, y + 2, 28, 31); p('#e0d5ba', x + 3, y + 3, 26, 29); p('#fff8e6', x + 3, y + 3, 26, 1); p('#0a1a12', x + 5, y + 5, 22, 25);
  p(O, x + 9, y + 33, 14, 3); p('#b8ab8c', x + 10, y + 33, 12, 2);
  let left = f;
  MESSAGE.forEach((text, k) => { write(p, '#7deba8', x + 16 - (wide(text) >> 1), y + 6 + k * 6, text.slice(0, Math.max(0, left))); left -= text.length; });
  p(O, x + 31, y + 24, 16, 11); p('#e0d5ba', x + 32, y + 25, 14, 9); p('#5f5646', x + 33, y + 28, 12, 2); p('#7fbf1f', x + 43, y + 31, 2, 1);
  const out = f < TYPED ? 2 : 6 + Math.floor((f - TYPED) / 4) % 14;   // the paper climbs out and falls behind the desk
  p('#f6f1df', x + 34, y + 25 - out, 10, out); for (let k = 2; k < out - 1; k += 3) p('#8f86a0', x + 35, y + 25 - out + k, k % 2 ? 7 : 5, 1);
  p(O, x + 33 + Math.abs(f * 2 % 18 - 9), y + 24, 3, 2);
}
function hall(g, f) {
  const p = pen(g);
  p('#231938', 0, 0, HALL_W, HALL_H); p('#2d2140', 0, 0, HALL_W, WALL - 4); p('#1a1226', 0, WALL - 4, HALL_W, 4);
  for (let x = 14; x < HALL_W; x += 78) { p(O, x, 2, 52, 14); p('#0d1b3a', x + 1, 3, 50, 12); for (let k = 0; k < 9; k++) p(k % 3 ? '#23407a' : '#ffd447', x + 4 + k * 5, 7 + k * 5 % 7, 2, 2); }
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < DESKS; x++) {
    p('#2b1f42', x * DESK_W + 4, WALL + y * DESK_H + 44, 40, 9);   // the light of the screen on the floor
    desk(p, x * DESK_W, WALL + y * DESK_H, x === FIRST[0] && y === FIRST[1] ? f : f - HOLD);   // the others follow when the camera leaves
  }
}
// Plays on a canvas for as long as it is on the page. Without motion: the whole office at once. line: the printers start a line, with the text and how often they did so before.
export function playHall(canvas, still, line) {
  const g = canvas.getContext('2d'), all = document.createElement('canvas'), a = all.getContext('2d');
  canvas.width = HALL_W * 2; canvas.height = HALL_H * 2; all.width = HALL_W; all.height = HALL_H;
  const show = f => {
    const t = Math.min(1, Math.max(0, (f - HOLD) / AWAY)), far = t * t * (3 - 2 * t), zoom = 6 ** (1 - far), w = HALL_W / zoom, h = HALL_H / zoom;
    const x = FIRST[0] * DESK_W + DESK_W / 2 - w / 2, y = WALL + FIRST[1] * DESK_H + DESK_H / 2 - 5 - h / 2;
    hall(a, f);
    g.imageSmoothingEnabled = false;
    g.drawImage(all, Math.max(0, Math.min(HALL_W - w, x)), Math.max(0, Math.min(HALL_H - h, y)), w, h, 0, 0, canvas.width, canvas.height);
  };
  if (still || matchMedia('(prefers-reduced-motion: reduce)').matches) return show(HOLD + AWAY + 120);
  let f = 0;
  show(f);
  const timer = setInterval(() => {
    if (!canvas.isConnected) return clearInterval(timer);
    show(++f);
    if (f >= TYPED && f % PASS === 0) line(MESSAGE.join(' '), Math.floor((f - TYPED) / PASS));
  }, 100);
}
