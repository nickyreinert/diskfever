// The late helpers: rewind and the AI with its three programs. Usage: node test/helpers.js
import assert from 'node:assert/strict';
import * as E from '../js/engine.js';
import { build } from '../js/levels.js';
import { derive, history, fromCode, toCode, fallBack } from '../js/progress.js';
import { begin } from '../js/replay.js';
import { STAGES, strong } from '../js/workshop.js';
import { AI, FULL, PROGRAMS, charge, hasAI, mess, program, ready } from '../js/ai.js';
import { LENGTH, REWIND_FROM, hasRewind, onTape, rewind, taped } from '../js/rewind.js';

const ALL = STAGES.map(q => q[0].id), json = S => JSON.parse(JSON.stringify(S));
const level = (n, seed) => build(n, seed, derive(history(n, true, seed)).cards, ALL.filter(id => !/\d/.test(id)));
const play = S => onTape(S, E.move(S, ...strong(S).m).S), over = S => E.won(S) || E.crashed(S);
const bare = ({ tape, rewound, used, ...S }) => json(S);

// ---------- Rewind ----------
assert(!hasRewind(level(REWIND_FROM - 1, 1)) && hasRewind(level(REWIND_FROM, 1)));
assert.equal(onTape(level(20, 1), play(level(20, 1))).tape, undefined, 'no tape before the tape drive is found');
let longest = 0;
for (const n of [48, 49, 51, 61, 66, 71, 76, 81, 90, 91, 100]) for (let seed = 1; seed <= 6; seed++) {
  let S = level(n, seed);
  const seen = [S];
  assert.equal(taped(S), 0);
  for (let k = 0; k < 5 && !over(S); k++) seen.push(S = json(play(S)));   // json: as after a reload
  if (over(S)) continue;
  longest = Math.max(longest, JSON.stringify(S.tape).length);
  assert.equal(taped(S), LENGTH);
  const { S: back, steps } = rewind(S);
  assert.deepEqual(bare(back), bare(seen.at(-1 - LENGTH)), `level ${n}: board, heat, goals, boss and random numbers are back`);
  assert.deepEqual([back.rewound, back.tape, taped(back), steps.length, steps.at(-1).k], [1, undefined, 0, LENGTH + 1, 'end']);
  assert.deepEqual(bare(E.move(back, ...strong(back).m).S), bare(E.move(seen.at(-1 - LENGTH), ...strong(seen.at(-1 - LENGTH)).m).S), 'the same move has the same result again');
  assert.equal(taped(onTape(back, play(back))), 0, 'once per level');
}
assert(longest < 5000, `the tape stays small: ${longest}`);
{   // a tool is taken back together with the move before it, one before the first move stays
  const S = { ...level(60, 3), energy: 20, heat: 50 }, spray = E.TOOLS[2], cooled = onTape(S, E.use(S, spray).S), moved = play(cooled), again = onTape(moved, E.use({ ...moved, energy: 20 }, spray).S);
  assert.deepEqual([taped(cooled), taped(moved), taped(again)], [0, 1, 1]);
  assert.deepEqual(bare(rewind(again).S), bare(cooled));
}

