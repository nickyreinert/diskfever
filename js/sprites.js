// All graphics are drawn from rectangles on 24×24 pixel sheets, no image files.
import { NEW, MAX_CHARGE, PATCH, SPEAKER, TAB, MONITOR, WORM, BUFFER, PAUSE, JOKER, MOUSE, DISK, CHIP, JOY, TAPE, FAN, BAT, SCANNER, MAGNET, TERM, LOG, CD, CODE, OLD_CODE, PIXEL, STONE, OFF, QUBIT } from './engine.js';
import { AWARDS } from './awards.js';
import { ZERODAYS, RETIRED } from './secrets.js';
import { MEMES, MEME } from './memes.js';
export const PX = 24;

export function sheet(size, draw, height = size) {
  const c = document.createElement('canvas');
  c.width = size; c.height = height;
  const g = c.getContext('2d', { willReadFrequently: true });   // stays out of the graphics memory: reading it back for url() is slow on phones
  draw((col, x, y, w = 1, h = 1) => { g.fillStyle = col; g.fillRect(x, y, w, h); }, g);
  return c;
}
const ART = {
  [DISK](p) {
    p('#142a72', 2, 2, 20, 21); p('#3f6df0', 2, 2, 19, 20); p('#7fa4ff', 2, 2, 19, 1); p('#7fa4ff', 2, 2, 1, 20);
    p('#142a72', 20, 2, 2, 2); p('#c9d3e6', 7, 2, 10, 7); p('#8b98b8', 7, 8, 10, 1); p('#142a72', 13, 3, 3, 5);
    p('#f6f1df', 5, 12, 13, 10); p('#e5432d', 5, 12, 13, 2); p('#8b98b8', 7, 16, 9, 1); p('#8b98b8', 7, 19, 6, 1);
  },
  [CHIP](p) {
    for (const k of [4, 8, 12, 16]) { p('#d9dfe2', k + 1, 1, 2, 22); p('#8d9aa0', k + 1, 21, 2, 2); p('#d9dfe2', 1, k + 1, 22, 2); p('#8d9aa0', 21, k + 1, 2, 2); }
    p('#0c4a2c', 4, 4, 17, 17); p('#1fa35a', 4, 4, 16, 16); p('#6be39a', 4, 4, 16, 1); p('#6be39a', 4, 4, 1, 16);
    p('#0f6b3b', 8, 8, 8, 8); p('#0a3d23', 9, 9, 7, 7); p('#f2c53a', 10, 10, 4, 4); p('#fff2b0', 10, 10, 2, 1); p('#c8ffdc', 6, 6);
  },
  [JOY](p) {
    p('#4d0f16', 3, 15, 19, 8); p('#c22436', 3, 14, 18, 8); p('#f0616b', 3, 14, 18, 1); p('#7d1522', 3, 20, 18, 2);
    p('#2b2433', 10, 7, 4, 9); p('#5d5169', 10, 7, 1, 9); p('#4d0f16', 7, 2, 10, 7); p('#e8394a', 8, 1, 8, 8); p('#e8394a', 7, 2, 10, 6);
    p('#ffb3b0', 9, 2, 3, 2); p('#ffd447', 5, 16, 4, 3); p('#fff2b0', 5, 16, 4, 1); p('#2b2433', 7, 13, 10, 2);
  },
  [TAPE](p) {
    p('#4b1654', 1, 5, 22, 16); p('#b04ac4', 1, 4, 21, 16); p('#e79bf2', 1, 4, 21, 1); p('#e79bf2', 1, 4, 1, 16);
    p('#fbeedd', 4, 6, 15, 9); p('#f08a2c', 4, 6, 15, 2); p('#3a1242', 5, 9, 13, 5);
    for (const k of [6, 13]) { p('#fbeedd', k, 9, 4, 5); p('#3a1242', k + 1, 10, 2, 3); p('#fbeedd', k + 1, 11, 1, 1); }
    p('#7a2c8a', 6, 16, 11, 4); p('#3a1242', 8, 18); p('#3a1242', 14, 18);
  },
  [FAN](p, g) {
    p('#0b4d5c', 2, 2, 21, 21); p('#17363f', 2, 2, 20, 20); p('#5bd8e8', 2, 2, 20, 1); p('#5bd8e8', 2, 2, 1, 20);
    g.fillStyle = '#0c2228'; g.beginPath(); g.arc(12, 12, 9, 0, 7); g.fill();
    p('#8df1fb', 10, 3, 5, 7); p('#36b9cd', 13, 4, 3, 6); p('#8df1fb', 14, 11, 7, 5); p('#36b9cd', 14, 14, 6, 3);
    p('#8df1fb', 9, 14, 5, 7); p('#36b9cd', 8, 14, 3, 6); p('#8df1fb', 3, 8, 7, 5); p('#36b9cd', 4, 7, 6, 3);
    p('#f6f1df', 9, 9, 6, 6); p('#36b9cd', 11, 11, 2, 2); for (const [a, b] of [[3, 3], [20, 3], [3, 20], [20, 20]]) p('#c9f6fb', a, b);
  },
  [BAT](p) {
    p('#7a4a05', 5, 4, 15, 19); p('#8d9aa0', 9, 1, 6, 3); p('#e6ecee', 9, 1, 6, 1); p('#ffc928', 5, 4, 14, 18);
    p('#fff0a3', 6, 4, 2, 18); p('#d9940f', 16, 4, 3, 18); p('#3b2a22', 5, 4, 14, 4); p('#6a5145', 6, 4, 2, 4);
    p('#3b2a22', 12, 9, 3, 4); p('#3b2a22', 10, 12, 4, 2); p('#3b2a22', 9, 13, 7, 2); p('#3b2a22', 10, 15, 3, 4); p('#3b2a22', 9, 18, 2, 2);
  },
  [PATCH](p) {   // network plug with gold pins on a red cable
    p('#5f5646', 5, 1, 16, 16); p('#f6f1df', 4, 0, 16, 16); p('#ffffff', 4, 0, 16, 1); p('#ffffff', 4, 0, 1, 16); p('#c9bfa2', 4, 14, 16, 2);
    p('#2b2433', 6, 2, 12, 6); for (let k = 0; k < 4; k++) p('#ffc928', 7 + k * 3, 2, 2, 5); p('#c9bfa2', 9, 10, 6, 6); p('#8f8367', 9, 10, 6, 1);
    p('#7d1522', 8, 16, 9, 8); p('#e5432d', 8, 16, 8, 8); p('#ff9b98', 9, 16, 2, 8); for (const y of [18, 21]) p('#7d1522', 8, y, 8, 1);
  },
  [TAB](p) {   // key cap that says ESC
    p('#7a3a12', 1, 2, 23, 21); p('#f08a2c', 0, 1, 23, 21); p('#ffc98a', 0, 1, 23, 1); p('#ffc98a', 0, 1, 1, 21); p('#c8611a', 0, 18, 23, 4);
    p('#ffdcb0', 3, 3, 17, 14); p('#fff2df', 3, 3, 17, 1); for (const [x, y, w, h] of [[4, 6, 2, 8], [6, 6, 2, 2], [6, 9, 1, 2], [6, 12, 2, 2], [9, 6, 5, 2], [9, 8, 2, 1], [9, 9, 5, 2], [12, 11, 2, 1], [9, 12, 5, 2], [15, 6, 2, 8], [17, 6, 2, 2], [17, 12, 2, 2]]) p('#4a1f08', x, y, w, h);
  },
  [WORM](p) {   // worm on its way, back arched
    const body = [[0, 16], [2, 13], [4, 10], [7, 8], [10, 10], [12, 13]];
    for (const [x, y] of body) p('#6d2210', x, y, 8, 8);
    body.forEach(([x, y], k) => p(k % 2 ? '#ffb08c' : '#f0643c', x + 1, y + 1, 6, 6));
    p('#6d2210', 13, 9, 11, 14); p('#6d2210', 12, 10, 12, 12); p('#ff8a5c', 14, 10, 9, 12); p('#ff8a5c', 13, 11, 10, 10); p('#ffd0bc', 14, 10, 8, 1);
    for (const x of [14, 19]) { p('#fff8e6', x, 12, 4, 5); p('#1d1428', x + 2, 13, 2, 3); } p('#6d2210', 15, 19, 6, 1); p('#6d2210', 20, 18, 1, 1); p('#6d2210', 14, 5, 1, 5); p('#6d2210', 20, 5, 1, 5); p('#ffd447', 13, 4, 3, 2); p('#ffd447', 19, 4, 3, 2);
  },
  [SPEAKER](p, g) {   // loudspeaker, quiet until it has been matched once
    p('#1f2740', 2, 1, 21, 23); p('#6f86c8', 1, 0, 21, 23); p('#b4c4f4', 1, 0, 21, 1); p('#b4c4f4', 1, 0, 1, 23); p('#46589a', 1, 21, 21, 2);
    const ring = (c, y, r) => { g.fillStyle = c; g.beginPath(); g.arc(11.5, y, r, 0, 7); g.fill(); };
    ring('#1d1428', 15, 7); ring('#46589a', 15, 5.5); ring('#1d1428', 15, 4); ring('#b4c4f4', 15, 1.8); ring('#1d1428', 4.5, 3); ring('#b4c4f4', 4.5, 1.4);
  },
  [JOKER](p) {   // the star of *.*, bare metal
    for (const [c, d] of [['#2b2433', 1], ['#b9c6cc', 0]]) { p(c, 10 + d, d, 4, 22); for (let k = 0; k < 10; k++) for (const x of [2 + k * 2, 20 - k * 2]) p(c, x - 1 + d, 5 + k + d, 4, 4); }
    for (let k = 0; k < 5; k++) { p('#f4f7f8', 1 + k * 2, 5 + k, 3, 1); p('#f4f7f8', 19 - k * 2, 5 + k, 3, 1); } p('#f4f7f8', 10, 0, 1, 9); p('#6d7c84', 13, 14, 1, 8); p('#ffd447', 9, 8, 6, 6); p('#fff2b0', 9, 8, 6, 1);
  },
  [PAUSE](p) {   // dark key cap, two lit bars
    p('#17202b', 1, 2, 23, 22); p('#4a5f7a', 0, 1, 23, 21); p('#a9c3e0', 0, 1, 23, 1); p('#a9c3e0', 0, 1, 1, 21); p('#2b3b50', 0, 18, 23, 4);
    p('#1c2b06', 3, 3, 17, 14); for (const x of [6, 13]) { p('#c5f04a', x, 5, 4, 10); p('#efffb0', x, 5, 4, 1); }
  },
  [MOUSE](p) {   // ball mouse from above, the cord leaves at the top
    p('#8d9aa0', 11, 0, 2, 3); p('#8d9aa0', 13, 0, 5, 2);
    for (const [c, d] of [['#7a2f52', 1], ['#ffd6e7', 0]]) { p(c, 6 + d, 4 + d, 12, 19 - d); p(c, 5 + d, 6 + d, 14, 14); p(c, 8 + d, 3 + d, 8, 20 - d * 2); }
    p('#e79ab8', 6, 20, 12, 1); p('#e79ab8', 8, 21, 8, 1); p('#a8486f', 5, 11, 14, 1); p('#a8486f', 11, 3, 2, 8); p('#ffffff', 8, 4, 2, 5); p('#d43a7c', 14, 5, 3, 5);
  },
  [BUFFER](p) {   // graphics memory with a picture in it, three lamps show how full it is
    p('#24124a', 2, 1, 22, 23); p('#8b5cf0', 1, 0, 22, 23); p('#d0baff', 1, 0, 22, 1); p('#d0baff', 1, 0, 1, 23); p('#5a34ad', 1, 21, 22, 2);
    p('#1d1033', 3, 2, 18, 13); p('#4b2f8a', 4, 3, 16, 11); p('#ff9cc4', 13, 4, 4, 4); for (let k = 0; k < 6; k++) p('#b98cff', 4 + k, 13 - k, 11 - k * 2 + 1, 1); for (let k = 0; k < 4; k++) p('#e6d8ff', 12 + k, 13 - k, 8 - k * 2, 1);
    for (let k = 0; k < MAX_CHARGE; k++) p('#17202b', 4 + k * 6, 17, 4, 4);
  },
  [MONITOR](p) {   // tube monitor on its foot, ready for our message
    p('#4b4336', 1, 1, 23, 18); p('#e0d5ba', 0, 0, 23, 18); p('#fff8e6', 0, 0, 23, 1); p('#fff8e6', 0, 0, 1, 18); p('#8f8367', 0, 16, 23, 2);
    p('#0c2b1c', 2, 2, 19, 13); p('#12603a', 3, 3, 17, 11); p('#7deba8', 5, 5, 9, 2); p('#7deba8', 5, 8, 12, 2); p('#7deba8', 5, 11, 4, 2); p('#d8ffe8', 10, 11, 3, 2); p('#8f8367', 8, 18, 7, 2); p('#4b4336', 5, 20, 14, 3); p('#d8cba6', 5, 20, 13, 2);
  },
  [SCANNER](p) {   // virus scanner: a shield with one big eye
    const shield = (c, d) => { for (let y = 0; y < 23 - d * 2; y++) { const half = y < 12 - d ? 10 - d : Math.max(1, 10 - d - Math.round((y - 12 + d) * 0.85)); p(c, 12 - half, y + d, half * 2, 1); } };
    shield('#35590a', 0); shield('#a4e02e', 1); p('#dcff7a', 3, 1, 18, 1); p('#dcff7a', 3, 1, 1, 11); p('#7fbf1f', 12, 3, 8, 8);
    p('#1c2b06', 5, 6, 14, 8); p('#1c2b06', 7, 5, 10, 10); p('#fff8e6', 6, 7, 12, 6); p('#fff8e6', 8, 6, 8, 8); p('#e5432d', 9, 7, 6, 6); p('#1c2b06', 11, 8, 3, 4); p('#ffffff', 10, 8, 2, 2);
  },
  [MAGNET](p, g) {
    g.lineWidth = 6; g.strokeStyle = '#6d0f1c'; g.beginPath(); g.arc(12.5, 13, 7, Math.PI, 0, true); g.stroke();
    g.strokeStyle = '#e8394a'; g.beginPath(); g.arc(12, 12, 7, Math.PI, 0, true); g.stroke();
    p('#e8394a', 2, 6, 6, 7); p('#e8394a', 16, 6, 6, 7); p('#ff9b98', 2, 6, 1, 8); p('#ff9b98', 16, 6, 1, 7);
    p('#f4f7f8', 2, 1, 6, 6); p('#f4f7f8', 16, 1, 6, 6); p('#9fb0b8', 7, 1, 1, 6); p('#9fb0b8', 21, 1, 1, 6);
  },
  [TERM](p) {   // metal plug with a red cap
    p('#2b2433', 0, 9, 24, 8); p('#5d5169', 0, 9, 24, 2); p('#17363f', 4, 3, 17, 20); p('#8d9aa0', 4, 3, 16, 18); p('#e6ecee', 4, 3, 16, 3);
    p('#4b5a60', 4, 18, 16, 3); for (const k of [6, 10, 14]) p('#b9c6cc', k, 7, 2, 11);
    p('#7d1522', 7, 7, 11, 11); p('#e8394a', 7, 7, 10, 10); p('#ffb3b0', 7, 7, 10, 2); p('#fff8e6', 11, 10, 2, 5);
  },
  [LOG](p) {   // sheet with a bent corner and a red record light
    p('#5f5646', 4, 1, 18, 23); p('#f6f1df', 3, 0, 18, 23); p('#ffffff', 3, 0, 12, 1); p('#c9bfa2', 3, 21, 18, 2); p('#8f8367', 15, 0, 6, 6); for (let k = 0; k < 6; k++) p('#1d1428', 16 + k, 0, 5 - k, k + 1 > 5 ? 0 : 1); p('#d8cfb4', 15, 1, 5, 5);
    for (const [y, w] of [[4, 8], [7, 9], [10, 13], [19, 6]]) p('#8f8367', 5, y, w, 1); p('#b8402a', 8, 12, 9, 7); p('#e5432d', 8, 12, 8, 6); p('#ff9b98', 9, 13, 3, 1);
  },
  [CD](p, g) {
    const disc = (c, r, a = 0, b = 6.3) => { g.fillStyle = c; g.beginPath(); g.moveTo(12, 12); g.arc(12, 12, r, a, b); g.fill(); };
    disc('#4a5560', 11.5); disc('#c9d3d8', 10.5); ['#8df1fb', '#e79bf2', '#fff0a3'].forEach((c, k) => { disc(c, 10.5, k * 0.35 - 0.9, k * 0.35 - 0.5); disc(c, 10.5, k * 0.35 + 2.24, k * 0.35 + 2.64); });
    disc('#f4f7f8', 4.5); disc('#1d1428', 2);
  },
  [CODE](p) {   // a piece of black screen with </> on it
    p('#4a5560', 1, 2, 22, 21); p('#c9d3d8', 1, 2, 21, 20); p('#ffffff', 1, 2, 21, 1); p('#0a1a12', 3, 4, 17, 16);
    for (let k = 0; k < 4; k++) { p('#c5f04a', 7 - k, 8 + k, 2, 1); p('#c5f04a', 4 + k, 12 + k, 2, 1); p('#c5f04a', 14 + k, 8 + k, 2, 1); p('#c5f04a', 17 - k, 12 + k, 2, 1); }
    for (let k = 0; k < 5; k++) p('#fff8e6', 13 - k, 7 + k * 2, 1, 2);
  },
  [QUBIT](p) {   // a quantum computer: the golden chandelier in its cooler
    p('#c792ff', 0, 0, 24, 24); p('#2b1650', 1, 1, 22, 22);
    for (const [x, y, w] of [[4, 3, 16], [6, 9, 12], [8, 14, 8]]) { p('#ffd447', x, y, w, 2); p('#a8842a', x, y + 2, w, 1); }
    for (const [x, y, h] of [[6, 6, 3], [11, 6, 3], [16, 6, 3], [8, 12, 2], [15, 12, 2], [10, 17, 2], [13, 17, 2]]) p('#e0a13a', x, y, 2, h);
    p('#8df1fb', 9, 19, 6, 3); p('#fff8e6', 11, 20, 2, 1);
  },
  [STONE](p) {   // the same bolted block as in Defrag
    p('#4b4336', 0, 0, 24, 24); p('#8f8367', 0, 0, 23, 23); p('#cbbf9f', 0, 0, 23, 1);
    for (const [a, b] of [[3, 3], [17, 3], [3, 17], [17, 17]]) { p('#4b4336', a, b, 3, 3); p('#efe5c9', a, b); }
    for (let k = 0; k < 3; k++) p('#6d624c', 7, 8 + k * 4, 10, 2);
  },
  [OFF](p) {   // power switch: cream plate, dark sign
    p('#8f8367', 2, 2, 21, 21); p('#efe5c9', 2, 2, 20, 20); p('#fff8e6', 2, 2, 20, 1); p('#fff8e6', 2, 2, 1, 20);
    for (const [x, y, w, h] of [[7, 7, 3, 2], [14, 7, 3, 2], [5, 9, 3, 7], [16, 9, 3, 7], [7, 15, 3, 3], [14, 15, 3, 3], [9, 17, 6, 2]]) p('#2b2433', x, y, w, h);
    p('#2b2433', 11, 4, 2, 9);
  },
};

