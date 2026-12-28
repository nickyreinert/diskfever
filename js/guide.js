// Atto, the helper: a paper clip. Explains each feature in the level where it unlocks.
import { SERVER, WORLD, BAY, THINK, NEW, PATCH, SPEAKER, TAB, MONITOR, WORM, BUFFER, PAUSE, JOKER, MOUSE, COPIES, FROM, FAN, BAT, SCANNER, MAGNET, TERM, LOG, CD, QUBIT, CODE, LINK_HEAT, COPY, LOG_COOL, TRIAL, POPUP, MAX_POPUPS, CHANNEL, BUNDLE_COOL, PIPE, PIPE_COOL, FINALE, blocked, phase, TOOLS, STAGGER, SLOW, FLIP, cableCells, moves, canUse, undo, solveMove, left } from './engine.js';
import { strong } from './workshop.js';
import { REWIND_FROM } from './rewind.js';
import { source, isBonus, bonusKind } from './levels.js';
import { missing } from './map.js';
import { MINIS } from './minis.js';
import { cells as diskCells } from './defrag.js';
import { solve as provable } from './scan.js';
import { spots } from './solder.js';
import { moves as fitting, near, SYMBOL } from './chain.js';
import { solve } from './puzzle.js';
import { bookTour } from './book.js';
import { NAME } from './sprites.js';

const cells = (S, test) => S.grid.flatMap((c, i) => test(c, i) ? [i] : []);
const kind = t => S => cells(S, c => c.t === t);
const special = S => cells(S, c => c.s || c.t === MAGNET);

