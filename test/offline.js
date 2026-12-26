// The offline mode knows the version and every file of the game, so nothing is missing or old without a network. Usage: node test/offline.js
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { VERSION } from '../js/version.js';
import { NEWS } from '../js/news.js';

const read = f => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8'), sw = read('sw.js');
assert.equal(sw.match(/VERSION = '([^']+)'/)[1], VERSION, 'sw.js and js/version.js have the same version');
assert.equal(NEWS[0][0], VERSION, 'js/news.js has a line for this version');
const files = new Function(`${sw.match(/const FILES = [^]*?\];/)[0]} return FILES;`)();
for (const f of files) assert(f === './' || existsSync(new URL(`../${f}`, import.meta.url)), `${f} is there`);
for (const f of readdirSync(new URL('../js', import.meta.url))) assert(files.includes(`js/${f}`), `js/${f} is in the list`);
for (const [, f] of [...read('style.css').matchAll(/url\(([^)]+)\)/g), ...read('index.html').matchAll(/(?:href|src)="((?!http|#)[^"]+)"/g)]) if (!/apple-touch/.test(f)) assert(files.includes(f), `${f} is in the list`);
console.log(`Offline: ${files.length} files of V${VERSION}: ok`);
