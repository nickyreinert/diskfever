// A small QR code writer: bytes, error correction M, versions 1 to 10, that is up to 213 bytes. Returns rows of 0 and 1, without the quiet zone around it.
// By version: codewords in total, those for error correction per block, blocks.
const SIZES = [[26, 10, 1], [44, 16, 1], [70, 26, 1], [100, 18, 2], [134, 24, 2], [172, 16, 4], [196, 18, 4], [242, 22, 4], [292, 22, 5], [346, 26, 5]];
const EXP = [1]; for (let k = 1; k < 255; k++) EXP[k] = EXP[k - 1] << 1 ^ (EXP[k - 1] > 127 ? 0x11d : 0);
const LOG = []; EXP.forEach((v, k) => { LOG[v] = k; });
const times = (a, b) => a && b ? EXP[(LOG[a] + LOG[b]) % 255] : 0;
function correction(data, n) {   // Reed-Solomon
  let poly = [1];
  for (let k = 0; k < n; k++) poly = [...poly, 0].map((v, i) => v ^ times(poly[i - 1] || 0, EXP[k]));
  const rest = [...data, ...Array(n).fill(0)];
  for (let i = 0; i < data.length; i++) { const f = rest[i]; poly.forEach((v, k) => { rest[i + k] ^= times(v, f); }); }
  return rest.slice(data.length);
}
const bch = (v, poly, n) => { let r = v << n; for (let k = 31 - Math.clz32(r); k >= n; k--) if (r >> k & 1) r ^= poly << k - n; return v << n | r; };
const MASKS = [(x, y) => (x + y) % 2, (x, y) => y % 2, x => x % 3, (x, y) => (x + y) % 3, (x, y) => ((y >> 1) + Math.floor(x / 3)) % 2, (x, y) => x * y % 2 + x * y % 3, (x, y) => (x * y % 2 + x * y % 3) % 2, (x, y) => ((x + y) % 2 + x * y % 3) % 2];
function penalty(m) {   // long lines, blocks of one colour and too much of one colour are hard to read
  const n = m.length; let sum = 0, dark = 0;
  for (const at of [(a, b) => m[a][b], (a, b) => m[b][a]]) for (let a = 0; a < n; a++) for (let b = 1, run = 1; b <= n; b++) if (b < n && at(a, b) === at(a, b - 1)) run++; else { if (run > 4) sum += run - 2; run = 1; }
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { dark += m[y][x]; if (x && y && m[y][x] === m[y - 1][x] && m[y][x] === m[y][x - 1] && m[y][x] === m[y - 1][x - 1]) sum += 3; }
  return sum + Math.floor(Math.abs(dark / n / n - 0.5) * 20) * 10;
}
export function qr(text) {
  const bytes = [...new TextEncoder().encode(text)], v = SIZES.findIndex(([all, ec, blocks], k) => all - ec * blocks >= bytes.length + (k > 8 ? 3 : 2)) + 1;
  if (!v) return null;
  const [all, ec, blocks] = SIZES[v - 1], room = all - ec * blocks, n = 17 + 4 * v;
  // data: kind and length, then the bytes, filled up and spread over the blocks
  let bits = '0100' + bytes.length.toString(2).padStart(v > 9 ? 16 : 8, '0') + bytes.map(b => b.toString(2).padStart(8, '0')).join('') + '0000';
  bits = bits.slice(0, room * 8).padEnd(Math.ceil(Math.min(bits.length, room * 8) / 8) * 8, '0');
  const data = bits.match(/.{8}/g).map(b => parseInt(b, 2)); for (let k = 0; data.length < room; k++) data.push(k % 2 ? 17 : 236);
  const short = Math.floor(room / blocks), long = blocks - room % blocks, parts = Array.from({ length: blocks }, (_, k) => { const at = k * short + Math.max(0, k - long); return data.slice(at, at + short + (k >= long)); }), extra = parts.map(p => correction(p, ec));
  const mix = (list, len) => Array.from({ length: len }, (_, i) => list.flatMap(p => p[i] ?? [])).flat(), stream = [...mix(parts, short + 1), ...mix(extra, ec)].flatMap(b => [7, 6, 5, 4, 3, 2, 1, 0].map(k => b >> k & 1));
  // fixed: corners, small squares, dotted lines
  const m = Array.from({ length: n }, () => Array(n).fill(null)), square = (cx, cy, r) => { for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (m[cy + y]?.[cx + x] !== undefined) m[cy + y][cx + x] = +!(r === 4 ? [2, 4] : [1]).includes(Math.max(Math.abs(x), Math.abs(y))); };
  for (const [x, y] of [[3, 3], [n - 4, 3], [3, n - 4]]) square(x, y, 4);
  const step = v < 7 ? [6, n - 7] : [6, (n - 1) / 2, n - 7], last = step.length - 1;
  if (v > 1) step.forEach((y, a) => step.forEach((x, b) => { if (!(a === 0 && b === 0 || a === 0 && b === last || a === last && b === 0)) square(x, y, 2); }));
  for (let k = 8; k < n - 8; k++) { m[6][k] = m[k][6] = +!(k % 2); }
  const info = mask => {   // error correction M is 00
    const f = bch(mask, 0x537, 10) ^ 0x5412, bit = k => f >> k & 1;
    for (let k = 0; k < 15; k++) { m[k < 6 ? k : k < 8 ? k + 1 : n - 15 + k][8] = bit(k); m[8][k < 8 ? n - 1 - k : k === 8 ? 7 : 14 - k] = bit(k); }
    m[n - 8][8] = 1;
    if (v > 6) for (let k = 0, w = bch(v, 0x1f25, 12); k < 18; k++) { const a = Math.floor(k / 3), b = n - 11 + k % 3; m[a][b] = m[b][a] = w >> k & 1; }
  };
  info(0);
  const free = [];   // where the data goes: two columns at a time, up and down
  for (let x = n - 1, up = true; x > 0; x -= 2, up = !up) { if (x === 6) x--; for (let k = 0; k < n; k++) for (const q of [x, x - 1]) { const y = up ? n - 1 - k : k; if (m[y][q] === null) free.push([q, y]); } }
  const draw = mask => { free.forEach(([x, y], k) => { m[y][x] = (stream[k] || 0) ^ +!MASKS[mask](x, y); }); info(mask); return m.map(r => r.slice()); };
  return MASKS.map((_, k) => draw(k)).sort((a, b) => penalty(a) - penalty(b))[0];
}