// ---------- AI ----------
const LATER = STAGES.findIndex(q => q[0].act), FIRST = ALL.slice(0, LATER);   // the workshop before the second act
{   // later versions: twice, charged from the start, as often as there are coins
  const of = (k, more) => ({ ...level(94, 1), code: 0, built: ALL.slice(0, LATER + k), ...more });
  assert.deepEqual([0, 1, 2, 3].map(k => [ready(of(k)), ready(of(k, { code: FULL, mind: 1 })), ready(of(k, { code: 2 * FULL, mind: 1 })), ready(of(k, { code: 9 * FULL, mind: 3 }))]), [[false, false, false, false], [false, false, true, false], [true, true, true, false], [true, true, true, true]]);
  assert.equal(program(of(3, { heat: 60 }), 'build').S.heat, 35);
}
for (const bad of [{}, { code: FULL - 1 }, { code: FULL, mind: 1, built: FIRST }, { code: FULL, built: ALL.filter(id => id !== AI.id) }]) assert(!ready({ ...level(94, 1), ...bad }));
assert(ready({ ...level(94, 1), code: FULL }) && charge({ code: 500 }) === FULL && !hasAI(build(97, 1, [], ALL)));
for (const { id } of PROGRAMS) for (const n of [82, 86, 88, 90, 92, 94, 96, 99, 100, 130]) for (let seed = 1; seed <= 5; seed++) {
  let S = level(n, seed);
  for (let k = 0; k < 2 && !over(S); k++) S = play(S);
  if (over(S)) continue;
  S = { ...S, code: FULL, heat: 60 };
  const before = json(S), { S: after, steps } = program(S, id), kinds = steps.map(q => q.k), at = `${id} ${n}/${seed}`;
  assert.deepEqual(json(S), before, 'the old state is not touched');
  assert.deepEqual(json(program(before, id).S), json(after), 'the same board gives the same result, also after a reload');
  assert.deepEqual([after.mind, after.used, ready(after), kinds[0], kinds.at(-1)], [1, S.used + 1, false, 'mind', 'end'], at);
  assert.equal(new Set(after.grid.map(c => c.id)).size, 64, at);
  assert(!E.groups(after.grid).length && (E.won(after) || E.moves(after).length), `${at}: a tidy board with a move left`);
  // It is one move: five steps, but one turn for the boss.
  assert.equal(after.moves - S.moves, id === 'build' ? 0 : 1, at);
  assert(kinds.filter(k => ['boss', 'stagger', 'phase'].includes(k)).length <= 1, at);
  if (S.boss && !kinds.includes('boss') && !kinds.includes('phase')) assert(after.boss.plan.in >= S.boss.plan.in - 1, `${at}: the boss counts down by one`);
  if (S.boss?.finale) assert(E.phase(after) - E.phase(S) <= 1, `${at}: one part of the last boss at most`);
  if (id === 'chain') assert(kinds.filter(k => k === 'surge').length <= 6 && (kinds.includes('boss') || after.heat <= 60), `${at}: no heat of its own`);
  if (id === 'clean') {
    const swept = steps.find(q => q.k === 'sweep').S;
    assert(!mess(swept).some(i => swept.grid[i].t !== E.SCANNER) && !swept.popups?.length && !swept.floor.some(Boolean), at);
  }
  if (id === 'build') {
    const pairs = steps.filter(q => q.k === 'build').map(q => q.cells);
    assert(pairs.length && pairs.every(([a, b]) => E.legal(after, a, b)), `${at}: every pair can be swapped`);
    assert.deepEqual([E.lasts(after, 'still'), after.heat, E.heatPerMove(after)], [E.lasts(S, 'still') + 2, 60, 0], at);
  }
}
{   // abilities in stock are still there after a program
  const S = { ...level(94, 2), code: FULL }; S.twice = S.moves + 1;
  assert.equal(E.lasts(program(S, 'chain').S, 'twice'), E.lasts(S, 'twice'));
}

// ---------- Save codes ----------
const load = log => fromCode('PWNED1.' + btoa(JSON.stringify([7, log, 2, 5, []])));
for (const met of ['rewind', 'mind']) assert.deepEqual(load([{ win: 1 }, { met }]).game.log, [{ win: 1 }, { met }]);
for (const met of ['robot', 'chain', '', 1, null, ['rewind'], { rewind: 1 }]) assert.equal(load([{ win: 1 }, { met }]), null);
assert.deepEqual(derive(load(ALL.map(build => ({ build }))).game.log).built, ALL);
for (const ids of [[...FIRST.slice(0, -2), 'mind'], [...ALL, 'mind'], ['mind']]) assert.equal(load(ids.map(build => ({ build }))), null);
console.log(`Rewind (tape up to ${longest} characters) and all programs of the AI: ok`);

