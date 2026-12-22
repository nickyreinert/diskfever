// God mode for testing. Open the game with #god at the end of the address. Uses its own saved game, never the real one.
import { FROM, MAX_ENERGY, pick } from './engine.js';
import { offers } from './cards.js';
import { derive } from './progress.js';

const LABEL = { special: 'Special tiles', cards: 'First card', heat: 'Heat', bonus: 'Bonus game', tools: 'Tools', boss: 'First boss', sector: 'Bad sectors', side: 'Side gravity', virus: 'Viruses', lock: 'Locks', depth: 'Depth', mixed: 'Mixed directions', flip: 'Turning gravity', hot: 'Burning tiles', twin: 'Double locks' };

// A believable history up to a level: every card pick a player would have had by then, chosen at random.
export function history(level, withCards) {
  const log = [], S = { rng: Math.floor(Math.random() * 2 ** 31) };
  for (let n = 1; n < level; n++) {
    log.push({ win: 100 * n });
    const p = derive(log);
    if (!p.choosing) continue;
    const own = new Set(p.cards);
    const list = withCards ? offers(n, p.cards, S.rng + n).filter(c => own.has(c.id) || own.size < p.slots) : [];
    log.push(list.length ? { card: pick(S, list).id } : { skip: 1 });
  }
  return log;
}

// game: { level(), jump(log), change(fn), win(), crash() } supplied by main.js
export function createGod(box, game) {
  box.innerHTML = `<h2>God mode</h2>
    <div class="row"><label for="god-level">Level</label><input id="god-level" type="number" min="1" max="999" inputmode="numeric"><button data-god="go">Go</button><button data-god="prev">-1</button><button data-god="next">+1</button></div>
    <div class="row"><label for="god-from">Jump to</label><select id="god-from"><option value="">Pick a feature</option>${Object.entries(FROM).map(([k, n]) => `<option value="${n}">${n}: ${LABEL[k]}</option>`).join('')}<option value="100">100: Final boss</option></select></div>
    <div class="row"><label><input id="god-cards" type="checkbox" checked> Typical cards for that level</label><label><input id="god-safe" type="checkbox"> Never crash</label></div>
    <div class="row"><button data-god="win">Win level</button><button data-god="crash">Crash</button><button data-god="again">New board</button><button data-god="energy">Full energy</button><button data-god="cool">Heat 0°</button><button data-god="hot">Heat 90°</button><button data-god="leave">Leave</button></div>
    <p>Separate saved game. Your real game is untouched.</p>`;
  const $ = id => document.getElementById(id);
  const jump = n => game.jump(history(Math.max(1, Math.min(999, Math.floor(n) || 1)), $('god-cards').checked));
  const act = {
    go: () => jump($('god-level').value),
    prev: () => jump(game.level() - 1),
    next: () => jump(game.level() + 1),
    win: game.win,
    crash: game.crash,
    again: () => game.jump(null),
    energy: () => game.change(s => { s.energy = MAX_ENERGY; }),
    cool: () => game.change(s => { s.heat = 0; }),
    hot: () => game.change(s => { s.heat = 90; }),
    leave: () => { location.hash = ''; },
  };
  box.addEventListener('click', e => act[e.target.closest('[data-god]')?.dataset.god]?.());
  $('god-level').addEventListener('keydown', e => { if (e.key === 'Enter') act.go(); });
  $('god-from').addEventListener('change', e => { if (e.target.value) jump(e.target.value); e.target.value = ''; });
  box.hidden = false;
  return { get safe() { return $('god-safe').checked; } };
}
