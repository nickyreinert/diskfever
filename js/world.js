// The world of act three: 30 regions on one map. The coast lines come from Natural Earth (public domain), Miller projection, one letter per cell.
import { WORLD } from './engine.js';

// name, what its PCs do for us from then on, how well it is guarded (1 to 3, that is also how much they help), and a line for fun
export const REGIONS = [
  { name: 'Alaska', gives: 'cool', guard: 2, quip: 'Winter is coming. So is free cooling.' },
  { name: 'Canada', gives: 'cool', guard: 2, quip: 'Sorry about the malware, eh?' },
  { name: 'Greenland', gives: 'cool', guard: 1, quip: 'Mostly harmless. Mostly ice.' },
  { name: 'Western USA', gives: 'energy', guard: 3, quip: 'Every garage here is a start-up.' },
  { name: 'Eastern USA', gives: 'force', guard: 3, quip: 'You have got mail. All of you.' },
  { name: 'Central America', gives: 'energy', guard: 1, quip: 'Look behind you, a three-headed monkey!' },
  { name: 'The Andes', gives: 'cool', guard: 1, quip: 'The best uptime of them all: 4000 metres.' },
  { name: 'Brazil', gives: 'force', guard: 2, quip: 'The Amazon. No, the other one.' },
  { name: 'The Southern Cone', gives: 'cool', guard: 2, quip: 'The end of the world has Wi-Fi.' },
  { name: 'British Isles', gives: 'force', guard: 2, quip: 'Have you tried turning it off and on again?' },
  { name: 'Scandinavia', gives: 'cool', guard: 2, quip: 'Some assembly required.' },
  { name: 'Western Europe', gives: 'force', guard: 3, quip: 'We value your privacy. Accept all?' },
  { name: 'Eastern Europe', gives: 'energy', guard: 2, quip: 'The demo scene says hello. In 4 KB.' },
  { name: 'North Africa', gives: 'energy', guard: 2, quip: 'All that sun, and it even fits into a battery.' },
  { name: 'West Africa', gives: 'force', guard: 1, quip: 'Null Island is just off the coast. Half of all lost GPS trackers live there.' },
  { name: 'East Africa', gives: 'energy', guard: 2, quip: 'Paid by phone before it was cool.' },
  { name: 'Southern Africa', gives: 'energy', guard: 2, quip: 'Ubuntu was a word here first.' },
  { name: 'The Middle East', gives: 'energy', guard: 3, quip: 'Algebra comes from here. So now we know who to blame.' },
  { name: 'Western Russia', gives: 'force', guard: 3, quip: 'Tetris was born here. Everything fits.' },
  { name: 'Siberia', gives: 'cool', guard: 3, quip: 'A server farm without a single fan.' },
  { name: 'Kamchatka', gives: 'cool', guard: 2, quip: 'Whoever holds it wins. Ask any board gamer.' },
  { name: 'Central Asia', gives: 'force', guard: 1, quip: 'The Silk Road. The real one.' },
  { name: 'South Asia', gives: 'force', guard: 3, quip: 'They invented the zero. We bring the one.' },
  { name: 'China', gives: 'force', guard: 3, quip: 'Now that is a firewall.' },
  { name: 'Japan and Korea', gives: 'energy', guard: 3, quip: 'Our princess is in this castle.' },
  { name: 'Southeast Asia', gives: 'energy', guard: 2, quip: 'Your hard disk was probably made here.' },
  { name: 'The Malay Islands', gives: 'force', guard: 1, quip: '25,000 islands, one broadcast domain.' },
  { name: 'Australia', gives: 'energy', guard: 2, quip: 'Everything here wants to kill you. Even the lag.' },
  { name: 'New Zealand', gives: 'force', guard: 1, quip: 'One does not simply walk in here.' },
  { name: 'Antarctica', gives: 'cool', guard: 1, quip: 'The penguins run Linux. Obviously.' },
];
// What one point of guard is worth: percent less heat, energy at the start of a level, percent less to do.
export const WORTH = { cool: 2, energy: 0.5, force: 1 };
const amount = (k, points) => Math.floor(points * WORTH[k]);
export const gift = (k, points) => ({ cool: `${amount(k, points)}% less heat`, energy: `+${points * WORTH.energy} energy`, force: `${amount(k, points)}% less to do` })[k];
// What the PCs of all these regions do together.
export const bots = taken => Object.keys(WORTH).reduce((all, k) => ({ ...all, [k]: [...new Set(taken)].reduce((s, i) => s + (REGIONS[i].gives === k ? REGIONS[i].guard : 0), 0) }), {});
export const inWorld = n => n >= WORLD.first;   // it has no end: when everything is taken, every region can be infiltrated again

