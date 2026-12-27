// The workshop: code mined in won levels is sent home, where it grows into a rig. When a part has all its code it is finished, and the next, bigger one begins: from a microcontroller up to an AGI, without which nobody beats the admin.
// Most parts make the solder iron stronger. What they do on the board is in engine.js, code and finished parts are derived in progress.js.
import { FROM, SERVER, POCKET_COST, THINK, owns, bonus, lasts, left, moves, move, won, crashed } from './engine.js';

export const SWEEP = FROM.workshop;   // code counts from this level on
export const TYPICAL = 14;     // code of an average level, for levels won before it was counted
export const CPU = 10;         // code a CPU of the server mines with every win
export const MAX_CODE = 50;    // the most a single level can give. Mirrored screens would give twice that

// The solder iron makes short circuits. They go off when matched, neighbouring ones together. r: how far one reaches, 1 is 3×3.
const side = r => 2 * r + 1;

// In building order. A stage with two entries is a choice: the player gets one of them. cost: code it takes. from: how it grows out of the part before. solder: changes the solder iron. act: only from the level of the second act on.
export const AGI = 'mind';
// The ids are older than the names. They are in the logs of all players, so they stay.
export const STAGES = [
  [{ id: 'sand', name: 'Micro\u00adcontroller', cost: 0, solder: true, from: 'One tiny chip on the kitchen table. It mines like a snail, but it mines.', text: (built, r = 1) => `Makes a tile a short circuit. Match it to blast ${side(r)}×${side(r)}.` }],
  [{ id: 'silicon', name: 'Processor', cost: 45, solder: true, from: 'The microcontroller has asked for a big brother.', text: (built, r = 1) => `First use per level: 2 short circuits. Match one for a ${side(r) + 1}×${side(r)} blast.` }],
  [{ id: 'chip', name: 'Graphics card', cost: 70, solder: true, from: 'Made for games, used for mining. Sorry, gamers.', text: (built, r = 1) => `First use per level: 4 short circuits. Match one for a ${side(r) + 1}×${side(r) + 1} blast.` }],
  [{ id: 'board', name: 'Server rack', cost: 90, solder: true, from: 'Full of graphics cards. The heating stays off this winter.', text: (built, r = 1) => `First use per level: a row of short circuits. Match one for an 8×${side(r)} blast.` },
    { id: 'pocket', name: 'Mini server', cost: 90, solder: true, from: 'Small, quiet, and it hardly needs any power.', text: (built, r = 1) => `Every use costs ${POCKET_COST} energy instead of 9. The first one still blasts ${side(r) + 1}×${side(r) + 1}.` }],
  [{ id: 'pc', name: 'Data centre', cost: 110, solder: true, from: 'Rows and rows of racks. The neighbours think it is a sauna.', text: (built, r = 1) => built.includes('pocket') ? `First use per level: a row of short circuits, an 8×${side(r)} blast. Every use still costs ${POCKET_COST} energy.` : 'First use per level: short circuits across a row and a column. Match one to blow them all.' }],
  [{ id: 'ai', name: 'AI', cost: 330, from: 'It lives in the data centre, reads along and has opinions.', text: () => `Marks a strong move for you with a blue line between two tiles. Takes ${THINK} energy per move, and you can turn it off.` }],
  [{ id: AGI, name: 'AGI', cost: 415, from: 'The AI has read the whole internet. Twice. Now it writes its own code.', text: () => 'Runs one of three programs for you, once per level. The coins you mine in a level charge it. And only the AGI can outsmart the admin in level 100.' }],
  [{ id: 'mind2', name: 'AGI 95', cost: 420, act: SERVER.first, from: 'Now with a Start button.', text: () => 'Runs twice per level. Every run needs a charge of its own.' }],
  [{ id: 'mind3', name: 'AGI 2000', cost: 520, act: SERVER.first, from: 'The millennium bug was afraid of it.', text: () => 'Starts every level with a full charge.' }],
  [{ id: 'mind4', name: 'AGI XP', cost: 650, act: SERVER.first, from: 'Green hills, blue sky, total control.', text: () => `Runs as often as you charge it. Every run also cools the PC by ${CHILL}°.` }],
];
export const CHILL = 25;
export const MARKET = STAGES.findIndex(s => s.some(p => p.id === 'board')) + 1;   // the NFTs are on sale from that many parts on
export const part = id => STAGES.flat().find(p => p.id === id);
export const inOrder = built => built.every((id, i) => STAGES[i]?.some(p => p.id === id));
export const minds = built => built.filter(id => id.startsWith(AGI));   // the AGI and its later versions
// The admin sits in front of the PC in level 100. Without the AGI that level stays closed.
export const sealed = p => p.level === FROM.finale && !p.built.includes(AGI);
// level: the current one, because the last stages belong to the second act.
export const nextStage = (built, level = Infinity) => STAGES[built.length]?.[0].act > level ? undefined : STAGES[built.length];
export const filled = ({ built, code, level }) => code >= (nextStage(built, level)?.[0].cost ?? Infinity);
export const solderText = ({ built = [], cards = [], soldered }) => part(!soldered && built.findLast(id => part(id)?.solder) || 'sand').text(built, 1 + cards.filter(c => c === 'board').length);

