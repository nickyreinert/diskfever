// The duel on the screen: host or join, wait for each other, play, result. Rules: match.js. Line between the two: net.js.
import { connect, newCode, cleanCode } from './net.js';
import { RULES, TIMES, fits, readRules, duelBoard, report, readReport, junkOf, readJunk, suffer, judge, LOCKED, JUNK_CHAIN } from './match.js';
import { W, HOLE, covered } from './engine.js';
import { fresh } from './progress.js';
import { cleanName } from './versus.js';
import { minutes } from './challenge.js';
import { drawCode } from './shot.js';
import { COLOUR } from './sprites.js';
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

// game: what the page keeps, { S, start, stop, play, busy, paint }. form: the choice of the board, shared with free play.
export function createArena({ $, screen, close, opts, storeOpts, num, form, game, leave }) {
  let link = null, code = '', host = false, rival = null, duel = null, inbox = [], waiting = null;   // duel: { rules, until, theirs, mine: set once it is over here, ready: the other side has seen the end, too }. waiting: draws the screen that waits for the other side
  const running = () => !!duel && !duel.mine, name = () => plainText(rival?.name || 'Player 2'), left = () => Math.max(0, Math.ceil((duel.until - Date.now()) / 1000));
  const hello = () => link.send({ k: 'hello', name: cleanName(opts.name || ''), v: VERSION, playing: running() });
  const tell = () => link.send({ k: 'state', ...report(game.S()) });

  function open(to, first) {
    code = to; host = first;
    link = connect(code, first, { peer: () => { hello(); if (running()) tell(); }, data: take, full: () => { hang(); lobby('Two players are in there already.'); } });
  }
  function hang() { link?.hang(); link = rival = duel = null; inbox = []; }
  function take(m) {
    if (m?.k === 'hello') {
      rival = { name: cleanName(m.name || ''), v: m.v };
      if (running() && !m.playing) { duel.theirs = { ...duel.theirs, out: true, done: true }; end(); }   // the other side has loaded the page again
      if (duel?.mine) { duel.ready = true; if (duel.shown && $('over').querySelector('[data-do=again]')) result(); }
      waiting?.();
    } else if (m?.k === 'start' && !host) begin(readRules(m.rules), m.seed >>> 0);
    else if (!duel) return;
    else if (m?.k === 'state') { duel.theirs = readReport(m); if (running()) game.paint(); }
    else if (m?.k === 'junk') { const junk = readJunk(m); if (junk && running()) inbox.push(junk); }
    else if (m?.k === 'done') { duel.theirs = { ...readReport(m), done: true }; end(); }
  }

  // ---------- Before ----------
  function show(...what) { waiting = null; screen(...what); }
  function lobby(problem = '') {   // host or join. With somebody on the line already only the rules are left to pick
    const old = game.rules() || RULES, box = (id, text) => `<label><input type="checkbox" id="${id}-on"${old[id] ? ' checked' : ''}> ${text}</label>`;
    const picked = () => ({ setup: board.picked(), limit: +$('limit').value, heat: $('heat-on').checked, junk: $('junk-on').checked });
    show(`<h2>Duel</h2><p>Two players, the same board. Crash and you lose, otherwise the points count.</p>
      ${link ? '' : `<label class="field">Your name <input id="name" maxlength="12" autocomplete="off" spellcheck="false"></label>
      <div class="field join"><label for="their-code">Their code</label><input id="their-code" autocomplete="off" autocapitalize="characters" spellcheck="false"><button data-do="join">Join</button></div><p id="result" role="status">${problem}</p><h3>Or host one</h3>`}
      ${form.html(old.setup)}<div class="rules"><label>Time <select id="limit">${TIMES.map(t => `<option value="${t}"${t === old.limit ? ' selected' : ''}>${minutes(t)}</option>`).join('')}</select></label>
      ${box('heat', 'Heat')}${box('junk', 'Attacks')}</div><p>Attacks: chains of ${JUNK_CHAIN} or more hit the other board.</p><p id="setup-best" role="status"></p>
      <div class="bar"><button id="setup-new" class="go" data-do="go">${link ? 'Start' : 'Create code'}</button><button data-do="leave">${link ? 'Leave' : 'Main game'}</button></div>`, {
      tile: id => board.tile(id), leave: () => { if (!link) return leave(); hang(); lobby(); },
      join: () => { const to = cleanCode($('their-code').value); if (to) { open(to, false); room(); } else $('result').textContent = 'Type the six characters the other player sees.'; },
      go: () => { game.keepRules(picked()); if (link?.here()) return launch(); if (!link) open(newCode(), true); room(); },
    });
    if (!link) {
      $('name').value = opts.name || '';
      $('name').addEventListener('input', () => { opts.name = cleanName($('name').value); storeOpts(); });
    }
    const check = () => { const problem = fits(picked()); $('setup-best').textContent = problem; $('setup-new').disabled = !!problem; };
    const board = form.wire(old.setup, check);
    $('heat-on').onchange = check;
    board.paint();
  }
  const address = () => `${location.origin}${location.pathname}#duel=${code}`;
  function room() {   // both wait here, the host with the code
    const here = rival && link.here(), other = here && rival.v !== VERSION ? `<p>${name()} plays V${plainText(String(rival.v))}, you play V${VERSION}. Load the page again on both sides.</p>` : '';
    const text = here ? host ? `${name()} is here.` : `Connected with ${name()}. The host starts the duel.` : host ? 'Waiting for the other player.' : `Looking for the host of ${code}.`;
    show(`<h2>Duel</h2>${host && !here ? `<p>Let the other player scan this, or type the code under Game modes, Duel.</p><canvas class="qr" role="img" aria-label="QR code to join"></canvas><p class="code">${code}</p>` : ''}<p role="status">${text}</p>${other}<p id="result" role="status"></p>
      <div class="bar">${host ? here ? `<button class="go" data-do="go"${other ? ' disabled' : ''}>Start</button>` : '<button class="go" data-do="share">Share link</button>' : ''}<button data-do="back">Back</button></div>`, { go: launch, share, back: () => { hang(); lobby(); } });
    if (host && !here) drawCode($('over').querySelector('.qr'), address());
    waiting = room;
  }
  async function share() {
    if (navigator.share) return navigator.share({ url: address() }).catch(() => {});   // the player changed their mind
    try { await navigator.clipboard.writeText(address()); $('result').textContent = 'Link copied.'; } catch { $('result').textContent = address(); }
  }
  function launch() {
    if (!link.here()) return room();
    if (duel && !duel.ready) return result();
    const { seed } = fresh(), rules = readRules(game.rules());
    link.send({ k: 'start', seed, rules });
    begin(rules, seed);
  }

  // ---------- During ----------
  function begin(rules, seed) {
    const S = duelBoard(rules, seed);
    duel = { rules, until: Date.now() + rules.limit * 1000, theirs: report(S), mine: null, lost: 0 }; inbox = []; waiting = null;
    game.start(S, seed);
  }
  function moved(steps) {   // after a move of this player
    if (!running()) return;
    tell();
    const junk = junkOf(steps, duel.rules);
    if (junk) link.send({ k: 'junk', ...junk });
  }
  function drain() { if (running() && inbox.length && !game.busy()) game.play(suffer(game.S(), inbox.shift())).then(() => { if (running()) tell(); drain(); }); }
  function end(out = false) {
    if (!running()) return;
    const mine = report(game.S());
    duel.mine = { ...mine, out: mine.out || out }; duel.lost = 0; inbox = [];
    link.send({ k: 'done', ...duel.mine });
    game.stop(judge(duel.mine, duel.theirs) > 0);
  }
  function tick() {   // once a second
    if (!duel || duel.shown) return;
    if (duel.mine) { if ((duel.theirs.done || ++duel.lost > PATIENCE) && !game.busy()) { hello(); result(); } return; }
    duel.lost = link.here() ? 0 : duel.lost + 1;
    if (!left() || duel.lost > GONE) return end();
    game.paint(); drain();
  }
  const goals = () => {
    if (!duel) return '';
    const { theirs, rules } = duel;
    return `<div><span><b>${minutes(left())}</b><br>Time left</span></div><div class="rival"><img src="${small(theirs)}" alt=""><span><b>${num(theirs.score)}</b><br>${name()}${rules.heat ? ` · ${theirs.heat}°` : ''}${link.here() ? '' : '<br>No connection'}</span></div>`;
  };

  // ---------- After ----------
  function result() {
    const { mine, theirs } = duel, who = judge(mine, theirs), line = (what, k, a = '', b = '') => `<tr><th>${what}</th><td class="${a}">${num(mine[k])}</td><td class="${b}">${num(theirs[k])}</td></tr>`;
    duel.shown = true;
    const why = !theirs.done ? `No answer from ${name()}. This one does not count.` : mine.out && theirs.out ? 'Both PCs are down, the points decide.' : mine.out ? 'Your PC is down.' : theirs.out ? `The PC of ${name()} is down.` : 'Time is up.';
    show(`<h2>${!theirs.done ? 'Connection lost' : who > 0 ? `You pwned ${name()}` : who < 0 ? 'You got pwned' : 'A tie'}</h2><p>${why}</p><table class="versus duel"><tr><td></td><th>You</th><th>${name()}</th></tr>${line('Points', 'score', who > 0 ? 'best' : '', who < 0 ? 'best' : '')}${line('Moves', 'moves')}</table>
        ${host || !link.here() ? '' : '<p>The host starts the next duel.</p>'}<div class="bar">${host ? `<button class="go" data-do="again"${duel.ready || !link.here() ? '' : ' disabled'}>Play again</button><button data-do="setup">Change rules</button>` : ''}<button data-do="back">Leave</button></div>`, { again: launch, setup: () => lobby(), back: () => { hang(); lobby(); } });
  }
  function title() {   // the menu button, and the start of the page
    if (running()) return show('<h2>Duel</h2><p>The clock keeps running.</p><div class="bar"><button class="go" data-do="go">Keep playing</button><button data-do="up">Give up</button></div>', { go: close, up: () => { close(); end(true); } });
    if (duel) return duel.shown && result();   // over, but the last move is still running
    const to = !link && cleanCode(location.hash);
    if (to) { open(to, false); return room(); }
    lobby();
  }
  return { title, tick, goals, moved, drain, end };
}
