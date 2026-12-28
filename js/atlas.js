// Draws the map and handles its input. What the map looks like and what is allowed on it: map.js. Pictures: mapart.js.
import { FROM, SERVER, WORLD, left, CD } from './engine.js';
import { build, kinds, areaOf, span, isEntry, sectorName, hash, SECTOR } from './levels.js';
import { plan, stepAt, conquered, armed, tuned, missing, legOf, label, trading, KINDS, COLUMNS, SLOTS, MAP_FROM } from './map.js';
import { nodes as nodeArt, places, sockets, tick, hatch, cartridge, PLACE_W, PLACE_H, SOCKET_W, SOCKET_H } from './mapart.js';
import { mining, CPU } from './workshop.js';
import { derive } from './progress.js';
import { rulesOf } from './log.js';
import { waySwitch, before, untried, owing, resultKey, clean, resultText } from './replay.js';
import { waiting, helped, options, TRAINER_FROM } from './trainer.js';
import { theme, WORLDS } from './themes.js';
import { zerodayAt, allFound } from './secrets.js';
import { sheet, chips, loot, nameOf, FEATURE } from './sheet.js';
import { icons, tiles, hacker, sector, boss as bossArt, signs, stages, url, NAME } from './sprites.js';
import { REGIONS, CENTRES, WIDE, HIGH, WORTH, bots, gift, inWorld, regionAt } from './world.js';
import { earth, drawWorld, MAP_W, MAP_H } from './planet.js';
import { office, STOPS, ART_W, ART_H } from './office.js';

// One line about each place, in the order of the worlds.
const PLACES = [
  'The white box on the wall. 64 kilobits per second into the night, and one packet of it is us.',
  'First hop inside the box. Every packet comes through here. Firewall right behind it, obviously.',
  'CPU and RAM. Whoever gets ring 0 here owns the machine.',
  'One warning beep and we are busted. So: mute first, ask questions later.',
  '540 MB of holiday photos and WAREZ. We hide in the boot sector. Reboot all you want.',
  'Keylogger running. Their password is the name of the cat. PEBKAC.',
  'Click OK. No, really, click OK. From now on we do the clicking.',
  '1 MB of VRAM. Every pixel they see gets drawn here. Soon by us.',
  'PC LOAD LETTER? No, 1000 pages of spam. Nobody is AFK longer than an empty office at night.',
  'Last hop. Tomorrow morning everybody reads this screen. Make it count.',
];
const RACK = 'Fifteen CPUs in one rack, humming away for nobody. From now on they hum for us.';
const GLOBE = '30 regions. Everything with a plug is about to work for us.';
const about = a => a === WORLD.area ? GLOBE : a === SERVER.area ? RACK : PLACES[placeOf(a)], picOf = a => a === WORLD.area ? earth() : a === SERVER.area ? stages.board : places[placeOf(a)];
const placeOf = a => (a - 1) % PLACES.length;
const QUIPS = {   // picked by the seed of the node. What a node wants and pays is in the rows below, so this is only for fun
  normal: ['Nothing to see here. Move along.', 'It is quiet. Too quiet.', 'Just another brick in the firewall.', 'All your base are belong to us.'],
  long: ['The long and winding road.', 'Follow the yellow brick road.', 'Slow and steady. Ask the tortoise.', 'Are we there yet?'],
  short: ['Choose the dark path.', 'Quicker, easier, more seductive.', 'Roads? Where we are going, we do not need roads.', 'Warp zone!'],
  hot: ['This one goes to eleven.', 'Highway to the danger zone.', 'Some like it hot.', 'Turbo button: pressed.'],
  repair: ['We can rebuild it. We have the technology.', 'It is not dead, it is resting.', 'Need input? Need a screwdriver.'],
  trader: ['"Three games for one sandwich. Blank disks cost extra."', '"One modem, hardly used. It was only shouted at once."', '"Shareware! Pay me if you feel guilty. You look guilty."', '"Serial numbers, hardly used!"', '"Pager for sale. Nobody ever calls, very quiet."'],
  mystery: ['A disk without a label. What could go wrong?', 'A folder named New folder (7).', 'A cable that goes in, but never comes out.', 'The manual says: see other manual.', 'A parcel with a CD: 5000 free hours inside.'],
};
export const quip = node => REGIONS[node.region]?.quip || QUIPS[node.kind]?.[node.seed % QUIPS[node.kind].length] || '';
// Everything the player meets for the first time in an area: [first level, name, picture].
const news = (a, rules = {}) => [...(a > SECTOR ? [] : WORLDS[a - 1]?.news || []).map(q => [q.first, NAME[q.t], tiles[q.t]]), ...Object.entries(FEATURE).filter(([k]) => areaOf(FROM[k]) === a && !missing(FROM[k], rules)).map(([k, [name, art]]) => [FROM[k], name, art])].sort((p, q) => p[0] - q[0]);
const NEWS = [...places.map((_, i) => i + 1), SERVER.area].flatMap(a => news(a));
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const pic = (c, more = '') => `<img src="${url(c)}" alt="" ${more}>`;
const timesText = ([, , n = 1, mind]) => `${n > 1 ? `${n} times` : 'Once'}${mind ? `, ${mind < n ? `${mind} ` : n > 1 ? 'always ' : ''}with the AGI` : ''}`;   // how often a level was won
const bosses = new Map();   // building a boss level is work, and the map asks for all ten
const bossOf = (seed, a, rules) => { const id = `${seed},${a},${JSON.stringify(rules)}`; if (!bosses.has(id)) bosses.set(id, build(span(a)[1], 1, [], [], tuned(rules, span(a)[1], stepAt(seed, span(a)[1]).nodes[0])).boss); return bosses.get(id); };

