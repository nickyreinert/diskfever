// Replays: same board as back then, the real game untouched, only coins to farm, best results and save codes. Usage: node test/replay.js
import assert from 'node:assert/strict';
import { won, crashed, bonus, capacity, moves, move } from '../js/engine.js';
import { derive, fallBack, history, fresh, toCode, fromCode } from '../js/progress.js';
import { nodeAt, stepAt, route, position, spoils } from '../js/map.js';
import { park, unpark, inWay, shareLevel, linkedLevel, knows, startShared, before, begin, wins, canReplay, startReplay, untried, owing, record, clean, resultText, CLEAN, sentHome, timesWon } from '../js/replay.js';
import { hasRewind } from '../js/rewind.js';
import { build } from '../js/levels.js';
import { MAX_CODE } from '../js/workshop.js';

const copy = v => JSON.parse(JSON.stringify(v));
// A long game with everything that writes to the log: routes, crashes, bought backups, deals, stages built and tiles explained during a level.
for (let seed = 1; seed <= 12; seed++) {
  const log = [], boards = {};
  for (let n = 1; n < 70; n++) {
    if (n % 9 === 4) log.push({ crash: 1 });
    if (n % 27 === 13) log.push({ crash: 1 }, { buy: 5 });
    const { open } = position(seed, log);
    if (open.length > 1) log.push({ node: open[n % open.length] });
    const S = boards[n] = copy(begin(seed, log));
    if (n === 24) log.push({ build: 'sand' });   // all of this happens while the level runs
    if (n % 12 === 0) log.push({ met: 7 });
    const at = log.length;
    log.push(bonus(S) ? { win: 5 } : spoils(nodeAt(seed, log, n), S, 10, derive(log)));
    if (derive(log).choosing) log.push(n % 4 ? { card: 'fan' } : { skip: 1 });
    if (!('win' in log[at])) { n--; continue; }   // a leg of a long way or a dead end: the number stays
    if (n % 20 === 3) log.push({ pay: 1, charge: 1 });
  }
  const game = { seed, log, run: { mark: seed } }, kept = copy(game);
  for (const n in boards) {
    startReplay(game, +n);
    assert.equal(game.replay.level, +n);
    assert.deepEqual({ ...copy(game.replay.run), built: 0 }, { ...boards[n], built: 0 }, `level ${n} has the board of that time`);
    delete game.replay;
    assert.deepEqual(copy(game), kept, 'a replay changes neither the log nor the running level');
  }
  // After a fall back the levels before the save point are still the same
  const back = { seed, log: fallBack([...log, { crash: 1 }]), run: null };
  startReplay(back, 40);
  assert.deepEqual({ ...copy(back.replay.run), built: 0 }, { ...boards[40], built: 0 });
}

// Links to a level: the same board for the same cards, only for levels that were played, and nothing of it reaches the own game
{
  const game = { ...fresh(), seed: 5, log: history(84, true, 5), run: null }, page = 'https://pwned.institut-fdh.de/', was = copy(game);
  for (const n of [1, 40, 76, 83]) {
    startReplay(game, n);
    const { zero, ...own } = copy(game.replay.run), link = shareLevel(game, page), { level, shared } = linkedLevel(new URL(link).hash);
    startShared(game, level, shared);
    assert.equal(level, n);
    if (!derive(before(game.log, n)).failed && !derive(before(game.log, n)).charged) assert.deepEqual(copy(game.replay.run), own, `level ${n} from a link`);
    assert.equal(shareLevel(game, page), link, 'a shared board can be shared again');
    delete game.replay;
    assert.deepEqual(copy(game), was);
  }
  const { shared } = linkedLevel('#level=84.a.b.1');
  for (const [n, run, ok] of [[83, null, true], [84, null, false], [84, { level: 84, moves: 0 }, false], [84, { level: 84, moves: 1 }, true], [85, { level: 84, moves: 1 }, false], [120, null, false]]) {
    const g = { ...game, run };
    startShared(g, n, shared);
    assert.deepEqual([knows(g, n), 'replay' in g], [ok, ok], `link to level ${n}`);
  }
  assert.deepEqual(linkedLevel('#level=83'), { level: 83 });
  for (const bad of ['', '#level=', '#level=0', '#level=-3', '#level=8.5', '#level=83.a', '#level=83.a.b.1s', '#level=83.a.b.1<b>', '#vs=Bob.1.2.3']) assert.equal(linkedLevel(bad), null, bad);
}

