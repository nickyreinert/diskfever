// Saves of other games, broken codes and empty ones are refused, so nothing foreign ever gets into this game. Usage: node test/old.js
import assert from 'node:assert/strict';
import { fromCode, toCode, history } from '../js/progress.js';

const save = { game: { seed: 7, log: history(9, true, 5), run: null }, best: { level: 9, score: 5 }, awards: [] }, code = toCode(save);
assert.deepEqual(fromCode(code).game.log, save.game.log);
for (const wrong of ['', 'PFOTEN1.', 'PFOTEN1.abc', code.slice(3), code.replace('PFOTEN1.', 'DISKFEVER1.')]) assert(!fromCode(wrong), `refused: ${wrong.slice(0, 12)}`);
console.log('Foreign and broken codes are refused');