ART[OLD_CODE] = ART[CODE];
ART[PIXEL] = p => { p('#0a3d24', 0, 0, 24, 24); p('#1fa35a', 1, 1, 22, 22); p('#6bffb0', 3, 3, 18, 18); p('#d6ffe8', 5, 5, 14, 14); p('#6bffb0', 8, 8, 11, 11); };   // one dot of an old green screen. Only on boards from before the 0days
export const coin = sheet(PX, (p, g) => {   // what the code mines
  for (const [c, r] of [['#7a4a10', 11.5], ['#ffc928', 10.5], ['#d99a1c', 8.5], ['#ffd447', 7.5]]) { g.fillStyle = c; g.beginPath(); g.arc(12, 12, r, 0, 7); g.fill(); }
  for (const [x, y, w, h] of [[10, 5, 1, 14], [13, 5, 1, 14], [8, 7, 7, 2], [8, 11, 7, 2], [8, 15, 7, 2], [9, 7, 2, 10], [15, 8, 2, 3], [15, 13, 2, 3]]) p('#7a4a10', x, y, w, h);
});
export const tiles = Object.fromEntries(Object.entries(ART).map(([k, draw]) => [k, sheet(PX, draw)]));
// Tiles that show a state: a loud speaker, and frame buffers with one to three lamps on.
export const warm = sheet(PX, (p, g) => { g.drawImage(tiles[SPEAKER], 0, 0); for (const [x, w] of [[4, 2], [18, 2]]) { p('#ffd447', x, 9, w, 12); p('#fff2b0', x, 9, 1, 12); } p('#ffd447', 7, 13, 9, 4); p('#ff6b75', 9, 11, 5, 8); p('#ffffff', 10, 13, 3, 3); p('#ffd447', 9, 3, 5, 3); });
export const charged = Array.from({ length: MAX_CHARGE + 1 }, (_, n) => sheet(PX, (p, g) => { g.drawImage(tiles[BUFFER], 0, 0); for (let k = 0; k < n; k++) { p('#ffc928', 4 + k * 6, 17, 4, 4); p('#fff2b0', 4 + k * 6, 17, 4, 1); } }));
export const face = c => c.full ? warm : c.t === BUFFER ? charged[c.n || 0] : tiles[c.t];
export const COLOUR = { [QUBIT]: '#c792ff', [DISK]: '#7fa4ff', [CHIP]: '#6be39a', [JOY]: '#ff6b75', [TAPE]: '#e79bf2', [FAN]: '#8df1fb', [BAT]: '#ffd447', [PATCH]: '#f6f1df', [TAB]: '#ffb04a', [WORM]: '#ff9a78', [SPEAKER]: '#b4c4f4', [JOKER]: '#b9c6cc', [PAUSE]: '#c5f04a', [MOUSE]: '#ff9cc4', [BUFFER]: '#b98cff', [MONITOR]: '#7deba8', [SCANNER]: '#a4e02e', [MAGNET]: '#ff9b98', [TERM]: '#e6ecee', [LOG]: '#f6f1df', [CODE]: '#c5f04a', [OLD_CODE]: '#c5f04a', [PIXEL]: '#6bffb0', [CD]: '#e79bf2', [OFF]: '#efe5c9', lock: '#f6f1df' };
export const NAME = { [DISK]: 'Floppies', [CHIP]: 'Chips', [JOY]: 'Joysticks', [TAPE]: 'Tapes', [FAN]: 'Fans', [BAT]: 'Batteries', [PATCH]: 'Patch cables', [TAB]: 'Esc keys', [WORM]: 'Worms', [SPEAKER]: 'Speakers', [JOKER]: 'Wildcards', [PAUSE]: 'Pause keys', [MOUSE]: 'Mice', [BUFFER]: 'Frame buffers', [MONITOR]: 'Monitors', [CODE]: 'Code tiles', [OFF]: 'Off switches' };

