// The workshop: chips cleared in won levels are ground to sand, and sand builds one stage after the other, up to an AI.
// Each stage makes the solder iron stronger. What the stages do on the board is in engine.js, stock and built stages are derived in progress.js.
import { FROM, POCKET_COST, lasts, left, moves, move, won, crashed } from './engine.js';

export const SWEEP = 18;       // chips count from this level on, so the first stage is within reach when the workshop opens
export const TYPICAL = 35;     // chips of an average level, for levels won before chips were counted
export const MAX_CHIPS = 100;   // the most a single level can give

// In building order. A stage with two entries is a choice: the player gets one of them. solder: changes the solder iron.
export const STAGES = [
  [{ id: 'sand', name: 'Sand', cost: 0, solder: true, text: () => 'Turns a tile into a short circuit (3×3).' }],
  [{ id: 'silicon', name: 'Silicon', cost: 110, solder: true, text: () => 'The first use in each level hits two tiles side by side.' }],
  [{ id: 'chip', name: 'Chip', cost: 230, solder: true, text: () => 'The first use in each level hits a block of four tiles.' }],
  [{ id: 'board', name: 'Main board', cost: 285, solder: true, text: () => 'The first use in each level hits a whole row.' },
    { id: 'pocket', name: 'Pocket board', cost: 285, solder: true, text: () => `Every use costs ${POCKET_COST} energy instead of 9. The first one still hits a block of four.` }],
  [{ id: 'pc', name: 'PC', cost: 300, solder: true, text: built => built.includes('pocket') ? `The first use in each level hits a whole row. Every use still costs ${POCKET_COST} energy.` : 'The first use in each level hits a whole row and a whole column.' }],
  [{ id: 'ai', name: 'Assistant', cost: 390, text: () => 'Marks a strong move for you, before every move.' }],
  [{ id: 'robot', name: 'Robot', cost: 470, text: () => 'Makes one good move per level for you, without any heat.' }],
  [{ id: 'mind', name: 'AI', cost: 750, text: () => 'Chips you clear charge it. Once full, it runs one of three programs: a chain reaction, a clean-up or a builder. Once per level.' }],
];
export const part = id => STAGES.flat().find(p => p.id === id);
export const inOrder = built => built.every((id, i) => STAGES[i]?.some(p => p.id === id));
export const nextStage = built => STAGES[built.length];
export const affordable = ({ built, sand }) => sand >= (nextStage(built)?.[0].cost ?? Infinity);
export const solderText = ({ built = [], soldered }) => part(!soldered && built.findLast(id => part(id).solder) || 'sand').text(built);

// Sand earned so far and the stages built, from the log. An event without a count (older saves, given levels) is worth a typical level.
export function shop(log) {
  let level = 0, mined = 0;
  for (const e of log) {
    if (!('win' in e)) mined += e.chips || 0;   // sand kept after a fall back to the save point
    else if (++level >= SWEEP) mined += e.chips ?? TYPICAL;
  }
  const built = log.flatMap(e => e.build || []);
  return { built, mined, sand: Math.max(0, mined - built.reduce((s, id) => s + part(id).cost, 0)) };
}
// What an average player owns at a level.
export function typical(level) {
  const built = level < FROM.workshop ? [] : ['sand'];
  for (let sand = (level - SWEEP) * TYPICAL; built.length && affordable({ built, sand });) {
    sand -= nextStage(built)[0].cost;
    built.push(nextStage(built)[0].id);
  }
  return built;
}

// Abilities won with mice, memory and pagers.
const stock = S => (S.free || 0) + lasts(S, 'twice') + lasts(S, 'still');
// The best move as far as it can be seen: looks only at the first clear, so it never gives away tiles you cannot see yet.
export function strong(S) {
  const open = s => s.goals.reduce((a, g) => a + left(s, g), 0);
  return moves(S).map(m => {
    const step = move(S, ...m).steps.find(q => q.k === 'clear'), after = step.S;
    return { m, gain: open(S) - open(after), earns: stock({ ...after, moves: S.moves + 1 }) > stock({ ...S, moves: S.moves + 1 }), cool: S.heat - after.heat, v: (won(after) ? 1000 : crashed(after) ? -1000 : 0) + (open(S) - open(after)) * 2 + (S.heat - after.heat) * (S.heat / 40) + step.made.length + (stock({ ...after, moves: S.moves + 1 }) - stock({ ...S, moves: S.moves + 1 })) * 2 };
  }).sort((a, b) => b.v - a.v)[0];
}
export function robotMove(S) {
  const { m } = strong(S), turn = move({ ...S, robot: 1, used: S.used + 1 }, ...m, true);
  return { S: turn.S, steps: [{ k: 'robot', S, cells: m }, ...turn.steps] };
}
