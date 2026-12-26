// The map: every node has a cell and a trace, nothing overlaps, news and bosses have no way around, long ways, shortcuts, dead ends, rewards, old saves and save codes. Usage: node test/map.js
import assert from 'node:assert/strict';
import { FROM } from '../js/engine.js';
import { build, isBoss, isBonus, span, SECTOR } from '../js/levels.js';
import { derive, fallBack, history, toCode, fromCode, BACKUPS } from '../js/progress.js';
import { STAGES, MAX_CODE, TYPICAL } from '../js/workshop.js';
import { plan, area, stepAt, single, route, position, visited, nodeAt, legOf, label, reward, spoils, deals, trading, KINDS, MAP_FROM, FORK_FROM, MAX_NODES, LEGS, COLUMNS, ROWS, EXTRA, TRADE } from '../js/map.js';
import { begin } from '../js/replay.js';

const SEEDS = 400, wins = n => Array.from({ length: n }, () => ({ win: 10 }));
const kinds = {}, sizes = { long: 0, dead: 0 };
for (let seed = 0; seed < SEEDS; seed++) for (let a = 1; a <= 11; a++) {
  const { steps, wires, rows } = plan(seed, a), at = `seed ${seed}, area ${a}`, cells = new Map(), into = new Set();
  assert.deepEqual(plan(seed, a), { steps, wires, rows }, 'the same seed gives the same map');
  assert(steps.length === span(a)[1] - span(a)[0] + 1 && rows < ROWS, at);
  steps.forEach((s, i) => {
    assert.equal(s.n, span(a)[0] + i);
    const news = s.n < FORK_FROM || a > 10 || Object.values(FROM).includes(s.n) || isBonus(s.n) || isBoss(s.n), [main, beside] = s.nodes;
    assert(s.nodes.length <= MAX_NODES && s.plain === 0 && !KINDS[main.kind]?.dead);
    if (news || !i) assert(!beside && main.legs === 1, `no way around level ${s.n}`);
    if (main.legs > 1) { assert(main.legs === LEGS && main.kind === 'normal' && beside.kind === 'short'); sizes.long++; }
    else if (beside) { assert(KINDS[beside.kind].dead && !(s.n % 5 === 0 && beside.kind === 'repair')); sizes.dead++; }
    s.nodes.forEach((q, k) => {
      kinds[q.kind] = (kinds[q.kind] || 0) + 1;
      if (q.kind !== 'mystery') assert.equal(q.tilt, KINDS[q.kind]?.tilt || 0);
      assert.equal(q.at.length, q.legs);
      q.at.forEach(([c, r], j) => { assert(c >= 0 && c < COLUMNS && r > 0 && r <= rows && !cells.has(`${c},${r}`), `${at}: two nodes in one place`); cells.set(`${c},${r}`, [s.n, k, j].join()); });
    });
  });
  // Traces: only straight pieces, and never through a node that they do not belong to
  const seen = new Map();
  for (const { from, to, path } of wires) {
    into.add(to.join());
    const ends = [from?.join(), to.join()];
    path.slice(1).forEach(([c, r], i) => {
      let [x, y] = path[i];
      assert(x === c || y === r, `${at}: a slanted trace`);
      for (;;) {
        const id = cells.get(`${x},${y}`);
        assert(!id || ends.includes(id), `${at}: a trace runs through ${id}`);
        if (!id && y) { const others = seen.get(`${x},${y}`) || seen.set(`${x},${y}`, new Set()).get(`${x},${y}`); others.add(ends.join('>')); assert([...others].every(o => o.split('>')[1] === ends[1]), `${at}: traces cross at ${x},${y}`); }
        if (x === c && y === r) break;
        x += Math.sign(c - x); y += Math.sign(r - y);
      }
    });
    assert.deepEqual([cells.get(path.at(-1).join()), from && cells.get(path[0].join())], [ends[1], ends[0]], at);
  }
  assert.deepEqual([...into].sort(), [...cells.values()].sort(), `${at}: a trace leads to every node`);
}
for (const k of Object.keys(KINDS).filter(k => k !== 'region')) assert(kinds[k] > SEEDS, `${k} is not rare`);
assert(!('new' in KINDS) && single(MAP_FROM) && !single(FORK_FROM));
for (let a of [2, 3, 4, 5, 6, 7, 8, 9, 10]) assert(area(3, a).filter(s => s.nodes[0].legs > 1).length === 2 && area(3, a).some(s => KINDS[s.nodes[1]?.kind]?.dead), `area ${a} has both`);

