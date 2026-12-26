// Draws the mini-games on the board canvas and tells which spot was hit. A spot is a cell, a column of Daisy Chain (COLS and up: spare cards) or, past the cells of Solder, a part in its tray.
import { cells as diskCells, isDone, files } from './defrag.js';
import { number, lost, has } from './scan.js';
import { state, moves, left } from './chain.js';
import { shape, placed, layout, trace, land, spots } from './solder.js';
import { tiles, sector, COLOUR } from './sprites.js';

const SIZE = 208, INK = '#1d1428', CREAM = '#fff8e6';
const FILE = [['#3f6df0', '#142a72', '#8fb0ff'], ['#f08a2c', '#7a3a05', '#ffc98a'], ['#1fa35a', '#0c4a2c', '#7deba8'], ['#e8394a', '#6d0f1c', '#ff9b98'], ['#b04ac4', '#4b1654', '#e79bf2'], ['#d9b01f', '#6b4c05', '#fff0a3'], ['#2a9fb5', '#0b4d5c', '#8df1fb'], ['#8d9ab8', '#39435c', '#d9e2f5']];
const DIGIT = ['', '#8df1fb', '#a4e02e', '#ffd447', '#ff9b4a', '#ff6b75', '#e79bf2', '#fff8e6', '#ffffff'];
const COLS = 6, CARD = 32, TALL = 42, STEP = 17, LOW = 160, PARTY = 7;   // Daisy Chain: card size, overlap, top of the lower row, seconds of the show after a win

