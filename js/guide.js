// Atto, the helper: a paper clip. Explains each feature in the level where it unlocks.
import { NEW, MOUSE, MONITOR, MODEM, RAM, PRINTER, LASER, PAGER, TEE, STAMP, PRINTS, FROM, FAN, BAT, VIRUS, MAGNET, TERM, MAIL, CD, LINK_COOL, LINK_HEAT, COPY, MAIL_COOL, TRIAL, POPUP, CHANNEL, BUNDLE_COOL, PIPE, PIPE_COOL, FINALE, blocked, phase, TOOLS, STAGGER, FLIP, cableCells, moves, canUse, undo, solveMove } from './engine.js';
import { strong } from './workshop.js';
import { REWIND_FROM } from './rewind.js';
import { source, isBonus, bonusKind } from './levels.js';
import { MINIS } from './minis.js';
import { cells as diskCells } from './defrag.js';
import { solve as provable } from './scan.js';
import { moves as fitting } from './chain.js';
import { solve } from './puzzle.js';
import { bookTour } from './book.js';
import { NAME } from './sprites.js';

const cells = (S, test) => S.grid.flatMap((c, i) => test(c, i) ? [i] : []);
const kind = t => S => cells(S, c => c.t === t);
const special = S => cells(S, c => c.s || c.t === MAGNET);

