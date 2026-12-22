// Pictures of the map: nodes, the token of the player, the ten places of the PC in the order of the worlds, and the parts that nodes sit on.
import { sheet } from './sprites.js';

const O = '#1d1428';   // outline
const plate = (p, col, lit, dark) => { p(O, 1, 0, 18, 20); p(O, 0, 1, 20, 18); p(col, 1, 1, 18, 18); p(lit, 1, 1, 18, 1); p(lit, 1, 1, 1, 18); p(dark, 1, 18, 18, 1); p(dark, 18, 1, 1, 18); };
const chevron = (p, c, y, up) => { for (let k = 0; k < 5; k++) for (const x of [9 - k, 9 + k]) p(c, x, up ? y + k : y - k, 2, 2); };
const NODE = {
  normal(p) { p(O, 6, 3, 8, 14); p(O, 3, 6, 14, 8); p(O, 4, 4, 12, 12); p('#c8923a', 6, 4, 8, 12); p('#c8923a', 4, 6, 12, 8); p('#c8923a', 5, 5, 10, 10); p('#ffe0a0', 6, 4, 8, 1); p('#ffe0a0', 5, 5, 1, 4); p(O, 8, 7, 4, 6); p(O, 7, 8, 6, 4); },
  hot(p) { plate(p, '#c22a1c', '#ff8a70', '#6d1008'); chevron(p, '#fff2b0', 4, true); chevron(p, '#fff2b0', 9, true); },
  cool(p) { plate(p, '#23689a', '#8df1fb', '#0f3350'); chevron(p, '#e4fbff', 12); },
  repair(p) { plate(p, '#1f7f4a', '#7deba8', '#0a3d23'); for (let k = 0; k < 7; k++) p('#e6ecee', 5 + k, 13 - k, 3, 3); p('#e6ecee', 10, 4, 3, 5); p('#e6ecee', 11, 7, 5, 3); p('#e6ecee', 14, 6, 2, 2); p('#8d9aa0', 5, 15, 3, 1); },
  trader(p) { plate(p, '#6a2f86', '#d9a2ee', '#33123f'); p('#7a4a05', 6, 4, 8, 12); p('#7a4a05', 4, 6, 12, 8); p('#ffc928', 6, 5, 8, 10); p('#ffc928', 5, 6, 10, 8); p('#fff2b0', 6, 5, 7, 1); p('#7a4a05', 9, 7, 2, 6); },
  mystery(p) { plate(p, '#3b3350', '#9a8fb8', '#1d1830'); for (const [x, y, w, h] of [[7, 4, 6, 2], [6, 5, 2, 3], [12, 5, 2, 4], [10, 9, 3, 2], [9, 10, 2, 3], [9, 14, 2, 2]]) p('#fff8e6', x, y, w, h); },
  bonus(p) { plate(p, '#1f7f73', '#7fe0d2', '#0b3a38'); for (const [x, y, w, h] of [[9, 4, 2, 3], [8, 6, 4, 3], [4, 8, 12, 2], [6, 10, 8, 2], [6, 12, 3, 2], [11, 12, 3, 2], [5, 14, 2, 1], [13, 14, 2, 1]]) p('#ffd447', x, y, w, h); },
  new(p) { plate(p, '#e0d5ba', '#fff8e6', '#8f8367'); p('#d8361f', 8, 4, 4, 8); p('#d8361f', 8, 14, 4, 3); },
};
export const nodes = Object.fromEntries(Object.entries(NODE).map(([k, draw]) => [k, sheet(20, draw)]));
// The player: a small PC that travels along the traces.
export const token = sheet(16, p => {
  p(O, 1, 0, 14, 12); p('#efe5c9', 2, 1, 12, 10); p(O, 3, 2, 10, 8); p('#36a596', 4, 3, 8, 6); p('#fff8e6', 5, 4, 2, 2); p('#fff8e6', 9, 4, 2, 2); p('#fff8e6', 6, 7, 4, 1);
  p(O, 0, 12, 16, 4); p('#efe5c9', 1, 13, 14, 2); p('#d8361f', 11, 13, 2, 1);
});
export const plug = sheet(24, p => { p('#5d5169', 11, 0, 3, 8); p(O, 5, 7, 15, 11); p('#5d5169', 6, 8, 13, 9); p('#8f7aa8', 6, 8, 13, 1); p('#d9dfe2', 8, 18, 2, 5); p('#d9dfe2', 15, 18, 2, 5); });
export const tick = sheet(10, p => { for (const [c, d] of [[O, 1], ['#9ff0c4', 0]]) for (const [x, y] of [[1, 4], [2, 5], [3, 6], [4, 5], [5, 4], [6, 3], [7, 2]]) p(c, x - d, y - d, 1 + d * 2, 2 + d * 2); });   // a clean win
export const layers = sheet(24, p => { for (const [x, y, c, l] of [[8, 2, '#5d4a78', '#8f7aa8'], [2, 8, '#d9a24a', '#ffe0a0']]) { p(O, x - 1, y - 1, 15, 15); p(c, x, y, 13, 13); p(l, x, y, 13, 1); p(l, x, y, 1, 13); } });   // two layers of tiles

