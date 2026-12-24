// Hands on the mini-games: turns taps, drags, keys and buttons into moves, and words the status line.
// commit(mini) is supplied by main.js: it saves and shows the new state.
import { MINIS } from './minis.js';
import { cells, files, isDone, movesLeft } from './defrag.js';
import { errors } from './scan.js';
import { state, moves } from './chain.js';
import { placed, layout, fit, trace } from './solder.js';
import { minis as art, sector, swaps } from './sprites.js';

const UNDO = [['undo', 'Undo'], ['restart', 'Restart'], ['quit', 'Give up']], SCAN = [['open', 'Open'], ['mark', 'Mark'], ['quit', 'Give up']];
export const buttons = m => m.k === 'scan' ? SCAN : m.k === 'bonus' ? [['turn', 'Turn'], ...UNDO] : UNDO;
// Goals line: [picture, number, label], the first one is what is left to do.
export const facts = m => ({
  bonus: () => [[art.bonus, m.parts.length - placed(m).size, 'Parts in the tray']],
  defrag: () => [[art.defrag, MINIS.defrag.left(m), 'Files to tidy'], [swaps, movesLeft(m), movesLeft(m) === 1 ? 'Move left' : 'Moves left']],
  scan: () => [[art.plate, MINIS.scan.left(m), 'Good left'], [sector[0], m.count - errors(m) - m.marks.length, 'Bad left'], [swaps, m.tries - errors(m), m.tries - errors(m) === 1 ? 'Try left' : 'Tries left']],
  chain: () => [[art.chain, MINIS.chain.left(m), 'Cards left'], [art.spare, state(m).spare.length, 'Spare cards']],
})[m.k]();

export function createMini(view, audio, say, commit) {
  const { ui } = view;
  let again = false;   // tapped the selected part once more
  const tip = m => {
    if (m.k === 'bonus') return ui.sel >= 0 ? 'Tap the board to solder it on. Tap the part again to turn it.' : 'Pick a part. Lead the power from below up to the lamp.';
    if (m.k === 'scan') return ui.mark ? 'Tap a sector to put a label on it or take it off.' : 'Tap a sector to open it.';
    if (m.k === 'defrag') return movesLeft(m) ? m.disk.some(c => c?.fix) ? 'Drag parts to empty spots. Grey blocks are bolted down.' : 'Drag a part to an empty spot, or tap both.' : 'No moves left. Undo or restart.';
    const free = moves(m);
    return !free.length ? 'Nothing fits. Undo or restart.' : free[0] < 0 ? 'Nothing fits. Take a spare card.' : 'Take a card: same symbol, or one number up or down.';
  };
  const no = text => { audio.play('nope'); say(text); };
  function step(m, move) {
    const after = MINIS[m.k].play(m, move);
    if (!after) return no({ bonus: 'It does not fit there.', defrag: tip(m), scan: 'There is a label on it. Switch to Mark to take it off.', chain: move < 0 ? 'No spare cards left.' : 'That does not fit. Same symbol, or one number up or down.' }[m.k]);
    ui.sel = m.k === 'bonus' && move.length === 1 ? move[0] : -1;   // a part taken off stays in hand
    commit(after);
    if (m.k === 'bonus') audio.play(trace(after).done ? 'made' : 'swap');
    if (m.k === 'chain') audio.play('swap');
    if (m.k === 'defrag') {
      const [a, b] = move, { f } = cells(m)[a];
      audio.play('seek', { far: Math.min(6, Math.abs(a - b)) });
      if (isDone(after, f)) { audio.play('made'); cells(after).forEach((c, i) => { if (c?.f === f) view.pop(i, 'lock'); }); }
    }
    if (m.k === 'scan') {
      if (move.mark !== undefined) audio.play('select');
      else if (errors(after) > errors(m)) { audio.play('spread'); view.pop(move.open, 'v'); if (errors(after) < after.tries) say(`That one was bad. ${after.tries - errors(after)} ${after.tries - errors(after) === 1 ? 'try' : 'tries'} left.`); }
      else audio.play('tick', { size: after.open.length - m.open.length });
    }
  }
  const turn = p => { ui.turns[p] = ((ui.turns[p] || 0) + 1) % 4; audio.play('select'); };
  function bench(m, i) {   // Solder: pick a part in the tray, then a cell. A part on the board comes off again.
    const p = i - m.w * m.h;
    if (p >= 0) {
      if (placed(m).has(p)) return;
      if (ui.sel === p) turn(p); else { ui.sel = p; audio.play('select'); }
      return say(tip(m));
    }
    const q = layout(m)[i];
    if (q >= 0) { ui.turns[q] = placed(m).get(q).r; return step(m, [q]); }
    if (m.block.includes(i)) return no('A capacitor sits there.');
    if (ui.sel < 0) return no('Pick a part from the tray first.');
    step(m, fit(m, ui.sel, ui.turns[ui.sel] || 0, i) || [ui.sel]);   // [sel] is refused: the part is not on the board
  }
  function tap(m, i, mark = ui.mark) {
    if (m.k === 'bonus') return bench(m, i);
    if (m.k === 'chain') return step(m, i >= m.table.length ? -1 : i);
    if (m.k === 'scan') return m.open.includes(i) ? undefined : step(m, mark ? { mark: i } : { open: i });
    const c = cells(m)[i];
    again = false;
    if (!c) return ui.sel >= 0 ? step(m, [ui.sel, i]) : undefined;
    if (c.fix) return no('Grey blocks are bolted down.');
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
      const w = m.w || m.table.length, n = m.disk?.length || (m.h ? w * m.h + (m.parts?.length || 0) : w + 1), move = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -w, ArrowDown: w }[e.key];
      if (!move && e.key !== ' ' && e.key !== 'Enter') return;
      e.preventDefault(); ui.hint = null;
      if (!move) { if (ui.cursor >= 0) { tap(m, ui.cursor); if (again) ui.sel = -1; again = false; } return; }
      const to = m.table ? Math.max(0, Math.min(n - 1, ui.cursor + move)) : ui.cursor + move;   // the spare cards come after the last column
      ui.cursor = ui.cursor < 0 ? 0 : to >= 0 && to < n ? to : ui.cursor;
    },
    button(m, id) {
      ui.hint = null;
      if (id === 'turn') return ui.sel >= 0 ? (turn(ui.sel), say(tip(m))) : no('Pick a part from the tray first.');
      ui.sel = -1;
      if (m.k === 'scan') { ui.mark = id === 'mark'; audio.play('select'); return say(tip(m)); }
      if (!m.log.length) return;
      commit({ ...m, log: id === 'undo' ? m.log.slice(0, -1) : [] });
      audio.play(m.k === 'defrag' ? 'seek' : 'swap', { far: 1 });
    },
  };
}
