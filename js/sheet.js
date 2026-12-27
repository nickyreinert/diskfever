// The level card: what a level wants, how hot it is, which rules it has and what it pays. Always the same four rows in the same order, on the map and before a level starts.
import { SERVER, WORLD, BAY, FROM, BAT, CHIP, DISK, TERM, CD, QUBIT, SCANNER, LOG, FLIP, POPUP, MAX_POPUPS, LINK_HEAT, TRIAL, CHANNEL, BUNDLE_COOL, BUNDLE_ENERGY, PIPE, PIPE_COOL, COPY, LOG_COOL, SLOW, CALM_SCANNER, force, heatPerMove, left } from './engine.js';
import { SECTOR, build, bonusKind, picksCard, inServer, source } from './levels.js';
import { reward, bonusGift, traits, KINDS } from './map.js';
import { nodes as nodeArt, layers, cartridge } from './mapart.js';
import { MINI_NAME, MINI_RULE } from './minis.js';
import { mining, CPU } from './workshop.js';
import { REGIONS, gift, inWorld } from './world.js';
import { RAID_TEXT } from './guide.js';
import { coin, tiles, sector, attackArt, boss as bossArt, rules, popup, tiltArt, headArt, swaps, minis, stages, tools, icons, signs, locked, url, NAME } from './sprites.js';

// Features by their key in FROM: name, picture, and what it means for the player.
export const FEATURE = {
  special: ['Special tiles', headArt], bonus: ['Bonus games', nodeArt.bonus], tools: ['Tools', tools.pick], sector: ['Firewall', sector[0], 'Match on top of the bricks to break them.'], side: ['Tilted gravity', tiltArt],
  virus: ['Scanners', tiles[SCANNER], 'Match next to a scanner to delete it. They spread.'], workshop: ['Workshop', stages.sand], puzzle: ['Puzzles', swaps], defrag: ['Defrag', minis.defrag], scan: ['Sector scan', minis.scan], chain: ['Daisy Chain', minis.chain],
  lock: ['Locked tiles', attackArt.lock, 'Grey tiles are locked. A match opens them.'], twin: ['Double locks', locked[CHIP][1], 'Two padlocks: the tile needs two matches.'], depth: ['Two layers', layers, 'The next tile waits behind each one.'],
  flip: ['Turning gravity', attackArt.turn, `Every ${FLIP} moves the tiles come from another side.`], hot: ['Burning tiles', attackArt.fire, 'Each burning tile adds 1° to every move until you clear it.'],
  mail: ['Log files', tiles[LOG], `They record us. Bring them to the trash, ${LOG_COOL}° cooler each. One copies itself every ${COPY} moves.`], popup: ['Warnings', popup, `You cannot swap the tiles below. Clear next to one to close it. Until all are closed, one more every ${POPUP} moves, up to ${MAX_POPUPS}.`],
  cable: ['SCSI cable', tiles[TERM], `Each tile cleared on it adds ${LINK_HEAT}°. Blast a terminator off to stop that.`], trial: ['Driver CDs', tiles[CD], `Swap one: for ${TRIAL} moves every match leaves a read head.`],
  isdn: ['Duplex', rules.isdn, `Both sides of the sheet: clear ${CHANNEL} tiles left and right in one move: ${BUNDLE_COOL}° cooler, ${BUNDLE_ENERGY} energy. The green lamps at the top count along for each half.`], pipe: ['Vents', rules.pipe, `Clear a tile on all ${PIPE} slats to lose ${PIPE_COOL}°.`],
  dark: ['Power cut', rules.dark, 'You only see what is close to your last moves. Tap a tile to look around there.'], bay: ['Hot swap', rules.bay, `Every ${BAY} moves the marked row slides out and comes back with new tiles.`],
  quant: ['Quantum computer', tiles[QUBIT], 'Its blocks stand in the way and nothing breaks them. But a line can jump over one.'],
  raid: ['Mirrored screen', swaps, RAID_TEXT.replace('Mirrored screen: w', 'W')],
};
const GOOD = ['trial', 'isdn', 'pipe', 'raid'];
export const nameOf = (node, n) => node.region !== undefined ? REGIONS[node.region].name + (node.kind === 'region' ? '' : `, ${nameOf({ kind: node.kind }, n).toLowerCase()}`) : inServer(n) && node.kind === 'normal' ? `CPU ${n - SERVER.first + 1}` : node.kind === 'bonus' ? { puzzle: 'Puzzle' }[bonusKind(n)] || MINI_NAME[bonusKind(n)] : KINDS[node.kind]?.name || { new: 'Something new', boss: 'Boss' }[node.kind];