// Tired defense: each crash in a level takes a few percent off the heat of the next try, also after a fall back to the save point. Winning the level ends it, and the player can turn it off.
{
  const { begin } = await import('../js/replay.js'), { history } = await import('../js/progress.js'), log = history(34, false, 7), { heatPerMove } = await import('../js/engine.js'), { fallBack, eased, toCode } = await import('../js/progress.js'), crash = { crash: 1 };
  const step = (...more) => begin(7, [...log, ...more]).heatStep, heat = [0, 1, 2, 5, 9].map(n => step(...Array(n).fill(crash)));
  const fail = (ok, what) => { if (!ok) throw Error(`tired defense: ${what}, ${heat}`); };
  fail(heat.every((h, i) => !i || h < heat[i - 1]) && heat[0] - heat[1] < 1, 'small steps without an end');
  fail(step({ tired: 0 }, crash, crash) === heat[0] && step(crash, { tired: 10 }) < heat[1], 'the setting counts from the next try on');
  const S = begin(7, [...log, crash]), sum = Array.from({ length: 100 }, (_, moves) => heatPerMove({ ...S, moves, grid: [], cable: undefined })).reduce((a, b) => a + b);
  fail(Math.abs(sum - 100 * S.heatStep) < 1, 'whole degrees that add up');
  const back = fallBack([...log, crash, crash, crash, { tired: 4 }]), again = [...back, ...log.slice(derive(back).checkpoint).filter(e => !e.build)], p = derive(again);
  fail(p.level === 34 && p.failed === 3 && p.tired === 4 && derive([...again, { win: 1 }]).failed === 0 && derive(back).failed === 0, 'kept per level');
  fail(JSON.stringify([eased([...log, crash, crash, { win: 1 }]), eased([...again, { win: 1 }]), eased([...log, { tired: 0 }, crash, { win: 1 }])]) === '[{"tries":2,"won":1},{"tries":3,"won":1},{"tries":0,"won":0}]', 'statistics');
  const load = log => fromCode(toCode({ game: { seed: 7, log }, best: { level: 34, score: 1 }, awards: [] }));
  fail(load(again) && load([...log, { tired: 0 }, { met: 'tired' }]) && ![{ tired: 11 }, { tired: -1 }, { tired: '3' }, { win: 1, tired: 3 }, { lost: 1, tries: [3, 3] }, { lost: 1, tries: ['3'] }, { lost: 1, tries: 3 }, { crash: 1, tries: [3] }].some(e => load([...log, e])), 'save codes');
}
// The ice spray needs heat
{
  const S = { ...level(60, 3), energy: 20 }, spray = E.TOOLS[2];
  if (!(E.canUse({ ...S, heat: 1 }, spray) && !E.canUse({ ...S, heat: 0 }, spray) && !E.canUse({ ...S, heat: 0.3 }, spray) && !E.canUse({ ...S, heat: 50, energy: 0 }, spray))) throw Error('ice spray: only with heat and energy');
}

// The thermostat
{
  const fans = n => Array(n).fill('fan'), S = { ...build(89, 3, fans(3), ALL), energy: 35, heat: 70, auto: 1 }, end = T => E.finish(JSON.parse(JSON.stringify(T)), E.newTurn(T)), autos = T => end(T).steps.filter(q => q.auto).length;
  const { S: T } = end(S), used = autos(S);
  assert(used > 0 && T.heat + E.heatPerMove(T) < 100, 'the next move is safe');
  assert.deepEqual([T.energy, T.used, T.heat], [35 - used * E.autoCost(S), S.used, 70 - used * E.SPRAY_COOL]);
  assert(E.autoCost(S) > E.toolCost(S, E.TOOLS[2]) && !E.crashed(end({ ...S, heat: 110 }).S), 'dearer than by hand, and it prevents a crash');
  assert.deepEqual([{ energy: E.autoCost(S) - 1 }, { auto: 0 }, { auto: undefined }, { cards: fans(2) }, { level: 80 }, { heat: 0 }].map(q => autos({ ...S, ...q })), [0, 0, 0, 0, 0, 0]);
  const log = history(89, true, 3), game = l => fromCode(toCode({ game: { seed: 3, log: l, run: null }, best: { level: 89, score: 9 }, awards: [] }));
  assert.deepEqual([derive(log).auto, derive([...log, { auto: 0 }]).auto, derive(fallBack([...log, { auto: 0 }, { crash: 1 }])).auto, begin(3, [...log, { auto: 0 }]).auto, begin(3, log).auto], [1, 0, 0, 0, 1]);
  assert(game([...log, { auto: 0 }, { met: 'auto' }]) && !game([...log, { auto: 2 }]) && !game([...log, { auto: 1, win: 1 }]));
  let R = S; for (let n = 0; n < 2 && !over(R); n++) R = onTape(R, E.move(R, ...E.moves(R)[0]).S);
  assert.equal(rewind({ ...R, auto: 0 }).S.auto, 0, 'rewind leaves the switch alone');
}
