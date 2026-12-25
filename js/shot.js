// The picture that the player can share: how far they got and which achievements they have.
import { AWARDS, HIDDEN, earned } from './awards.js';
import { badge, unknown, intruder } from './sprites.js';
import { qr } from './qr.js';

export function drawCode(c, link) {   // with the quiet zone that readers need
  const rows = qr(link), n = rows.length + 8, g = c.getContext('2d');
  c.width = c.height = n * 8;
  g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = '#1d1428';
  rows.forEach((r, y) => r.forEach((on, x) => { if (on) g.fillRect((x + 4) * 8, (y + 4) * 8, 8, 8); }));
  return c;
}
const SIZE = 1080, ACROSS = 7, CELL = 132, ICON = 108;
export function shot({ awards, best }, level, link) {   // link: what the QR code opens, see versus.js
  const c = document.createElement('canvas'), g = c.getContext('2d'), rows = Math.ceil(AWARDS.length / ACROSS), top = 390, left = (SIZE - ACROSS * CELL) / 2;
  c.width = SIZE; c.height = top + rows * CELL + 460;
  g.imageSmoothingEnabled = false;
  g.fillStyle = '#1d1428'; g.fillRect(0, 0, c.width, c.height);
  const text = (t, x, y, size, colour, font = 'Pixelify Sans') => { g.font = `${size}px "${font}"`; g.fillStyle = colour; g.fillText(t, x, y); };
  g.drawImage(intruder, left, 50, 290, 290 * intruder.height / intruder.width);
  text('Pwned', 400, 150, 130, '#e5432d', 'Jersey 10');
  text(`Level ${Math.max(level, best.level)}`, 400, 225, 60, '#fff8e6');
  text(`${best.score.toLocaleString('en')} points`, 400, 285, 44, '#fff8e6');
  text(`${earned(AWARDS, awards)} of ${AWARDS.length} achievements`, 400, 340, 44, '#ffd447');
  AWARDS.forEach((a, k) => {
    const x = left + k % ACROSS * CELL + (CELL - ICON) / 2, y = top + Math.floor(k / ACROSS) * CELL;
    g.filter = awards.includes(a.id) ? 'none' : 'grayscale(1) brightness(.35)';
    g.drawImage(badge[a.id], x, y, ICON, ICON);
  });
  g.filter = 'none';
  HIDDEN.forEach((a, k) => g.drawImage(awards.includes(a.id) ? badge[a.id] : unknown, left + k * 92 + 6, top + rows * CELL + 4, 84, 84));
  g.drawImage(drawCode(document.createElement('canvas'), link), left, c.height - 340, 300, 300);
  text('Beat me!', left + 340, c.height - 200, 90, '#ffd447');
  text('Scan and compare.', left + 340, c.height - 130, 44, '#fff8e6');
  text(location.host, left + 340, c.height - 70, 44, '#b7a9d0');
  return c;
}
