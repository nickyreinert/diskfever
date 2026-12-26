// Hands on the mini-games: turns taps, drags, keys and buttons into moves, and words the status line.
// commit(mini) is supplied by main.js: it saves and shows the new state.
import { MINIS } from './minis.js';
import { cells, files, isDone, movesLeft } from './defrag.js';
import { errors, has } from './scan.js';
import { state, moves } from './chain.js';
import { placed, layout, fit, trace, turnOn, land } from './solder.js';
import { minis as art, sector, swaps } from './sprites.js';

const UNDO = [['undo', 'Undo'], ['restart', 'Restart'], ['quit', 'Give up']], SCAN = [['open', 'Open'], ['mark', 'Mark'], ['quit', 'Give up']];
export const buttons = m => m.k !== 'scan' ? UNDO : has(m, 'probe') ? SCAN.toSpliced(2, 0, ['probe', `Probe ${m.probes}`]) : SCAN;
// Goals line: [picture, number, label], the first one is what is left to do.
export const facts = m => ({
  bonus: () => [],   // the tray shows what is left
  defrag: () => [[art.defrag, MINIS.defrag.left(m), 'Files to tidy'], [swaps, movesLeft(m), movesLeft(m) === 1 ? 'Move left' : 'Moves left']],
  scan: () => [[art.plate, MINIS.scan.left(m), 'Good left'], [sector[0], m.count - errors(m) - m.marks.length, 'Bad left'], [swaps, m.tries - errors(m), m.tries - errors(m) === 1 ? 'Try left' : 'Tries left']],
  chain: () => [[art.chain, MINIS.chain.left(m), 'Cards left'], [art.spare, state(m).spare.length, 'Spare cards']],
})[m.k]();

