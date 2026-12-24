// Achievements. They only honour, they never help. Earned ids are kept in the save, across new games.
// test gets { s, steps, won, p, log }: the level in play, the steps of the last move, whether the level is cleared, the derived progress, and the played part of its log.
import { FROM, SCANNER, MAGNET, PAIRS } from './engine.js';
import { card, levelOf } from './cards.js';
import { AGI } from './workshop.js';

const clears = steps => steps.filter(q => q.k === 'clear');
const chain = steps => Math.max(0, ...clears(steps).map(q => q.chain));
const gone = steps => clears(steps).flatMap(q => q.gone);
const special = c => !!c?.s || c?.t === MAGNET;
const calmWins = log => log.slice(log.findLastIndex(e => e.crash || e.lost) + 1).filter(e => 'win' in e).length;
const STREAK = 20;

// Order: along the learning curve. metal is the look of the badge: 0 bronze, 1 silver, 2 gold.
export const AWARDS = [
  { id: 'spark', metal: 0, name: 'First spark', text: 'Make a special tile with a match.', test: ({ steps }) => clears(steps).some(q => q.made.length) },
  { id: 'steps', metal: 0, name: 'Down the stairs', text: 'Get a chain of 4.', test: ({ steps }) => chain(steps) >= 4 },
  { id: 'breeze', metal: 0, name: 'Light breeze', text: `Clear a level with less than 10° on the meter, from level ${FROM.heat} on.`, test: ({ s, won }) => won && !!s.heatStep && s.heat < 10 },
  { id: 'stack', metal: 0, name: 'Well stacked', text: 'Win a bonus game.', test: ({ s, won, log }) => (won && !!s.mini) || log.some(e => e.prize) },
  { id: 'pair', metal: 0, name: 'Two of a kind', text: 'Swap two special tiles with each other.', test: ({ steps: [q] }) => q?.k === 'swap' && special(q.S.grid[q.a]) && special(q.S.grid[q.b]) },
  { id: 'boss', metal: 0, name: 'Off duty', text: 'Defeat a boss.', test: ({ s, won, p }) => (won && !!s.boss) || p.level > FROM.boss },
  { id: 'close', metal: 1, name: 'Singed eyebrows', text: 'Clear a level at 90° or more.', test: ({ s, won }) => won && s.heat >= 90 },
  { id: 'hands', metal: 1, name: 'Bare hands', text: 'Defeat a boss without using a tool.', test: ({ s, won }) => won && !!s.boss && s.used === 0 },
  { id: 'steady', metal: 1, name: 'Steady current', text: `Clear ${STREAK} levels in a row without a crash.`, test: ({ log }) => calmWins(log) >= STREAK },
  { id: 'virus', metal: 1, name: 'Blind spot', text: 'Delete 4 scanners in one move.', test: ({ steps }) => gone(steps).filter(g => g.t === SCANNER).length >= 4 },
  { id: 'sweep', metal: 1, name: 'Spring cleaning', text: 'Clear 60 tiles in one move.', test: ({ steps }) => gone(steps).length >= 60 },
  { id: 'slide', metal: 1, name: 'Landslide', text: 'Get a chain of 8.', test: ({ steps }) => chain(steps) >= 8 },
  { id: 'dizzy', metal: 1, name: 'Sea legs', text: 'Clear a level in which gravity turns.', test: ({ s, won }) => won && !!s.flip },
  { id: 'chill', metal: 2, name: 'Frosty finish', text: 'Clear a level after level 30 with less than 20° on the meter.', test: ({ s, won }) => won && s.level > 30 && !!s.heatStep && s.heat < 20 },
  { id: 'match', metal: 2, name: 'Perfect fit', text: 'Own both cards of a combo at full rank.', test: ({ p, log }) => Object.values(PAIRS).some(ids => log.some(e => ids.includes(e.card)) && ids.every(id => levelOf(p.cards, id) >= card(id).max)) },
  { id: 'agi', metal: 2, name: 'It is alive', text: 'Build the AGI in the workshop.', test: ({ p }) => p.built.includes(AGI) },
  { id: 'hundred', metal: 2, name: 'Three digits', text: 'Reach level 100.', test: ({ p }) => p.level >= 100 },
];