// Only levels that were won
{
  const game = { ...fresh(), log: history(12, true, 3) };
  assert.equal(wins(game.log), 11);
  for (const n of [0, 12, 13, -1, 1.5, NaN, '3', undefined]) { assert(!canReplay(game, n), String(n)); startReplay(game, n); assert(!('replay' in game)); }
  assert.deepEqual([canReplay(game, 1), canReplay(game, 11)], [true, true]);
  assert.equal(before(game.log, 1).length, 0);
  assert.equal(derive(before(game.log, 9)).level, 9);
}

// Nodes that were not taken: other board, same time, own best result. The log and the running level stay untouched, nodes ahead stay closed.
{
  let tried = 0;
  for (let seed = 1; seed <= 6; seed++) {
    const game = { ...fresh(), seed, log: history(60, true, seed), run: { mark: 1 } }, was = copy(game), way = route(seed, game.log);
    for (let n = 1; n <= 62; n++) stepAt(seed, n).nodes.forEach((node, k) => {
      const open = n < 60 && k !== way[n - 1];
      assert.equal(canReplay(game, n, k), open, `${n}.${k}`);
      startReplay(game, n, undefined, k);
      assert.equal('replay' in game, open);
      if (!open) return;
      const { run } = game.replay, [m] = moves(run);
      assert.deepEqual([run.level, game.replay.k, !!m || !!bonus(run)], [n, k, true]);
      if (m) move(run, ...m);
      record(game, { ...run, goals: [], moves: 9, heat: 20 });
      assert.deepEqual(game.results, { [`${n}.${k}`]: [9, 20, 1] });
      delete game.replay; delete game.results; tried++;
      assert.deepEqual(copy(game), was);
    });
    for (const k of [-1, 3, 0.5, NaN, null, '1', 'length', '__proto__']) assert(!canReplay(game, 20, k), String(k));
  }
  assert(tried > 100, `${tried} nodes`);
}

// The levels of a long way one by one, also those of the way the player is on, and nodes beside it: new until they are won
{
  const seed = 5, n = Array.from({ length: 40 }, (_, i) => 41 + i).find(n => stepAt(seed, n).nodes[0].legs > 1), log = history(n, true, seed), boards = [];
  for (let j = 0; j < 3; j++) { boards.push(copy(begin(seed, log))); log.push(j < 2 ? { leg: 5 } : { win: 5 }); if (j === 0) log.push({ crash: 1 }); if (j === 1) {
    const game = { ...fresh(), seed, log: copy(log) };
    assert.deepEqual([0, 1, 2, undefined].map(j => canReplay(game, n, undefined, j)), [true, true, false, false], 'on the way');
    assert(!canReplay(game, n, 1), 'the shortcut is still ahead');
  } }
  const game = { ...fresh(), seed, log };
  for (const j of [0, 1, undefined]) {
    startReplay(game, n, undefined, undefined, undefined, j);
    assert.deepEqual({ ...copy(game.replay.run), failed: 0 }, { ...boards[j ?? 2], failed: 0 }, `leg ${j}`);
    assert(!untried(game, game.replay)); record(game, { ...game.replay.run, goals: [], boss: null, moves: 9, heat: 20 });
  }
  assert.deepEqual(Object.keys(game.results).sort(), [`${n}`, `${n}a`, `${n}b`]);
  assert.deepEqual([canReplay(game, n, undefined, 2), canReplay(game, n, 1, 1)], [false, false]);
  startReplay(game, n, undefined, 1, 1); assert(untried(game, game.replay), 'the shortcut is new');
  record(game, { ...game.replay.run, goals: [], boss: null, moves: 9, heat: 20 }); assert(!untried(game, game.replay), 'until it is won');
  const short = { ...fresh(), seed, log: [...history(n, true, seed), { node: 1 }, { win: 5 }] }, plans = [undefined, 1, 2].map(j => { startReplay(short, n, undefined, 0, 1, j); assert(untried(short, short.replay)); return JSON.stringify(short.replay.run.goals); });
  assert.equal(new Set(plans).size, 3, 'the long way has three levels');
  record(short, { ...short.replay.run, goals: [], boss: null, moves: 9, heat: 20 }); assert.deepEqual(Object.keys(short.results), [`${n}.0cr`]);
  for (const g of [game, short]) assert(fromCode(toCode({ game: g, best: { level: n + 1, score: 1 }, awards: [] })), 'in a save code');
  const m = Array.from({ length: 40 }, (_, i) => 41 + i).find(n => stepAt(seed, n).nodes[1]?.kind && stepAt(seed, n).nodes[1].kind !== 'short'), there = { ...fresh(), seed, log: [...history(m, true, seed), { node: 1 }, { side: 5 }] };
  assert(canReplay(there, m, 1) && !untried(there, { level: m, k: 1 }) && !canReplay(there, m), 'a dead end that is done, before the level next to it');
}

