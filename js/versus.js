// Two players side by side. One shows a QR code or sends the link, the other opens it. The link holds the numbers themselves, so nothing is stored anywhere.
import { AWARDS, HIDDEN, earned } from './awards.js';
import { STAGES } from './workshop.js';

const PREFIX = '#vs=', MAX_NAME = 12, MAX_LINK = 60;
const num = n => n.toLocaleString('en-US'), hours = s => s < 3600 ? `${Math.floor(s / 60)} min` : `${num(Math.floor(s / 3600))} h ${Math.floor(s / 60) % 60} min`;
// In the order of the link. New ones go to the end, an older link then holds 0 for them. less: fewer is better, idle: nobody wins with it.
export const FACTS = [
  { id: 'level', name: 'Level' }, { id: 'score', name: 'Points' }, { id: 'awards', name: 'Achievements', show: n => `${n} of ${AWARDS.length}` },
  { id: 'parts', name: 'Rig', show: n => STAGES[n - 1]?.[0].name || 'None' }, { id: 'cards', name: 'Card ranks' }, { id: 'coins', name: 'Coins mined' },
  { id: 'tiles', name: 'Tiles cleared' }, { id: 'chain', name: 'Longest chain', show: n => `×${n}` }, { id: 'burst', name: 'Best move' },
  { id: 'moves', name: 'Moves', idle: true }, { id: 'time', name: 'Time played', show: hours, idle: true }, { id: 'crashes', name: 'Crashes', less: true }, { id: 'secrets', name: '0days', show: n => `${n} of ${HIDDEN.length}` },
  { id: 'easy', name: 'Won in story mode', idle: true },
];
export function cleanName(text) {   // half an emoji is dropped, and an umlaut or emoji takes several letters in the link
  const list = [...String(text).replace(/\p{Cs}/gu, '').replace(/[\s.]+/g, ' ').trim()].slice(0, MAX_NAME);
  while (encodeURIComponent(list.join('')).length > MAX_LINK) list.pop();
  return list.join('').trim();
}
// p: see derive(). main: the statistics of the main game, which only exist since V2.
export function facts(name, p, awards, main = {}) {
  const { tops = {} } = main;
  return { name: cleanName(name), level: p.level, score: p.score, awards: earned(AWARDS, awards), parts: p.built.length, cards: p.cards.length, coins: p.mined, tiles: main.tiles || 0, chain: tops.chain?.value || 0, burst: tops.burst?.value || 0, moves: main.moves || 0, time: Math.round(main.time || 0), crashes: p.allCrashes, secrets: earned(HIDDEN, awards), easy: p.easy };
}
export const toLink = (me, page) => page + PREFIX + [encodeURIComponent(me.name), ...FACTS.map(f => me[f.id].toString(36))].join('.');
export function fromLink(text) {   // null unless every number is one
  const at = String(text).indexOf(PREFIX);
  if (at < 0) return null;
  const [name, ...list] = String(text).slice(at + PREFIX.length).trim().split('.');
  if (list.length < 3 || !list.every(v => /^[0-9a-z]{1,10}$/.test(v))) return null;
  try { return { name: cleanName(decodeURIComponent(name)), ...Object.fromEntries(FACTS.map((f, k) => [f.id, parseInt(list[k] || '0', 36)])) }; } catch { return null; }
}
// [name, mine, theirs, who is ahead: 1 me, -1 them, 0 nobody]
export const compare = (me, you) => FACTS.map(({ id, name, show = num, less, idle }) => [name, show(me[id]), show(you[id]), idle ? 0 : Math.sign(me[id] - you[id]) * (less ? -1 : 1)]);