// One step: text, plus what to point at (point = page element, look = board tiles).
export const RAID_TEXT = 'Mirrored screen: what your match clears on one side goes on the other, too. Chain reactions stay on their side.';
const TOUR = {
  1: [
    { text: "CONNECT 64000. w00t, you made it! I'm Atto, your h4x0r sensei." },
    { text: 'Mission: get root on that Personal Computer. ISDN is hop 1. We go on until hop 10, until all their base are belong to us!' },
    { text: 'Your target: clear that many of these tiles. Counter at zero, level 0wned.', point: 'goals' },
    { text: 'Swap neighbours to line up three. Try these!', look: S => moves(S)[0] },
  ],
  2: [{ text: 'Chains give more points.' }],
  [FROM.heat]: [
    { text: 'Every move adds heat. At 100° somebody pulls the plug.', point: 'heat' },
    { text: 'Fans cool 3° each. Lining them up adds no heat.', look: kind(FAN) },
    { text: 'Your cards. A new one every second level.', point: 'rig' },
  ],
  [FROM.special]: [
    { text: 'Four in a row: a read head. It clears a line.', look: S => cells(S, c => c.s === 'row') },
    { text: 'L or T: a short circuit. It clears 3×3.', look: S => cells(S, c => c.s === 'bomb') },
    { text: 'Five in a row: a magnet. It takes one whole kind.', look: kind(MAGNET) },
    { text: 'Swap one to set it off. Swap two for a bigger bang.', look: special },
  ],
  [FROM.bonus]: [
    { text: 'Solder: build a trace from the red battery up to the lamp. Drag the parts onto the board.', look: S => S.mini.parts.map((_, p) => S.mini.w * S.mini.h + p) },
    { text: 'Tap a part to turn it, in the tray or on the board. Win: a repaired backup.' },
  ],
  [FROM.tools]: [
    { text: 'Batteries charge energy.', look: kind(BAT) },
    { text: 'Tools cost energy, not moves.', point: 'tools' },
  ],
  [FROM.boss]: [
    { text: 'A security program! Everything you clear hurts it.', point: 'goals' },
    { text: 'Glowing tiles deal triple damage.', look: S => kind(S.boss?.weak)(S) },
    { text: `${STAGGER} damage in one move delays its attack.`, point: 'goals' },
  ],
  [FROM.sector]: [{ text: 'The firewall. Match on top of the bricks to break them.', look: S => cells(S, (c, i) => S.floor[i]) }],
  [FROM.side]: [{ text: 'Tilted! New tiles come from the left.' }],
  [FROM.virus]: [
    { text: 'Virus scanners are hunting us! Match next to one to delete it.', look: kind(SCANNER) },
    { text: `Every ${SLOW} moves the marked tile becomes a scanner. Clear it first.`, look: S => cells(S, c => c.id === S.target) },
  ],
  [FROM.lock]: [{ text: 'Write protection: grey tiles are locked. A match opens them.', look: S => cells(S, c => c.lock) }],
  [FROM.puzzle]: [
    { text: 'Puzzle: clear every tile. Win a tool charge.', point: 'goals' },
    { text: 'Few swaps, each must match. Order matters.', point: 'goals' },
    { text: 'Undo is free. Ask me if stuck.', point: 'tools' },
  ],
  [FROM.puzzle + 1]: [{ text: 'More puzzles: in the menu under Game modes.', point: 'menu', of: 'minis' }],
  [FROM.raid]: [{ text: RAID_TEXT }],
  [FROM.depth]: [{ text: 'The next tile waits behind each one.' }],
  [FROM.defrag]: [
    { text: 'Each letter is a file. Line its parts up in order.', look: S => diskCells(S.mini).flatMap((c, i) => c?.f === 0 ? [i] : []) },
    { text: 'Drag parts to empty spots. Win a tool charge.', point: 'goals' },
    { text: 'Undo is free.', point: 'tools' },
  ],
  [FROM.flip]: [{ text: `Gravity turns every ${FLIP} moves.`, point: 'msg' }],
  [FROM.cable]: [
    { text: `SCSI cable: each tile cleared on it adds ${LINK_HEAT}°.`, look: cableCells },
    { text: 'Blast a terminator off, and the cable is dead.', look: kind(TERM) },
  ],
  [FROM.scan]: [
    { text: 'Open all good sectors. The first tap is safe.', point: 'goals' },
    { text: 'A number counts the bad neighbours. No guessing needed.' },
    { text: 'Tap to mark a bad one, hold to open a good one. A wrong open costs a try.', point: 'tools' },
  ],
  [FROM.hot]: [{ text: 'Each burning tile adds 1° a move. Clear it.', look: S => cells(S, c => c.hot) }],
  [FROM.chain]: [
    { text: 'Empty the table: tap its cards, one by one, and they go onto the chain. This is the last card of the chain.', look: S => [S.mini.table.length + 1] },
    { text: S => `The same symbol always fits. On this ${SYMBOL[S.mini.first.t]} goes any other ${SYMBOL[S.mini.first.t]}.`, look: S => [S.mini.table.length + 1] },
    { text: S => `Another symbol fits only if its number is one higher or one lower. On this ${S.mini.first.n} goes any ${near(S.mini, S.mini.first)}.`, look: S => [S.mini.table.length + 1] },
    { text: 'Bright cards fit right now.', look: S => fitting(S.mini) },
    { text: 'No bright card? Tap the red pile for a spare card. Undo is free.', look: () => [-1] },
  ],
  [FROM.twin]: [{ text: 'Two padlocks: two matches.', look: S => cells(S, c => c.lock > 1) }],
  [FROM.mail]: [
    { text: `Log files record us. Drop them into the trash: ${LOG_COOL}° cooler each. Blasts do nothing.`, look: kind(LOG) },
    { text: `Every ${COPY} moves one copies itself.` },
  ],
  [FROM.trial]: [
    { text: `Swap a driver CD: for ${TRIAL} moves every match leaves a read head.`, look: kind(CD) },
    { text: 'Pick a good moment.' },
  ],
  [FROM.popup]: [{ text: `A warning window! It adds no heat, but you cannot swap the tiles below it. Clear next to it to close it. As long as one is open, another one opens every ${POPUP} moves, up to ${MAX_POPUPS}. Close the last one and you have peace.`, look: S => cells(S, (c, i) => blocked(S, i)) }],
  [FROM.isdn]: [
    { text: `Duplex, both sides of the sheet: clear ${CHANNEL}+ tiles left and right in one move. ${BUNDLE_COOL}° cooler, plus energy.` },
    { text: 'The lamps at the top count along, for each half on its own: one for every tile the move clears there. All of them have to light up in the same move.', look: () => [1, 2, 5, 6] },
  ],
  [FROM.pipe]: [{ text: `The vents: open all ${PIPE} slats to lose ${PIPE_COOL}°.`, look: S => S.pipe?.cells || [] }],
  [FROM.finale]: [
    { text: 'Level 100: the admin sits right in front of the PC. They do not know about our AGI!', point: 'goals' },
    { text: `${FINALE.length} parts. The PC cools down between them.`, point: 'goals' },
    { text: 'Drop the log files into the trash to hurt them.', arcade: 1 },
  ],
  [SERVER.first]: [
    { text: 'Every CPU you take over mines for us with every win. The coins make our AGI stronger.' },
    { text: 'No more cards from here on, the slots are full. Bosses still leave trainer modules in the attic.' },
  ],
  [FROM.dark]: [{ text: 'Power cut! You only see what is close to your last moves. Tap a tile to look around there.' }],
  [FROM.bay]: [{ text: `Hot swap: every ${BAY} moves the marked row slides out and comes back with new tiles.`, look: S => cells(S, (c, i) => Math.floor(i / 8) === S.bay) }],
  [FROM.quant]: [
    { text: 'No simple firewall any more: they run a quantum computer against us! Its blocks stand in the way, and nothing breaks them.', look: S => cells(S, c => c.t === QUBIT) },
    { text: 'But a line can jump over a block, across or down: two on one side and one on the other are three in a row. Spooky.', look: S => { const i = cells(S, (c, i) => c.t === QUBIT && i % 8 > 1)[0]; return [i - 2, i - 1, i, i + 1]; } },
  ],
  [SERVER.last]: [{ text: 'The last CPU. The BOFH guards it, the Bastard Operator From Hell. After that, the whole office is ours.', point: 'goals' }],
  [WORLD.first]: [{ text: 'Every region we take works for us from now on: less heat, more energy or less to do. The order is up to you.' }],
  [WORLD.last]: [{ text: 'The last region. The WOPR guards it. Shall we play a game?', point: 'goals' }],
  [WORLD.last + 1]: [{ text: 'The world is ours. Infiltrate any region again, as often as you like. It only gets harder.' }],
};
// What Atto says about each later tile the first time the player meets it. The same words are in the rules.
export const TILE = {
  [PATCH]: 'Patch cable: match three for a free swap of any two neighbours, no match needed.',
  [SPEAKER]: 'Speaker: match three and one turns loud. Match the loud one and it turns into a short circuit.',
  [TAB]: 'Esc key: match three to clear the same cells on the other side, too.',
  [MONITOR]: 'Monitor: match three to mine a coin like code, and your next move counts double.',
  [WORM]: `Worm: swap it to line up three. It copies the tile you swapped with it onto ${COPIES} tiles next to the line.`,
  [BUFFER]: 'Frame buffer: charges when you clear next to it. Clear it to get the charge as energy.',
  [PAUSE]: 'Pause key: match three, and your next move adds no heat and nobody attacks.',
  [MOUSE]: 'Mouse: match three to drag a whole row or column. Tap the mouse below the board first.',
  [CODE]: 'Code: line up three to mine a coin. More in a row, more coins.',
  [JOKER]: 'Wildcard: joins any line, as whatever kind is missing.',
};
// New tiles on this board that were not explained yet: at most two at once, the latest first, and none next to another new thing.
// Tools that join late, explained once.
export const HELPER = {
  ai: { text: `The blue line is your AI: it marks a strong move. That takes ${THINK} energy per move. Tap AI to turn it off or on.`, point: 'tools' },
  rewind: { text: 'Rewind: takes back three moves, once per level.', point: 'tools' },
  mind: { text: 'AGI: mine coins to charge it, then tap.', point: 'tools' },
  compiler: { text: 'Compiler: tap it, then a kind of tile you do not need. It is gone until the level ends.', point: 'tools' },
};
export const strangers = (S, met) => tour(S).length ? [] : Object.values(NEW).reverse().filter(t => !met.includes(t) && S.grid.some(c => c?.t === t)).slice(0, 2);
export const meet = t => ({ text: TILE[t], look: kind(t) });
const kindOf = S => S.mini?.k || (S.puzzle ? 'puzzle' : 'bonus');
// The last boss changes in the middle of the level.
const PARTS = [[], [
  { text: 'The admin gets nervous! Now come the warnings. Close them early, and use the driver CDs I found for you.', look: S => cells(S, (c, i) => c.t === CD || blocked(S, i)) },
], [
  { text: 'The last part: the admin reaches for the plug! Clear both sides, open the vents, and finish this!', look: S => S.pipe.cells },
]];
export const partTour = S => PARTS[phase(S)];
export const tour = S => missing(S.level, S) ? [] : S.puzzle?.n ? bookTour(S) : isBonus(S.level) && kindOf(S) !== bonusKind(S.level) ? [] : (TOUR[S.level] || []).filter(q => !(S.story && q.arcade) && !S.off?.includes(q.of)).map(q => ({ ...q, text: q.text.call ? q.text(S) : q.text }));   // older saves can hold another bonus game than this level has now