export function createTable(g, ui, calm) {
  const shown = new Map();   // part or card -> display position
  const box = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  const text = (t, x, y, size, c, edge = INK) => {
    g.font = `${size}px "Jersey 10", monospace`; g.textAlign = 'center'; g.lineJoin = 'round';
    if (edge) { g.lineWidth = 3; g.strokeStyle = edge; g.strokeText(t, x, y); }
    g.fillStyle = c; g.fillText(t, x, y);
  };
  const grid = m => {
    const h = m.h || m.disk.length / m.w, c = Math.floor(SIZE / Math.max(m.w, h));
    return { c, h, x0: (SIZE - c * m.w) >> 1, y0: (SIZE - c * h) >> 1 };
  };
  const cell = (m, i) => { const { c, x0, y0 } = grid(m); return { x: x0 + i % m.w * c, y: y0 + Math.floor(i / m.w) * c, w: c, h: c }; };
  const column = (n, i) => ({ x: 3 + i * 34, y: 4 + Math.max(0, n - 1) * STEP, w: CARD, h: TALL });
  const SPARE = { x: 173, y: LOW, w: CARD, h: TALL }, TAIL = { x: 96, y: LOW, w: CARD, h: TALL };   // TAIL: the last card of the chain, spot COLS + 1
  // Solder: the board between the lamp and the power source, below it the tray with two rows of parts.
  const bench = m => { const c = Math.min(Math.floor(124 / m.h), Math.floor(200 / m.w)); return { c, x0: (SIZE - c * m.w) >> 1, y0: 12 + ((124 - c * m.h) >> 1) }; };
  const tray = p => ({ x: 4 + p % 5 * 40, y: 148 + Math.floor(p / 5) * 30, w: 40, h: 29 });
  // A part on its way: where the finger holds it, seen from its top left corner. A part from the tray is held in the middle.
  const span = q => [0, 1].map(k => Math.max(...q.cells.map(a => a[k])) + 1);
  function gripAt(m, p, at) {
    const { c } = bench(m), on = placed(m).get(p);
    if (at) { const q = bay(m, on.at); return { x: at.x - q.x, y: at.y - q.y }; }
    const [w, h] = span(shape(m.parts[p], ui.turns[p] || 0));
    return { x: w * c / 2, y: h * c / 2 };
  }
  const cornerOf = (m, d) => { const { c, x0, y0 } = bench(m); return [(d.x - d.by.x - x0) / c, (d.y - d.by.y - y0) / c]; };   // in cells
  const overTray = d => d.y > 146;
  const bay = (m, i) => { const { c, x0, y0 } = bench(m); return i < m.w * m.h ? { x: x0 + i % m.w * c, y: y0 + Math.floor(i / m.w) * c, w: c, h: c } : tray(i - m.w * m.h); };
  const spot = (m, i) => m.k === 'bonus' ? bay(m, i) : m.k !== 'chain' ? cell(m, i) : i > COLS ? TAIL : i === COLS || i < 0 ? SPARE : column(state(m).cols[i].length, i);
  const middle = (m, i) => { const r = spot(m, i); return [r.x + r.w / 2, r.y + r.h / 2]; };
  function spotAt(m, x, y) {   // -1: nothing there
    if (m.k === 'chain') return y > LOW - 12 ? x > 150 ? COLS : -1 : Math.max(0, Math.min(COLS - 1, Math.floor((x - 2) / 34)));
    if (m.k === 'bonus') { const n = m.w * m.h + m.parts.length; for (let i = 0; i < n; i++) { const r = bay(m, i); if (x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) return i; } return -1; }
    const { c, h, x0, y0 } = grid(m), a = Math.floor((x - x0) / c), b = Math.floor((y - y0) / c);
    return a >= 0 && b >= 0 && a < m.w && b < h ? b * m.w + a : -1;
  }
  function glide(key, x, y, dt, from) {   // moves the display position towards x, y
    let p = shown.get(key);
    if (!p) shown.set(key, p = from || { x, y });
    const f = calm.matches ? 1 : Math.min(1, dt * 13);
    p.x += (x - p.x) * f; p.y += (y - p.y) * f;
    p.far = Math.abs(x - p.x) + Math.abs(y - p.y);
    if (p.far < 0.6) { p.x = x; p.y = y; p.far = 0; }
    return p;
  }
  function bracket({ x, y, w, h }, c, grow) {
    x -= grow; y -= grow; w += grow * 2; h += grow * 2;
    for (const [a, b, q, r] of [[0, 0, 9, 2], [0, 0, 2, 9], [w - 9, 0, 9, 2], [w - 2, 0, 2, 9], [0, h - 2, 9, 2], [0, h - 9, 2, 9], [w - 9, h - 2, 9, 2], [w - 2, h - 9, 2, 9]]) box(c, x + a, y + b, q, r);
  }

  function defrag(m, now, dt) {
    const d = diskCells(m), { c } = grid(m), done = new Set(files(m).filter(f => isDone(m, f, d)));
    const late = [];
    d.forEach((q, i) => {
      const r = cell(m, i);
      box(q || (i + Math.floor(i / m.w)) % 2 ? '#2a1e3d' : '#2f2344', r.x, r.y, c, c);
      box('#3f3158', r.x, r.y + c - 1, c, 1);   // track
      if (!q) { box('#46385f', r.x + (c >> 1) - 2, r.y + (c >> 1) - 1, 4, 2); if (ui.sel >= 0) bracket({ x: r.x + 3, y: r.y + 3, w: c - 6, h: c - 6 }, '#6d5a8c', 0); }
      if (q?.fix) {
        box('#4b4336', r.x + 1, r.y + 1, c - 2, c - 2); box('#8f8367', r.x + 1, r.y + 1, c - 3, c - 3); box('#cbbf9f', r.x + 1, r.y + 1, c - 3, 1);
        for (const [a, b] of [[4, 4], [c - 8, 4], [4, c - 8], [c - 8, c - 8]]) { box('#4b4336', r.x + a, r.y + b, 3, 3); box('#efe5c9', r.x + a, r.y + b, 1, 1); }
        for (let k = 0; k < 3; k++) box('#6d624c', r.x + (c >> 1) - 5, r.y + (c >> 1) - 4 + k * 4, 10, 2);
      } else if (q) {
        const p = ui.drag && ui.sel === i ? Object.assign(shown.get(q.f * 9 + q.p) || {}, { x: ui.drag.x - c / 2, y: ui.drag.y - c / 2, far: 99 }) : glide(q.f * 9 + q.p, r.x, r.y, dt);
        late.push([p, q, i]);
      }
    });
    for (const [p, q, i] of late.sort((a, b) => a[0].far - b[0].far)) {   // parts on the move lie on top
      const [mid, dark, light] = FILE[q.f % FILE.length], ok = done.has(q.f), x = Math.round(p.x), y = Math.round(p.y), l = ok && q.p ? 0 : 1, r = ok && q.p < q.of - 1 ? 0 : 1;
      box(dark, x + l, y + 1, c - l - r, c - 2); box(mid, x + l, y + 1, c - l - r * 2, c - 4); box(light, x + l, y + 1, c - l - r * 2, 2);
      if (l) box(light, x + 1, y + 1, 1, c - 4);
      if (ok) box(CREAM, x + l + 2 * l, y + 4, c - 3 * l - 3 * r, 1);
      text(String.fromCharCode(65 + q.f) + (q.p + 1), x + c / 2, y + c / 2 + 6, c > 36 ? 24 : 21, CREAM, dark);
      for (let k = 0; k < q.of; k++) box(k === q.p ? CREAM : dark, x + (c >> 1) - q.of * 3 + k * 6 + 1, y + c - 8, 4, 3);   // which part of how many
      if (ui.sel === i) bracket({ x, y, w: c, h: c }, CREAM, Math.floor(now / 600) % 2);
    }
  }

  function scan(m) {
    const over = lost(m);
    for (let i = 0; i < m.w * m.h; i++) {
      const { x, y, w: c } = cell(m, i), bad = m.bad?.includes(i);
      if (m.open.includes(i) || (over && bad)) {
        box('#251a35', x, y, c, c); box('#3a2c50', x, y + c - 1, c, 1); box('#3a2c50', x + c - 1, y, 1, c);
        if (bad) g.drawImage(sector[m.open.includes(i) ? 1 : 0], x + 1, y + 1, c - 2, c - 2);
        const n = !bad || (has(m, 'read') && m.open.includes(i)) ? number(m, i) : 0, size = Math.min(26, c + 2);
        if (n) text(n, x + c / 2, y + c / 2 + Math.round(size * 0.31), size, DIGIT[n], bad ? INK : null);
        continue;
      }
      box('#0b3a38', x, y, c, c); box('#1f7f73', x + 1, y + 1, c - 2, c - 3); box('#4cb8a6', x + 1, y + 1, c - 2, 1); box('#4cb8a6', x + 1, y + 1, 1, c - 3);
      box('#196a60', x + 4, y + (c >> 1) - 3, c - 8, 1); box('#196a60', x + 4, y + (c >> 1) + 2, c - 8, 1);
      if (m.marks.includes(i)) {   // warning label
        const a = x + (c >> 1), b = y + (c >> 1) - 8;
        for (let k = 0; k < 8; k++) box('#7a4a05', a - k - 2, b + k * 2, k * 2 + 4, 2);
        for (let k = 0; k < 7; k++) box('#ffd447', a - k - 1, b + 1 + k * 2, k * 2 + 2, 2);
        box(INK, a - 1, b + 5, 2, 5); box(INK, a - 1, b + 12, 2, 2);
      }
    }
  }

  function card(q, x, y) {
    x = Math.round(x); y = Math.round(y);
    box(INK, x - 1, y - 1, CARD + 2, TALL + 2); box('#a89b7b', x, y, CARD, TALL); box('#fbf3dc', x, y, CARD - 1, TALL - 2);
    box(COLOUR[q.t], x + 1, y + 1, CARD - 3, 14);
    text(q.n, x + 8, y + 13, 18, INK, null);
    g.drawImage(tiles[q.t], x + 17, y + 2, 12, 12);
    g.drawImage(tiles[q.t], x + 4, y + 16, 24, 24);
  }
  // All cards are on the chain: they jump off one by one, bounce and leave a trail, like in an old solitaire.
  let flown = null;   // { trail: a canvas nobody clears, cards: on their way, off: how many have left the chain, t }
  const party = m => m.mini?.k === 'chain' && !left(m.mini) && !calm.matches ? PARTY * 1000 : 0;
  function fly(cards, dt) {   // returns how many have left
    const own = g, k = g.getTransform().a;
    if (!flown) { const trail = document.createElement('canvas'); trail.width = trail.height = Math.round(SIZE * k); trail.getContext('2d').setTransform(k, 0, 0, k, 0, 0); flown = { trail, cards: [], off: 0, n: 0, t: -0.7 }; }
    g = flown.trail.getContext('2d'); g.imageSmoothingEnabled = false;
    for (let rest = Math.min(dt, 0.1); rest > 0; rest -= 1 / 60) {   // even steps, so the trail is as dense on every screen. Not every one leaves a card, or the edges melt together
      flown.t += 1 / 60;
      if (flown.off < cards.length && flown.t > flown.off * (PARTY - 3) / cards.length) flown.cards.push({ q: cards.at(-1 - flown.off++), x: TAIL.x, y: LOW, vx: (Math.random() < 0.5 ? -1 : 1) * (45 + Math.random() * 75), vy: -200 - Math.random() * 160 });
      for (const c of flown.cards) { c.vy += 7; c.x += c.vx / 60; c.y += c.vy / 60; if (c.y > SIZE - TALL) { c.y = SIZE - TALL; c.vy *= -0.8; } if (flown.n % 3 === 0) card(c.q, c.x, c.y); }
      flown.n++;
      flown.cards = flown.cards.filter(c => c.x > -CARD - 2 && c.x < SIZE + 2);
    }
    g = own;
    return flown.off;
  }
  function chain(m, dt) {
    const s = state(m), won = !left(m) && !calm.matches, free = moves(m), key = q => q.t * 9 + q.n;
    box('#173a3a', 0, 0, SIZE, SIZE);
    for (let y = 0; y < SIZE; y += 8) for (let x = y % 16 ? 4 : 0; x < SIZE; x += 8) box('#1b4444', x, y, 2, 2);
    for (let c = 0; c < COLS; c++) { const r = column(1, c); box('#122e2e', r.x, r.y, CARD, TALL); }
    box('#0f2828', 0, LOW - 8, SIZE, SIZE - LOW + 8); box('#2a5a5a', 0, LOW - 8, SIZE, 1);
    // spare cards: own back, a loop of wire
    box('#122e2e', SPARE.x, SPARE.y, CARD, TALL);
    s.spare.forEach((q, k) => {
      const x = SPARE.x - k * 2, y = SPARE.y - k;
      box(INK, x - 1, y - 1, CARD + 2, TALL + 2); box('#d8361f', x, y, CARD, TALL); box('#ff9b85', x, y, CARD, 1);
      for (const [a, b, w, h] of [[8, 8, 16, 3], [8, 8, 3, 26], [8, 31, 12, 3], [17, 14, 3, 20], [21, 8, 3, 17]]) box('#ffd9a8', x + a, y + b, w, h);
    });
    const late = [];
    s.cols.forEach((col, c) => col.forEach((q, k) => { const r = column(k + 1, c); late.push([glide(key(q), r.x, r.y, dt, { ...SPARE }), q, 0, k < col.length - 1 || !free.includes(c)]); }));
    if (won) s.chain.splice(s.chain.length - fly(s.chain, dt));
    const tail = s.chain.slice(-7);   // the newest card on the right, earlier ones plugged in behind it
    const wire = 96 - (tail.length - 1) * 15;
    box('#8d9aa0', 0, LOW + 20, wire, 3); box('#5f6b70', 0, LOW + 23, wire, 1);
    tail.forEach((q, k) => late.push([glide(key(q), 96 - (tail.length - 1 - k) * 15, LOW, dt, { ...SPARE }), q, k + 1]));
    late.sort((a, b) => (a[2] || 0) - (b[2] || 0) || a[0].far - b[0].far);
    for (const [p, q, , dim] of late) { card(q, p.x, p.y); if (dim) box('rgba(18,46,46,.5)', Math.round(p.x), Math.round(p.y), CARD, TALL); }   // only cards that fit are bright
    if (won) { g.drawImage(flown.trail, 0, 0, SIZE, SIZE); for (const c of flown.cards) card(c.q, c.x, c.y); return; }
    bracket(TAIL, '#ffd447', 1);
    if (free[0] < 0) bracket(SPARE, '#ffd447', 1);
  }

  function piece({ cells, ends }, x, y, c, live) {   // a bit of circuit board with its trace
    const has = (a, b) => cells.some(q => q[0] === a && q[1] === b), wide = Math.max(2, c >> 2);
    for (const [a, b] of cells) {
      const u = x + a * c, v = y + b * c, l = has(a - 1, b) ? 0 : 2, r = has(a + 1, b) ? 0 : 2, t = has(a, b - 1) ? 0 : 2, d = has(a, b + 1) ? 0 : 2;
      box(CREAM, u + l / 2, v + t / 2, c - l / 2 - r / 2, c - t / 2 - d / 2); box('#1fa35a', u + l, v + t, c - l - r, c - t - d);
    }
    cells.forEach(([a, b], k) => {
      const u = x + a * c + ((c - wide) >> 1), v = y + b * c + ((c - wide) >> 1), half = (c + wide) >> 1;
      const sides = [k ? cells[k - 1] : null, cells[k + 1]].map((q, e) => q ? (q[0] > a ? 1 : q[0] < a ? 3 : q[1] > b ? 2 : 0) : ends[e]);
      for (const s of sides) {
        const colour = live ? '#ffd447' : '#d99a5b';
        if (s === 0) box(colour, u, y + b * c, wide, half); else if (s === 2) box(colour, u, v, wide, y + b * c + c - v);
        else if (s === 3) box(colour, x + a * c, v, half, wide); else box(colour, u, v, x + a * c + c - u, wide);
      }
    });
  }
  function solder(m) {
    const { c, x0, y0 } = bench(m), on = placed(m), held = ui.drag, grid = layout(m, held?.p), power = trace(m), goal = held && land(m, held.p, held.r, ...cornerOf(m, held)), aim = goal ? spots(m, ...goal) : [];
    for (let i = 0; i < m.w * m.h; i++) {
      const { x, y } = bay(m, i);
      box(aim.includes(i) ? '#2f7a55' : '#2a1e3d', x, y, c, c); box('#3f3158', x, y, c, 1); box('#3f3158', x, y, 1, c);   // green: the part would go here
      if (grid[i] < 0 && !m.block.includes(i)) box('#6d5a8c', x + (c >> 1) - 1, y + (c >> 1) - 1, 2, 2);
      if (m.block.includes(i)) {   // a capacitor in the way
        const a = x + (c >> 2), s = c >> 1;
        box(INK, a - 1, y + (c >> 3), s + 2, c - (c >> 2)); box('#3f6df0', a, y + (c >> 3) + 1, s, c - (c >> 2) - 2); box('#d9e2f5', a, y + (c >> 3) + 1, s, 3); box('#142a72', a + s - 3, y + (c >> 3) + 4, 3, c - (c >> 2) - 5);
      }
    }
    // the lamp above, the power source below
    const lamp = x0 + m.to * c + (c >> 1), foot = x0 + m.from * c + (c >> 1), top = y0, low = y0 + m.h * c;
    box('#d99a5b', lamp - 2, top - 4, 4, 4); box(INK, lamp - 6, top - 12, 12, 9); box(power.done ? '#ffd447' : '#6d5a8c', lamp - 5, top - 11, 10, 7); box(power.done ? CREAM : '#8d9ab8', lamp - 3, top - 10, 3, 2);
    box('#ffd447', foot - 2, low, 4, 4); box(INK, foot - 8, low + 3, 16, 9); box('#d8361f', foot - 7, low + 4, 14, 7); box(CREAM, foot - 4, low + 7, 5, 1); box(CREAM, foot - 2, low + 5, 1, 5); box(CREAM, foot + 3, low + 7, 3, 1);
    for (const [p, { r, at }] of on) if (p !== held?.p) { const q = bay(m, at); piece(shape(m.parts[p], r), q.x, q.y, c, power.parts.includes(p)); }
    box('#173a3a', 0, 146, SIZE, SIZE - 146);
    m.parts.forEach((part, p) => {
      const r = tray(p);
      box(ui.sel === p ? '#2a5a5a' : '#122e2e', r.x + 1, r.y, r.w - 2, r.h);
      if (on.has(p) || p === held?.p) return;
      const q = shape(part, ui.turns[p] || 0), across = Math.max(...q.cells.map(a => a[0])) + 1, down = Math.max(...q.cells.map(a => a[1])) + 1;
      piece(q, r.x + ((r.w - across * 9) >> 1), r.y + ((r.h - down * 9) >> 1), 9, false);
      if (ui.sel === p) bracket({ x: r.x + 1, y: r.y, w: r.w - 2, h: r.h }, CREAM, 0);
    });
    if (held) piece(shape(m.parts[held.p], held.r), Math.round(held.x - held.by.x), Math.round(held.y - held.by.y), c, false);
  }

  let deal = null;
  function draw(m, now, dt) {
    if (deal !== (m.disk || m.table || m.parts)) { deal = m.disk || m.table || m.parts; shown.clear(); flown = null; }   // another game
    box(INK, 0, 0, SIZE, SIZE);
    if (m.k === 'bonus') solder(m); else if (m.k === 'defrag') defrag(m, now, dt); else if (m.k === 'scan') scan(m); else chain(m, dt);
    const on = Math.floor(now / 600) % 2;
    for (const i of ui.hint || []) bracket(spot(m, i), '#ffd447', on);
    for (const i of ui.look || []) bracket(spot(m, i), '#ffd447', on);
    if (ui.cursor >= 0) bracket(spot(m, ui.cursor), '#8df1fb', 1);
  }
  return { draw, spotAt, middle, gripAt, cornerOf, overTray, party };
}
