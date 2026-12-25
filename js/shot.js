// The picture that the player can share: how far they got and which achievements they have.
import { AWARDS } from './awards.js';
import { badge, intruder } from './sprites.js';

const SIZE = 1080, ACROSS = 7, CELL = 132, ICON = 108;
export function shot({ awards, best }, level) {
  const c = document.createElement('canvas'), g = c.getContext('2d'), rows = Math.ceil(AWARDS.length / ACROSS), top = 390, left = (SIZE - ACROSS * CELL) / 2;
  c.width = SIZE; c.height = top + rows * CELL + 110;
  g.imageSmoothingEnabled = false;
  g.fillStyle = '#1d1428'; g.fillRect(0, 0, c.width, c.height);
  const text = (t, x, y, size, colour, font = 'Pixelify Sans') => { g.font = `${size}px "${font}"`; g.fillStyle = colour; g.fillText(t, x, y); };
  g.drawImage(intruder, left, 50, 290, 290 * intruder.height / intruder.width);
  text('Pwned', 400, 150, 130, '#e5432d', 'Jersey 10');
  text(`Level ${Math.max(level, best.level)}`, 400, 225, 60, '#fff8e6');
  text(`${best.score.toLocaleString('en')} points`, 400, 285, 44, '#fff8e6');
  text(`${awards.length} of ${AWARDS.length} achievements`, 400, 340, 44, '#ffd447');
  AWARDS.forEach((a, k) => {
    const x = left + k % ACROSS * CELL + (CELL - ICON) / 2, y = top + Math.floor(k / ACROSS) * CELL;
    g.filter = awards.includes(a.id) ? 'none' : 'grayscale(1) brightness(.35)';
    g.drawImage(badge[a.id], x, y, ICON, ICON);
  });
  g.filter = 'none'; g.textAlign = 'center';
  text(location.host, SIZE / 2, c.height - 45, 44, '#b7a9d0');
  return c;
}