// Offered once, at the start of a boss fight, to whoever has not picked a mode yet.
export const STORY = { text: 'Too hot, too many attacks? In story mode the PC heats up half as much, bosses are half as strong, and whatever blocks your tiles is gone: padlocks, scanners, warnings and the like. Arcade mode is the full game. You can switch at any time in the settings.' };
// Offered once each, at the start of the first level that has it. of: what the player can turn off, see GIMMICKS in log.js.
const AGAIN = 'Turn it off and you never see it again. You can switch it back on at any time: Menu, Settings, Extras.';
export const OFFERS = [
  { of: 'minis', fits: S => !!(S.mini || S.puzzle), text: `Not your kind of game? Mini-games can be replaced by normal levels with the same reward. ${AGAIN}` },
  { of: 'dark', fits: S => !!S.lit, text: `No fun in the dark? The power can stay on. ${AGAIN}` },
  { of: 'below', fits: S => S.dir === 'up' || !!S.flip, text: S => `${S.dir === 'up' ? 'Here new tiles come from below' : 'When gravity turns, new tiles come from below, too'}. Not your thing? ${AGAIN}` },
];
// The very first 0day is a gift, see secrets.js: Atto says what flickered there and marks it.
export const GIFT = { text: 'Did you see that flicker? A 0day: a hole that nobody knows yet. The first one is a gift, I mark it for you. Make a match of your own right there. Chain reactions and tools do not count.', look: S => S.zero.cells.filter(i => !S.zero.open.includes(i)) };
// After it is found.
export const ZERODAY = [{ text: 'A 0day! A hole that nobody knew about. There are more, but from now on they only flicker for a blink when a level starts. Remember the spot. Every time you win the level, the flicker lasts longer. Late levels have two or three, to find in one try.' }];