// Tiles the player cannot move are drawn in grey.
export const grey = Object.fromEntries(Object.keys(ART).map(t => [t, sheet(PX, (p, g) => {
  g.drawImage(tiles[t], 0, 0);
  const pixels = g.getImageData(0, 0, PX, PX), d = pixels.data;
  for (let i = 0; i < d.length; i += 4) d[i] = d[i + 1] = d[i + 2] = 22 + (d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11) * 0.6;
  g.putImageData(pixels, 0, 0);
})]));
// Locked tiles get a small padlock, a double lock has two. No colour, no frame: they stay in the background.
export const locked = Object.fromEntries([DISK, CHIP, JOY, TAPE, FAN, BAT, TERM, ...Object.values(NEW)].map(t => [t, [1, 2].map(n => sheet(PX, (p, g) => {
  g.drawImage(grey[t], 0, 0);
  for (const x of n > 1 ? [5, 14] : [14]) { p('#1d1428', x, 13, 9, 11); p('#c9d0d4', x + 2, 14, 5, 1); p('#c9d0d4', x + 2, 14, 1, 4); p('#c9d0d4', x + 6, 14, 1, 4); p('#f4f7f8', x + 1, 17, 7, 6); p('#1d1428', x + 4, 19, 1, 2); }
}))]));
export const headArt = sheet(PX, (p, g) => { g.drawImage(tiles[CHIP], 0, 0); p('#fff8e6', 0, 7, 24, 2); p('#fff8e6', 0, 14, 24, 2); });   // tile with a read head, for the rules
export const boltArt = sheet(PX, (p, g) => { g.drawImage(tiles[CHIP], 0, 0); p('#1d1428', 7, 6, 11, 13); p('#ffd447', 12, 7, 3, 4); p('#ffd447', 9, 11, 7, 2); p('#ffd447', 10, 13, 3, 5); });   // tile with a short circuit
export const tiltArt = sheet(PX, p => { for (const x of [3, 9, 15]) for (let k = 0; k < 7; k++) p(x > 9 ? '#fff8e6' : '#8f7aa8', x + k, 5 + k, 1, 14 - k * 2); });   // tiles slide sideways
export const sector = [1, 2].map(n => sheet(26, p => {   // firewall: bricks, two layers have a bright edge
  p(n === 2 ? '#c07a3a' : '#8a3a2c', 0, 0, 26, 26); p('#431219', 1, 1, 24, 24);
  for (let y = 0; y < 4; y++) for (let x = -1; x < 3; x++) { const l = Math.max(1, x * 12 + (y % 2 ? 7 : 1)), r = Math.min(25, x * 12 + (y % 2 ? 18 : 12)); if (r > l) { p('#7a2a28', l, 1 + y * 6, r - l, 5); p('#98403a', l, 1 + y * 6, r - l, 1); } }
}));
// Warning window: a frame over four tiles with a title bar. Only the cross has a colour.
export const popup = sheet(52, p => {
  p('rgba(29,20,40,.35)', 1, 1, 50, 50); p('#5b6672', 0, 0, 52, 1); p('#5b6672', 0, 0, 1, 52); p('#2a333b', 51, 0, 1, 52); p('#2a333b', 0, 51, 52, 1);
  p('#5b6672', 1, 1, 50, 9); p('#9fb0b8', 1, 1, 50, 1);
  for (const [x, w] of [[4, 5], [11, 9], [22, 4]]) p('#c9d3d8', x, 5, w, 2);
  p('#b8402a', 42, 2, 8, 7); for (let k = 0; k < 4; k++) { p('#fff8e6', 44 + k, 4 + k); p('#fff8e6', 47 - k, 4 + k); }
});
// Pictures for the rules: a sheet printed on both sides, a bent row of vents.
export const rules = {
  dark: sheet(PX, p => { p('#1d1428', 1, 1, 22, 22); p('#0d0a18', 2, 2, 20, 20); for (const [r, c] of [[7, '#5a4a20'], [5, '#a8842a'], [3, '#ffd447']]) p(c, 12 - r, 12 - r, r * 2, r * 2); p('#fff8e6', 11, 11, 3, 3); }),
  bay: sheet(PX, p => { p('#1d1428', 1, 2, 18, 20); p('#4a5560', 2, 3, 16, 18); for (const y of [4, 16]) p('#1d1428', 3, y, 14, 4); p('#1d1428', 5, 9, 19, 6); p('#8d9aa0', 6, 10, 17, 4); p('#6be39a', 19, 11, 2, 2); }),
  isdn: sheet(PX, p => { for (const [x, y, c] of [[9, 1, '#c9bfa2'], [2, 5, '#f6f1df']]) { p('#1d1428', x, y, 14, 18); p(c, x + 1, y + 1, 12, 16); for (let k = 0; k < 4; k++) p('#5d5169', x + 3, y + 4 + k * 3, k % 2 ? 6 : 8, 1); } }),
  pipe: sheet(PX, p => { p('#36b9cd', 0, 4, 17, 9); p('#36b9cd', 8, 4, 9, 20); p('#17363f', 0, 6, 15, 5); p('#17363f', 10, 6, 5, 18); for (const [x, y] of [[2, 8], [7, 8], [12, 12], [12, 18]]) p('#c9f6fb', x, y, 2, 2); }),
};
// Icons of the mini-games: file parts, closed sector, warning label, two linked cards, back of a card.
export const minis = {
  defrag: sheet(PX, p => { [['#3f6df0', '#8fb0ff', 1, 3], ['#3f6df0', '#8fb0ff', 9, 3], ['#f08a2c', '#ffc98a', 1, 13], ['#1fa35a', '#7deba8', 16, 13]].forEach(([c, l, x, y]) => { p('#1d1428', x, y, 8, 9); p(c, x, y, 7, 8); p(l, x, y, 7, 1); }); p('#8d9aa0', 17, 6, 6, 2); }),
  plate: sheet(PX, p => { p('#0b3a38', 1, 1, 22, 22); p('#1f7f73', 2, 2, 20, 19); p('#4cb8a6', 2, 2, 20, 1); p('#4cb8a6', 2, 2, 1, 19); p('#196a60', 5, 9, 14, 1); p('#196a60', 5, 14, 14, 1); }),
  scan: sheet(PX, p => { for (let k = 0; k < 10; k++) p('#7a4a05', 11 - k, 2 + k * 2, k * 2 + 2, 2); for (let k = 1; k < 9; k++) p('#ffd447', 12 - k, 2 + k * 2, k * 2, 2); p('#1d1428', 11, 8, 2, 6); p('#1d1428', 11, 16, 2, 2); }),
  chain: sheet(PX, p => { p('#8d9aa0', 0, 11, 24, 3); for (const [x, y, c] of [[2, 2, '#6be39a'], [11, 5, '#7fa4ff']]) { p('#1d1428', x, y, 12, 17); p('#fbf3dc', x + 1, y + 1, 10, 15); p(c, x + 1, y + 1, 10, 5); p(c, x + 4, y + 9, 4, 4); } }),
  bonus: sheet(PX, p => { p('#1d1428', 2, 3, 20, 18); p('#1fa35a', 3, 4, 18, 16); for (const [a, b, w, h] of [[6, 14, 3, 6], [6, 12, 11, 3], [14, 4, 3, 11]]) p('#ffd447', a, b, w, h); for (const [a, b] of [[5, 6], [18, 17]]) p('#fbf3dc', a, b, 2, 2); }),
  spare: sheet(PX, p => { p('#1d1428', 4, 2, 16, 21); p('#d8361f', 5, 3, 14, 19); for (const [a, b, w, h] of [[8, 6, 8, 2], [8, 6, 2, 12], [8, 16, 6, 2], [12, 9, 2, 9]]) p('#ffd9a8', a, b, w, h); }),
};
export const tools = {
  pick: sheet(PX, p => { for (let k = 0; k < 9; k++) { p('#e6ecee', 4 + k, 3 + k * 2, 3, 3); p('#8d9aa0', 17 - k, 3 + k * 2, 3, 3); } p('#e5432d', 3, 1, 6, 4); p('#e5432d', 15, 1, 6, 4); }),
  solder: sheet(PX, p => { for (let k = 0; k < 9; k++) p(k < 4 ? '#e8394a' : '#8d9aa0', 18 - k * 1.5 | 0, 2 + k * 1.5 | 0, 5, 4); p('#ffd447', 4, 15, 3, 3); p('#fff2b0', 2, 18, 3, 3); p('#f08a2c', 7, 19, 2, 2); p('#f08a2c', 1, 14, 2, 2); }),
  spray: sheet(PX, p => { p('#2a7f96', 9, 8, 11, 15); p('#5bd8e8', 9, 8, 9, 15); p('#c9f6fb', 10, 8, 2, 15); p('#f6f1df', 9, 13, 10, 5); p('#36b9cd', 12, 14, 3, 3); p('#c9d3e6', 11, 4, 6, 4); p('#e5432d', 12, 2, 4, 3); for (const [a, b] of [[6, 3], [3, 1], [3, 5], [0, 3], [1, 7]]) p('#c9f6fb', a, b, 2, 2); }),
};
tools.rewind = sheet(PX, p => {   // tape drive seen from above: lid with two reels, and one big key
  p('#1d1428', 1, 1, 22, 22); p('#d9ceb0', 2, 2, 20, 20); p('#fff8e6', 2, 2, 20, 1); p('#8f8367', 2, 21, 20, 1); p('#1d1428', 4, 4, 16, 7);
  for (const x of [6, 14]) { p('#8d9aa0', x, 5, 4, 5); p('#1d1428', x + 1, 7, 2, 1); }
  p('#d8361f', 4, 13, 16, 7); for (const x of [6, 12]) for (let k = 0; k < 4; k++) p('#fff8e6', x + k, 16 - k, 1, 1 + k * 2);
});
// Programs of the AGI: a blast that grows, a broom, a wrench that leaves a short circuit.
export const programs = {
  chain: sheet(PX, p => { for (const [x, y, r] of [[3, 19, 2], [8, 15, 3], [16, 8, 6]]) for (const [c, q] of [['#e5432d', r + 1], ['#ffb04a', r - 1], ['#fff2b0', r - 3]]) if (q > 0) { p(c, x - q, y - q + 1, q * 2, q * 2 - 2); p(c, x - q + 1, y - q, q * 2 - 2, q * 2); } }),
  clean: sheet(PX, p => { for (let k = 0; k < 11; k++) p('#c8702f', 20 - k, 1 + k, 3, 2); p('#e5432d', 7, 11, 6, 3); for (let k = 0; k < 7; k++) { p('#7a4a05', 5 - k * 0.6 | 0, 14 + k, 11, 1); p('#ffd447', 6 - k * 0.6 | 0, 14 + k, 9, 1); } for (const x of [5, 8, 11]) p('#a87828', x, 16, 1, 5); for (const [x, y] of [[17, 17], [20, 14], [19, 20]]) p('#c9f6fb', x, y, 2, 2); }),
  build: sheet(PX, p => { p('#1d1428', 9, 9, 14, 14); p('#ffd447', 10, 10, 12, 12); p('#1d1428', 12, 12, 8, 8); p('#ffd447', 16, 13, 2, 2); p('#ffd447', 14, 15, 4, 1); p('#ffd447', 14, 16, 2, 3); for (let k = 0; k < 9; k++) p('#e6ecee', 3 + k, 3 + k, 4, 3); p('#e6ecee', 0, 1, 3, 5); p('#e6ecee', 2, 0, 5, 3); p('#8d9aa0', 6, 8, 5, 1); }),
};
export const zip = sheet(PX, p => {   // the zip bomb as a counter: the arrow that runs round on its tile
  for (const [x, y, w, h] of [[6, 3, 13, 3], [17, 5, 3, 14], [6, 17, 13, 3], [4, 11, 3, 7]]) p('#8df1fb', x, y, w, h); p('#ffd447', 17, 5, 3, 6); p('#8df1fb', 1, 11, 9, 1); p('#8df1fb', 2, 10, 7, 1); p('#8df1fb', 3, 9, 5, 1); p('#8df1fb', 4, 8, 3, 1); p('#8df1fb', 5, 7); p('#fff8e6', 6, 3, 13, 1);
});
export const swaps = sheet(PX, p => {   // two arrows, one each way
  for (const [c, d] of [['#8f7aa8', 1], ['#fff8e6', 0]]) { p(c, 3 + d, 7 + d, 13, 3); p(c, 8 + d, 15 + d, 13, 3); for (let k = 0; k < 5; k++) { p(c, 16 + k + d, 4 + k + d, 1, 9 - k * 2); p(c, 7 - k + d, 12 + k + d, 1, 9 - k * 2); } }
});

