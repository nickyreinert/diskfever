// Bello, the helper: a small dog with a red scarf. In the code he is called atto, like the helper on main. Explains each feature in the level where it unlocks.
import { NEW, MOUSE, MONITOR, MODEM, RAM, PRINTER, LASER, PAGER, TEE, STAMP, PRINTS, FROM, FAN, BAT, VIRUS, MAGNET, TERM, MAIL, CD, LINK_COOL, LINK_HEAT, COPY, MAIL_COOL, TRIAL, POPUP, CHANNEL, BUNDLE_COOL, PIPE, PIPE_COOL, FINALE, blocked, phase, TOOLS, STAGGER, SLOW, FLIP, cableCells, moves, canUse, undo, solveMove } from './engine.js';
import { strong } from './workshop.js';
import { REWIND_FROM } from './rewind.js';
import { source, isBonus, bonusKind } from './levels.js';
import { MINIS } from './minis.js';
import { cells as diskCells } from './defrag.js';
import { solve as provable } from './scan.js';
import { moves as fitting } from './chain.js';
import { solve } from './puzzle.js';
import { bookTour } from './book.js';
import { NAME } from './sprites.js';

const cells = (S, test) => S.grid.flatMap((c, i) => test(c, i) ? [i] : []);
const kind = t => S => cells(S, c => c.t === t);
const special = S => cells(S, c => c.s || c.t === MAGNET);

