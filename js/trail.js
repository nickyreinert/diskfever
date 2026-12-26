// The pictures of those who are on the trail of the player, see agents.js: 48 x 48, one scene each, with the things everybody knows from the films and series of the 90s.
import { sheet } from './sprites.js';

const INK = '#1d1428', STEEL = '#8791ab';
const disc = (p, c, x, y, r, wide = 1) => { for (let b = -r; b <= r; b++) { const a = Math.round(Math.sqrt(r * r - b * b) * wide); p(c, x - a, y + b, a * 2 + 1, 1); } };
const room = (p, c) => { p('#0a0714', 0, 0, 48, 48); p(c, 1, 1, 46, 46); };
const stars = (p, n = 14, low = 26) => { for (let k = 0; k < n; k++) p(k % 3 ? '#8791ab' : '#fff8e6', 2 + k * 29 % 44, 2 + k * 17 % low); };
const FONT = { W: ['10001', '10001', '10101', '10101', '01010'], A: ['010', '101', '111', '101', '101'], N: ['1001', '1101', '1011', '1001', '1001'], T: ['111', '010', '010', '010', '010'], E: ['111', '100', '110', '100', '111'], D: ['110', '101', '101', '101', '110'], 5: ['111', '100', '110', '001', '110'], 0: ['111', '101', '101', '101', '111'], '?': ['110', '001', '010', '000', '010'] };
const write = (p, c, x, y, text, z = 1) => { for (const q of text) { FONT[q].forEach((row, b) => [...row].forEach((on, a) => +on && p(c, x + a * z, y + b * z, z, z))); x += (FONT[q][0].length + 1) * z; } };
// suit, tie and hair, long: how far the hair goes down, skin and its shade dark, shades: sunglasses and a wire to the ear, glasses, cap
function person(p, x, { suit, tie = '#e5432d', hair, long = 0, skin = '#e8b98c', dark = '#c99a72', shades, glasses, cap }) {
  p(STEEL, x, 32, 22, 16); p(STEEL, x + 2, 30, 18, 2); p(suit, x + 1, 33, 20, 15); p(suit, x + 3, 31, 16, 2); p('#ffffff22', x + 1, 33, 3, 15);
  if (tie !== suit) { p('#fff8e6', x + 8, 30, 6, 11); p(tie, x + 10, 32, 2, 10); p(suit, x + 8, 39, 1, 2); p(suit, x + 13, 39, 1, 2); }
  p(dark, x + 8, 28, 6, 4);
  p(hair, x + 4, 7, 14, 14 + long); p(hair, x + 6, 5, 10, 2); p(skin, x + 6, 11, 10, 17); p('#ffffff33', x + 6, 11, 3, 16); p(hair, x + 6, 10, 10, 3); p(hair, x + (long ? 13 : 6), 13, 3, 1);
  if (shades) { p(INK, x + 5, 15, 12, 2); p(INK, x + 6, 16, 4, 4); p(INK, x + 12, 16, 4, 4); p('#8df1fb', x + 7, 17); p('#8df1fb', x + 13, 17); p('#c9d3d8', x + 17, 18, 1, 13); p('#c9d3d8', x + 16, 18, 1, 2); }
  else for (const a of [7, 12]) { if (glasses) { p(INK, x + a - 1, 15, 5, 5); p('#dff6fa', x + a, 16, 3, 3); } p(INK, x + a + 1, 17, 1, 2); if (!glasses) p(hair, x + a, 15, 3, 1); }
  if (cap) { p(INK, x + 2, 9, 18, 3); p(cap, x + 4, 4, 14, 6); p(cap, x + 3, 9, 16, 2); p('#ffd447', x + 10, 6, 2, 2); }
  p('#9a5a40', x + 9, 24, 4, 1);
}
const SCENE = {
  ufo(p) {   // a saucer over the woods, and the big letter
    room(p, '#0d1b2a'); stars(p);
    for (let k = 0; k < 34; k++) { p('#1f7f4a', 6 + k, 6 + k, 5, 1); p('#1f7f4a', 38 - k, 6 + k, 5, 1); }
    for (let k = 0; k < 20; k++) p('#d8ffe855', 21 - (k >> 1), 22 + k, 6 + k, 1);
    disc(p, '#36a596', 24, 13, 5, 1.2); p('#c9f6fb', 21, 10, 3, 2); disc(p, STEEL, 24, 18, 4, 4); disc(p, '#c9d3d8', 24, 17, 2, 6); for (const x of [12, 20, 28, 35]) p('#ffd447', x, 19, 2, 1);
    for (const [x, h] of [[2, 12], [8, 17], [14, 10], [30, 11], [35, 18], [42, 13]]) for (let k = 0; k < h; k++) p('#050a10', x + 2 - (k >> 2), 47 - h + k, 1 + (k >> 2) * 2 + k % 2, 1);
    p('#050a10', 1, 43, 46, 4);
  },
  seal(p) {   // an official seal, but the scales weigh floppies
    room(p, '#e6d9b4'); for (let y = 5; y < 46; y += 5) p('#d6c69a', 3, y, 42, 1);
    for (let k = 0; k < 32; k++) disc(p, k % 2 ? '#d9a520' : '#ffe27a', Math.round(24 + Math.cos(k * Math.PI / 16) * 20), Math.round(24 + Math.sin(k * Math.PI / 16) * 20), 1);
    disc(p, '#d9a520', 24, 24, 19); disc(p, '#14285c', 24, 24, 18); for (let k = 0; k < 13; k++) { const w = (k - 6) * 0.36 - Math.PI / 2, a = Math.round(24 + Math.cos(w) * 15.5), b = Math.round(24 + Math.sin(w) * 15.5); p('#ffe27a', a - 1, b, 3, 1); p('#ffe27a', a, b - 1, 1, 3); }
    p('#d9a520', 14, 13, 21, 18); for (let k = 0; k < 6; k++) p('#d9a520', 15 + k * 2, 31 + k, 19 - k * 4, 1); p('#2f5fd0', 15, 14, 19, 10); for (let k = 0; k < 19; k++) { const h = 13 - Math.max(0, Math.abs(k - 9) - 1) * 0.75; p(k % 4 < 2 ? '#fff8e6' : '#d8361f', 15 + k, 24, 1, Math.round(h)); }
    p('#ffe27a', 24, 14, 1, 9); p('#ffe27a', 17, 15, 15, 1); for (const x of [16, 27]) { p('#ffe27a', x + 2, 16, 1, 2); p('#1d1428', x, 18, 5, 5); p(x < 20 ? '#e5432d' : '#36a596', x, 18, 5, 5); p('#fff8e6', x + 1, 21, 3, 2); p('#c9d3d8', x + 1, 18, 3, 1); }
    p('#d9a520', 9, 38, 31, 6); p('#ffe27a', 9, 38, 31, 1); for (const [x, w] of [[12, 2], [15, 4], [20, 1], [22, 5], [28, 3], [32, 5]]) p('#5a3a10', x, 40, w, 2);
  },
  eagle(p) {   // another one: an eagle with headphones and a key
    room(p, '#1b1326'); disc(p, '#c9d3d8', 24, 24, 22); disc(p, '#14285c', 24, 24, 21); disc(p, '#c9d3d8', 24, 24, 17); disc(p, '#3f7fd0', 24, 24, 16);
    for (let k = 0; k < 26; k++) if (k % 13) { const w = k * Math.PI / 13; p('#fff8e6', Math.round(24 + Math.cos(w) * 19), Math.round(24 + Math.sin(w) * 19) - 1, 1 + k % 3 % 2, 2); }
    for (let k = 0; k < 10; k++) for (const [x, c] of [[-1, '#6b4a24'], [1, '#8a5f2e']]) p(c, x < 0 ? 19 - k : 29 + k - 1, 17 - (k >> 1) + (k > 6 ? k - 6 : 0), 2, 16 - k); p('#6b4a24', 18, 17, 13, 17); p('#fff8e6', 20, 33, 9, 3); p('#fff8e6', 21, 36, 7, 2);
    p('#fff8e6', 20, 9, 9, 9); p('#d9d0bc', 20, 16, 9, 2); p('#ffb52e', 15, 12, 6, 3); p('#d98a1c', 15, 14, 3, 3); p(INK, 21, 11, 2, 2); p(INK, 20, 7, 10, 2); p(INK, 28, 8, 3, 3); p('#e5432d', 27, 10, 4, 5); p('#ff8a7a', 27, 10, 1, 5);
    p('#fff8e6', 20, 19, 9, 9); p('#2f5fd0', 20, 19, 9, 3); for (const x of [21, 24, 27]) p('#d8361f', x, 22, 1, 6); p('#3f7fd0', 20, 27, 1, 1); p('#3f7fd0', 28, 27, 1, 1);
    p('#ffb52e', 19, 30, 3, 3); p('#ffb52e', 27, 30, 3, 3); p('#ffe27a', 13, 32, 23, 2); p('#d9a520', 13, 34, 5, 2); p('#d9a520', 14, 32, 2, 4); disc(p, '#ffe27a', 36, 33, 3); disc(p, '#3f7fd0', 36, 33, 1);
  },
  flash(p) {   // black suits, and a little stick with a red light
    room(p, '#d8cba8'); p('#c2b48e', 1, 34, 46, 13);
    person(p, 1, { suit: '#14161f', tie: '#0d0b14', hair: '#14161f', skin: '#8a5a3c', dark: '#6b4028', shades: 1 }); person(p, 25, { suit: '#14161f', tie: '#0d0b14', hair: '#7a7f88', shades: 1 });
    disc(p, '#ff4b2e33', 24, 22, 10); disc(p, '#ff4b2e66', 24, 22, 6); disc(p, '#ff7a5c', 24, 22, 3); p('#fff8e6', 23, 21, 3, 3);
    p(INK, 21, 25, 7, 20); p('#e6ecee', 22, 25, 5, 19); p('#8d9aa0', 25, 25, 2, 19); p(INK, 22, 31, 5, 1); p('#e8b98c', 19, 38, 11, 7); p('#c99a72', 19, 41, 11, 1);
  },
  rain(p) {   // green letters, and the same man three times
    room(p, '#04120a');
    for (let x = 2; x < 46; x += 3) for (let y = 2, on = x * 7 % 11; y < 46; y += 3) { const v = (y + on * 5) % 30; p(v < 3 ? '#d8ffe8' : v < 14 ? '#3fcf6a' : '#14612f', x, y, 1 + (x * y) % 2, 1); p(v < 14 ? '#3fcf6a' : '#14612f', x + (x + y) % 2, y + 1); }
    const q = { suit: '#1b2a20', tie: '#0a140d', hair: '#3a2c18', shades: 1 }; person(p, -8, q); person(p, 34, q); p('#04120a77', 1, 1, 13, 46); p('#04120a77', 34, 1, 13, 46); person(p, 13, q);
  },
  curtain(p) {   // red curtains, a zigzag floor, coffee and cherry pie
    room(p, '#8a1420'); for (let x = 1; x < 47; x += 6) { p('#b32030', x, 1, 2, 33); p('#5a0a14', x + 4, 1, 2, 33); }
    for (let y = 34; y < 47; y++) for (let x = 1; x < 47; x++) p((x + Math.abs((y - 34) % 8 - 4) * 2) % 8 < 4 ? '#fff8e6' : INK, x, y);
    p(INK, 8, 19, 17, 17); p('#fff8e6', 9, 20, 15, 15); p('#d9cdb0', 21, 20, 3, 15); p('#3a1c0e', 11, 21, 11, 3); p(INK, 24, 23, 6, 9); p('#fff8e6', 24, 24, 5, 7); p('#8a1420', 24, 26, 3, 3); p(INK, 6, 36, 22, 3); p('#fff8e6', 7, 36, 20, 2);
    for (const [x, y] of [[13, 15], [14, 12], [13, 9], [19, 16], [20, 13], [19, 10]]) p('#ffffffaa', x, y, 1, 3);
    for (let k = 0; k < 9; k++) p('#e0a040', 32 + k, 29 - (k >> 1), 1, 9 + (k >> 1)); p('#d8361f', 32, 32, 9, 3); p('#ff7a5c', 34, 32, 2, 1); p('#fff8e6', 30, 38, 14, 2); p('#f4c868', 33, 28, 8, 1);
  },
  chrome(p) {   // a policeman of liquid metal
    room(p, '#1b2450'); for (let k = 0; k < 9; k++) p('#ff8a3c', 1 + k * 5, 40 - (k * 7 % 9), 4, 8 + (k * 7 % 9)); for (let k = 0; k < 9; k++) p('#ffd447', 2 + k * 5, 43 - (k * 5 % 6), 2, 4 + (k * 5 % 6));
    person(p, 13, { suit: '#22365c', tie: '#14203a', hair: '#8d9aa0', skin: '#c9d3d8', dark: '#8d9aa0', cap: '#14203a' });
    p('#ffffff', 20, 13, 2, 9); p('#ffffff', 26, 21, 1, 4); p('#8d9aa0', 26, 13, 3, 7); p('#ffffff', 14, 34, 1, 8); for (const [x, y, h] of [[18, 28, 6], [22, 28, 9], [29, 25, 8]]) { p('#c9d3d8', x, y, 2, h); p('#ffffff', x, y, 1, h); } p('#ff2b2b', 21, 17, 2, 2); p('#ff2b2b', 26, 17, 2, 2);
  },
  wanted(p) {   // a poster with the player on it
    room(p, '#5a3a22'); for (let y = 6; y < 47; y += 9) p('#3f2814', 1, y, 46, 1); p('#3f2814', 6, 3, 36, 43); p('#ecdcae', 5, 2, 36, 43); p('#d6c288', 5, 42, 36, 3); p('#d8361f', 22, 1, 3, 3); write(p, '#5a2a14', 9, 7, 'WANTED');
    p('#5a2a14', 11, 14, 24, 21); p('#cbb67c', 12, 15, 22, 19); disc(p, '#2f3444', 23, 25, 8); p('#2f3444', 13, 30, 21, 4); disc(p, '#06050b', 23, 26, 5); p('#7deba8', 19, 24, 3, 2); p('#7deba8', 24, 24, 3, 2); for (const [y, w] of [[37, 22], [40, 14]]) p('#5a2a14', 23 - (w >> 1), y, w, 1);
  },
  tape(p) {   // a cassette that burns itself
    room(p, '#1b1326'); disc(p, '#ff8a3c33', 39, 12, 9); for (const [x, y, r] of [[12, 9, 3], [17, 6, 4], [23, 9, 3]]) disc(p, '#8791ab66', x, y, r);
    p(INK, 4, 17, 38, 26); p('#4a4038', 5, 18, 36, 24); p('#6b5d50', 5, 18, 36, 1); p('#fff3cf', 8, 20, 30, 14); p('#e5432d', 8, 23, 30, 2); p(INK, 12, 26, 22, 7); for (const x of [16, 29]) { disc(p, '#fff8e6', x, 29, 3); p(INK, x - 1, 28, 3, 3); } p('#8a5a30', 20, 28, 6, 3); p('#6b5d50', 13, 37, 20, 5);
    for (const [x, y] of [[41, 24], [42, 22], [43, 20], [42, 18], [41, 16], [40, 14]]) p('#d9cdb0', x, y, 2, 2); p('#fff8e6', 38, 10, 3, 3); for (const [x, y] of [[36, 8], [42, 8], [35, 12], [43, 13], [39, 6], [38, 15]]) p('#ffd447', x, y, 2, 2);
  },
  barrel(p) {   // the look through the barrel, and somebody in a dinner jacket
    room(p, '#0d0b14'); disc(p, '#5f6b70', 24, 24, 22); for (let k = 0; k < 8; k++) for (let r = 15; r < 23; r++) { const w = k * Math.PI / 4 + r * 0.09; p('#c9d3d8', Math.round(24 + Math.cos(w) * r) - 1, Math.round(24 + Math.sin(w) * r) - 1, 4, 3); } disc(p, '#fff8e6', 24, 24, 15);
    p(INK, 22, 13, 5, 6); p('#e8b98c', 23, 14, 3, 4); p(INK, 20, 19, 9, 10); p('#fff8e6', 24, 19, 1, 4); p('#d8361f', 23, 19, 3, 1); p(INK, 20, 29, 3, 10); p(INK, 26, 29, 3, 9); p(INK, 15, 20, 6, 2); p(INK, 12, 19, 4, 2); p(INK, 28, 20, 3, 8);
    for (let x = 1; x < 47; x++) p('#c4161c', x, 1, 1, 4 + Math.round(3 + 3 * Math.sin(x * 0.7) + 2 * Math.sin(x * 1.9)));
  },
  dino(p) {   // a big head in front of the moon, a sign, and a wire that is torn
    room(p, '#12352c'); disc(p, '#fff2b0', 27, 18, 16); disc(p, '#ffe27a', 27, 18, 14); const D = '#0a1512';
    p(D, 16, 8, 19, 9); p(D, 9, 11, 26, 8); p(D, 7, 13, 6, 6); p(D, 28, 10, 11, 14); p(D, 33, 14, 11, 33); p(D, 27, 24, 17, 23); p(D, 14, 25, 16, 4); p(D, 18, 28, 14, 3); p(D, 21, 6, 5, 3); p(D, 38, 20, 9, 27);
    for (let x = 8; x < 27; x += 3) { p('#fff8e6', x, 19, 2, 2); p('#fff8e6', x, 21); } for (let x = 15; x < 27; x += 3) p('#fff8e6', x, 23, 1, 2); p('#ff4b2e', 21, 10, 4, 3); p(INK, 23, 10, 1, 3); p(D, 21, 33, 8, 2); p(D, 20, 34, 2, 4); p(D, 23, 34, 2, 4);
    p('#4a5560', 2, 26, 4, 21); p('#8d9aa0', 2, 26, 1, 21); for (const y of [30, 37]) for (let k = 0; k < 9; k++) p('#c9d3d8', 6 + k, y + (k * k >> 4), 1, 1); for (const [x, y] of [[15, 36], [17, 34], [16, 38], [18, 40]]) p('#8df1fb', x, y, 2, 1);
    for (let k = 0; k < 13; k++) p(INK, 12 - (k >> 1) - 1, 34 + k, (k | 1) + 3, 1); for (let k = 1; k < 11; k++) p('#ffd447', 12 - (k >> 1), 35 + k, k | 1, 1); p(INK, 12, 38, 2, 3); p(INK, 11, 40, 2, 2); p(INK, 11, 42, 1, 3);
  },
  skull(p) {   // a floppy with a pirate flag
    room(p, '#241536'); for (let k = 0; k < 8; k++) p('#3a2358', 1, 3 + k * 6, 46, 1); p(INK, 6, 4, 37, 40); p('#e8394a', 7, 5, 35, 38); p('#ff8a90', 7, 5, 35, 1); p('#c9d3d8', 14, 5, 20, 10); p(INK, 26, 7, 5, 7); p(INK, 11, 18, 27, 25); p('#2a2436', 12, 19, 25, 24);
    disc(p, '#fff8e6', 24, 26, 6); p('#fff8e6', 21, 31, 7, 4); for (const x of [20, 25]) p(INK, x, 25, 4, 4); p(INK, 24, 29, 1, 2); for (const x of [22, 24, 26]) p(INK, x, 33, 1, 2); for (let k = 0; k < 9; k++) { p('#fff8e6', 14 + k * 2, 35 + (k >> 1), 3, 1); p('#fff8e6', 32 - k * 2, 35 + (k >> 1), 3, 1); }
  },
  van(p) {   // flowers, aerials, and eyes behind the window
    room(p, '#1a2338'); stars(p, 9, 14); p('#3a4560', 1, 36, 46, 11); p('#2a3248', 1, 40, 46, 1); p('#4a5560', 42, 12, 1, 26); disc(p, '#ffe27a44', 41, 13, 6); p('#ffe27a', 40, 11, 4, 2);
    for (const [x, h] of [[11, 8], [17, 12], [23, 6]]) { p('#c9d3d8', x, 17 - h, 1, h); p('#ff4b2e', x, 16 - h); } p(INK, 2, 16, 39, 24); p('#d9cdb0', 3, 17, 28, 20); p('#fff8e6', 3, 17, 28, 1); p('#d9cdb0', 31, 24, 9, 13); p('#8fd0dc', 32, 19, 6, 8); p('#a89b7b', 3, 34, 37, 3);
    p(INK, 5, 20, 12, 7); p('#ffe27a', 7, 23, 3, 1); p('#ffe27a', 12, 23, 3, 1); for (const [x, c] of [[19, '#e8394a'], [23, '#ffd447'], [27, '#b04ac4']]) { p(c, x, 21, 3, 3); p('#fff8e6', x + 1, 22); p('#1fa35a', x + 1, 24, 1, 5); } for (const x of [8, 30]) { p(INK, x, 35, 8, 8); p('#8d9aa0', x + 2, 37, 4, 4); } p('#ffe27a', 39, 30, 2, 3);
  },
  sky(p) {   // the end of the sky: stairs, and a door in it
    room(p, '#7ec4ee'); p('#a8dcf6', 1, 26, 46, 12); for (const [x, y, w] of [[5, 7, 12], [8, 5, 7], [28, 11, 13], [32, 9, 6], [4, 22, 10]]) p('#ffffff', x, y, w, 3); p('#3f8fd0', 1, 40, 46, 7); p('#c9f6fb', 4, 43, 8, 1); p('#c9f6fb', 22, 45, 11, 1);
    p('#5aa0cc', 28, 16, 11, 14); p('#0d0b14', 29, 17, 9, 13); p('#e5432d', 29, 14, 9, 2); for (let k = 0; k < 7; k++) { p('#dff0fa', 26 - k * 3, 30 + k + (k >> 1), 14 - k, 2); p('#8fc0e0', 26 - k * 3, 32 + k + (k >> 1), 14 - k, 1); }
    p('#4a5560', 6, 27, 9, 6); p('#1d1428', 14, 28, 3, 4); p('#ff4b2e', 7, 28, 2, 2); p('#4a5560', 9, 33, 2, 7);
  },
  dish(p) {   // a big ear in the mountains
    room(p, '#101a3a'); stars(p, 18, 24); for (const [x, h] of [[-4, 12], [10, 17], [32, 14]]) for (let k = 0; k < h; k++) p(k < 3 ? '#e6ecee' : '#2a3560', x + 9 - k, 47 - h + k, 1 + k * 2, 1);
    for (let y = 0; y < 22; y++) { const w = Math.round(Math.sqrt(1 - ((y - 11) / 11) ** 2) * 9); p(STEEL, 20 - w + (y >> 1), 5 + y, w * 2 + 2, 1); p('#d9e2f5', 21 - w + (y >> 1), 5 + y, w * 2, 1); p('#a8b4cc', 21 + (y >> 1), 5 + y, Math.max(0, w), 1); } for (let k = 0; k < 10; k++) p('#e6ecee', 16 - k, 15 - (k >> 1), 2, 1); p('#ff4b2e', 5, 9, 3, 3); for (const r of [4, 7]) for (let w = 0; w < 5; w++) p('#7deba8', Math.round(5 - Math.cos((w - 2) / 3) * r), Math.round(9 - Math.sin((w - 2) / 3 + 0.6) * r));
    p('#6b7a82', 24, 27, 6, 15); p('#8d9aa0', 24, 27, 2, 15); p('#4a5560', 14, 42, 26, 5); p('#ffe27a', 17, 44, 3, 2); p('#ffe27a', 34, 44, 3, 2);
  },
  bus(p) {   // never below 50
    room(p, '#e8a860'); p('#f4c888', 1, 1, 46, 12); p('#5a5a62', 1, 36, 46, 11); for (let x = 3; x < 46; x += 10) p('#ffe27a', x, 42, 5, 1); for (const y of [20, 26, 32]) p('#fff8e6', 1, y, 5, 1);
    p(INK, 5, 17, 40, 22); p('#fff8e6', 6, 18, 38, 18); p('#3f6df0', 6, 29, 38, 3); for (let k = 0; k < 5; k++) p('#2a4a5a', 8 + k * 6, 20, 5, 6); p('#2a4a5a', 38, 20, 6, 8); for (const x of [10, 33]) { disc(p, INK, x + 3, 37, 4); disc(p, '#8d9aa0', x + 3, 37, 1); } p(INK, 19, 36, 10, 5); p('#e5432d', 20, 37, 2, 3); p('#e5432d', 23, 37, 2, 3); p('#7deba8', 26, 38, 2, 1);
    disc(p, '#fff8e6', 36, 10, 8); disc(p, '#d8361f', 36, 10, 7); disc(p, '#fff8e6', 36, 10, 5); write(p, INK, 33, 8, '50');
  },
  licence(p) {   // a hat, a clipboard, and an eye on the television
    room(p, '#8a7a5a'); for (let x = 3; x < 47; x += 6) p('#7a6a4a', x, 1, 2, 46); p(INK, 3, 22, 21, 20); p('#7a4a24', 4, 23, 19, 18); p('#8fd0dc', 6, 25, 12, 12); for (let k = 0; k < 24; k++) p(k % 2 ? '#fff8e6' : '#4a5560', 6 + k * 7 % 12, 25 + k * 5 % 12); p('#ffd447', 20, 27, 2, 2); p('#ffd447', 20, 32, 2, 2); for (let k = 0; k < 9; k++) { p('#c9d3d8', 12 - k, 21 - k); p('#c9d3d8', 14 + (k >> 1), 21 - k); } for (const x of [6, 18]) p(INK, x, 42, 2, 4);
    person(p, 25, { suit: '#6d624c', tie: '#1b7065', hair: '#5a4a3a', glasses: 1 }); p(INK, 26, 9, 20, 2); p('#4a4030', 30, 3, 12, 6); p('#d8361f', 30, 7, 12, 1); p(INK, 25, 35, 12, 12); p('#fff8e6', 26, 36, 10, 11); p('#8d9aa0', 29, 34, 4, 3); for (const y of [39, 41, 43]) p('#8791ab', 28, y, 6, 1); p('#d8361f', 27, 44, 2, 2);
  },
  school(p) {   // the same line on the blackboard, again and again
    room(p, '#b89a70'); p('#6a4424', 2, 2, 44, 32); p('#1f4a3a', 4, 4, 40, 28); for (let k = 0; k < 7; k++) for (const [x, w] of [[6, 1], [8, 4], [13, 3], [17, 5], [23, 3]]) p(k < 5 ? '#e6ecee' : '#e6ecee77', x, 7 + k * 3, w - (k > 5 && x > 16 ? w : 0), 1); p('#fff8e6', 10, 33, 6, 1);
    person(p, 25, { suit: '#7a4a5a', tie: '#7a4a5a', hair: '#9aa3ad', glasses: 1 }); disc(p, '#9aa3ad', 36, 4, 3); p('#fff8e6', 33, 31, 6, 2); for (let k = 0; k < 18; k++) p('#e0c080', 25 - k, 38 - k, 2, 1); p('#e8b98c', 23, 36, 5, 4); p('#9a5a40', 34, 25, 4, 1); p('#8a6a44', 1, 43, 24, 4); disc(p, '#d8361f', 6, 40, 3); p('#1fa35a', 7, 36, 2, 1);
  },
  coat(p) {   // a crumpled raincoat and a cigar, once more in the door
    room(p, '#4a3a34'); p('#2a1f1a', 6, 2, 36, 45); p('#e0b060', 8, 4, 32, 43); p('#f4d090', 8, 4, 32, 1); p('#c99a50', 8, 4, 2, 43);
    person(p, 13, { suit: '#c2a878', tie: '#5a4a3a', hair: '#3a2a1c' }); p('#9a8258', 20, 33, 2, 15); p('#9a8258', 27, 33, 2, 15); p('#9a8258', 16, 38, 3, 1); p('#9a8258', 30, 42, 4, 1); for (const [x, y] of [[16, 5], [21, 3], [27, 4], [31, 8]]) p('#3a2a1c', x, y, 3, 3); p('#c99a72', 25, 17, 4, 2); p(INK, 25, 18, 3, 1);
    p('#6b4028', 26, 24, 7, 2); p('#ff8a3c', 33, 24, 1, 2); for (const [x, y, w] of [[34, 20, 2], [35, 16, 3], [33, 12, 3], [35, 8, 2]]) p('#ffffff88', x, y, w, 2); p('#e8b98c', 32, 34, 5, 4); p('#e8b98c', 35, 29, 2, 6);
  },
  dog(p) {   // a police dog with a sausage roll
    room(p, '#2a4a6a'); p('#22405c', 1, 34, 46, 13); for (let k = 0; k < 13; k++) { p('#3a2a1c', 9 + (k >> 2), 3 + k, 3 + (k >> 1), 1); p('#3a2a1c', 36 - (k >> 2) - (k >> 1), 3 + k, 3 + (k >> 1), 1); } p('#c98a5a', 12, 8, 3, 6); p('#c98a5a', 33, 8, 3, 6);
    p('#b5783c', 11, 14, 26, 16); p('#3a2a1c', 17, 12, 14, 9); p('#b5783c', 14, 30, 20, 4); p('#3a2a1c', 18, 21, 12, 12); p('#4a3828', 19, 22, 10, 3); p('#0d0b14', 20, 24, 8, 4); p('#ffffff', 21, 24, 2, 1); for (const x of [14, 30]) { p('#0d0b14', x, 18, 4, 4); p('#ffd9a0', x + 1, 19, 2, 2); p('#ffffff', x + 1, 19); p('#e0a868', x, 16, 4, 1); }
    p('#8a5a30', 11, 34, 26, 13); p('#3a2a1c', 17, 36, 14, 11); p('#e5432d', 12, 38, 24, 3); disc(p, '#ffd447', 24, 43, 3); p('#fff8e6', 23, 42, 3, 3);
    p('#e0b060', 8, 29, 32, 5); p('#f4d090', 8, 29, 32, 2); p('#c4552a', 5, 30, 38, 2); p('#e07a4a', 5, 30, 38, 1);
  },
  lens(p) {   // your own computer has a word with you
    room(p, '#2a2f38'); p('#0d0b14', 9, 2, 30, 44); p('#8d9aa0', 10, 3, 28, 42); p('#14161f', 11, 4, 26, 40); p('#3f6df0', 13, 6, 22, 3); p('#8fb0ff', 14, 7, 9, 1); disc(p, '#8d9aa0', 24, 23, 11); disc(p, '#0d0b14', 24, 23, 10); disc(p, '#4a0a10', 24, 23, 8); disc(p, '#a8161c', 24, 23, 5); disc(p, '#ff4b2e', 24, 23, 3); p('#ffe27a', 23, 22, 3, 3); p('#ffffff88', 18, 16, 4, 1); p('#ffffff88', 17, 17, 2, 2); for (let y = 37; y < 43; y += 2) for (let x = 14; x < 34; x += 2) p('#5f6b70', x, y);
  },
};
export const trail = id => sheet(48, SCENE[id]);