// One step: text, plus what to point at (point = page element, look = board tiles).
const TOUR = {
  1: [
    { text: "Hi, I'm Atto, a paper clip. Somebody dropped me into this PC, so I'll explain things one at a time." },
    { text: 'This is your goal. Collect that many and the level is done.', point: 'goals' },
    { text: 'Swap two neighbours to line up three of a kind. Start with these two!', look: S => moves(S)[0] },
  ],
  2: [{ text: 'You are doing great. Watch for tiles that fall into place on their own: chains give more points.' }],
  [FROM.heat]: [
    { text: 'Phew, now it gets warm. Every move adds heat. At 100° the PC crashes. The small number is what your next move adds.', point: 'heat' },
    { text: 'Fans are new. Match them to cool down, 2° per fan.', look: kind(FAN) },
    { text: 'Your expansion cards are in here. You pick a new one after every second level. Tap to read what they do.', point: 'slots' },
  ],
  [FROM.special]: [
    { text: 'Match four in a row and you get a read head. It clears a whole line. I left one here for you.', look: special },
    { text: 'An L or T shape makes a short circuit that clears 3×3. Five in a row make a magnet that pulls off one kind.' },
    { text: 'Swap a special tile with any neighbour to set it off. Swap two special tiles for a bigger bang.', look: special },
  ],
  [FROM.bonus]: [
    { text: 'Bonus game! No heat, no crash. You get modules of three tiles and drop them in from above.', point: 'tools' },
    { text: 'Drag left or right to aim, let go to drop. Turn rotates the module. Here, three or more of a kind clear in any shape: lines, corners, zigzags. They only have to touch.', point: 'tools' },
    { text: 'Clear enough tiles before the modules run out and you win an extra card.', point: 'goals' },
  ],
  [FROM.tools]: [
    { text: 'Batteries! Match them to charge energy.', look: kind(BAT) },
    { text: 'Energy powers your tools. They never cost a move, so use them when you are stuck or too hot. Each one shows its price.', point: 'tools' },
  ],
  [FROM.boss]: [
    { text: 'Uh-oh, a boss. Everything you clear hurts it. Bring its energy to zero.', point: 'goals' },
    { text: 'The glowing tiles are its weak spot and deal triple damage. After each attack, the weak spot moves.', look: S => kind(S.boss?.weak)(S) },
    { text: `It announces each attack. Deal ${STAGGER} damage in one move to hold it off. Beat it for an extra card slot.`, point: 'goals' },
  ],
  [FROM.sector]: [{ text: 'Bad sectors. Make matches right on top of them to repair them.', look: S => cells(S, (c, i) => S.floor[i]) }],
  [FROM.side]: [{ text: 'Whoa, somebody tilted the PC! New tiles now come from the left and slide to the right.' }],
  [FROM.virus]: [
    { text: 'Viruses! Match something right next to one to delete it.', look: kind(VIRUS) },
    { text: 'After each move they infect the marked tile. Clear that tile or delete a virus, and it stays clean.', look: S => cells(S, c => c.id === S.target) },
  ],
  [FROM.lock]: [{ text: 'Grey tiles are write-protected. You cannot move them, but a match removes the lock.', look: S => cells(S, c => c.lock) }],
  [FROM.puzzle]: [
    { text: 'A quiet one: a puzzle! No heat, no new tiles, and your cards take a break. Clear every tile to win an extra card.', point: 'goals' },
    { text: 'You only have a few swaps. Each one must line up three or more in a straight row or column. What is left falls down, so the order matters.', point: 'goals' },
    { text: 'Take your time. You can undo as often as you like. If you are stuck, ask me for the next step.', point: 'tools' },
  ],
  [FROM.puzzle + 1]: [{ text: 'Did you like that puzzle? I found a whole book of them. It is in the menu.', point: 'menu' }],
  [FROM.depth]: [{ text: 'Look closely: behind each tile you can see the next one. Clear the front tile and it moves forward. Plan ahead!' }],
  [FROM.mixed]: [{ text: 'From now on, new tiles can come from any direction. Always check before your first move.' }],
  [FROM.defrag]: [
    { text: 'What a mess in here! Each letter is a file. Its parts belong side by side in one row, in order: A1, A2 and so on.', look: S => diskCells(S.mini).flatMap((c, i) => c?.f === 0 ? [i] : []) },
    { text: 'Tap a part, then an empty spot, or just drag it. You have a few moves to spare. Tidy every file and you win an extra card.', point: 'goals' },
    { text: 'No heat, no rush. Undo as often as you like, and ask me if you are stuck.', point: 'tools' },
  ],
  [FROM.flip]: [{ text: `Feeling dizzy? In this level gravity turns every ${FLIP} moves. This line tells you when.`, point: 'msg' }],
  [FROM.cable]: [
    { text: `An old coax network! While a terminator sits on both ends, every tile you clear on the cable cools ${LINK_COOL}°.`, look: cableCells },
    { text: `Blasts knock terminators off. Then each move heats ${LINK_HEAT}° more, until you clear the tile on the open end.`, look: kind(TERM) },
  ],
  [FROM.scan]: [
    { text: 'Shh, detective work! Some sectors on this disk are bad. Open all the good ones and you win an extra card. The first one you tap is always good.', point: 'goals' },
    { text: 'A number tells you how many of the eight sectors around it are bad. You never have to guess, looking closely is enough.' },
    { text: 'Sure that one is bad? Switch to Mark and put a label on it. Opening a bad one costs a try, but never a backup.', point: 'tools' },
  ],
  [FROM.hot]: [{ text: 'Fire! Each burning tile adds 1° to every move. Put them out by clearing them.', look: S => cells(S, c => c.hot) }],
  [FROM.chain]: [
    { text: 'Time for a round of cards! I call it Daisy Chain. Plug every card up here onto the chain at the bottom and you win an extra card.', point: 'goals' },
    { text: S => `It has to match the last symbol, or be one number up or down. The last card is ${NAME[S.mini.first.t]} ${S.mini.first.n}, so these fit.`, look: S => fitting(S.mini) },
    { text: 'Nothing fits? Take a spare card from the red pile. There are only a few, so look ahead. Undo is free.' },
  ],
  [FROM.twin]: [{ text: 'Two padlocks mean a double lock. These tiles need two matches.', look: S => cells(S, c => c.lock > 1) }],
  [FROM.mail]: [
    { text: `Chain letters! Clear the tiles below one until it drops into the tray at the edge. Each delivered letter cools ${MAIL_COOL}°. Blasts do nothing to them.`, look: kind(MAIL) },
    { text: `Do not leave them lying around: every ${COPY} moves one of them copies itself.` },
  ],
  [FROM.trial]: [
    { text: `Trial CDs! Swap one with any neighbour to start it. For ${TRIAL} moves, every match you make leaves a read head.`, look: kind(CD) },
    { text: 'Then the trial is over, and there is no full version. So wait for a good moment.' },
  ],
  [FROM.popup]: [{ text: `An ad window! The grey tiles below it cannot be swapped or blasted. Clear something next to it to close it, because every ${POPUP} moves an open window opens another one.`, look: S => cells(S, (c, i) => blocked(S, i)) }],
  [FROM.isdn]: [
    { text: `ISDN has two channels, left and right. Clear ${CHANNEL} tiles or more on both sides in one move and they bundle: ${BUNDLE_COOL}° cooler, and a bit of energy.` },
    { text: 'The lamps at the top count along. A read head that clears a row reaches both sides at once.' },
  ],
  [FROM.pipe]: [{ text: `A heat pipe! Clear the tile on a piece to open that piece. Once all ${PIPE} are open, the pipe carries ${PIPE_COOL}° away, and then you can open it again.`, look: S => S.pipe?.cells || [] }],
  [FROM.finale]: [
    { text: 'Level 100. There it is: the fever itself. I always knew you would make it here!', point: 'goals' },
    { text: `It has ${FINALE.length} parts, and each one fights with things you know. Between them the PC cools down.`, point: 'goals' },
    { text: 'It starts with spam. Drop its chain letters into the tray: they go back to the sender, and that hurts.' },
  ],
  101: [{ text: "Back to work! There is no last level from here on. Let's find out how far we get." }],
};
// What Atto says about each later tile the first time the player meets it. The same words are in the rules.
export const TILE = {
  [MOUSE]: 'A mouse! Match three to earn a free swap: then you can swap any two neighbours once, even without a match.',
  [MONITOR]: 'Monitors! A tube has to warm up: match three and a bright one stays. Use that one in a second match and it goes off like a short circuit.',
  [MODEM]: 'Modems call the other side. A match also clears the tiles straight across the board, left to right.',
  [RAM]: 'Memory sticks! Match them and your next move counts double: goals, cooling, energy and damage.',
  [PRINTER]: `Printers copy! Swap one with another tile to line up three, and ${PRINTS} tiles around them turn into that other tile.`,
  [LASER]: 'The laser of the CD drive charges up whenever something next to it clears. Match full ones for lots of energy, empty ones give nothing.',
  [PAGER]: 'Beep! Everybody stops to check the pager: after a match, your next move adds no heat and nobody attacks.',
  [STAMP]: 'Stamps send trouble away. Each match removes one letter, virus, ad window, lock or fire.',
  [TEE]: 'T-pieces join any line. One counts as whatever kind the line needs, so save it for a long one.',
};
// New tiles on this board that were not explained yet: at most two at once, the latest first, and none next to another new thing.
// Tools that join late, explained once.
export const HELPER = {
  rewind: { text: 'I found an old tape drive in a drawer! Once per level, Rewind takes back your last three moves.', point: 'tools' },
  mind: { text: 'The AI is awake, but hungry: every chip you clear charges it. Once it is full, pick one of its three programs.', point: 'tools' },
};
export const strangers = (S, met) => tour(S).length ? [] : Object.values(NEW).reverse().filter(t => !met.includes(t) && S.grid.some(c => c?.t === t)).slice(0, 2);
export const meet = t => ({ text: TILE[t], look: kind(t) });
const kindOf = S => S.mini?.k || (S.puzzle ? 'puzzle' : 'bonus');
// The last boss changes in the middle of the level.
const PARTS = [[], [
  { text: 'It is changing! Now it opens ad windows. Close them early, and use the trial CDs I found for you.', look: S => cells(S, (c, i) => c.t === CD || blocked(S, i)) },
], [
  { text: 'The last part, and it is on fire! But I got you a heat pipe and two ISDN channels. Clear both sides, open the pipe, and finish it!', look: S => S.pipe.cells },
]];
export const partTour = S => PARTS[phase(S)];
export const tour = S => S.puzzle?.n ? bookTour(S) : isBonus(S.level) && kindOf(S) !== bonusKind(S.level) ? [] : (TOUR[S.level] || []).map(q => ({ ...q, text: q.text.call ? q.text(S) : q.text }));   // older saves can hold another bonus game than this level has now

