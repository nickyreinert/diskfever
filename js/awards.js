// Achievements. They only honour, they never help. Earned ids are kept in the save, across new games.
// test gets { s, steps, won, p, log }: the level in play, the steps of the last move, whether the level is cleared, the derived progress, and the played part of its log.
import { FROM, VIRUS, MAGNET, PAIRS } from './engine.js';
import { card, levelOf } from './cards.js';

const clears = steps => steps.filter(q => q.k === 'clear');
const chain = steps => Math.max(0, ...clears(steps).map(q => q.chain));
const gone = steps => clears(steps).flatMap(q => q.gone);
const special = c => !!c?.s || c?.t === MAGNET;
const calmWins = log => log.slice(log.findLastIndex(e => e.crash || e.lost) + 1).filter(e => 'win' in e).length;
const STREAK = 20;

// Order: along the learning curve. metal is the look of the badge: 0 bronze, 1 silver, 2 gold.
export const AWARDS = [
  { id: 'spark', metal: 0, name: 'Erster Freund', text: 'Hol dir ein besonderes Tier.', test: ({ steps }) => clears(steps).some(q => q.made.length) },
  { id: 'steps', metal: 0, name: 'Treppe runter', text: 'Schaffe eine Kette von 4.', test: ({ steps }) => chain(steps) >= 4 },
  { id: 'breeze', metal: 0, name: 'Ganz sanft', text: `Gewinne mit weniger als 10 Trubel. Ab Level ${FROM.heat}.`, test: ({ s, won }) => won && !!s.heatStep && s.heat < 10 },
  { id: 'stack', metal: 0, name: 'Purzelkönig', text: 'Gewinne ein Pausenspiel.', test: ({ s, won, log }) => (won && !!s.stack) || log.some(e => e.prize) },
  { id: 'pair', metal: 0, name: 'Zwei Besondere', text: 'Tausche zwei besondere Tiere miteinander.', test: ({ steps: [q] }) => q?.k === 'swap' && special(q.S.grid[q.a]) && special(q.S.grid[q.b]) },
  { id: 'boss', metal: 0, name: 'Gute Laune', text: 'Muntere einen Frechdachs auf.', test: ({ s, won, p }) => (won && !!s.boss) || p.level > FROM.boss },
  { id: 'close', metal: 1, name: 'Puh, knapp!', text: 'Gewinne mit 90 Trubel oder mehr.', test: ({ s, won }) => won && s.heat >= 90 },
  { id: 'hands', metal: 1, name: 'Ohne Hilfe', text: 'Muntere einen Frechdachs ohne Helfer auf.', test: ({ s, won }) => won && !!s.boss && s.used === 0 },
  { id: 'steady', metal: 1, name: 'Großes Herz', text: `Schaffe ${STREAK} Level ohne Pause.`, test: ({ log }) => calmWins(log) >= STREAK },
  { id: 'virus', metal: 1, name: 'Schaumbad', text: 'Entferne 4 Kletten auf einmal.', test: ({ steps }) => gone(steps).filter(g => g.t === VIRUS).length >= 4 },
  { id: 'sweep', metal: 1, name: 'Großputz', text: '60 Felder in einem Zug.', test: ({ steps }) => gone(steps).length >= 60 },
  { id: 'slide', metal: 1, name: 'Purzelberg', text: 'Schaffe eine Kette von 8.', test: ({ steps }) => chain(steps) >= 8 },
  { id: 'dizzy', metal: 1, name: 'Im Kreis', text: 'Gewinne, wenn der Wind sich dreht.', test: ({ s, won }) => won && !!s.flip },
  { id: 'chill', metal: 2, name: 'Leise Pfoten', text: 'Weniger als 20 Trubel. Nach Level 30.', test: ({ s, won }) => won && s.level > 30 && !!s.heatStep && s.heat < 20 },
  { id: 'match', metal: 2, name: 'Bestes Team', text: 'Bringe ein Team auf die höchste Stufe.', test: ({ p, log }) => Object.values(PAIRS).some(ids => log.some(e => ids.includes(e.card)) && ids.every(id => levelOf(p.cards, id) >= card(id).max)) },
  { id: 'robot', metal: 2, name: 'Flitz ist da', text: 'Hol Flitz auf den Hundehof.', test: ({ p }) => p.built.includes('robot') },
  { id: 'hundred', metal: 2, name: 'Hundert!', text: 'Erreiche Level 100.', test: ({ p }) => p.level >= 100 },
];
