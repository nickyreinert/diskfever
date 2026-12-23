// The attic, a secret place on the map of the whole PC, and the menu of a trainer module. Rules: trainer.js.
import { options, waiting } from './trainer.js';
import { attic } from './mapart.js';
import { url } from './sprites.js';

const DUST = ['Hier ist es warm und weich. Es riecht nach Moos.', 'Ein alter Baum mit einer kleinen Höhle.', 'Psst! In der Höhle glitzert etwas.'];

// game, from main.js: screen(), select(), audio, note(), log(), stock(), take(area)
export function createAttic(game) {
  function open(back) {
    const [a] = waiting(game.log()), { trainers, found } = game.stock();
    game.screen(`<img class="big attic-room" src="${url(attic(a))}" alt="Eine Baumhöhle${a ? ' mit einem bunten Stein' : ''}"><h2>Die Baumhöhle</h2>${a || !found ? `<p>${DUST[(a || 0) % DUST.length]}</p>` : ''}
      ${a ? '<p>Da liegt ein Wunschstein!</p>' : found ? game.note(`${trainers ? `Du hast ${trainers === 1 ? 'einen Wunschstein' : `${trainers} Wunschsteine`}. Tippe auf der Karte darauf. Dann hast du einen Wunsch frei.` : 'Du hast keinen Wunschstein mehr.'} Nach dem nächsten Frechdachs liegt hier ein neuer.`) : '<p>Heute ist die Höhle leer. Komm nach dem nächsten Frechdachs wieder.</p>'}
      <div class="bar">${a ? '<button class="go" data-do="take">Stein nehmen</button>' : ''}<button ${a ? '' : 'class="go"'} data-do="back">Zurück</button></div>`,
    { back, take: () => { game.take(a); game.audio.play('card'); open(back); } });
  }
  // One cheat for level n. free: in a replay it costs nothing.
  function menu(n, free, done, back) {
    const { trainers } = game.stock();
    game.audio.play('trainer');
    game.select(`<div class="raster"><h2>Wunschstein</h2></div><p>Level ${n}. Was wünschst du dir?</p>`,
      options(n).map(c => `<button data-do="take" data-id="${c.id}"><b>${c.name}</b><span>${c.text}</span></button>`).join(''), '<button data-do="back">Zurück</button>', done, back);
    document.getElementById('confirm').closest('.bar').insertAdjacentHTML('beforebegin', `<p class="fine">${free ? 'Beim Üben kostet er nichts.' : `Du hast ${trainers}. Einer wird benutzt.`}</p>`);
  }
  return { open, menu };
}
