// The NFTs of the workshop: ten jokes as pictures, 48×48 pixels, that do nothing. All drawn for this game, none is a copy of a known picture.
// Buying one writes { nft: id, coins: price } into the log, selling it { sell: id, coins: offer }. draw: p(colour, x, y, w, h), and f, the frame, where there is more than one.
import { hash } from './levels.js';
export const MEME = 48;
const O = '#1d1428';   // outline
const disc = (p, c, x, y, r) => { for (let k = -r; k < r; k++) { const w = Math.round(Math.sqrt(r * r - (k + 0.5) ** 2)); p(c, x - w, y + k, w * 2, 1); } };
const round = (p, c, x, y, r) => { disc(p, O, x, y, r + 1); disc(p, c, x, y, r); };
const box = (p, c, x, y, w, h) => { p(O, x - 1, y - 1, w + 2, h + 2); p(c, x, y, w, h); };
export const MEMES = [
  { id: 'construction', name: 'Under construction', text: 'Almost finished since 1997.', draw: p => {
    p('#b9b9b9', 0, 0, 48, 48);
    for (const y of [0, 41]) { p('#ffc928', 0, y, 48, 7); for (let k = 0; k < 7; k++) for (let x = -8; x < 48; x += 12) p(O, Math.max(0, x + k), y + k, Math.min(6, x + k + 6), 1); }
    for (let k = 0; k < 17; k++) { p(O, 23 - k, 8 + k, k * 2 + 2, 1); p(O, 23 - k, 40 - k, k * 2 + 2, 1); }
    for (let k = 0; k < 15; k++) { p('#ff9a1f', 23 - k, 10 + k, k * 2 + 2, 1); p('#ff9a1f', 23 - k, 38 - k, k * 2 + 2, 1); }
    disc(p, O, 22, 17, 3); for (let k = 0; k < 7; k++) p(O, 20 - (k >> 1), 20 + k, 5, 1);   // somebody with a shovel
    for (let k = 0; k < 6; k++) { p(O, 17 - (k >> 1), 27 + k, 3, 1); p(O, 20 + (k >> 1), 27 + k, 3, 1); }
    for (let k = 0; k < 13; k++) p(O, 21 + k * 0.8 | 0, 19 + k, 2, 1); p(O, 27, 30, 3, 1); p(O, 25, 31, 7, 2);
  } },
  { id: 'works', name: 'Works on my machine', text: 'Certified by the person who wrote it.', draw: p => {
    p('#5a3420', 0, 0, 48, 48); p('#8a5a34', 1, 1, 46, 46); p('#ffd447', 4, 4, 40, 40); p('#a07a14', 4, 43, 40, 1); p('#fff8e6', 6, 6, 36, 36);
    p('#c9a13a', 8, 8, 32, 1); p('#c9a13a', 8, 39, 32, 1); p('#c9a13a', 8, 8, 1, 32); p('#c9a13a', 39, 8, 1, 32);
    p(O, 13, 12, 22, 3); p('#8f8367', 16, 17, 16, 1);
    for (let k = 0; k < 5; k++) p('#1fa35a', 15 + k, 24 + k, 3, 4); for (let k = 0; k < 10; k++) p('#1fa35a', 20 + k, 28 - k, 3, 4);
    p('#8f8367', 11, 35, 12, 1); p('#3f6df0', 12, 33, 3, 1); p('#3f6df0', 14, 32, 2, 1); p('#3f6df0', 16, 33, 5, 1);
    p('#8e1f12', 30, 34, 3, 8); p('#8e1f12', 35, 34, 3, 8); round(p, '#d8361f', 34, 32, 5); disc(p, '#ff8a70', 34, 32, 2);
  } },
  { id: 'reboot', name: 'Off and on again', text: 'Have you tried it? Really?', draw: p => {
    p('#d9ceb0', 0, 0, 48, 48); for (let y = 4; y < 48; y += 6) p('#c4b894', 0, y, 48, 1);
    p('#8f8367', 9, 5, 26, 36); box(p, '#3a3344', 10, 5, 23, 34); p(O, 13, 8, 17, 28);
    p('#ff6b52', 14, 9, 15, 13); p('#d8361f', 14, 12, 15, 10); p('#8e1f12', 14, 22, 15, 13); p('#6d1409', 14, 31, 15, 4);
    p('#fff8e6', 20, 14, 3, 6); for (const [x, y, w, h] of [[19, 25, 5, 1], [18, 26, 1, 4], [24, 26, 1, 4], [19, 30, 5, 1]]) p('#fff8e6', x, y, w, h);
    const hand = [[27, 24, 4, 12], [31, 29, 4, 8], [35, 30, 4, 8], [39, 31, 3, 8], [23, 33, 4, 5], [25, 36, 17, 5], [27, 41, 13, 4]];   // the hand of every link
    for (const [x, y, w, h] of hand) p(O, x - 1, y - 1, w + 2, h + 2); for (const [x, y, w, h] of hand) p('#ffffff', x, y, w, h);
    for (const x of [31, 35, 39]) p(O, x, 31, 1, 5);
  } },
  { id: 'cloud', name: 'The cloud', text: 'There is no cloud, just someone else\u2019s computer.', draw: p => {
    p('#6db7f2', 0, 0, 48, 48); p('#8fccf8', 0, 20, 48, 10); p('#4f9a3c', 0, 40, 48, 8); p('#6cc054', 0, 40, 48, 1);
    p(O, 23, 20, 2, 8); box(p, '#d9ceb0', 11, 27, 18, 13); p('#fff8e6', 11, 27, 18, 1); p(O, 13, 29, 14, 9); p('#0f3d24', 14, 30, 12, 7); p('#6be39a', 15, 31, 6, 1); p('#6be39a', 15, 33, 8, 1); p('#6be39a', 15, 35, 2, 1);
    box(p, '#d9ceb0', 15, 41, 10, 2); box(p, '#c9bd98', 32, 24, 8, 19); p('#8f8367', 33, 27, 6, 1); p('#8f8367', 33, 30, 6, 1); p('#d8361f', 34, 38, 2, 2); p('#6be39a', 37, 38, 1, 2);
    const puffs = [[14, 14, 7], [24, 10, 8], [34, 14, 7]]; for (const [x, y, r] of puffs) disc(p, '#3b78b0', x, y + 1, r + 1); p('#3b78b0', 8, 15, 32, 8);
    for (const [x, y, r] of puffs) disc(p, '#ffffff', x, y, r); p('#ffffff', 9, 14, 30, 7); p('#cfe6f7', 9, 19, 30, 2);
  } },
  { id: 'baby', frames: 3, name: 'Dancing baby', text: 'Three frames per second. Everybody got it by e-mail.', draw: (p, f) => {
    p('#1b2a6b', 0, 0, 48, 48); p('#2a3f96', 0, 36, 48, 12); for (let x = 0; x < 48; x += 8) p('#3b55bd', x, 36 + x % 3, 4, 1);
    const skin = '#f2b98c', dark = '#c98a5e', lean = [-2, 0, 2][f], x = 24 + lean;
    p('#141f52', 14, 43, 20, 2);
    for (const [side, up] of [[-1, f === 0], [1, f === 2]]) {   // arms and legs: one side up, the other down
      const at = (c, dx, y, w, h) => p(c, side < 0 ? x - dx - w : x + dx, y, w, h);
      if (up) { at(O, 5, 15, 9, 11); at(skin, 6, 21, 6, 4); at(skin, 10, 16, 3, 7); } else { at(O, 5, 21, 10, 6); at(skin, 6, 22, 5, 3); at(skin, 9, 23, 5, 3); }
      if (up) { at(O, 1, 33, 10, 8); at(skin, 2, 34, 8, 3); at(skin, 6, 36, 4, 4); } else { at(O, 1, 34, 7, 10); at(skin, 2, 35, 4, 7); at(skin, 2, 41, 5, 2); }
    }
    p(O, x - 7, 20, 14, 16); p(skin, x - 6, 21, 12, 9); p(dark, x - 1, 27, 1, 1); p('#ffffff', x - 6, 29, 12, 6); p('#c9d3e6', x - 6, 33, 12, 2); p('#5bd8e8', x + 3, 30, 2, 1);
    round(p, skin, x - lean / 2, 12, 9); const h = x - lean / 2;
    p('#8a5a34', h - 1, 2, 4, 2); p('#8a5a34', h + 2, 3, 2, 2); p(O, h - 5, 10, 3, 3); p(O, h + 2, 10, 3, 3); p('#ffffff', h - 4, 10); p('#ffffff', h + 3, 10); p(dark, h - 1, 13, 2, 1); p('#a8322a', h - 3, 16, 6, 2); p('#ff8f8f', h - 7, 14, 2, 2); p('#ff8f8f', h + 5, 14, 2, 2);
  } },
  { id: 'bug', name: 'A feature', text: 'It is not a bug. It says so on the ribbon.', draw: p => {
    p('#3b2b50', 0, 0, 48, 48); for (let k = 0; k < 34; k++) p('#54407a', 20 - (k >> 1), k, 8 + (k >> 1) * 2, 1);
    box(p, '#d9ceb0', 8, 38, 32, 9); p('#fff8e6', 8, 38, 32, 2); p('#b5a988', 8, 45, 32, 2); p('#ffd447', 18, 41, 12, 4); p('#a07a14', 20, 43, 8, 1);
    for (const y of [19, 25, 31]) { p(O, 7, y, 34, 2); p(O, 6, y + 1, 2, 4); p(O, 40, y + 1, 2, 4); }
    p(O, 18, 5, 2, 5); p(O, 28, 5, 2, 5); p(O, 16, 4, 3, 2); p(O, 29, 4, 3, 2);
    round(p, '#2b2433', 24, 12, 6); p('#ffffff', 19, 10, 4, 4); p('#ffffff', 25, 10, 4, 4); p(O, 21, 11, 2, 2); p(O, 25, 11, 2, 2);
    round(p, '#1fa35a', 24, 26, 12); p(O, 23, 15, 2, 23); p('#7deba8', 16, 19, 4, 2); p('#7deba8', 15, 21, 2, 3); for (const [x, y] of [[17, 29], [29, 21], [29, 30]]) p('#0f6b3b', x, y, 4, 4);
    p('#d8361f', 12, 24, 24, 4); p('#ff8a70', 12, 24, 24, 1); for (const s of [-1, 1]) for (let k = 0; k < 6; k++) { const h = 3 + k; p(O, 23 + s * (k + 2), 25 - (h >> 1), 2, h + 2); p('#ff5a40', 23 + s * (k + 2), 26 - (h >> 1), 2, h); } box(p, '#ffd447', 22, 24, 4, 4);
  } },
  { id: 'car', name: 'Downloaded car', text: 'You would not download a car. We did.', draw: p => {
    p('#1b7f7a', 0, 0, 48, 48); box(p, '#c9c9c9', 3, 4, 42, 40); p('#ffffff', 3, 4, 42, 1); p('#ffffff', 3, 4, 1, 40); p('#23489a', 4, 5, 40, 6); p('#ffffff', 6, 7, 14, 2); box(p, '#c9c9c9', 38, 6, 4, 4); p(O, 39, 7, 2, 2);
    p('#ffffff', 5, 13, 38, 21); p('#8d9aa0', 5, 31, 38, 1);
    p(O, 14, 15, 17, 8); p('#d8361f', 15, 16, 15, 6); p('#8df1fb', 16, 17, 6, 5); p('#8df1fb', 24, 17, 5, 5); p(O, 6, 21, 36, 8); p('#d8361f', 7, 22, 34, 6); p('#ff8a70', 7, 22, 34, 1); p('#ffd447', 38, 23, 3, 2); p('#8e1f12', 7, 23, 2, 2); p('#8e1f12', 22, 22, 1, 6); p(O, 24, 24, 3, 1);
    for (const x of [14, 33]) { disc(p, O, x, 28, 4); disc(p, '#c9d3e6', x, 28, 2); }
    p('#6d6d6d', 5, 36, 38, 6); p('#ffffff', 6, 37, 36, 4); for (let k = 0; k < 8; k++) p('#23489a', 7 + k * 4, 38, 3, 2);
  } },
  { id: 'stonks', name: 'Stonks', text: 'Only goes up, if you turn the phone round.', draw: p => {
    p('#0d1a2e', 0, 0, 48, 48); for (let k = 6; k < 48; k += 8) { p('#1b3150', 0, k, 48, 1); p('#1b3150', k, 0, 1, 48); }
    [[3, 8, 1], [9, 13, 1], [15, 11, 0], [21, 19, 1], [27, 24, 1], [33, 22, 0], [39, 33, 1]].forEach(([x, y, down]) => { p(down ? '#a8322a' : '#1fa35a', x + 1, y - 3, 1, 14); p(down ? '#d8361f' : '#6be39a', x, y, 3, 8); });
    const line = [[2, 6], [12, 16], [18, 12], [30, 28], [34, 25], [42, 37]];   // the arrow, pixel by pixel
    for (const [c, d] of [[O, 1], ['#ffd447', 0]]) {
      line.slice(1).forEach(([x, y], k) => { const [a, b] = line[k], n = Math.max(x - a, Math.abs(y - b)); for (let i = 0; i <= n; i++) p(c, Math.round(a + (x - a) * i / n) - d, Math.round(b + (y - b) * i / n) - d, 3 + d * 2, 3 + d * 2); });
      p(c, 43 - d, 28 - d, 3 + d * 2, 14 + d * 2); p(c, 32 - d, 39 - d, 14 + d * 2, 3 + d * 2);
    }
  } },
  { id: 'fine', name: 'This is fine', text: 'The server room is at 99\u00b0. The dog has coffee.', draw: p => {
    p('#5e1a12', 0, 0, 48, 48); p('#8e2a16', 0, 14, 48, 34);
    for (const x of [2, 35]) { box(p, '#2b2433', x, 3, 11, 34); for (let y = 5; y < 34; y += 5) { p('#4a4058', x + 1, y, 9, 3); p(y % 2 ? '#ff4b2e' : '#6be39a', x + 7, y + 1, 2, 1); } }
    const fire = (x, y, s) => { for (const [c, d] of [['#e5432d', 0], ['#ff9a1f', 2], ['#ffe27a', 4]]) for (let k = 0; k < s - d * 1.5; k++) { const w = Math.round((s - d * 1.5 - k) * 0.55); p(c, x - w + (k % 4 > 1), y - k, w * 2, 1); } };
    for (const [x, s] of [[4, 16], [14, 22], [36, 21], [45, 17], [24, 12]]) fire(x, 40, s);
    round(p, '#c98a4b', 24, 19, 9); for (const x of [13, 31]) { p(O, x - 1, 12, 6, 13); p('#7a4a28', x, 13, 4, 11); } p('#e6b67a', 19, 21, 10, 6); p('#ffffff', 18, 15, 5, 5); p('#ffffff', 25, 15, 5, 5); p(O, 20, 17, 2, 2); p(O, 26, 17, 2, 2); p(O, 22, 20, 4, 3); p(O, 20, 25, 8, 1); p(O, 19, 24, 1, 1); p(O, 28, 24, 1, 1);
    p(O, 16, 28, 16, 12); p('#c98a4b', 17, 28, 14, 12); p('#d8361f', 17, 29, 14, 2); p('#ffd447', 23, 30, 2, 2);
    p(O, 0, 37, 48, 11); p('#b06a35', 0, 38, 48, 4); p('#d58a4e', 0, 38, 48, 1); p('#7a4320', 0, 42, 48, 6);
    box(p, '#ffffff', 33, 32, 6, 6); p(O, 40, 33, 2, 4); p('#5a3420', 34, 33, 4, 1); p('#e6ecee', 35, 28, 1, 3); p('#e6ecee', 37, 27, 1, 3);
  } },
  { id: 'cat', name: 'Floppy cat', text: 'Has been flying since 2011, at 1.44 MB.', draw: p => {
    p('#12235e', 0, 0, 48, 48); for (const [x, y] of [[4, 5], [15, 9], [30, 4], [43, 9], [8, 41], [22, 38], [38, 42], [45, 33]]) { p('#ffffff', x - 1, y, 3, 1); p('#ffffff', x, y - 1, 1, 3); }
    ['#e5432d', '#ff9a1f', '#ffe27a', '#4fd06a', '#3f9df0', '#9a5de0'].forEach((c, k) => { for (let x = 0; x < 16; x += 4) p(c, x, 15 + k * 3 + (x % 8 ? 1 : 0), 4, 3); });
    p(O, 9, 21, 6, 5); p('#f08a2c', 10, 22, 5, 3);   // tail
    for (const x of [16, 22, 31, 36]) { p(O, x - 1, 33, 5, 5); p('#f08a2c', x, 33, 3, 4); }
    box(p, '#3f6df0', 14, 13, 21, 21); p('#7fa4ff', 14, 13, 21, 1); p('#c9d3e6', 18, 13, 11, 7); p('#142a72', 25, 14, 3, 5); p('#fff8e6', 17, 23, 15, 11); p('#e5432d', 17, 23, 15, 2); p('#8b98b8', 19, 27, 9, 1); p('#8b98b8', 19, 30, 6, 1);
    for (const x of [28, 40]) { p(O, x - 1, 16, 6, 7); p('#f08a2c', x, 17, 4, 6); p('#ff9cb8', x + 1, 18, 2, 2); }
    p(O, 27, 20, 18, 14); p(O, 28, 19, 16, 16); p('#f08a2c', 28, 21, 16, 12); p('#ffc98a', 28, 21, 16, 1); p(O, 31, 24, 2, 3); p(O, 39, 24, 2, 3); p('#ffffff', 31, 24); p('#ffffff', 39, 24); for (const x of [34, 36, 38]) p('#a8521a', x, 21, 1, 3); p(O, 35, 26, 2, 1); p(O, 33, 29, 6, 1); p(O, 33, 28); p(O, 38, 28); p(O, 35, 28, 2, 1);
  } },
];
export const meme = id => MEMES.find(m => m.id === id);
// The market: the price of picture k at a second of the clock, the same for everybody, so nothing is stored. Waves of an hour, a minute, eight seconds and one second lie on top of each other, each as [seconds, share].
// Half of the time a price is between 60 and 1,700 coins, now and then below 5 or above 30,000. Within a second it moves by about a tenth.
// About one picture of the ten stands at a number everybody knows, for five seconds. A googolplex is more than a computer can count to, so nobody ever has that much.
const KNOWN = [42, 101, 256, 404, 640, 1337, 1984, 9001, 10000, 31337, 65535, 21e6, Infinity];   // 10,000: two pizzas in 2010. 21 million: all the bitcoins there will ever be
const WAVES = [[3600, 0.6], [60, 0.28], [8, 0.1], [1, 0.02]];
const dice = (...v) => (hash(...v) >>> 0) / 2 ** 32, wave = (k, every, at) => { const n = Math.floor(at / every), part = at / every - n; return dice(k, every, n) * (1 - part) + dice(k, every, n + 1) * part; };
export const quote = (k, second) => dice(k, 5, Math.floor(second / 5)) < 0.1 ? KNOWN[Math.floor(dice(k, 6, Math.floor(second / 5)) * KNOWN.length)] : Math.max(1, Math.round(10 ** (WAVES.reduce((sum, [every, share]) => sum + share * wave(k, every, second), 0) * 6.4 - 0.7)));
// The pictures the player has, each with the levels won since it was bought.
export const owned = log => log.flatMap((e, i) => e.nft && !log.slice(i).some(q => q.sell === e.nft) ? [{ ...e, held: log.slice(i).filter(q => 'win' in q).length }] : []);
// What somebody offers for picture k. It follows what the player paid, not the price on the market: with that one, waiting for a moment would be enough to get rich.
// A new offer comes with every level won, none right after buying. One of eight pays more than the picture was, 40% more at best, and each level after the first costs 4% of the price paid.
export const offer = (paid, held, k, seed, level) => held && Math.max(1, Math.floor(paid * (0.2 + 1.2 * dice(seed, k, level) ** 3 - 0.04 * (held - 1))));
