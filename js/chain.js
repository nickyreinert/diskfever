// Mini-game: Daisy Chain, a short solitaire. Plug every card of the table onto the chain.
// A card fits if it shows the same symbol as the last one, or the next higher or lower number.
// Game: { k, table, first, spare, log }. table: columns of cards { t: symbol, n: number }, the last card of a column is free.
// log: taken columns, -1 for a spare card. The table follows from it, so undo only drops the last move.
export const fits = (a, b) => a.t === b.t || Math.abs(a.n - b.n) === 1;
export function state(m) {   // { cols: cards left, spare: cards left, chain: played cards }
  const cols = m.table.slice(), spare = m.spare.slice(), chain = [m.first];
  for (const c of m.log) if (c < 0) chain.push(spare.shift()); else { chain.push(cols[c].at(-1)); cols[c] = cols[c].slice(0, -1); }
  return { cols, spare, chain };
}
export const left = m => state(m).cols.flat().length;
export function moves(m) {
  const { cols, spare, chain } = state(m);
  return [...cols.flatMap((c, i) => c.length && fits(c.at(-1), chain.at(-1)) ? [i] : []), ...(spare.length ? [-1] : [])];
}
export const play = (m, c) => moves(m).includes(c) ? { ...m, log: [...m.log, c] } : null;   // null: does not fit

// What the chain takes next, in words: any joystick, or any 5 or 7.
export const SYMBOL = ['floppy', 'chip', 'joystick', 'tape'];
export function near(m, { n } = state(m).chain.at(-1)) {   // one lower and one higher, if there are such cards
  const top = Math.max(...[m.first, ...m.spare, ...m.table.flat()].map(c => c.n));
  return [n - 1, n + 1].filter(v => v > 0 && v <= top).join(' or ');
}
export const wanted = m => `any ${SYMBOL[state(m).chain.at(-1).t]}, or any ${near(m)}`;

// Way to an empty table as a list of moves, or null. Looks at every line of play; dead: positions known to lead nowhere.
export function solve(m, dead = new Set()) {
  const s = state(m), size = s.cols.map(c => c.length), path = [];
  let rest = size.reduce((a, b) => a + b, 0), used = m.spare.length - s.spare.length;
  return (function go(top) {
    if (!rest) return true;
    const id = `${size}|${used}|${top.t}${top.n}`;
    if (dead.has(id)) return false;
    for (let c = 0; c < size.length; c++) {
      const q = size[c] && m.table[c][size[c] - 1];
      if (!q || !fits(q, top)) continue;
      size[c]--; rest--; path.push(c);
      if (go(q)) return true;
      size[c]++; rest++; path.pop();
    }
    if (used < m.spare.length) {
      path.push(-1); used++;
      if (go(m.spare[used - 1])) return true;
      path.pop(); used--;
    }
    dead.add(id);
    return false;
  })(s.chain.at(-1)) ? path : null;
}
export const hint = m => solve(m)?.[0];

// Deals along a finished chain, so there is always a way. luck: how often careless play may win.
const PLAN = [{ rows: 3, top: 7, spare: 5, luck: 0.85 }, { rows: 3, top: 8, spare: 5, luck: 0.75 }, { rows: 4, top: 8, spare: 5, luck: 0.6 }, { rows: 4, top: 9, spare: 4, luck: 0.45 }, { rows: 5, top: 9, spare: 4, luck: 0.3 }];
const COLS = 6;
export const sizes = PLAN.map(q => `${COLS} × ${q.rows} cards, ${q.spare} spare`);   // by step
export function make(rand, step) {
  const { rows, top, spare, luck } = PLAN[Math.min(step, PLAN.length - 1)];
  const any = list => list[Math.floor(rand() * list.length)];
  let best;
  for (let tries = 0; !best || (tries < 60 && best.off > 0.05); tries++) {
    const deck = [0, 1, 2, 3].flatMap(t => Array.from({ length: top }, (_, k) => ({ t, n: k + 1 })));
    const take = c => deck.splice(deck.indexOf(c), 1)[0], first = take(any(deck)), table = Array.from({ length: COLS }, () => []), extra = [];
    let last = first, open = COLS * rows;
    while (open && (extra.length < spare || deck.some(c => fits(c, last)))) {
      const next = deck.filter(c => fits(c, last));
      if (next.length && (extra.length === spare || rand() > spare / (COLS * rows))) { last = take(any(next)); any(table.filter(c => c.length < rows)).unshift(last); open--; }
      else extra.push(last = take(any(deck)));
    }
    if (open) continue;
    while (extra.length < spare) extra.push(take(any(deck)));
    const m = { k: 'chain', table, first, spare: extra, log: [] }, wins = lucky(m, any), off = Math.abs(wins - luck);
    if (!best || off < best.off) best = { m, off };
  }
  return best.m;
}
function lucky(m, any) {   // share of wins if any fitting card is taken and spares only when stuck
  let wins = 0;
  for (let k = 0; k < 40; k++) {
    const size = m.table.map(c => c.length);
    let last = m.first, used = 0, rest = size.reduce((a, b) => a + b, 0);
    while (rest) {
      const next = size.flatMap((n, c) => n && fits(m.table[c][n - 1], last) ? [c] : []);
      if (next.length) { const c = any(next); last = m.table[c][--size[c]]; rest--; } else if (used < m.spare.length) last = m.spare[used++]; else break;
    }
    if (!rest) wins++;
  }
  return wins / 40;
}