const cream = (p, x, y, w, h) => { p(O, x - 1, y - 1, w + 2, h + 2); p('#e0d5ba', x, y, w, h); p('#fff8e6', x, y, w, 1); p('#b8ab8c', x, y + h - 2, w, 2); };
export const PLACE_W = 44, PLACE_H = 28;
export const places = [
  p => {   // power supply with its fan, boot drive with a disk halfway in
    p(O, 0, 2, 18, 24); p('#9fb0b8', 1, 3, 16, 22); p('#e6ecee', 1, 3, 16, 1); p(O, 4, 5, 10, 12); p(O, 3, 7, 12, 8); p('#c9d3d8', 8, 6, 2, 10); p('#c9d3d8', 4, 10, 10, 2); p('#ffd447', 3, 20, 5, 3); p('#e5432d', 12, 20, 3, 3);
    cream(p, 20, 6, 23, 18); p(O, 23, 11, 17, 3); p('#3f6df0', 26, 13, 12, 8); p('#7fa4ff', 26, 13, 12, 1); p('#c9d3e6', 29, 17, 6, 4); p('#6be39a', 22, 19, 2, 2);
  },
  p => {   // serial port, a mouse and a small modem on it
    p(O, 9, 0, 26, 10); p('#8d9aa0', 10, 1, 24, 8); p('#e6ecee', 10, 1, 24, 1); p('#0c2228', 13, 3, 18, 5); for (let k = 0; k < 5; k++) p('#ffd447', 14 + k * 4, 4); for (let k = 0; k < 4; k++) p('#ffd447', 16 + k * 4, 6);
    p('#b8ab8c', 14, 10, 2, 3); p('#b8ab8c', 8, 12, 8, 2); p('#b8ab8c', 8, 12, 2, 3); p('#b8ab8c', 28, 10, 2, 7);
    p(O, 2, 14, 14, 14); p('#e0d5ba', 3, 15, 12, 12); p('#fff8e6', 3, 15, 12, 1); p('#8f8367', 3, 20, 12, 1); p('#8f8367', 8, 15, 2, 5);
    cream(p, 20, 17, 23, 8); p('#2a1720', 22, 19, 19, 3); for (let k = 0; k < 5; k++) p(k % 2 ? '#5e2028' : '#ff4b2e', 23 + k * 4, 20, 2, 1);
  },
  p => {   // printer with endless paper
    p(O, 9, 0, 26, 12); p('#f6f1df', 10, 0, 24, 11); for (let y = 1; y < 11; y += 3) { p('#8d9aa0', 11, y); p('#8d9aa0', 32, y); p('#8d9aa0', 14, y, 14 - y, 1); }
    cream(p, 2, 11, 40, 12); p(O, 7, 14, 30, 2); p('#7fbf1f', 37, 18, 2, 2); p('#f6f1df', 9, 19, 26, 9); p('#8d9aa0', 13, 22, 16, 1); p('#8d9aa0', 13, 25, 10, 1);
  },
  p => {   // monitor on its graphics card
    p(O, 8, 19, 36, 9); p('#1fa35a', 9, 20, 34, 6); p('#6be39a', 9, 20, 34, 1); for (let x = 13; x < 40; x += 2) p('#ffd447', x, 25, 1, 2); p('#4a4358', 34, 21, 6, 3);
    cream(p, 3, 1, 27, 19); p(O, 6, 4, 21, 13); ['#e5432d', '#ffd447', '#6be39a', '#36b9cd', '#3f6df0', '#b04ac4'].forEach((c, k) => p(c, 7 + k * 3, 5, 4, 11)); p('#fff8e6', 8, 6, 3, 1);
  },
  p => {   // network card on a black cable, a terminator on each end
    p(O, 9, 0, 26, 16); p('#1fa35a', 10, 1, 24, 13); p('#6be39a', 10, 1, 24, 1); for (let x = 13; x < 32; x += 2) p('#ffd447', x, 13, 1, 2); p('#4a4358', 13, 4, 8, 6);
    p(O, 3, 19, 38, 6); p('#5d5169', 3, 20, 38, 2); p('#8d9aa0', 24, 5, 7, 20); p('#e6ecee', 24, 5, 7, 1); p('#4b5a60', 26, 8, 3, 8); p('#e6ecee', 25, 18, 5, 1);
    for (const x of [0, 36]) { p(O, x, 15, 8, 13); p('#8d9aa0', x + 1, 16, 6, 11); p('#e8394a', x + 1, 18, 6, 7); p('#ffb3b0', x + 1, 18, 6, 1); }
  },
  p => {   // phone on top of a modem with its lamps
    p(O, 6, 0, 32, 8); p('#8f3a5c', 7, 1, 30, 4); p('#8f3a5c', 7, 4, 7, 3); p('#8f3a5c', 30, 4, 7, 3); p('#d97a9c', 7, 1, 30, 1); p(O, 12, 6, 20, 9); p('#8f3a5c', 13, 7, 18, 8); for (const x of [17, 21, 25]) for (const y of [8, 10, 12]) p('#fff8e6', x, y, 2, 1);
    cream(p, 2, 15, 40, 11); p('#2a1720', 5, 18, 34, 5); [1, 1, 0, 1, 0, 1, 1].forEach((on, k) => p(on ? '#ff4b2e' : '#5e2028', 7 + k * 4, 19, 2, 3)); p('#6be39a', 35, 19, 2, 3); p(O, 6, 27, 5, 1); p(O, 33, 27, 5, 1);
  },
  p => {   // mailbox with the flag up and a letter
    p('#7a3a12', 20, 18, 4, 10); p(O, 7, 4, 28, 16); p('#3f6df0', 8, 7, 26, 12); p('#3f6df0', 10, 5, 22, 3); p('#7fa4ff', 10, 5, 22, 1); p('#142a72', 9, 8, 9, 10);
    p('#f6f1df', 1, 10, 13, 8); p('#c9bfa2', 1, 17, 13, 1); for (let k = 0; k < 5; k++) { p('#8f8367', 2 + k, 11 + k); p('#8f8367', 12 - k, 11 + k); } p('#e5432d', 36, 1, 6, 4); p('#e5432d', 35, 1, 2, 11);
  },
  (p, g) => {   // open drive tray with a shiny disc
    cream(p, 3, 1, 38, 11); p(O, 6, 5, 32, 4); p('#6be39a', 35, 10, 3, 1); p(O, 8, 9, 28, 18); p('#c2b594', 9, 9, 26, 17);
    const disc = (c, r, a = 0, b = 6.3) => { g.fillStyle = c; g.beginPath(); g.moveTo(22, 17); g.arc(22, 17, r, a, b); g.fill(); };
    disc('#4a5560', 9.5); disc('#d9e3e8', 8.5); ['#8df1fb', '#e79bf2', '#fff0a3'].forEach((c, k) => { disc(c, 8.5, k * 0.4 - 1, k * 0.4 - 0.6); disc(c, 8.5, k * 0.4 + 2.1, k * 0.4 + 2.5); }); disc('#f4f7f8', 3); disc(O, 1.2);
  },
  p => {   // the white box on the wall: two channels, two cables
    p('#8d9aa0', 13, 20, 2, 8); p('#1f7f73', 29, 20, 2, 8); p(O, 5, 1, 34, 21); p('#f4f7f8', 6, 2, 32, 19); p('#c9d3d8', 6, 19, 32, 2);
    for (const x of [10, 26]) { p('#6be39a', x + 2, 5, 4, 2); p(O, x, 10, 8, 7); for (const k of [1, 3, 5]) p('#ffd447', x + k, 10, 1, 3); } p('#1f7f73', 21, 4, 1, 13);
  },
  p => {   // memory modules next to the glowing processor
    for (const x of [1, 8]) { p(O, x - 1, 1, 7, 27); p('#1f7f73', x, 2, 5, 25); for (let y = 4; y < 24; y += 5) p('#4a4358', x + 1, y, 3, 4); p('#ffd447', x + 4, 3, 1, 22); }
    p(O, 16, 1, 28, 26); p('#8a1a14', 17, 2, 26, 24); p('#e5432d', 17, 2, 26, 1); for (let k = 0; k < 5; k++) { p('#c9d3d8', 20 + k * 4, 5, 2, 18); p('#ffb04a', 22 + k * 4, 5, 2, 18); } p(O, 24, 9, 13, 10); p('#ffd447', 25, 10, 11, 8); p('#fff8e6', 28, 12, 5, 4);
  },
].map(draw => sheet(PLACE_W, draw, PLACE_H));