// A node that was passed by pays once: points, coins and what is in it. It changes no board and no place on the map
{
  const kinds = {}, seen = new Set();
  for (let seed = 1; seed <= 30; seed++) {
    const log = [...history(94, true, seed), { build: 'sand' }, { crash: 1 }], game = { ...fresh(), seed, log }, was = derive(log), board = JSON.stringify(begin(seed, log).grid), place = JSON.stringify(position(seed, log));
    for (let n = 11; n < 94; n++) {
      const node = stepAt(seed, n).nodes[1];
      if (!node) continue;
      const at = { level: n, k: 1 }, S = { level: n, score: 100, code: 9 }, gain = spoils(node, S, 50, derive(game.log), `${n}.1`);
      assert(owing(game, at) && untried(game, at) && !('win' in gain || 'side' in gain || 'leg' in gain || gain.charge));
      assert(node.kind === 'short' || node.kind === 'trader' || gain.prize || gain.fix || gain.trainer || gain.code > 9, `${node.kind} holds something`);
      const { score, choosing } = derive(game.log); game.log = [...game.log, gain]; const p = derive(game.log);
      assert.equal(p.score, score + (node.kind === 'repair' ? 100 : 150)); assert(!owing(game, at) && !untried(game, at));
      assert.equal(p.gift, gain.prize ? `${n}.1` : undefined);
      if (gain.prize) { game.log = [...game.log, n % 2 ? { card: 'fan', gift: 1 } : { skip: 1, gift: 1 }]; assert(!choosing && !derive(game.log).choosing); }
      if (node.kind === 'trader') game.log = [...game.log, { pay: 5, code: 20, gift: 1 }];
      kinds[node.kind] = 1; seen.add(Object.keys(gain).sort().join());
      if (was.level !== derive(game.log).level) assert.fail('the level stays');
    }
    assert.deepEqual([JSON.stringify(position(seed, game.log)), derive(game.log).crashes], [place, 1]);
    assert.equal(JSON.stringify(begin(seed, game.log.filter(e => !e.card || !e.gift)).grid.map(c => c.t)), JSON.stringify(JSON.parse(board).map(c => c.t)), 'the same board');
    assert.deepEqual(fromCode(toCode({ game, best: { level: 94, score: 1 }, awards: [] }))?.game.log, game.log, 'in a save code');
    assert(!fallBack(game.log).some(e => 'late' in e || e.gift) && !derive(fallBack(game.log)).gift, 'gone with what came after the save point, and to be had again');
  }
  assert.deepEqual(Object.keys(kinds).sort(), ['hot', 'mystery', 'repair', 'short', 'trader']); assert(seen.size >= 4);
  for (const bad of [{ late: 5 }, { of: '20.1' }, { late: 5, of: '20' }, { late: 5, of: '20.1', charge: 1 }, { late: 5, of: '20.1', win: 5 }, { gift: 1 }, { crash: 1, gift: 1 }]) assert(!fromCode(toCode({ game: { seed: 1, log: [...history(30, true, 1), bad] }, best: { level: 30, score: 1 }, awards: [] })), JSON.stringify(bad));
  const both = [...history(20, true, 1), { win: 5 }]; assert(derive(both).due && !derive(both).gift);   // a card for the way waits as well: the late one comes first
  const two = [...both, { late: 1, of: '15.1', prize: 1 }]; assert.equal(derive(two).gift, '15.1');
  assert.deepEqual([derive([...two, { card: 'fan', gift: 1 }]), derive([...two, { card: 'fan', gift: 1 }, { skip: 1 }])].map(p => [p.gift, p.choosing]), [[undefined, true], [undefined, false]]);
}
// The coins of a won replay go home, once the workshop is open: never with a cheat, never from a level before coins, never more than a level can give
{
  const open = [...Array.from({ length: 40 }, () => ({ win: 1 })), { build: 'sand' }], S = { ...build(30, 1, [], []), goals: [], code: 16 }, had = derive(open).code;
  assert(won(S) && !won({ ...S, goals: build(30, 1, [], []).goals }));
  assert.deepEqual([S, { ...S, code: 999 }, { ...S, cheat: 'cool' }, { ...S, level: 12 }, { ...S, goals: build(30, 1, [], []).goals }].map(s => sentHome(open, s)), [16, MAX_CODE, 0, 0, 0]);
  assert.equal(sentHome(open.slice(0, -1), S), 0, 'closed workshop');
  assert.deepEqual([derive([...open, { mine: 16 }]).code, derive([...open, { mine: 16 }]).score, derive([...open, { mine: 16 }]).level], [had + 16, derive(open).score, 41]);
}
// Two ways: as back then, or with the rig of today on the same node and goals. Results are kept apart
{
  const all = ['sand', 'silicon', 'chip', 'board', 'pc', 'ai', 'mind', 'mind2'], game = { ...fresh(), seed: 5, log: [...history(93, true, 5), ...all.map(build => ({ build }))] }, now = derive(game.log);
  for (const n of [1, 5, 18, 30, 66, 85]) {
    startReplay(game, n); const old = game.replay; startReplay(game, n, undefined, undefined, 1); const { run, rig } = game.replay;
    assert(rig && !old.rig && !old.run.rig && !old.run.built.length, 'back then there were no parts');
    assert.deepEqual([run.cards, run.built, run.level, run.goals.map(g => [g.k, g.t]), run.tilt], [now.cards, n < 19 ? all.slice(0, 6) : all, n, old.run.goals.map(g => [g.k, g.t]), old.run.tilt], `level ${n}`);
  }
  // The tools of today work where there were none, but only those the player has reached
  for (const [own, tools, tape] of [[8, false, false], [10, true, false], [60, true, true]]) for (const n of [1, 6]) {
    const g = { ...fresh(), seed: 5, log: history(own, true, 5) };
    startReplay(g, n, undefined, undefined, 1); const { run } = g.replay;
    assert.deepEqual([run.rig, run.energy === capacity(run), hasRewind(run)], [own, tools, tape], `level ${n} with the rig of level ${own}`);
    startReplay(g, n); assert(g.replay.run.energy < capacity(g.replay.run) && !hasRewind(g.replay.run), 'not back then');
  }
  const done = { level: 6, moves: 2, heat: 1, goals: [] };
  record(game, { ...done, moves: 9 }, undefined, undefined); record({ ...game, results: game.results }, done, undefined, 1);
  assert.deepEqual(game.results, { '6r': [2, 1, 2] }); delete game.replay; record(game, { ...done, moves: 9 });
  assert.deepEqual([game.results[6], timesWon(game, 6), timesWon(game, 6, undefined, 1)], [[9, 1, 1], 1, 2]);
  assert(fromCode(toCode({ game, best: { level: 93, score: 1 }, awards: [] })).game.results['6r'] && !fromCode(toCode({ game: { ...game, results: { '95r': [1, 1, 1] } }, best: { level: 93, score: 1 }, awards: [] })));
}
// A replay waits while the real game goes on. Only another replay takes its place, and Score Maxxing never waits
{
  const game = { ...fresh(), seed: 5, log: history(9, true, 5), run: { id: 'own' } };
  startReplay(game, 6); const { replay } = game;
  assert.deepEqual([inWay(game), inWay(game, true)], [undefined, 'replay']);
  park(game); assert(game.parked === replay && !('replay' in game) && game.run.id === 'own');
  assert.deepEqual([inWay(game), inWay(game, true)], [undefined, 'parked']);
  game.log = [...game.log, { win: 1 }]; park(game); assert(game.parked === replay, 'still there after more levels');
  game.replay = { level: 9, run: {}, max: 1 }; assert.deepEqual([inWay(game), inWay(game, true)], ['replay', 'replay']);
  park(game); assert(game.parked === replay && !game.replay, 'Score Maxxing ends');
  unpark(game); assert(game.replay === replay && !('parked' in game));
  game.replay = { ...replay, run: null }; assert(!inWay(game, true)); park(game); assert(!game.parked && !game.replay, 'nothing waits once it is over');
}
// No points and no cards to farm: play the same level again and again, only the best result stays
{
  const game = { ...fresh(), seed: 5, log: history(9, true, 5) }, was = copy(derive(game.log));
  let tries = 0;
  for (; tries < 30; tries++) {
    startReplay(game, 6);
    for (let k = 0; k < 400 && !won(game.replay.run) && !crashed(game.replay.run); k++) { const m = moves(game.replay.run); game.replay.run = move(game.replay.run, ...m[(k * 7 + tries) % m.length]).S; }
    record(game, game.replay.run); delete game.replay;
    assert.deepEqual(copy(derive(game.log)), was);
  }
  assert.deepEqual(Object.keys(game.results), ['6']);
}