// Buttons that are always there: cards, map, menu.
export const icons = {
  map: sheet(PX, p => { p('#2a1f1a', 5, 5, 3, 14); p('#2a1f1a', 5, 10, 14, 3); p('#2a1f1a', 16, 5, 3, 8); for (const [x, y, c] of [[2, 1, '#3f6df0'], [13, 1, '#d8361f'], [2, 15, '#1b7065']]) { p('#2a1f1a', x, y, 9, 8); p(c, x + 1, y + 1, 7, 6); } }),
  menu: sheet(PX, p => { for (const y of [4, 10, 16]) { p('#fff8e6', 3, y, 18, 4); p('#b9adc8', 3, y + 3, 18, 1); } }),
};
// More buttons in the same look, for the menu and the music player.
export const signs = {
  cards: sheet(PX, p => { for (const [x, y] of [[7, 2], [2, 7]]) { p('#07301f', x, y, 15, 14); p('#1a8a60', x + 1, y + 1, 13, 10); p('#6be39a', x + 1, y + 1, 13, 1); for (let k = 0; k < 5; k++) p('#ffd447', x + 2 + k * 2, y + 11, 1, 3); } p('#07301f', 6, 11, 5, 4); }),
  world: sheet(PX, p => { for (const [x, y, w, h] of [[7, 1, 10, 22], [4, 3, 16, 18], [2, 6, 20, 12]]) p('#2a1f1a', x, y, w, h); for (const [x, y, w, h] of [[8, 2, 8, 20], [5, 4, 14, 16], [3, 7, 18, 10]]) p('#23489a', x, y, w, h); for (const [x, y, w, h] of [[6, 4, 6, 5], [5, 7, 4, 3], [9, 11, 4, 7], [10, 17, 2, 3], [14, 5, 5, 6], [15, 11, 4, 5]]) p('#6be39a', x, y, w, h); }),
  office: sheet(PX, p => { p('#2a1f1a', 2, 1, 9, 9); p('#8df1fb', 3, 2, 7, 7); p('#2a1f1a', 6, 2, 1, 7); p('#2a1f1a', 12, 4, 10, 9); p('#3f6df0', 13, 5, 8, 6); p('#8fb0ff', 13, 5, 8, 1); p('#2a1f1a', 15, 13, 4, 2); p('#2a1f1a', 1, 15, 22, 3); p('#b06a35', 2, 15, 20, 2); for (const x of [2, 19]) p('#2a1f1a', x, 18, 3, 5); p('#2a1f1a', 12, 18, 7, 3); p('#b06a35', 13, 18, 5, 2); }),   // a window, a desk and a PC
  explain: sheet(PX, p => { p('#2a1f1a', 3, 1, 18, 22); p('#fff8e6', 4, 2, 16, 20); for (const [y, c] of [[4, '#d8361f'], [10, '#3f6df0'], [16, '#1b7065']]) { p(c, 6, y, 4, 4); p('#6d624c', 12, y + 1, 6, 2); } }),
  restart: sheet(PX, p => { for (const [x, y, w, h] of [[6, 4, 9, 3], [3, 7, 3, 10], [6, 17, 11, 3], [17, 11, 3, 6]]) p('#2a1f1a', x, y, w, h); for (let k = 0; k < 5; k++) p('#d8361f', 14 + k, 1 + k, 1, 9 - k * 2); }),
  stats: sheet(PX, p => { for (const [x, y, w] of [[1, 12, 8], [8, 2, 8], [15, 7, 7]]) p('#2a1f1a', x, y, w, 23 - y); p('#2a1f1a', 1, 21, 22, 2); p('#3f6df0', 2, 13, 5, 8); p('#d8361f', 9, 3, 5, 18); p('#1b7065', 16, 8, 5, 13); }),
  help: sheet(PX, p => { p('#2a1f1a', 2, 2, 20, 20); p('#fff8e6', 3, 3, 18, 18); for (const [x, y, w, h] of [[8, 5, 8, 3], [7, 6, 3, 3], [13, 8, 3, 4], [10, 10, 3, 5], [13, 10, 2, 3], [10, 17, 3, 3]]) p('#d8361f', x, y, w, h); }),
  settings: sheet(PX, p => { for (const y of [5, 11, 17]) p('#2a1f1a', 2, y, 20, 3); for (const [x, y, c] of [[5, 2, '#d8361f'], [13, 8, '#3f6df0'], [7, 14, '#1b7065']]) { p('#2a1f1a', x, y, 6, 8); p(c, x + 1, y + 1, 4, 6); } }),
  modes: sheet(PX, p => { p('#2a1f1a', 3, 6, 18, 12); p('#2a1f1a', 1, 9, 22, 11); p('#8b98b8', 4, 7, 16, 10); p('#8b98b8', 2, 10, 20, 7); p('#8b98b8', 2, 17, 5, 2); p('#8b98b8', 17, 17, 5, 2); p('#2a1f1a', 6, 9, 2, 6); p('#2a1f1a', 4, 11, 6, 2); p('#d8361f', 17, 9, 3, 3); p('#3f6df0', 14, 12, 3, 3); }),   // a gamepad
  dice: sheet(PX, p => { p('#2a1f1a', 2, 2, 20, 20); p('#d8361f', 3, 3, 18, 18); p('#ff8a70', 3, 3, 18, 1); for (const [x, y] of [[6, 6], [15, 6], [10, 10], [6, 15], [15, 15]]) p('#fff8e6', x, y, 4, 4); }),
  // for the upper row, on a dark ground
  ask: sheet(PX, p => { for (const [x, y, w, h] of [[7, 3, 10, 3], [5, 5, 4, 4], [15, 5, 4, 6], [15, 10, 2, 4], [12, 10, 3, 4], [10, 12, 4, 4], [10, 18, 4, 4]]) p('#fff8e6', x, y, w, h); }),
  share: sheet(PX, p => { for (const [x, y, w, h] of [[9, 9, 3, 2], [11, 6, 4, 3], [9, 14, 3, 3], [11, 16, 4, 3]]) p('#fff8e6', x, y, w, h); for (const [x, y, c] of [[14, 1, '#d8361f'], [2, 8, '#3f6df0'], [14, 15, '#1b7065']]) { p('#fff8e6', x, y, 8, 8); p(c, x + 1, y + 1, 6, 6); } }),
  on: sheet(PX, p => { p('#2a1f1a', 8, 3, 12, 4); p('#2a1f1a', 8, 3, 3, 15); p('#2a1f1a', 17, 3, 3, 13); p('#2a1f1a', 3, 15, 8, 6); p('#2a1f1a', 12, 13, 8, 6); }),
  off: sheet(PX, p => { p('#8f8367', 8, 3, 12, 4); p('#8f8367', 8, 3, 3, 15); p('#8f8367', 17, 3, 3, 13); p('#8f8367', 3, 15, 8, 6); p('#8f8367', 12, 13, 8, 6); for (let k = 0; k < 19; k++) p('#d8361f', 2 + k, 2 + k, 3, 3); }),
  seen: sheet(PX, p => { for (const [x, y, w, h] of [[7, 6, 10, 2], [4, 8, 3, 2], [17, 8, 3, 2], [2, 10, 2, 4], [20, 10, 2, 4], [4, 14, 3, 2], [17, 14, 3, 2], [7, 16, 10, 2], [10, 9, 4, 6]]) p('#2a1f1a', x, y, w, h); }),
  unseen: sheet(PX, p => { for (const [x, y, w, h] of [[7, 6, 10, 2], [4, 8, 3, 2], [17, 8, 3, 2], [2, 10, 2, 4], [20, 10, 2, 4], [4, 14, 3, 2], [17, 14, 3, 2], [7, 16, 10, 2], [10, 9, 4, 6]]) p('#8f8367', x, y, w, h); for (let k = 0; k < 19; k++) p('#d8361f', 2 + k, 2 + k, 3, 3); }),
  skip: sheet(PX, p => { for (const x of [3, 10]) for (let k = 0; k < 7; k++) p('#2a1f1a', x + k, 5 + k, 1, 14 - k * 2); p('#2a1f1a', 18, 5, 3, 14); }),
};

// The game modes in their list: calendar, a loop without an end, stopwatch, gamepad, crossed swords, a piece of a puzzle. The mini-games have theirs above.
export const modeArt = {
  dice: signs.dice, again: signs.restart,
  daily: sheet(PX, p => { p('#2a1f1a', 1, 3, 22, 20); p('#fff8e6', 2, 9, 20, 13); p('#d8361f', 2, 4, 20, 5); p('#ff8a70', 2, 4, 20, 1); for (const x of [6, 15]) { p('#2a1f1a', x, 0, 3, 7); p('#c9d3e6', x + 1, 1, 1, 5); } for (const y of [11, 15, 19]) for (const x of [4, 8, 12, 16]) p('#b9ad8c', x, y, 3, 2); p('#d8361f', 11, 14, 5, 4); }),
  endless: sheet(PX, p => { for (const [c, d] of [['#2a1f1a', 1], ['#d8361f', 0]]) { for (const [x, y, w, h] of [[3, 6, 4, 2], [1, 8, 2, 7], [3, 15, 4, 2], [17, 6, 4, 2], [21, 8, 2, 7], [17, 15, 4, 2]]) p(c, x - d, y - d, w + d * 2, h + d * 2); for (let k = 0; k < 9; k++) for (const x of [7 + k, 15 - k]) p(c, x - d, 7 + k - d, 2 + d * 2, 2 + d * 2); } for (const x of [3, 17]) p('#ff8a70', x, 6, 4, 1); }),
  timed: sheet(PX, p => { p('#2a1f1a', 9, 0, 6, 3); p('#d8361f', 10, 1, 4, 2); p('#2a1f1a', 11, 3, 2, 2); p('#2a1f1a', 18, 4, 3, 3); for (const [c, d] of [['#2a1f1a', 0], ['#8d9aa0', 1], ['#fff8e6', 3]]) for (const [x, y, w, h] of [[7, 4, 10, 20], [4, 6, 16, 16], [2, 9, 20, 10]]) p(c, x + d, y + d, w - d * 2, h - d * 2); for (const [x, y] of [[11, 8], [11, 19], [6, 13], [17, 13]]) p('#6d624c', x, y, 2, 1); p('#d8361f', 11, 9, 2, 6); p('#d8361f', 13, 13, 3, 2); }),
  free: sheet(PX, p => { p('#2a1f1a', 1, 6, 22, 13); p('#3f6df0', 2, 7, 20, 11); p('#8fb0ff', 2, 7, 20, 1); p('#fff8e6', 5, 11, 6, 2); p('#fff8e6', 7, 9, 2, 6); p('#ffd447', 14, 12, 3, 3); p('#d8361f', 18, 9, 3, 3); }),
  duel: sheet(PX, p => { for (const [c, m] of [['#3f6df0', 0], ['#d8361f', 1]]) { const q = (col, x, y, w, h) => p(col, m ? PX - x - w : x, y, w, h); for (let k = 0; k < 14; k++) q('#2a1f1a', 1 + k, 1 + k, 5, 4); for (let k = 0; k < 14; k++) { q('#c9d3e6', 2 + k, 2 + k, 3, 2); q('#fff8e6', 3 + k, 2 + k, 2, 1); } for (let k = 0; k < 7; k++) q('#2a1f1a', 11 + k, 19 - k, 4, 4); for (let k = 0; k < 7; k++) q('#ffd447', 12 + k, 20 - k, 2, 2); q('#2a1f1a', 17, 17, 6, 6); q(c, 18, 18, 4, 4); } }),
  puzzles: sheet(PX, p => { for (const [c, d] of [['#2a1f1a', 1], ['#1fa35a', 0]]) for (const [x, y, w, h] of [[2, 8, 14, 14], [6, 3, 6, 6], [15, 12, 6, 6]]) p(c, x - d, y - d, w + d * 2, h + d * 2); p('#7deba8', 2, 8, 4, 1); p('#7deba8', 12, 8, 4, 1); p('#7deba8', 6, 3, 6, 1); p('#7deba8', 2, 8, 1, 14); p('#2a1f1a', 6, 18, 6, 5); p('#ddd2b3', 7, 19, 4, 4); }),
};

// Bosses are security programs: a shield with a pattern, crest and look from the seed, and eyes that watch us.
export function boss(seed, hurt = false) {
  let h = seed | 1;
  const r = () => ((h = Math.imul(h ^ (h >>> 15), 0x2C1B3C6D) + 0x9E37 | 0) >>> 0) / 2 ** 32;
  const [dark, mid, light] = [['#5a1238', '#d43a7c', '#ff9cc4'], ['#143f52', '#2f9fb5', '#a5f0f5'], ['#5e2a08', '#ea7a24', '#ffc98a'], ['#1f2f6d', '#5577e8', '#b4c4f4']][Math.floor(r() * 4)];
  return sheet(PX, p => {
    const mirror = (c, x, y, w, hh) => { p(c, x, y, w, hh); p(c, PX - x - w, y, w, hh); }, half = y => y < 14 ? 5.5 : Math.max(0.5, 5.5 - (y - 13) * 0.62), crest = Math.floor(r() * 3);
    for (let y = 3; y < 23; y++) mirror(hurt ? '#ffffff' : dark, 12 - Math.round(half(y) * 2), y, Math.round(half(y) * 2), 1);
    [() => mirror(hurt ? '#ffffff' : light, 1, 0, 4, 5), () => { p(hurt ? '#ffffff' : light, 9, 0, 6, 4); }, () => { mirror(hurt ? '#ffffff' : dark, 5, 1, 2, 3); mirror(hurt ? '#ffffff' : '#ffd447', 5, 0, 2, 2); }][crest]();
    if (hurt) return;
    for (let y = 4; y < 21; y++) mirror(y < 6 ? light : mid, 13 - Math.round(half(y) * 2), y, Math.round(half(y) * 2) - 1, 1);
    for (let y = 5; y < 9; y += 2) for (let x = 2; x < 12; x += 2) if (r() < 0.4) mirror(r() < 0.5 ? light : dark, x, y, 2, 1);
    for (let x = 6; x < 12; x += 2) if (r() < 0.5) mirror(light, x, 19, 2, 1);
    mirror('#fff8e6', 4, 9, 6, 5); mirror('#1d1428', 7, 10, 3, 3); mirror(dark, 3, 8, 7, 1); p('#1d1428', 8, 16, 8, 2); if (r() < 0.5) mirror('#1d1428', 7, 17, 2, 2); else mirror('#1d1428', 7, 15, 2, 2);
  });
}