// Trainer modules: the cartridge, also the mark of a level that was won with one, the hatch on the map, and the attic behind it.
const cart = (p, x, y) => { p(O, x, y + 1, 16, 12); p('#b04a2c', x + 1, y + 2, 14, 10); p('#e58a5c', x + 1, y + 2, 14, 1); p('#f6f1df', x + 3, y + 4, 10, 5); p(O, x + 4, y + 6, 8, 1); p(O, x + 3, y + 12, 10, 3); for (let k = 0; k < 4; k++) p('#ffd447', x + 4 + k * 2, y + 13, 1, 2); };
export const cartridge = sheet(16, p => cart(p, 0, 0));
export const hatch = lit => sheet(30, p => {
  p(O, 0, 0, 30, 16); p('#7a5230', 1, 1, 28, 14); for (const y of [5, 10]) p('#5a3a20', 1, y, 28, 1); p('#a87848', 1, 1, 28, 1); p('#c9d3d8', 14, 8, 2, 5);
  if (lit) { p('#ffd447', 1, 14, 28, 1); p('#fff2b0', 6, 14, 18, 1); }
}, 16);
export const attic = full => sheet(96, p => {
  p('#2a1c1a', 0, 0, 96, 64);
  for (const x of [22, 40, 58, 76]) p('#3b2723', x, 0, 2, 50);
  for (let k = 0; k < 40; k++) { p('#171018', 0, k, 40 - k, 1); p('#171018', 56 + k, k, 40, 1); }   // the roof
  p('#8df1fb', 43, 6, 12, 10); p('#dffbff', 44, 7, 4, 8); p(O, 48, 6, 2, 10); p(O, 43, 10, 12, 2);   // window
  p('#4a3028', 0, 50, 96, 14); p('#5e3f34', 0, 50, 96, 1); for (const y of [54, 59]) p('#3b2723', 0, y, 96, 1);
  p(O, 4, 36, 20, 16); p('#a87848', 5, 37, 18, 14); p('#c99a62', 5, 37, 18, 2); p('#7a5230', 13, 37, 2, 14); p('#c22436', 8, 33, 11, 4);   // box of clothes
  p(O, 30, 46, 62, 4); p('#7a5230', 31, 47, 60, 2); p(O, 33, 50, 3, 12); p(O, 86, 50, 3, 12);   // desk
  p(O, 40, 20, 26, 20); p('#8f8367', 41, 21, 24, 18); p(O, 43, 23, 17, 14); p('#3a49b8', 44, 24, 15, 12); p('#a9b4ff', 46, 26, 8, 1); p('#a9b4ff', 46, 28, 5, 1); p('#a9b4ff', 46, 30); p('#ff4b2e', 62, 34, 2, 2);   // television
  p(O, 34, 40, 36, 7); p('#c2b594', 35, 41, 34, 5); p('#e0d5ba', 35, 41, 34, 1); for (let k = 0; k < 10; k++) for (const y of [42, 44]) p('#5a4a3a', 37 + k * 2, y); p('#d8361f', 65, 42, 2, 1);   // home computer
  if (full) { cart(p, 74, 31); p('#fff2b0', 71, 33, 2, 1); p('#fff2b0', 91, 36, 2, 1); p('#fff2b0', 81, 28, 1, 2); }
}, 64);

