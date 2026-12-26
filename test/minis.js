// Builds the mini-games over all levels, plays the solution through the real rules, prints generation times.
// Usage: node test/minis.js [games per level] [highest level]
import * as E from '../js/engine.js';
import { build, bonusKind } from '../js/levels.js';
import { MINIS } from '../js/minis.js';
import { cells } from '../js/defrag.js';
import { errors } from '../js/scan.js';
import { solve } from '../js/chain.js';
import { board } from '../js/challenge.js';
import { FIRST } from '../js/playroom.js';
const PER = +process.argv[2] || 80, TOP = +process.argv[3] || 300;
const mid = (list, p) => list.sort((a, b) => a - b)[Math.floor((list.length - 1) * p)], all = {};
const show = l => `median ${mid(l, 0.5).toFixed(1)} ms, max ${mid(l, 1).toFixed(1)}`;
const levels = Array.from({ length: TOP }, (_, i) => i + 1).filter(n => MINIS[bonusKind(n)]).map(n => [`Level ${String(n).padStart(3)}`, bonusKind(n), (seed, cards) => build(n, seed, cards)]);
const sizes = ['bonus', 'defrag', 'chain'].flatMap(k => MINIS[k].sizes.map((_, step) => [`Size ${step + 1}   `, k, seed => board('minis', seed, [], [], { ...FIRST, k, step })]));   // as a game mode, up to the largest
for (const [name, k, deal] of [...levels, ...sizes]) {
  const { play, hint } = MINIS[k], time = [], tips = [], moves = [];
  for (let seed = 0; seed < PER; seed++) {
    const fail = why => { throw Error(`${name}, ${k}, seed ${seed}: ${why}`); };
    const t = performance.now(), start = deal(seed * 7919, ['sink', 'boot']);
    let took = performance.now() - t, S = start, count = 0;
    if (JSON.stringify(deal(seed * 7919, [])) !== JSON.stringify(start)) fail('not the same game for the same seed');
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
  console.log(`${name}  ${k.padEnd(6)}  ${mid(moves, 0)}-${mid(moves, 1)} moves  build ${show(time)}  hint max ${mid(tips, 1).toFixed(1)}`);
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
// The playroom: every size can be won without guessing, and the upgrades of Sector scan do what they say.
{
  const { play, near, number, has, errors } = await import('../js/scan.js'), { SIDES, SHARES } = await import('../js/playroom.js');
  const check = (ok, what) => { if (!ok) throw Error(`Playroom: ${what}`); };
  let worst = 0;
  for (const w of SIDES) for (const h of SIDES) for (const share of SHARES.keys()) {
    const S = board('minis', w * 100 + h, [], [], { ...FIRST, w, h, share, ups: ['read'] }), t = performance.now();
    let m = play(S.mini, { open: 0 });
    worst = Math.max(worst, performance.now() - t);
    for (const i of m.bad.slice(0, 2)) m = play(m, { open: i });   // two mistakes: the hint still finds a way
    while (MINIS.scan.left(m)) { const i = MINIS.scan.hint(m); check(i !== undefined && !m.bad.includes(i), `${w}x${h}: no way without guessing`); m = play(m, { open: i }); }
  }
  for (const k of ['bonus', 'defrag', 'chain']) MINIS[k].sizes.forEach((_, step) => check(MINIS[k].hint(board('minis', 7, [], [], { ...FIRST, k, step }).mini) !== undefined, `${k} ${step}`));
  const m = play(board('minis', 3, [], [], { ...FIRST, ups: ['auto', 'probe'] }).mini, { open: 27 }), at = m.open.find(i => number(m, i) && near(m, i).some(j => !m.open.includes(j) && !m.bad.includes(j))), bad = near(m, at).filter(i => m.bad.includes(i));
  check(play(m, { auto: at }) === null, 'opened without labels');
  const marked = bad.reduce((q, i) => play(q, { mark: i }), m), done = play(marked, { auto: at });
  check(near(m, at).every(i => done.open.includes(i) !== m.bad.includes(i)) && !errors(done), 'auto-open');
  const good = near(m, at).find(i => !m.open.includes(i) && !m.bad.includes(i)), wrong = play([...bad.slice(1), good].reduce((q, i) => play(q, { mark: i }), m), { auto: at });
  check(errors(wrong) === 1, 'a wrong label has to cost a try');
  const one = play(m, { probe: bad[0] }), two = play(one, { probe: good });
  check(one.marks.includes(bad[0]) && !errors(one) && two.open.includes(good) && two.probes === 0 && play(two, { probe: m.bad.at(-1) }) === null, 'probe');
  console.log(`Playroom: ${SIDES.length ** 2 * SHARES.length} fields without guessing, laid out in ${worst.toFixed(0)} ms at most. Upgrades: ok`);
}
