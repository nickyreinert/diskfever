// Free play: every setup starts playable, stays playable, and orders pay and run out as they should. Usage: node test/free.js
import assert from 'node:assert';
import * as E from '../js/engine.js';
import { freeBoard, deliver, second, worth, BOARDS, TILES, FEWEST, SECONDS, BONUS, TOP } from '../js/free.js';

let filled = 0;
for (let board = 0; board < BOARDS.length; board++) for (const kinds of [FEWEST, 3, 5, 9, TILES.length]) for (let seed = 0; seed < 5; seed++) {
  let S = freeBoard({ board, tiles: TILES.slice(0, kinds) }, seed * 7919);
  assert(!E.groups(S.grid).length && !S.heatStep && S.types.length === kinds, 'start');
  assert.equal(S.grid.filter(c => c.t === E.HOLE).length, BOARDS[board].holes.length);
  for (let n = 0; n < 60; n++) {
    const list = E.moves(S);
    assert(list.length, `${BOARDS[board].name}, ${kinds} kinds, seed ${seed}: no move left`);
    assert(S.types.includes(S.order.t), 'order for a kind on the board');
    const { S: after, steps } = E.move(S, ...list[(n * 7 + seed) % list.length]);
    const before = after.score, order = after.order, paid = deliver(after, steps);
    assert.equal(after.score, before + paid);
    if (paid) { filled++; assert(paid === worth(order) && after.order.streak === order.streak + 1); }
    assert(!E.won(after) && !E.crashed(after) && after.heat === 0, 'never ends');
    S = after;
  }
}
assert(filled, 'some orders were filled');
const S = freeBoard({ board: 0, tiles: TILES.slice(0, 5) }, 1);
S.order = { ...S.order, streak: 9 };
assert.equal(worth(S.order), BONUS * TOP);
for (let k = 1; k < SECONDS; k++) second(S);
assert.deepEqual([S.order.left, S.order.streak], [1, 9]);
second(S);
assert.deepEqual([S.order.left, S.order.streak], [SECONDS, 0]);
console.log(`free play: ok, ${filled} orders filled by chance`);
