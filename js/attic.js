// The attic, a secret place on the map of the whole PC, and the menu of a trainer module. Rules: trainer.js.
import { options, waiting } from './trainer.js';
import { attic } from './mapart.js';
import { url } from './sprites.js';

const DUST = ['Dust, a box of winter clothes and your first computer. It still works.', 'It smells of old manuals. The home computer hums, although nobody turned it on.', 'A joystick without a stick, a stick without a joystick, and your first computer.'];

// game, from main.js: screen(), select(), audio, note(), log(), stock(), take(area)
export function createAttic(game) {
  function open(back) {
    const [a] = waiting(game.log()), { trainers, found } = game.stock();
    game.screen(`<img class="big attic-room" src="${url(attic(a))}" alt="An attic with an old home computer${a ? ' and a small module next to it' : ''}"><h2>The attic</h2>${a || !found ? `<p>${DUST[(a || 0) % DUST.length]}</p>` : ''}
      ${a ? '<p>Next to it lies a small module.</p>' : found ? game.note(`${trainers ? `You have ${trainers} trainer ${trainers === 1 ? 'module' : 'modules'}. Plug one in on the map, before a level starts: it turns on one cheat for that level.` : 'No trainer module left.'} The next boss you beat leaves another one here.`) : '<p>Nothing useful today. Look again after the next boss.</p>'}
      <div class="bar">${a ? '<button class="go" data-do="take">Take the module</button>' : ''}<button ${a ? '' : 'class="go"'} data-do="back">Back</button></div>`,
    { back, take: () => { game.take(a); game.audio.play('card'); open(back); } });
  }
  // One cheat for level n. free: in a replay it costs nothing.
  function menu(n, free, done, back) {
    const { trainers } = game.stock();
    game.audio.play('trainer');
    game.select(`<div class="raster"><h2>Trainer module</h2></div><p>Level ${n}. Pick one cheat.</p>`,
      options(n).map((c, i) => `<button data-do="take" data-id="${c.id}"><b>F${i * 2 + 1}  ${c.name}</b><span>${c.text}</span></button>`).join(''), '<button data-do="back">Cancel</button>', done, back);
    document.getElementById('confirm').closest('.bar').insertAdjacentHTML('beforebegin', `<p class="fine">${free ? 'Free in replays, but no best result.' : `Uses 1 of ${trainers}. No clean win, no cooling bonus.`}</p>`);
  }
  return { open, menu };
}
