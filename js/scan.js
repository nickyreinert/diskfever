// Mini-game: find the bad sectors. A number counts the bad sectors among the eight neighbours.
// Game: { k, w, h, count, tries, seed, bad, open, marks }. bad is laid out on the first tap, so that one always opens an area. In the playroom also ups: ids of UPGRADES, and probes: how many are left.
export const near = (m, i) => {
  const out = [], x = i % m.w, y = Math.floor(i / m.w);
  for (let b = Math.max(0, y - 1); b <= Math.min(m.h - 1, y + 1); b++) for (let a = Math.max(0, x - 1); a <= Math.min(m.w - 1, x + 1); a++) if (b * m.w + a !== i) out.push(b * m.w + a);
  return out;
};
export const number = (m, i) => near(m, i).filter(j => m.bad.includes(j)).length;
export const errors = m => m.bad ? m.open.filter(i => m.bad.includes(i)).length : 0;   // bad sectors opened by mistake
export const left = m => m.w * m.h - m.count - m.open.length + errors(m);
export const lost = m => errors(m) >= m.tries;

function spread(m, from) {   // opens a sector; without bad neighbours, the ones around it follow
  const open = new Set(m.open).add(from);
  for (const i of open) if ((i === from || !m.open.includes(i)) && !m.bad.includes(i) && !number(m, i)) for (const j of near(m, i)) open.add(j);
  return { ...m, open: [...open], marks: m.marks.filter(i => !open.has(i)) };
}

// What the open numbers prove: { safe, bad }. Compares each number with its neighbours, then counts what is left.
function proof(m) {
  const known = new Set(m.open.filter(i => m.bad.includes(i))), closed = i => !m.open.includes(i);
  const sets = m.open.filter(i => !known.has(i) || has(m, 'read')).map(i => ({ cells: near(m, i).filter(closed), n: number(m, i) - near(m, i).filter(j => known.has(j)).length })).filter(q => q.cells.length);
  if (m.open.length) sets.push({ cells: [...Array(m.w * m.h).keys()].filter(closed), n: m.count - known.size });
  const safe = new Set(), bad = new Set();
  const learn = (cells, n) => { if (n === 0) cells.forEach(i => safe.add(i)); else if (n === cells.length) cells.forEach(i => bad.add(i)); };
  for (const a of sets) learn(a.cells, a.n);
  if (!safe.size) for (const a of sets) for (const b of sets) {   // the part of b outside a holds at least b.n - a.n
    const only = b.cells.filter(i => !a.cells.includes(i));
    if (!only.length) continue;
    if (b.n - a.n === only.length) { learn(only, only.length); learn(a.cells.filter(i => !b.cells.includes(i)), 0); }
    else if (only.length === b.cells.length - a.cells.length) learn(only, b.n - a.n);
  }
  return { safe: [...safe], bad: [...bad] };
}
export const solve = m => m.bad ? proof(m) : { safe: [(m.h >> 1) * m.w + (m.w >> 1)], bad: [] };
export const hint = m => solve(m).safe[0];

function dice(m) {   // own random numbers: the board depends on the first tap
  let h = m.seed;
  return n => { h = Math.imul(h ^ (h >>> 15), 0x2C1B3C6D) + 0x9E3779B9 | 0; return ((h ^ (h >>> 13)) >>> 0) % n; };
}
function layOut(m, first) {   // tries boards until one can be solved without guessing
  const r = dice(m), keep = [first, ...near(m, first)];
  for (;;) {
    const free = [...Array(m.w * m.h).keys()].filter(i => !keep.includes(i));
    const bad = Array.from({ length: m.count }, () => free.splice(r(free.length), 1)[0]);
    let g = spread({ ...m, bad }, first), taps = 0;
    for (let s; left(g) && (s = proof(g).safe).length;) for (const i of s) if (!g.open.includes(i)) { g = spread(g, i); taps++; }
    if (!left(g) && taps >= m.w) return bad;   // not over after a few taps
  }
}
export function play(m, { open, mark, auto, probe }) {   // null: nothing to do there
  if (auto !== undefined) {   // tap on a number: only if there is a label or an open bad sector for each one it counts
    const around = near(m, auto), rest = around.filter(i => !m.open.includes(i) && !m.marks.includes(i)), found = around.filter(i => m.marks.includes(i) || (m.open.includes(i) && m.bad.includes(i)));
    return rest.length && found.length === number(m, auto) ? rest.reduce((q, i) => q.open.includes(i) || lost(q) ? q : spread(q, i), m) : null;
  }
  if (probe !== undefined) {
    if (!m.probes || !m.bad || m.open.includes(probe)) return null;
    const q = { ...m, probes: m.probes - 1, marks: m.marks.filter(i => i !== probe) };
    return m.bad.includes(probe) ? { ...q, marks: [...q.marks, probe] } : spread(q, probe);
  }
  if (mark !== undefined) return m.open.includes(mark) ? null : { ...m, marks: m.marks.includes(mark) ? m.marks.filter(i => i !== mark) : [...m.marks, mark] };
  if (m.open.includes(open) || m.marks.includes(open) || lost(m)) return null;
  return spread(m.bad ? m : { ...m, bad: layOut(m, open) }, open);
}

// Only in the playroom, see playroom.js.
export const PROBES = 2, UPGRADES = {
  auto: ['Auto-open', 'Mark all bad sectors around a number and tap the number: the rest around it opens.'],
  probe: ['Probe', `${PROBES} per board. Checks one sector: a good one opens, a bad one gets a label.`],
  read: ['Error log', 'A bad sector opened by mistake shows its number too.'],
};
export const has = (m, id) => !!m.ups?.includes(id);

const PLAN = [{ w: 6, h: 6, count: 5, tries: 3 }, { w: 7, h: 7, count: 8, tries: 3 }, { w: 8, h: 8, count: 11, tries: 3 }, { w: 8, h: 8, count: 13, tries: 2 }, { w: 8, h: 8, count: 14, tries: 2 }];
export const make = (rand, step, plan = PLAN[Math.min(step, PLAN.length - 1)]) => ({ k: 'scan', ...plan, seed: Math.floor(rand() * 2 ** 31), bad: null, open: [], marks: [] });
