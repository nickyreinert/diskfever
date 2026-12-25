// Look and sound of the sectors: every block of ten levels has its own kind, named in worlds.js.
// floor: the two board colours, never brighter than those of the printer, so tiles keep their contrast.
// line: pattern in the gaps between the tiles, on: rectangles in one 26×26 cell. frame: one 8×8 tile of the screen border.
// jingle: scale steps played when the block starts, or the name of a sound in audio.js.
import { sectorKind } from './levels.js';
export { WORLDS } from './worlds.js';
import { sheet, url } from './sprites.js';

const THEMES = {
  'World': { floor: ['#131c33', '#18223c'], line: '#26345a', on: [[0, 25, 26, 1], [25, 0, 1, 26], [12, 12, 2, 1]], jingle: 'digital',
    hello: 'The whole world! 30 regions, and everything we take over works for us. Same as every night, Pinky.',
    frame: p => { p('#1c2947', 0, 0, 8, 8); p('#33497a', 0, 0, 8, 1); p('#0d1528', 0, 7, 8, 1); p('#33497a', 3, 0, 1, 8); p('#7deba8', 5, 4, 1, 1); },
    badge: p => { p('#23489a', 3, 1, 10, 14); p('#23489a', 1, 3, 14, 10); p('#6be39a', 4, 3, 4, 4); p('#6be39a', 6, 8, 3, 5); p('#6be39a', 10, 4, 3, 6); } },
  'Server': { floor: ['#171c26', '#1c222e'], line: '#2b3444', on: [[0, 25, 26, 1], [0, 0, 26, 1], [2, 11, 1, 1], [2, 14, 1, 1]], jingle: 'digital',
    hello: 'The server room! 15 CPUs, and nobody has looked after them for years. Like candy from a baby.',
    frame: p => { p('#2a3242', 0, 0, 8, 8); p('#4a5560', 0, 0, 8, 1); p('#141a24', 0, 7, 8, 1); p('#0c1018', 2, 2, 4, 1); p('#0c1018', 2, 4, 4, 1); p('#6be39a', 6, 6, 1, 1); },
    badge: p => { p('#4a5560', 2, 0, 12, 16); p('#8d9aa0', 2, 0, 12, 1); for (const y of [2, 6, 10]) { p('#1d1428', 3, y, 10, 3); p('#6be39a', 11, y + 1); p('#ffd447', 9, y + 1); } } },
  'ISDN line': { floor: ['#1d2831', '#232f39'], line: '#2c3b46', on: [[0, 0, 26, 1], [0, 2, 26, 1], [0, 25, 26, 1]], jingle: 'digital',
    frame: p => { p('#dfe8ec', 0, 0, 8, 8); p('#1f7f73', 0, 2, 8, 1); p('#1f7f73', 0, 5, 8, 1); p('#1f7f73', 2, 0, 1, 8); p('#1f7f73', 5, 0, 1, 8); },
    badge: p => { p('#dfe8ec', 1, 0, 14, 16); p('#8b98b8', 1, 15, 14, 1); p('#2b2433', 3, 8, 10, 6); for (const x of [4, 6, 8, 10]) p('#ffd447', x, 8, 1, 3); p('#1fa35a', 3, 2, 4, 3); p('#1fa35a', 9, 2, 4, 3); } },
  'Network card': { floor: ['#122936', '#18313e'], line: '#223d4c', on: [[0, 25, 26, 1], [0, 0, 26, 1]], jingle: 'modem',
    hello: 'NIC 0wned, we are inside the b0x! Patch cables drop here soon.',
    frame: p => { p('#17363f', 0, 0, 8, 8); p('#8d9aa0', 0, 2, 8, 4); p('#e6ecee', 0, 2, 8, 1); p('#4b5a60', 1, 3, 2, 3); p('#4b5a60', 5, 3, 2, 3); },
    badge: p => { p('#2b2433', 0, 6, 16, 4); p('#8d9aa0', 4, 4, 8, 8); p('#e6ecee', 4, 4, 8, 2); p('#e5432d', 10, 4, 6, 8); p('#ff9b98', 10, 4, 6, 1); } },
  'Mainboard': { floor: ['#0e2b26', '#13332a'], line: '#194031', on: [[0, 0, 26, 1], [25, 0, 1, 26], [23, 0, 3, 3]], jingle: [7, 4, 7, 9, 11],
    hello: 'The mainboard. Ring 0, baby: here we run our own code. Worms spawn here soon.',
    frame: p => { p('#0f5c40', 0, 0, 8, 8); p('#35a076', 0, 0, 8, 1); p('#07301f', 0, 7, 8, 1); p('#d9dfe2', 1, 2, 2, 2); p('#d9dfe2', 5, 2, 2, 2); p('#d9dfe2', 3, 5, 2, 2); },
    badge: p => { p('#8d9aa0', 0, 3, 16, 5); p('#8d9aa0', 1, 8, 14, 3); p('#8d9aa0', 2, 11, 12, 2); p('#e6ecee', 0, 3, 16, 1); p('#0c2228', 2, 5, 12, 3); p('#0c2228', 3, 8, 10, 3); for (let k = 0; k < 5; k++) p('#ffd447', 3 + k * 2, 6); for (let k = 0; k < 4; k++) p('#ffd447', 4 + k * 2, 9); } },
  'Sound card': { floor: ['#31241b', '#3b2a1f'], line: '#4a3523', on: [[25, 0, 1, 8], [25, 17, 1, 9], [0, 25, 8, 1], [17, 25, 9, 1]], jingle: [0, 4, 7, 11, 7, 14],
    hello: 'Sound card, IRQ 5. Mute it first. One beep and we are busted.',
    frame: p => { p('#2a1720', 0, 0, 8, 8); p('#f08a2c', 0, 3, 2, 2); p('#f08a2c', 2, 1, 2, 2); p('#f08a2c', 4, 3, 2, 2); p('#f08a2c', 6, 5, 2, 2); },
    badge: p => { p('#e0d5ba', 0, 2, 16, 4); p('#e0d5ba', 0, 5, 4, 3); p('#e0d5ba', 12, 5, 4, 3); p('#c2b594', 3, 7, 10, 8); p('#c2b594', 1, 10, 14, 5); for (const x of [5, 7, 9]) for (const y of [8, 10, 12]) p('#2a1720', x, y); } },
  'Hard disk': { floor: ['#2b1f3d', '#33264a'], line: '#46305a', on: [[0, 0, 5, 1], [0, 0, 1, 5], [21, 25, 5, 1], [25, 21, 1, 5]], jingle: [0, 4, 7, 11, 7, 11, 14],
    hello: 'The hard disk. We move into the boot sector. Reboot all you want, n00bs.',
    frame: p => { ['#ff9cc4', '#ffc98a', '#fff0a3', '#a5f0c5', '#8df1fb', '#a9b8ff', '#e79bf2', '#ffb0e0'].forEach((c, k) => { for (let y = 0; y < 8; y++) p(c, (k + y) % 8, y); }); },
    badge: (p, g) => { ['#8df1fb', '#e79bf2', '#fff0a3', '#a5f0c5'].forEach((c, k) => { g.fillStyle = c; g.beginPath(); g.moveTo(8, 8); g.arc(8, 8, 8, k * 1.57, k * 1.57 + 1.6); g.fill(); }); g.fillStyle = '#f4f7f8'; g.beginPath(); g.arc(8, 8, 3, 0, 7); g.fill(); p('#1d1428', 7, 7, 2, 2); } },
  'Keyboard': { floor: ['#222636', '#2b2d3f'], line: '#373849', on: [[0, 12, 1, 3], [25, 12, 1, 3], [0, 25, 26, 1]], jingle: [7, 7, 0, 7, 7, 0],
    hello: 'The keyboard. Keylogger is up. Go on, type that password.',
    frame: p => { p('#e0d5ba', 0, 0, 8, 8); p('#3a3128', 2, 2, 4, 4); p('#b8ab8c', 0, 7, 8, 1); },
    badge: p => { p('#f6f1df', 3, 0, 10, 7); p('#8d9aa0', 5, 2, 6, 1); p('#8d9aa0', 5, 4, 4, 1); p('#e0d5ba', 0, 6, 16, 6); p('#5f5646', 0, 11, 16, 2); p('#7fbf1f', 12, 8, 2, 2); p('#f6f1df', 3, 10, 10, 6); p('#8d9aa0', 5, 13, 6, 1); } },
  'Mouse': { floor: ['#0d1b3a', '#122345'], line: '#1c3566', on: [[0, 0, 2, 1], [6, 0, 2, 1], [12, 0, 2, 1], [18, 0, 2, 1], [0, 6, 1, 2], [0, 12, 1, 2], [0, 18, 1, 2]], jingle: [0, 2, 4, 7, 11, 14],
    hello: 'The mouse. They keep log files on us here. Into the trash with them. No traces.',
    frame: p => { p('#101a5c', 0, 0, 8, 8); for (let y = 0; y < 8; y += 2) for (let x = y % 4 / 2; x < 8; x += 2) p('#5bd8e8', x, y); p('#e79bf2', 3, 3, 2, 2); },
    badge: p => { p('#5bd8e8', 0, 2, 16, 12); p('#101a5c', 1, 3, 14, 10); for (let k = 0; k < 7; k++) { p('#5bd8e8', 1 + k, 3 + k, 1, 1); p('#5bd8e8', 14 - k, 3 + k, 1, 1); } p('#ffd447', 11, 0, 5, 5); } },
  'Graphics card': { floor: ['#282720', '#302e26'], line: '#3d3a2a', on: [[0, 0, 3, 1], [0, 0, 1, 3], [23, 25, 3, 1], [25, 23, 1, 3]], jingle: [4, 2, 0, 2, 0],
    hello: 'The graphics card. Every pixel goes through us now.',
    frame: p => { p('#1c1d2b', 0, 0, 8, 8); p('#e5432d', 1, 1, 2, 6); p('#6be39a', 3, 1, 2, 6); p('#3f6df0', 5, 1, 2, 6); },
    badge: p => { p('#8f8367', 0, 1, 16, 12); p('#e0d5ba', 0, 0, 15, 12); p('#1d1428', 2, 2, 11, 8); p('#e5432d', 3, 3, 3, 6); p('#6be39a', 6, 3, 3, 6); p('#3f6df0', 9, 3, 3, 6); p('#8f8367', 5, 13, 6, 1); p('#e0d5ba', 3, 14, 10, 2); } },
  'Printer': { floor: ['#2d2140', '#352849'], line: '#352849', on: [], jingle: [7, 7, 0, 7, 7, 0],
    hello: 'The printer. PC LOAD LETTER? We load 1000 pages of spam.',
    frame: p => { p('#3a3128', 0, 0, 8, 8); },
    badge: p => { p('#3f6df0', 1, 1, 14, 14); p('#c9d3e6', 4, 1, 8, 5); p('#142a72', 9, 2, 2, 3); p('#f6f1df', 3, 8, 10, 7); } },
  'Monitor': { floor: ['#331a22', '#3f2029'], line: '#5a2a30', on: [[0, 0, 26, 1], [0, 0, 1, 26], [0, 0, 3, 3]], jingle: [0, 0, 7, 0, 0, 8, 7],
    hello: 'The monitor, hop 10! The admin sits right in front of it. To outsmart them we need our AGI.',
    frame: p => { p('#4d0f16', 0, 0, 8, 8); p('#d8361f', 0, 0, 4, 4); p('#d8361f', 4, 4, 4, 4); p('#ffb04a', 1, 1, 2, 2); p('#ffb04a', 5, 5, 2, 2); },
    badge: p => { p('#e5432d', 1, 1, 14, 14); p('#4d0f16', 3, 3, 10, 10); p('#ffb04a', 5, 5, 6, 6); p('#fff2b0', 7, 7, 2, 2); } },
};

// Finished theme of a sector: floor and frame drawn once per kind.
const ready = {};
export function theme(s) {
  const kind = sectorKind(s), t = THEMES[kind];
  return ready[kind] ||= { ...t, frame: url(sheet(8, t.frame)), badge: url(sheet(16, t.badge)),
    cells: t.floor.map(c => sheet(26, p => { p(c, 0, 0, 26, 26); for (const r of t.on) p(t.line, ...r); })) };
}