// Mascot: the computer with a thermometer in its drive. Its face follows the heat (0-100).
export function machine(heat) {
  const hot = heat >= 70, warm = heat >= 40;
  return sheet(48, p => {
    p('#5f5646', 5, 3, 39, 29); p('#e0d5ba', 4, 2, 38, 28); p('#fbf3dc', 4, 2, 38, 2); p('#b8ab8c', 4, 27, 38, 3); p('#4b4336', 16, 31, 16, 3);
    p('#5f5646', 2, 34, 45, 13); p('#e0d5ba', 1, 33, 45, 12); p('#fbf3dc', 1, 33, 45, 1); p('#b8ab8c', 1, 43, 45, 2);
    p('#2a1720', 7, 5, 32, 21); p(hot ? '#e5432d' : warm ? '#f08a2c' : '#1f7f73', 8, 6, 30, 19); p(hot ? '#ff7a5c' : warm ? '#ffb04a' : '#36a596', 8, 6, 30, 2);
    const e = '#fff8e6';
    if (hot) for (const x of [13, 27]) { p(e, x, 10, 2, 2); p(e, x + 2, 12, 2, 2); p(e, x + 4, 10, 2, 2); p(e, x, 14, 2, 2); p(e, x + 4, 14, 2, 2); }
    else for (const x of [14, 28]) { p(e, x, warm ? 11 : 10, 4, warm ? 4 : 5); p('#2a1720', x + 1, 12, 2, 2); }
    if (warm) { p(e, 18, 20, 10, 1); p(e, 17, 21, 2, 1); p(e, 27, 21, 2, 1); p('#c9f6fb', 34, 9, 2, 4); } else { p(e, 18, 20, 10, 1); p(e, 17, 19, 2, 1); p(e, 27, 19, 2, 1); }
    p('#2a1720', 22, 36, 20, 3); p('#8d9aa0', 38, 40, 4, 2); p('#e5432d', 4, 40, 3, 2); p('#7fbf1f', 9, 40, 3, 2);
    p('#f4f7f8', 12, 36, 14, 3); p('#e5432d', 24 - Math.round(heat / 10), 37, 2 + Math.round(heat / 10), 1); p('#e5432d', 9, 35, 4, 5); p('#ff9b98', 10, 36);
  });
}
// The player: a hacker in a black hoodie. Small for the map, large behind a laptop for the title. half: half the width of the figure in each row.
const hooded = (p, mid, rows, half, face) => {
  for (let y = 0; y < rows; y++) { const w = half(y); if (w > 0) { p('#8791ab', mid - w - 1, y, w * 2 + 2, 1); p('#2f3444', mid - w, y, w * 2, 1); p('#434a5e', mid - w, y, Math.ceil(w / 4), 1); p('#1b1e2a', mid + w - Math.ceil(w / 3), y, Math.ceil(w / 3), 1); } }
  for (let y = 0; y < rows; y++) { const w = face(y); if (w > 0) { p('#14161f', mid - w - 1, y, w * 2 + 2, 1); p('#06050b', mid - w, y, w * 2, 1); } }
};
export const hacker = sheet(PX, p => {
  hooded(p, 12, 24, y => y < 1 ? 0 : y < 17 ? Math.min(8, 2 + Math.round(Math.sqrt(y) * 2)) : Math.min(11, y - 9), y => y < 5 || y > 16 ? 0 : y < 7 ? y - 1 : y > 14 ? 20 - y : 6);
  for (const x of [7, 13]) { p('#7deba8', x, 10, 4, 2); p('#d8ffe8', x + 1, 10, 2, 1); } p('#f6f1df', 9, 18, 1, 4); p('#f6f1df', 14, 18, 1, 4);
});
export const intruder = sheet(48, p => {
  hooded(p, 24, 46, y => y < 2 ? 0 : y < 28 ? Math.min(13, 2 + Math.round(Math.sqrt(y - 2) * 3.2)) : Math.min(21, y - 14), y => y < 9 || y > 27 ? 0 : y < 13 ? y - 5 : y > 23 ? 32 - y : 9);
  for (const x of [16, 26]) { p('#1d5a3a', x - 1, 16, 8, 5); p('#7deba8', x, 17, 6, 3); p('#d8ffe8', x + 1, 17, 3, 1); } p('#1d5a3a', 23, 18, 2, 1); p('#1d5a3a', 21, 25, 6, 1);   // glasses that mirror the screen
  p('#f6f1df', 19, 29, 1, 6); p('#f6f1df', 28, 29, 1, 5);
  p('#1d1428', 7, 33, 34, 14); p('#8d9aa0', 8, 34, 32, 11); p('#e6ecee', 8, 34, 32, 1); p('#6b7a82', 8, 43, 32, 2); p('#1d1428', 3, 45, 42, 3); p('#c9d3d8', 4, 45, 40, 1); p('#6b7a82', 4, 46, 40, 1);   // laptop from behind
  p('#1d1428', 19, 36, 10, 6); for (const [x, y] of [[20, 37], [21, 38], [20, 39]]) p('#7deba8', x, y, 2, 1); p('#7deba8', 24, 40, 4, 1);
});
// Atto: a plain silver paper clip. Two frames side by side: quiet, and a small hop while talking.
export const atto = (() => {
  const F = 48, c = document.createElement('canvas');
  c.width = F * 2; c.height = F;
  const g = c.getContext('2d'), wire = [];
  const line = (x, y0, y1) => { for (let y = y0; y0 < y1 ? y <= y1 : y >= y1; y += y0 < y1 ? 0.5 : -0.5) wire.push([x, y]); };
  const arc = (x, y, r, a, b) => { for (let k = 0; k <= 60; k++) { const w = a + (b - a) * k / 60; wire.push([x + r * Math.cos(w), y + r * Math.sin(w)]); } };
  const P = Math.PI;
  line(20, 17, 32); arc(24.5, 32, 4.5, P, 0); line(29, 32, 13);    // inner loop
  arc(22, 13, 7, 0, -P); line(15, 13, 34); arc(24.5, 34, 9.5, P, 0); line(34, 34, 14);   // top loop and outer loop
  for (const talk of [0, 1]) {
    const p = (col, x, y, w = 1, h = 1) => { g.fillStyle = col; g.fillRect(Math.round(x) + talk * F, Math.round(y) - talk * 2, w, h); };
    for (const [x, y] of wire) p('#3c4650', x - 2, y - 2, 5, 5);
    for (const [x, y] of wire) p('#a9b8c0', x - 1, y - 1, 3, 3);
    for (const [x, y] of wire) p('#ffffff', x - 1, y - 1);
  }
  return c;
})();