// One step: text, plus what to point at (point = page element, look = board tiles).
const TOUR = {
  1: [
    { text: 'Wuff! Ich bin Bello. Heute ist Tierfest!' },
    { text: 'Diese Tiere wollen mit. Sammle sie ein!', point: 'goals' },
    { text: 'Tausche diese zwei. Dann sind es drei Gleiche!', look: S => moves(S)[0] },
  ],
  2: [{ text: 'Super! Manchmal purzeln noch mehr zusammen. Das ist eine Kette.' }],
  [FROM.heat]: [
    { text: 'Oh, hier ist viel Trubel! Jeder Zug macht mehr.', point: 'heat' },
    { text: 'Bei 100 brauchen alle eine Pause.', point: 'heat' },
    { text: 'Kissen machen alle ruhig. Sammle sie!', look: kind(FAN) },
    { text: 'Hier sind deine Sticker. Bald bekommst du mehr.', point: 'slots' },
  ],
  [FROM.special]: [
    { text: 'Das ist ein Flitzer. Er rennt durch die ganze Reihe!', look: special },
    { text: 'Tausche ihn mit einem Nachbarn. Dann rennt er los!', look: special },
    { text: 'Vier Gleiche in einer Reihe machen einen Flitzer.' },
    { text: 'Fünf Gleiche sind noch besser. Probier es aus!' },
  ],
  [FROM.bonus]: [
    { text: 'Pausenspiel! Hier gibt es keinen Trubel.', point: 'tools' },
    { text: 'Schiebe links oder rechts. Lass los, dann purzeln drei.', point: 'tools' },
    { text: 'Drei Gleiche müssen sich nur berühren.' },
    { text: 'Räume viele weg. Dann bekommst du einen Sticker!', point: 'goals' },
  ],
  [FROM.tools]: [
    { text: 'Mmh, Knochen! Sammle sie für deine Helfer.', look: kind(BAT) },
    { text: 'Hier sind die Helfer. Die Zahl sagt, was sie kosten.', point: 'tools' },
    { text: 'Zu viel Trubel? Dann nimm das Schlaflied.', point: 'tools' },
  ],
  [FROM.boss]: [
    { text: 'Oh, ein Frechdachs! Er hat schlechte Laune.', point: 'goals' },
    { text: 'Muntere ihn auf! Jedes Tier hilft dabei.', point: 'goals' },
    { text: 'Diese hier mag er am liebsten. Sie zählen dreifach!', look: S => kind(S.boss?.weak)(S) },
    { text: 'Er spielt dir Streiche. Hier siehst du, wann.', point: 'goals' },
  ],
  [FROM.sector]: [{ text: 'Pfützen! Mach darauf eine Dreierreihe. Dann sind sie trocken.', look: S => cells(S, (c, i) => S.floor[i]) }],
  [FROM.side]: [{ text: 'Hui, der Wind! Jetzt kommen alle von links.' }],
  [FROM.virus]: [
    { text: 'Kletten! Mach daneben eine Dreierreihe. Dann fallen sie ab.', look: kind(VIRUS) },
    { text: `Alle ${SLOW} Züge klebt eine neue. Hier kommt sie hin.`, look: S => cells(S, c => c.id === S.target) },
  ],
  [FROM.lock]: [{ text: 'Diese Tiere sitzen im Korb. Eine Dreierreihe macht ihn auf.', look: S => cells(S, c => c.lock) }],
  [FROM.puzzle]: [
    { text: 'Ein Rätsel! Räume alle Felder leer.', point: 'goals' },
    { text: 'Du hast nur wenige Züge. Überlege gut!', point: 'goals' },
    { text: 'Du darfst immer zurück. Und ich helfe dir!', point: 'tools' },
  ],
  [FROM.puzzle + 1]: [{ text: 'Magst du Rätsel? Im Menü ist ein ganzes Buch!', point: 'menu' }],
  [FROM.depth]: [
    { text: 'Verstecken! Hinter jedem Tier wartet schon das nächste.' },
    { text: 'Ab jetzt kommen Tiere von allen Seiten.' },
  ],
  [FROM.defrag]: [
    { text: 'Oje, Dackelsalat! Kopf, Bauch und Po sind vertauscht.', look: S => diskCells(S.mini).flatMap((c, i) => c?.f === 0 ? [i] : []) },
    { text: 'Schiebe die Stücke auf leere Felder. Achte auf die Zahlen: 1, 2, 3.', point: 'goals' },
    { text: 'Du darfst immer zurück. Und ich helfe dir!', point: 'tools' },
  ],
  [FROM.flip]: [{ text: `Hier dreht sich der Wind. Das passiert alle ${FLIP} Züge.`, point: 'msg' }],
  [FROM.cable]: [
    { text: 'Eine Leine! Hier werden alle ruhiger.', look: cableCells },
    { text: 'Aber beide Pfosten müssen stehen. Pass gut auf sie auf!', look: kind(TERM) },
  ],
  [FROM.scan]: [
    { text: 'Psst! Hier schlafen Maulwürfe. Weck sie nicht!', point: 'goals' },
    { text: 'Tippe auf einen Hügel. Die Zahl zählt die Maulwürfe ringsum.' },
    { text: 'Hier schläft einer? Dann stelle eine Fahne hin.', point: 'tools' },
  ],
  [FROM.hot]: [{ text: 'Ameisen! Sie kitzeln und machen Trubel. Räume sie weg.', look: S => cells(S, c => c.hot) }],
  [FROM.chain]: [
    { text: 'Jetzt spielen wir Karten! Lege alle Karten an.', point: 'goals' },
    { text: 'Gleiches Bild oder Nachbarzahl: Dann passt die Karte.', look: S => fitting(S.mini) },
    { text: 'Nichts passt? Nimm eine Karte vom Stapel.' },
  ],
  [FROM.twin]: [{ text: 'Zwei Schleifen! Hier brauchst du zwei Dreierreihen.', look: S => cells(S, c => c.lock > 1) }],
  [FROM.mail]: [
    { text: 'Küken! Sie wollen ins Nest am Rand.', look: kind(MAIL) },
    { text: 'Räume den Weg unter ihnen frei. Im Nest sind sie ruhig.' },
    { text: `Alle ${COPY} Züge ruft ein Küken ein neues.` },
  ],
  [FROM.trial]: [
    { text: 'Windräder! Tausche eins, dann dreht es sich.', look: kind(CD) },
    { text: `Dann macht jede Dreierreihe einen Flitzer. ${TRIAL} Züge lang!` },
  ],
  [FROM.popup]: [
    { text: 'Regen! Unter der Wolke will keiner tauschen.', look: S => cells(S, (c, i) => blocked(S, i)) },
    { text: 'Mach daneben eine Dreierreihe. Dann zieht sie weg.' },
  ],
  [FROM.isdn]: [
    { text: 'Eine Wippe! Links und rechts müssen alle mitmachen.' },
    { text: `Räume ${CHANNEL} links und ${CHANNEL} rechts in einem Zug. Das macht ruhig!` },
  ],
  [FROM.pipe]: [
    { text: 'Ein Kaninchenbau! Räume jedes Feld auf dem Gang.', look: S => S.pipe?.cells || [] },
    { text: 'Ist der Gang offen? Dann ruhen sich alle aus!' },
  ],
  [FROM.finale]: [
    { text: 'Da ist das Fest! Aber wer macht so viel Krach?', point: 'goals' },
    { text: 'Das ist Rabatz! Er denkt, er darf nicht mitfeiern.', point: 'goals' },
    { text: 'Zeig ihm: Alle sind eingeladen! Bring die Küken ins Nest.' },
  ],
  101: [{ text: 'Das Fest war schön! Und jetzt? Noch ein Spaziergang!' }],
};
// What Atto says about each later tile the first time the player meets it. The same words are in the rules.
export const TILE = {
  [MOUSE]: 'Hüpfkaninchen! Drei davon schenken dir einen freien Hüpfer. Dann darfst du zwei Nachbarn einfach tauschen.',
  [MONITOR]: 'Schlafmützen! Drei machen einen wach. Mit ihm in der Reihe wirbeln alle ringsum los.',
  [MODEM]: 'Miaukatzen rufen quer über die Wiese. Gegenüber laufen auch alle los.',
  [RAM]: 'Bauhunde! Danach zählt dein nächster Zug doppelt.',
  [PRINTER]: `Kaninchen im Topf! Sie buddeln ${PRINTS} Felder um.`,
  [LASER]: 'Näpfe füllen sich, wenn daneben etwas losläuft. Volle Näpfe geben viele Knochen.',
  [PAGER]: 'Lauschkaninchen! Danach macht dein nächster Zug keinen Trubel.',
  [STAMP]: 'Putzkatzen! Drei davon räumen etwas Störendes weg.',
  [TEE]: 'Bälle passen in jede Reihe! Mit dem Ball spielen alle.',
};
// New tiles on this board that were not explained yet: at most two at once, the latest first, and none next to another new thing.
// Tools that join late, explained once.
export const HELPER = {
  rewind: { text: 'Ein Krebs! Er läuft drei Züge zurück. Einmal pro Level.', point: 'tools' },
  mind: { text: 'Der Festplatz ist offen! Sammle Holz. Dann tippe ihn an.', point: 'tools' },
};
export const strangers = (S, met) => tour(S).length ? [] : Object.values(NEW).reverse().filter(t => !met.includes(t) && S.grid.some(c => c?.t === t)).slice(0, 2);
export const meet = t => ({ text: TILE[t], look: kind(t) });
const kindOf = S => S.mini?.k || (S.puzzle ? 'puzzle' : 'bonus');
// The last boss changes in the middle of the level.
const PARTS = [[], [
  { text: 'Er lacht schon ein bisschen! Jetzt macht er Regen.', look: S => cells(S, (c, i) => c.t === CD || blocked(S, i)) },
], [
  { text: 'Gleich lacht er richtig! Öffne den Kaninchenbau.', look: S => S.pipe.cells },
]];
export const partTour = S => PARTS[phase(S)];
export const tour = S => S.puzzle?.n ? bookTour(S) : isBonus(S.level) && kindOf(S) !== bonusKind(S.level) ? [] : (TOUR[S.level] || []).map(q => ({ ...q, text: q.text.call ? q.text(S) : q.text }));   // older saves can hold another bonus game than this level has now

