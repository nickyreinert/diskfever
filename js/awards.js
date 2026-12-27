// Achievements. They only honour, they never help. Earned ids are kept in the save, across new games.
// test gets { s, steps, won, p, log }: the level in play, the steps of the last move, whether the level is cleared, the derived progress, and the played part of its log.
import { FROM, bonus, SCANNER, MAGNET, PAIRS } from './engine.js';
import { card, levelOf } from './cards.js';
import { AGI } from './workshop.js';
import { ZERODAYS } from './secrets.js';

const clears = steps => steps.filter(q => q.k === 'clear');
const chain = steps => Math.max(0, ...clears(steps).map(q => q.chain));
const gone = steps => clears(steps).flatMap(q => q.gone);
const special = c => !!c?.s || c?.t === MAGNET;
const calmWins = log => log.slice(log.findLastIndex(e => e.crash || e.lost) + 1).filter(e => 'win' in e).length;
const STREAK = 20;
const many = (log, key, n) => log.filter(e => key in e).length >= n;
function tookShortcut(log) {   // the only way on from a node that is not the first one: dead ends lead back
  let k = 0;
  return log.some(e => {
    if ('node' in e) k = e.node;
    if ('win' in e && k > 0) return true;
    if ('win' in e || 'side' in e) k = 0;
  });
}