// Walks to level 100 at random: every choice is possible, dead ends lead back, long ways take three levels with their own goals
for (let seed = 0; seed < SEEDS; seed += 8) {
  assert.deepEqual(route(seed, history(61, true, seed)), Array(60).fill(0), 'saves without choices: always the main way');
  const log = wins(10), sides = [], took = Array(10).fill(0);
  let S = seed + 1, levels = 0;
  while (derive(log).level <= 100) {
    const p = position(seed, log), n = p.n, k = p.open[(S = (S * 16807 + 7) % 2147483647) % p.open.length];
    if (p.open.length > 1) { assert.equal(derive(log).started, false); log.push({ node: k }); assert.equal(derive(log).started, true); }
    const node = nodeAt(seed, log, n), want = stepAt(seed, n).nodes[k];
    assert.deepEqual([node.kind, label(n, node)], [want.kind, String(n) + (want.legs > 1 ? 'abc'[p.leg] : '')]);
    if (++levels % 7 === 0) {   // a crash: a dead end can be left and costs no backup, any other level goes on
      const dead = !!KINDS[node.kind]?.dead && !isBoss(n), { backups } = derive(log);
      log.push({ crash: 1, ...(dead && { back: 1 }) });
      assert.deepEqual([derive(log).started, position(seed, log).open.length, derive(log).backups], dead ? [false, 2, backups] : [true, 1, backups - 1]);
      if (dead) continue;
    }
    const got = spoils(node, { score: 5, level: n, code: 9 }, 10, derive(log)), what = KINDS[node.kind]?.dead ? 'side' : p.leg < want.legs - 1 && !k ? 'leg' : 'win';
    assert(what in got, `level ${n}: ${what}`);
    log.push(got);
    if (derive(log).choosing) log.push({ skip: 1 });
    assert.equal(derive(log).level, n + (what === 'win'));
    if (what === 'side') { sides.push(`${n}.${k}`); assert.deepEqual(position(seed, log).open, [0], 'only once'); }
    if (what === 'win') took.push(k);
  }
  assert.deepEqual([route(seed, log), [...visited(seed, log).keys()]], [took, sides]);
  assert.equal(took.filter((k, i) => k && KINDS[stepAt(seed, i + 1).nodes[k].kind].dead).length, 0);
  assert(levels >= 90, 'level 100 stays where it is');
  assert(fromCode(toCode({ game: { seed, log }, best: { level: 101, score: 1 }, awards: [] })), 'the log fits into a save code');
}
{   // the three levels of a long way: same heat, own goals. A shortcut is clearly hotter
  let other = 0, all = 0;
  for (let seed = 0; seed < 40; seed++) for (const s of area(seed, 5).filter(q => q.nodes[0].legs > 1)) {
    const boards = [0, 1, 2].map(j => build(s.n, 7, [], [], legOf(s.nodes[0], j))), short = build(s.n, 7, [], [], s.nodes[1]);
    assert.equal(new Set(boards.map(b => b.heatStep)).size, 1);
    assert(short.heatStep >= boards[0].heatStep * 1.15, `level ${s.n}: ${boards[0].heatStep}, ${short.heatStep}`);
    all++; other += new Set(boards.map(b => JSON.stringify([b.goals, b.dir]))).size > 1;
    const log = [...wins(s.n - 1), { node: 0 }], first = begin(seed, log), next = begin(seed, [...log, { leg: 5 }]);
    assert.notDeepEqual(first.grid, next.grid);
  }
  assert(other / all > 0.9, 'three different levels');
}

// The map keeps its word: goals, hazards and the boss do not change with the board
for (let seed = 0; seed < 60; seed++) for (const n of [6, 11, 14, 22, 36, 48, 59, 64, 79, 85, 90, 99, 100]) for (const q of stepAt(seed, n).nodes) {
  const about = S => [S.goals.map(g => [g.k, g.t, g.need]), S.dir, !!S.back, !!S.flip, !!S.spark, !!S.cable, !!S.mail, !!S.popups, !!S.isdn, !!S.pipe, S.heatStep, S.boss?.acts, S.boss?.weak, S.boss?.name, S.boss?.face];
  assert.deepEqual(about(build(n, 1, [], [], q)), about(build(n, 99, ['fan'], ['sand'], q)), `level ${n}`);
}
{   // harder and easier
  const heat = tilt => build(38, 5, [], [], { seed: 5, tilt }).heatStep, need = tilt => build(38, 5, [], [], { seed: 5, tilt }).goals.find(g => g.k === 'collect')?.need ?? tilt;
  assert(heat(-1) < heat(0) && heat(0) < heat(1) && need(-1) < need(0) && need(0) < need(1));
}