// Achievement badges: a metal plate (bronze, silver, gold) with one symbol each, drawn inside x and y 4 to 19.
const METAL = [['#5e2a08', '#c8702f', '#ffc98a'], ['#4a5560', '#9fb0b8', '#f4f7f8'], ['#7a4a05', '#ffc928', '#fff2b0']];
const BADGE = {
  spark(p) { p('#ffd447', 11, 4, 2, 16); p('#ffd447', 4, 11, 16, 2); for (const k of [7, 8, 9, 14, 15, 16]) { p('#f08a2c', k, k); p('#f08a2c', k, 23 - k); } p('#fff8e6', 10, 10, 4, 4); },
  steps(p) { for (let k = 0; k < 4; k++) { p('#36b9cd', 4 + k * 4, 7 + k * 3, 4, 13 - k * 3); p('#c9f6fb', 4 + k * 4, 7 + k * 3, 4, 1); } p('#ff6b75', 13, 5, 4, 4); p('#ffb3b0', 13, 5, 2, 1); },
  breeze(p) { for (const [y, w] of [[7, 11], [11, 14], [15, 9]]) { p('#8df1fb', 4, y, w, 2); p('#8df1fb', 3 + w, y - 2, 2, 3); p('#8df1fb', 1 + w, y - 3, 3, 1); } p('#fff8e6', 4, 7, 4, 1); p('#fff8e6', 4, 11, 6, 1); p('#fff8e6', 4, 15, 3, 1); },
  stack(p) { for (const [c, l, x, y] of [['#3f6df0', '#7fa4ff', 4, 15], ['#1fa35a', '#6be39a', 9, 15], ['#b04ac4', '#e79bf2', 14, 15], ['#e8394a', '#ffb3b0', 4, 10], ['#ffc928', '#fff0a3', 9, 10], ['#36b9cd', '#c9f6fb', 4, 5]]) { p(c, x, y, 5, 5); p(l, x, y, 4, 1); p('#1d1428', x + 4, y, 1, 5); p('#1d1428', x, y + 4, 5, 1); } },
  pair(p) { for (const [c, l, x, y] of [['#e8394a', '#ffb3b0', 4, 5], ['#3f6df0', '#7fa4ff', 11, 11]]) { p(c, x, y, 8, 8); p(l, x, y, 8, 1); p(l, x, y, 1, 8); } p('#ffd447', 14, 5, 5, 2); p('#ffd447', 17, 5, 2, 4); p('#ffd447', 5, 16, 5, 2); p('#ffd447', 5, 14, 2, 4); },
  boss(p) { p('#7fbf1f', 6, 14, 12, 5); p('#dcff7a', 6, 14, 12, 1); for (const x of [4, 8, 14, 18]) p('#4d7d0c', x, 18, 2, 2); p('#1c2b06', 8, 16, 3, 1); p('#1c2b06', 13, 16, 3, 1); p('#e5432d', 5, 9, 14, 4); p('#ff9b98', 5, 9, 14, 1); p('#8d9aa0', 11, 4, 2, 5); },
  close(p) { p('#f4f7f8', 9, 4, 6, 12); p('#f4f7f8', 7, 14, 10, 6); p('#e5432d', 11, 5, 2, 11); p('#e5432d', 9, 15, 6, 4); p('#ffb3b0', 9, 15, 2, 1); for (const y of [6, 9, 12]) p('#1d1428', 15, y, 3, 1); p('#ffb04a', 4, 5, 2, 4); p('#ffb04a', 5, 9, 1, 2); },
  hands(p) { for (const [x, y, h] of [[7, 6, 8], [10, 4, 10], [13, 5, 9], [16, 8, 7]]) { p('#ffd9a8', x, y, 2, h); p('#fff2df', x, y, 1, 2); } p('#ffd9a8', 7, 12, 11, 7); p('#ffd9a8', 4, 11, 3, 2); p('#ffd9a8', 5, 13, 3, 3); p('#c8702f', 9, 15, 6, 1); p('#c8702f', 8, 19, 9, 1); },
  steady(p) { p('#6be39a', 4, 12, 4, 2); p('#6be39a', 8, 8, 2, 6); p('#6be39a', 10, 5, 2, 4); p('#6be39a', 12, 5, 2, 13); p('#6be39a', 14, 16, 2, 3); p('#6be39a', 16, 12, 2, 5); p('#6be39a', 17, 12, 3, 2); p('#c8ffdc', 10, 5, 4, 1); },
  virus(p) { p('#ff9cc4', 5, 12, 14, 7); p('#ffd6e7', 5, 12, 14, 2); p('#d43a7c', 5, 18, 14, 1); for (const [x, y, w] of [[6, 7, 4], [12, 5, 5], [10, 9, 3], [17, 9, 2]]) { p('#c9f6fb', x, y, w, w); p('#ffffff', x, y, 1, 1); p('#36b9cd', x + 1, y + w - 1, w - 1, 1); } },
  sweep(p) { for (let k = 0; k < 8; k++) p('#c8702f', 17 - k, 4 + k, 3, 2); p('#e5432d', 8, 11, 5, 3); for (let k = 0; k < 5; k++) p(k % 2 ? '#d9940f' : '#ffc928', 4 + k * 2, 13 + k % 2, 2, 6); p('#fff8e6', 15, 16, 2, 2); p('#fff8e6', 18, 13, 1, 1); p('#fff8e6', 17, 19, 1, 1); },
  slide(p) { for (let k = 0; k < 14; k += 2) p('#6d624c', 4, 6 + k, 3 + k, 2); p('#b8ab8c', 4, 6, 3, 1); for (const [x, y, w] of [[8, 4, 4], [13, 8, 5], [16, 15, 4]]) { p('#e0d5ba', x, y, w, w); p('#fff8e6', x, y, w - 1, 1); p('#8f8367', x + 1, y + w - 1, w - 1, 1); } },
  dizzy(p) { p('#ffd447', 5, 5, 13, 2); p('#ffd447', 17, 5, 2, 13); p('#ffd447', 7, 17, 12, 2); p('#ffd447', 6, 9, 2, 10); p('#ffd447', 6, 9, 9, 2); p('#ffd447', 13, 9, 2, 6); p('#ffd447', 10, 13, 5, 2); p('#fff8e6', 5, 5, 4, 1); },
  chill(p) { p('#c9f6fb', 11, 4, 2, 16); p('#c9f6fb', 4, 11, 16, 2); for (const k of [6, 7, 8, 9, 14, 15, 16, 17]) { p('#8df1fb', k, k); p('#8df1fb', k, 23 - k); } for (const [x, y] of [[9, 5], [14, 5], [9, 18], [14, 18], [5, 9], [5, 14], [18, 9], [18, 14]]) p('#ffffff', x, y); },
  match(p) { p('#1fa35a', 4, 7, 7, 10); p('#6be39a', 4, 7, 7, 1); p('#1fa35a', 11, 10, 3, 4); p('#b04ac4', 13, 7, 7, 10); p('#e79bf2', 13, 7, 7, 1); p('#1d1428', 11, 7, 2, 3); p('#1d1428', 11, 14, 2, 3); p('#1fa35a', 11, 10, 4, 4); p('#c8ffdc', 11, 10, 4, 1); },
  agi(p) { for (const [c, x, w] of [['#4b2f8a', 5, 14], ['#8a3fb8', 6, 12], ['#d43a7c', 8, 8], ['#ff9cc4', 9, 6], ['#fff8e6', 11, 2]]) { p(c, x, 12 - (w >> 1) + 1, w, w - 2); p(c, x + 1, 12 - (w >> 1), w - 2, w); } for (const [x, y] of [[3, 9], [19, 13], [10, 3], [12, 19]]) p('#5bd8e8', x, y, 2, 2); },
  bsod(p) { p('#2f55c8', 4, 4, 16, 16); p('#fff8e6', 7, 7, 2, 2); p('#fff8e6', 7, 12, 2, 2); for (const [x, y, h] of [[13, 7, 7], [14, 6, 1], [15, 5, 1], [14, 14, 1], [15, 15, 1]]) p('#fff8e6', x, y, 2, h); p('#7fa4ff', 6, 18, 9, 1); },
  dark(p) { p('#4b2f8a', 4, 4, 16, 9); p('#ffd447', 14, 5, 3, 3); p('#0c0812', 4, 13, 16, 7); for (let k = 0; k < 7; k++) p('#8a3fb8', 11 - (k >> 1), 13 + k, 2 + k, 1); p('#0c0812', 5, 8, 2, 6); p('#0c0812', 4, 7, 4, 3); },
  scenic(p) { p('#36b9cd', 4, 4, 16, 8); p('#fff8e6', 14, 5, 3, 3); for (let k = 0; k < 6; k++) p('#1fa35a', 9 - k, 6 + k, 1 + k * 2, 1); p('#1fa35a', 4, 12, 16, 8); for (const [x, y, w] of [[12, 12, 4], [6, 14, 9], [6, 15, 3], [6, 17, 11], [15, 18, 3]]) p('#e0d5ba', x, y, w, 2); },
  deal(p) { p('#8f5a2a', 6, 7, 12, 13); p('#c89a5c', 5, 8, 14, 11); p('#7d5726', 9, 4, 6, 2); p('#7d5726', 8, 5, 2, 3); p('#7d5726', 14, 5, 2, 3); p('#ffd447', 10, 11, 4, 5); p('#fff2b0', 10, 11, 3, 1); },
  handy(p) { for (let k = 0; k < 9; k++) p('#9fb0b8', 7 + k, 16 - k, 3, 2); p('#9fb0b8', 13, 4, 2, 5); p('#9fb0b8', 17, 7, 3, 2); p('#f4f7f8', 14, 6, 3, 3); p('#e5432d', 5, 16, 5, 4); p('#ff9b98', 5, 16, 5, 1); },
  zip(p) { p('#ffc928', 4, 7, 16, 12); p('#fff2b0', 4, 7, 16, 1); p('#ffc928', 4, 5, 7, 2); for (let k = 0; k < 5; k++) p(k % 2 ? '#1d1428' : '#8d9aa0', 11 + k % 2, 7 + k * 2, 2, 2); p('#e5432d', 10, 16, 4, 3); },
  fast(p) { p('#f4f7f8', 6, 6, 12, 3); p('#f4f7f8', 4, 9, 16, 8); p('#1d1428', 7, 9, 10, 6); p('#e5432d', 12, 7, 2, 6); p('#e5432d', 14, 7, 3, 2); p('#ffd447', 11, 12, 3, 3); p('#9fb0b8', 4, 17, 16, 2); },
  long(p) { p('#c8702f', 6, 4, 12, 2); p('#c8702f', 6, 18, 12, 2); for (let k = 0; k < 6; k++) { p('#c9f6fb', 7 + k, 6 + k, 10 - k * 2, 1); p('#c9f6fb', 7 + k, 17 - k, 10 - k * 2, 1); } p('#ffd447', 9, 8, 6, 1); p('#ffd447', 10, 9, 4, 1); p('#ffd447', 8, 16, 8, 2); p('#ffd447', 11, 10, 1, 6); },
  triple(p) { p('#3b2b50', 8, 5, 8, 10); p('#8a6bb8', 8, 5, 1, 10); p('#e5432d', 8, 12, 8, 2); p('#3b2b50', 5, 15, 14, 2); for (const x of [5, 11, 17]) p('#ffd447', x, 18, 2, 2); },
  dead(p) { p('#3f6df0', 4, 4, 16, 16); p('#7fa4ff', 4, 4, 16, 1); p('#fff8e6', 10, 9, 4, 11); p('#e5432d', 6, 6, 12, 4); p('#ffb3b0', 6, 6, 12, 1); },
  cheat(p) { p('#4a5560', 5, 4, 14, 16); p('#9fb0b8', 5, 4, 14, 1); p('#ffd447', 7, 6, 10, 8); p('#e5432d', 9, 8, 2, 2); p('#e5432d', 13, 8, 2, 2); p('#e5432d', 9, 12, 6, 1); for (let k = 0; k < 5; k++) p('#ffc928', 7 + k * 2, 17, 1, 3); },
  drag(p) { for (const [x, c] of [[4, '#e8394a'], [9, '#3f6df0'], [14, '#1fa35a']]) { p(c, x, 9, 4, 6); p('#fff8e6', x, 9, 4, 1); } p('#ffd447', 6, 5, 9, 1); p('#ffd447', 14, 4, 2, 3); p('#ffd447', 16, 5, 1, 1); p('#ffd447', 9, 18, 9, 1); p('#ffd447', 8, 17, 2, 3); p('#ffd447', 7, 18, 1, 1); },
  meta(p) { p('#4a5560', 4, 6, 16, 2); p('#1d1428', 4, 8, 16, 9); p('#e6ecee', 5, 8, 14, 7); p('#1d1428', 11, 14, 2, 3); p('#ff2b4e', 6, 10, 5, 3); p('#2be4ff', 13, 10, 5, 3); p('#fff8e6', 6, 10, 2, 1); p('#fff8e6', 13, 10, 2, 1); },   // VR glasses
  half(p) { p('#ffd9a8', 9, 4, 6, 6); p('#5a3a1a', 9, 4, 6, 2); p('#3f6df0', 5, 11, 14, 9); p('#7fa4ff', 5, 11, 14, 1); p('#fff8e6', 10, 11, 4, 5); p('#e5432d', 11, 11, 2, 7); },
  flood(p) { for (let k = 0; k < 13; k++) p('#c9f6fb', 4, 7 + k, 2 + k, 1); for (const [x, y, w] of [[6, 4, 5], [11, 8, 5], [15, 13, 5]]) { p('#ffffff', x, y, w, w); p('#8df1fb', x + 1, y + w - 1, w - 1, 1); } p('#36b9cd', 4, 18, 16, 2); },
  uptime(p) { p('#4a5560', 5, 4, 14, 16); for (const y of [5, 10, 15]) { p('#9fb0b8', 6, y, 12, 4); p('#1d1428', 7, y + 1, 6, 2); p('#6be39a', 15, y + 1, 2, 2); } },
  rich(p) { for (const [x, y, h] of [[4, 14, 6], [9, 9, 11], [14, 5, 15]]) for (let k = 0; k < h; k += 2) { p('#d9940f', x, y + k, 5, Math.min(2, h - k)); p('#ffe27a', x, y + k, 5, 1); } },
  pwned(p) { p('#9fb0b8', 4, 4, 16, 12); p('#0b1a12', 5, 5, 14, 10); for (const [x, y, w, h] of [[8, 6, 8, 5], [9, 11, 6, 2]]) p('#6be39a', x, y, w, h); p('#0b1a12', 9, 8, 2, 2); p('#0b1a12', 13, 8, 2, 2); p('#4a5560', 10, 16, 4, 2); p('#9fb0b8', 7, 18, 10, 2); },
  hundred(p) { p('#ff4b2e', 5, 7, 2, 10); p('#ff4b2e', 4, 8, 1, 1); for (const x of [9, 15]) { p('#ff4b2e', x, 7, 5, 10); p('#1a0d0b', x + 2, 9, 1, 6); p('#ffb3b0', x, 7, 5, 1); } p('#ffb3b0', 5, 7, 2, 1); },
};
export const badge = Object.fromEntries(AWARDS.map(({ id, metal }) => [id, sheet(PX, p => {
  const [dark, mid, light] = METAL[metal];
  p(dark, 1, 0, 22, 24); p(dark, 0, 1, 24, 22); p(mid, 1, 1, 22, 22); p(light, 1, 1, 21, 1); p(light, 1, 1, 1, 21);
  p(dark, 3, 3, 18, 18); p('#1d1428', 4, 4, 16, 16);
  BADGE[id](p);
})]));

// Secrets: the finished picture on a green screen, and a question mark for one that was not found yet.
const glow = draw => sheet(PX, p => { p('#0a3d24', 0, 0, 24, 24); p('#1fa35a', 1, 1, 22, 22); p('#06170e', 3, 3, 18, 18); draw(p); });
for (const { id, art } of [...ZERODAYS, ...RETIRED]) badge[id] = glow(p => { const list = art.flatMap((row, y) => [...row].flatMap((c, x) => c === '#' ? [[x, y]] : [])), w = Math.max(...list.map(c => c[0])) + 1, h = Math.max(...list.map(c => c[1])) + 1, z = Math.floor(16 / Math.max(w, h)); for (const [x, y] of list) p('#6bffb0', 12 - (w * z >> 1) + x * z, 12 - (h * z >> 1) + y * z, z, z); });
export const unknown = glow(p => { for (const [x, y, w, h] of [[9, 5, 6, 2], [7, 7, 2, 3], [15, 7, 2, 4], [13, 11, 2, 2], [11, 13, 2, 2], [11, 17, 2, 2]]) p('#1fa35a', x, y, w, h); });