// What nodes sit on: a part that belongs to the place, a bit wider than the node. Quiet colours, the node is what counts.
export const SOCKET_W = 34, SOCKET_H = 20;
const M = '#8d9aa0', D = '#4b5a60';
export const sockets = [
  p => { p(O, 0, 2, 34, 16); p('#8f8367', 1, 3, 32, 14); p('#b8ab8c', 1, 3, 32, 1); for (const x of [2, 29]) for (const y of [5, 9, 13]) p('#ffd447', x, y, 3, 2); },   // power connector
  p => { p(O, 0, 3, 34, 14); p(M, 1, 4, 32, 12); p('#e6ecee', 1, 4, 32, 1); for (const x of [2, 29]) { p(D, x, 8, 3, 4); p('#e6ecee', x, 9, 3, 1); } },   // serial plug with two screws
  p => { p(O, 0, 1, 34, 18); p('#c9bfa2', 1, 2, 32, 16); for (const x of [2, 29]) for (const y of [3, 8, 13]) p('#3a3128', x, y, 3, 3); },   // paper guide
  p => { p(O, 1, 2, 32, 16); p('#3b3350', 2, 3, 30, 14); for (const y of [4, 8, 12]) { p(M, 0, y, 4, 2); p(M, 30, y, 4, 2); } },   // memory chip of the graphics card
  p => { p(O, 0, 5, 34, 10); p(M, 0, 6, 34, 8); p('#e6ecee', 0, 6, 34, 1); for (const x of [2, 29]) p(D, x, 6, 2, 8); },   // coax connector
  p => { p(O, 0, 2, 34, 16); p('#c2b594', 1, 3, 32, 14); for (const x of [2, 29]) { p('#ff4b2e', x, 5, 3, 3); p('#5e2028', x, 11, 3, 3); } },   // lamps
  p => { p(O, 0, 3, 34, 14); p('#f6f1df', 1, 4, 32, 12); for (let k = 0; k < 6; k++) { p('#8f8367', 1 + k, 4 + k); p('#8f8367', 32 - k, 4 + k); } p('#c9bfa2', 1, 15, 32, 1); },   // envelope
  p => { for (const [x, w, y, h] of [[4, 26, 0, 20], [1, 32, 4, 12], [2, 30, 2, 16]]) p(O, x, y, w, h); p('#c9d3d8', 3, 3, 28, 14); p('#c9d3d8', 2, 5, 30, 10); p('#8df1fb', 2, 7, 5, 2); p('#e79bf2', 27, 11, 5, 2); },   // disc
  p => { p(O, 0, 2, 34, 16); p('#dfe8ec', 1, 3, 32, 14); for (const x of [2, 29]) { p('#1f7f73', x, 5, 3, 10); p('#ffd447', x + 1, 6, 1, 8); } },   // wall jack
  p => { p(O, 1, 1, 32, 18); p('#5a2a30', 2, 2, 30, 16); for (let k = 0; k < 4; k++) { p('#ffb04a', 0, 3 + k * 4, 4, 2); p('#ffb04a', 30, 3 + k * 4, 4, 2); } },   // processor socket
].map(draw => sheet(SOCKET_W, draw, SOCKET_H));
