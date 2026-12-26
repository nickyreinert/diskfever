// God mode for testing. Tap the version in the menu nine times, or open the game with #god at the end of the address. Uses its own saved game, never the real one: the taps start it as a copy of the real one.
import { FROM, SERVER, WORLD, capacity } from './engine.js';
import { history, FINAL } from './progress.js';
import { STAGES, part } from './workshop.js';
import { FULL } from './ai.js';
import { REWIND_FROM } from './rewind.js';
import { TRAINER_FROM } from './trainer.js';
import { KINDS } from './map.js';

const LABEL = { world: 'The world', dark: 'Power cut', bay: 'Hot swap', rewind: 'Rewind', attic: 'Attic with trainer module', special: 'Special tiles', cards: 'First card', heat: 'Heat', bonus: 'Bonus game', tools: 'Tools', boss: 'First boss', patch: 'Patch cable', tab: 'Esc key', worm: 'Worm', speaker: 'Speaker', joker: 'Wildcard', pause: 'Pause key', mouse: 'Mouse', buffer: 'Frame buffer', monitor: 'Monitor', sector: 'Firewall', side: 'Side gravity', virus: 'Scanners', workshop: 'Workshop', lock: 'Locks', puzzle: 'Puzzle', defrag: 'Defrag', scan: 'Sector scan', chain: 'Daisy Chain', depth: 'Depth', flip: 'Turning gravity', cable: 'SCSI cable', hot: 'Burning tiles', mail: 'Log files', trial: 'Driver CDs', popup: 'Warnings', isdn: 'Duplex', twin: 'Double locks', pipe: 'Vents', quant: 'Quantum computer', finale: 'Final boss' };

// Every way through the workshop, one stage longer each time. The two boards lead to two versions of all later stages.
const WAYS = [0, 1].flatMap(v => STAGES.map((_, i) => STAGES.slice(0, i + 1).map(q => (q[v] || q[0]).id).join())).filter((w, i, all) => all.indexOf(w) === i);
const wayName = w => { const ids = w.split(','); return part(ids.at(-1)).name + (ids.includes('pocket') && ids.at(-1) !== 'pocket' ? ' (with pocket board)' : ''); };

// game: { level(), jump(log), change(fn), win(), crash(), map(), kind(k), end(log) } supplied by main.js
export function createGod(box, game) {
  const wide = matchMedia('(min-aspect-ratio: 1/1)');   // on a phone it is a bar at the bottom, open only when needed
  box.innerHTML = `<details ${wide.matches ? 'open' : ''}><summary>God mode</summary>
    <div class="row"><label for="god-level">Level</label><input id="god-level" type="number" min="1" max="999" inputmode="numeric"><button data-god="go">Go</button><button data-god="prev">-1</button><button data-god="next">+1</button></div>
    <div class="row"><label for="god-from">Jump to</label><select id="god-from"><option value="">Pick a feature</option>${Object.entries({ ...FROM, rewind: REWIND_FROM, attic: TRAINER_FROM, world: WORLD.first }).sort((a, b) => a[1] - b[1]).map(([k, n]) => `<option value="${n}">${n}: ${LABEL[k]}</option>`).join('')}</select></div>
    <div class="row"><label for="god-kind">Node</label><select id="god-kind"><option value="">Pick a kind</option>${Object.entries(KINDS).map(([k, { name }]) => `<option value="${k}">${name}</option>`).join('')}</select><button data-god="map">Map</button></div>
    <div class="row"><label for="god-stage">Workshop</label><select id="god-stage"><option value="">Not explained yet</option>${WAYS.map(w => `<option value="${w}">${wayName(w)}</option>`).join('')}</select></div>
    <div class="row"><label><input id="god-cards" type="checkbox" checked> Typical cards for that level</label><label><input id="god-safe" type="checkbox"> Never crash</label></div>
    <div class="row"><button data-god="win">Win level</button><button data-god="crash">Crash</button><button data-god="again">New board</button><button data-god="energy">Charge all tools</button><button data-god="cool">Heat 0°</button><button data-god="hot">Heat 90°</button><button data-god="end">Closing scene</button><button data-god="office">Closing scene, act two</button><button data-god="world">Closing scene, act three</button><button data-god="leave">End god mode</button></div>
    <p>Separate saved game. Your real game waits where you left it.</p></details>`;
  const $ = id => document.getElementById(id);
  const jump = n => game.jump([...history(Math.max(1, Math.min(999, Math.floor(n) || 1)), $('god-cards').checked, Math.floor(Math.random() * 2 ** 31)), ...$('god-stage').value.split(',').filter(Boolean).map(id => ({ build: id }))]);
  const act = {
    go: () => jump($('god-level').value),
    prev: () => jump(game.level() - 1),
    next: () => jump(game.level() + 1),
    win: game.win,
    crash: game.crash,
    map: game.map,
    end: () => game.end(history(FINAL + 1, $('god-cards').checked, Math.floor(Math.random() * 2 ** 31))),
    office: () => game.end(history(SERVER.last + 1, $('god-cards').checked, Math.floor(Math.random() * 2 ** 31))),
    world: () => game.end(history(WORLD.last + 1, $('god-cards').checked, Math.floor(Math.random() * 2 ** 31))),
    again: () => game.jump(null),
    energy: () => game.change(s => { s.energy = capacity(s); s.code = Math.max(s.code || 0, FULL); s.mind = s.rewound = 0; }),
    cool: () => game.change(s => { s.heat = 0; }),
    hot: () => game.change(s => { s.heat = 90; }),
    leave: () => location.replace('#'),
  };
  const fold = () => { if (!wide.matches) box.querySelector('details').open = false; };
  box.addEventListener('click', e => { const { god } = e.target.closest('[data-god]')?.dataset || {}; if (god) { act[god](); fold(); } });
  box.addEventListener('change', e => { if (e.target.matches('select')) fold(); });
  $('god-level').addEventListener('keydown', e => { if (e.key === 'Enter') act.go(); });
  $('god-from').addEventListener('change', e => { if (e.target.value) jump(e.target.value); e.target.value = ''; });
  $('god-kind').addEventListener('change', e => { if (e.target.value) game.kind(e.target.value); e.target.value = ''; });
  $('god-stage').addEventListener('change', () => jump(Math.max(FROM.workshop, game.level())));   // new board with that stage
  box.hidden = false;
  return { get safe() { return $('god-safe').checked; } };
}