// Expansion cards: every card has its own picture, none looks like a tile on the board.
const O = '#1d1428';   // outline
const box = (p, x, y, w, h, col, lit, dark) => { p(O, x - 1, y - 1, w + 2, h + 2); p(col, x, y, w, h); p(lit, x, y, w, 1); p(lit, x, y, 1, h); p(dark, x, y + h - 1, w, 1); p(dark, x + w - 1, y, 1, h); };
const CARD = {
  sink(p) { box(p, 2, 16, 20, 5, '#9fb0b8', '#f4f7f8', '#4a5560'); for (let k = 0; k < 5; k++) { p(O, 2 + k * 4, 3, 4, 13); p('#c9d3d8', 3 + k * 4, 4, 2, 12); p('#f4f7f8', 3 + k * 4, 4, 1, 12); } },
  fan(p) { box(p, 2, 2, 20, 20, '#4a5560', '#9fb0b8', '#2a333b'); p(O, 5, 4, 14, 16); p(O, 4, 5, 16, 14); p('#ff8a3c', 10, 5, 4, 6); p('#ff8a3c', 13, 10, 6, 4); p('#ff8a3c', 10, 13, 4, 6); p('#ff8a3c', 5, 10, 6, 4); p('#ffd0a0', 10, 5, 2, 3); p('#ffd0a0', 5, 10, 3, 2); p('#f4f7f8', 10, 10, 4, 4); },
  akku(p) { for (const x of [2, 9, 16]) { p(O, x, 3, 6, 19); p('#d9dfe2', x + 2, 2, 2, 2); p('#c8702f', x + 1, 4, 4, 6); p('#ffc98a', x + 1, 4, 1, 6); p('#3b2b50', x + 1, 10, 4, 11); p('#7a6596', x + 1, 10, 1, 11); } p('#fff8e6', 10, 15, 4, 1); p('#fff8e6', 3, 15, 4, 1); p('#fff8e6', 17, 15, 4, 1); },
  packer(p) { box(p, 3, 7, 18, 14, '#c89a5c', '#f0cd94', '#7d5726'); p('#7d5726', 3, 11, 18, 1); p('#fff2d0', 10, 7, 4, 14); for (const [x, y, w] of [[11, 0, 2], [10, 3, 4], [11, 4, 2]]) p('#ffd447', x, y, w, y ? 1 : 3); p('#e5432d', 5, 15, 4, 3); },
  boot(p) { p(O, 6, 2, 9, 16); p(O, 6, 12, 16, 10); p('#a8552a', 7, 3, 7, 14); p('#a8552a', 7, 13, 14, 5); p('#e09a68', 7, 3, 1, 14); p('#e09a68', 14, 13, 6, 1); p('#fff2d0', 9, 6, 5, 1); p('#fff2d0', 9, 9, 5, 1); p('#fff2d0', 10, 12, 5, 1); p('#4a5560', 7, 18, 14, 3); p('#9fb0b8', 7, 18, 14, 1); },
  cache(p) { box(p, 1, 7, 22, 10, '#2f55c8', '#7fa4ff', '#142a72'); for (const x of [3, 8, 13, 18]) { p(O, x, 9, 3, 5); p('#8d9aa0', x, 9, 3, 1); } for (let x = 2; x < 22; x += 2) p('#ffd447', x, 17, 1, 3); p(O, 11, 17, 2, 3); },
  sound(p) { p(O, 1, 7, 7, 10); p(O, 6, 3, 7, 18); p('#c9d3d8', 2, 8, 5, 8); p('#f4f7f8', 2, 8, 5, 1); for (let k = 0; k < 5; k++) p('#c9d3d8', 7 + k, 8 - k, 1, 8 + k * 2); p('#ffd447', 15, 9, 2, 6); p('#ffd447', 18, 6, 2, 12); p('#ffd447', 21, 3, 2, 18); },
  joy(p) { p('#ff6b75', 11, 1, 2, 5); p('#ff6b75', 11, 18, 2, 5); p('#ff6b75', 1, 11, 5, 2); p('#ff6b75', 18, 11, 5, 2); for (const [x, y, w, h] of [[7, 4, 10, 2], [7, 18, 10, 2], [4, 7, 2, 10], [18, 7, 2, 10], [5, 5, 3, 3], [16, 5, 3, 3], [5, 16, 3, 3], [16, 16, 3, 3]]) p('#fff8e6', x, y, w, h); p('#e5432d', 10, 10, 4, 4); p('#ffb3b0', 10, 10, 2, 2); },
  tape(p) { box(p, 1, 3, 22, 18, '#e0d5ba', '#fff8e6', '#8f8367'); p(O, 3, 6, 18, 9); for (const x of [4, 14]) { p('#c8702f', x, 7, 6, 7); p('#fff8e6', x + 2, 9, 2, 3); } p('#c8702f', 10, 13, 4, 1); p('#e5432d', 4, 17, 3, 2); p('#8d9aa0', 9, 17, 11, 2); },
  turbo(p) { for (const [x, c, l] of [[2, '#e5432d', '#ff9b98'], [9, '#f08a2c', '#ffc98a'], [16, '#ffc928', '#fff2b0']]) for (let k = 0; k < 9; k++) { const w = Math.min(k, 8 - k) + 1; p(O, x + w - 1, 3 + k * 2, 5, 2); p(c, x + w - 1, 3 + k * 2, 3, 2); p(l, x + w - 1, 3 + k * 2, 1, 2); } },
  scan(p) { p(O, 3, 2, 12, 14); p(O, 2, 3, 14, 12); p('#f4f7f8', 4, 3, 10, 12); p('#f4f7f8', 3, 4, 12, 10); p('#8df1fb', 5, 5, 8, 8); p('#c9f6fb', 5, 5, 4, 2); p('#7a2fa0', 7, 7, 4, 4); p('#7a2fa0', 6, 6); p('#7a2fa0', 11, 6); p('#7a2fa0', 6, 11); p('#7a2fa0', 11, 11); for (let k = 0; k < 8; k++) p(O, 13 + k, 13 + k, 4, 3); for (let k = 0; k < 7; k++) p('#c8702f', 14 + k, 14 + k, 2, 2); },
  wall(p) { p(O, 1, 7, 22, 10); p(O, 3, 5, 7, 14); p(O, 14, 5, 7, 14); p('#4b2f8a', 2, 8, 20, 7); p('#4b2f8a', 4, 6, 5, 12); p('#4b2f8a', 15, 6, 5, 12); p('#a98be8', 4, 6, 5, 1); p('#a98be8', 15, 6, 5, 1); for (const x of [5, 14]) { p('#fff8e6', x, 10, 5, 4); p(O, x + 2, 11, 2, 2); } },   // mask
  box(p) { for (const [x, y, c] of [[5, 2, '#e8394a'], [8, 4, '#ffc928'], [11, 6, '#36b9cd']]) { p(O, x - 1, y - 1, 11, 12); p(c, x, y, 9, 10); p('#fff8e6', x + 2, y, 5, 2); } box(p, 2, 12, 20, 9, '#8d9aa0', '#f4f7f8', '#4a5560'); p('#fff8e6', 8, 14, 8, 4); p('#4a5560', 10, 16, 4, 1); },
  toner(p) { p(O, 4, 1, 16, 5); p('#8d9aa0', 5, 2, 14, 3); p(O, 2, 5, 20, 18); p('#c9f6fb', 3, 6, 18, 16); p('#8a5a30', 3, 14, 18, 8); p('#5e3f34', 3, 18, 18, 4); p('#ff8a5c', 6, 10, 9, 3); p('#ff8a5c', 13, 8, 3, 5); p('#ffd0bc', 13, 8, 3, 1); p(O, 14, 9); p('#ff8a5c', 10, 17, 8, 2); p('#ffffff', 4, 7, 1, 8); },   // jar with worms
  defrag(p) { for (const [y, o] of [[13, 0], [17, 3], [21, 0]]) for (let x = o; x < 24; x += 7) { p(O, x, y - 1, 7, 5); p('#b8402a', x, y, 6, 3); p('#ff8a6a', x, y, 6, 1); } for (let k = 0; k < 14; k++) { p(O, 18 - k, 2 + k, 5, 4); } for (let k = 0; k < 14; k++) p('#9fb0b8', 19 - k, 2 + k, 3, 3); p('#f4f7f8', 19, 1, 4, 2); p('#9fb0b8', 21, 1, 2, 5); },   // crowbar in the firewall
  psu(p) { p(O, 7, 1, 3, 7); p(O, 14, 1, 3, 7); p('#d9dfe2', 8, 2, 1, 6); p('#d9dfe2', 15, 2, 1, 6); box(p, 5, 8, 14, 7, '#e0d5ba', '#fff8e6', '#8f8367'); p(O, 7, 15, 10, 3); p('#8f8367', 8, 15, 8, 2); p(O, 10, 17, 4, 7); p('#c9d3d8', 11, 17, 2, 6); p('#e5432d', 11, 10, 2, 3); },
  gfx(p, g) {   // painter's palette with a brush
    for (const [r, c] of [[1, O], [0, '#e09a68']]) for (const [x, y, w, h] of [[5, 5, 13, 16], [3, 7, 18, 12], [2, 9, 20, 8]]) p(c, x - r, y - r, w + r * 2, h + r * 2);
    p('#ffc98a', 5, 5, 13, 1); p(O, 13, 15, 4, 3); ['#e5432d', '#ffd447', '#1fa35a', '#3f6df0', '#b04ac4'].forEach((c, k) => p(c, [5, 9, 14, 4, 7][k], [8, 6, 8, 12, 16][k], 3, 3)); for (let k = 0; k < 7; k++) p(k > 4 ? '#e5432d' : '#fff8e6', 22 - k * 1.5 | 0, k * 1.5 | 0, 2, 2);
  },
  board(p) { for (let k = 0; k < 10; k++) { p(O, 11 - k, 2 + k * 2, 3 + k * 2, 2); } p(O, 0, 20, 24, 3); for (let k = 1; k < 9; k++) p('#ffc928', 12 - k, 3 + k * 2, k * 2, 2); p('#ffc928', 2, 20, 20, 2); p(O, 12, 7, 3, 2); p(O, 10, 9, 4, 2); p(O, 9, 11, 7, 2); p(O, 12, 13, 3, 2); p(O, 11, 15, 3, 2); p(O, 10, 17, 2, 2); },
  pad(p) { box(p, 1, 4, 22, 13, '#4a5560', '#9fb0b8', '#2a333b'); for (const y of [6, 11]) for (let k = 0; k < 4; k++) { p(O, 3 + k * 5, y, 4, 4); p('#ffd447', 4 + k * 5, y, 2, 1); } p('#e5432d', 9, 13, 2, 10); p('#3f6df0', 14, 8, 2, 13); p('#3f6df0', 14, 20, 8, 2); p('#e5432d', 2, 21, 9, 2); },
  himem(p) { box(p, 2, 3, 20, 18, '#4b2f8a', '#a98be8', '#24124a'); p('#24124a', 4, 6, 16, 12); p('#6be39a', 5, 7, 5, 4); p('#6be39a', 5, 13, 5, 4); for (const [x, y] of [[12, 8], [14, 8], [13, 9], [12, 10], [14, 10]]) p('#fff8e6', x, y + 2); p('#ffd447', 16, 9, 3, 1); p('#ffd447', 18, 10, 1, 2); p('#ffd447', 16, 12, 3, 1); p('#ffd447', 16, 13, 1, 2); p('#ffd447', 16, 15, 3, 1); },
  tees(p) { box(p, 2, 11, 20, 11, '#c89a5c', '#f0cd94', '#7d5726'); for (const [x, y, c] of [[5, 5, '#36b9cd'], [12, 3, '#ffd447'], [18, 6, '#e5432d']]) { p(c, x - 1, y - 3, 2, 8); p(c, x - 4, y, 8, 2); p(c, x - 3, y - 2, 2, 2); p(c, x + 1, y - 2, 2, 2); p(c, x - 3, y + 2, 2, 2); p(c, x + 1, y + 2, 2, 2); } p('#7d5726', 6, 15, 12, 4); p('#fff2d0', 11, 15, 2, 4); p('#fff2d0', 10, 16, 4, 2); },
  compiler(p) {   // a sheet of code with two curly brackets, many colours go in and one comes out
    box(p, 2, 2, 20, 20, '#142a72', '#7fa4ff', '#0a1440');
    for (const [x, d] of [[5, 1], [17, -1]]) { p('#fff8e6', x + d, 5, 2, 5); p('#fff8e6', x, 10, 2, 3); p('#fff8e6', x + d, 13, 2, 5); p('#fff8e6', x + d * 2, 5, 2, 2); p('#fff8e6', x + d * 2, 16, 2, 2); }
    ['#e5432d', '#ffd447', '#6be39a'].forEach((c, k) => p(c, 11, 6 + k * 4, 3, 3));
  },
  ups(p) { p(O, 3, 2, 18, 12); p(O, 5, 14, 14, 3); p(O, 7, 17, 10, 3); p(O, 10, 20, 4, 2); p('#e5432d', 4, 3, 16, 10); p('#e5432d', 6, 13, 12, 3); p('#e5432d', 8, 16, 8, 3); p('#e5432d', 11, 19, 2, 2); p('#ff9b98', 4, 3, 16, 1); p('#ff9b98', 4, 3, 1, 10); p('#fff8e6', 10, 5, 4, 10); p('#fff8e6', 7, 8, 10, 4); },
};
export const cardArt = Object.fromEntries(Object.entries(CARD).map(([id, draw]) => [id, sheet(PX, draw)]));
tools.compiler = cardArt.compiler;

