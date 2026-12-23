// Time limit for parents: after a while of play the animals get tired and take a nap. Off until a parent sets it.
// One record for all modes, also the level of the day and the puzzle book: { limit, rest, played, seen, from }. Everything else is derived from it.
import { atto, team, url } from './sprites.js';

const KEY = 'pfotentrubel.nap', MIN = 60000;
export const LIMITS = [0, 10, 15, 20, 30], RESTS = [5, 10, 30, 0];   // minutes. limit 0: off, rest 0: until the next morning
export const DUSK = 2 * MIN, EXTRA = 3 * MIN, MORNING = 6;   // evening light before the nap, time to finish a level after the limit, hour of waking up
const IDLE = MIN;   // without a tap for so long nobody plays

export const FRESH = { limit: 0, rest: 10, played: 0, seen: 0, from: 0 };
export function wakesAt(from, rest) {
  if (rest) return from + rest * MIN;
  const d = new Date(from);
  if (d.getHours() >= MORNING) d.setDate(d.getDate() + 1);
  return d.setHours(MORNING, 0, 0, 0);
}
export const asleep = (n, now) => !!n.limit && !!n.from && now < wakesAt(n.from, n.rest);
export const dusk = n => n.limit ? Math.max(0, Math.min(1, (n.played - n.limit * MIN) / DUSK + 1)) : 0;   // 0 day, 1 evening
export const tired = (n, between) => !!n.limit && n.played >= n.limit * MIN + (between ? 0 : EXTRA);   // between: no level is interrupted
// dt milliseconds of play. A break as long as a nap counts as one.
export const spend = (n, now, dt) => ({ ...n, played: (n.seen && now >= wakesAt(n.seen, n.rest) ? 0 : n.played) + dt, seen: now });
export const lieDown = (n, now) => ({ ...n, played: 0, seen: now, from: now });

// busy: tiles are moving, between: nothing would be interrupted now, yawn: one animal on the board yawns.
export function createNap({ audio, busy, between, yawn }) {
  let memory = FRESH, last = Date.now(), touched = last, yawned = 0;   // memory: stands in when the browser does not store anything
  const read = () => { try { return { ...FRESH, ...JSON.parse(localStorage.getItem(KEY)) }; } catch { return memory; } };
  const write = n => { memory = n; try { localStorage.setItem(KEY, JSON.stringify(n)); } catch { /* memory has it */ } };
  const box = document.createElement('section'), light = document.createElement('div');
  box.id = 'nap'; box.hidden = true; light.id = 'dusk';
  document.body.append(light, box);
  const others = () => [...document.body.children].filter(el => el !== box && el !== light);

  function show(look, html, handlers) {
    box.className = look; box.innerHTML = html; box.hidden = false;
    for (const el of others()) el.inert = true;
    box.onclick = e => { const b = e.target.closest('button'); if (b) handlers[b.dataset.do]?.(b.dataset.id); };
    box.onsubmit = e => { e.preventDefault(); handlers.submit(); };
    box.querySelector('input, .go')?.focus({ preventScroll: true });
  }
  function close() { box.hidden = true; for (const el of others()) el.inert = false; }
  const bed = (mood, title, text) => `<i class="moon"></i><h2>${title}</h2><img class="friends" src="${url(team(mood))}" alt="Eine Katze, ein Hund und ein Kaninchen"><p class="bello"><i style="background-image:url(${url(atto)})"></i>${text}</p>`;
  function sleep() {
    show('night', `${bed(1, 'Alle machen ein Nickerchen', read().rest ? 'Wir sind müde. Spiel du doch mal ohne uns weiter!' : 'Wir sind müde. Gute Nacht! Bis morgen!')}<button class="quiet" data-do="parents">Für Eltern</button>`, { parents: () => parents(sleep) });
    moon();
  }
  const moon = () => { const n = read(); box.style.setProperty('--way', Math.min(1, Math.max(0, (Date.now() - n.from) / (wakesAt(n.from, n.rest) - n.from)))); };
  function wake() {
    show('day', `${bed(0, 'Alle sind wieder wach!', 'Wuff! Schön, dass du da bist.')}<button class="go" data-do="go">Weiter</button>`, { go: () => { close(); audio.start(); audio.scene(); audio.play('made'); } });
  }

  // A sum keeps small children out of the settings.
  function parents(back, wrong) {
    const a = 12 + Math.floor(Math.random() * 8), b = 3 + Math.floor(Math.random() * 7);
    show('sheet', `<h2>Für Eltern</h2><p>${wrong ? 'Das stimmt nicht. Neue Aufgabe:' : 'Bitte kurz rechnen:'}</p><form><label for="sum">${a} × ${b} =</label><input id="sum" inputmode="numeric" autocomplete="off" maxlength="4"><button class="go">Prüfen</button></form><button data-do="back">Zurück</button>`,
      { back, submit: () => +box.querySelector('#sum').value === a * b ? setUp(back) : parents(back, true) });
  }
  function setUp(back) {
    const n = read(), row = (id, list, name) => `<div class="row" role="group" aria-label="${name}">${list.map(v => `<button data-do="${id}" data-id="${v}" aria-pressed="${n[id] === v}">${v || (id === 'limit' ? 'Aus' : 'Bis morgen')}</button>`).join('')}</div>`;
    const set = change => { write({ ...n, ...change, played: 0, from: asleep(n, Date.now()) ? n.from : 0 }); setUp(back); };   // counts from now on. A nap that is over must not come back when naps get longer
    show('sheet', `<h2>Zeit für ein Nickerchen</h2><p>Nach der Spielzeit werden die Tiere müde. Das Level darf noch fertig werden, höchstens ${EXTRA / MIN} Minuten lang.</p>
      <h3>Spielzeit in Minuten</h3>${row('limit', LIMITS, 'Spielzeit')}${n.limit ? `<h3>Nickerchen in Minuten</h3>${row('rest', RESTS, 'Nickerchen')}` : ''}
      ${asleep(n, Date.now()) ? '<button data-do="wake">Jetzt aufwecken</button>' : ''}<button class="go" data-do="done">Fertig</button>`,
    { limit: v => set({ limit: +v }), rest: v => set({ rest: +v }), wake: () => { write({ ...read(), from: 0 }); wake(); }, done: () => asleep(read(), Date.now()) ? sleep() : back === sleep ? wake() : back() });
  }

  function tick() {
    const now = Date.now(), dt = Math.max(0, Math.min(2000, now - last)), n = read(), night = asleep(n, now), open = !box.hidden;
    last = now;
    light.style.opacity = night ? 0 : dusk(n) * 0.5;
    if (night) return open ? moon() : sleep();
    if (box.className === 'night' && open) return wake();
    if (open || !n.limit || document.hidden || now - touched > IDLE) return;
    const next = spend(n, now, dt), quiet = !busy();
    if (quiet && tired(next, between())) { write(lieDown(next, now)); audio.scene('musik-traum'); audio.play('spray'); return sleep(); }
    write(next);
    if (quiet && dusk(next) > 0 && now - yawned > 15000) { yawned = now; yawn(); }
  }
  for (const e of ['pointerdown', 'pointermove', 'keydown']) addEventListener(e, () => { touched = Date.now(); }, true);
  setInterval(tick, 1000); tick();
  return { parents: () => parents(close) };
}