// Shown once, in the first level from FROM.workshop on. Players who were already further get it too.
export const WORKSHOP = [
  { text: 'Überraschung! Aus deinem Holz habe ich eine Hütte gebaut.' },
  { text: 'Sammle weiter Holz. Dann bauen wir einen Hundehof!' },
  { text: 'Jedes Haus hilft dir. Schau ins Menü!', point: 'menu' },
];

// A hint for the current board.
// step: puzzles have levels of help: 1 where to start, 2 the next swap. more: [label, what the next button does].
export function advice(S, step = 1) {
  if (S.mini) return miniAdvice(S.mini);
  if (S.puzzle) {
    const ways = s => solve(s.grid, s.puzzle.left, s.dir), m = ways(S);
    if (m && step === 1) {
      const { gone, blasts } = solveMove(S, ...m).steps.find(q => q.k === 'clear');
      return { text: `Du schaffst das! ${S.puzzle.prev ? 'Mach weiter' : 'Fang an'} mit: ${blasts.length ? 'Flitzer' : NAME[gone.find(q => q.t !== 'lock').t]}.`, point: 'goals', more: ['Zeig es mir', 'swap'] };
    }
    if (m) return { more: S.puzzle.n ? ['Mach du es', 'play'] : null, text: 'Tausche diese zwei.', look: () => m };
    let back = 1;
    for (let s = undo(S); !ways(s); s = undo(s)) back++;
    return { text: `So geht es nicht. Geh ${back === 1 ? 'einen Zug' : `${back} Züge`} zurück.`, point: 'tools', more: ['Mach du es', 'back'] };
  }
  if (S.stack) return { text: 'Such zwei Gleiche. Lass das dritte daneben purzeln.' };
  const spray = TOOLS.find(t => t.id === 'spray');
  if (S.level >= FROM.tools && S.heat >= 70 && canUse(S, spray)) return { text: 'So viel Trubel! Nimm das Schlaflied.', point: 'tools' };
  const best = strong(S);
  const why = best.gain > 0 ? S.boss ? 'Das bringt ihn zum Lachen.' : 'Das hilft dir beim Ziel.' : best.cool > 0 ? 'Das macht alle ruhiger.' : 'Dann kommen neue Tiere.';
  const more = S.boss ? ` Am liebsten mag er: ${NAME[S.boss.weak]}.` : '';
  return { text: `Tausche diese zwei! ${why}${more}`, look: () => best.m };
}
function miniAdvice(m) {
  if (m.k === 'scan') {
    const i = provable(m).safe[0];
    return { text: !m.bad ? 'Fang hier an! Der erste Hügel ist immer frei.' : m.marks.includes(i) ? 'Hier schläft keiner. Nimm die Fahne weg.' : 'Hier schläft keiner. Schau auf die Zahlen daneben.', look: () => [i] };
  }
  const { hint } = MINIS[m.k], next = hint(m);
  if (next === undefined) {
    let back = 1;
    while (hint({ ...m, log: m.log.slice(0, -back) }) === undefined) back++;
    return { text: `So geht es nicht. Geh ${back === 1 ? 'einen Zug' : `${back} Züge`} zurück.`, point: 'tools' };
  }
  if (m.k === 'defrag') return { text: 'Schiebe dieses Stück auf das leere Feld.', look: () => next };
  return { text: next < 0 ? 'Nimm eine Karte vom Stapel.' : 'Nimm diese Karte.', look: () => [next] };
}
export const upcoming = level => [['Besondere Tiere', FROM.special], ['Trubel und Kissen', FROM.heat], ['Pausenspiele', FROM.bonus], ['Helfer', FROM.tools], ['Ein Frechdachs', FROM.boss], ['Pfützen', FROM.sector], ['Wind', FROM.side], ['Kletten', FROM.virus], ['Der Bauplatz', FROM.workshop], ...Object.keys(NEW).map(k => [NAME[NEW[k]], FROM[k]]), ['Körbe', FROM.lock], ['Rätsel', FROM.puzzle], ['Verstecken', FROM.depth], ['Dackelsalat', FROM.defrag], ['Drehwind', FROM.flip], ['Die Leine', FROM.cable], ['Maulwürfe', FROM.scan], ['Der Krebs', REWIND_FROM], ['Ameisen', FROM.hot], ['Kartenkette', FROM.chain], ['Küken', FROM.mail], ['Windräder', FROM.trial], ['Regenwolken', FROM.popup], ['Die Wippe', FROM.isdn], ['Zwei Schleifen', FROM.twin], ['Der Kaninchenbau', FROM.pipe]].sort((a, b) => a[1] - b[1]).find(([, n]) => n > level);

