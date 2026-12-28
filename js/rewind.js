// Rewind: an old tape drive that takes back the last moves with everything they did: heat, goals, boss, energy, random numbers. Once per level.
// S.tape holds what each move changed, the oldest first. A tool that was used after a move is taken back together with it.
// The random numbers go back too, so the same move brings the same result again: rewinding helps to choose better, not to roll again.
import { bonus } from './engine.js';

export const REWIND_FROM = 48;   // not in FROM of the engine: it changes no board and no step on the map
export const LENGTH = 3;   // moves on the tape
export const REWIND = { id: 'rewind', name: 'Rewind', cost: 0, aim: false, text: `Takes back your last ${LENGTH} moves with everything they did. Once per level.` };
export const hasRewind = S => (S.level >= REWIND_FROM || S.rig >= REWIND_FROM) && !bonus(S);
export const taped = S => S.rewound ? 0 : S.tape?.length || 0;   // moves that can be taken back

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
// What to put back to get from the later state to the earlier one. Of the board only the changed cells, to keep the save small.
function changes(old, now) {
  const out = {};
  for (const k of new Set([...Object.keys(old), ...Object.keys(now)])) {
    if (k === 'tape' || same(old[k], now[k])) continue;
    out[k] = ['grid', 'back', 'floor'].includes(k) ? Object.fromEntries(old[k].flatMap((c, i) => same(c, now[k][i]) ? [] : [[i, c]])) : old[k] ?? null;
  }
  return out;
}
function restore(now, entry) {
  const S = { ...now };
  for (const [k, v] of Object.entries(entry)) if (['grid', 'back', 'floor'].includes(k)) S[k] = now[k].map((c, i) => v[i] ?? c); else if (v === null) delete S[k]; else S[k] = v;
  return S;
}
// The state after an action, with the tape rolled on.
export function onTape(before, after) {
  if (!hasRewind(after) || after.rewound) return after;
  const tape = before.tape || [], last = tape.at(-1);
  if (after.moves > before.moves) return { ...after, tape: [...tape, changes(before, after)].slice(-LENGTH) };
  return last ? { ...after, tape: [...tape.slice(0, -1), changes(restore(before, last), after)] } : after;
}
export function rewind(from) {
  let S = from;
  const { tape, ...rest } = from, steps = tape.slice().reverse().map(entry => ({ k: 'rewind', S: S = restore(S, entry) }));
  S = { ...S, rewound: 1, used: rest.used + 1, ...(from.built && { built: from.built }), ...(from.auto !== undefined && { auto: from.auto }) };   // the switches of the AI and the thermostat stay where they are
  delete S.tape;
  return { S, steps: [...steps, { k: 'end', S }] };
}