// Shown at the first visit to virtual reality.
export const VR = [
  { text: 'Welcome to the Metaverse! Legs are coming soon. You can play on in this level, but nothing here counts for your progress.' },
  { text: 'It gets hotter every ten moves. A crash only throws you back into reality. See how many points you can get!', point: 'heat' },
];

// Shown once, in the first level from FROM.workshop on. Players who were already further get it too.
export const WORKSHOP = [
  { text: 'See the </>? We mine crypto on their PC: their power bill, our rig at home. Every win sends the coins home, and they buy the next part.', look: kind(CODE) },
  { text: 'This is our workshop. Now it is one tiny microcontroller, one day it will be an AGI. Every part helps you.', point: 'rig' },
];

// What a move takes off the goals, in words: "3 speakers and 2 firewall layers".
const single = many => ({ mice: 'mouse' })[many] || many.replace(/ies$/, 'y').replace(/ches$/, 'ch').replace(/s$/, '');
function taken(S, after) {
  const list = S.goals.flatMap((g, k) => {
    const rest = left(after, after.goals[k]), n = left(S, g) - rest;
    const many = { collect: () => NAME[g.t].toLowerCase(), sector: () => 'firewall layers', virus: () => 'scanners', mail: () => 'log files' }[g.k]?.();
    return n > 0 && many ? [rest ? `${n} ${n === 1 ? single(many) : many}` : `the last ${n === 1 ? single(many) : many}`] : [];
  });
  return [list.slice(0, -1).join(', '), list.at(-1)].filter(Boolean).join(' and ');
}

