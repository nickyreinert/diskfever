// Draws the map and handles its input. What the map looks like and what is allowed on it: map.js. Pictures: mapart.js.
import { FROM, left, CD } from './engine.js';
import { build, kinds, sectorOf, sectorName, hash, SECTOR } from './levels.js';
import { area, stepAt, route, choices, ahead, trading, KINDS, MAP_FROM } from './map.js';
import { nodes as nodeArt, places, sockets, tick, hatch, cartridge, PLACE_W, PLACE_H, SOCKET_W, SOCKET_H } from './mapart.js';
import { derive } from './progress.js';
import { before, resultKey, clean, resultText } from './replay.js';
import { waiting, helped, options, TRAINER_FROM } from './trainer.js';
import { theme, WORLDS } from './themes.js';
import { sheet, chips, nameOf, FEATURE } from './sheet.js';
import { tiles, hacker, sector, boss as bossArt, url, NAME } from './sprites.js';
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
const placeOf = a => (a - 1) % PLACES.length;
const QUIPS = {   // picked by the seed of the node
  trader: ['"Three games for one sandwich. Blank disks cost extra."', '"One modem, hardly used. It was only shouted at once."', '"Shareware! Pay me if you feel guilty. You look guilty."', '"Serial numbers, hardly used!"', '"Pager for sale. Nobody ever calls, very quiet."'],
  mystery: ['A disk without a label. What could go wrong?', 'A folder named New folder (7).', 'A cable that goes in, but never comes out.', 'The manual says: see other manual.', 'A parcel with a CD: 5000 free hours inside.'],
};
export const quip = node => QUIPS[node.kind]?.[node.seed % QUIPS[node.kind].length] || '';
// Everything the player meets for the first time in an area: [first level, name, picture].
const news = a => [...(a > SECTOR ? [] : WORLDS[a - 1]?.news || []).map(q => [q.first, NAME[q.t], tiles[q.t]]), ...Object.entries(FEATURE).filter(([k]) => sectorOf(FROM[k]) === a).map(([k, [name, art]]) => [FROM[k], name, art])].sort((p, q) => p[0] - q[0]);
const NEWS = places.flatMap((_, i) => news(i + 1));
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const pic = (c, more = '') => `<img src="${url(c)}" alt="" ${more}>`;
const bosses = new Map();   // building a boss level is work, and the map asks for all ten
const bossOf = (seed, a) => { const id = `${seed},${a}`; if (!bosses.has(id)) bosses.set(id, build(a * SECTOR, 1, [], [], stepAt(seed, a * SECTOR).nodes[0]).boss); return bosses.get(id); };