// Workshop parts, from microcontroller to AGI. Each has a shape of its own on an empty ground, so none looks like a tile or a card. The AGI is also the picture of its tool.
const disc = (g, c, x, y, r) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
const STAGE = {
  sand(p) {   // microcontroller: a small board with a metal lid, an aerial, two rows of pins and a socket
    p(O, 6, 0, 20, 31); p('#1c2f4a', 7, 1, 18, 28); p('#3f6df0', 7, 1, 18, 1); p('#0d1830', 7, 28, 18, 1);
    for (let y = 3; y < 28; y += 3) { p('#ffd447', 5, y, 3, 1); p('#ffd447', 24, y, 3, 1); }
    for (const [x, y, w, h] of [[10, 2, 12, 1], [10, 4, 12, 1], [21, 2, 1, 3], [10, 4, 1, 3]]) p('#ffd447', x, y, w, h);
    p(O, 9, 7, 14, 12); p('#c9d3d8', 10, 8, 12, 10); p('#f4f7f8', 10, 8, 12, 1); p('#8d9aa0', 10, 17, 12, 1); p('#8d9aa0', 12, 11, 8, 1); p('#8d9aa0', 12, 13, 5, 1);
    p('#e5432d', 10, 21, 2, 2); p('#6be39a', 20, 21, 2, 2); p(O, 12, 25, 8, 6); p('#c9d3d8', 13, 26, 6, 5); p('#4a5560', 14, 29, 4, 2);
  },
  silicon(p) {   // processor lying flat, seen from above at an angle, with gold pins
    for (let k = 0; k < 13; k += 2) { p('#a87828', 3 + k, 19 + (k >> 1), 1, 6); p('#ffd447', 4 + k, 19 + (k >> 1), 1, 6); p('#a87828', 28 - k, 19 + (k >> 1), 1, 6); p('#ffd447', 27 - k, 19 + (k >> 1), 1, 6); }
    const flat = (c, w, h, y) => { for (let k = 0; k < h; k++) { const r = Math.round(w * (1 - Math.abs(k - (h - 1) / 2) / (h / 2))); p(c, 16 - r, y + k, r * 2, 1); } };
    flat(O, 17, 19, 7); flat('#5d5a78', 15, 17, 8); flat(O, 17, 19, 4); flat('#b9b4d0', 15, 17, 5); flat('#e6e3f4', 13, 14, 5); flat('#b9b4d0', 12, 13, 6); flat('#8a6a20', 8, 10, 8); flat('#ffd447', 7, 8, 8); flat('#fff2b0', 3, 3, 9);
  },
  chip(p, g) {   // long video card with a metal bracket and a fan
    p(O, 1, 3, 5, 27); p('#c9d3d8', 2, 4, 3, 25); p('#f4f7f8', 2, 4, 1, 25); p(O, 5, 6, 26, 17); p('#7a2c8a', 5, 7, 25, 15); p('#d98cf0', 5, 7, 25, 1); p('#3a1242', 5, 21, 25, 1); p(O, 9, 22, 15, 5); p('#7a2c8a', 10, 22, 13, 2); for (let x = 10; x < 23; x += 2) p('#ffd447', x, 23, 1, 3);
    disc(g, O, 21.5, 14, 7); disc(g, '#23688a', 21.5, 14, 6); for (const [x, y, w, h] of [[20, 8, 3, 5], [23, 13, 5, 3], [20, 15, 3, 5], [15, 12, 5, 3]]) p('#8df1fb', x, y, w, h); disc(g, O, 21.5, 14, 2);
    for (const y of [10, 13, 16]) p('#ffb04a', 7, y, 5, 2); p('#0c2228', 3, 9, 1, 5); p('#0c2228', 3, 17, 1, 5);
  },
  board(p) {   // tall server rack
    p(O, 6, 0, 20, 30); p('#4a5560', 7, 1, 18, 28); p('#8d9aa0', 7, 1, 18, 1); p('#8d9aa0', 7, 1, 1, 28); p(O, 7, 30, 4, 2); p(O, 21, 30, 4, 2);
    for (let k = 0; k < 6; k++) { const y = 3 + k * 4; p(O, 9, y, 14, 3); p('#2d3a55', 9, y, 14, 1); for (let x = 10; x < 17; x += 2) p('#8d9aa0', x, y + 1); p(k % 3 ? '#6be39a' : '#ffd447', 19, y + 1); p(k % 2 ? '#5bd8e8' : '#6be39a', 21, y + 1); }
  },
  pocket(p) {   // small server with an aerial
    p(O, 22, 3, 3, 12); p('#8d9aa0', 23, 4, 1, 11); p('#e5432d', 22, 2, 3, 3); p(O, 4, 13, 24, 15); p('#dfe8ec', 5, 14, 22, 13); p('#ffffff', 5, 14, 22, 1); p('#8b98b8', 5, 25, 22, 2); p(O, 6, 28, 4, 2); p(O, 22, 28, 4, 2);
    p(O, 8, 17, 9, 6); for (const y of [18, 20]) p('#5d6a80', 9, y, 7, 1); p('#6be39a', 20, 17, 4, 2); p('#5bd8e8', 20, 21, 4, 2);
  },
  pc(p) {   // data centre: a hall with rows of racks behind glass, cooling on the roof
    for (const x of [4, 13, 22]) { p(O, x, 3, 7, 6); p('#c9d3d8', x + 1, 4, 5, 5); p('#5bd8e8', x + 2, 5, 3, 2); } p(O, 0, 8, 32, 22); p('#e0d5ba', 1, 9, 30, 20); p('#fff8e6', 1, 9, 30, 2); p('#8f8367', 1, 27, 30, 2);
    for (const y of [13, 20]) { p(O, 3, y, 26, 6); p('#1c3566', 4, y + 1, 24, 4); for (let x = 5; x < 27; x += 4) { p('#4a5560', x, y + 1, 3, 4); p((x + y) % 3 ? '#6be39a' : '#ffd447', x + 1, y + 2); p('#5bd8e8', x + 1, y + 4); } } p(O, 14, 25, 4, 5); p('#ffd447', 15, 26, 2, 3);
  },
  ai(p, g) {   // AI: a screen that watches the board through a magnifying glass
    p(O, 1, 3, 25, 19); p('#e0d5ba', 2, 4, 23, 17); p('#fff8e6', 2, 4, 23, 1); p(O, 4, 6, 19, 13); p('#1c3566', 5, 7, 17, 11); p('#e0d5ba', 9, 22, 9, 3); p(O, 5, 25, 17, 3); p('#8f8367', 6, 25, 15, 2);
    for (const [x, y, c] of [[7, 9, '#e79bf2'], [12, 9, '#6be39a'], [7, 14, '#6be39a'], [12, 14, '#ffd447'], [17, 9, '#ffd447']]) p(c, x, y, 3, 3);
    for (const [c, d, w] of [[O, 0, 4], ['#d8361f', 1, 2]]) for (let k = 0; k < 6; k++) p(c, 23 + k + d, 22 + k + d, w, w); disc(g, O, 21, 19, 7); disc(g, '#ffd447', 21, 19, 6); disc(g, '#c8f3fb', 21, 19, 4.4); p('#6be39a', 19, 18, 2, 3); p('#6be39a', 22, 18, 2, 3); p('#fff8e6', 18, 16, 2, 1);
  },
  mind(p, g) {   // AGI: a glowing core with sparks on their way around it
    for (const [c, r] of [['#2d1a52', 15], ['#4b2f8a', 13], ['#8a3fb8', 10.5], ['#d43a7c', 8], ['#ff9cc4', 5.5], ['#fff8e6', 3]]) disc(g, c, 16, 16, r);
    for (let k = 0; k < 44; k++) { const a = k / 44 * 6.3; p(k % 11 < 8 ? '#5bd8e8' : '#fff8e6', Math.round(16 + 14.5 * Math.cos(a)), Math.round(16 + 6 * Math.sin(a) + 4 * Math.cos(a))); }
    for (const [x, y] of [[2, 12], [28, 18], [15, 25], [18, 6]]) { p('#5bd8e8', x, y, 3, 3); p('#fff8e6', x + 1, y + 1); }
  },
};
// The later versions of the AGI: the same core in other colours, with more sparks each time.
[['mind2', ['#0b3a38', '#1f7f73', '#36b9cd', '#8df1fb']], ['mind3', ['#4d0f16', '#c22a1c', '#f08a2c', '#ffd447']], ['mind4', ['#142a72', '#3f6df0', '#6be39a', '#d5ffd0']]].forEach(([id, colours], more) => {
  STAGE[id] = (p, g) => {
    colours.forEach((c, k) => disc(g, c, 16, 16, [15.5, 13, 9.5, 6][k])); disc(g, '#fff8e6', 16, 16, 3.5);
    for (let ring = 0; ring < more + 2; ring++) for (let k = 0; k < 44; k++) {
      const a = k / 44 * 6.3, t = ring * Math.PI / (more + 2), u = 14.5 * Math.cos(a), v = 5 * Math.sin(a);
      p(k % 11 < 8 ? '#8df1fb' : '#fff8e6', Math.round(16 + u * Math.cos(t) - v * Math.sin(t)), Math.round(16 + u * Math.sin(t) + v * Math.cos(t)));
    }
  };
});
export const stages = Object.fromEntries(Object.entries(STAGE).map(([id, draw]) => [id, sheet(32, draw)]));
tools.mind = stages.mind;

// Pictures of the boss attacks, and a white outline for tiles that hit its weak spot.
export const attackArt = {
  virus: tiles[SCANNER], mail: tiles[LOG], popup,
  heat: sheet(PX, p => { p('#1d1428', 8, 1, 8, 15); p('#1d1428', 6, 13, 12, 10); p('#fff8e6', 9, 2, 6, 14); p('#fff8e6', 7, 14, 10, 8); p('#e5432d', 11, 5, 2, 12); p('#e5432d', 8, 15, 8, 6); p('#ff9b98', 9, 16, 2, 2); }),
  drain: sheet(PX, p => { p('#1d1428', 2, 5, 13, 17); p('#1d1428', 6, 2, 5, 4); p('#c9d3d8', 7, 3, 3, 2); p('#6a5a78', 3, 6, 11, 15); p('#ffc928', 4, 17, 9, 3); p('#1d1428', 15, 6, 8, 12); p('#ff6b75', 18, 7, 2, 7); p('#ff6b75', 16, 12, 6, 2); p('#ff6b75', 17, 14, 4, 1); p('#ff6b75', 18, 15, 2, 1); }),
  lock: sheet(PX, p => { p('#1d1428', 5, 1, 14, 11); p('#c9d0d4', 7, 3, 10, 2); p('#c9d0d4', 7, 3, 2, 8); p('#c9d0d4', 15, 3, 2, 8); p('#1d1428', 3, 9, 18, 14); p('#f4f7f8', 4, 10, 16, 12); p('#1d1428', 11, 13, 2, 5); }),
  turn: sheet(PX, p => { p('#1d1428', 2, 2, 20, 20); p('#ffd447', 5, 5, 12, 3); p('#ffd447', 14, 5, 3, 10); p('#ffd447', 11, 13, 9, 2); p('#ffd447', 13, 15, 5, 2); p('#ffd447', 15, 17, 1, 2); p('#ffd447', 5, 5, 3, 13); }),
  fire: sheet(PX, p => { p('#1d1428', 4, 8, 16, 15); p('#1d1428', 8, 2, 8, 8); p('#e5432d', 5, 10, 14, 12); p('#e5432d', 9, 4, 5, 8); p('#ffb04a', 8, 13, 8, 9); p('#ffb04a', 11, 9, 3, 6); p('#fff2b0', 10, 17, 4, 5); }),
};
export const outline = Object.fromEntries([DISK, CHIP, JOY, TAPE, FAN, BAT, ...Object.values(NEW)].map(t => [t, sheet(PX + 4, (p, g) => {
  for (const [x, y] of [[0, 2], [4, 2], [2, 0], [2, 4], [1, 1], [3, 1], [1, 3], [3, 3]]) g.drawImage(tiles[t], x, y);
  g.globalCompositeOperation = 'source-in'; p('#ffffff', 0, 0, PX + 4, PX + 4);
})]));

// The pictures of the workshop, frame next to frame.
export const memeArt = Object.fromEntries(MEMES.map(({ id, frames = 1, draw }) => [id, sheet(MEME * frames, p => { for (let f = 0; f < frames; f++) draw((c, x, y, w, h) => p(c, x + f * MEME, y, w, h), f); }, MEME)]));

const urls = new WeakMap();
export function url(c) { if (!urls.has(c)) urls.set(c, c.toDataURL()); return urls.get(c); }