// A hint for the current board.
// step: puzzles have levels of help: 1 where to start, 2 the next swap. more: [label, what the next button does].
export function advice(S, step = 1) {
  if (S.mini) return miniAdvice(S.mini);
  if (S.puzzle) {
    const ways = s => solve(s.grid, s.puzzle.left, s.dir), m = ways(S);
    if (m && step === 1) {
      const { gone, blasts } = solveMove(S, ...m).steps.find(q => q.k === 'clear');
      return { text: `${S.puzzle.prev ? 'So far so good, it can still be solved.' : 'It can be solved.'} ${S.puzzle.prev ? 'Go on' : 'Start'} with the ${blasts.length ? 'read head' : NAME[gone.find(q => q.t !== 'lock').t].toLowerCase()}.`, point: 'goals', more: ['Show the swap', 'swap'] };
    }
    if (m) return { more: S.puzzle.n ? ['Play it for me', 'play'] : null, text: `Swap these two. ${S.puzzle.left === 1 ? 'That clears the rest.' : 'From there it can still be solved.'}`, look: () => m };
    let back = 1;
    for (let s = undo(S); !ways(s); s = undo(s)) back++;
    return { text: `It cannot be solved from here. Undo ${back === 1 ? 'one swap' : `${back} swaps`} and try another way.`, point: 'tools', more: ['Undo for me', 'back'] };
  }
  const spray = TOOLS.find(t => t.id === 'spray');
  if (S.level >= FROM.tools && S.heat >= 70 && canUse(S, spray)) return { text: `${Math.round(S.heat)}° is risky. You have enough energy for the ice spray.`, point: 'tools' };
  const best = strong(S);
  const why = best.gain > 0 ? S.boss ? `That deals ${best.gain} damage.` : `That takes ${taken(S, best.after)} off your ${S.goals.length > 1 ? 'goals' : 'goal'}.` : best.cool > 0 ? 'That cools the PC down.' : best.earns ? 'You can use what it gives you in your next move.' : 'It does not help your goal, but it brings in new tiles.';
  const more = S.boss ? ` ${NAME[S.boss.weak]} hurt it most.` : '';
  return { text: `Try swapping these two. ${why}${more}`, look: () => best.m };
}
function miniAdvice(m) {
  if (m.k === 'bonus') {
    const way = MINIS.bonus.solve(m);
    if (!way) return { text: 'With these parts where they are, there is no way up. Drag one back into the tray, or undo.', point: 'tools' };
    const [p, r, at] = way[0];
    return { text: 'This part goes here. Tap it until it is the right way round, then drag it over.', look: () => [...spots(m, p, r, at), m.w * m.h + p] };
  }
  if (m.k === 'scan') {
    const i = provable(m).safe[0];
    return { text: !m.bad ? 'Start anywhere you like, for example here. The first one is always good.' : m.marks.includes(i) ? 'This label is wrong. The numbers around it say that this sector is good.' : 'This one must be good. Compare the numbers around it and count the labels.', look: () => [i] };
  }
  const { hint } = MINIS[m.k], next = hint(m);
  if (next === undefined) {
    let back = 1;
    while (hint({ ...m, log: m.log.slice(0, -back) }) === undefined) back++;
    return { text: `There is no way from here. Undo ${back === 1 ? 'one move' : `${back} moves`} and try another way.`, point: 'tools' };
  }
  if (m.k === 'defrag') { const c = diskCells(m)[next[0]]; return { text: `Move part ${String.fromCharCode(65 + c.f)}${c.p + 1} over to the empty spot. From there you can still make it.`, look: () => next }; }
  return { text: next < 0 ? 'Take a spare card now. That keeps the way open.' : 'Take this card. From there you can still clear the table.', look: () => [next] };
}
export const upcoming = level => [['Special tiles', FROM.special], ['Heat', FROM.heat], ['Bonus games', FROM.bonus], ['Tools', FROM.tools], ['Bosses', FROM.boss], ['Firewalls', FROM.sector], ['Tilted gravity', FROM.side], ['Scanners', FROM.virus], ['The workshop', FROM.workshop], ['Patch cables', FROM.patch], ['Esc keys', FROM.tab], ['Worms', FROM.worm], ['Speakers', FROM.speaker], ['Wildcards', FROM.joker], ['Pause keys', FROM.pause], ['Mice', FROM.mouse], ['Frame buffers', FROM.buffer], ['Monitors', FROM.monitor], ['Write protection', FROM.lock], ['Puzzles', FROM.puzzle], ['Depth', FROM.depth], ['Mirrored screens', FROM.raid], ['Defrag games', FROM.defrag], ['Turning gravity', FROM.flip], ['SCSI cables', FROM.cable], ['Sector scans', FROM.scan], ['Rewind', REWIND_FROM], ['Burning tiles', FROM.hot], ['Card games', FROM.chain], ['Log files', FROM.mail], ['Driver CDs', FROM.trial], ['Warnings', FROM.popup], ['Duplex printing', FROM.isdn], ['Double locks', FROM.twin], ['Vents', FROM.pipe]].sort((a, b) => a[1] - b[1]).find(([, n]) => n > level);

