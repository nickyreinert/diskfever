// The level card: always the same four rows, every entry explained, and nothing revealed about a mystery node. Usage: node test/sheet.js
import assert from 'node:assert/strict';
import { moves, move, TERM, LINK_HEAT, CHIP, SPEAKER, WORM, BUFFER } from '../js/engine.js';
import { build } from '../js/levels.js';
import { stepAt, traits, MAP_FROM } from '../js/map.js';
import { derive, history } from '../js/progress.js';
import { CARDS } from '../js/cards.js';

// sprites.js draws its pictures when it loads: a stand-in for the canvas is enough here
const pen = new Proxy({}, { get: () => () => pen, set: () => true });
globalThis.document = { createElement: () => ({ getContext: () => pen, toDataURL: () => '' }) };
const { sheet, loot, FEATURE, remarkable } = await import('../js/sheet.js');
const { about } = await import('../js/about.js');

const attacks = new Proxy({}, { get: (_, k) => [k, n => `${k} ${n}`] }), moods = { hot: 0, short: 0 };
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
    if (S && !S.raid && S.heatStep && node.kind in moods) moods[node.kind] += rows[1].items[0].mood === 'bad';
    cards++;
  }
}
assert(moods.hot && moods.short, 'harder nodes are marked');
// The help for a single cell: every tile and every state has words, and nothing is left undefined
{
  const seen = new Set();
  for (let n = 1; n <= 110; n++) for (let seed = 0; seed < 12; seed++) {
    let S = build(n, seed, []);
    if (S.mini) continue;
    for (let m = 0; m < 3; m++) {
      S.grid.forEach((c, i) => {
        const lines = about(S, i);
        assert(about({ ...S, cards: CARDS.map(q => q.id) }, i).every(q => q.length < 130 && !/undefined|NaN|null/.test(q)), `level ${n}: ${c?.t} with all cards`);
        assert(!c || c.t === 'h' || lines.length > 0 && lines.every(q => q.length < 130 && !/undefined|NaN|null/.test(q)), `level ${n}: ${c?.t} ${lines}`);
        for (const q of lines) seen.add(q.split(/[:. ]/)[0]);
        if (c?.t === TERM) assert(lines.some(q => q.includes(`${LINK_HEAT}°`) || q.includes('dead')), 'the help of a terminator tells what it does');
      });
      if (S.puzzle || !moves(S).length) break;
      S = move({ ...S, heat: 0 }, ...moves(S)[0]).S;
    }
  }
  for (const word of ['Warning', 'Log', 'Driver', 'Code', 'Virus', 'Terminator', 'Locked', 'Two', 'On', 'Marked', 'Firewall', 'Vent', 'SCSI', 'Trash', 'Behind', 'Gravity', 'Weak', 'This', 'Esc', 'Worm']) assert(seen.has(word), word);
  // What a tile has turned into comes right after what the tile is, and says whether it needs a match
  const S = build(60, 1, []), lines = (c, cards = []) => about({ ...S, cards, boss: null, goals: [], grid: S.grid.map((q, i) => i === 27 ? { id: q.id, ...c } : q) }, 27);
  for (const s of ['row', 'col', 'bomb']) {
    const [tile, now, matched] = lines({ t: SPEAKER, s });
    assert(tile.startsWith('Speaker') && now.startsWith('This one is a') && now.endsWith('no match needed.') && matched.startsWith('In a match'), now);
  }
  assert(lines({ t: SPEAKER, full: 1 })[1].startsWith('This one is loud: it needs a match.'));
  assert(lines({ t: CHIP, s: 'loop' })[1].includes('a swap alone does nothing'));
  assert.deepEqual([0, 2].map(n => lines({ t: BUFFER, n }, ['akku'])[1]), ['This one is empty: clear next to it to charge it.', 'This one holds 2 of 3: clear it for 2.5 energy.']);
  assert(lines({ t: CHIP, s: 'row' }, ['gfx'])[1].includes('three rows'));
  assert(lines({ t: CHIP }, ['cache'])[1].startsWith('Write cache: ') && lines({ t: WORM }, ['toner', 'toner'])[1].includes('5 tiles'));
}
// Everything a node can hold has a picture, the screen for a solved mystery needs it
for (const e of [{ trainer: 1 }, { fix: 1 }, { charge: 1 }, { prize: 1 }, { code: 1 }]) assert(loot(e).art, JSON.stringify(e));
console.log(`${cards} level cards, ${moods.hot} marked hot, ${moods.short} shortcuts: ok`);