// Shown once, in the first level from FROM.workshop on. Players who were already further get it too.
export const workshopTour = ready => [
  { text: "Surprise! I've been sweeping up the chips you cleared. Ground up, they make fine sand. And sand is where every chip begins!" },
  { text: 'So I opened a workshop. Sand becomes silicon, silicon becomes a chip, and so on. Each stage makes your solder iron stronger.', point: 'tools' },
  { text: `${ready ? 'You have enough sand for the first build.' : 'Clear more chips and win, then you can build the first stage.'} You always find the workshop in the menu.`, point: 'menu' },
];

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
  if (S.stack) return { text: 'Try turning the module first. Aim so that two of a kind already lie next to the landing spot. Keep the columns level, a full column blocks you.' };
  const spray = TOOLS.find(t => t.id === 'spray');
  if (S.level >= FROM.tools && S.heat >= 70 && canUse(S, spray)) return { text: `${Math.round(S.heat)}° is risky. You have enough energy for the ice spray.`, point: 'tools' };
  const best = strong(S);
  const why = best.gain > 0 ? S.boss ? `That deals ${best.gain} damage.` : 'That gets you closer to your goal.' : best.cool > 0 ? 'That cools the PC down.' : best.earns ? 'You can use what it gives you in your next move.' : 'It does not help your goal, but it brings in new tiles.';
  const more = S.boss ? ` ${NAME[S.boss.weak]} hurt the boss most.` : '';
  return { text: `Try swapping these two. ${why}${more}`, look: () => best.m };
}
function miniAdvice(m) {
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
export const upcoming = level => [['Special tiles', FROM.special], ['Heat', FROM.heat], ['Bonus games', FROM.bonus], ['Tools', FROM.tools], ['Bosses', FROM.boss], ['Bad sectors', FROM.sector], ['Tilted gravity', FROM.side], ['Viruses', FROM.virus], ['The workshop', FROM.workshop], ['Mice', FROM.mouse], ['Modems', FROM.modem], ['Printers', FROM.printer], ['Monitors', FROM.monitor], ['T-pieces', FROM.tee], ['Pagers', FROM.pager], ['Stamps', FROM.stamp], ['Lasers', FROM.laser], ['Memory sticks', FROM.ram], ['Write protection', FROM.lock], ['Puzzles', FROM.puzzle], ['Depth', FROM.depth], ['Defrag games', FROM.defrag], ['Turning gravity', FROM.flip], ['Coax cables', FROM.cable], ['Sector scans', FROM.scan], ['Rewind', REWIND_FROM], ['Burning tiles', FROM.hot], ['Card games', FROM.chain], ['Chain letters', FROM.mail], ['Trial CDs', FROM.trial], ['Ad windows', FROM.popup], ['ISDN channels', FROM.isdn], ['Double locks', FROM.twin], ['Heat pipes', FROM.pipe]].sort((a, b) => a[1] - b[1]).find(([, n]) => n > level);

export function createGuide(box, view, audio) {
  let look = null;
  const aim = el => { look?.classList.remove('look'); look = el; el?.classList.add('look'); el?.scrollIntoView({ block: 'nearest' }); };
  function close() { box.hidden = true; view.ui.look = null; aim(null); }
  // buttons: extra [label, action] shown on the last step
  function show(S, steps, done, extra) {
    const step = n => {
      const q = steps[n], last = n === steps.length - 1, spots = q.look?.(S) || [];
      view.ui.look = spots.length ? spots : null;
      box.className = (S.puzzle && !spots.length) || spots.filter(i => S.mini ? S.mini.k === 'chain' ? i < 0 : i >= S.mini.w * (S.mini.h || S.mini.disk.length / S.mini.w) / 2 : i >= 32).length > spots.length / 2 ? 'top' : '';
      box.innerHTML = `<i class="atto"></i><div><p></p><div class="row"><button class="go" data-go="next">${last ? 'Got it' : 'Next'}</button>${last ? extra ? `<button data-go="extra">${extra[0]}</button>` : '' : '<button data-go="skip">Skip</button>'}</div></div>`;
      box.querySelector('p').textContent = q.text;
      box.hidden = false;
      aim(q.point ? document.getElementById(q.point) : null);
      audio.play('talk', { size: q.text.length });
      box.onclick = e => {
        const go = e.target.closest('button')?.dataset.go;
        if (!go) return;
        if (go === 'next' && !last) return step(n + 1);
        close();
        go === 'extra' ? extra[1]() : done(go === 'next' ? spots : []);
      };
      box.querySelector('button').focus({ preventScroll: true });
    };
    step(0);
  }
  return { show, close, get open() { return !box.hidden; } };
}