// Best results: each value on its own, only for wins
{
  const game = {}, done = (level, moves, heat, more) => ({ level, moves, heat, goals: [], ...more });
  record(game, done(8, 12, 40.7)); assert.deepEqual(game.results, { 8: [12, 40, 1] });
  record(game, done(8, 15, 20)); assert.deepEqual(game.results, { 8: [12, 20, 2] });
  record(game, done(8, 9, 90)); assert.deepEqual(game.results, { 8: [9, 20, 3] });
  { const g = { results: { 8: [9, 20, 3] } }; record(g, { ...done(8, 9, 90), mind: 2 }); record(g, done(8, 9, 90)); assert.deepEqual(g.results, { 8: [9, 20, 5, 1] }, 'a win with the AGI counts once'); }
  record(game, { ...done(9, 3, 100), goals: [{ k: 'collect', have: 0, need: 5 }] }); assert.deepEqual(game.results, { 8: [9, 20, 3] });
  record(game, done(8, 9, 90), 1); game.results[7] = [5, 5];   // a node beside the way counts on its own, and a result from before the wins were counted is one
  assert.deepEqual([timesWon(game, 8), timesWon(game, 8, 1), timesWon(game, 7), timesWon(game, 9), timesWon({}, 8)], [3, 1, 1, 0, 0]);
  assert.deepEqual([clean(undefined), clean([5, CLEAN]), clean([5, CLEAN - 1])], [false, false, true]);
  assert.deepEqual([resultText([1, 5]), resultText([4, 0], { heatStep: 0 })], ['1 move, 5°', '4 moves']);
}