// What the CPUs of the server mine when a level is won: every one that was taken over before.
export const mining = n => CPU * Math.max(0, Math.min(n, SERVER.last + 1) - SERVER.first);
// Chips in the current part and the finished parts, from the log. An event without a count (older saves, given levels) is worth a typical level.
export function shop(log) {
  let level = 0, mined = 0, paid = 0;   // paid: for parts, for other cards (shuffle), for pictures and for ranks (both coins)
  for (const e of log) {
    if ('win' in e) paid = Math.min(paid, mined);   // a price can have gone up since a part was bought: nobody paid more than there was
    paid += (part(e.build)?.cost || 0) + (e.shuffle || 0) + (e.sell ? -e.coins : e.coins || 0);   // a sold picture gives coins back
    if (!('win' in e)) mined += e.code || e.mine || 0;   // code kept after a fall back to the save point, or mined in a replay
    else if (++level >= SWEEP) mined += (e.code ?? TYPICAL) + mining(level);
  }
  const built = log.flatMap(e => e.build || []).filter(part);   // older games built a robot, too
  return { built, mined, level: level + 1, code: Math.max(0, mined - paid) };
}
// Finishes every part that has all its code and returns them. Stops at a choice, which only the player can make.
// The log keeps when a part was finished, so replays know the tools of their time. Before Atto has opened the workshop nothing happens.
export function assemble(log) {
  const done = [];
  for (let p = shop(log); p.built.length && filled(p) && nextStage(p.built, p.level).length === 1; p = shop(log)) {
    done.push(nextStage(p.built)[0].id);
    log.push({ build: done.at(-1) });
  }
  return done;
}
// The switch of the AI. A level knows it by its parts: while the AI is off, another entry keeps its place.
const OFF = 'ai off', flip = built => built.map(id => id === 'ai' ? OFF : id === OFF ? 'ai' : id);
export const SWITCH = { id: 'ai', name: 'AI', cost: 0, aim: false, text: part('ai').text() };
export const hasSwitch = S => (owns(S, 'ai') || owns(S, OFF)) && !bonus(S);
export const running = ({ built, ai }) => ai ? built : flip(built);
export const flipAI = S => ({ ...S, built: flip(S.built) });
// What an average player owns at a level.
export function typical(level) {
  const built = level < FROM.workshop ? [] : ['sand'];
  let code = (level - SWEEP) * TYPICAL;
  for (let n = SERVER.first; n < level; n++) code += mining(n);
  while (built.length && filled({ built, code, level })) {
    code -= nextStage(built)[0].cost;
    built.push(nextStage(built)[0].id);
  }
  return built;
}

// Abilities won with patch cables, monitors and pause keys.
const stock = S => (S.free || 0) + lasts(S, 'twice') + lasts(S, 'still');
// The best move as far as it can be seen: looks only at the first clear, so it never gives away tiles you cannot see yet.
export function strong(S, among = moves(S)) {   // among: the moves to choose from
  const open = s => s.goals.reduce((a, g) => a + left(s, g), 0);
  return among.map(m => {
    const step = move(S, ...m).steps.find(q => q.k === 'clear'), after = step.S;
    return { m, after, gain: open(S) - open(after), earns: stock({ ...after, moves: S.moves + 1 }) > stock({ ...S, moves: S.moves + 1 }), cool: S.heat - after.heat, v: (won(after) ? 1000 : crashed(after) ? -1000 : 0) + (open(S) - open(after)) * 2 + (S.heat - after.heat) * (S.heat / 40) + step.made.length + (stock({ ...after, moves: S.moves + 1 }) - stock({ ...S, moves: S.moves + 1 })) * 2 };
  }).sort((a, b) => b.v - a.v)[0];
}
