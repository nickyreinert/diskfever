// Hands on the mini-games: turns taps, drags, keys and buttons into moves, and words the status line.
// commit(mini) is supplied by main.js: it saves and shows the new state.
import { MINIS } from './minis.js';
import { cells, files, isDone, movesLeft } from './defrag.js';
import { errors } from './scan.js';
import { state, moves } from './chain.js';
import { minis as art, swaps } from './sprites.js';

const UNDO = [['undo', 'Zurück'], ['restart', 'Neu'], ['quit', 'Aufhören']], SCAN = [['open', 'Schauen'], ['mark', 'Fahne'], ['quit', 'Aufhören']];
export const buttons = m => m.k === 'scan' ? SCAN : UNDO;
// Goals line: [picture, number, label], the first one is what is left to do.
export const facts = m => ({
  defrag: () => [[art.defrag, MINIS.defrag.left(m), 'Dackel'], [swaps, movesLeft(m), movesLeft(m) === 1 ? 'Zug' : 'Züge']],
  scan: () => [[art.plate, MINIS.scan.left(m), 'Freie Hügel'], [art.mole, m.count - errors(m) - m.marks.length, 'Maulwürfe'], [swaps, m.tries - errors(m), m.tries - errors(m) === 1 ? 'Versuch' : 'Versuche']],
  chain: () => [[art.chain, MINIS.chain.left(m), 'Karten'], [art.spare, state(m).spare.length, 'Im Stapel']],
})[m.k]();

export function createMini(view, audio, say, commit) {
  const { ui } = view;
  let again = false;   // tapped the selected part once more
  const tip = m => {
    if (m.k === 'scan') return ui.mark ? 'Wo schläft ein Maulwurf? Stelle eine Fahne hin.' : 'Tippe auf einen Hügel.';
    if (m.k === 'defrag') return movesLeft(m) ? 'Schiebe ein Stück auf ein leeres Feld.' : 'Keine Züge mehr. Tippe auf Zurück.';
    const free = moves(m);
    return !free.length ? 'Nichts passt. Tippe auf Zurück.' : free[0] < 0 ? 'Nichts passt. Nimm eine Karte vom Stapel.' : 'Nimm das gleiche Bild oder die Nachbarzahl.';
  };
  const no = text => { audio.play('nope'); say(text); };
  function step(m, move) {
    const after = MINIS[m.k].play(m, move);
    if (!after) return no({ defrag: tip(m), scan: 'Hier steht eine Fahne.', chain: move < 0 ? 'Der Stapel ist leer.' : 'Das passt nicht. Gleiches Bild oder Nachbarzahl!' }[m.k]);
    ui.sel = -1;
    commit(after);
    if (m.k === 'chain') audio.play('swap');
    if (m.k === 'defrag') {
      const [a, b] = move, { f } = cells(m)[a];
      audio.play('seek', { far: Math.min(6, Math.abs(a - b)) });
      if (isDone(after, f)) { audio.play('made'); cells(after).forEach((c, i) => { if (c?.f === f) view.pop(i, 'lock'); }); }
    }
    if (m.k === 'scan') {
      if (move.mark !== undefined) audio.play('select');
      else if (errors(after) > errors(m)) { audio.play('spread'); view.pop(move.open, 'v'); if (errors(after) < after.tries) say(`Psst, ein Maulwurf! Noch ${after.tries - errors(after)} ${after.tries - errors(after) === 1 ? 'Versuch' : 'Versuche'}.`); }
      else audio.play('tick', { size: after.open.length - m.open.length });
    }
  }
  function tap(m, i, mark = ui.mark) {
    if (m.k === 'chain') return step(m, i >= m.table.length ? -1 : i);
    if (m.k === 'scan') return m.open.includes(i) ? undefined : step(m, mark ? { mark: i } : { open: i });
    const c = cells(m)[i];
    again = false;
    if (!c) return ui.sel >= 0 ? step(m, [ui.sel, i]) : undefined;
    if (c.fix) return no('Der Stein bleibt liegen.');
    again = ui.sel === i; ui.sel = i;
    audio.play('select');
  }
  return {
    tip, tap,
    drag(m, down, e) { if (m.k === 'defrag' && ui.sel >= 0 && ui.sel === down && (ui.drag || view.cellAt(e) !== down)) ui.drag = view.pointAt(e); },
    drop(m, e) {
      if (ui.drag) {
        const to = view.cellAt(e), from = ui.sel;
        ui.drag = null; ui.sel = -1;
        if (to >= 0 && to !== from && !cells(m)[to]) step(m, [from, to]); else audio.play('nope');
      } else if (again) ui.sel = -1;
      again = false;
    },
    key(m, e) {
      const w = m.w || m.table.length, n = m.disk?.length || (m.h ? w * m.h : w + 1), move = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -w, ArrowDown: w }[e.key];
      if (!move && e.key !== ' ' && e.key !== 'Enter') return;
      e.preventDefault(); ui.hint = null;
      if (!move) { if (ui.cursor >= 0) { tap(m, ui.cursor); if (again) ui.sel = -1; again = false; } return; }
      const to = m.table ? Math.max(0, Math.min(n - 1, ui.cursor + move)) : ui.cursor + move;   // the spare cards come after the last column
      ui.cursor = ui.cursor < 0 ? 0 : to >= 0 && to < n ? to : ui.cursor;
    },
    button(m, id) {
      ui.hint = null; ui.sel = -1;
      if (m.k === 'scan') { ui.mark = id === 'mark'; audio.play('select'); return say(tip(m)); }
      if (!m.log.length) return;
      commit({ ...m, log: id === 'undo' ? m.log.slice(0, -1) : [] });
      audio.play(m.k === 'defrag' ? 'seek' : 'swap', { far: 1 });
    },
  };
}