// An entry: art, name, text (what it means), mood: 'bad', 'good' or nothing, brief: the name says it all.
const feature = (k, more) => ({ art: FEATURE[k][1], name: FEATURE[k][0], text: FEATURE[k][2], mood: GOOD.includes(k) ? 'good' : 'bad', ...more });
function pays(node, n, p) {
  if (!node) return [{ name: 'A result to share', text: 'The daily level gives nothing for the main game.' }];
  const cards = many => ({ art: icons.slots, name: `1 of ${many} cards`, text: `After the level you pick one of ${many} cards.`, mood: 'good' });
  const full = !inWorld(n) && { art: tiles[DISK], name: 'All backups', text: 'Your backups are filled up again.', mood: 'good' };
  if (node.more) return [{ name: 'Points and coins', text: 'One of three levels of a long way. A shortcut leads around them.' }];
  const cpu = mining(n) && { art: stages.silicon, name: `+${mining(n)} coins`, text: 'The CPUs of the server work for you. Each one mines with every win.', mood: 'good' };
  const own = inServer(n) && { art: stages.silicon, name: 'A CPU', text: `It mines ${CPU} coins with every win from now on.`, mood: 'good' };
  const { gives, guard } = REGIONS[node.region] || {}, help = gives && n <= WORLD.last && { art: { cool: tools.spray, energy: tiles[BAT], force: signs.world }[gives], name: gift(gives, guard), text: 'The PCs of this region work for you, from the next level on and for good.', mood: 'good' };
  const module = n > 100 && n % SECTOR === 0 && { art: cartridge, name: 'Trainer module', text: 'One cheat for one level. The boss leaves it in the attic, above the office.', mood: 'good' };
  if (node.kind === 'boss') return [help, module, ...(picksCard(n) ? [cards(3)] : []), full, own, cpu, ...(n < 100 ? [{ art: icons.slots, name: 'A card slot', text: 'Room for one more kind of card.', mood: 'good' }] : [])].filter(Boolean);
  if (node.kind === 'bonus') return [help, loot(bonusGift(n)), own, cpu].filter(Boolean);
  const r = reward(node.kind === 'mystery' ? { ...node, gift: undefined } : node, n, p), dead = KINDS[node.kind]?.dead;
  const out = [help, r.cards && cards(r.cards), own, cpu, r.extra && { art: coin, name: `+${r.extra} coins`, text: `${r.extra} extra coins for your workshop.`, mood: 'good' }, r.charge && { art: tiles[BAT], name: 'Tool charge', text: 'The next level starts with more energy.', mood: 'good' },
    r.fix && { art: tiles[DISK], name: '1 backup', text: p.backups > 2 ? 'Fixes one backup, but you have all of them.' : 'Fixes one backup.', mood: 'good' }, node.kind === 'trader' && { art: nodeArt.trader, name: 'A deal', text: 'After the level you can spend points here.', mood: 'good' },
    node.kind === 'mystery' && { art: nodeArt.mystery, name: 'A surprise', text: 'You find out after the level.', mood: 'good' }, n % 5 === 0 && !dead && full, dead && { art: tiles[DISK], name: 'No risk', text: 'A crash here costs no backup.', mood: 'good' }, !r.points && { name: 'No cooling bonus', text: 'A cool PC gives no extra points here.', mood: 'bad' },
    n >= FROM.workshop && r.code < 1 && { art: coin, name: r.code ? 'Half the coins' : 'No coins', text: `${r.code ? 'Only half' : 'None'} of the coins you mine reach your workshop.`, mood: 'bad' }].filter(Boolean);
  return out.length ? out : [{ name: 'Points', text: 'Points, and more of them the cooler the PC is.' }];
}
// What a mystery node held, from its entry in the log.
export const loot = e => e.trainer ? { art: cartridge, name: 'Trainer module', text: 'Turns on one cheat for one level. Plug it in on the map.', mood: 'good' } : e.fix ? { art: tiles[DISK], name: '1 backup', text: 'One of your lost backups is back.', mood: 'good' }
  : e.charge ? { art: tiles[BAT], name: 'Tool charge', text: 'The next level starts with more energy.', mood: 'good' } : e.prize ? { art: icons.slots, name: 'A card', text: 'You picked one of 3 cards.', mood: 'good' } : { art: coin, name: 'Extra coins', text: 'More coins for your workshop.', mood: 'good' };
