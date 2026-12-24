// The workshop: chips cleared in won levels flow into a computer part. When it has all its chips it is finished, and the next, bigger one begins: from a circuit board up to an AI.
// Most parts make the solder iron stronger. What they do on the board is in engine.js, chips and finished parts are derived in progress.js.
import { FROM, POCKET_COST, lasts, left, moves, move, won, crashed } from './engine.js';

export const SWEEP = 18;       // chips count from this level on, just before the workshop opens
export const TYPICAL = 35;     // chips of an average level, for levels won before chips were counted
export const MAX_CHIPS = 100;   // the most a single level can give

// The solder iron makes short circuits. They go off when matched, neighbouring ones together. r: how far one reaches, 1 is 3×3.
const side = r => 2 * r + 1;

// In building order. A stage with two entries is a choice: the player gets one of them. cost: chips it takes. from: how it grows out of the part before. solder: changes the solder iron.
// The ids are older than the names. They are in the logs of all players, so they stay.
export const STAGES = [
  [{ id: 'sand', name: 'Circuit board', cost: 0, solder: true, from: 'Your first chips, all on one board.', text: (built, r = 1) => `Makes a tile a short circuit. Match it to blast ${side(r)}×${side(r)}.` }],
  [{ id: 'silicon', name: 'Processor', cost: 110, solder: true, from: 'The circuit board has learned to count: one, two.', text: (built, r = 1) => `First use per level: 2 short circuits. Match one for a ${side(r) + 1}×${side(r)} blast.` }],
  [{ id: 'chip', name: 'Video card', cost: 230, solder: true, from: 'A processor that does nothing but draw blocks.', text: (built, r = 1) => `First use per level: 4 short circuits. Match one for a ${side(r) + 1}×${side(r) + 1} blast.` }],
  [{ id: 'board', name: 'Server', cost: 285, solder: true, from: 'A rack full of cards. It serves a whole row at once.', text: (built, r = 1) => `First use per level: a row of short circuits. Match one for an 8×${side(r)} blast.` },
    { id: 'pocket', name: 'Mini server', cost: 285, solder: true, from: 'Small, quiet, and it hardly needs any power.', text: (built, r = 1) => `Every use costs ${POCKET_COST} energy instead of 9. The first one still blasts ${side(r) + 1}×${side(r) + 1}.` }],
  [{ id: 'pc', name: 'Data centre', cost: 300, solder: true, from: 'Rows and rows of servers under one roof.', text: (built, r = 1) => built.includes('pocket') ? `First use per level: a row of short circuits, an 8×${side(r)} blast. Every use still costs ${POCKET_COST} energy.` : 'First use per level: short circuits across a row and a column. Match one to blow them all.' }],
  [{ id: 'ai', name: 'Assistant', cost: 390, from: 'A program that lives in the data centre and watches your board.', text: () => 'Marks a strong move for you, before every move.' }],
  [{ id: 'robot', name: 'Robot', cost: 470, from: 'The assistant got arms.', text: () => 'Makes one good move per level for you, without any heat.' }],
  [{ id: 'mind', name: 'AI', cost: 750, from: 'The robot has read the whole data centre. Twice.', text: () => 'Chips you clear charge it. Once full, it runs one of three programs: a chain reaction, a clean-up or a builder. Once per level.' }],
];
export const part = id => STAGES.flat().find(p => p.id === id);
export const inOrder = built => built.every((id, i) => STAGES[i]?.some(p => p.id === id));
export const nextStage = built => STAGES[built.length];
export const filled = ({ built, chips }) => chips >= (nextStage(built)?.[0].cost ?? Infinity);
export const solderText = ({ built = [], cards = [], soldered }) => part(!soldered && built.findLast(id => part(id).solder) || 'sand').text(built, 1 + cards.filter(c => c === 'board').length);

// Chips in the current part and the finished parts, from the log. An event without a count (older saves, given levels) is worth a typical level.
export function shop(log) {
  let level = 0, mined = 0;
  for (const e of log) {
    if (!('win' in e)) mined += e.chips || 0;   // chips kept after a fall back to the save point
    else if (++level >= SWEEP) mined += e.chips ?? TYPICAL;
  }
  const built = log.flatMap(e => e.build || []);
  return { built, mined, chips: Math.max(0, mined - built.reduce((s, id) => s + part(id).cost, 0)) };
}
// Finishes every part that has all its chips and returns them. Stops at a choice, which only the player can make.
// The log keeps when a part was finished, so replays know the tools of their time. Before Atto has opened the workshop nothing happens.
export function assemble(log) {
  const done = [];
  for (let p = shop(log); p.built.length && filled(p) && nextStage(p.built).length === 1; p = shop(log)) {
    done.push(nextStage(p.built)[0].id);
    log.push({ build: done.at(-1) });
  }
  return done;
}
// What an average player owns at a level.
export function typical(level) {
  const built = level < FROM.workshop ? [] : ['sand'];
  for (let chips = (level - SWEEP) * TYPICAL; built.length && filled({ built, chips });) {
    chips -= nextStage(built)[0].cost;
    built.push(nextStage(built)[0].id);
  }
  return built;
}

// Abilities won with patch cables, monitors and pause keys.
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
