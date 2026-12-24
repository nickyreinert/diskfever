// Builds the mini-games over all levels, plays the solution through the real rules, prints generation times.
// Usage: node test/minis.js [games per level] [highest level]
import * as E from '../js/engine.js';
import { build, bonusKind } from '../js/levels.js';
import { MINIS } from '../js/minis.js';
import { cells } from '../js/defrag.js';
import { errors } from '../js/scan.js';
import { solve } from '../js/chain.js';
const PER = +process.argv[2] || 80, TOP = +process.argv[3] || 300;
const mid = (list, p) => list.sort((a, b) => a - b)[Math.floor((list.length - 1) * p)], all = {};
const show = l => `median ${mid(l, 0.5).toFixed(1)} ms, max ${mid(l, 1).toFixed(1)}`;
for (let n = 1; n <= TOP; n++) {
  const k = bonusKind(n);
  if (!MINIS[k]) continue;
  const { play, hint } = MINIS[k], time = [], tips = [], moves = [];
  for (let seed = 0; seed < PER; seed++) {
    const fail = why => { throw Error(`Level ${n}, ${k}, seed ${seed}: ${why}`); };
    const t = performance.now(), start = build(n, seed * 7919, ['sink', 'boot']);
    let took = performance.now() - t, S = start, count = 0;
    if (JSON.stringify(build(n, seed * 7919, [])) !== JSON.stringify(start)) fail('not the same game for the same seed');
    if (E.won(S) || E.bonusOver(S) || E.crashed(S) || S.heatStep || S.heat) fail('wrong start');
    const go = m => {
      const mini = play(S.mini, m);
      if (!mini) fail(`move ${JSON.stringify(m)} refused`);
      S = { ...S, mini: JSON.parse(JSON.stringify(mini)) }; count++;   // as after a reload
    };
    const tip = () => { const q = performance.now(), m = hint(S.mini); tips.push(performance.now() - q); if (m === undefined) fail('no solution'); return m; };
    if (k === 'scan') {   // the board depends on the first tap: a different one for each seed
      const q = performance.now(), first = seed % (S.mini.w * S.mini.h);
      go({ open: first }); took += performance.now() - q;
      if (S.mini.open.length < 4 || S.mini.bad.length !== S.mini.count) fail('first tap opens no area');
      while (!E.won(S)) { go({ open: tip() }); if (errors(S.mini)) fail('opened a bad sector'); }
      // also after mistakes: a careless player can still finish by logic
      S = { ...S, mini: { ...play(start.mini, { open: first }), tries: 99 } };
      for (let b = seed % 3; b >= 0; b--) go({ open: S.mini.bad[b] });
      while (!E.won(S)) go({ open: tip() });
    } else {
      if (k === 'chain') for (const m of solve(S.mini)) go(m); else while (!E.won(S)) go(tip());
      if (k === 'defrag' && cells(S.mini).filter(Boolean).length !== S.mini.disk.filter(Boolean).length) fail('lost a part');
      // hint after random moves: either a way on, or an undo that helps
      let m = start.mini;
      for (let r = 0; r < 6; r++) { const free = k === 'bonus' ? m.parts.flatMap((_, p) => { const q = MINIS.bonus.fit(m, p, (r + p) % 4, (r * 5 + seed + p) % (m.w * m.h)); return q && play(m, q) ? [q] : []; }) : k === 'chain' ? MINIS.chain.moves(m) : [[cells(m).findIndex((c, i) => c && !c.fix && i % 5 === (r + seed) % 5), cells(m).indexOf(null)]]; if (!free.length) break; m = play(m, free[(r * 7 + seed) % free.length]) || m; }
      if (MINIS[k].left(m)) { const q = performance.now(); while (hint(m) === undefined) { if (!m.log.length) fail('undo does not help'); m = { ...m, log: m.log.slice(0, -1) }; } tips.push(performance.now() - q); }
      moves.push(count);
    }
    if (!E.won(S)) fail('not won');
    if (k === 'scan') moves.push(count);
    time.push(took);
  }
  (all[k] ||= []).push(...time);
  console.log(`Level ${String(n).padStart(3)}  ${k.padEnd(6)}  ${mid(moves, 0)}-${mid(moves, 1)} moves  build ${show(time)}  hint max ${mid(tips, 1).toFixed(1)}`);
}
for (const k in all) console.log(`${k}: ${all[k].length} games, all solved. Build: ${show(all[k])}`);
// Solder: a tap turns a part on the board, and it never lies on something else. A drag moves it in one step.
for (let n = 1; n <= 200; n++) {
  const { solve, play, turnOn, land, spots, placed, layout } = MINIS.bonus, m = build(7, n, []).mini;
  let on = m;
  for (const move of solve(m)) on = play(on, move);
  for (const [p, { r, at }] of placed(on)) {
    const cell = spots(on, p, r, at)[0], move = turnOn(on, p, cell), turned = move && play(on, move);
    if (move && (!turned || layout(turned).filter(q => q === p).length !== m.parts[p].cells.length || placed(turned).size !== placed(on).size)) throw Error(`Solder ${n}: turned badly`);
    if (land(on, p, r, at % m.w + 0.3, Math.floor(at / m.w) - 0.3)?.[2] !== at) throw Error(`Solder ${n}: does not snap back`);
  }
}