// Order: along the learning curve. metal is the look of the badge: 0 bronze, 1 silver, 2 gold. vr: only virtual reality can earn it, and nothing else there.
export const AWARDS = [
  { id: 'spark', metal: 0, name: 'First spark', text: 'Make a special tile with a match.', test: ({ steps }) => clears(steps).some(q => q.made.length) },
  { id: 'steps', metal: 0, name: 'Down the stairs', text: 'Get a chain of 4.', test: ({ steps }) => chain(steps) >= 4 },
  { id: 'breeze', metal: 0, name: 'Light breeze', text: `Clear a level with less than 10° on the meter, from level ${FROM.heat} on.`, test: ({ s, won }) => won && !!s.heatStep && s.heat < 10 },
  { id: 'stack', metal: 0, name: 'Well stacked', text: 'Win a bonus game.', test: ({ s, won, log }) => (won && bonus(s)) || log.some(e => e.prize) },
  { id: 'pair', metal: 0, name: 'Two of a kind', text: 'Swap two special tiles with each other.', test: ({ steps: [q] }) => q?.k === 'swap' && special(q.S.grid[q.a]) && special(q.S.grid[q.b]) },
  { id: 'boss', metal: 0, name: 'Off duty', text: 'Defeat a boss.', test: ({ s, won, p }) => (won && !!s.boss) || p.level > FROM.boss },
  { id: 'bsod', metal: 0, name: 'Blue screen', text: 'Crash.', test: ({ log }) => many(log, 'crash', 1) || many(log, 'lost', 1) },
  { id: 'dark', metal: 0, name: 'The dark path', text: 'Win a shortcut.', test: ({ log }) => tookShortcut(log) },
  { id: 'scenic', metal: 0, name: 'Scenic route', text: 'Take the long way.', test: ({ log }) => many(log, 'leg', 2) },
  { id: 'deal', metal: 0, name: 'No receipt', text: 'Buy something from the trader.', test: ({ log }) => many(log, 'pay', 1) },
  { id: 'handy', metal: 0, name: 'Handyman', text: 'Clear a level with 5 tools or more.', test: ({ s, won }) => won && s.used >= 5 },
  { id: 'zip', metal: 0, name: 'Mind the zip', text: 'Set off a zip bomb.', test: ({ steps }) => steps.some(q => q.k === 'loop') },
  { id: 'close', metal: 1, name: 'Singed eyebrows', text: 'Clear a level at 90° or more.', test: ({ s, won }) => won && s.heat >= 90 },
  { id: 'hands', metal: 1, name: 'Bare hands', text: 'Defeat a boss without using a tool.', test: ({ s, won }) => won && !!s.boss && s.used === 0 },
  { id: 'fast', metal: 1, name: 'Overclocked', text: `Clear a level in 8 moves or less, from level ${FROM.heat} on.`, test: ({ s, won }) => won && !!s.heatStep && s.moves <= 8 },
  { id: 'long', metal: 1, name: 'Are we there yet?', text: 'Clear a level after 80 moves or more.', test: ({ s, won }) => won && s.moves >= 80 },
  { id: 'triple', metal: 1, name: 'Hat trick', text: 'Make 3 special tiles in one move.', test: ({ steps }) => clears(steps).flatMap(q => q.made).length >= 3 },
  { id: 'dead', metal: 1, name: 'Dead end, happy end', text: 'Clear 10 dead ends.', test: ({ log }) => many(log, 'side', 10) },
  { id: 'cheat', metal: 1, name: 'IDDQD', text: 'Plug in a trainer module.', test: ({ log }) => many(log, 'plug', 1) },
  { id: 'steady', metal: 1, name: 'Steady current', text: `Clear ${STREAK} levels in a row without a crash.`, test: ({ log }) => calmWins(log) >= STREAK },
  { id: 'virus', metal: 1, name: 'Blind spot', text: 'Delete 4 scanners in one move.', test: ({ steps }) => gone(steps).filter(g => g.t === SCANNER).length >= 4 },
  { id: 'sweep', metal: 1, name: 'Spring cleaning', text: 'Clear 60 tiles in one move.', test: ({ steps }) => gone(steps).length >= 60 },
  { id: 'slide', metal: 1, name: 'Landslide', text: 'Get a chain of 8.', test: ({ steps }) => chain(steps) >= 8 },
  { id: 'dizzy', metal: 1, name: 'Sea legs', text: 'Clear a level in which gravity turns.', test: ({ s, won }) => won && !!s.flip },
  { id: 'drag', metal: 1, name: 'Drag race', text: 'Drag a whole row or column.', test: ({ steps }) => steps[0]?.k === 'shift' },
  { id: 'meta', metal: 1, vr: true, name: 'Metaverse mogul', text: 'Score 100,000 points in virtual reality.', test: ({ s }) => s?.goals?.[0]?.k === 'max' && s.score >= 1e5 },
  { id: 'half', metal: 1, name: 'Middle management', text: 'Defeat 5 bosses.', test: ({ p }) => p.level > FROM.boss * 5 },
  { id: 'chill', metal: 2, name: 'Frosty finish', text: 'Clear a level after level 30 with less than 20° on the meter.', test: ({ s, won }) => won && s.level > 30 && !!s.heatStep && s.heat < 20 },
  { id: 'match', metal: 2, name: 'Perfect fit', text: 'Own both cards of a combo at rank 3, or as high as they go.', test: ({ p, log }) => Object.values(PAIRS).some(ids => log.some(e => ids.includes(e.card)) && ids.every(id => levelOf(p.cards, id) >= Math.min(3, card(id).max || 3))) },
  { id: 'flood', metal: 2, name: 'Avalanche', text: 'Get a chain of 12.', test: ({ steps }) => chain(steps) >= 12 },
  { id: 'uptime', metal: 2, name: 'Five nines', text: 'Clear 50 levels in a row without a crash.', test: ({ log }) => calmWins(log) >= 50 },
  { id: 'rich', metal: 2, name: 'Seven digits', text: 'Have 1,000,000 points.', test: ({ p }) => p.score >= 1e6 },
  { id: 'agi', metal: 2, name: 'It is alive', text: 'Build the AGI in the workshop.', test: ({ p }) => p.built.includes(AGI) },
  { id: 'hundred', metal: 2, name: 'Three digits', text: 'Reach level 100.', test: ({ p }) => p.level >= 100 },
  { id: 'pwned', metal: 2, name: 'Pwned', text: 'Defeat the admin.', test: ({ p }) => p.level > FROM.finale },
];
// The 0days count on their own, but are kept in the same list of the save.
export const HIDDEN = ZERODAYS.map(({ id, level, name, text, hint, cells }) => ({ id, level, name, text, hint, cells, secret: true, test: ({ steps }) => steps.some(q => q.k === 'zero' && q.id === id) }));
export const earned = (list, awards) => list.filter(a => awards.includes(a.id)).length;
