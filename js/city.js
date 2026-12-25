// The way into virtual reality: every tile grows into a tower block, the camera dives into the streets between them and comes back to the view from above.
import { W, N, HOLE } from './engine.js';
import { face, locked, COLOUR } from './sprites.js';

const LONG = 4200, FAR = 9.5;   // milliseconds, distance of the camera in cells
// Way of the camera: [time, tilt, turn, zoom]. Tilt 0 looks straight down, 90 along the ground.
const WAY = [[0, 0, 0, 1], [0.24, 48, -24, 1], [0.48, 74, -5, 1.5], [0.64, 71, 16, 1.45], [0.82, 38, 24, 1], [1, 0, 0, 1]];
const smooth = t => t * t * (3 - 2 * t), within = (t, a, b) => smooth(Math.max(0, Math.min(1, (t - a) / (b - a))));
function camera(t) {   // a soft curve through all the points
  const n = Math.max(1, WAY.findIndex(p => p[0] >= t)), [a, b, c, d] = [WAY[Math.max(0, n - 2)], WAY[n - 1], WAY[n], WAY[Math.min(WAY.length - 1, n + 1)]], q = (t - b[0]) / (c[0] - b[0]), h = c[0] - b[0];
  return [1, 2, 3].map(k => {
    const from = n === 1 ? 0 : (c[k] - a[k]) / (c[0] - a[0]) * h, to = n === WAY.length - 1 ? 0 : (d[k] - b[k]) / (d[0] - b[0]) * h;
    return (2 * q ** 3 - 3 * q ** 2 + 1) * b[k] + (q ** 3 - 2 * q ** 2 + q) * from + (3 * q ** 2 - 2 * q ** 3) * c[k] + (q ** 3 - q ** 2) * to;
  });
}
const noise = n => { const v = Math.sin(n * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };
const shade = (hex, f) => `rgb(${[1, 3, 5].map(k => Math.round(parseInt(hex.slice(k, k + 2), 16) * f)).join()})`;

export function paint(g, size, grid, t, far = 1) {   // one picture, t from 0 to 1
  const [tilt, turn, zoom] = camera(t), a = tilt * far * Math.PI / 180, b = turn * far * Math.PI / 180, [ca, sa, cb, sb] = [Math.cos(a), Math.sin(a), Math.cos(b), Math.sin(b)], grown = within(t, 0.04, 0.3) * (1 - within(t, 0.78, 0.97)), cell = size / W;
  const at = (x, y, z) => {   // cell coordinates, z upwards: [x and y on the screen, distance]
    const u = x - W / 2, v = y - W / 2, r = u * sb + v * cb, h = z - 0.9 * sa, off = FAR - r * sa - h * ca, s = FAR / Math.max(0.4, off) * (1 + (zoom - 1) * far) * cell;
    return [size / 2 + (u * cb - v * sb) * s, size / 2 + (r * ca - h * sa) * s, off];
  };
  const shape = (points, colour) => { if (points.some(p => p[2] < 0.5)) return; g.fillStyle = colour; g.beginPath(); for (const [x, y] of points) g.lineTo(x, y); g.fill(); };
  const front = ([p, q, r]) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]) > 0;
  const sky = g.createLinearGradient(0, 0, 0, size); sky.addColorStop(0, '#0b0718'); sky.addColorStop(0.45, '#3a1a52'); sky.addColorStop(1, '#0b0718');
  g.fillStyle = sky; g.fillRect(0, 0, size, size);
  for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) shape([at(x, y, 0), at(x + 1, y, 0), at(x + 1, y + 1, 0), at(x, y + 1, 0)], (x + y) % 2 ? '#120d22' : '#171029');
  for (let k = 0; k <= W; k++) for (let q = 0; q < W; q++) for (const flip of [false, true]) {   // lines along the streets, and cars on them
    const on = (l, w, z = 0) => flip ? at(k + w, l, z) : at(l, k + w, z);
    shape([on(q, -0.012), on(q + 1, -0.012), on(q + 1, 0.012), on(q, 0.012)], '#1d6d7a');
    const way = (k + flip) % 2 ? 1 : -1, l = ((noise(k * 9 + q + flip * 90) * W + way * t * 7) % W + W) % W;
    if (grown > 0.3 && q % 3 === 0) shape([on(l, -0.045), on(Math.min(W, l + 0.16), -0.045), on(Math.min(W, l + 0.16), 0.045), on(l, 0.045)], way > 0 ? '#ffe27a' : '#ff5a6e');
  }
  const blocks = grid.flatMap((c, i) => c && c.t !== HOLE ? [{ c, i, x: i % W, y: Math.floor(i / W) }] : []).map(q => ({ ...q, off: at(q.x + 0.5, q.y + 0.5, 0)[2] })).sort((p, q) => q.off - p.off);
  for (const { c, i, x, y } of blocks) {
    const gap = 0.04 + 0.16 * grown, h = (0.7 + noise(i) * 1.7) * grown, colour = COLOUR[c.t] || '#b9c6cc', [l, r, o, u] = [x + gap, x + 1 - gap, y + gap, y + 1 - gap];
    const top = [at(l, o, h), at(r, o, h), at(r, u, h), at(l, u, h)];
    if (h > 0.02) [[l, u, r, u], [r, u, r, o], [r, o, l, o], [l, o, l, u]].forEach(([x1, y1, x2, y2], side) => {
      const wall = [at(x1, y1, h), at(x2, y2, h), at(x2, y2, 0), at(x1, y1, 0)];
      if (!front(wall)) return;
      shape(wall, shade(colour, side % 2 ? 0.2 : 0.32));
      const floors = Math.floor(h / 0.24), p = (m, z) => at(x1 + (x2 - x1) * m, y1 + (y2 - y1) * m, z);
      for (let f = 0; f < floors; f++) for (let w = 0; w < 3; w++) { const m = 0.12 + w * 0.28, z = 0.07 + f * 0.24; if (noise(i * 31 + side * 7 + f * 3 + w) > 0.35) shape([p(m, z + 0.12), p(m + 0.2, z + 0.12), p(m + 0.2, z), p(m, z)], shade(colour, 0.95)); }
    });
    if (!front(top) || top.some(p => p[2] < 0.5)) continue;
    shape(top, shade(colour, 0.45));
    // the picture of the tile as two triangles, so that it follows the perspective
    const art = c.lock ? locked[c.t]?.[c.lock - 1] || face(c) : face(c), n = art.width;
    for (const [p, q, s, far] of [[top[0], top[1], top[3], false], [top[2], top[3], top[1], true]]) {
      g.save(); g.beginPath(); for (const [u, v] of [p, q, s]) g.lineTo(u, v); g.clip();
      const e = far ? -1 : 1;
      g.transform(e * (q[0] - p[0]) / n, e * (q[1] - p[1]) / n, e * (s[0] - p[0]) / n, e * (s[1] - p[1]) / n, far ? q[0] + s[0] - p[0] : p[0], far ? q[1] + s[1] - p[1] : p[1]);
      g.imageSmoothingEnabled = false; g.drawImage(art, 0, 0); g.restore();
    }
  }
}
// Plays it over the board. A tap ends it. far: how strong, from the settings.
export function fly(board, grid, far) {
  const c = document.createElement('canvas'), g = c.getContext('2d');
  c.width = c.height = Math.min(720, board.width); c.className = 'city';
  Object.assign(c.style, { left: `${board.offsetLeft}px`, top: `${board.offsetTop}px`, width: `${board.offsetWidth}px`, height: `${board.offsetHeight}px` });
  board.after(c);
  return new Promise(done => {
    let start, over = false;
    c.onpointerdown = () => { over = true; };
    const step = now => {
      const t = (now - (start ??= now)) / LONG;
      if (over || t >= 1) { c.remove(); return done(); }
      c.style.opacity = Math.min(1, t / 0.05, (1 - t) / 0.05);
      paint(g, c.width, grid, t, far); requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  });
}