export function createGuide(box, view, audio) {
  let look = null;
  const aim = el => { look?.classList.remove('look'); look = el; el?.classList.add('look'); el?.scrollIntoView({ block: 'nearest' }); };
  function close() { box.hidden = true; view.ui.look = null; aim(null); }
  // buttons: extra [label, action] shown on the last step
  function show(S, steps, done, extra) {
    const step = n => {
      const q = steps[n], last = n === steps.length - 1, spots = q.look?.(S) || [];
      view.ui.look = spots.length ? spots : null;
      box.className = (S.puzzle && !spots.length) || spots.filter(i => S.mini ? S.mini.k === 'chain' ? i < 0 : i >= S.mini.w * (S.mini.h || S.mini.disk.length / S.mini.w) / 2 : i >= 32).length > spots.length / 2 ? 'top' : '';
      box.innerHTML = `<i class="atto"></i><div><p></p><div class="row"><button class="go" data-go="next">${last ? 'Alles klar!' : 'Weiter'}</button>${last ? extra ? `<button data-go="extra">${extra[0]}</button>` : '' : '<button data-go="skip">Fertig</button>'}</div></div>`;
      box.querySelector('p').textContent = q.text;
      box.hidden = false;
      aim(q.point ? document.getElementById(q.point) : null);
      audio.play('talk', { size: q.text.length });
      box.onclick = e => {
        const go = e.target.closest('button')?.dataset.go;
        if (!go) return;
        if (go === 'next' && !last) return step(n + 1);
        close();
        go === 'extra' ? extra[1]() : done(go === 'next' ? spots : []);
      };
      box.querySelector('button').focus({ preventScroll: true });
    };
    step(0);
  }
  return { show, close, get open() { return !box.hidden; } };
}