// The four rows. S: the board, or nothing for a node that keeps its secret. attacks: names and texts from main.js.
export function sheet(S, node, n, p, attacks) {
  const row = (title, ...items) => ({ title, items: items.flat().filter(Boolean) }), last = row('Reward', pays(node, n, p));
  if (node?.kind === 'bonus') return [row('Goal', { art: nodeArt.bonus, name: nameOf({ kind: 'bonus' }, n), text: MINI_RULE[bonusKind(n)] || 'Clear every tile with a few swaps.' }), row('Heat', { name: 'None', text: 'The PC stays cool.' }), row('Rules', { name: 'No crash', text: 'Losing costs no backup.', mood: 'good' }), last];
  if (!S) return [...['Goal', 'Heat', 'Rules'].map(title => row(title, { name: 'Unknown', text: `${title}: you find out when the level starts.` })), last];
  const per = heatPerMove({ ...S, moves: 2 }), at = tilt => build(n, node.seed, [], [], { ...node, tilt }).heatStep, more = node ? at(node.tilt) - at(0) : 0, warm = more > 0 || S.raid;
  const goals = S.goals.map(g => g.k === 'boss' ? { art: bossArt(S.boss.face), name: `${S.boss.name}, ${S.boss.max}`, text: 'Everything you clear hurts it.' } : g.k === 'collect' ? { art: tiles[g.t], name: `${left(S, g)} ${NAME[g.t]}`, text: `Clear ${left(S, g)} of them.`, brief: true }
    : g.k === 'virus' ? feature('virus', { mood: '', text: `Match next to a scanner to delete it. ${n > CALM_SCANNER ? 'After every move' : `Every ${SLOW} moves`} the marked tile becomes a scanner.` }) : feature(g.k, { mood: '' }));
  const boss = S.boss ? [...S.boss.acts.map(a => ({ art: attackArt[a], name: attacks[a][0], text: `Attack: ${attacks[a][1](force(S, a))}`, mood: 'bad' })), { art: tiles[S.boss.weak], name: 'Weak spot', text: `${NAME[S.boss.weak]} deal triple damage at first. It changes with every attack.`, mood: 'good' }] : [];
  const way = S.back ? feature('depth') : source(S) === 'from above' ? null : { art: tiltArt, name: `Tiles ${source(S)}`, text: `New tiles come ${source(S)}, not from above.`, mood: 'bad' };
  return [row('Goal', goals),
    row('Heat', per ? { art: attackArt.heat, name: `+${per}° per move${warm ? ': hot!' : more < 0 ? ': cool' : ''}`, text: `${warm ? 'Careful, more heat than usual. ' : more < 0 ? 'Less heat than usual. ' : ''}Lining up fans adds none.`, mood: warm ? 'bad' : more < 0 ? 'good' : '' } : { name: 'None', text: 'The PC stays cool.' }),
    row('Rules', boss, S.raid && feature('raid'), traits(S).map(k => feature(k)), way), last];
}
// Is there anything about this level that the player should know before it starts?
export const remarkable = rows => rows.some(({ title, items }) => title === 'Rules' ? items.length : title === 'Heat' && items.some(q => q.mood));

const pic = art => art ? `<img src="${url(art)}" alt="">` : '';
const PLAIN = { name: 'Nothing special', text: 'A level like you know them.' };
// Small, for the map: a tap on an entry tells what it means. hide: entries the player has not met yet.
export const chips = (rows, hide = () => false) => rows.map(({ title, items }) => `<dt>${title}</dt><dd>${(items.length ? items : [PLAIN]).map(q => { const secret = hide(q); return `<button class="chip ${secret ? 'secret' : q.mood || ''}" data-do="about" data-id="${secret ? 'You will find out when you get there.' : q.text}" aria-pressed="false">${pic(q.art)}${secret ? 'Something new' : q.name}</button>`; }).join('')}</dd>`).join('');
// Large, before a level starts: everything is explained right away.
export const page = rows => rows.map(({ title, items }) => `<dt>${title}</dt><dd>${(items.length ? items : [PLAIN]).map(q => `<div class="chip ${q.mood || ''}">${pic(q.art)}<span><b>${q.name}</b>${q.brief || title === 'Reward' ? '' : `<br>${q.text}`}</span></div>`).join('')}</dd>`).join('');
