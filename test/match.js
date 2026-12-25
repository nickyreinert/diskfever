// Duel: both sides start with the same board, every board stays playable under attack, and what comes over the line is checked. Usage: node test/match.js
import assert from 'node:assert';
import * as E from '../js/engine.js';
import { RULES, TIMES, fits, readRules, duelBoard, report, readReport, readJunk, junkOf, suffer, judge, HOTTEST } from '../js/match.js';
import { TILES } from '../js/free.js';
import { cleanCode, newCode } from '../js/net.js';

assert.deepEqual(readRules(RULES), RULES);
for (const bad of [undefined, {}, { setup: { board: 99, cols: 'x', rows: 1e9, tiles: 'abc' }, limit: -1 }, { setup: { tiles: [{}] } }]) assert.equal(fits(readRules(bad)), '');
assert(fits({ ...RULES, setup: { ...RULES.setup, tiles: [0, 1, 2] } }) && !fits({ ...RULES, heat: false, setup: { ...RULES.setup, tiles: [0, 1, 2] } }), 'heat needs fans');
assert.deepEqual(readReport({ score: '<b>', grid: 7, popups: [-1, 'x', 5] }), { score: 0, heat: 0, moves: 0, out: false, popups: [5], grid: [] });
assert(!readJunk({ act: 'boom', n: 1 }) && readJunk({ act: 'lock', n: 1e9 }).n === 1);
for (let i = 0; i < 100; i++) { const code = newCode(); assert.equal(cleanCode(` ${code.toLowerCase()} `), code); assert.equal(cleanCode(`https://x.de/#duel=${code}`), code); }
assert(!cleanCode('ABC') && !cleanCode('#duel'));
assert(judge({ out: true, score: 9 }, { out: false, score: 1 }) === -1 && judge({ out: true, score: 9 }, { out: true, score: 1 }) === 1 && judge({ score: 1, out: false }, { score: 1, out: false }) === 0);

// Two players with the best of a few moves, half a minute's worth of moves each per round
const tally = { duels: 0, moves: 0, junk: 0, crash: 0, tie: 0 };
for (let seed = 0; seed < 60; seed++) for (const setup of [RULES.setup, { board: seed % 9, cols: 4 + seed % 5, rows: 4 + seed % 4, tiles: [...TILES.slice(0, 3 + seed % 8), E.FAN].filter((t, i, a) => a.indexOf(t) === i) }]) {
  const rules = readRules({ ...RULES, setup }), sides = [duelBoard(rules, seed), duelBoard(rules, seed)];
  assert.deepEqual(sides[0], sides[1]);
  assert.deepEqual(readReport(JSON.parse(JSON.stringify(report(sides[0])))), report(sides[0]));
  for (let n = 0; n < 45 && !sides.some(E.crashed); n++) for (const me of [0, 1]) {
    const list = E.moves(sides[me]);
    assert(list.length, `no move left, seed ${seed}`);
    const tries = Array.from({ length: Math.min(list.length, 3 + 5 * me) }, (_, k) => E.move(sides[me], ...list[(seed * 13 + n * 7 + k * 5) % list.length]));
    const { S, steps } = tries.sort((a, b) => b.S.score - 40 * b.S.heat - a.S.score + 40 * a.S.heat)[0], junk = junkOf(steps, rules);
    sides[me] = S;
    assert(!E.won(S), 'no goal to win');
    if (setup === RULES.setup) { tally.moves++; tally.junk += !!junk; }
    if (!junk) continue;
    const from = sides[1 - me], hit = suffer(from, junk);
    assert.equal(hit.steps[0].k, 'junk');
    if (!E.crashed(from)) assert(hit.S.heat <= Math.max(from.heat, HOTTEST), 'an attack alone never crashes');
    assert(hit.S.moves === from.moves && hit.S.score === from.score && E.moves(hit.S).length, 'costs no move and leaves one');
    sides[1 - me] = hit.S;
  }
  if (setup === RULES.setup) { tally.duels++; tally.crash += sides.some(E.crashed); }
}
assert(TIMES.includes(RULES.limit));
console.log(`Duel: ${tally.duels} with the usual rules, an attack every ${(tally.moves / tally.junk).toFixed(1)} moves, ${tally.crash} ended in a crash: ok`);
