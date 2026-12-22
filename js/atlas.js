// Draws the map and handles its input. What the map looks like and what is allowed on it: map.js. Pictures: mapart.js.
import { FROM, heatPerMove, left, CHIP, TERM, CD, VIRUS, MAIL } from './engine.js';
import { build, bonusKind, sectorOf, sectorName, source, hash, SECTOR } from './levels.js';
import { area, stepAt, route, choices, ahead, reward, traits, trading, KINDS, MAP_FROM } from './map.js';
import { nodes as nodeArt, places, sockets, layers, plug, token, PLACE_W, PLACE_H, SOCKET_W, SOCKET_H } from './mapart.js';
import { theme, WORLDS } from './themes.js';
import { MINI_NAME } from './minis.js';
import { tiles, sector, boss as bossArt, attackArt, rules, popup, tiltArt, headArt, swaps, minis, stages, tools, locked, url, NAME } from './sprites.js';

// One line about each place, in the order of the worlds.
const PLACES = [
  'The power supply hums, the drive rattles. Please insert disk 1 of 14. Number 9 is always the broken one.',
  'Nine pins to the outside world. The mouse lives here, and a modem that somebody forgot to unplug.',
  'Endless paper with holes on both sides. Jammed since last Tuesday.',
  'A deep glass box full of colours. It crackles when you touch it, and it warms the whole room.',
  'A network card, one long cable and a terminator on each end. Pull one off, and the whole office goes quiet.',
  'The modem whistles, its lamps blink, and nobody in the house may use the phone.',
  'Full of letters that must be copied ten times, or something terrible happens to your cursor.',
  'Another free trial came with the mail. The drive tray also holds a cup of coffee.',
  'A white box on the wall. Two channels: surf and phone at the same time, like in a film.',
  'Memory, and the heart of the machine. It glows. Something in there has a temperature.',
];
const placeOf = a => (a - 1) % PLACES.length;
const QUIPS = {   // picked by the seed of the node
  trader: ['"Three games for one sandwich. Blank disks cost extra."', '"One modem, hardly used. It was only shouted at once."', '"Shareware! Pay me if you feel guilty. You look guilty."', '"Mouse balls, freshly cleaned!"', '"Pager for sale. Nobody ever calls, very quiet."'],
  mystery: ['A disk without a label. What could go wrong?', 'A folder named New folder (7).', 'A cable that goes in, but never comes out.', 'The manual says: see other manual.', 'A parcel with a CD: 5000 free hours inside.'],
};
export const quip = node => QUIPS[node.kind]?.[node.seed % QUIPS[node.kind].length] || '';
// Features by their key in FROM: name and picture.
const FEATURE = {
  special: ['Special tiles', headArt], bonus: ['Bonus games', nodeArt.bonus], tools: ['Tools', tools.pick], sector: ['Bad sectors', sector[0]], side: ['Tilted gravity', tiltArt], virus: ['Viruses', tiles[VIRUS]], workshop: ['Workshop', stages.sand],
  lock: ['Locked tiles', attackArt.lock], puzzle: ['Puzzles', swaps], depth: ['Two layers', layers], defrag: ['Defrag', minis.defrag], flip: ['Turning gravity', attackArt.turn], cable: ['Coax cable', tiles[TERM]], hot: ['Burning tiles', attackArt.fire],
  scan: ['Sector scan', minis.scan], mail: ['Chain letters', tiles[MAIL]], chain: ['Daisy Chain', minis.chain], trial: ['Trial CDs', tiles[CD]], popup: ['Ad windows', popup], isdn: ['ISDN channels', rules.isdn], twin: ['Double locks', locked[CHIP][1]], pipe: ['Heat pipe', rules.pipe],
};
const HELPS = ['cable', 'trial', 'isdn', 'pipe'];
// Everything the player meets for the first time in an area: [first level, name, picture].
const news = a => [...(a > SECTOR ? [] : WORLDS[a - 1]?.news || []).map(q => [q.first, NAME[q.t], tiles[q.t]]), ...Object.entries(FEATURE).filter(([k]) => sectorOf(FROM[k]) === a).map(([k, [name, art]]) => [FROM[k], name, art])].sort((p, q) => p[0] - q[0]);
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const pic = (c, more = '') => `<img src="${url(c)}" alt="" ${more}>`;
const nameOf = (node, n) => node.kind === 'bonus' ? { bonus: 'Module drop', puzzle: 'Puzzle' }[bonusKind(n)] || MINI_NAME[bonusKind(n)] : KINDS[node.kind]?.name || { new: 'Something new', boss: 'Boss' }[node.kind];
const bossOf = (seed, a) => build(a * SECTOR, 1, [], [], stepAt(seed, a * SECTOR).nodes[0]).boss;

