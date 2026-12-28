// Board canvas: tiles, animations, particles. Logical resolution 208×208.
import { area, bright, untilBay, LOOP, PATCH, SPEAKER, TAB, MONITOR, WORM, BUFFER, PAUSE, JOKER, MOUSE, CODE, W, N, SCANNER, MAGNET, LOG, CD, FAN, STONE, HOLE, QUBIT, CHANNEL, BUNDLE_COOL, PIPE_COOL, FINALE, track, force, lanes, linkUp, cableCells, tray, blocked, trialLeft } from './engine.js';
import { createTable } from './table.js';
import { createBooms } from './boom.js';
import { createDuel } from './duel.js';
import { STRONG } from './turns.js';
import { tiles, face, outline, attackArt, locked, grey, popup, sector, COLOUR, NAME } from './sprites.js';
import { theme } from './themes.js';
import { areaOf } from './levels.js';
import { PROGRAMS } from './ai.js';
import { lookOf } from './progress.js';
const CELL = 26, SIZE = CELL * W, SIDES = ['#1f8fa6', '#c2562a'];   // SIDES: the fields of a duel, mine and theirs
const px = i => (i % W) * CELL, py = i => Math.floor(i / W) * CELL;
const still = matchMedia('(prefers-reduced-motion: reduce)');

// Short vibration on devices that can do it.
export const canBuzz = 'vibrate' in navigator && matchMedia('(any-pointer: coarse)').matches;
export const buzz = (opts, pattern) => canBuzz && opts.vibrate && navigator.vibrate(pattern);

// Abilities of matched tiles: sound, and a short text where the tile leaves something behind.
const SOUND = { [PATCH]: 'click', [SPEAKER]: 'tube', [TAB]: 'dial', [MONITOR]: 'memory', [WORM]: 'print', [BUFFER]: 'laser', [PAUSE]: 'beep', [JOKER]: 'snap', [MOUSE]: 'stamp', [CODE]: 'coin' };
const GIFT = { [CODE]: d => `+${d.n} coin${d.n > 1 ? 's' : ''}`, [PATCH]: () => 'Free swap!', [MOUSE]: () => 'Line drag!', [MONITOR]: () => 'Next move ×2', [PAUSE]: () => 'Next move: no heat', [BUFFER]: d => d.n && `+${d.n} energy` };

