// The workshop: chips cleared in won levels flow into a computer part. When it has all its chips it is finished, and the next, bigger one begins: from a circuit board up to an AI.
// Most parts make the solder iron stronger. What they do on the board is in engine.js, chips and finished parts are derived in progress.js.
import { FROM, POCKET_COST, lasts, left, moves, move, won, crashed } from './engine.js';

export const SWEEP = 18;       // chips count from this level on, just before the workshop opens
export const TYPICAL = 35;     // chips of an average level, for levels won before chips were counted
export const MAX_CHIPS = 100;   // the most a single level can give

// In building order. A stage with two entries is a choice: the player gets one of them. cost: chips it takes. from: how it grows out of the part before. solder: changes the solder iron.
// The ids are older than the names. They are in the logs of all players, so they stay.
export const STAGES = [
  [{ id: 'sand', name: 'Kleine Hütte', cost: 0, solder: true, from: 'Dein erstes Holz ist verbaut.', text: () => 'Die Kitzelfeder kitzelt ein Tier.' }],
  [{ id: 'silicon', name: 'Hundehütte', cost: 110, solder: true, from: 'Hier passen zwei Hunde hinein.', text: () => 'Die Feder kitzelt erst mal zwei Tiere.' }],
  [{ id: 'chip', name: 'Kaninchenstall', cost: 230, solder: true, from: 'Vier Freunde wohnen jetzt hier.', text: () => 'Die Feder kitzelt erst mal vier Tiere.' }],
  [{ id: 'board', name: 'Hüpfbahn', cost: 285, solder: true, from: 'Hier hüpft eine ganze Hundereihe.', text: () => 'Die Feder kitzelt erst mal eine Reihe.' },
    { id: 'pocket', name: 'Baumhaus', cost: 285, solder: true, from: 'Klein und gemütlich, hoch im Baum.', text: () => `Die Feder kostet nur noch ${POCKET_COST} Knochen.` }],
  [{ id: 'pc', name: 'Hundehof', cost: 300, solder: true, from: 'Ein großer Hof für alle Hunde.', text: built => built.includes('pocket') ? 'Die Feder kitzelt erst mal eine Reihe.' : 'Die Feder kitzelt in zwei Richtungen.' }],
  [{ id: 'ai', name: 'Spürnase', cost: 390, from: 'Ein schlauer Hund zieht ein.', text: () => 'Die Spürnase zeigt dir gute Züge.' }],
  [{ id: 'robot', name: 'Flitz', cost: 470, from: 'Der schnellste Hund kommt zu dir.', text: () => 'Flitz macht einen Zug für dich.' }],
  [{ id: 'mind', name: 'Festplatz', cost: 750, from: 'Der Hof ist fertig. Jetzt wird gefeiert!', text: () => 'Drei Spiele helfen dir im Level.' }],
];
export const part = id => STAGES.flat().find(p => p.id === id);
export const inOrder = built => built.every((id, i) => STAGES[i]?.some(p => p.id === id));
export const nextStage = built => STAGES[built.length];
export const filled = ({ built, chips }) => chips >= (nextStage(built)?.[0].cost ?? Infinity);
export const solderText = ({ built = [], soldered }) => part(!soldered && built.findLast(id => part(id).solder) || 'sand').text(built);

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