export function createMini(view, audio, say, commit) {
  const { ui } = view;
  let again = false;   // tapped the selected part once more
  let grip = null;   // Solder: the part under the finger { p, i: spot it was taken at, x, y: where the finger went down }
  const tip = m => {
    if (m.k === 'bonus') return ui.sel >= 0 ? 'Space on the board puts it down, on the part turns it.' : trace(m).done ? '' : placed(m).size < m.parts.length ? 'Drag parts onto the board. Tap a part to turn it.' : 'The trace is broken. Tap to turn, drag to move.';
    if (m.k === 'scan') return !m.bad ? 'Tap any sector to start.' : ui.mark === 'probe' ? 'Tap the sector to check.' : ui.mark ? 'Tap to mark a bad sector. Hold to open a good one.' : 'Tap to open a good sector. Hold to mark a bad one.';
    if (m.k === 'defrag') return movesLeft(m) ? m.disk.some(c => c?.fix) ? 'Drag parts to empty spots. Grey blocks are bolted down.' : 'Drag a part to an empty spot, or tap both.' : 'No moves left. Undo or restart.';
    const free = moves(m);
    return !free.length ? 'Nothing fits. Undo or restart.' : free[0] < 0 ? 'Nothing fits. Take a spare card.' : 'Take a card: same symbol, or one number up or down.';
  };
  const no = text => { audio.play('nope'); say(text); };
  function step(m, move, hold = -1) {   // hold: part that stays selected
    const after = MINIS[m.k].play(m, move);
    if (!after) return no({ bonus: 'It does not fit there.', defrag: tip(m), scan: move.auto === undefined ? 'There is a label on it. Take it off first.' : 'Mark every bad sector around it first.', chain: move < 0 ? 'No spare cards left.' : 'That does not fit. Same symbol, or one number up or down.' }[m.k]);
    ui.sel = hold;
    if (move.probe !== undefined) ui.mark = true;   // one tap, then back to marking
    commit(after);
    if (m.k === 'bonus') audio.play(trace(after).done ? 'made' : 'swap');
    if (m.k === 'chain') audio.play('swap');
    if (m.k === 'defrag') {
      const [a, b] = move, { f } = cells(m)[a];
      audio.play('seek', { far: Math.min(6, Math.abs(a - b)) });
      if (isDone(after, f)) { audio.play('made'); cells(after).forEach((c, i) => { if (c?.f === f) view.pop(i, 'lock'); }); }
    }
    if (m.k === 'scan') {
      if (after.open.length === m.open.length) audio.play('select');
      else if (errors(after) > errors(m)) { audio.play('spread'); view.pop(after.open.find(i => after.bad.includes(i) && !m.open.includes(i)), 'v'); if (errors(after) < after.tries) say(`That one was bad. ${after.tries - errors(after)} ${after.tries - errors(after) === 1 ? 'try' : 'tries'} left.`); }
      else audio.play('tick', { size: after.open.length - m.open.length });
    }
  }
  const turn = p => { ui.turns[p] = ((ui.turns[p] || 0) + 1) % 4; audio.play('select'); };
  // Solder with the finger: dragging moves a part, a tap turns it.
  function grab(m, i) {
    const p = i - m.w * m.h, q = p < 0 ? layout(m)[i] : placed(m).has(p) ? -1 : p;
    ui.sel = -1; grip = q >= 0 ? { p: q, i } : null;
    if (!grip) say(p < 0 && m.block.includes(i) ? 'A capacitor sits there.' : tip(m));
  }
  function carry(m, e) {
    if (!grip) return;
    const at = view.pointAt(e), { p } = grip, on = placed(m).get(p);
    grip.from ||= at;
    if (!ui.drag && Math.hypot(at.x - grip.from.x, at.y - grip.from.y) < 4) return;
    if (!ui.drag) audio.play('select');
    ui.drag = { p, r: on ? on.r : ui.turns[p] || 0, x: at.x, y: at.y, by: ui.drag?.by || view.gripAt(p, on && grip.from) };
  }
  function release(m, off) {   // off: the system took the finger away
    const { p, i } = grip || {}, d = ui.drag, on = grip && placed(m).get(p);
    grip = null; ui.drag = null;
    if (p === undefined || off) return;
    if (!d && !on) { turn(p); return say(tip(m)); }
    if (!d) { const move = turnOn(m, p, i); return move ? step(m, move) : no('No room to turn it here. Drag it off first.'); }
    const move = land(m, p, d.r, ...view.cornerOf(d));
    if (move) return on && move[2] === on.at ? undefined : step(m, move);
    if (on && view.overTray(d)) { ui.turns[p] = on.r; return step(m, [p]); }
    if (on || !view.overTray(d)) no('It does not fit there.');
  }
  function bench(m, i) {   // Solder with the keys: pick a part in the tray, then a cell. A part on the board comes off again and stays in hand.
    const p = i - m.w * m.h;
    if (p >= 0) {
      if (placed(m).has(p)) return;
      if (ui.sel === p) turn(p); else { ui.sel = p; audio.play('select'); }
      return say(tip(m));
    }
    const q = layout(m)[i];
    if (q >= 0) { ui.turns[q] = placed(m).get(q).r; return step(m, [q], q); }
    if (m.block.includes(i)) return no('A capacitor sits there.');
    if (ui.sel < 0) return no('Pick a part from the tray first.');
    step(m, fit(m, ui.sel, ui.turns[ui.sel] || 0, i) || [ui.sel]);   // [sel] is refused: the part is not on the board
  }
  function tap(m, i, mark = ui.mark) {
    if (m.k === 'bonus') return grab(m, i);
    if (m.k === 'chain') return step(m, i >= m.table.length ? -1 : i);
    if (m.k === 'scan') return m.open.includes(i) ? has(m, 'auto') && !m.bad.includes(i) ? step(m, { auto: i }) : undefined : step(m, !m.bad || !mark ? { open: i } : mark === 'probe' ? { probe: i } : { mark: i });   // nothing to mark before the first one is open
    const c = cells(m)[i];
    again = false;
    if (!c) return ui.sel >= 0 ? step(m, [ui.sel, i]) : undefined;
    if (c.fix) return no('Grey blocks are bolted down.');
    again = ui.sel === i; ui.sel = i;
    audio.play('select');
  }
  return {
    tip, tap,
    drag(m, down, e) { if (m.k === 'bonus') return carry(m, e); if (m.k === 'defrag' && ui.sel >= 0 && ui.sel === down && (ui.drag || view.cellAt(e) !== down)) ui.drag = view.pointAt(e); },
    drop(m, e) {
      if (m.k === 'bonus') return release(m, e.type === 'pointercancel');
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
      if (!move) { if (ui.cursor >= 0) { (m.k === 'bonus' ? bench : tap)(m, ui.cursor); if (again) ui.sel = -1; again = false; } return; }
      const to = m.table ? Math.max(0, Math.min(n - 1, ui.cursor + move)) : ui.cursor + move;   // the spare cards come after the last column
      ui.cursor = ui.cursor < 0 ? 0 : to >= 0 && to < n ? to : ui.cursor;
    },
    button(m, id) {
      ui.hint = null;
      ui.sel = -1;
      if (m.k === 'scan') { ui.mark = { open: false, mark: true }[id] ?? id; audio.play('select'); return say(tip(m)); }
      if (!m.log.length) return;
      commit({ ...m, log: id === 'undo' ? m.log.slice(0, -1) : [] });
      audio.play(m.k === 'defrag' ? 'seek' : 'swap', { far: 1 });
    },
  };
}
