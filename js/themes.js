// Look and sound of the sectors: every block of ten levels has its own kind, named in worlds.js.
// floor: the two board colours, always light, so that the dark outlines of the tiles stand out.
// line: colour of small marks on the ground, on: rectangles in one 26×26 cell. frame: one 8×8 tile of the screen border.
// jingle: scale steps played when the block starts, as long as there is no file for it.
import { sectorKind } from './levels.js';
export { WORLDS } from './worlds.js';
import { sheet, url } from './sprites.js';

const THEMES = {
  'Gartentor': { floor: ['#b7e08a', '#a9d67c'], line: '#93c566', on: [[3, 20, 1, 3], [5, 21, 1, 2]], jingle: [0, 4, 7],
    frame: p => { p('#fffaf0', 0, 0, 8, 8); p('#d9a45c', 0, 0, 8, 1); p('#d9a45c', 0, 0, 1, 8); p('#f2cf96', 1, 1, 7, 7); p('#fffaf0', 3, 3, 3, 3); },
    badge: p => { p('#a8642e', 1, 2, 3, 13); p('#a8642e', 12, 2, 3, 13); p('#ffd23f', 4, 6, 8, 2); p('#ffd23f', 4, 10, 8, 2); p('#5fae3c', 0, 14, 16, 2); } },
  'Blumenwiese': { floor: ['#c2e88f', '#b4de80'], line: '#e88ab0', on: [[3, 3, 2, 2], [21, 20, 2, 2]], jingle: [7, 4, 7, 9, 11],
    hello: 'Eine Blumenwiese! Hier wohnen viele Kaninchen.',
    frame: p => { p('#6ec04a', 0, 0, 8, 8); p('#ff7ab0', 1, 1, 3, 3); p('#ffd23f', 2, 2, 1, 1); p('#fffaf0', 5, 5, 2, 2); },
    badge: p => { p('#3fa04a', 7, 9, 2, 7); for (const [x, y] of [[4, 2], [9, 2], [2, 6], [11, 6], [6, 8]]) p('#ff7ab0', x, y, 4, 4); p('#ffd23f', 6, 5, 4, 4); } },
  'Möhrengarten': { floor: ['#e6d79a', '#dccb88'], line: '#c4ab62', on: [[4, 7, 7, 1], [15, 18, 7, 1]], jingle: [7, 7, 0, 7, 7, 0],
    hello: 'Ein Möhrengarten! Hier buddeln die Kaninchen.',
    frame: p => { p('#9a6238', 0, 0, 8, 8); p('#b87a48', 0, 0, 8, 1); p('#3fa04a', 2, 1, 4, 2); p('#ff8a2a', 2, 3, 4, 2); p('#ff8a2a', 3, 5, 2, 2); },
    badge: p => { p('#3fa04a', 5, 0, 2, 5); p('#6ec04a', 8, 0, 2, 5); p('#3fa04a', 3, 2, 10, 2); for (let k = 0; k < 11; k++) p(k % 4 === 3 ? '#d96a10' : '#ff8a2a', 4 + (k * 0.4 | 0), 5 + k, 8 - (k * 0.4 | 0) * 2, 1); } },
  'Heuboden': { floor: ['#f3dc92', '#ead07f'], line: '#cfa94e', on: [[4, 6, 6, 1], [15, 18, 6, 1]], jingle: [4, 2, 0, 2, 0],
    hello: 'Der Heuboden! Psst, hier schlafen Hunde.',
    frame: p => { p('#b87a40', 0, 0, 8, 8); p('#d99a58', 0, 1, 8, 5); p('#b87a40', 3, 0, 1, 8); },
    badge: p => { p('#e0b040', 1, 5, 14, 10); p('#ffd976', 1, 5, 14, 2); p('#b0802a', 4, 5, 1, 10); p('#b0802a', 11, 5, 1, 10); p('#e0b040', 4, 1, 8, 4); } },
  'Hundewiese': { floor: ['#aee3a0', '#a0d892'], line: '#7fbf72', on: [[4, 22, 2, 2], [3, 20, 1, 1], [6, 20, 1, 1]], jingle: [0, 7, 0, 7, 11],
    hello: 'Wuff, meine Lieblingswiese! Wir spielen Ball.',
    frame: p => { p('#4fa85a', 0, 0, 8, 8); p('#fffaf0', 2, 4, 4, 3); p('#fffaf0', 1, 2, 2, 2); p('#fffaf0', 5, 2, 2, 2); },
    badge: p => { p('#e8394a', 3, 3, 10, 10); p('#e8394a', 5, 1, 6, 14); p('#e8394a', 1, 5, 14, 6); p('#fffaf0', 7, 1, 2, 14); p('#ff8f8f', 4, 3, 2, 3); } },
  'Dächer': { floor: ['#f6c9a4', '#eebb93'], line: '#d99a6e', on: [[0, 25, 26, 1], [12, 13, 1, 12]], jingle: [7, 9, 7, 4, 2],
    hello: 'Hoch auf die Dächer! Hier singen die Katzen.',
    frame: p => { p('#c9563c', 0, 0, 8, 8); p('#e8795c', 0, 0, 3, 3); p('#e8795c', 4, 0, 3, 3); p('#e8795c', 2, 4, 3, 3); p('#e8795c', 6, 4, 2, 3); },
    badge: p => { for (let k = 0; k < 8; k++) p('#c9563c', 7 - k, 1 + k, 2 + k * 2, 1); p('#ffe0b8', 2, 9, 12, 7); p('#5fb8e8', 4, 11, 3, 3); p('#8a5a34', 9, 11, 3, 5); p('#c9563c', 11, 1, 3, 4); } },
  'Hühnerhof': { floor: ['#fbe6a2', '#f3da8c'], line: '#dcb95c', on: [[5, 5, 3, 1], [17, 17, 3, 1]], jingle: [0, 2, 4, 7, 11, 14],
    hello: 'Piep, piep! Hier wohnen die Küken.',
    frame: p => { p('#d9a45c', 0, 0, 8, 8); p('#f2cf96', 1, 1, 2, 6); p('#f2cf96', 5, 1, 2, 6); p('#a8703a', 0, 3, 8, 1); },
    badge: p => { p('#fffaf0', 4, 1, 8, 14); p('#fffaf0', 2, 4, 12, 9); p('#e2d3bd', 4, 13, 8, 2); p('#fffaf0', 4, 3, 8, 9); p('#ffd23f', 5, 6, 2, 2); p('#ffd23f', 9, 9, 2, 2); } },
  'Windmühle': { floor: ['#bfe6f5', '#aedcf0'], line: '#8cc4de', on: [[4, 8, 8, 1], [14, 19, 8, 1]], jingle: [0, 4, 7, 11, 7, 11, 14],
    hello: 'Die Windmühle! Alle Windräder drehen sich.',
    frame: p => { ['#ff8f8f', '#ffd23f', '#9be8a8', '#8fc0ff'].forEach((c, k) => { for (let y = 0; y < 8; y++) { p(c, (k * 2 + y) % 8, y, 1, 1); p(c, (k * 2 + y + 1) % 8, y, 1, 1); } }); },
    badge: p => { p('#a8642e', 5, 7, 6, 9); p('#fffaf0', 7, 1, 2, 13); p('#fffaf0', 1, 6, 14, 2); p('#e8394a', 7, 6, 2, 2); p('#5a3018', 7, 12, 2, 4); } },
  'Spielplatz': { floor: ['#f9e2b0', '#f2d69c'], line: '#d9b56a', on: [[6, 6, 1, 1], [18, 9, 1, 1], [10, 19, 1, 1]], jingle: [0, 0, 7, 7, 9, 9, 7],
    hello: 'Der Spielplatz! Wippen macht zu zweit Spaß.',
    frame: p => { p('#2f7fe0', 0, 0, 8, 8); p('#ffd23f', 0, 0, 4, 4); p('#ffd23f', 4, 4, 4, 4); },
    badge: p => { for (let k = 0; k < 6; k++) p('#e8394a', 8 - k, 9 + k, 1 + k * 2, 1); for (let k = 0; k < 14; k++) p('#2f7fe0', 1 + k, 11 - (k >> 1), 2, 2); } },
  'Festhügel': { floor: ['#cdb8f2', '#c1a9ec'], line: '#a585dc', on: [[5, 5, 2, 2], [19, 18, 2, 2]], jingle: [0, 4, 7, 4, 7, 11, 14],
    hello: 'Der Festhügel! Hörst du das? Was für ein Krach!',
    frame: p => { p('#6a4fb8', 0, 0, 8, 8); p('#ffd23f', 1, 1, 2, 2); p('#ff7ab0', 5, 1, 2, 2); p('#8fe0ff', 3, 5, 2, 2); },
    badge: p => { p('#5fae3c', 0, 11, 16, 5); p('#5fae3c', 3, 9, 10, 2); p('#ffd23f', 7, 1, 2, 8); p('#e8394a', 9, 1, 5, 4); } },
};

// Finished theme of a sector: floor and frame drawn once per kind.
const ready = {};
export function theme(s) {
  const kind = sectorKind(s), t = THEMES[kind];
  return ready[kind] ||= { ...t, frame: url(sheet(8, t.frame)), badge: url(sheet(16, t.badge)),
    cells: t.floor.map(c => sheet(26, p => { p(c, 0, 0, 26, 26); for (const r of t.on) p(t.line, ...r); })) };
}