// game, from main.js: screen(), audio, opts, attacks (names), note(), start(node), menu(), deal(), leave(),
// state(): seed, log, progress p, and settled: is the current level already chosen or running?
export function createAtlas(over, game) {
  let look, page, marked, layout, moved, going;   // look: only looking. page: area on show, 0 for the whole PC. marked: { n, k }. moved: the token has arrived
  const state = game.state, $ = q => over.querySelector(q), all = q => [...over.querySelectorAll(q)];
  const swift = () => calm.matches || game.opts.turbo;

  // ---------- Details ----------
  const seen = first => first < state().p.level || (first === state().p.level && state().settled);
  const tag = (art, text) => { const hidden = art && news(sectorOf(state().p.level)).some(([first, , c]) => c === art && !seen(first)); return `<span ${hidden ? 'class="secret"' : ''}>${art ? pic(art) : ''}${hidden ? 'Something new' : text}</span>`; };
  const newsList = a => { const list = news(a); return list.length ? `<b>New here</b>${list.map(([first, name, art]) => `<span ${seen(first) ? '' : 'class="secret"'}>${pic(art)}${seen(first) ? name : '?'}</span>`).join('')}` : ''; };
  function rewards(node, n, p) {
    if (node.kind === 'boss') return ['Pick 1 of 3 cards', 'all backups', ...(n < 100 ? ['a slot'] : [])];
    if (node.kind === 'bonus') return ['Pick 1 of 3 cards'];
    const r = reward({ ...node, gift: undefined }, n, p);
    const out = [r.cards && `Pick 1 of ${r.cards} cards`, r.sand && `${r.sand} extra sand`, r.charge && 'Charged tools for the next level', r.fix && `1 backup back${p.backups > 2 ? ' (you have all)' : ''}`,
      node.kind === 'trader' && 'A deal for points', node.kind === 'mystery' && 'A surprise', n % 5 === 0 && 'all backups back', !r.points && 'no cooling bonus', n >= FROM.workshop && r.chips < 1 && (r.chips ? 'half the sand' : 'no sand')].filter(Boolean);
    return out.length ? out : ['Points'];
  }
  function facts(node, n, p) {
    const gift = ['Reward', `<span>${rewards(node, n, p).join(', ')}</span>`];
    if (node.kind === 'mystery') return [['Goal', '<span>Unknown</span>'], gift];
    if (node.kind === 'bonus') return [['Rules', '<span>No heat, no crash</span>'], gift];
    const S = build(n, node.seed, p.cards, p.built, node), found = traits(S), list = helps => found.filter(k => HELPS.includes(k) === helps).map(k => tag(FEATURE[k][1], FEATURE[k][0])).join('');
    if (S.boss) return [['Attacks', S.boss.acts.map(a => tag(attackArt[a], game.attacks[a][0])).join('')], ['Weak to', `${tag(tiles[S.boss.weak], NAME[S.boss.weak])}<span>at first, then it changes</span>`], gift];
    const goal = { collect: g => tag(tiles[g.t], `${left(S, g)} ${NAME[g.t]}`), sector: () => tag(sector[0], 'Bad sectors'), virus: () => tag(tiles[VIRUS], 'Viruses'), mail: () => tag(tiles[MAIL], 'Chain letters') };
    const way = S.back ? tag(layers, 'Two layers') : source(S) === 'from above' ? '' : tag(tiltArt, `Tiles ${source(S)}`);
    return [['Goal', S.goals.map(g => goal[g.k](g)).join('')], ['Hazards', `<span>${heatPerMove({ ...S, moves: 2 })}° per move</span>${list(false)}${way}`], ...(list(true) ? [['Helpers', list(true)]] : []), gift];
  }
  function details() {
    const { p, seed, log, settled } = state(), box = $('.info'), { n, k } = marked || {}, open = choices(seed, log, p.level), next = n === p.level && open.includes(k);
    const last = p.level > 1 && stepAt(seed, p.level - 1).nodes[here(p.level - 1)], won = log.findLast(e => 'win' in e);
    const got = look || last?.kind !== 'mystery' ? '' : `The mystery node held ${won.fix ? 'a backup' : won.charge ? 'a tool charge' : last.gift === 'cards' ? 'more cards to pick from' : 'extra sand'}. `;
    if (!marked) {
      box.innerHTML = look ? `<p>${PLACES[placeOf(page)]}</p>` : log.some(e => 'node' in e) ? `<p>${got}Pick your way to level ${p.level}.</p>` : game.note('Here the traces split! Tap a node to see what is inside, then confirm.<br>Look ahead: each way leads to other nodes.');
      box.innerHTML += `<ul class="legend">${['hot', 'cool', 'repair', 'trader', 'mystery'].map(q => `<li>${pic(nodeArt[q])}${KINDS[q].name.replace(' node', '')}</li>`).join('')}</ul>`;
    } else {
      const node = stepAt(seed, n).nodes[k], boss = node.kind === 'boss' && build(n, 1, [], [], node).boss, fresh = news(sectorOf(n)).find(([first]) => first === n);
      const text = boss ? `${boss.name}, ${boss.max} energy.` : node.kind === 'new' ? seen(n) && fresh ? `You met them here first: ${fresh[1]}.` : 'All traces meet here.' : node.kind === 'bonus' ? 'A break. All traces meet here.' : quip(node) || (KINDS[node.kind].text);
      const where = n < p.level ? 'Done.' : n === p.level && settled ? 'You are here.' : next ? '' : !reachable(n).includes(k) ? 'No trace leads there from your way.' : '';
      const intro = n === MAP_FROM && next && !look;
      box.innerHTML = `${intro ? game.note('This is your PC from above. We follow the trace, and a boss waits at the end.') : ''}<h3>${pic(boss ? bossArt(boss.face) : nodeArt[node.kind])}Level ${n}: ${nameOf(node, n)}</h3>
        ${intro ? '' : `<p>${next ? got : ''}${where} ${text}</p>`}<dl>${facts(node, n, p).map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl>`;
    }
    box.scrollTop = 0;
    const go = $('[data-do=ok]');
    if (go) { go.disabled = !next; go.textContent = open.length > 1 ? 'Confirm' : `Start level ${p.level}`; }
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
  function line(g, [x, y], [u, v], colour, wide, edge = '#0f0a16') {   // pixel line with a dark edge
    const n = Math.max(1, Math.max(Math.abs(u - x), Math.abs(v - y)) / 2);
    for (const [c, r] of [[edge, wide + 2], [colour, wide]]) { g.fillStyle = c; for (let k = 0; k <= n; k++) g.fillRect(Math.round((x + (u - x) * k / n - r) / 2), Math.round((y + (v - y) * k / n - r) / 2), r, r); }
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
    const lines = steps[0].nodes.map((_, k) => ({ from: entry(), to: at(first, k), rank: way[first - 1] === k && first < p.level + settled ? 2 : reachable(first).includes(k) && (!marked || marked.n !== first || marked.k === k) ? 1 : 0 }));
    steps.slice(0, -1).forEach(s => s.links.forEach(([a, b]) => {
      const done = way[s.n - 1] === a && way[s.n] === b && s.n + 1 < p.level + settled, from = s.n + 1 === p.level ? here(s.n) === a : reachable(s.n).includes(a) && (s.n > p.level || settled || marked?.n !== p.level || marked.k === a);
      lines.push({ from: at(s.n, a), to: at(s.n + 1, b), rank: done ? 2 : from && reachable(s.n + 1).includes(b) ? 1 : 0 });
    }));
    for (const { from, to, rank } of lines.sort((a, b) => a.rank - b.rank)) line(g, from, to, [look.line, '#d9a24a', '#fff0a3'][rank], rank ? 3 : 2, rank ? undefined : look.floor[0]);
    for (const b of all('.node')) {
      const n = +b.dataset.n, k = +b.dataset.k, [x, y] = at(n, k), done = n < p.level + settled && here(n) === k, next = n === p.level && !settled && reachable(n).includes(k), shut = !done && !next && !reachable(n).includes(k);
      g.globalAlpha = shut ? 0.35 : 1; g.drawImage(sockets[placeOf(page)], Math.round((x - SOCKET_W) / 2), Math.round((y - SOCKET_H) / 2)); g.globalAlpha = 1;
      b.className = `node ${done ? 'done' : next && page === sectorOf(p.level) ? 'open' : shut ? 'shut' : ''}`;
      b.setAttribute('aria-pressed', marked?.n === n && marked.k === k);
      b.style.left = `${x}px`; b.style.top = `${y}px`;
    }
  }
  // The cables between the places: colours of a cable that is reached, its width, and how many run side by side.
  const CABLES = [['#c9bfa2', 5, 1], ['#e0d5ba', 7, 1], ['#9fb0b8', 3, 3], ['#d9a24a', 2, 3], ['#8f7aa8', 7, 1], ['#e6ecee', 3, 1], ['#5bd8e8', 3, 2], ['#c9d3d8', 2, 4], ['#ffb04a', 2, 4]];
  function drawPC(w, room) {
    const now = placeOf(sectorOf(state().p.level)), cols = w > 640 ? 5 : 2, rows = SECTOR / cols, h = Math.max(room, rows * 80 + 36) & ~1, g = ground(w, h, theme(1), 3);
    const spot = i => { const r = Math.floor(i / cols), c = r % 2 ? cols - 1 - i % cols : i % cols; return [Math.round((c + 0.5) * w / cols), Math.round(h - 36 - (r + 0.5) * (h - 36) / rows)]; };
    const foot = [spot(0)[0], h - 4];
    line(g, foot, spot(0), '#8f7aa8', 5); g.drawImage(plug, Math.round(foot[0] / 2) - 12, h / 2 - 24);
    CABLES.forEach(([colour, wide, amount], i) => {
      const [a, b] = [spot(i), spot(i + 1)], flat = a[1] === b[1];
      for (let k = 0; k < amount; k++) { const off = (k - (amount - 1) / 2) * (wide * 2 + 4), shift = ([x, y]) => flat ? [x, y + off] : [x + off, y]; line(g, shift(a), shift(b), i < now ? colour : '#4a3d5e', wide); }
    });
    all('.place').forEach((b, i) => { const [x, y] = spot(i); b.style.left = `${x}px`; b.style.top = `${y}px`; });
    $('.board').scrollTop = spot(now)[1] - room / 2;
  }
  function place() {   // measures the free space and puts everything where it belongs
    const box = $('.board'), w = box.clientWidth, room = box.clientHeight, { p, seed, settled } = state();
    if (!page) return drawPC(w, room);
    const pitch = Math.max(42, Math.min(66, Math.floor((room - 28) / SECTOR)));
    layout = { steps: area(seed, page), w, h: Math.max(room, pitch * SECTOR + 28) & ~1, pitch };
    drawArea();
    all('.num').forEach((b, i) => { b.style.top = `${at(layout.steps[i].n, 0)[1]}px`; });
    const t = $('.token'), n = settled ? p.level : p.level - 1, spot = m => m > 0 && sectorOf(m) === page ? at(m, here(m)) : entry();
    box.scrollTop = (t ? spot(n)[1] : layout.h) - room * 0.7;
    if (!t) return;
    const to = spot(n);
    t.style.left = `${to[0]}px`; t.style.top = `${to[1]}px`;
    if (!moved && !look) hop(t, spot(n - 1), to, 350);
    moved = true;
  }
  const hop = (t, [x, y], [u, v], ms) => swift() ? null : t.animate([{ transform: `translate(${x - u}px, ${y - v}px) translate(-50%, -50%)` }, { transform: 'translate(-50%, -50%)' }], { duration: ms, easing: 'steps(9)' }).finished.catch(() => {});

  // A new part of the PC: the token arrives through the cable. Short, and any tap or key ends it.
  function arrive() {
    const [colour] = CABLES[(placeOf(page) || SECTOR) - 1], box = document.createElement('button');
    box.className = 'arrive'; box.dataset.do = 'none';
    box.innerHTML = `${pic(places[placeOf(page)])}<span class="wire" style="--c:${colour}">${pic(token)}</span><b>${sectorName(page)}</b><span class="news">${newsList(page)}</span>`;
    const end = () => { box.remove(); (marked ? $('[data-do=ok]') : $('.node.open'))?.focus({ preventScroll: true }); };
    box.onclick = e => { e.stopPropagation(); end(); };
    over.append(box); box.focus({ preventScroll: true });
    game.audio.play('sector', theme(page));
    setTimeout(() => { if (box.isConnected) end(); }, game.opts.turbo ? 900 : 2400);
  }

  // ---------- Screens ----------
  const PC = () => {
    const { p, seed } = state(), now = sectorOf(p.level);
    return places.map((art, i) => {
      const a = now - placeOf(now) + i, where = a < now ? 'done' : a === now ? 'open' : 'later';
      return `<button class="place ${where}" data-do="place" data-id="${a}" aria-label="${sectorName(a)}, level ${a * SECTOR - 9} to ${a * SECTOR}, ${{ done: 'finished', open: 'you are here', later: 'still ahead' }[where]}">${pic(art, `width="${PLACE_W * 2}" height="${PLACE_H * 2}"`)}${pic(bossArt(bossOf(seed, a).face), 'class="guard"')}<b>${sectorName(a)}</b></button>`;
    }).join('');
  };
  function tell(a) {   // a place on the overview was tapped
    const { p, seed } = state(), now = sectorOf(p.level), { name } = bossOf(seed, a);
    for (const b of all('.place')) b.setAttribute('aria-pressed', +b.dataset.id === a);
    $('.info').innerHTML = `<h3>${sectorName(a)}</h3><p>${PLACES[placeOf(a)]}</p><p class="news">${newsList(a)}</p><p class="small">Level ${a * SECTOR - 9} to ${a * SECTOR}. ${a < now ? `You beat ${name} here.` : a === now ? `${name} guards the way out.` : 'Something guards the way out.'}</p>`;
    $('.inside').innerHTML = a <= now ? `<button data-do="page" data-id="${a}">Look inside</button>` : '';
  }
  function open(to, only) {
    look = only; page = to; marked = null;
    const { p, seed, log, settled } = state(), now = sectorOf(p.level), mine = page === now, ways = choices(seed, log, p.level), steps = page ? area(seed, page) : [];
    if (mine && (settled || ways.length === 1)) marked = { n: p.level, k: settled ? here(p.level) : ways[0] };
    const node = (s, q, k) => `<button class="node" data-do="mark" data-id="${s.n},${k}" data-n="${s.n}" data-k="${k}" aria-label="Level ${s.n}, ${nameOf(q, s.n)}">${q.kind === 'boss' ? pic(bossArt(build(s.n, 1, [], [], q).boss.face), 'class="face"') : pic(nodeArt[q.kind])}</button>`;
    game.screen(`<div class="top">${page ? pic(places[placeOf(page)]) : ''}<h2>${page ? sectorName(page) : 'Your PC'}</h2>${page ? `<button class="chief" data-do="chief" aria-label="Boss of this area">${pic(bossArt(bossOf(seed, page).face))}</button>` : ''}<button data-do="page" data-id="${page ? 0 : now}">${page ? 'Whole PC' : 'Area'}</button><button data-do="menu">${look ? 'Back' : 'Menu'}</button></div>
      ${page && news(page).length ? `<p class="news">${newsList(page)}</p>` : '<p></p>'}
      <div class="board"><canvas aria-hidden="true"></canvas>${page ? steps.map(s => `<i class="num" aria-hidden="true">${s.n}</i>${s.nodes.map((q, k) => node(s, q, k)).join('')}`).join('') : PC()}${mine ? pic(token, 'class="token"') : ''}</div>
      <div class="side"><div class="info" aria-live="polite"></div><div class="row">${!page ? '<span class="inside"></span>' : ''}${!look && mine && trading(seed, log) ? '<button data-do="deal">Trader</button>' : ''}${look ? '' : mine ? '<button class="go" data-do="ok" disabled>Confirm</button>' : `<button class="go" data-do="page" data-id="${now}">To level ${p.level}</button>`}</div></div>`, {
      menu: () => { moved = false; look ? game.leave() : game.menu(); }, deal: game.deal, ok,
      page: id => { game.audio.play('select'); open(+id, look); }, place: id => { game.audio.play('select'); tell(+id); },
      chief: () => { marked = { n: page * SECTOR, k: 0 }; game.audio.play('select'); $('.board').scrollTop = 0; drawArea(); details(); },   // on small screens the boss can be out of sight
      mark: id => { const [n, k] = id.split(',').map(Number); marked = { n, k }; game.audio.play('select'); drawArea(); details(); },
    }, page ? 'map' : 'map pc');
    const landing = !look && !moved && mine && p.level % SECTOR === 1;
    place();
    page ? details() : tell(now);
    $(!page ? '.place.open' : marked && !look ? '[data-do=ok]' : '.node.open')?.focus({ preventScroll: true });
    if (landing) arrive();
  }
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
  over.addEventListener('keydown', e => {   // arrows go from node to node, up is the way to the boss
    const b = e.target.closest?.('.node'), dir = { ArrowUp: [1, 0], ArrowDown: [-1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[e.key];
    if (!b || !dir) return;
    e.preventDefault();
    const row = all(`.node[data-n="${+b.dataset.n + dir[0]}"]`);
    row[Math.max(0, Math.min(row.length - 1, +b.dataset.k + dir[1]))]?.focus();
  });
  return { open: only => open(sectorOf(state().p.level), !!only) };
}