// Rewards
{
  const p = { built: ['sand'] }, all = { built: STAGES.map(q => q[0].id) }, of = (kind, n, q = p) => reward({ kind }, n, q);
  assert.deepEqual([of('normal', 28).cards, of('short', 28).cards, of('repair', 28).cards, of('normal', 29).cards, of('new', 24).cards, of('bonus', 27).cards], [3, 3, 0, 0, 3, 0]);
  const hot = (gift, q) => reward({ kind: 'hot', gift }, 29, q);
  assert.deepEqual([hot('code', p).extra, hot('code', all).extra, hot('code', all).cards, hot('cards', p).cards], [EXTRA, 0, 3, 3]);
  const S = { score: 100, level: 29, code: 30 }, win = (kind, more) => spoils({ kind, ...more }, S, 1000, p);
  assert.deepEqual([win('normal'), win('short'), win('normal', { more: true }), win('repair'), win('hot', { gift: 'code' })], [{ win: 1100, code: 30 }, { win: 1100, code: 30 }, { leg: 1100, code: 30 }, { side: 100, code: 0, fix: 1 }, { side: 1100, code: 30 + EXTRA }]);
  assert.equal(spoils({ kind: 'hot', gift: 'code' }, { ...S, code: 99 }, 0, p).code, MAX_CODE);
  for (const level of [28, 29]) assert.deepEqual(spoils({ kind: 'mystery', gift: 'cards' }, { ...S, level }, 0, p), { side: 100, code: 30, prize: 1 });
  assert.equal(spoils({ kind: 'normal', more: true }, { ...S, level: 28 }, 0, p).prize, undefined);
  assert.equal(spoils({ kind: 'mystery', gift: 'code' }, S, 0, all).charge, 1);
  // Points and code of every level count, a card is offered after a dead end, a charge lasts for one level
  const log = [...wins(24), { side: 7, code: 4, prize: 1 }], q = derive(log);
  assert.deepEqual([q.score, q.mined - derive(wins(24)).mined, q.choosing, q.level], [247, 4, true, 25]);
  assert.deepEqual([derive([...log, { card: 'fan' }]).choosing, derive([...wins(24), { leg: 7, code: 4 }]).choosing, derive([...wins(24), { side: 1, charge: 1 }]).charged, derive([...wins(24), { side: 1, charge: 1 }, { leg: 1 }]).charged], [false, false, true, false]);
}
// Backups: a repair shop brings one back, never more than there were
{
  const crash = { crash: 1 }, fixed = { win: 1, fix: 1 }, off = [{ node: 1 }, { crash: 1, back: 1 }];
  const lost = derive([...wins(11), crash, ...off, ...off, ...off, ...off]);
  assert.deepEqual([lost.backups, lost.failed, lost.level], [BACKUPS - 1, 5, 12], 'a dead end costs no backup, so it never leads back to the save point');
  assert.deepEqual([derive([...wins(11), crash, crash, fixed]).backups, derive([...wins(11), crash, fixed, fixed]).backups, derive([...wins(11), fixed, crash]).backups], [BACKUPS - 1, BACKUPS, BACKUPS - 1]);
  assert.deepEqual([derive([...wins(11), { win: 1, charge: 1 }]).charged, derive([...wins(11), { win: 1, charge: 1 }, crash]).charged, derive([...wins(11), { win: 1, charge: 1 }, ...wins(1)]).charged], [true, true, false]);
}
// Trader: one deal, only right after his level, paid with points
{
  let seed = 0;
  while (stepAt(seed, 14).nodes[1]?.kind !== 'trader') seed++;
  const log = [...wins(13), { node: 1 }, { side: 90000 }], offers = deals(seed, derive([...log, { card: 'fan' }]));
  assert(trading(seed, log)?.kind === 'trader' && !trading(seed, wins(14)) && offers.map(d => d.id).join() === 'card,charge');
  for (const more of [{ pay: 5, charge: 1 }, { node: 0 }, { crash: 1 }, { win: 1 }]) assert(!trading(seed, [...log, more]));
  assert(deals(seed, { ...derive(log), level: 30, built: ['sand'] }).some(d => d.code === TRADE));
  const after = derive([...log, { card: 'fan' }, { pay: 500, card: 'fan' }]);
  assert.deepEqual([after.cards, after.score, after.choosing], [['fan', 'fan'], derive(log).score - 500, false]);
  assert.equal(derive([...wins(25), { pay: 5, code: TRADE }]).code, derive(wins(25)).code + TRADE);
}
// Falling back to the save point: the choices after it are open again, the ones before stay
{
  const seed = 9, log = [...wins(10), { node: 0 }, ...wins(5), { card: 'fan' }, { node: 2 }, { crash: 1 }], back = fallBack([...log, { crash: 1 }, { crash: 1 }]);
  assert.deepEqual([derive(log).started, derive(back).level, derive(back).started, back.filter(e => 'node' in e)], [true, 16, false, [{ node: 0 }]]);
  assert.deepEqual(position(seed, back), position(seed, wins(15)));
}
// Save codes
{
  const code = v => 'PWNED1.' + btoa(JSON.stringify(v)), ok = log => fromCode(code([7, log, 2, 5, []]));
  const log = [...wins(10), { node: 2 }, { crash: 1 }, { win: 5, code: 40, fix: 1, charge: 1, prize: 1 }, { card: 'fan' }, { pay: 900, charge: 1 }, { node: 0 }, { win: 5 }, { pay: 900, card: 'fan' }, ...wins(1), { pay: 9, code: TRADE }];
  const save = { game: { seed: 7, log, run: null }, best: { level: 2, score: 5 }, awards: [] };
  assert.deepEqual(fromCode(toCode(save)), save);
  assert(ok(history(80, true, 3)));   // from before the map
  const at = e => [...wins(12), ...[e].flat()];
  for (const e of [{ node: 3 }, { node: -1 }, { node: '1' }, { node: 0.5 }, { node: null }, { node: '<img>' }, { node: 1, win: 5 }, { node: 1, kind: 'hot' }, [{ node: 1 }, { node: 1 }], [{ node: 1 }, { crash: 1 }, { node: 0 }],
    [{ leg: 1 }, { leg: 1 }, { leg: 1 }], [{ side: 1 }, { side: 1 }], { leg: -1 }, { side: '1' }, { leg: 1, prize: 1 }, { leg: 1, fix: 1 }, { side: 1, win: 1 }, { leg: 1, side: 1 }, { back: 1 }, { win: 1, back: 1 }, { crash: 1, back: 2 }, { side: 1, code: 100 },
    { fix: 1 }, { crash: 1, fix: 1 }, { win: 1, fix: 2 }, { charge: 1 }, { win: 1, charge: '1' }, { pay: 5 }, { pay: 0, charge: 1 }, { pay: -5, charge: 1 }, { pay: 5, code: 100 }, { pay: 5, code: TRADE, charge: 1 }, { pay: 5, card: 'nope' }, { pay: 5, fix: 1 }, { pay: 5, win: 9 }]) assert.equal(ok(at(e)), null, JSON.stringify(e));
  for (const e of [{ node: 0 }, { leg: 1 }, { side: 1 }]) assert.equal(ok([...wins(5), e]), null, 'no choice before the traces split');
  assert(ok(at([{ node: 1 }, { crash: 1, back: 1 }, { node: 1 }, { side: 5, fix: 1, charge: 1, prize: 1, code: 3 }, { card: 'fan' }, { pay: 5, charge: 1 }, { win: 5 }, { node: 0 }, { leg: 1 }, { crash: 1 }, { leg: 1, code: 9 }, { win: 5 }])));
}
console.log(`Map: ${SEEDS} seeds. Per area from level 11 to 100: long ways ${(sizes.long / SEEDS / 9).toFixed(1)}, dead ends ${(sizes.dead / SEEDS / 9).toFixed(1)}. ${Object.entries(kinds).map(([k, v]) => `${k} ${(v / SEEDS / 11).toFixed(1)}`).join(', ')}`);
