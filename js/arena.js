// The duel on the screen: host or join, wait for each other, play, result. Rules: match.js, and turns.js for the games in turns. Line between the two: net.js.
import { SERVER, connect, newCode, newId, cleanCode } from './net.js';
import { anyRules } from './surprise.js';
import { MODES, RULES, TIMES, TURNS, fits, readRules, duelBoard, report, readReport, junkOf, readJunk, suffer, judge, LOCKED, JUNK_CHAIN } from './match.js';
import { CARDS, EDITION, start, act, allowed, over, total, winner, played, readGame, aims } from './turns.js';
import { W, HOLE, MOUSE, covered } from './engine.js';
import { fresh } from './progress.js';
import { cleanName } from './versus.js';
import { minutes } from './challenge.js';
import { drawCode } from './shot.js';
import { COLOUR, tiles, sector, attackArt, tools } from './sprites.js';
import { VERSION } from './version.js';

const GONE = 15, PATIENCE = 6;   // seconds: without a line until the duel ends, and to wait for the other result
const plainText = t => t.replace(/[&<>"]/g, c => `&#${c.charCodeAt()};`);   // names come from outside
const DOT = 4;
function small({ grid, popups }) {   // the board of the other side as a little picture
  const c = document.createElement('canvas'), g = c.getContext('2d'), under = popups.flatMap(covered);
  c.width = c.height = W * DOT;
  grid.forEach((t, i) => {
    if (t === HOLE) return;
    g.fillStyle = under.includes(i) ? '#f6f1df' : t === LOCKED ? '#6d6a75' : COLOUR[t] || '#b9c6cc';
    g.fillRect(i % W * DOT, Math.floor(i / W) * DOT, DOT - 1, DOT - 1);
  });
  return c.toDataURL();
}
const CARD_ART = { row: tiles[MOUSE], bomb: tools.solder, lock: attackArt.lock, fort: sector[0] };
const canPush = 'PushManager' in window && 'Notification' in window;

// game: what the page keeps, see main.js. form: the choice of the board, shared with free play.
export function createArena({ $, screen, modePage, help, settings, close, opts, storeOpts, num, form, pic, dice, game, leave }) {
  // duel, a race: { rules, until, theirs, mine: set once it is over here, ready: the other side has seen the end, too }. turns: the game in turns, see turns.js. waiting: draws the screen that waits for the other side
  let link = null, code = '', host = false, rival = null, duel = null, turns = null, inbox = [], waiting = null, endpoint = null, seen = null;   // endpoint: where notifications go. seen: seed of the game whose result was shown
  const side = () => host ? 0 : 1, board = () => turns && game.S()?.table ? game.S() : null;
  const running = () => !!duel && !duel.mine, name = () => plainText(rival?.name || turns?.names[1 - side()] || 'Player 2'), left = () => Math.max(0, Math.ceil((duel.until - Date.now()) / 1000));
  const myName = () => cleanName(opts.name || ''), hello = () => link.send({ k: 'hello', name: myName(), v: VERSION, playing: running() });
  const tell = () => link.send({ k: 'state', ...report(game.S()) }), keep = () => link.room({ room: 'keep', game: turns });
  const mode = () => (game.rules() || RULES).mode;

  function open(to, first, id = newId()) {
    code = to; host = first;
    game.keepTable({ code, id, host });
    link = connect(code, id, () => host && mode() === 'race', {
      peer: () => { hello(); if (running()) tell(); }, data: take, kept: got, full: () => { hang(); lobby('Two players are in there already.'); },
      open: () => { if (endpoint && !running()) link.room({ room: 'sub', endpoint }); if (turns) keep(); },   // a move made without a line gets there now
    });
  }
  function hang() {   // away from the table for good
    link?.room({ room: 'quiet' }); link?.hang(); game.keepTable(null); game.clear();
    link = rival = duel = turns = null; inbox = [];
  }
  function take(m) {
    if (m?.k === 'hello') {
      rival = { name: cleanName(m.name || ''), v: m.v };
      if (running() && !m.playing) { duel.theirs = { ...duel.theirs, out: true, done: true }; end(); }   // the other side has loaded the page again
      if (duel?.mine) { duel.ready = true; if (duel.shown && $('over').querySelector('[data-do=again]')) result(); }
      if (turns && !board()) sitDown(); else waiting?.();
    } else if (m?.k === 'start' && !host) begin(readRules(m.rules), m.seed >>> 0);
    else if (!duel) return;
    else if (m?.k === 'state') { duel.theirs = readReport(m); if (running()) game.paint(); }
    else if (m?.k === 'junk') { const junk = readJunk(m); if (junk && running()) inbox.push(junk); }
    else if (m?.k === 'done') { duel.theirs = { ...readReport(m), done: true }; end(); }
  }

  // ---------- Before ----------
  function show(...what) { waiting = null; screen(...what); }
  function lobby(problem = '') {   // host or join. With somebody on the line already only the rules are left to pick
    const old = { ...RULES, ...game.rules() }, box = (id, text) => `<label><input type="checkbox" id="${id}-on"${old[id] ? ' checked' : ''}> ${text}</label>`;
    const select = (id, list, now) => `<select id="${id}">${list.map(([v, text]) => `<option value="${v}"${v === now ? ' selected' : ''}>${text}</option>`).join('')}</select>`;
    const picked = () => ({ mode: $('mode').value, setup: shape.picked(), limit: +$('limit').value, heat: $('heat-on').checked, junk: $('junk-on').checked, turns: +$('turns').value, cards: $('cards-on').checked });
    waiting = null;
    modePage('Duel', `
      ${link ? '' : `<label class="field">Your name <input id="name" maxlength="12" autocomplete="off" spellcheck="false"></label>
      <div class="field join"><label for="their-code">Their code</label><input id="their-code" autocomplete="off" autocapitalize="characters" spellcheck="false"><button data-do="join">Join</button></div><p id="result" role="status">${problem}</p><h3>Or host one</h3>`}
      <div class="field"><label for="mode">Game</label>${select('mode', Object.entries(MODES), old.mode)}</div><p id="about-mode"></p>
      ${form.html(old.setup)}<div class="field" id="race-rules"><label for="limit">Time</label><div class="rules">${select('limit', TIMES.map(t => [t, minutes(t)]), old.limit)}${box('heat', 'Heat')}${box('junk', 'Attacks')}</div></div>
      <div class="field" id="turn-rules"><label for="turns">Turns each</label><div class="rules">${select('turns', TURNS.map(t => [t, t]), old.turns)}${box('cards', 'Actions')}</div></div><p id="setup-best" role="status"></p>
      `, `<button id="setup-new" class="go" data-do="go">${link ? 'Start' : 'Create code'}</button>`, {
      tile: id => shape.tile(id), surprise, help: () => { game.keepRules(picked()); help(); }, settings: () => { game.keepRules(picked()); settings(); }, back: () => { if (!link) return leave(); hang(); lobby(); },
      join: () => { const to = cleanCode($('their-code').value); if (to) { open(to, false); room(); } else $('result').textContent = 'Type the six characters the other player sees.'; },
      go: () => { game.keepRules(picked()); if (link) return launch(); open(newCode(), true); if (mode() !== 'race') deal(); room(); },
    }, { more: dice() });
    if (!link) {
      $('name').value = opts.name || '';
      $('name').addEventListener('input', () => { opts.name = cleanName($('name').value); storeOpts(); });
    }
    const check = () => {
      const now = picked(), problem = fits(now), race = now.mode === 'race';
      $('about-mode').textContent = { race: `A board each, against the clock. ${now.heat ? 'A crash loses. ' : ''}${now.junk ? `Chains of ${JUNK_CHAIN} or more hit the other board.` : ''}`, points: 'One board for both. The points count.', fields: 'One board for both. What you clear is yours. Clear it again and it holds one hit.' }[now.mode];
      $('race-rules').hidden = !race; $('turn-rules').hidden = race;
      $('setup-best').textContent = problem; $('setup-new').disabled = !!problem;
    };
    function surprise() {   // only fills in the page: the other player is not here yet
      const now = anyRules();
      for (const id of ['mode', 'limit', 'turns']) { $(id).value = now[id]; $(id).dispatchEvent(new Event('change')); }
      for (const id of ['heat', 'junk', 'cards']) $(`${id}-on`).checked = now[id];
      shape.fill(now.setup);
    }
    const shape = form.wire(old.setup, check);
    for (const id of ['mode', 'heat-on', 'junk-on']) $(id).onchange = check;
    shape.paint();
  }
  const address = () => `${location.origin}${location.pathname}#duel=${code}`;
  const cancel = () => { hang(); lobby(); };
  function room() {   // both wait here, the host with the code. Back leaves the table open as long as nobody else is there
    const race = !turns, here = rival && link.here(), other = here && race && rival.v !== VERSION ? `<p>${name()} plays V${plainText(String(rival.v))}, you play V${VERSION}. Load the page again on both sides.</p>` : '';
    const text = here ? host ? `${name()} is here.` : `Connected with ${name()}. The host starts the duel.` : host ? `Waiting for the other player.${race ? '' : ' They have the first turn.'}` : `Looking for the host of ${code}.`;
    show(`<h2>Duel</h2>${host && !here ? `<p>Let the other player scan this, or type the code under Game modes, Duel.</p><canvas class="qr" role="img" aria-label="QR code to join"></canvas><p class="code">${code}</p>` : ''}<p role="status">${text}</p>${other}${here ? '' : bell()}<p id="result" role="status"></p>
      <div class="bar"><button data-do="back">Back</button>${here ? '' : '<button data-do="cancel">Cancel duel</button>'}${host ? here ? `<button class="go" data-do="go"${other ? ' disabled' : ''}>Start</button>` : '<button class="go" data-do="share">Copy link</button>' : ''}</div>`, { go: launch, share, notify, cancel, back: here ? cancel : leave });
    if (host && !here) drawCode($('over').querySelector('.qr'), address());
    waiting = room;
  }
  async function share() {   // only copies: Chrome on Android opened its share menu again after every change in the lists of the next lobby
    try { await navigator.clipboard.writeText(address()); $('result').textContent = 'Link copied.'; } catch { $('result').textContent = address(); }
  }
  function launch() {
    if (mode() !== 'race') { deal(); return sitDown(); }
    if (!link.here()) { turns = null; game.clear(); link.room({ room: 'clear' }); return room(); }
    if (duel && !duel.ready) return result();
    const { seed } = fresh(), rules = readRules(game.rules());
    link.send({ k: 'start', seed, rules });
    begin(rules, seed);
  }

  // ---------- Notifications ----------
  const bell = () => !canPush ? '<p>Install the app to get a notification.</p>' : endpoint ? '<p>You can close the app. A notification calls you.</p>' : Notification.permission === 'denied' ? '<p>Notifications are blocked in the browser settings.</p>' : '<button data-do="notify">Notify me</button>';
  const subscription = async () => (await navigator.serviceWorker?.getRegistration())?.pushManager?.getSubscription();
  async function notify() {
    const again = waiting || title;
    try {
      if (await Notification.requestPermission() !== 'granted') return again();
      const { pushManager } = await navigator.serviceWorker.ready;
      const applicationServerKey = await (await fetch(`${SERVER.replace('ws', 'http')}/key`)).text();
      ({ endpoint } = await pushManager.getSubscription() || await pushManager.subscribe({ userVisibleOnly: true, applicationServerKey }));
      link?.room({ room: 'sub', endpoint });
      again();
    } catch { $('result').textContent = 'That did not work. Try again later.'; }
  }
  document.addEventListener('visibilitychange', () => { if (!link || running()) return; document.hidden ? link.sleep() : link.wake(); });

  // ---------- A race ----------
  function begin(rules, seed) {
    const S = duelBoard(rules, seed);
    link.room({ room: 'quiet' }); link.room({ room: 'clear' }); game.keepTable(null);   // nobody has to be called any more
    turns = null; duel = { rules, until: Date.now() + rules.limit * 1000, theirs: report(S), mine: null, lost: 0 }; inbox = []; waiting = null;
    game.start(S, seed);
  }
  function moved(steps) {   // after a move of this player
    if (turns) return keep();
    if (!running()) return;
    tell();
    const junk = junkOf(steps, duel.rules);
    if (junk) link.send({ k: 'junk', ...junk });
  }
  function drain() {   // what came from the other side while a move was running
    if (game.busy()) return;
    if (turns) return follow();
    if (running() && inbox.length) game.play(suffer(game.S(), inbox.shift())).then(() => { if (running()) tell(); drain(); });
  }
  function end(out = false) {
    if (!running()) return;
    const mine = report(game.S());
    duel.mine = { ...mine, out: mine.out || out }; duel.lost = 0; inbox = [];
    link.send({ k: 'done', ...duel.mine });
    game.stop(judge(duel.mine, duel.theirs) > 0);
  }
  function tick() {   // once a second
    if (turns) { drain(); if (board() && over(board()) && !game.busy() && seen !== turns.seed) score(); return; }
    if (!duel || duel.shown) return;
    if (duel.mine) { if ((duel.theirs.done || ++duel.lost > PATIENCE) && !game.busy()) { hello(); result(); } return; }
    duel.lost = link.here() ? 0 : duel.lost + 1;
    if (!left() || duel.lost > GONE) return end();
    game.paint(); drain();
  }
  function result() {
    const { mine, theirs } = duel, who = judge(mine, theirs), line = (what, k, a = '', b = '') => `<tr><th>${what}</th><td class="${a}">${num(mine[k])}</td><td class="${b}">${num(theirs[k])}</td></tr>`;
    duel.shown = true;
    const why = !theirs.done ? `No answer from ${name()}. This one does not count.` : mine.out && theirs.out ? 'Both PCs are down, the points decide.' : mine.out ? 'Your PC is down.' : theirs.out ? `The PC of ${name()} is down.` : 'Time is up.';
    show(`<h2>${!theirs.done ? 'Connection lost' : who > 0 ? `You pwned ${name()}` : who < 0 ? 'You got pwned' : 'A tie'}</h2><p>${why}</p><table class="versus duel"><tr><td></td><th>You</th><th>${name()}</th></tr>${line('Points', 'score', who > 0 ? 'best' : '', who < 0 ? 'best' : '')}${line('Moves', 'moves')}</table>
      ${host || !link.here() ? '' : '<p>The host starts the next duel.</p>'}<div class="bar"><button data-do="back">Back</button>${host ? `<button data-do="setup">Change rules</button><button class="go" data-do="again"${duel.ready || !link.here() ? '' : ' disabled'}>Play again</button>` : ''}</div>`, { again: launch, setup: () => lobby(), back: cancel });
  }

  // ---------- In turns ----------
  function deal() {   // a new game. The guest begins the first one, then they take it in turns
    duel = null;
    turns = { edition: EDITION, rules: readRules(game.rules()), seed: fresh().seed, first: turns ? 1 - turns.first : 1, names: [myName(), turns?.names[1] || ''], acts: [] };
    game.clear(); keep();
  }
  function got(raw) {   // the game as the room has it
    const now = readGame(raw);
    if (!now) return broken('This duel was started with an older version.');
    const mine = turns?.seed === now.seed ? turns.acts : null, along = mine?.every((a, n) => n >= now.acts.length || String(a) === String(now.acts[n]));
    if (along && now.acts.length <= mine.length) return;
    const same = along && board();   // not if both did something at the same moment: then the room is right
    turns = now; duel = null;
    if (same) drain(); else { game.clear(); sitDown(); }
  }
  function sitDown() {
    if (host && !turns.acts.length && !rival && !turns.names[1]) return room();   // nobody to play with yet
    let S = start(turns);
    const { acts } = turns;
    for (const [n, what] of acts.entries()) {
      if (!allowed(S, what)) return broken();
      if (n === acts.length - 1 && S.table.side !== side()) break;   // the last move of the other player is played out on the screen
      ({ S } = act(S, what));
    }
    waiting = null;
    game.start(S, turns.seed, side());
  }
  function broken(why = 'The two boards do not match any more.') { show(`<h2>Duel</h2><p>${why}</p><div class="bar"><button data-do="back">Back</button></div>`, { back: () => { link.room({ room: 'clear' }); hang(); lobby(); } }); }
  function follow() {   // plays the next act this board has not seen
    const S = board(), what = S && turns.acts[played(S)];
    if (!what) return;
    if (!allowed(S, what)) return broken();
    game.play(act(S, what)).then(drain);
  }
  function make(from, what) {   // an act of this player
    turns = { ...turns, names: turns.names.map((n, k) => k === side() ? myName() : n), acts: [...turns.acts, what] };
    return act(from, what);
  }
  const mayMove = S => !S.table || (S.table.side === side() && !over(S) && played(S) === turns?.acts.length);
  function score() {
    const S = board(), who = winner(S), { quit } = S.table, line = [side(), 1 - side()].map(k => `<td class="${who === k ? 'best' : ''}">${num(total(S, k))}</td>`).join('');
    seen = turns.seed;
    show(`<h2>${who === undefined ? 'A tie' : who === side() ? `You pwned ${name()}` : 'You got pwned'}</h2><p>${quit === undefined ? 'All turns are played.' : quit === side() ? 'You gave up.' : `${name()} gave up.`}</p><table class="versus duel"><tr><td></td><th>You</th><th>${name()}</th></tr><tr><th>${S.table.fields ? 'Fields' : 'Points'}</th>${line}</tr></table>
      ${host ? '' : `<p>The host starts the next duel.</p>${bell()}`}<p id="result" role="status"></p><div class="bar"><button data-do="back">Back</button>${host ? '<button data-do="setup">Change rules</button><button class="go" data-do="again">Play again</button>' : ''}</div>`, { again: launch, setup: () => lobby(), notify, back: cancel });
  }
  const tip = S => over(S) ? '' : S.table.side === side() ? 'Your turn. Swap two tiles' + (S.table.hands?.[side()].length ? ', or play an action.' : '.') : `${name()} is thinking. You can close the app${endpoint ? ', a notification calls you' : ' and come back later'}.`;
  const hand = S => S.table.hands ? S.table.hands[side()].map(id => `<button data-tool="${id}" title="${CARDS[id].text}" aria-pressed="${game.armed() === id}" ${mayMove(S) && S.grid.some((_, i) => aims(S, id, i)) ? '' : 'disabled'}>${pic(CARD_ART[id])}<b>${CARDS[id].name}</b></button>`).join('') : '';

  const goals = () => {
    const S = board();
    if (S) {
      const { table } = S, box = (k, who) => `<div class="side ${k === side() ? 'mine' : 'theirs'} ${table.side === k && !over(S) ? 'on' : ''}"><span><b>${num(total(S, k))}</b><br>${who}</span></div>`;
      return `${box(side(), 'You')}<div><span><b>${Math.ceil((table.last - table.n) / 2)}</b><br>Turns left</span></div>${box(1 - side(), name())}`;
    }
    if (!duel) return '';
    const { theirs, rules } = duel;
    return `<div><span><b>${minutes(left())}</b><br>Time left</span></div><div class="rival"><img src="${small(theirs)}" alt=""><span><b>${num(theirs.score)}</b><br>${name()}${rules.heat ? ` · ${theirs.heat}°` : ''}${link.here() ? '' : '<br>No connection'}</span></div>`;
  };

  // ---------- The menu button, and the start of the page ----------
  function title() {
    if (running()) return modePage('Duel', '<p>The clock keeps running.</p>', '<button class="go" data-do="go">Continue</button>', { go: close, back: close, up: () => { close(); end(true); } }, { more: '<button data-do="up">Give up</button>' });
    if (duel) return duel.shown && result();   // over, but the last move is still running
    if (board()) {
      if (over(board())) return score();
      return modePage('Duel', `<p>${MODES[turns.rules.mode]}, against ${name()}. The game stays for two weeks after the last turn.</p>${bell()}<p id="result" role="status"></p>`, '<button class="go" data-do="go">Continue</button>', { go: close, notify, up: () => { close(); game.run(['quit', side()]); } }, { more: '<button data-do="up">Give up</button>' });
    }
    const to = cleanCode(location.hash), table = game.table();
    if (!link && (to || table)) {
      const back = table && (!to || to === table.code);
      subscription().catch(() => {}).then(sub => {
        endpoint = sub?.endpoint || null;
        if (back) open(table.code, table.host, table.id); else open(to, false);
        room();
      });
      return show('<h2>Duel</h2><p>Dialing in.</p>', {});
    }
    if (!link) subscription().then(sub => { endpoint = sub?.endpoint || null; }).catch(() => {});
    lobby();
  }
  return { title, tick, goals, moved, drain, end, make, mayMove, tip, hand, total: S => total(S, side()) };
}