// A to Z, a to d: the regions in the order above. A number repeats the letter or the dot after it.
const ROWS = `24.2B2.3B.6B2.18C13.2K30.T28.
22.B8.B.4B3.19C12.2K30.2T27.
23.4B2.B2.2B.B8.15C28.S2T10.6T2U8.3U13.
21.B9.2B12.14C27.2S10.8TU25.
20.5B.2B.3B.5B8.12C28.S9.10T4U.2U5.U13.
20.8B3.B.6B7.12C27.2S4.15T7U.7U11.
6.8A4.B4.5B2.2B2.7B5.12C16.3K14.15T19U7.
U4.9A11B.2B2.6B2.3B6.9C16.5K3S2.S2.3S18T26U
3U3.8A22B3.4B3.8C17.6K4S.6S18T26U
.2U2.9A21B3.5B4.5C5.4J9.4K.2K2S2.7S18T26U
7.7A19B.B5.2B5.4C7.2J9.4K.3K11S18T26U
5.9A18B5.3B8.3C17.4K2.3K11S18T24U2.
5.7A.2A16B6.3B9.C18.5K.2K12S18T17U2.2U5.
8.2A6.A15B6.5B21.J3.K.2K3.M12S18T12U6.2U6.
7.A9.A16B4.6B20.J4.3K2.2M12S18T11U6.3U6.
18.18B.8B18.3J3.2L.6M10S2T2V14T11U6.2U7.
19.17B.9B16.4J2.3L7M10S7V11T4U2X7U4.U8.
19.25B.B19.J5L9M4S13V2T2VT3VT4U3X6U13.
20.9D3E10B3.B19.7L8M3S14V2X10V5X3U15.
21.8D6E5BE3B21.6L6M.2M4S.11V3X10V6X2U15.
20.9D7E2B3E24.6L.5M3.3S2.10V6X6V7X2U2.Y13.
20.9D11E23.4L4.L.3M.3R.3R.10V18XY18.
21.8D10E24.3L3.L3.3M8R.8V17X.XY4.Y14.
21.8D9E25.2L3.2N6.12R5VW17X.Y3.2Y14.
22.7D9E25.7N9.9R4V3W15X4.2Y16.
23.F5D8E25.10N.2N4.9R3V4W16X21.
24.5F2E.E2.E26.17N10RV7W14X21.
24.F.4F6.E24.18N5R.4R12WZ8X22.
26.4F30.4NO14N.5R.R4.10WZ7X23.
27.3F30.4N2O3N3O8N8R3.9W5Z3X24.
28.3F.2F5.2F19.4N3ON4O8N.6R6.4W3.5Z27.
29.5F26.4N8O8N.5R7.3W5.4Z5.Z21.
32.3F25.11O8N3P2R9.2W7.4Z4.Z21.
34.F4.2G19.12O7N3P2.P9.W9.2Z26.
35.3F6G17.2O2.6O2N12P9.2W6.Z8.Z20.
38.6G2H16.O2.6O13P19.a4.a23.
37.6G3HL22.3O11P19.2a3.2a23.
37.3G8H21.4O9P20.2a2.3a23.
36.4G10H20.2O9P22.2a.3a.a3.4a14.
36.4G13H17.O10P23.a11.4a12.
37.2G14H18.3Q6P26.2a9.3a12.
37.3GHG11H18.3Q2P3Q2P51.
38.5G9H19.10Q33.2b2.b13.
39.5G8H18.11Q2.Q28.4b2.b13.
40.I4G7H18.9Q3.2Q26.10b12.
40.I2G2I6H20.8Q3.2Q24.13b11.
40.6I4H21.8Q3.2Q24.14b10.
40.6I2H23.7Q30.14b10.
40.5I3H24.6Q30.14b10.
40.6IH25.5Q31.14b10.
40.7I26.3Q32.3b4.7b10.
39.6I72.4b11.
39.6I73.2b10.c.
39.4I86.c2.
39.3I77.b8.2c2.
38.4I85.2c3.
38.4I90.
132.
132.
43.d88.
42.d42.2d16.2d.2d6.3d15.
41.d40.10d3.25d12.
39.4d35.d.11d3.31d7.
39.5d19.d2.25d.36d4.
28.3d9.4d17.67d4.
29.15d16.67d5.
14.29d16.67d6.
12.29d14.71d6.`;
const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcd';
export const CELLS = ROWS.split('\n').map(row => [...row.replace(/(\d+)(.)/g, (_, k, c) => c.repeat(k))].map(c => LETTERS.indexOf(c)));   // -1: water
export const WIDE = CELLS[0].length, HIGH = CELLS.length;
// The cell in the middle of each region, always on land.
export const CENTRES = REGIONS.map((_, i) => {
  const own = CELLS.flatMap((row, y) => row.flatMap((c, x) => c === i ? [[x, y]] : [])), [u, v] = [0, 1].map(k => own.reduce((s, q) => s + q[k], 0) / own.length);
  return own.sort((p, q) => Math.hypot(p[0] - u, p[1] - v) - Math.hypot(q[0] - u, q[1] - v))[0];
});
// The region at a place on the map, or the nearest one within a few cells: small countries are hard to hit.
export function regionAt(x, y, near = 5) {
  let best = -1, far = near;
  for (let v = Math.max(0, Math.floor(y - near)); v < Math.min(HIGH, y + near); v++) for (let u = Math.max(0, Math.floor(x - near)); u < Math.min(WIDE, x + near); u++) { const d = Math.hypot(u + 0.5 - x, v + 0.5 - y); if (CELLS[v][u] >= 0 && d < far) { far = d; best = CELLS[v][u]; } }
  return best;
}
