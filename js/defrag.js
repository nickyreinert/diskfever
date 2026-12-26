// Mini-game: tidy up a disk. A file is done when its parts lie side by side in one row, in order.
// Game: { k, w, disk, log, limit }. disk: one entry per cell, null for a gap, { f: file, p: part, of: parts } or { fix: 1 }.
// The board follows from disk and log, so undo only drops the last move.
const at = (w, i) => [i % w, Math.floor(i / w)];
export const cells = m => m.log.reduce((d, [a, b]) => { [d[a], d[b]] = [null, d[a]]; return d; }, m.disk.slice());
export const movesLeft = m => m.limit - m.log.length;
export const files = m => [...new Set(m.disk.filter(c => c && !c.fix).map(c => c.f))].sort((a, b) => a - b);
const tidy = (d, w, f) => {   // the first part decides where the others belong
  const a = d.findIndex(c => c?.f === f && c.p === 0), { of } = d[a];
  return a % w + of <= w && d.slice(a, a + of).every((c, p) => c?.f === f && c.p === p);
};
export const isDone = (m, f, d = cells(m)) => tidy(d, m.w, f);
export const left = m => { const d = cells(m); return files(m).filter(f => !tidy(d, m.w, f)).length; };
export function play(m, [a, b]) {   // null: not allowed
  const d = cells(m);
  return movesLeft(m) > 0 && d[a] && !d[a].fix && b in d && !d[b] ? { ...m, log: [...m.log, [a, b]] } : null;
}

// Fewest moves to tidy everything: { n, move }. Null if more than max are needed.
// Tries every place for every file. Each part in the wrong place costs one move, each closed ring of parts one more.
export function solve(d, w, max) {
  const where = {}, size = {};
  d.forEach((c, i) => { if (c && !c.fix) { (where[c.f] ||= [])[c.p] = i; size[c.f] = c.of; } });
  const places = Object.keys(where).map(f => d.flatMap((c, i) => {
    const spots = Array.from({ length: size[f] }, (_, p) => i + p);
    return i % w + size[f] > w || spots.some(s => d[s]?.fix) ? [] : [{ f, spots, cost: spots.filter((s, p) => where[f][p] !== s).length }];
  }).sort((a, b) => a.cost - b.cost)).sort((a, b) => b[0].cost - a[0].cost);
  const rest = places.map((_, k) => places.slice(k).reduce((n, l) => n + l[0].cost, 0)).concat(0);
  const used = new Set(), chosen = [];
  let best = null, limit = max + 1;
  const rings = to => {   // to: cell -> cell for every part in the wrong place
    const seen = new Set();
    let n = 0;
    for (const s of to.keys()) {
      const path = new Set();
      let i = s;
      while (to.has(i) && !seen.has(i)) { seen.add(i); path.add(i); i = to.get(i); }
      if (path.has(i)) n++;
    }
    return n;
  };
  (function next(k, cost) {
    if (cost + rest[k] >= limit) return;
    if (k === places.length) {
      const to = new Map(chosen.flatMap(q => q.spots.map((s, p) => [where[q.f][p], s])).filter(([a, b]) => a !== b));
      const n = cost + rings(to);
      if (n < limit) { limit = n; best = { n, to }; }
      return;
    }
    for (const q of places[k]) {
      if (cost + q.cost + rest[k + 1] >= limit) return;
      if (q.spots.some(s => used.has(s))) continue;
      q.spots.forEach(s => used.add(s)); chosen.push(q);
      next(k + 1, cost + q.cost);
      q.spots.forEach(s => used.delete(s)); chosen.pop();
    }
  })(0, 0);
  if (!best) return null;
  const move = [...best.to].find(([, b]) => !d[b]) || (best.to.size ? [[...best.to.keys()][0], d.indexOf(null)] : null);
  return { n: best.n, move };
}
export const hint = m => solve(cells(m), m.w, movesLeft(m))?.move;

// Starts tidy and takes single parts out of place, so there is always a way back. step: how often the player met this game.
const PLAN = [
  { w: 5, h: 5, gaps: 7, fix: 0, mess: 6, spare: 3 },
  { w: 5, h: 5, gaps: 5, fix: 1, mess: 8, spare: 3 },
  { w: 6, h: 5, gaps: 5, fix: 2, mess: 9, spare: 2 },
  { w: 6, h: 6, gaps: 5, fix: 2, mess: 11, spare: 2 },
  { w: 6, h: 6, gaps: 4, fix: 3, mess: 12, spare: 1 },
];
export const sizes = PLAN.map(q => `${q.w} × ${q.h}, ${q.mess} parts out of place`);   // by step
export function make(rand, step) {
  const { w, h, gaps, fix, mess, spare } = PLAN[Math.min(step, PLAN.length - 1)];
  const any = list => list[Math.floor(rand() * list.length)];
  for (;;) {
    // One row after another: files of 3 to 5 parts, shorter at the end of a row, now and then a gap or a fixed block.
    const d = Array(w * h).fill(null);
    let free = gaps, fixed = fix, f = 0;
    for (let i = 0; i < d.length;) {
      const room = w - i % w, gap = free > 0 && rand() < free * 2.2 / (d.length - i), stay = fixed > 0 && rand() < fixed * 2.2 / (d.length - i);
      if (gap) { free--; i++; } else if (stay) { fixed--; d[i++] = { fix: 1 }; } else {
        const of = Math.min(room, 3 + Math.floor(rand() * (w - 3)));
        if (of < 2 || room - of === 1) { if (free-- <= 0) break; i++; continue; }
        for (let p = 0; p < of; p++) d[i++] = { f, p, of };
        f++;
      }
    }
    if (d.filter(c => !c).length !== gaps || fixed || f > 8) continue;
    for (let k = 0, was = -1; k < mess; k++) {
      const a = any(d.flatMap((c, i) => c && !c.fix && i !== was ? [i] : [])), b = any(d.flatMap((c, i) => c ? [] : [i]));
      [d[a], d[b]] = [null, d[a]]; was = b;
    }
    const best = solve(d, w, mess), m = { k: 'defrag', w, disk: d, log: [], limit: best.n + spare };
    if (best.n >= mess - 1 && left(m) >= f - 2) return m;
  }
}