// covered: a full screen menu hides the board, so there is nothing to draw.
export function createView(canvas, audio, opts, covered) {
  const g = canvas.getContext('2d');
  const sprites = new Map();   // tile id -> display position
  let S = null, parts = [], floats = [], beams = [], shake = 0, k = 1, last = 0, lens = { n: W, x: 0, y: 0 }, lines = [0, 0];   // lines: tiles cleared on each ISDN channel in the last move
  const ui = { sel: -1, cursor: -1, hint: null, aim: false, look: null, turns: {}, best: null, mark: false, drag: null, shift: null, spots: null };   // mark, drag: mini-games. spots: 0days that stay visible
  // How much moves besides the tiles, from the settings: 1 is everything, 0 is the same as a system that asks for reduced motion.
  const calm = { get level() { return still.matches ? 0 : (opts.motion ?? 100) / 100; }, get matches() { return this.level === 0; } };
  const table = createTable(g, ui, calm), booms = createBooms(g, CELL, W, calm);
  const duel = createDuel(canvas, document.getElementById('goals'), calm, () => speed());
  // No flicker, for people with epilepsy: the board never flashes, it bounces once instead of trembling, nothing blinks fast. node tools/calm.cjs measures it.
  const nudge = v => { if (!calm.matches) shake = Math.max(shake, Math.min(4, v / 3) * calm.level); };

  // lens: the part of the grid on show. n: cells along its longer side, x and y: where it starts. A board with empty edges is enlarged until it fills the screen.
  const fit = () => { const cell = Math.max(1, Math.ceil(canvas.clientWidth * devicePixelRatio / CELL / lens.n)); canvas.width = canvas.height = CELL * lens.n * cell; k = canvas.width / SIZE; };
  function focus() {
    const used = S.grid.flatMap((c, i) => c?.t === HOLE ? [] : [i]), side = f => { const all = used.map(f); return [Math.min(...all), Math.max(...all) + 1]; };
    const [[l, r], [t, b]] = S.grid.some(c => c?.t === HOLE) ? [side(i => i % W), side(i => Math.floor(i / W))] : [[0, W], [0, W]], n = Math.max(r - l, b - t);
    lens = { n, x: (l + r - n) / 2 * CELL, y: (t + b - n) / 2 * CELL };
    fit();
  }
  const ro = new ResizeObserver(fit);
  ro.observe(canvas);
  // While the AGI runs: prog = { n: step, pace, damage, cool, shots, skipped }. Its steps are squeezed into a fixed time, and one sum is shown at the end instead of a number for each match.
  let prog = null, veil = 0, scan = -1, tape = 0;   // veil: how dark the board is, scan: height of the scan line, tape: stripes while rewinding
  let slow = 1, lit = null;   // slow: pace of everything on the board while a zip bomb unpacks. lit: the tiles it turns into another kind, the rest goes dark
  const tempo = () => (prog ? Math.min(100, opts.tempo) : opts.tempo) / 100 * slow;   // the AGI never runs faster: it would flicker
  const snug = () => 1 - lookOf(opts).margin / 400;   // size of a tile in its cell, from the margin in the settings: 75% at the most margin
  let rushed = false;   // somebody wants to open a menu: the rest of the move is not played out
  const speed = () => rushed ? 0 : (prog?.pace ?? 1) / tempo();
  let glows = Array(N).fill(1);   // how bright each cell is during a power cut
  let rush = null;   // ends the pause that is running
  let glitch = null;   // { cells, plain, at }: the 0days show themselves
  const wait = ms => new Promise(r => { rush = r; setTimeout(r, ms * speed()); });

  function show(state) {   // adopt without animation
    S = state; lines = [0, 0]; glitch = null; sprites.clear(); focus();
    if (!S.boss) journal = [];
    S.grid.forEach((c, i) => c && sprites.set(c.id, { x: px(i), y: py(i), z: 1 }));
  }
  function burst(i, t, n = 7, [x, y] = [px(i) + 13, py(i) + 13]) {
    n = Math.max(2, Math.round(n * calm.level));
    for (; n > 0; n--) {
      const a = Math.random() * 6.3, v = 30 + Math.random() * 95;
      parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 45, s: 1 + Math.random() * 3 | 0, c: Math.random() < 0.3 ? '#fff8e6' : COLOUR[t], life: 0.35 + Math.random() * 0.4 });
    }
  }
  // The messages of a move. quiet: the player has tapped one away, so the rest of this move says nothing, or they are off in the settings.
  let quiet = false;
  const rise = (text, x, y, c = '#fff8e6', size = 16) => floats.push({ text, x, y, c, size, life: 1 }), float = (...what) => { if (!quiet) rise(...what); }, say = (...what) => { if (!quiet) speak(...what); };
  // In a boss fight much happens at once: what has a name goes into one journal, line under line, and each line fades on its own.
  let journal = [];
  function speak(text, x, y, c = '#fff8e6', size = 16) {
    if (!S?.boss) return rise(text, x, y, c, size);
    if (text.startsWith('Chain ×') && journal.at(-1)?.text.startsWith('Chain ×')) journal.pop();   // one line that counts up
    journal = [...journal, { text, c, life: 1 }].slice(-4);
  }

  function hush(i) {   // a tap on cell i: all messages go away until the next move, and the game goes on at once. covers: the journal covered that cell, hit: there was a message
    const covers = i >= 0 && py(i) < journal.length * 15, hit = covers || i >= 0 && floats.some(f => Math.abs(px(i) + 13 - f.x) < f.text.length * f.size * 0.25 + 13 && Math.abs(py(i) + 13 - f.y) < f.size / 2 + 13);
    if (floats.length || journal.length) quiet = true;
    floats = []; journal = []; slow = 1; rush?.();
    return { covers, hit };
  }

  function hurry() { slow = 1; if (prog) prog.skipped = true; else rushed = true; rush?.(); }

  function tween(ms, ease, items) {
    return new Promise(done => {
      const from = items.map(({ sp }) => ({ ...sp })), t0 = performance.now(), len = Math.max(1, ms * speed());
      const frame = now => {
        const t = rushed ? 1 : Math.min(1, Math.max(0, (now - t0) / len));
        items.forEach(({ sp, to }, n) => { for (const key in to) sp[key] = from[n][key] + (to[key] - from[n][key]) * ease(t); });
        t < 1 ? requestAnimationFrame(frame) : done();
      };
      requestAnimationFrame(frame);
    });
  }
  const smooth = t => t * t * (3 - 2 * t);
  const fallen = t => t < 0.8 ? (t / 0.8) ** 2 : 1 - Math.sin((t - 0.8) / 0.2 * Math.PI) * 0.035;

  // A line drag: ui.shift = { i, x, y } from the first touch, then also axis, line and o, how many cells the line has moved. No line: something in it is stuck.
  function pull(line, o) {
    const long = line.length, [dx, dy] = [px(line[1]) - px(line[0]), py(line[1]) - py(line[0])];
    Object.assign(ui.shift, { line, o, ghost: null });
    line.forEach((i, k) => {
      const t = ((k + o) % long + long) % long, f = Math.floor(t), r = t - f, sp = sprites.get(S.grid[i].id), out = [px(line[f]) + dx * r, py(line[f]) + dy * r];
      if (f < long - 1 || !r) return Object.assign(sp, { x: out[0], y: out[1] });
      const back = [px(line[0]) - dx * (1 - r), py(line[0]) - dy * (1 - r)], [near, far] = r < 0.5 ? [out, back] : [back, out];   // it leaves on one side and comes back on the other
      Object.assign(sp, { x: near[0], y: near[1] }); ui.shift.ghost = { c: S.grid[i], at: far };
    });
  }
  const grab = (i, x = 0, y = 0) => { ui.shift = { i, x, y }; };
  function tug(dx, dy) {   // in cells since the first touch. Tells whether the line can move
    const g = ui.shift;
    if (!g.axis && Math.max(Math.abs(dx), Math.abs(dy)) < 0.3) return true;
    g.axis ||= Math.abs(dx) > Math.abs(dy) ? 'row' : 'col';
    const line = g.line || track(S, g.i, g.axis);
    if (!line) { ui.shift = null; return false; }
    pull(line, Math.max(1 - line.length, Math.min(line.length - 1, g.axis === 'row' ? dx : dy)));
    return true;
  }
  const tugAt = e => { const { x, y } = pointAt(e); return tug((x - ui.shift.x) / CELL, (y - ui.shift.y) / CELL); };
  function drop() {   // the finger lets go: { i, axis, n }, or nothing when the line is back where it was
    const { i, axis, line, o } = ui.shift, n = Math.round(o || 0);
    if (n) return { i, axis, n };
    if (line) pull(line, 0);
    ui.shift = null;
  }

  async function swapTween(a, b) {
    const A = sprites.get(S.grid[a].id), B = sprites.get(S.grid[b].id);
    await tween(120, smooth, [{ sp: A, to: { x: px(b), y: py(b) } }, { sp: B, to: { x: px(a), y: py(a) } }]);
  }
  // Before the first move: what the cards add drops onto the board, one card after the other. A tap or a key puts the rest down at once.
  async function arrive(list, onStep) {
    const spots = list.flatMap(q => q.cells || []), sprite = i => sprites.get(S.grid[i].id);
    let hurry = rushed = false;
    const skip = () => { hurry = true; }, events = ['pointerdown', 'keydown'];
    for (const i of spots) sprite(i).z = 0;
    for (const e of events) addEventListener(e, skip);
    await wait(250);
    for (const q of list) {
      if (hurry) break;
      onStep(q);
      float(q.name, SIZE / 2, SIZE / 2, '#ffd447', 24);
      if (!q.cells) audio.play('card');
      await Promise.all((q.cells || []).map(async (i, n) => {
        await wait(n * 130);
        const sp = sprite(i);
        if (!calm.matches) { Object.assign(sp, { y: -CELL, z: 1, fly: true }); await tween(380, fallen, [{ sp, to: { y: py(i) } }]); }
        Object.assign(sp, { z: 1, fly: false });
        audio.play('card'); burst(i, S.grid[i].t, 12);
      }));
      await wait(hurry ? 0 : 650);
    }
    for (const e of events) removeEventListener(e, skip);
    for (const i of spots) sprite(i).z = 1;
    onStep();
  }
  const q3 = i => [i - W, i - 1, i, i + 1, i + W].filter(j => j >= 0 && j < N);
  const NAMES = Object.fromEntries(PROGRAMS.map(p => [p.id, p.name]));
  const act = {
    async shift({ line, n }, next) {   // the rest of the way after the finger has let go, or all of it in a recording
      const { o = 0 } = ui.shift || {}, sp = { get o() { return ui.shift.o; }, set o(v) { pull(line, v); } };
      ui.shift = { line, o };
      audio.play('swap');
      await tween(60 + 40 * Math.abs(n - o), smooth, [{ sp, to: { o: n } }]);
      ui.shift = null; S = next;
    },
    async slide({ a, b }) { audio.play('click'); await swapTween(a, b); },
    async swap({ a, b }) { audio.play('swap'); await swapTween(a, b); },
    async clear(q, next) {
      const power = Math.min(6, q.blasts.length + q.gone.length / 12 + (q.chain - 1) / 2) + (prog && q.blasts.length ? prog.n * 0.7 : 0), from = q.blasts[0]?.i;
      q.blasts.forEach((b, n) => {
        const late = Math.min(0.35, n * 0.07);
        audio.play({ row: 'line', col: 'line', cross: 'line', bomb: 'bomb', magnet: 'magnet' }[b.k], { power, late });
        beams.push({ ...b, life: 1 });
        booms.add(b, power, late);
      });
      if (q.blasts.length) {
        nudge(5 + power * 1.5);
        if (power > 2) { if (!prog) float(booms.word(), SIZE / 2, SIZE / 2 - 24, '#ffd447', 20 + power * 3); }
        booms.shatter(q.gone, from);
        const hit = new Set(q.gone.map(c => c.i));
        S.grid.forEach((c, i) => { if (c && !hit.has(i) && sprites.has(c.id)) booms.kick(sprites.get(c.id), i, from, power); });
      }
      const damage = S.boss && S.boss.hp - next.boss.hp;
      if (damage > 0) {
        const weak = q.gone.filter(c => c.t === S.boss.weak), rest = q.gone.filter(c => tiles[c.t] && c.t !== S.boss.weak), shots = [...weak, ...rest].map(({ i, t }) => ({ i, art: tiles[t] }));
        if (prog) { prog.damage += damage; prog.shots = shots; }
        else {
          duel.hit(shots, Math.round(damage), weak.length > 0);
          if (weak.length) audio.play('hurt');
        }
      }
      if (q.blasts.length || q.gone.length >= 8) buzz(opts, q.gone.length >= 20 ? 40 : 20);
      audio.play('match', { chain: q.chain, size: q.gone.length });
      if (q.made.length) audio.play('made');
      if (S.cable && linkUp(S) !== linkUp(next)) {
        audio.play('unplug');
        say('Cable dead!', SIZE / 2, SIZE / 2 + 30, '#a5f0c5', 22);
      }
      if (prog) prog.cool += q.cool; else if (q.cool > 0) audio.play('cool');
      if (q.gone.some(({ i, t }) => t === LOG && tray(S).includes(i))) audio.play('mail');
      for (const d of new Map((q.did || []).filter(d => d.t !== BUFFER || d.n).map(d => [d.t, d])).values()) audio.play(SOUND[d.t]);   // each sound once
      for (const d of q.did || []) {
        const text = GIFT[d.t]?.(d);
        if (text && !prog) say(text, px(d.i) + 13, py(d.i) + (d.t === CODE ? 30 : -6), COLOUR[d.t], 18);
        if (d.t === TAB && d.cells.length) beams.push({ k: 'row', cells: d.cells, life: 1 });
        if (d.t === WORM) for (const i of d.cells) burst(i, d.t, 9);
      }
      if (next.popups?.length < S.popups?.length) audio.play('close');
      if (trialLeft(next) > trialLeft(S)) { audio.play('trial'); say('Trial started!', SIZE / 2, SIZE / 2 + 30, '#e79bf2', 22); }
      if (next.isdn) { if (Math.min(...q.lines) >= CHANNEL && Math.min(...lines) < CHANNEL) audio.play('plug'); lines = q.lines; }
      if (q.gone.some(({ i, t }) => t !== 'lock' && S.grid[i]?.s === 'loop')) { audio.play('trial'); say('Zip bomb!', SIZE / 2, q.gone.reduce((a, { i }) => a + py(i), 0) / q.gone.length < SIZE / 2 ? SIZE - 60 : 80, '#8df1fb', 20); }
      for (const { i, t } of q.gone) burst(i, t, q.gone.length > 24 ? 4 : 7);
      if (q.gone.length && !prog) {
        const m = q.gone[Math.floor(q.gone.length / 2)].i;
        float(`+${q.pts}`, px(m) + 13, py(m) + 10);
        if (q.chain > 1) say(`Chain ×${q.chain}`, SIZE / 2, 60 + (q.chain % 3) * 14, '#ffd447', 14 + Math.min(12, q.chain * 2));
        if (q.cool) float(`${q.cool > 0 ? '−' : '+'}${Math.abs(q.cool)}°`, px(m) + 13, py(m) + 26, q.cool > 0 ? '#8df1fb' : '#ff6b75');
      }
      if (q.chain > 2) nudge(3);
      const dying = q.gone.flatMap(({ i, t }) => t === 'lock' || !S.grid[i] ? [] : [{ sp: sprites.get(S.grid[i].id), to: { z: 0 } }]).filter(d => d.sp);
      await tween(q.blasts.length ? 230 + power * 20 : 130, t => t < 0.3 ? -t * 0.7 : (t - 0.3) / 0.7 * 1.21 - 0.21, dying);
      next.grid.forEach((c, i) => { if (c && !sprites.has(c.id)) sprites.set(c.id, { x: px(i), y: py(i), z: 1 }); });
      S = next;
      await wait(40);
    },
    async fall(q, next) {
      const items = [];
      for (const lane of lanes(next)) {
        let k = 0;   // index of the new tile in this lane
        const many = !next.back && lane.filter(i => next.grid[i] && !sprites.has(next.grid[i].id)).length > 3;   // these grow in place: a long fall through the board flickers
        for (const i of lane) {
          const c = next.grid[i];
          if (!c) continue;
          if (!sprites.has(c.id)) {
            const x = px(i), y = py(i);
            if (!next.back) k++;
            sprites.set(c.id, many ? { x: x + CELL * ({ left: 1, right: -1 }[next.dir] || 0), y: y + CELL * ({ up: 1, left: 0, right: 0 }[next.dir] ?? -1), z: 0.2 } : next.back ? { x, y, z: 0.45 }
              : { up: { x, y: SIZE + CELL * (k - 1), z: 1 }, left: { x: SIZE + CELL * (k - 1), y, z: 1 }, right: { x: -CELL * k, y, z: 1 } }[next.dir] || { x, y: -CELL * k, z: 1 });
          }
          const sp = sprites.get(c.id);
          if (sp.y !== py(i) || sp.x !== px(i) || sp.z !== 1) items.push({ sp, to: { x: px(i), y: py(i), z: 1 } });
        }
      }
      S = next;
      const far = Math.max(0, ...items.map(({ sp, to }) => Math.abs(to.y - sp.y) + Math.abs(to.x - sp.x))) / CELL;
      await tween(150 + 45 * far, fallen, items);
      audio.play('land');
    },
    async spread(q) { audio.play('spread'); burst(q.i, SCANNER, 12); await wait(260); },
    async boss(q, next) {
      audio.play('boss'); buzz(opts, [40, 50, 40]);
      const n = q.cells.length;
      say(`${next.boss.name} attacks!`, 0, 0, '#ff6b75');
      await duel.strike(attackArt[q.act], q.cells, { heat: 'heat', drain: 'tools' }[q.act]);
      S = next;
      nudge(8);
      // What the attack did and what follows from it.
      const told = { virus: () => [`${n} ${n === 1 ? 'scanner' : 'scanners'}!`, 'Match next to them.'], lock: () => [`${n} tiles locked!`, 'A match opens a lock.'], heat: () => [`+${force(next, 'heat')}° heat!`, 'The PC is hotter now.'], drain: () => [`−${force(next, 'drain')} energy!`, 'Your tools lose power.'], turn: () => ['Gravity turns!', 'Tiles come from a new side.'], fire: () => [`${n} tiles on fire!`, 'Fire adds heat each move.'], mail: () => ['Log files!', 'Bring them to the trash.'], popup: () => ['Warnings!', 'Match next to them.'] }[q.act]();
      say(told.join(' '), 0, 0);
      for (const i of q.cells) burst(i, q.act === 'virus' ? SCANNER : 'lock', 12);
      await wait(900);
    },
    async junk(q, next) {   // from the other player of a duel
      audio.play('boss'); buzz(opts, [40, 50, 40]);
      say({ lock: `${q.n} tiles locked!`, popup: 'Warning window!', heat: `+${q.n}° heat!` }[q.act], SIZE / 2, SIZE / 2, '#ff6b75', 22);
      S = next;
      nudge(8);
      for (const i of q.cells) burst(i, 'lock', 12);
      await wait(400);
    },
    async card(q, next) {   // an action in a duel in turns
      audio.play('made'); S = next;
      for (const i of q.cells) burst(i, 'lock', 6);
      await wait(350);
    },
    async copy(q) { audio.play('copy'); for (const i of q.cells) burst(i, LOG, 10); await wait(200); },
    async popup(q, next) { audio.play('popup'); S = next; for (const i of q.cells) burst(i, 'lock', 3); await wait(220); },
    async flush(q, next) {
      audio.play('flush'); buzz(opts, 30);
      booms.add({ k: 'cross', i: next.pipe.cells.at(-1), cells: next.pipe.cells }, 3, 0);
      for (const i of next.pipe.cells) burst(i, FAN, 8);
      say(`Vents −${PIPE_COOL}°`, SIZE / 2, SIZE / 2, '#8df1fb', 26);
      S = next; await wait(420);
    },
    async bundle() { audio.play('duplex'); say(`Duplex! −${BUNDLE_COOL}°`, SIZE / 2, SIZE / 2 - 20, '#a5f0c5', 24); await wait(350); },
    async phase(q, next) {
      audio.play('phase'); buzz(opts, [60, 40, 120]);
      nudge(12);
      const all = [...Array(N).keys()];
      [[27, 6, 0], [9, 4, 0.18], [54, 5, 0.34]].forEach(([i, power, late]) => { booms.add({ k: 'bomb', i, cells: all }, power, late); audio.play('bomb', { power, late }); });
      show(next);
      all.forEach(i => booms.kick(sprites.get(next.grid[i].id), i, 27, 6));
      say(`Part ${q.n + 1}: ${FINALE[q.n].name}`, SIZE / 2, SIZE / 2, '#ffd447', 30);
      for (let i = 0; i < N; i += 5) burst(i, MAGNET, 3);
      await wait(1100);
    },
    async bay({ cells }, next) {   // the row slides out to the right, the new tiles come in from the left
      const old = cells.map(i => sprites.get(S.grid[i].id));
      audio.play('swap'); say('Hot swap!', SIZE / 2, SIZE / 2, '#ffd447', 24);
      await tween(200, smooth, old.map(sp => ({ sp, to: { x: sp.x + SIZE } })));
      S = next;
      await tween(240, smooth, cells.map(i => { const sp = { x: px(i) - SIZE, y: py(i), z: 1 }; sprites.set(S.grid[i].id, sp); return { sp, to: { x: px(i) } }; }));
      audio.play('land');
    },
    async stagger() { audio.play('stagger'); say('Attack stopped!', SIZE / 2, SIZE / 2, '#8df1fb', 22); await wait(400); },
    async ups() { audio.play('spray'); say('Backup power!', SIZE / 2, SIZE / 2, '#ffd447', 26); await wait(600); },
    async shuffle(q, next) { audio.play('swap'); say('Shuffled', SIZE / 2, SIZE / 2, '#fff8e6', 22); await act.fall(q, next); },
    async spray() { audio.play('spray'); say('−25°', SIZE / 2, SIZE / 2, '#8df1fb', 30); await wait(250); },
    async solder(q) { audio.play('made'); for (const i of q.cells) burst(i, MAGNET, q.cells.length > 4 ? 5 : 10); await wait(150); },
    async rewind(q, next) {   // tiles run back to where they were
      audio.play('rewind'); tape = 1;
      const alive = new Set(next.grid.map(c => c.id)), items = [];
      S.grid.forEach(c => { const sp = sprites.get(c.id); if (sp && !alive.has(c.id)) items.push({ sp, to: { z: 0 } }); });
      if (items.length) await tween(90, smooth, items.splice(0));
      next.grid.forEach((c, i) => {
        if (!sprites.has(c.id)) sprites.set(c.id, { x: px(i), y: py(i), z: 0 });
        items.push({ sp: sprites.get(c.id), to: { x: px(i), y: py(i), z: 1 } });
      });
      S = next;
      await tween(240, smooth, items);
      await wait(60);
    },
    async mind({ id }) {   // the AGI looks at the board
      audio.play('mind'); buzz(opts, 30);
      veil = 0.55;
      say(NAMES[id], SIZE / 2, 40, '#8df1fb', 26);
      const line = { x: 0, y: 0, z: 0 }, t = tween(420, smooth, [{ sp: line, to: { y: SIZE } }]);
      if (!calm.matches) { const watch = () => { scan = line.y < SIZE ? line.y : -1; if (scan >= 0) requestAnimationFrame(watch); }; watch(); }
      await t;
      scan = -1; veil = id === 'chain' ? 0.25 : 0;
    },
    async surge({ n, of, cells }) {   // one step of a program. The step after the last one sets off all special tiles
      prog.n = n;
      const end = n > of, [x, y] = end ? [SIZE / 2, SIZE / 2] : [px(cells[0]) + 13, py(cells[0]) + 13];
      audio.play('surge', { n, end });
      if (end) {
        veil = 0.7;
        if (!calm.matches) for (const i of cells) booms.pull(i, 27);
        ui.look = cells; await wait(420); ui.look = null;
        veil = 0; booms.nova(9); buzz(opts, [60, 30, 160]);
        for (const late of [0, 0.16, 0.32]) audio.play('bomb', { power: 6, late });
        nudge(18);
        float('KA-BOOM!', SIZE / 2, SIZE / 2, '#ffd447', 44);
        return;
      }
      ui.best = cells;
      if (of > 2) { float(`${n}`, x, Math.max(y - 4, n === 1 ? 90 : 0), ['#8df1fb', '#a5f0c5', '#ffd447', '#ff9a4a', '#ff6b75'][n - 1], 24 + n * 7); veil = 0.1 + n * 0.08; }
      await wait(110); ui.best = null;
      if (of > 2) { booms.add({ k: 'bomb', i: cells[1], cells: q3(cells[1]) }, n + 1, 0.05); nudge(2 + n * 2); }
    },
    async sweep({ cells }, next) {   // column by column
      audio.play('sweep');
      for (let x = 0; x < W; x++) { for (const i of cells) if (i % W === x) burst(i, S.grid[i].lock ? 'lock' : S.grid[i].t, 8); await wait(45); }
      S = next; await wait(120);
    },
    async build({ cells }, next) { audio.play('made'); S = next; show(next); for (const i of cells) burst(i, MAGNET, 12); await wait(420); },
    async compile({ t, cells }, next) { audio.play('sweep'); for (const i of cells) burst(i, t, 8); S = next; say(`${NAME[t]} compiled!`, SIZE / 2, SIZE / 2, '#8df1fb', 24); await wait(500); },
    async loop({ cells }, next) {
      const high = cells.reduce((a, i) => a + py(i), 0) / cells.length < SIZE / 2;   // the text keeps clear of the tiles that change
      audio.play('made'); say(`Unpacking ${LOOP - next.loop} of ${LOOP}`, SIZE / 2, high ? SIZE - 24 : 50, '#8df1fb', 24);
      // The tiles rise, turn over into another kind like a card and drop back, in slow motion if the player likes it, but not against the clock. A tap ends the slow motion.
      const all = (list, to) => list.map(i => ({ sp: sprites.get(S.grid[i].id), to })), other = cells.filter(i => S.grid[i].t !== next.grid[i].t), calmly = opts.slow && !prog && !['timed', 'duel'].includes(S.goals[0]?.k);
      if (calmly) { slow = 0.36; lit = cells; }
      await tween(130, smooth, all(cells, { z: 1.5 }));
      if (calmly) await wait(170);   // time to see the old kind, and after the turn the new one
      for (const i of cells) sprites.get(S.grid[i].id).w = 1;
      await tween(calmly ? 110 : 60, smooth, all(other, { w: 0 }));
      S = next;
      for (const i of other) burst(i, S.grid[i].t, 8);
      await tween(calmly ? 110 : 60, smooth, all(other, { w: 1 }));
      if (calmly) await wait(170);
      await tween(130, smooth, all(cells, { z: 1 }));
      slow = 1; lit = null;
    },
    async armed({ i, chain }, next) {   // where it comes from: the chain is named and everything but the new tile goes dark for a moment
      S = next; audio.play('trial'); burst(i, S.grid[i].t, 12);
      say(`Chain ×${chain}: a zip bomb!`, SIZE / 2, i < N / 2 ? SIZE * 0.75 : SIZE * 0.3, '#8df1fb', 16);
      ui.look = [i]; await wait(1100); ui.look = null;
    },
    async zero({ cells, id }, next) {
      const { cells: all, open } = next.zero;
      audio.play('award'); buzz(opts, [30, 50, 30]); ui.look = id ? all : cells;
      for (const i of ui.look) burst(i, S.grid[i].t, 14);
      speak(id ? all.length > 1 ? `All ${all.length} 0days found!` : '0day found!' : `0day ${open.length} of ${all.length}`, SIZE / 2, py(cells[0]) < SIZE / 2 ? SIZE * 0.85 : SIZE * 0.15, '#6bffb0', 28);
      await wait(id ? 1500 : 800); ui.look = null;
    },
    async flip() { audio.play('spread'); say('Gravity turns!', SIZE / 2, SIZE / 2, '#ffd447', 24); await wait(300); },
    async end() {},
  };
  // How long a step of the AGI takes on its own, and how long the AGI may take for all steps up to the next one: about 5 seconds in total.
  const LONG = { swap: 120, clear: 420, fall: 420, flush: 420, shuffle: 420 }, FAST = ['mind', 'surge', 'sweep', 'build', ...Object.keys(LONG)];
  const pace = (steps, at) => {
    let sum = 0;
    for (let k = at + 1; LONG[steps[k]?.k]; k++) sum += LONG[steps[k].k];
    return Math.min(1, (steps[at].n > steps[at].of ? 900 : 600) / sum);
  };
  function sumUp() {   // what the program did, once it is over
    const { damage, cool, shots, skipped } = prog;
    prog = null; veil = 0; scan = -1; ui.best = ui.look = null;
    if (skipped) { show(S); booms.nova(6); audio.play('bomb', { power: 5 }); }
    if (damage > 0) { duel.hit(shots, Math.round(damage), true); audio.play('hurt'); }
    if (cool > 0) { float(`−${Math.round(cool)}°`, SIZE / 2, SIZE - 30, '#8df1fb', 30); audio.play('cool'); }
  }
  async function play(steps, onStep) {
    lines = [0, 0]; rushed = false; quiet = !opts.messages;
    const skip = () => { if (prog && performance.now() - prog.since > 500) prog.skipped = true; };   // the tap that started it does not count
    if (steps[0].k === 'mind') { prog = { n: 0, damage: 0, cool: 0, since: performance.now() }; for (const e of ['pointerdown', 'keydown']) addEventListener(e, skip); }
    for (const [at, q] of steps.entries()) {
      if (prog && !FAST.includes(q.k)) sumUp();
      if (prog?.skipped) { S = q.S; continue; }
      if (rushed) { onStep(steps.at(-1)); show(steps.at(-1).S); break; }
      if (prog && q.k === 'surge') prog.pace = 1;
      onStep(q);
      await act[q.k](q, q.S);
      if (prog && q.k === 'surge') prog.pace = pace(steps, at);
      S = q.S;
    }
    rushed = false;
    for (const e of ['pointerdown', 'keydown']) removeEventListener(e, skip);
    if (S.trial && S.moves === S.trial && steps.some(q => q.k === 'swap')) { audio.play('expire'); say('Trial over', SIZE / 2, SIZE / 2, '#c9d3d8', 22); }
    const alive = new Set(S.grid.map(c => c?.id));
    for (const id of sprites.keys()) if (!alive.has(id)) sprites.delete(id);
  }
  async function refuse(a, b) {
    rushed = false;
    if (!S.grid[a] || !S.grid[b] || S.grid[a].lock || S.grid[b].lock || [a, b].some(i => [STONE, HOLE, QUBIT].includes(S.grid[i].t))) { audio.play('nope'); return; }
    audio.play('swap');
    await swapTween(a, b);
    audio.play('nope');
    const A = sprites.get(S.grid[a].id), B = sprites.get(S.grid[b].id);
    await tween(120, smooth, [{ sp: A, to: { x: px(a), y: py(a) } }, { sp: B, to: { x: px(b), y: py(b) } }]);
  }

  function bracket(i, c, grow) {
    const x = px(i) - grow + 1, y = py(i) - grow + 1, e = CELL - 2 + grow * 2;
    g.fillStyle = c;
    for (const [a, b, w, h] of [[0, 0, 7, 2], [0, 0, 2, 7], [e - 7, 0, 7, 2], [e - 2, 0, 2, 7], [0, e - 2, 7, 2], [0, e - 7, 2, 7], [e - 7, e - 2, 7, 2], [e - 2, e - 7, 2, 7]]) g.fillRect(x + a, y + b, w, h);
  }
  function special(c, x, y, now, quiet) {   // quiet: no frame, when the solder iron has filled whole lines
    const on = Math.floor(now / 300) % 4;
    g.fillStyle = '#fff8e6';
    if (c.s === 'row') for (const yy of [8, 15]) { g.fillRect(x, y + yy, 24, 2); g.fillStyle = '#ffd447'; g.fillRect(x + on * 6, y + yy, 6, 2); g.fillStyle = '#fff8e6'; }
    if (c.s === 'col') for (const xx of [8, 15]) { g.fillRect(x + xx, y, 2, 24); g.fillStyle = '#ffd447'; g.fillRect(x + xx, y + on * 6, 2, 6); g.fillStyle = '#fff8e6'; }
    if (c.s === 'loop') {   // an arrow running round in a circle
      g.fillStyle = '#1d1428'; g.fillRect(x + 5, y + 5, 14, 14);
      for (const [n, [dx, dy, w, h]] of [[8, 7, 8, 2], [15, 9, 2, 8], [8, 15, 7, 2], [7, 11, 2, 4]].entries()) { g.fillStyle = n === on ? '#ffd447' : '#8df1fb'; g.fillRect(x + dx, y + dy, w, h); }
      g.fillStyle = '#8df1fb'; g.fillRect(x + 6, y + 10, 4, 2); g.fillRect(x + 7, y + 9, 2, 1);
    }
    if (c.s === 'bomb') {
      g.fillStyle = on % 2 ? '#ffd447' : '#fff8e6';
      if (!quiet) { g.fillRect(x - 1, y - 1, 26, 2); g.fillRect(x - 1, y + 23, 26, 2); g.fillRect(x - 1, y - 1, 2, 26); g.fillRect(x + 23, y - 1, 2, 26); }
      g.fillStyle = '#1d1428'; g.fillRect(x + 7, y + 6, 11, 13);
      g.fillStyle = '#ffd447'; g.fillRect(x + 12, y + 7, 3, 4); g.fillRect(x + 9, y + 11, 7, 2); g.fillRect(x + 10, y + 13, 3, 5);
    }
  }
  function cable(now) {   // jacket on both sides of the line, with data packets running along it while it is live
    const up = linkUp(S), flat = S.cable[1] - S.cable[0] < W, x = px(S.cable[0]), y = py(S.cable[0]);
    const bar = (at, side, len, wide) => flat ? g.fillRect(at, y + side, len, wide) : g.fillRect(x + side, at, wide, len);
    for (const side of [0, CELL - 3]) {
      g.fillStyle = '#0c0812'; bar(0, side, SIZE, 3);
      g.fillStyle = up ? '#ff4b2e' : '#6a5a78';
      for (let at = 0; at < SIZE; at += up ? SIZE : 8) bar(at, side + 1, up ? SIZE : 4, 1);
      if (up) { g.fillStyle = '#ffd447'; for (let n = 0; n < 4; n++) bar(Math.floor(((calm.matches ? 0 : now / 14) + n * SIZE / 4) % SIZE), side, 6, 3); }
    }
  }
  function heatPipe({ cells, open }) {   // walls along the tube: grey while clogged, bright where a piece is open
    cells.forEach((i, n) => {
      const joined = [cells[n - 1], cells[n + 1]], x = px(i), y = py(i);
      g.fillStyle = open.includes(i) ? '#36b9cd' : '#857b8c';
      for (const [j, a, b, w, h] of [[i - W, 0, 0, CELL, 2], [i + W, 0, CELL - 2, CELL, 2], [i - 1, 0, 0, 2, CELL], [i + 1, CELL - 2, 0, 2, CELL]]) if (!joined.includes(j)) g.fillRect(x + a, y + b, w, h);
    });
  }
  // A 0day shows itself once: plain ones three times and bright, all others for less than half a second, longer and brighter with every win of the level. At most two flashes a second.
  const flicker = (cells, plain, wins) => { glitch = { cells, plain, wins, at: performance.now() }; };
  function flash(now) {
    const { cells, plain, wins, at } = glitch, t = Math.max(0, now - at) / (plain ? 1800 : 450 + wins * 350);
    if (t >= 1) { glitch = null; return; }
    const v = calm.matches ? 1 : Math.abs(Math.sin(t * Math.PI * (plain ? 3 : 1)));
    for (const i of cells) {
      g.fillStyle = `rgba(107,255,176,${v * (plain ? 0.85 : 0.5 + wins * 0.06)})`; g.fillRect(px(i), py(i), CELL, CELL);
      g.fillStyle = `rgba(29,20,40,${v * 0.5})`; for (let y = 1; y < CELL; y += 4) g.fillRect(px(i), py(i) + y, CELL, 1);
    }
  }
  function trashBin() {   // one slot per lane, lit where a log file is on its way
    const flat = !['left', 'right'].includes(S.dir);
    lanes(S).forEach(lane => {
      const i = lane[0], far = ['up', 'left'].includes(S.dir) ? 0 : CELL - 2;
      g.fillStyle = lane.some(j => S.grid[j]?.t === LOG) ? '#5bd8e8' : '#4b5a70';
      if (flat) g.fillRect(px(i) + 3, py(i) + far, CELL - 6, 2); else g.fillRect(px(i) + far, py(i) + 3, 2, CELL - 6);
    });
  }
  function channels() {   // a seam between the halves and four lamps for each
    g.fillStyle = '#5b6672';
    for (let y = 0; y < SIZE; y += 8) g.fillRect(SIZE / 2 - 1, y, 2, 4);
    for (const n of [0, 1]) for (let k = 0; k < CHANNEL; k++) { g.fillStyle = '#1d1428'; g.fillRect(n * SIZE / 2 + 32 + k * 10, 0, 9, 5); g.fillStyle = k < lines[n] ? '#6be39a' : '#4a5560'; g.fillRect(n * SIZE / 2 + 33 + k * 10, 1, 7, 3); }
  }
  function flame(now) {   // burning tile
    const f = Math.floor(now / 250) % 3;
    for (const [c, h] of [['#e5432d', 9], ['#ffb04a', 6], ['#fff2b0', 3]]) {
      g.fillStyle = c;
      for (let x = 1; x < 22; x += 4) { const t = h - (x / 4 + f | 0) % 3 * 2; if (t > 0) g.fillRect(x, 24 - t, 4, t); }
    }
  }
  function draw(now) {
    requestAnimationFrame(draw);
    if (covered() || now - last < 10) return;   // screens with 120 pictures a second get every other one
    const dt = Math.min(0.05, (now - last) / 1000) * tempo(); last = now;
    if (!S) return;
    g.imageSmoothingEnabled = false;
    g.setTransform(k, 0, 0, k, 0, 0);
    g.fillStyle = '#1d1428'; g.fillRect(0, 0, SIZE, SIZE);
    const zoom = W / lens.n;
    g.scale(zoom, zoom); g.translate(-lens.x, -lens.y);
    const { cells } = theme(areaOf(S.level));
    if (shake > 0) { g.translate(0, Math.round(shake)); shake -= dt * 14; }
    for (let i = 0; i < N; i++) {
      if (S.grid[i]?.t === HOLE) { g.fillStyle = '#1d1428'; g.fillRect(px(i), py(i), CELL, CELL); continue; }
      g.drawImage(cells[1 - (i + Math.floor(i / W)) % 2], px(i), py(i));
      if (S.floor[i]) g.drawImage(sector[S.floor[i] - 1], px(i), py(i));
      const f = S.table?.fields?.[i];
      if (f) {   // whose field it is, see turns.js. A frame: it holds one hit
        g.fillStyle = SIDES[+((f > 0 ? 0 : 1) !== ui.side)]; g.fillRect(px(i), py(i), CELL, CELL);
        if (Math.abs(f) === STRONG) { g.strokeStyle = '#fff8e6'; g.lineWidth = 1; g.strokeRect(px(i) + .5, py(i) + .5, CELL - 1, CELL - 1); }
      }
      if (S.puzzle && ['left', 'right'].includes(S.dir) && !S.grid[i] && (i + Math.floor(i / W)) % 2) {   // small arrow: tiles slide this way
        g.fillStyle = 'rgba(255,248,230,.16)';
        for (let n = 0; n < 4; n++) g.fillRect(px(i) + (S.dir === 'left' ? 11 + n : 14 - n), py(i) + 12 - n, 2, 1 + n * 2);
      }
    }
    const far = 15 * snug();
    S.back?.forEach((c, i) => {   // back layer: grey, smaller, darker, shifted to the top right. The margin shrinks it like the tiles in front
      g.globalAlpha = 0.6; g.drawImage(grey[c.t], px(i) + 25 - far, py(i) + 1, far, far); g.globalAlpha = 1;
    });
    const crowded = S.grid.filter(c => c?.s === 'bomb').length > 4;
    for (const flying of [false, true]) { if (flying && lit) {
      g.fillStyle = `rgba(13,8,28,${Math.min(0.6, Math.max(0, sprites.get(S.grid[lit[0]].id).z - 1) * 1.3)})`; g.fillRect(0, 0, SIZE, SIZE);
    } S.grid.forEach((c, i) => {   // tiles that fly in come last, on top of the others
      const sp = c && sprites.get(c.id);
      if (!sp || !!(sp.fly || lit?.includes(i)) !== flying || sp.z <= 0 || c.t === HOLE) return;
      if (sp.kx || sp.ky) { const slow = Math.exp(-dt * 11); sp.kx = Math.abs(sp.kx) < 0.2 ? 0 : sp.kx * slow; sp.ky = Math.abs(sp.ky) < 0.2 ? 0 : sp.ky * slow; }
      let x = Math.round(sp.x + (sp.kx || 0)) + 1, y = Math.round(sp.y + (sp.ky || 0)) + 1;
      if (c.t === SCANNER && !calm.matches) y += Math.round(Math.sin(now / 220 + i));
      if (ui.hint?.includes(i) && !calm.matches) y -= Math.abs(Math.round(Math.sin(now / 160) * 3));
      const d = Math.round(PX_ * sp.z), o = (PX_ - d) / 2;
      g.save();
      g.translate(x, y);
      if (S.back) { g.translate(0, 5); g.scale(0.79, 0.79); }
      if (lookOf(opts).margin && c.t !== QUBIT) { g.translate(12, 12); g.scale(snug(), snug()); g.translate(-12, -12); }   // a quantum block fills its cell
      const shut = blocked(S, i);
      if (c.t === CD && !shut && !calm.matches) { g.translate(12, 12); g.rotate(Math.floor(now / 400) % 4 * Math.PI / 2); g.translate(-12, -12); }
      if (S.boss?.weak === c.t && !c.lock && !shut && sp.z === 1) {   // weak spot of the boss
        g.globalAlpha = calm.matches ? 0.9 : 0.6 + 0.4 * Math.sin(now / 230);
        g.drawImage(outline[c.t], -2, -2); g.globalAlpha = 1;
      }
      g.drawImage(c.lock ? locked[c.t][c.lock - 1] : shut ? grey[c.t] : face(c), o + d * (1 - (sp.w ?? 1)) / 2, o, d * (sp.w ?? 1), d);
      if (sp.z > 0.99 && !shut) { special(c, 0, 0, now, crowded); if (c.hot) flame(now + i * 90); }
      g.restore();
      if (c.id === S.target) bracket(i, Math.floor(now / 600) % 2 ? '#a4e02e' : '#4d7d0c', 0);
    }); }
    S.floor.forEach((n, i) => { if (n > 1) { const [x, y] = [px(i) + 19, py(i) + 18]; g.fillStyle = '#1d1428'; g.fillRect(x, y, 7, 8); g.fillStyle = '#ffd447'; for (const [a, b, w, h] of [[2, 1, 3, 1], [4, 2, 1, 1], [2, 3, 3, 1], [2, 4, 1, 1], [2, 5, 3, 1]]) g.fillRect(x + a, y + b, w, h); } });   // two layers of the firewall: a 2 in the corner, so the board and the counter say the same
    if (ui.shift?.line) {
      const { line, ghost } = ui.shift, [a, b] = [line[0], line.at(-1)];
      if (ghost) g.drawImage(face(ghost.c), Math.round(ghost.at[0]) + 13 - 12 * snug(), Math.round(ghost.at[1]) + 13 - 12 * snug(), PX_ * snug(), PX_ * snug());
      g.strokeStyle = '#ffd447'; g.lineWidth = 2; g.strokeRect(px(a), py(a), px(b) - px(a) + CELL, py(b) - py(a) + CELL);
    }
    if (S.lit) {   // power cut: the light follows the moves, a tap is a torch
      const torch = [ui.sel, ui.cursor, ...(ui.hint || []), ...(ui.look || [])].filter(i => i >= 0).flatMap(i => area(i, 2));
      glows = glows.map((v, i) => { const to = +(bright(S, i) || torch.includes(i)); return calm.matches ? to : v + Math.max(-dt * 4, Math.min(dt * 6, to - v)); });
      glows.forEach((v, i) => { if (v < 1) { g.fillStyle = `rgba(7,5,16,${0.9 * (1 - v)})`; g.fillRect(px(i), py(i), CELL, CELL); } });
    }
    if (S.bay !== undefined) {   // the row that goes next, on its rails
      const y = S.bay * CELL, soon = untilBay(S) === 1;
      g.fillStyle = soon ? '#ffd447' : '#c9d3d8'; g.fillRect(0, y, SIZE, 1); g.fillRect(0, y + CELL - 1, SIZE, 1);
      for (const x of [0, SIZE - 3]) g.fillRect(x, y, 3, CELL);
    }
    if (veil > 0) { g.fillStyle = `rgba(13,8,28,${veil})`; g.fillRect(0, 0, SIZE, SIZE); }
    if (S.raid) { g.fillStyle = '#8df1fb'; for (let y = 0; y < SIZE; y += 8) g.fillRect(SIZE / 2 - 1, y + 1, 2, 5); }   // the mirror between the two disks
    if (S.cable) cable(now);
    if (S.pipe) heatPipe(S.pipe);
    if (S.mail) trashBin();
    if (S.isdn) channels();
    for (const i of S.popups || []) g.drawImage(popup, px(i), py(i));
    if (glitch) flash(now);
    for (const i of ui.spots || []) if (!S.zero.open.includes(i)) {   // won so often that the 0days stay visible. A frame that does not blink, the tile in it can be read
      g.fillStyle = 'rgba(107,255,176,.28)'; g.fillRect(px(i), py(i), CELL, CELL);
      g.strokeStyle = '#6bffb0'; g.lineWidth = 2; g.strokeRect(px(i) + 1, py(i) + 1, CELL - 2, CELL - 2);
    }
    if (ui.look) {   // Atto points at tiles: dim everything else
      g.fillStyle = 'rgba(29,20,40,.72)';
      for (let i = 0; i < N; i++) if (!ui.look.includes(i)) g.fillRect(px(i), py(i), CELL, CELL);
      for (const i of ui.look) bracket(i, '#ffd447', Math.floor(now / 600) % 2);
    }
    if (ui.best) {   // move marked by the AI or chosen by the AGI: one small link between the two tiles
      const [x, y] = [px, py].map(f => (f(ui.best[0]) + f(ui.best[1])) / 2 + 13), flat = px(ui.best[0]) !== px(ui.best[1]), [w, h] = flat ? [10, 4] : [4, 10];
      g.fillStyle = '#1d1428'; g.fillRect(x - w / 2 - 1, y - h / 2 - 1, w + 2, h + 2);
      g.fillStyle = '#8df1fb'; g.fillRect(x - w / 2, y - h / 2, w, h);
    }
    if (ui.cursor >= 0) bracket(ui.cursor, ui.aim ? '#ff6b75' : '#8df1fb', 1);
    if (ui.sel >= 0) bracket(ui.sel, '#fff8e6', Math.floor(now / 600) % 2);
    if (S.mini) table.draw(S.mini, now, dt);
    const glow = new Map();   // light on the cells of a blast. Each cell is lit once, however many blasts cross there
    for (const b of beams) { for (const i of b.cells) glow.set(i, Math.max(glow.get(i) || 0, Math.sin(Math.max(0, b.life) * Math.PI))); b.life -= dt * 2; }
    g.fillStyle = '#ffd447';
    for (const [i, v] of glow) { g.globalAlpha = v * 0.15; g.fillRect(px(i), py(i), CELL, CELL); }
    g.globalAlpha = 1;
    beams = beams.filter(b => b.life > 0);
    booms.draw(dt);
    for (const p of parts) { p.vy += 330 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; g.fillStyle = p.c; g.fillRect(Math.round(p.x), Math.round(p.y), p.s, p.s); }
    parts = parts.filter(p => p.life > 0);
    g.setTransform(k, 0, 0, k, 0, 0);   // text keeps its size
    g.textAlign = 'center';
    for (const f of floats) {
      f.life -= dt * 1.1; f.y -= dt * 18;
      g.font = `${f.size + 4}px "Jersey 10", monospace`; g.lineWidth = 4; g.lineJoin = 'round'; g.strokeStyle = '#1d1428';
      const half = g.measureText(f.text).width / 2 + 2, x = Math.max(half, Math.min(SIZE - half, (f.x - lens.x) * zoom));
      const y = Math.max(f.size, (f.y - lens.y) * zoom);
      g.strokeText(f.text, x, y); g.fillStyle = f.c; g.fillText(f.text, x, y);
    }
    floats = floats.filter(f => f.life > 0);
    for (const [n, line] of journal.entries()) {
      line.life -= dt / 6;
      g.globalAlpha = Math.max(0, Math.min(1, line.life * 2.5));   // the last bit of its time it fades
      g.fillStyle = 'rgba(29,20,40,.88)'; g.fillRect(0, n * 15, SIZE, 15);
      g.font = '14px "Jersey 10", monospace'; g.fillStyle = line.c; g.fillText(line.text, SIZE / 2, n * 15 + 11, SIZE - 8);
    }
    g.globalAlpha = 1;
    journal = journal.filter(line => line.life > 0);
    if (scan >= 0) { g.fillStyle = 'rgba(91,216,232,.25)'; g.fillRect(0, scan - 18, SIZE, 18); g.fillStyle = '#8df1fb'; g.fillRect(0, scan, SIZE, 2); }
    if (tape > 0) {   // rewinding: torn stripes like on an old tape
      tape -= dt * 3;
      for (let n = 0; n < 5; n++) { const y = (n * 44 + 14 + (calm.matches ? 0 : now / 8)) % SIZE; g.fillStyle = n % 2 ? 'rgba(255,248,230,.22)' : 'rgba(29,20,40,.5)'; g.fillRect(0, y, SIZE, 2 + n % 3 * 2); }
      for (const x of [SIZE / 2 - 30, SIZE / 2]) for (let k = 0; k < 15; k++) { g.fillStyle = '#ffd447'; g.fillRect(x + k * 2, SIZE / 2 - k, 2, k * 2 + 2); }
    }
  }
  const PX_ = 24;
  requestAnimationFrame(draw);
  const pointAt = e => { const r = canvas.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * lens.n * CELL + lens.x, y: (e.clientY - r.top) / r.height * lens.n * CELL + lens.y }; };
  const cellAt = e => {
    const { x, y } = pointAt(e), cx = Math.floor(x / CELL), cy = Math.floor(y / CELL);
    if (S.mini) return table.spotAt(S.mini, x, y);
    return cx >= 0 && cy >= 0 && cx < W && cy < W ? cy * W + cx : -1;
  };
  const pop = (i, t) => burst(i, t, 9, table.middle(S.mini, i));
  return { ui, pop, flicker, hush, hurry, tug, drop, tugAt, grab: (i, e) => { const { x, y } = e ? pointAt(e) : {}; grab(i, x, y); }, pointAt, gripAt: (p, at) => table.gripAt(S.mini, p, at), cornerOf: d => table.cornerOf(S.mini, d), overTray: table.overTray, party: table.party, show, arrive, play, refuse, cellAt, announce: text => speak(text, SIZE / 2, SIZE / 2, '#ffd447', 24), tell: text => say(text, SIZE / 2, SIZE / 2, '#ffd447', 24) };
}