export function createGuide(box, view, audio) {
  let look = null;
  const aim = el => { look?.classList.remove('look'); look = el; el?.classList.add('look'); el?.scrollIntoView({ block: 'nearest' }); };
  function close() { box.hidden = true; view.ui.look = null; aim(null); }
  // buttons: extra [label, action] shown on the last step
  function show(S, steps, done, extra) {
    const step = n => {
      const q = steps[n], last = n === steps.length - 1, spots = q.look?.(S) || [];
      view.ui.look = spots.length ? spots : null;
      box.className = (S.puzzle && !spots.length) || spots.filter(i => S.mini ? S.mini.k === 'chain' ? i < 0 || i > S.mini.table.length : i >= S.mini.w * (S.mini.h || S.mini.disk.length / S.mini.w) / 2 : i >= 32).length > spots.length / 2 ? 'top' : '';
      box.innerHTML = `<i class="atto"></i><div><p></p><div class="row"><button class="go" data-go="next">${last ? 'Got it' : 'Next'}</button>${last ? extra ? `<button data-go="extra">${extra[0]}</button>` : '' : '<button data-go="skip">Skip</button>'}</div></div>`;
      box.querySelector('p').textContent = q.text;
      box.hidden = false;
      aim(q.point ? document.getElementById(q.point) : null);
      audio.play('talk', { size: q.text.length });
      box.onclick = e => {
        const go = e.target.closest('button')?.dataset.go;
        if (!go) return;
        if (go === 'next' && !last) return step(n + 1);
        if (go === 'skip' && extra) return step(steps.length - 1);   // a question has to be seen
        close();
        go === 'extra' ? extra[1]() : done(go === 'next' ? spots : []);
      };
      box.querySelector('button').focus({ preventScroll: true });
    };
    step(0);
  }
  return { show, close, get open() { return !box.hidden; } };
}
