// Duel in turns: the same acts give the same board, every turn has something to do, fields change hands as told, and notifications are signed. Usage: node test/turns.js
import assert from 'node:assert';
import * as E from '../js/engine.js';
import { RULES, readRules, MODES, TURNS } from '../js/match.js';
import { EDITION, HAND, STRONG, start, act, allowed, every, over, total, winner, played, readGame, owner } from '../js/turns.js';
import { hash } from '../js/levels.js';
import { newKeys, pass, known, call } from '../worker/push.js';

const seen = {};
let print = 0;
for (let seed = 0; seed < 40; seed++) {
  const rules = readRules({ ...RULES, mode: seed % 2 ? 'fields' : 'points', cards: seed % 4 < 2, turns: TURNS[seed % 3] }), game = { edition: EDITION, rules, seed, first: seed % 2, names: ['a', '<b>'], acts: [] };
  assert.deepEqual(readGame(JSON.parse(JSON.stringify(game))), game);
  let S = start(game);
  while (!over(S)) {
    const list = every(S), { side, n, fields, hands } = S.table, cards = list.filter(a => a[0] === 'card'), what = (n % 3 && cards.length ? cards : list)[(seed * 7 + n * 31) % (n % 3 && cards.length ? cards : list).length];
    assert(list.some(a => a[0] === 'swap'), 'a swap is always possible');
    assert(list.every(a => allowed(S, a)) && allowed(S, ['quit', 0]));
    const { S: next, steps } = act(S, what), hit = new Set(steps.flatMap(q => q.k === 'clear' ? q.gone.filter(g => g.t !== 'lock').map(g => g.i) : []));
    assert(next.table.n === n + 1 && next.table.side === 1 - side && !E.crashed(next) && !next.free && !next.drags);
    if (fields && what[1] !== 'fort') fields.forEach((f, i) => { const now = next.table.fields[i]; assert(hit.has(i) ? owner(f) === side ? owner(now) === side && Math.abs(now) === STRONG : Math.abs(f) === STRONG ? now === f / 2 : owner(now) === side && Math.abs(now) === 1 : now === f, 'field'); });
    if (hands) { const now = next.table.hands[side].length; assert(what[0] === 'card' ? now === hands[side].length - 1 : now === Math.min(HAND, hands[side].length + 1)); seen[what[0] === 'card' ? what[1] : 'swap'] = 1; }
    game.acts.push(what); S = next;
  }
  assert(!allowed(S, every(S)[0]), 'nothing after the end');
  const again = game.acts.reduce((T, a) => act(T, a).S, start(readGame(JSON.parse(JSON.stringify(game)))));
  assert.deepEqual(again, S); assert.equal(played(S), game.acts.length);
  assert.equal(winner(S), total(S, 0) === total(S, 1) ? undefined : +(total(S, 1) > total(S, 0)));
  print = hash(print, S.rng, S.score);
}
assert.equal(Object.keys(seen).length, 5, 'every action was played');
const S = start({ rules: { ...RULES, mode: 'fields' }, seed: 1, first: 0 });
for (const bad of [null, 'swap', ['swap', 0, 64], ['swap', '0', 1], ['swap', 0, 9], ['card', 'boom', 1], ['card', 'fort', 1], ['card', S.table.hands[0][0], -1], ['quit', 2], ['constructor']]) assert(!allowed(S, bad), JSON.stringify(bad));
assert.equal(winner(act(S, ['quit', 1]).S), 0);
assert.equal(readGame({ edition: EDITION + 1 }), null);
assert(Object.keys(MODES).length === 3);
// Two players may not have the same version of the page. If this fails, the same acts lead to another board now: raise EDITION in js/turns.js and put the new number here.
assert.equal(`${EDITION}:${print}`, '1:-408807565');

// Notifications
const keys = await newKeys(), end = 'https://fcm.googleapis.com/fcm/send/x', [, token, open] = (await pass(end, keys, 'https://x.de')).match(/^vapid t=(\S+), k=(\S+)$/), [head, body, sig] = token.split('.');
const key = await crypto.subtle.importKey('raw', Buffer.from(open, 'base64url'), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
assert(await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, key, Buffer.from(sig, 'base64url'), Buffer.from(`${head}.${body}`)));
assert.equal(JSON.parse(Buffer.from(body, 'base64url')).aud, 'https://fcm.googleapis.com');
for (const bad of ['http://fcm.googleapis.com/x', 'https://evilgoogleapis.com/x', 'https://10.0.0.1/', 'x']) assert(!known(bad) && !await call(bad, keys, ''), bad);
console.log('Duel in turns: 40 games, fields, actions, checks and signatures ok');
