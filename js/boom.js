// Explosions: shock waves, debris cut from the real tiles, smoke, sparks and scorch marks. Every blast picks its look at random.
import { tiles } from './sprites.js';

const LOOKS = [   // colours from hot to cold, shape of the wave
  { c: ['#fff8e6', '#ffd447', '#f08a2c', '#e5432d'], wave: 'ring' },
  { c: ['#ffffff', '#c9f6fb', '#36b9cd', '#3f6df0'], wave: 'star' },
  { c: ['#fff8e6', '#ff9cc4', '#d43a7c', '#7a2fa0'], wave: 'ring' },
  { c: ['#fff8e6', '#ffc928', '#e5432d', '#5a1d22'], wave: 'square' },
];
const WORDS = ['Boom!', 'Kaboom!', 'Crunch!', 'Ka-pow!', 'Smash!'];
const pick = list => list[Math.floor(Math.random() * list.length)];
const spread = v => (Math.random() - 0.5) * 2 * v;

export function createBooms(g, CELL, W, calm) {
  const SIZE = CELL * W, mid = i => [(i % W) * CELL + CELL / 2, Math.floor(i / W) * CELL + CELL / 2];
  let waves = [], bits = [];
  const bit = (x, y, vx, vy, more) => { if (bits.length < 260 && Math.random() < calm.level) bits.push({ x, y, vx, vy, fall: 330, s: 2, life: 0.6, ...more }); };

  // b: blast from the engine, power: 1 to 6, late: seconds until it goes off
  function add(b, power, late) {
    if (calm.matches) return;
    const look = pick(LOOKS), [x, y] = mid(b.i), line = b.k === 'row' || b.k === 'col' || b.k === 'cross';
    if (waves.length < 4 * calm.level) waves.push({ ...look, wave: line ? 'star' : look.wave, x, y, r: 26 + power * 13, t: -late, len: 0.32 + power * 0.03, turn: Math.random() * 6.3 });
    for (let n = 10 + power * 4; n > 0; n--) {   // sparks: along the line for read heads, all around otherwise
      const a = Math.random() * 6.3, v = 90 + Math.random() * (120 + power * 25), flat = b.k === 'row' || (b.k === 'cross' && n % 2);
      const [vx, vy] = line ? flat ? [spread(v * 2), spread(35)] : [spread(35), spread(v * 2)] : [Math.cos(a) * v, Math.sin(a) * v - 40];
      bit(x, y, vx, vy, { c: pick(look.c), s: 1 + Math.random() * 3 | 0, life: 0.3 + Math.random() * 0.4, wait: late, fall: line ? 60 : 330 });
    }
    for (let n = 3 + power; n > 0; n--) { const [sx, sy] = mid(pick(b.cells)); bit(sx + spread(8), sy + spread(8), spread(14), -12 - Math.random() * 22, { c: pick(['#6a5a78', '#4b3d5c', '#8d7f9c']), s: 5 + Math.random() * 6 | 0, life: 0.5 + Math.random() * 0.5, wait: late + 0.06, fall: -12, smoke: true }); }
  }
  // The biggest one: rings in all colours over the whole board, one after the other, and a rain of sparks.
  function nova(power) {
    if (calm.matches) return;
    const c = SIZE / 2;
    LOOKS.slice(0, Math.ceil(LOOKS.length * calm.level)).forEach((look, n) => waves.push({ ...look, wave: n % 2 ? 'star' : 'ring', x: c, y: c, r: 90 + n * 34, t: -n * 0.2, len: 0.7 + n * 0.09, turn: n * 0.3 }));
    for (let n = power * 12; n > 0; n--) { const a = Math.random() * 6.3, v = 80 + Math.random() * 260; bit(c, c, Math.cos(a) * v, Math.sin(a) * v - 60, { c: pick(pick(LOOKS).c), s: 2 + Math.random() * 3 | 0, life: 0.5 + Math.random() * 0.7, wait: Math.random() * 0.15 }); }
  }
  // Sparks that rush from one cell to another before a big blast.
  function pull(i, to) {
    const [x, y] = mid(i), [tx, ty] = mid(to);
    for (let n = 0; n < 5; n++) { const life = 0.25 + Math.random() * 0.2; bit(x + spread(10), y + spread(10), (tx + 13 - x) / life, (ty + 13 - y) / life, { c: pick(LOOKS[1].c), s: 2, life, fall: 0 }); }
  }
  // Breaks destroyed tiles into quarters that fly away from the centre of the blast.
  function shatter(gone, from) {
    if (calm.matches) return;
    const [cx, cy] = mid(from);
    for (const { i, t } of gone.filter(q => tiles[q.t]).sort(() => Math.random() - 0.5).slice(0, 14)) {
      const [x, y] = mid(i), far = Math.hypot(x - cx, y - cy) || 1;
      for (let q = 0; q < 4; q++) bit(x + (q % 2 ? 6 : -6), y + (q > 1 ? 6 : -6), (x - cx) / far * 95 + spread(70), (y - cy) / far * 60 - 90 + spread(50), { img: tiles[t], q, life: 0.75 + Math.random() * 0.3, fall: 480 });
    }
  }
  // Pushes a surviving tile away from the blast. The view lets it spring back.
  function kick(sp, i, from, power) {
    if (calm.matches) return;
    const [x, y] = mid(i), [cx, cy] = mid(from), far = Math.hypot(x - cx, y - cy);
    if (far > 1 && far < 40 + power * 14) { const v = calm.level * (2 + power * 1.3) * (1 - far / (40 + power * 14)); sp.kx = (sp.kx || 0) + (x - cx) / far * v; sp.ky = (sp.ky || 0) + (y - cy) / far * v; }
  }
  function draw(dt) {
    for (const w of waves) {
      w.t += dt;
      const p = w.t / w.len;
      if (p < 0) continue;
      const r = w.r * (1 - (1 - p) ** 3), dot = Math.max(1, Math.round((1 - p) * 6));
      g.globalAlpha = Math.max(0, 1 - p * 0.8);
      if (p < 0.3) { g.globalAlpha = 0.2; g.fillStyle = w.c[1]; const s = Math.round(w.r * 0.55 * (1 - p)); g.fillRect(w.x - s, w.y - s / 2, s * 2, s); g.fillRect(w.x - s / 2, w.y - s, s, s * 2); g.globalAlpha = 1 - p; }   // core, soft: many white ones would flicker
      g.fillStyle = w.c[Math.min(3, 1 + p * 3 | 0)];
      if (w.wave === 'square') { for (const k of [-r, r - dot]) { g.fillRect(Math.round(w.x - r), Math.round(w.y + k), Math.round(r * 2), dot); g.fillRect(Math.round(w.x + k), Math.round(w.y - r), dot, Math.round(r * 2)); } }
      else if (w.wave === 'star') for (let k = 0; k < 10; k++) { const a = w.turn + k * 0.628; for (let q = r * 0.45; q < r; q += dot + 1) g.fillRect(Math.round(w.x + Math.cos(a) * q), Math.round(w.y + Math.sin(a) * q), dot, dot); }
      else for (let a = 0; a < 6.28; a += 2.2 / Math.max(6, r / 2)) g.fillRect(Math.round(w.x + Math.cos(a) * r), Math.round(w.y + Math.sin(a) * r), dot, dot);
    }
    waves = waves.filter(w => w.t < w.len);
    for (const p of bits) {
      if (p.wait > 0) { p.wait -= dt; continue; }
      p.vy += p.fall * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt;
      g.globalAlpha = p.smoke ? Math.max(0, Math.min(0.35, p.life)) : 1;
      if (p.img) g.drawImage(p.img, p.q % 2 * 12, (p.q >> 1) * 12, 12, 12, Math.round(p.x - 6), Math.round(p.y - 6), 12, 12);
      else { g.fillStyle = p.c; g.fillRect(Math.round(p.x - p.s / 2), Math.round(p.y - p.s / 2), p.s, p.s); }
    }
    bits = bits.filter(p => p.life > 0 && p.y < SIZE + 20);
    g.globalAlpha = 1;
  }
  return { add, nova, pull, shatter, kick, draw, word: () => pick(WORDS) };
}
