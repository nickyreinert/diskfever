// Comparing two players: links, wrong links, who is ahead, and the QR codes. Usage: node test/versus.js
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { FACTS, facts, toLink, fromLink, compare, cleanName } from '../js/versus.js';
import { qr } from '../js/qr.js';
import { AWARDS } from '../js/awards.js';
import { derive, history } from '../js/progress.js';

const page = 'https://pwned.institut-fdh.de/', p = derive([...history(60, true, 5), { build: 'sand' }]);
const me = facts('  Ada .<b>Lovelace', p, ['spark'], { moves: 900, time: 7265.4, tiles: 12345, tops: { chain: { value: 9 }, burst: { value: 5000 } } }), none = facts('', derive([]), []);
assert.deepEqual([me.name, me.level, me.awards, me.time], ['Ada <b>Lovel', 60, 1, 7265]);
for (const q of [me, none, facts('Zoë 😀.x', p, [])]) assert.deepEqual(fromLink(toLink(q, page)), q);
assert.deepEqual(fromLink('#vs=Bob.a.b.c'), { ...Object.fromEntries(FACTS.map(f => [f.id, 0])), name: 'Bob', level: 10, score: 11, awards: 12 }, 'an older link has fewer numbers');
for (const bad of ['', '#god', page, '#vs=', '#vs=Bob', '#vs=Bob.1.2', '#vs=Bob.1.2.-3', '#vs=Bob.1.2.<b>', '#vs=%.1.2.3', '#vs=Bob.1.2.zzzzzzzzzzzz']) assert.equal(fromLink(bad), null, bad);
const rows = compare(me, none);
assert.deepEqual([rows.length, rows.find(r => r[0] === 'Level'), rows.find(r => r[0] === 'Time played'), rows.find(r => r[0] === 'Rig')], [FACTS.length, ['Level', '60', '1', 1], ['Time played', '2 h 1 min', '0 min', 0], ['Rig', 'Micro\u00adcontroller', 'None', 1]]);
assert.equal(compare({ ...none, crashes: 3 }, none).find(r => r[0] === 'Crashes')[3], -1, 'fewer crashes are better');
// The longest possible link still fits into a code
for (const name of ['öäüß'.repeat(3), '😀'.repeat(12), '<'.repeat(12), 'ab\ud83d']) {
  const most = { ...Object.fromEntries(FACTS.map(f => [f.id, 1e11])), awards: AWARDS.length, name: cleanName(name) };
  assert(most.name && qr(toLink(most, page)) && fromLink(toLink(most, page)).name === most.name, name);
}
assert(!qr('x'.repeat(214)));
// QR codes: these were compared with another writer, dot by dot, and read by a scanner
const print = text => createHash('md5').update(JSON.stringify(qr(text))).digest('hex');
const KNOWN = { 5: '0fe428992d24260dd2285eb414ee9f33', 30: 'b6de9f3fbdbdfbd93a3fcf39853fdb9d', 80: '6cde8ef3307886af9c1748a79f8a4685', 120: '44a556fb2937cb337ccb75a15fe54d11', 213: '533916cd706e7bce540a8aa89011cade' };
for (const n in KNOWN) assert.equal(print('x'.repeat(n)), KNOWN[n], `code with ${n} letters`);
console.log(`Comparison: links and QR codes up to ${qr('x'.repeat(213)).length} dots ok`);