// Save codes: results travel along, older codes have none, wrong ones are refused
{
  const code = v => 'PWNED1.' + btoa(JSON.stringify(v)), log = history(9, true, 5);
  const save = { game: { seed: 7, log, run: null, results: { 1: [9, 0], 8: [12, 33, 7] } }, best: { level: 9, score: 5 }, awards: [] };
  assert.deepEqual(fromCode(toCode({ ...save, game: { ...save.game, replay: { level: 3, run: {} } } })), save, 'the replay itself stays here');
  assert(fromCode(code([7, log, 9, 5, [], { 8: [12, 33, 7, 2] }])) && [0, 8, -1].every(n => !fromCode(code([7, log, 9, 5, [], { 8: [12, 33, 7, n] }]))));
  assert(!('results' in fromCode(code([7, log, 9, 5, []])).game));
  assert(!('results' in fromCode(code([7, log, 9, 5])).game));
  for (const bad of [null, 5, 'x', [], [[1, 2]], { 0: [1, 2] }, { 9: [1, 2] }, { x: [1, 2] }, { '01': [1, 2] }, { 1: [1] }, { 1: [1, 2, 0] }, { 1: [1, 2, 1.5] }, { 1: [1, 2, 3, 4] }, { 1: ['1', 2] }, { 1: [1, 100] }, { 1: [-1, 2] }, { 1: [1.5, 2] }, { 1: '<b>' }, { 1: null }]) assert.equal(fromCode(code([7, log, 9, 5, [], bad])), null, JSON.stringify(bad));
}
// Results of nodes that were not taken travel too, for levels that were won and only where traces split
{
  const save = { game: { seed: 7, log: history(30, true, 7), run: null, results: { 8: [12, 33], 20: [9, 9], '20.1': [7, 40] } }, best: { level: 30, score: 5 }, awards: [] };
  assert.deepEqual(fromCode(toCode(save)), save);
  for (const key of ['20.3', '20.01', '20.', '.1', '31.1', '30', '10.1', '20.1.1', '20.-1', '20.1e1', '2e1']) assert.equal(fromCode(toCode({ ...save, game: { ...save.game, results: { [key]: [1, 2] } } })), null, key);
}
// Score Maxxing: the last board goes on without goals and boss, gets hotter, ends only with a crash and leaves the log alone
{
  const { startMax, canMax } = await import('../js/replay.js'), { crashed } = await import('../js/engine.js');
  for (const n of [1, 2, 5, 12, 30, 58, 66, 100]) {
    const log = history(n + 1, true, 4), last = { ...begin(4, history(n, true, 4)), score: 777, heat: 95, moves: 30 }, game = { seed: 4, log, run: null, last }, was = JSON.stringify([log, last]);
    startMax(game);
    let T = game.replay.run;
    assert.deepEqual([T.score, T.heat, T.moves, T.boss, won(T), game.replay.level], [777, 0, 0, undefined, false, n]);
    for (let k = 0; !crashed(T); k++) { assert(k < 2000 && moves(T).length, `level ${n} goes on`); T = move(T, ...moves(T)[k % moves(T).length]).S; }
    assert(T.score > 777 && !won(T) && JSON.stringify([log, last]) === was);
    assert(!canMax({ ...game, log: log.slice(0, 4), last: { ...last, level: 12 } }) && !canMax({ seed: 4, log }));
  }
}
console.log('Replays: same boards, safe return, only coins to farm, best results and save codes: ok');
