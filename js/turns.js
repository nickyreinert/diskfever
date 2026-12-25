// Duel in turns: both play on one board, one after the other. Either the points count, or the fields: what a move clears belongs to the player.
// A game is { edition, rules, seed, first, names, acts }. Everything else follows from the acts, so both sides and the room only pass these on.
import { N, W, area, clear, cascade, clone, newTurn, snap, finish, move, shift, legal, plain, pick, track, moves, HOLE } from './engine.js';
import { cleanName } from './versus.js';
import { duelBoard, readRules } from './match.js';

export const EDITION = 1;   // raise it when the same acts lead to another board than before: test/turns.js tells. A running game then ends
export const HAND = 3, STRONG = 2;   // actions in a hand, a field that holds one hit
// Actions: one of them instead of a swap. Every swap draws a new one, so they cannot be played all in a row.
export const CARDS = {
  row: { name: 'Slide', text: 'Moves a whole row one tile to the right.' },
  bomb: { name: 'Bomb', text: 'Clears a tile and the four around it.' },
  lock: { name: 'Lock', text: 'Locks a tile and the four around it. A match opens them.' },
  fort: { name: 'Firewall', text: 'Your fields in 3×3 hold one hit more.' },
};
const pool = fields => Object.keys(CARDS).filter(id => fields || id !== 'fort');
const cross = i => area(i, 1).filter(j => j % W === i % W || Math.floor(j / W) === Math.floor(i / W));
const sign = side => side ? -1 : 1;   // fields: above 0 they belong to player 0, below to player 1, STRONG ones hold a hit
export const owner = f => f ? f > 0 ? 0 : 1 : undefined;

export function start({ rules, seed, first }) {
  const S = duelBoard({ ...rules, heat: false }, seed), fields = rules.mode === 'fields' ? Array(N).fill(0) : null;
  S.compiled = [];   // no zip bombs: one of them would decide the game
  const deal = () => Array.from({ length: HAND }, () => pick(S, pool(fields)));   // no actions: hands is null
  S.table = { side: first, n: 0, last: rules.turns * 2, points: [0, 0], fields, hands: rules.cards ? [deal(), deal()] : null };
  return S;
}
// Names and rules come over the line. The acts are checked one by one, see allowed(). null: made by a version with other rules.
export const readGame = ({ edition, rules, seed, first, names, acts }) => edition !== EDITION ? null
  : { edition, rules: readRules(rules), seed: seed >>> 0, first: +!!first, names: [0, 1].map(k => cleanName(names?.[k] || '')), acts: Array.isArray(acts) ? acts : [] };
export const played = S => S.table.n + (S.table.quit !== undefined);   // how many of the acts this board has seen
export const over = ({ table }) => table.quit !== undefined || table.n >= table.last;
export const total = ({ table }, side) => table.fields ? table.fields.filter(f => owner(f) === side).length : table.points[side];
export const winner = S => S.table.quit !== undefined ? 1 - S.table.quit : total(S, 0) === total(S, 1) ? undefined : +(total(S, 1) > total(S, 0));

const cell = i => Number.isInteger(i) && i >= 0 && i < N;
export function aims(S, id, i) {   // can this action be used on that tile
  const { fields, side } = S.table;
  if (!cell(i) || S.grid[i].t === HOLE) return false;
  return { row: () => !!track(S, i, 'row'), bomb: () => true, lock: () => cross(i).some(j => plain(S.grid[j])), fort: () => area(i, 1).some(j => fields[j] === sign(side)) }[id]();
}
export function allowed(S, act) {
  if (!Array.isArray(act) || over(S)) return false;
  const [kind, a, b] = act;
  if (kind === 'quit') return a === 0 || a === 1;
  return kind === 'swap' ? cell(a) && cell(b) && legal(S, a, b) : kind === 'card' && !!S.table.hands?.[S.table.side].includes(a) && aims(S, a, b);
}
function card(from, id, i) {
  if (id === 'row') return shift(from, i, 'row', 1);
  const S = clone(from), turn = newTurn(from), cells = { bomb: () => cross(i), lock: () => cross(i).filter(j => plain(S.grid[j])), fort: () => area(i, 1).filter(j => S.table.fields[j] === sign(S.table.side)) }[id]();
  if (id === 'bomb') { turn.chain = 1; clear(S, turn, cells, [], [{ k: 'bomb', i, cells }]); cascade(S, turn); return finish(S, turn); }
  if (id === 'lock') for (const j of cells) S.grid[j].lock = 1;
  if (id === 'fort') S.table = { ...S.table, fields: S.table.fields.map((f, j) => cells.includes(j) ? f * STRONG : f) };
  snap(S, turn, { k: 'card', id, cells });
  return finish(S, turn);
}
// One turn. A field counts once for each turn, however often a chain clears it: taken, made strong if it was the player's own, or hit.
const taken = (f, side) => owner(f) === side ? STRONG * sign(side) : Math.abs(f) === STRONG ? f / STRONG : sign(side);
export function act(from, what) {
  const { table } = from, { side } = table, [kind, a, b] = what;
  if (kind === 'quit') { const S = { ...clone(from), table: { ...table, quit: a } }; return { S, steps: [{ k: 'end', S }] }; }
  const { S, steps } = kind === 'swap' ? move(from, a, b) : card(from, a, b), done = new Set();
  let { fields } = table;
  for (const q of steps) {
    if (q.k === 'card') ({ fields } = q.S.table);
    if (q.k === 'clear' && fields) {
      const fresh = [...new Set(q.gone.filter(g => g.t !== 'lock').map(g => g.i))].filter(i => !done.has(i));
      fields = fields.map((f, i) => fresh.includes(i) ? taken(f, side) : f);
      for (const i of fresh) done.add(i);
    }
    Object.assign(q.S, { free: 0, drags: 0, twice: 0, still: 0, table: { ...table, fields } });   // what single tiles give in the main game would go to the other player
  }
  const hand = table.hands?.[side].slice();
  if (kind === 'card') hand.splice(hand.indexOf(a), 1); else if (hand && hand.length < HAND) hand.push(pick(S, pool(fields)));
  Object.assign(S, { free: 0, drags: 0, twice: 0, still: 0, table: { ...table, fields, side: 1 - side, n: table.n + 1, points: table.points.map((p, k) => k === side ? p + S.score - from.score : p), hands: hand ? table.hands.map((h, k) => k === side ? hand : h) : null } });
  return { S, steps };
}
export const every = S => [...moves(S).map(m => ['swap', ...m]), ...[...new Set(S.table.hands?.[S.table.side])].flatMap(id => S.grid.flatMap((_, i) => aims(S, id, i) ? [['card', id, i]] : []))];