// game, from main.js: screen(), audio, opts, attacks (names), owns(id): is that 0day found, note(), start(node), resume(): on with the level that runs, or with what comes before the next one, menu(), deal(), replay(level, cheat, k, rig, j), attic(back), trainer({ n, k, j, again, missed, choice }, back), shop(back), going(): what the button that goes on says, always about the real game, leaving(go, back): asks before a running replay ends, tell(id, at, text): once,
// state(): seed, log, progress p, best results, settled: is the current level already chosen or running? pos: position() on the map, way: route(), sides: visited().
export function createAtlas(over, game) {
  let look, page, marked, layout, moved, going, clock = 0, fresh;   // look: what happens on leaving when the player only looks. page: area on show, 0 for the whole PC. clock, fresh: pictures of the world map since it was opened, and since the last region fell. marked: { n, k, j }, j is the leg of a long way. moved: the map is not opened for the first time, so the arrival in a new area has been shown
  const state = game.state, $ = q => over.querySelector(q), all = q => [...over.querySelectorAll(q)];
  const swift = () => calm.matches || game.opts.tempo > 150;

  // ---------- Details ----------
  const seen = first => first < state().p.level || (first === state().p.level && state().settled);
  const secret = ({ art }) => !!art && NEWS.some(([first, , c]) => c === art && !seen(first));
  const rulesAt = n => rulesOf(n < state().p.level ? before(state().log, n) : state().log);   // what level n was played in, or will be
  const newsList = a => { const list = news(a, state().p); return list.length ? `<b>New here</b>${list.map(([first, name, art]) => `<span ${seen(first) ? '' : 'class="secret"'}>${pic(art)}${seen(first) ? name : '?'}</span>`).join('')}` : ''; };
  const facts = (node, n, p) => sheet(['mystery', 'bonus'].includes(node.kind) ? null : build(n, node.seed, p.cards, p.built, node), node, n, p, game.attacks);
  const won = (n, k) => n < state().p.level && here(n) === k || state().sides.has(`${n}.${k}`);
  const missed = (n, k) => n < state().p.level && here(n) !== k;   // not taken, can still be played
  const aside = (n, k) => missed(n, k) || state().sides.has(`${n}.${k}`);   // a node beside the way: replays need its k
  const beaten = (n, k, j) => aside(n, k) && !untried(state(), { level: n, k, j: j || undefined });
  const waits = (n, k, j) => aside(n, k) && owing(state(), { level: n, k, j: j || undefined });   // won before that paid anything
  const legKey = (n, k, j) => aside(n, k) ? j || undefined : n < state().p.level && last({ n, k, j }) ? undefined : stepAt(state().seed, n).nodes[k].legs > 1 ? j : undefined;   // see replay.js
  const result = (n, k, rig, j) => state().results[resultKey(n, aside(n, k) ? k : undefined, rig, legKey(n, k, j))];
  const last = ({ n, k, j }) => j === stepAt(state().seed, n).nodes[k].legs - 1;
  // What a node is right now. done, now: the player is in it. open: to be picked next. far: still ahead. missed: passed by.
  function status({ n, k, j }) {
    const { p, pos, settled } = state(), { plain } = stepAt(state().seed, n);
    if (n !== p.level) return n > p.level ? 'far' : here(n) === k || beaten(n, k, j) ? 'done' : 'missed';
    if (pos.done.includes(k) || k === plain && j < pos.leg) return 'done';
    if (settled) return k === (pos.k ?? pos.main) && j === (k === pos.main ? pos.leg : 0) ? 'now' : 'far';
    return pos.open.includes(k) && j === (k === plain ? pos.leg : 0) ? 'open' : 'far';
  }
  // A won level, or a node beside it: what it was like at that time, the best result, and the tiles there.
  function memory(node, n, k, j) {
    const { log, sides } = state(), was = before(log, n, aside(n, k) ? undefined : legKey(n, k, j)), best = result(n, k, 0, j), mine = result(n, k, 1, j), heat = node.kind !== 'bonus' && n >= FROM.heat;
    return chips(node.kind === 'mystery' && beaten(n, k, j) ? opened(node, n, k) : facts(armed(was, n, node), n, derive(was)).slice(0, -1), secret) + [['Best', best ? `<span>${resultText(best, { heatStep: heat })}</span>${clean(best) ? `<span>${pic(tick)}Clean win</span>` : ''}` : won(n, k) && helped(log).has(n) ? `<span>${pic(cartridge)}Won with trainer</span>` : '<span>No result yet</span>'],
      ...(best ? [['Won', `<span>${timesText(best)}</span>`]] : []),
      ...(mine ? [['My rig', `<span>${resultText(mine, { heatStep: heat })}</span><span>${timesText(mine)}</span>`]] : []),
      ...(node.kind === 'bonus' ? [] : [['Tiles', kinds(n, true).map(t => `<img src="${url(tiles[t])}" alt="${NAME[t]}" title="${NAME[t]}">`).join('')]])].map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('');
  }
  // A mystery node that was visited keeps no secrets: its real rows, and what was inside.
  const opened = (node, n, k) => [...sheet(build(n, node.seed, state().p.cards, state().p.built, node), node, n, state().p, game.attacks).slice(0, -1), ...[state().sides.get(`${n}.${k}`) || state().log.find(e => e.of === `${n}.${k}`)].filter(Boolean).map(e => ({ title: 'Found', items: [loot(e)] }))];
  const holes = n => { const zero = zerodayAt(n); return zero && game.owns(zero.id) ? `<dt>0days</dt><dd><span>${pic(tick)}${allFound(zero)}</span></dd>` : ''; };   // says nothing about those that are still hidden
  function details() {
    const { p, seed, log, settled, pos } = state(), box = $('.info'), { n, k, j } = marked || {}, open = pos.open, at = marked && status(marked), next = at === 'open';
    if (!marked) {
      box.innerHTML = look || page !== areaOf(p.level) ? `<p>${about(page)}</p>` : log.some(e => 'node' in e) ? `<p>Pick your way.</p>` : game.note('Traces split: tap a node, then confirm.');
      if (page === WORLD.area) box.innerHTML = look && !open.length ? `<p>${about(page)}</p>` : game.note(p.level > WORLD.last ? 'All ours. Infiltrate any region again, just for fun.' : 'Pick a region. Any order will do.');
      else if (page !== SERVER.area) box.innerHTML += `<ul class="legend">${['short', 'hot', 'repair', 'trader', 'mystery'].map(q => `<li>${pic(nodeArt[q])}${KINDS[q].name.replace(' node', '')}</li>`).join('')}</ul>`;
    } else {
      const node = legOf(tuned(rulesAt(n), n, stepAt(seed, n).nodes[k]), j), boss = node.kind === 'boss' && build(n, 1, [], [], node).boss, fresh = news(areaOf(n), p).find(([first]) => first === n);
      const text = boss && !inWorld(n) ? `${boss.name}, ${boss.max} energy.` : node.kind === 'new' ? seen(n) && fresh ? `You met them here first: ${fresh[1]}.` : 'No way around this one.' : node.kind === 'bonus' && !inWorld(n) ? 'Shall we play a game?' : quip(node.legs > 1 ? { ...node, kind: 'long' } : node);
      const again = n < p.level, hidden = boss && page > areaOf(p.level), where = at === 'done' ? waits(n, k, j) ? 'Done, but what is in here still waits for you.' : 'Done. Play it again, Sam.' : at === 'missed' ? 'The road not taken.' : at === 'now' ? 'You are here.' : '';
      const intro = n === MAP_FROM && next && !look;
      if (hidden) box.innerHTML = `<h3>Level ${n}: Boss</h3><p>A security program guards the way out.</p>`;
      else box.innerHTML = `${intro ? game.note('Follow the trace. A boss waits at the end.') : ''}<h3>${pic(boss ? bossArt(boss.face) : nodeArt[node.kind] || signs.world)}Level ${label(n, node)}: ${nameOf(node, n)}</h3>
        <p class="about" role="status">${intro ? 'Tap an entry to see what it means.' : `${where} ${again && !boss ? '' : text}`}</p><dl class="sheet">${holes(n)}${again || at === 'done' ? memory(node, n, k, j) : chips(facts(armed(log, n, node), n, p), secret)}</dl>`;
    }
    box.scrollTop = 0;
    const go = $('[data-do=ok]'), free = !!marked && (n < p.level || at === 'done'), first = free && at === 'missed';   // first: never won, so it is played with the rig of today
    $('[data-do=again]').hidden = !free; $('.rigs').hidden = !free || first;
    $('.rigs').innerHTML = waySwitch(game.opts.rig);
    $('[data-do=again]').textContent = marked && `${first ? 'Play' : 'Replay'} level ${label(n, legOf(stepAt(seed, n).nodes[k], j))}`;
    if (free && !first) game.tell('replay', '[data-do=again]', 'Replay: play an old level again, with the cards you had then or with your rig of today. Win it, and the coins you mine go home. Losing costs nothing.');
    $('.bar .go:not([data-do=again])').hidden = free;   // one button there, whatever is marked
    $('[data-do=trainer]').hidden = !(free ? p.found : next && !settled && !(look && !state().ready) && p.trainers) || !options(marked.n).length;
    if (go) { go.disabled = !next; go.textContent = open.length > 1 ? inWorld(p.level) ? 'Infiltrate' : 'Confirm' : `Start level ${label(p.level, legOf(stepAt(seed, p.level).nodes[open[0]], pos.leg))}`; }
  }
  const here = n => state().way[n - 1] ?? stepAt(state().seed, n).plain;   // node index on level n

  // ---------- Drawing ----------
  const at = ([c, r]) => page === WORLD.area ? spot([c, r]) : [Math.round(layout.w * (page === SERVER.area ? 0.05 + 0.9 * (c + 0.5) / SLOTS : 0.14 + 0.72 * c / (COLUMNS - 1))), Math.round(layout.h - (r ? 24 + (r - 0.3) * layout.pitch : 12))];
  const spot = ([c, r]) => [(c + 0.5) * layout.w / WIDE, (r + 0.5) * layout.h / HIGH];
  const cell = ([n, k, j]) => stepAt(state().seed, n).nodes[k].at[j];
  // Where the token stands: in the current level, or in the one played last. It only moves on when the next level starts. After a crash in a dead end it is back where that branches off.
  function stand() {
    const { p, pos, settled, seed, log } = state(), { plain } = stepAt(seed, p.level), end = log.findLast(e => 'win' in e || 'side' in e || e.back);
    if (settled) return [p.level, pos.k ?? pos.main, pos.k === undefined || pos.k === pos.main ? pos.leg : 0];
    if (pos.leg) return [p.level, plain, pos.leg - 1];
    if (end && 'side' in end) return [p.level, pos.done.at(-1), 0];
    return isEntry(p.level) ? undefined : [p.level - 1, here(p.level - 1), stepAt(seed, p.level - 1).nodes[here(p.level - 1)].legs - 1];
  }
  function line(g, points, colour, wide, edge = '#0f0a16') {   // pixel line with a dark edge
    for (const [c, r] of [[edge, wide + 2], [colour, wide]]) { g.fillStyle = c; points.slice(1).forEach(([u, v], k) => { const [x, y] = points[k]; g.fillRect(Math.round((Math.min(x, u) - r) / 2), Math.round((Math.min(y, v) - r) / 2), Math.round(Math.abs(u - x) / 2) + r, Math.round(Math.abs(v - y) / 2) + r); }); }
  }
  function ground(w, h, { floor }, seed) {   // quiet board with a few parallel traces
    const c = $('canvas'), g = c.getContext('2d');
    c.width = w / 2; c.height = h / 2; c.style.width = `${w}px`; c.style.height = `${h}px`;
    g.fillStyle = floor[0]; g.fillRect(0, 0, w, h); g.fillStyle = floor[1];
    for (let k = 0; k < 16; k++) { const v = hash(seed, k) >>> 0, x = v % w / 2, y = (v >> 8) % h / 2, len = 20 + (v >> 16) % 60; for (let q = 0; q < 3; q++) k % 2 ? g.fillRect(x, y + q * 4, len, 2) : g.fillRect(x + q * 4, y, 2, len); }
    return g;
  }
  function drawRack(g) {   // the front of the server: a slot for every level, with lamps that tell whose it is
    const { w, h, pitch, rows } = layout, box = (c, x, y, u, v) => { g.fillStyle = c; g.fillRect(Math.round(x / 2), Math.round(y / 2), Math.round(u / 2), Math.round(v / 2)); };
    const top = at([0, rows])[1] - pitch / 2 - 6, wide = w * 0.9 / SLOTS;
    box('#0c1018', w * 0.02, top, w * 0.96, h - top); box('#3a4456', w * 0.02, top, w * 0.96, 4);
    for (const x of [0.02, 0.955]) { box('#3a4456', w * x, top, w * 0.025, h - top); for (let y = top + 14; y < h - 6; y += 22) box('#0c1018', w * x + 4, y, 4, 6); }
    for (const { n, nodes: [node] } of layout.steps) {
      const [x, y] = at(node.at[0]), is = status({ n, k: 0, j: 0 }), lit = is === 'open' || is === 'now', done = is === 'done', l = x - wide / 2 + 2, t = y - pitch / 2 + 2, u = wide - 4, v = pitch - 4;
      box('#05070c', l, t, u, v); box(done ? '#2c4a44' : lit ? '#4a4226' : '#1f2733', l + 2, t + 2, u - 4, v - 4); box(done ? '#4f8a78' : lit ? '#a8842a' : '#2f3a4a', l + 2, t + 2, u - 4, 2);
      for (let k = 0; k < 4; k++) for (const e of [l + 8, l + u - 18]) box('#05070c', e, t + 12 + k * 8, 10, 4);
      for (let k = 0; k < 3; k++) box(done ? ['#6be39a', '#6be39a', '#5bd8e8'][k] : lit && !k ? '#ffd447' : '#05070c', l + u - 34 + k * 8, t + v - 10, 4, 4);
    }
  }
  function paintWorld() { drawWorld($('canvas').getContext('2d'), { taken: conquered(state().log), marked: marked?.k, f: clock, fresh: fresh ?? Infinity }); }
  function drawArea() {
    if (page === WORLD.area) {
      for (const b of all('.node')) { const id = b.dataset.id.split(',').map(Number), [x, y] = at(cell(id)); b.className = `node ${status({ n: id[0], k: id[1], j: 0 })}`; b.setAttribute('aria-pressed', marked?.k === id[1]); b.style.left = `${x}px`; b.style.top = `${y}px`; }
      return paintWorld();
    }
    const { p } = state(), { wires, w, h } = layout, g = ground(w, h, theme(page), page * 7), look = theme(page), rack = page === SERVER.area, of = ([n, k, j]) => status({ n, k, j });
    const rank = ({ from, to }) => {
      const a = from ? of(from) : 'done', b = of(to);
      return a === 'missed' || b === 'missed' ? 0 : a === 'done' && b === 'done' ? 2 : a === 'done' && (b === 'open' || b === 'now') ? 3 : 1;
    };
    if (rack) drawRack(g);
    else for (const { path, r } of wires.map(q => ({ path: q.path, r: rank(q) })).sort((a, b) => a.r - b.r)) line(g, path.map(at), [look.line, '#5b5668', '#3d8f9c', '#ffd447'][r], r > 1 ? 4 : 2, r ? undefined : look.floor[0]);   // walked: dull blue, the next step: gold, what lies further on: grey
    for (const b of all('.node')) {
      const [n, k, j] = b.dataset.id.split(',').map(Number), [x, y] = at(cell([n, k, j])), is = status({ n, k, j }), on = marked?.n === n && marked.k === k && marked.j === j, lit = is === 'open' || is === 'now';
      if (lit && !rack) { g.fillStyle = 'rgba(255, 212, 71, .22)'; g.fillRect((x - 44) >> 1, (y - 30) >> 1, 44, 30); }   // the current level glows
      g.globalAlpha = on || lit ? 1 : is === 'far' ? 0.15 : 0.4; if (!rack) g.drawImage(sockets[placeOf(page)], Math.round((x - SOCKET_W) / 2), Math.round((y - SOCKET_H) / 2)); g.globalAlpha = 1;
      b.className = `node ${b.classList.contains('veiled') ? 'veiled ' : ''}${is}`;
      b.setAttribute('aria-pressed', on);
      b.style.left = `${x}px`; b.style.top = `${y}px`;
    }
  }
  const CABLE = '#7deba8';
  // The office, as large as it fits, at least twice the size of its pixels. The rest of the room fills what is left.
  function drawPC(w, room) {
    const now = areaOf(state().p.level) - 1, z = Math.min(w / ART_W, Math.max(2, Math.floor(Math.min(w / ART_W, room / ART_H) * 2) / 2)), u = Math.ceil(w / z), v = Math.ceil(Math.max(room / z, ART_H)), c = $('.board canvas');
    c.width = u; c.height = v; c.style.width = `${u * z}px`; c.style.height = `${v * z}px`;
    office(c.getContext('2d'), u, v, now);
    const left = u - ART_W >> 1, top = v - ART_H;
    all('.place').forEach((b, i) => {
      const { at: [x, y], size: [wide, high], tag: [a, d] } = STOPS[i], tag = b.querySelector('b');
      Object.assign(b.style, { left: `${(left + x) * z}px`, top: `${(top + y) * z}px`, width: `${wide * z}px`, height: `${high * z}px` });
      Object.assign(tag.style, { left: `${(a - x + wide / 2) * z}px`, top: `${(d - y + high / 2) * z}px` });
    });
    $('.board').scrollTop = (top + STOPS[now < SECTOR ? Math.max(0, now) : 0].at[1]) * z - room / 2;
  }
  function place() {   // measures the free space and puts everything where it belongs
    const box = $('.board'), w = box.clientWidth, room = box.clientHeight, { seed } = state();
    if (!page) return drawPC(w, room);
    if (page === WORLD.area) {
      const z = Math.min(w / MAP_W, matchMedia('(min-width: 880px), (min-aspect-ratio: 1/1)').matches ? room / MAP_H : Infinity), c = $('canvas');
      layout = { w: MAP_W * z, h: MAP_H * z, wires: [{ path: [[WIDE / 2, HIGH - 2]] }] };
      c.width = MAP_W; c.height = MAP_H; $('.globe').style.width = c.style.width = `${layout.w}px`; $('.globe').style.height = c.style.height = `${layout.h}px`;
    } else {
    const { steps, wires, rows } = plan(seed, page), pitch = Math.max(page === SERVER.area ? 54 : 66, Math.min(76, Math.floor((room - 28) / (rows + 0.3))));
    layout = { steps, wires, w, h: Math.max(room, Math.ceil(pitch * (rows + 0.3)) + 28) & ~1, pitch };
    }
    drawArea();
    const t = $('.token'), now = stand(), to = at(now ? cell(now) : layout.wires[0].path[0]);
    box.scrollTop = (t ? to[1] : layout.h) - room * 0.6;
    if (!t) return;
    t.style.left = `${to[0]}px`; t.style.top = `${to[1]}px`;
    moved = true;
  }
  // The token walks along the traces to node [n, k, j], out of a dead end first. Where a shortcut and a long way meet, it comes from the one that was played.
  function walk(t, id) {
    const now = stand(), into = q => page === WORLD.area ? [{ path: [now ? cell(now) : layout.wires[0].path[0], cell(q)] }] : layout.wires.filter(w => w.to.join() === q.join()), path = q => (into(q).find(({ from }) => from && here(from[0]) === from[1]) || into(q)[0]).path, way = [...(now && now[0] === id[0] && KINDS[stepAt(state().seed, now[0]).nodes[now[1]].kind]?.dead ? path(now).toReversed() : []), ...path(id)].map(at);
    const [u, v] = way.at(-1), far = way.map(([x, y], i) => i && Math.abs(x - way[i - 1][0]) + Math.abs(y - way[i - 1][1])), total = far.reduce((a, b) => a + b);
    let sum = 0;
    t.style.left = `${u}px`; t.style.top = `${v}px`;
    return swift() ? null : t.animate(way.map(([x, y], i) => ({ offset: (sum += far[i]) / total, transform: `translate(${x - u}px, ${y - v}px) translate(-50%, -50%)` })), { duration: 160 + total * 1.4, easing: `steps(${Math.ceil(total / 8)})` }).finished.catch(() => {});
  }

  // The next stop: the token arrives through the cable. Short, and any tap or key ends it.
  function arrive() {
    const box = document.createElement('button');
    box.className = 'arrive'; box.dataset.do = 'none';
    box.innerHTML = `${pic(picOf(page))}<span class="wire" style="--c:${CABLE}">${pic(hacker)}</span><b>${sectorName(page)}</b><span class="news">${newsList(page)}</span>`;
    const end = () => { box.remove(); (marked ? $('[data-do=ok]') : $('.node.open'))?.focus({ preventScroll: true }); };
    box.onclick = e => { e.stopPropagation(); end(); };
    over.append(box); box.focus({ preventScroll: true });
    game.audio.play('sector', theme(page));
    setTimeout(() => { if (box.isConnected) end(); }, game.opts.tempo > 150 ? 900 : 2400 * 100 / game.opts.tempo);
  }

  // ---------- Screens ----------
  const PC = () => {
    const now = areaOf(state().p.level);
    return places.map((_, i) => {
      const a = i + 1, where = a < now ? 'done' : a === now ? 'open' : 'later';
      return `<button class="place ${where}" data-do="place" data-id="${a}" aria-label="${sectorName(a)}, level ${span(a).join(' to ')}, ${{ done: 'taken over', open: 'you are here', later: 'still ahead' }[where]}"><b>${i + 1}</b></button>`;
    }).join('');
  };
  const size = a => span(a)[1] - span(a)[0] + 1;
  const cleanIn = a => Array.from({ length: size(a) }, (_, i) => state().results[span(a)[0] + i]).filter(clean).length;
  function tell(a) {   // a place on the overview was tapped
    const { p, seed } = state(), now = areaOf(p.level), { name } = bossOf(seed, a, rulesAt(span(a)[1]));
    for (const b of all('.place')) b.setAttribute('aria-pressed', +b.dataset.id === a);
    $('.info').innerHTML = `<h3>${pic(picOf(a), 'class="spot"')}${sectorName(a)}</h3><p>${about(a)}</p><p class="news">${newsList(a)}</p><p class="small">Level ${span(a).join(' to ')}. ${a < now ? `You beat ${name} here. Clean wins: ${cleanIn(a)} of ${size(a)}.` : a === now ? `${name} guards the way out.` : 'A security program guards the way out.'}</p>`;
    $('.inside').innerHTML = `<button data-do="page" data-id="${a}">Look inside</button>`;
  }
  function open(to, only) {
    const { p, seed, log, settled, pos, ready } = state(), now = areaOf(p.level);
    look = only; page = to; marked = null;
    const mine = page === now, ways = pos.open, used = helped(log), world = page === WORLD.area, taken = world ? conquered(log) : [], steps = page && !world ? plan(seed, page).steps : [];
    if (mine && (settled || ways.length === 1)) { const k = settled ? pos.k ?? pos.main : ways[0]; marked = { n: p.level, k, j: k ? 0 : pos.leg }; }
    const node = (s, q, k, j) => { const best = result(s.n, k, 0, j), helper = !k && used.has(s.n), done = status({ n: s.n, k, j }) === 'done'; return `<button class="node${page > now && q.kind === 'boss' ? ' veiled' : ''}" data-do="mark" data-id="${s.n},${k},${j}" aria-label="Level ${label(s.n, legOf(q, j))}, ${nameOf(q, s.n)}${done ? `, won${!clean(best) && helper ? ', with trainer' : ''}` : missed(s.n, k) ? ', not taken' : ''}${best ? `, best ${resultText(best)}` : ''}${clean(best) ? ', clean' : ''}">${done ? pic(!clean(best) && helper ? cartridge : tick, 'class="tick"') : ''}${q.kind === 'boss' ? pic(bossArt(build(s.n, 1, [], [], q).boss.face), 'class="face"') : pic(page === SERVER.area && done && q.kind !== 'bonus' ? stages.silicon : nodeArt[q.kind])}${KINDS[q.kind]?.dead ? '' : `<i class="num">${label(s.n, legOf(q, j))}</i>`}</button>`; };
    const region = ({ name }, k) => { const done = taken.lastIndexOf(k), n = done >= 0 && !ways.includes(k) ? WORLD.first + done : p.level; return `<button class="node" data-do="mark" data-id="${n},${k},0" aria-label="${name}, ${done >= 0 ? 'ours' : 'not ours yet'}"></button>`; };
    const force = bots(taken), helps = Object.keys(WORTH).filter(k => force[k]).map(k => gift(k, force[k]));
    game.screen(`<div class="crown"><div class="head"><i></i><button class="tool" data-do="page" data-id="${page ? 0 : now}" aria-label="${page ? 'Office' : 'Map'}" title="${page ? 'Office' : 'Map'}">${pic(page ? signs.office : icons.map)}</button></div><div class="top">${page ? pic(picOf(page)) : ''}<h2>${page ? sectorName(page) : 'The office'}</h2>${page && !world ? `<button class="chief${page > now ? ' veiled' : ''}" data-do="chief" aria-label="Boss of this area">${pic(bossArt(bossOf(seed, page, rulesAt(span(page)[1])).face))}</button>` : ''}</div></div>
      <div class="board">${world ? '<div class="globe">' : ''}<canvas aria-hidden="true"></canvas>${world ? REGIONS.map(region).join('') : page ? steps.flatMap(s => s.nodes.flatMap((q, k) => q.at.map((_, j) => node(s, tuned(rulesAt(s.n), s.n, q), k, j)))).join('') : PC() + (p.level >= TRAINER_FROM ? `<button class="attic" data-do="attic" aria-label="A hatch in the roof">${pic(hatch(waiting(log).length))}</button>` : '')}${mine ? pic(hacker, 'class="token"') : ''}${world ? '</div>' : ''}</div>
      <div class="side"><div class="info" aria-live="polite"></div>${page && news(page, p).length ? `<p class="news">${newsList(page)}</p>` : ''}${world ? `<p class="news"><span>${pic(signs.world)}${new Set(taken).size} of ${REGIONS.length} regions${helps.length ? `: ${helps.join(', ')}` : ''}</span></p>` : ''}${page === SERVER.area ? `<p class="news"><span>${pic(stages.silicon)}${mining(p.level) / CPU} of ${size(page)} CPUs mine for you${p.level > SERVER.first ? `: +${mining(p.level)} coins a win` : ''}</span></p>` : ''}<div class="extras">${page ? '' : `<span class="inside"></span>${now > SECTOR ? `<button data-do="page" data-id="${SERVER.area}">The server</button>${now === WORLD.area ? `<button data-do="page" data-id="${WORLD.area}">The world</button>` : ''}` : ''}`}<button data-do="trainer" hidden>Trainer</button>${!look && mine && trading(seed, log) ? '<button data-do="deal">Trader</button>' : ''}</div>
        <div class="bar"><button data-do="back">Back</button>${look && !ready ? `<button class="go" data-do="resume">${game.going()}</button>` : mine ? `<button class="go" data-do="ok" disabled>${world ? 'Infiltrate' : 'Confirm'}</button>` : `<button class="go" data-do="page" data-id="${now}">To level ${p.level}</button>`}${page ? '<div class="rigs" hidden></div><button class="go" data-do="again" hidden>Replay</button>' : ''}</div></div>`, {
      back: mine ? leave : () => open(page ? 0 : now, look), resume: quit(game.resume), deal: game.deal, shop: () => game.shop(() => open(page, look)), ok: quit(ok), again: quit(() => again(game.opts.rig), true), way: id => { game.opts.rig = +id; $('.rigs').innerHTML = waySwitch(+id); $(`.rigs [data-id="${id}"]`).focus({ preventScroll: true }); }, attic: () => game.attic(() => open(0, look)), trainer: () => { const m = marked; game.trainer({ ...m, j: legKey(m.n, m.k, m.j), again: m.n < p.level || status(m) === 'done', missed: aside(m.n, m.k), choice: ways.length > 1 }, () => { open(areaOf(m.n), look); marked = m; drawArea(); details(); }); },
      page: id => { game.audio.play('select'); open(+id, look); }, place: id => { game.audio.play('select'); $(`.place[data-id="${id}"]`).ariaPressed === 'true' ? open(+id, look) : tell(+id); },   // a second tap goes inside
      chief: () => { marked = { n: span(page)[1], k: 0, j: 0 }; game.audio.play('select'); $('.board').scrollTop = 0; drawArea(); details(); },   // on small screens the boss can be out of sight
      about: text => { game.audio.play('select'); $('.about').textContent = text; for (const b of all('.chip')) b.setAttribute('aria-pressed', b.dataset.id === text); $('.info').scrollTop = 0; },
      mark: id => { const [n, k, j] = id.split(',').map(Number); marked = { n, k, j }; game.audio.play('select'); drawArea(); details(); },
    }, page ? world ? 'map world' : page === SERVER.area ? 'map rack' : 'map' : 'map pc');
    const landing = !look && !moved && mine && isEntry(p.level);
    fresh = world && !look && !settled && taken.length && !calm.matches ? 0 : undefined;
    place();
    if (world) {
      const c = $('canvas');
      $('.globe').onclick = e => {   // a finger is wider than Japan: the nearest region counts
        if (e.target.closest('.node') && !e.detail) return;   // a key on a region
        const box = c.getBoundingClientRect(), k = regionAt((e.clientX - box.left) / box.width * WIDE, (e.clientY - box.top) / box.height * HIGH);
        if (k >= 0) all('.node')[k].click();
      };
      if (!calm.matches && game.opts.motion !== 0) { const timer = setInterval(() => { if (!c.isConnected) return clearInterval(timer); clock++; if (fresh !== undefined) fresh++; paintWorld(); }, 160); }
    }
    page ? details() : tell(Math.min(now, SECTOR));
    $(!page ? '.place[aria-pressed=true]' : look && !ready ? '[data-do=resume]' : marked ? '[data-do=ok]' : '.node.open')?.focus({ preventScroll: true });
    if (landing) arrive();
  }
  function leave() { moved = false; look ? look() : game.menu(); }
  const quit = (go, other) => () => {   // whatever starts another level from here. The question takes the place of the map, Back brings it back as it was
    const m = marked, area = page;
    game.leaving(go, () => { open(area, look); if (m) { marked = m; drawArea(); details(); } }, other);
  };
  const again = rig => game.replay(marked.n, undefined, aside(marked.n, marked.k) ? marked.k : undefined, rig, legKey(marked.n, marked.k, marked.j));   // see startReplay()
  async function ok() {
    const { pos } = state(), { n, k, j } = marked, token = $('.token');
    if (going) return;
    going = true;
    game.audio.play('swap');
    if (token) await walk(token, [n, k, j]);   // none after a question
    going = moved = false;
    game.start(pos.open.length > 1 || inWorld(n) ? k : undefined);
  }
  addEventListener('resize', () => { if (!over.hidden && over.classList.contains('map')) place(); });
  addEventListener('keydown', e => {   // M closes the map when it was opened to look around
    if (over.hidden || !over.classList.contains('map') || !look || e.key.toLowerCase() !== 'm' || e.ctrlKey || e.metaKey || e.altKey) return;
    e.preventDefault(); e.stopImmediatePropagation(); leave();
  });
  over.addEventListener('keydown', e => {   // arrows go from node to node and on into the next area, on the whole PC from place to place.
    const b = e.target.closest?.('.node, .place'), dir = { ArrowUp: [1, 0], ArrowDown: [-1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[e.key];
    if (!b || !dir) return;
    e.preventDefault();
    const pos = q => [parseInt(q.style.left), parseInt(q.style.top)], [x, y] = pos(b), far = q => { const [u, v] = pos(q), along = dir[0] ? (y - v) * dir[0] : (u - x) * dir[1], off = dir[0] ? u - x : v - y; return along > 4 ? along + Math.abs(off) * 3 : Infinity; };   // the nearest one in that direction
    const to = all('.place, .node').filter(q => far(q) < Infinity).sort((p, q) => far(p) - far(q))[0];
    if (to || !page || !dir[0] || page + dir[0] < 1 || page + dir[0] > WORLD.area) return to?.focus();
    open(page + dir[0], look);
    $(`.node[data-id^="${span(page)[dir[0] > 0 ? 0 : 1]},"]`)?.focus();
  });
  // leave: only looking, called when the player goes back. Without it the map is the step between two levels.
  return { open: leave => { page = 0; open(areaOf(state().p.level), leave); } };
}