// game, from main.js: screen(), audio, opts, attacks (names), note(), start(node), menu(), deal(), replay(level, cheat, k), attic(back), trainer({ n, k, again, missed, choice }, back), shop(back), shopButton(),
// state(): seed, log, progress p, best results, and settled: is the current level already chosen or running?
export function createAtlas(over, game) {
  let look, page, round = 0, marked, layout, moved, going;   // look: what happens on leaving when the player only looks. page: area on show, 0 for the whole PC. round: the PC starts over after ten areas. marked: { n, k }. moved: the token has arrived
  const state = game.state, $ = q => over.querySelector(q), all = q => [...over.querySelectorAll(q)];
  const swift = () => calm.matches || game.opts.tempo > 150;

  // ---------- Details ----------
  const seen = first => first < state().p.level || (first === state().p.level && state().settled);
  const secret = ({ art }) => !!art && NEWS.some(([first, , c]) => c === art && !seen(first));
  const newsList = a => { const list = news(a); return list.length ? `<b>New here</b>${list.map(([first, name, art]) => `<span ${seen(first) ? '' : 'class="secret"'}>${pic(art)}${seen(first) ? name : '?'}</span>`).join('')}` : ''; };
  const facts = (node, n, p) => sheet(['mystery', 'bonus'].includes(node.kind) ? null : build(n, node.seed, p.cards, p.built, node), node, n, p, game.attacks);
  const won = (n, k) => n < state().p.level && here(n) === k;
  const missed = (n, k) => n < state().p.level && here(n) !== k;   // not taken, can be played for practice
  const result = (n, k) => state().results[resultKey(n, missed(n, k) ? k : undefined)];
  // A won level, or a node beside it: what it was like at that time, the best result, and the tiles there.
  function memory(node, n, k) {
    const { log } = state(), best = result(n, k), heat = node.kind !== 'bonus' && n >= FROM.heat;
    return chips(facts(node, n, derive(before(log, n))).slice(0, -1), secret) + [['Best', best ? `<span>${resultText(best, { heatStep: heat })}</span>${clean(best) ? `<span>${pic(tick)}Clean win</span>` : ''}` : won(n, k) && helped(log).has(n) ? `<span>${pic(cartridge)}Won with trainer</span>` : '<span>No result yet</span>'],
      ...(node.kind === 'bonus' ? [] : [['Tiles', kinds(n).map(t => `<img src="${url(tiles[t])}" alt="${NAME[t]}" title="${NAME[t]}">`).join('')]])].map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('');
  }
  function details() {
    const { p, seed, log, settled } = state(), box = $('.info'), { n, k } = marked || {}, open = choices(seed, log, p.level), next = n === p.level && open.includes(k);
    const last = p.level > 1 && stepAt(seed, p.level - 1).nodes[here(p.level - 1)], gain = log.findLast(e => 'win' in e);
    const got = look || last?.kind !== 'mystery' ? '' : `The mystery node held ${gain.fix ? 'a backup' : gain.trainer ? 'a trainer module: it turns on one cheat for one level' : gain.charge ? 'a tool charge' : last.gift === 'cards' ? 'a card pick' : 'extra code'}. `;
    if (!marked) {
      box.innerHTML = look || page !== sectorOf(p.level) ? `<p>${PLACES[placeOf(page)]}</p>` : log.some(e => 'node' in e) ? `<p>${got}Pick your way to level ${p.level}.</p>` : game.note('Traces split: tap a node, then confirm.');
      box.innerHTML += `<ul class="legend">${['hot', 'cool', 'repair', 'trader', 'mystery'].map(q => `<li>${pic(nodeArt[q])}${KINDS[q].name.replace(' node', '')}</li>`).join('')}</ul>`;
    } else {
      const node = stepAt(seed, n).nodes[k], boss = node.kind === 'boss' && build(n, 1, [], [], node).boss, fresh = news(sectorOf(n)).find(([first]) => first === n);
      const text = boss ? `${boss.name}, ${boss.max} energy.` : node.kind === 'new' ? seen(n) && fresh ? `You met them here first: ${fresh[1]}.` : 'All traces meet here.' : node.kind === 'bonus' ? 'A break. All traces meet here.' : quip(node) || (KINDS[node.kind].text);
      const again = n < p.level, hidden = boss && page > sectorOf(p.level), where = won(n, k) ? 'Done. Replay it for fun, it costs nothing.' : again ? 'You went another way. Play it for practice, it costs nothing.' : n === p.level && settled ? 'You are here.' : next ? '' : !reachable(n).includes(k) ? 'No trace leads there from your way.' : '';
      const intro = n === MAP_FROM && next && !look;
      if (hidden) box.innerHTML = `<h3>Level ${n}: Boss</h3><p>A security program guards the way out.</p>`;
      else box.innerHTML = `${intro ? game.note('Follow the trace. A boss waits at the end.') : ''}<h3>${pic(boss ? bossArt(boss.face) : nodeArt[node.kind])}Level ${n}: ${nameOf(node, n)}</h3>
        <p class="about" role="status">${intro ? 'Tap an entry to see what it means.' : `${next ? got : ''}${where} ${again && !boss ? '' : text}`}</p><dl class="sheet">${again ? memory(node, n, k) : chips(facts(node, n, p), secret)}</dl>`;
    }
    box.scrollTop = 0;
    const go = $('[data-do=ok]'), done = !!marked && n < p.level;
    $('[data-do=again]').hidden = !done;
    $('[data-do=again]').textContent = done && missed(n, k) ? 'Practice' : 'Replay';
    $('[data-do=trainer]').hidden = !(done ? p.found : next && !settled && !look && p.trainers) || !options(marked.n).length;
    if (go) { go.hidden = done; go.disabled = !next; go.textContent = open.length > 1 ? 'Confirm' : `Start level ${p.level}`; }
  }
  // Nodes of step n that are still possible. A marked next node narrows them down, so the player sees where it leads.
  function reachable(n) {
    const { p, seed, log, settled } = state(), open = choices(seed, log, p.level), now = settled ? [here(p.level)] : marked?.n === p.level && open.includes(marked.k) ? [marked.k] : open;
    return n < p.level || sectorOf(n) !== sectorOf(p.level) ? [] : n === p.level && !settled ? open : ahead(seed, p.level, now)[n - p.level] || [];
  }
  const here = n => { const { seed, log } = state(); return route(seed, log)[n - 1] ?? stepAt(seed, n).plain; };   // node index on level n

  // ---------- Drawing ----------
  const at = (n, k) => { const m = layout.steps[(n - 1) % SECTOR].nodes.length; return [Math.round(layout.w * (m === 1 ? 0.55 : m === 2 ? [0.36, 0.74][k] : [0.25, 0.55, 0.85][k])), Math.round(layout.h - 24 - ((n - 1) % SECTOR + 0.5) * layout.pitch)]; };
  const entry = () => [Math.round(layout.w * 0.55), layout.h - 12];
  function line(g, points, colour, wide, edge = '#0f0a16') {   // pixel line with a dark edge
    for (const [c, r] of [[edge, wide + 2], [colour, wide]]) { g.fillStyle = c; points.slice(1).forEach(([u, v], k) => { const [x, y] = points[k]; g.fillRect(Math.round((Math.min(x, u) - r) / 2), Math.round((Math.min(y, v) - r) / 2), Math.round(Math.abs(u - x) / 2) + r, Math.round(Math.abs(v - y) / 2) + r); }); }
  }
  // Traces only run up and sideways, like on a circuit board. Each node has a height of its own for the way across, and traces that meet at a node arrive side by side, so none seems to lead where it does not.
  function traces(from, to, links) {
    const side = (a, b) => Math.sign(from[a][0] - to[b][0]), end = ([a, b]) => to[b][0] + side(a, b) * 12 * links.filter(([p, q]) => q === b && side(p, b) === side(a, b) && (side(a, b) > 0 ? p <= a : p >= a)).length;
    const ends = from.map((_, a) => links.filter(([p]) => p === a).map(end)), over = (a, c) => c > a ? Math.max(...ends[a]) > from[c][0] - 14 : c < a && Math.min(...ends[a]) < from[c][0] + 14;   // a crosses the column of c, so it has to pass above
    const rise = a => Math.max(0, ...from.map((_, c) => over(a, c) ? rise(c) + 1 : 0)), top = Math.max(...from.map((_, a) => rise(a)));
    return links.map(([a, b]) => { const y = to[b][1] + layout.pitch / 2 + top * 5 - rise(a) * 10, x = end([a, b]); return [from[a], [from[a][0], y], [x, y], [x, to[b][1]]]; });
  }
  function ground(w, h, { floor }, seed) {   // quiet board with a few parallel traces
    const c = $('canvas'), g = c.getContext('2d');
    c.width = w / 2; c.height = h / 2; c.style.width = `${w}px`; c.style.height = `${h}px`;
    g.fillStyle = floor[0]; g.fillRect(0, 0, w, h); g.fillStyle = floor[1];
    for (let k = 0; k < 16; k++) { const v = hash(seed, k) >>> 0, x = v % w / 2, y = (v >> 8) % h / 2, len = 20 + (v >> 16) % 60; for (let q = 0; q < 3; q++) k % 2 ? g.fillRect(x, y + q * 4, len, 2) : g.fillRect(x + q * 4, y, 2, len); }
    return g;
  }
  function drawArea() {
    const { p, seed, log, settled } = state(), { steps, w, h } = layout, way = route(seed, log), first = steps[0].n, g = ground(w, h, theme(page), page * 7), look = theme(page);
    const spots = s => s.nodes.map((_, k) => at(s.n, k)), start = traces([entry()], spots(steps[0]), steps[0].nodes.map((_, k) => [0, k]));
    const lines = steps[0].nodes.map((_, k) => ({ points: start[k], rank: way[first - 1] === k && first < p.level + settled ? 2 : reachable(first).includes(k) && (!marked || marked.n !== first || marked.k === k) ? first === p.level ? 3 : 1 : 0 }));
    steps.slice(0, -1).forEach((s, i) => traces(spots(s), spots(steps[i + 1]), s.links).forEach((points, j) => {
      const [a, b] = s.links[j];
      const done = way[s.n - 1] === a && way[s.n] === b && s.n + 1 < p.level + settled, from = s.n + 1 === p.level ? here(s.n) === a : reachable(s.n).includes(a) && (s.n > p.level || settled || marked?.n !== p.level || marked.k === a);
      lines.push({ points, rank: done ? 2 : from && reachable(s.n + 1).includes(b) ? s.n + 1 === p.level ? 3 : 1 : 0 });
    }));
    if (page === sectorOf(p.level)) { g.fillStyle = 'rgba(255, 212, 71, .16)'; g.fillRect(0, Math.round((at(p.level, 0)[1] - layout.pitch / 2) / 2), w, Math.round(layout.pitch / 2)); }   // the row of the current level
    for (const { points, rank } of lines.sort((a, b) => a.rank - b.rank)) line(g, points, [look.line, '#5b5668', '#3d8f9c', '#ffd447'][rank], rank > 1 ? 4 : 2, rank ? undefined : look.floor[0]);   // walked: dull blue, the next step: gold, what lies further on: grey
    for (const b of all('.node')) {
      const n = +b.dataset.n, k = +b.dataset.k, [x, y] = at(n, k), done = n < p.level + settled && here(n) === k, next = n === p.level && !settled && reachable(n).includes(k), shut = !done && !next && !reachable(n).includes(k);
      g.globalAlpha = marked?.n === n && marked.k === k || next || n === p.level && done ? 1 : n > p.level || shut ? 0.15 : 0.4; g.drawImage(sockets[placeOf(page)], Math.round((x - SOCKET_W) / 2), Math.round((y - SOCKET_H) / 2)); g.globalAlpha = 1;
      b.className = `node ${b.classList.contains('veiled') ? 'veiled ' : ''}${done ? 'done' : next && page === sectorOf(p.level) ? 'open' : n < p.level && !done ? 'missed' : shut ? 'shut' : n > p.level ? 'far' : ''}`;
      b.setAttribute('aria-pressed', marked?.n === n && marked.k === k);
      b.style.left = `${x}px`; b.style.top = `${y}px`;
    }
  }
  const CABLE = '#7deba8';
  // The office, as large as it fits, at least twice the size of its pixels. The rest of the room fills what is left.
  function drawPC(w, room) {
    const now = sectorOf(state().p.level) - 1 - round * SECTOR, z = Math.min(w / ART_W, Math.max(2, Math.floor(Math.min(w / ART_W, room / ART_H) * 2) / 2)), u = Math.ceil(w / z), v = Math.ceil(Math.max(room / z, ART_H)), c = $('.board canvas');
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
    const box = $('.board'), w = box.clientWidth, room = box.clientHeight, { p, seed, settled } = state();
    if (!page) return drawPC(w, room);
    const pitch = Math.max(60, Math.min(72, Math.floor((room - 28) / SECTOR)));
    layout = { steps: area(seed, page), w, h: Math.max(room, pitch * SECTOR + 28) & ~1, pitch };
    drawArea();
    all('.num').forEach((b, i) => { b.style.top = `${at(layout.steps[i].n, 0)[1]}px`; b.classList.toggle('current', layout.steps[i].n === p.level); });
    const t = $('.token'), n = settled ? p.level : p.level - 1, spot = m => m > 0 && sectorOf(m) === page ? at(m, here(m)) : entry();
    box.scrollTop = (t ? spot(n)[1] : layout.h) - room * 0.7;
    if (!t) return;
    const to = spot(n);
    t.style.left = `${to[0]}px`; t.style.top = `${to[1]}px`;
    if (!moved && !look) hop(t, spot(n - 1), to, 350);
    moved = true;
  }
  const hop = (t, [x, y], [u, v], ms) => swift() ? null : t.animate([{ transform: `translate(${x - u}px, ${y - v}px) translate(-50%, -50%)` }, { transform: 'translate(-50%, -50%)' }], { duration: ms, easing: 'steps(9)' }).finished.catch(() => {});

  // The next stop: the token arrives through the cable. Short, and any tap or key ends it.
  function arrive() {
    const box = document.createElement('button');
    box.className = 'arrive'; box.dataset.do = 'none';
    box.innerHTML = `${pic(places[placeOf(page)])}<span class="wire" style="--c:${CABLE}">${pic(hacker)}</span><b>${sectorName(page)}</b><span class="news">${newsList(page)}</span>`;
    const end = () => { box.remove(); (marked ? $('[data-do=ok]') : $('.node.open'))?.focus({ preventScroll: true }); };
    box.onclick = e => { e.stopPropagation(); end(); };
    over.append(box); box.focus({ preventScroll: true });
    game.audio.play('sector', theme(page));
    setTimeout(() => { if (box.isConnected) end(); }, game.opts.tempo > 150 ? 900 : 2400 * 100 / game.opts.tempo);
  }

  // ---------- Screens ----------
  const PC = () => {
    const now = sectorOf(state().p.level);
    return places.map((_, i) => {
      const a = round * SECTOR + i + 1, where = a < now ? 'done' : a === now ? 'open' : 'later';
      return `<button class="place ${where}" data-do="place" data-id="${a}" aria-label="${sectorName(a)}, level ${a * SECTOR - 9} to ${a * SECTOR}, ${{ done: 'taken over', open: 'you are here', later: 'still ahead' }[where]}"><b>${i + 1}</b></button>`;
    }).join('');
  };
  const cleanIn = a => Array.from({ length: SECTOR }, (_, i) => state().results[(a - 1) * SECTOR + i + 1]).filter(clean).length;
  function tell(a) {   // a place on the overview was tapped
    const { p, seed } = state(), now = sectorOf(p.level), { name } = bossOf(seed, a);
    for (const b of all('.place')) b.setAttribute('aria-pressed', +b.dataset.id === a);
    $('.info').innerHTML = `<h3>${pic(places[placeOf(a)], 'class="spot"')}${sectorName(a)}</h3><p>${PLACES[placeOf(a)]}</p><p class="news">${newsList(a)}</p><p class="small">Level ${a * SECTOR - 9} to ${a * SECTOR}. ${a < now ? `You beat ${name} here. Clean wins: ${cleanIn(a)} of ${SECTOR}.` : a === now ? `${name} guards the way out.` : 'A security program guards the way out.'}</p>`;
    $('.inside').innerHTML = `<button ${look ? 'class="go"' : ''} data-do="page" data-id="${a}">Look inside</button>`;
  }
  function open(to, only, turn) {
    const { p, seed, log, settled } = state(), now = sectorOf(p.level);
    round = turn ?? Math.floor(((to || page || now) - 1) / SECTOR); look = only; page = to; marked = null;
    const mine = page === now, ways = choices(seed, log, p.level), used = helped(log), steps = page ? area(seed, page) : [];
    if (mine && (settled || ways.length === 1)) marked = { n: p.level, k: settled ? here(p.level) : ways[0] };
    const node = (s, q, k) => `<button class="node${page > now && q.kind === 'boss' ? ' veiled' : ''}" data-do="mark" data-id="${s.n},${k}" data-n="${s.n}" data-k="${k}" aria-label="Level ${s.n}, ${nameOf(q, s.n)}${won(s.n, k) ? `, won${!clean(result(s.n, k)) && used.has(s.n) ? ', with trainer' : ''}` : missed(s.n, k) ? ', not taken' : ''}${result(s.n, k) ? `, best ${resultText(result(s.n, k))}` : ''}${clean(result(s.n, k)) ? ', clean' : ''}">${clean(result(s.n, k)) ? pic(tick, 'class="tick"') : won(s.n, k) && used.has(s.n) ? pic(cartridge, 'class="tick"') : ''}${q.kind === 'boss' ? pic(bossArt(build(s.n, 1, [], [], q).boss.face), 'class="face"') : pic(nodeArt[q.kind])}</button>`;
    game.screen(`<div class="top">${page ? pic(places[placeOf(page)]) : ''}<h2>${page ? sectorName(page) : 'The office'}</h2>${page ? `<button class="chief${page > now ? ' veiled' : ''}" data-do="chief" aria-label="Boss of this area">${pic(bossArt(bossOf(seed, page).face))}</button>` : ''}</div>
      <div class="board"><canvas aria-hidden="true"></canvas>${page ? steps.map(s => `<i class="num" aria-hidden="true">${s.n}</i>${s.nodes.map((q, k) => node(s, q, k)).join('')}`).join('') : PC() + (p.level >= TRAINER_FROM ? `<button class="attic" data-do="attic" aria-label="A hatch in the roof">${pic(hatch(waiting(log).length))}</button>` : '')}${mine ? pic(hacker, 'class="token"') : ''}</div>
      <div class="side"><div class="info" aria-live="polite"></div>${page && news(page).length ? `<p class="news">${newsList(page)}</p>` : ''}<div class="bar"><button data-do="menu">${look ? 'Back' : 'Menu'}</button>${page ? '<button data-do="page" data-id="0">The office</button>' : now > SECTOR ? `<button data-do="round">Level ${round ? '1 to 100' : '101 and up'}</button>` : ''}${page ? '<button class="go" data-do="again" hidden>Replay</button><button data-do="trainer" hidden>Trainer</button>' : '<span class="inside"></span>'}${game.shopButton(true)}${!look && mine && trading(seed, log) ? '<button data-do="deal">Trader</button>' : ''}${look ? '' : mine ? '<button class="go" data-do="ok" disabled>Confirm</button>' : `<button class="go" data-do="page" data-id="${now}">To level ${p.level}</button>`}</div></div>`, {
      menu: leave, deal: game.deal, shop: () => game.shop(() => open(page, look, round)), ok, again: () => game.replay(marked.n, undefined, missed(marked.n, marked.k) ? marked.k : undefined), attic: () => game.attic(() => open(0, look)), trainer: () => { const m = marked; game.trainer({ ...m, again: m.n < p.level, missed: missed(m.n, m.k), choice: ways.length > 1 }, () => { open(sectorOf(m.n), look); marked = m; drawArea(); details(); }); }, round: () => { game.audio.play('select'); open(0, look, round ? 0 : Math.floor((now - 1) / SECTOR)); },
      page: id => { game.audio.play('select'); open(+id, look); }, place: id => { game.audio.play('select'); $(`.place[data-id="${id}"]`).ariaPressed === 'true' ? open(+id, look) : tell(+id); },   // a second tap goes inside
      chief: () => { marked = { n: page * SECTOR, k: 0 }; game.audio.play('select'); $('.board').scrollTop = 0; drawArea(); details(); },   // on small screens the boss can be out of sight
      about: text => { game.audio.play('select'); $('.about').textContent = text; for (const b of all('.chip')) b.setAttribute('aria-pressed', b.dataset.id === text); $('.info').scrollTop = 0; },
      mark: id => { const [n, k] = id.split(',').map(Number); marked = { n, k }; game.audio.play('select'); drawArea(); details(); },
    }, page ? 'map' : 'map pc');
    const landing = !look && !moved && mine && p.level % SECTOR === 1;
    place();
    page ? details() : tell(round === Math.floor((now - 1) / SECTOR) ? now : round * SECTOR + 1);
    $(!page ? '.place[aria-pressed=true]' : marked && !look ? '[data-do=ok]' : '.node.open')?.focus({ preventScroll: true });
    if (landing) arrive();
  }
  function leave() { moved = false; look ? look() : game.menu(); }
  async function ok() {
    const { p, seed, log } = state(), { n, k } = marked, t = $('.token'), from = [parseInt(t.style.left), parseInt(t.style.top)], to = at(n, k);
    if (going) return;
    going = true;
    t.style.left = `${to[0]}px`; t.style.top = `${to[1]}px`;
    game.audio.play('swap');
    await hop(t, from, to, 260);
    going = moved = false;
    game.start(choices(seed, log, p.level).length > 1 ? k : undefined);
  }
  addEventListener('resize', () => { if (!over.hidden && over.classList.contains('map')) place(); });
  addEventListener('keydown', e => {   // M and Escape close the map when it was opened to look around
    if (over.hidden || !over.classList.contains('map') || !look || !(e.key.toLowerCase() === 'm' && !e.ctrlKey && !e.metaKey && !e.altKey || e.key === 'Escape')) return;
    e.preventDefault(); e.stopImmediatePropagation(); leave();
  });
  over.addEventListener('keydown', e => {   // arrows go from node to node and on into the next area, up is the way to the boss. On the whole PC they go from place to place.
    const b = e.target.closest?.('.node, .place'), dir = { ArrowUp: [1, 0], ArrowDown: [-1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[e.key];
    if (!b || !dir) return;
    e.preventDefault();
    if (!page) {   // the nearest place in that direction
      const pos = q => [parseInt(q.style.left), parseInt(q.style.top)], [x, y] = pos(b), far = q => { const [u, v] = pos(q), along = dir[0] ? (y - v) * dir[0] : (u - x) * dir[1], off = dir[0] ? u - x : v - y; return along > 4 ? along + Math.abs(off) * 3 : Infinity; };
      const to = all('.place').filter(q => far(q) < Infinity).sort((p, q) => far(p) - far(q))[0];
      to?.focus();
      return;
    }
    const n = +b.dataset.n + dir[0];
    if (sectorOf(n) !== page) { if (n > 0) { open(sectorOf(n), look); $(`.node[data-n="${n}"]`)?.focus(); } return; }
    const row = all(`.node[data-n="${n}"]`);
    row[Math.max(0, Math.min(row.length - 1, +b.dataset.k + dir[1]))]?.focus();
  });
  // leave: only looking, called when the player goes back. Without it the map is the step between two levels.
  return { open: leave => { page = 0; open(sectorOf(state().p.level), leave); } };
}
