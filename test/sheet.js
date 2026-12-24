// The level card: always the same four rows, every entry explained, and nothing revealed about a mystery node. Usage: node test/sheet.js
import assert from 'node:assert/strict';
import { build } from '../js/levels.js';
import { stepAt, traits, MAP_FROM } from '../js/map.js';
import { derive, history } from '../js/progress.js';

// sprites.js draws its pictures when it loads: a stand-in for the canvas is enough here
const pen = new Proxy({}, { get: () => () => pen, set: () => true });
globalThis.document = { createElement: () => ({ getContext: () => pen, toDataURL: () => '' }) };
const { sheet, FEATURE, remarkable } = await import('../js/sheet.js');

const attacks = new Proxy({}, { get: (_, k) => [k, n => `${k} ${n}`] }), moods = { hot: 0, cool: 0 };
let cards = 0;
for (let seed = 1; seed <= 6; seed++) for (let n = MAP_FROM; n <= 120; n++) {
  const p = derive(history(n));
  for (const node of stepAt(seed, n).nodes) {
    const S = ['mystery', 'bonus'].includes(node.kind) ? null : build(n, node.seed, p.cards, p.built, node), rows = sheet(S, node, n, p, attacks), at = `level ${n}, seed ${seed}, ${node.kind}`;
    assert.deepEqual(rows.map(r => r.title), ['Goal', 'Heat', 'Rules', 'Reward'], at);
    for (const { title, items } of rows) {
      assert(items.length || title === 'Rules', `${at}: ${title} is empty`);
      for (const { name, text } of items) assert(name && text && !/undefined|NaN|"/.test(name + text), `${at}: ${name}, ${text}`);
    }
    if (S) for (const k of traits(S)) assert(rows[2].items.some(q => q.name === FEATURE[k][0]), `${at}: ${k} is missing`);
    if (node.kind === 'mystery') assert(rows.slice(0, 3).every(r => r.items[0].name === 'Unknown') && !remarkable([rows[0], rows[1]]), at);
    if (S && !S.raid && S.heatStep && node.kind in moods) moods[node.kind] += rows[1].items[0].mood === { hot: 'bad', cool: 'good' }[node.kind];
    cards++;
  }
}
assert(moods.hot && moods.cool, 'hot and cool nodes are marked');
console.log(`${cards} level cards, ${moods.hot} marked hot, ${moods.cool} marked cool: ok`);
