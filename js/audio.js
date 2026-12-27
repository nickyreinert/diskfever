// Sound chip: music and effects are generated live, no audio files.
// Effects play in the key of the current music, so chain reactions sound like a run.
// Musical styles after home computer games of the late 80s. All tunes are generated, none is taken from a game.
// Patterns have 16 steps. bass: 0 root, 8 octave up, 5 fifth, . rest. Drums: x hit, . rest.
// chords: scale degrees per bar. arp: fast = chord as one shimmering voice, run = single notes, stab = off-beat chords.
const SCALE = { minor: [0, 2, 3, 5, 7, 8, 10], dorian: [0, 2, 3, 5, 7, 9, 10], major: [0, 2, 4, 5, 7, 9, 11], mixo: [0, 2, 4, 5, 7, 9, 10], harmonic: [0, 2, 3, 5, 7, 8, 11], phrygian: [0, 1, 3, 5, 7, 8, 10] };
const STYLES = [
  { name: 'Carrier Detected', scale: 'minor', bpm: 126, chords: [[0, 5, 2, 6], [0, 6, 5, 4]], bass: '0.8.0.8.0.8.0.8.', kick: 'x.......x.......', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.', arp: 'fast', wave: 1, busy: 7, vib: true },
  { name: 'Lost in /dev/null', scale: 'dorian', bpm: 96, chords: [[0, 3, 0, 6], [0, 2, 3, 0]], bass: '0.....0...5...8.', kick: 'x.........x.....', snare: '........x.......', hat: '....x.......x.x.', arp: 'run', wave: 0, busy: 4, vib: true },
  { name: 'Sunny Side Floppy', scale: 'major', bpm: 138, chords: [[0, 4, 5, 3], [0, 3, 4, 0], [0, 5, 3, 4]], bass: '0...5...0...5.8.', kick: 'x.......x.......', snare: '....x.......x..x', hat: '..x...x...x...x.', arp: 'stab', wave: 1, busy: 8, vib: false, swing: 0.16 },
  { name: 'Traceroute', scale: 'harmonic', bpm: 148, chords: [[0, 0, 3, 4], [0, 5, 3, 4]], bass: '0080008000800080', kick: 'x...x...x...x...', snare: '....x.......x...', hat: '..x...x...x...x.', arp: 'run', wave: 1, busy: 6, vib: true },
  { name: 'Ping of Funk', scale: 'mixo', bpm: 110, chords: [[0, 6, 3, 0], [0, 0, 3, 6]], bass: '0..0..8.0.5..08.', kick: 'x..x......x.....', snare: '....x.......x...', hat: 'x.xxx.xxx.xxx.xx', arp: 'stab', wave: 0, busy: 6, vib: false, swing: 0.12 },
  { name: '3 A.M. Compile', scale: 'minor', bpm: 116, chords: [[0, 2, 6, 3], [5, 6, 0, 0], [0, 4, 5, 3]], bass: '00.0.00.00.0.08.', kick: 'x...x...x...x...', snare: '....x.......x...', hat: '..x...x...x...xx', arp: 'fast', wave: 'triangle', busy: 5, vib: true },
];
const BOSSES = [
  { name: 'Access Denied', scale: 'phrygian', bpm: 140, chords: [[0, 1, 0, 6], [0, 0, 1, 1]], bass: '0000808000005080', kick: 'x..x..x.x..x..x.', snare: '....x.......x.xx', hat: 'x.x.x.x.x.x.x.x.', arp: 'fast', wave: 1, busy: 6, vib: true },
  { name: 'Kernel Panic', scale: 'harmonic', bpm: 156, chords: [[0, 5, 1, 4], [0, 3, 0, 4]], bass: '0.080.080.080.88', kick: 'x...x...x...x.x.', snare: '....x.......x...', hat: 'xxx.xxx.xxx.xxx.', arp: 'run', wave: 0, busy: 7, vib: false },
];
const TRACKS = [...STYLES, ...BOSSES];
// Order of the parts, 4 bars each. Letters are tunes, - means no lead; the break drops the drums.
const FORM = [{ lead: '-' }, { lead: 'A' }, { lead: 'A', echo: true }, { lead: 'B' }, { lead: '-', quiet: true }, { lead: 'B', echo: true }, { lead: 'A', high: true }];

export function createAudio(opts) {
  let line, duck, ctx, music, sfx, noise, pulse, fan, song, now, step = 0, when = 0, heat = 0, timer;

  function start() {   // only allowed after user input
    if (ctx) { if (ctx.state === 'suspended' && !document.hidden) ctx.resume(); return; }
    ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'balanced' });   // a larger buffer: phones drop out with the smallest one
    const comp = ctx.createDynamicsCompressor(), tone = ctx.createBiquadFilter();
    comp.threshold.value = -14;
    const half = ctx.createGain(), soft = ctx.createWaveShaper();   // rounds off peaks up to twice full scale, so explosions hit hard without clipping
    half.gain.value = 0.5; soft.curve = Float32Array.from({ length: 1025 }, (_, i) => Math.tanh((i - 512) / 256));
    comp.connect(half).connect(soft).connect(ctx.destination);
    tone.type = 'lowpass'; tone.frequency.value = 5200; tone.connect(comp);
    duck = ctx.createGain(); duck.connect(tone);   // steps back while the modem dials
    music = ctx.createGain(); music.connect(duck);
    sfx = ctx.createGain(); sfx.connect(comp);
    noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    pulse = [0.125, 0.25].map(w => {
      const n = 24, re = new Float32Array(n), im = new Float32Array(n);
      for (let k = 1; k < n; k++) re[k] = 2 / (k * Math.PI) * Math.sin(Math.PI * k * w);
      return ctx.createPeriodicWave(re, im);
    });
    const hum = ctx.createBufferSource(), band = ctx.createBiquadFilter();   // fan noise, louder when hot
    fan = ctx.createGain(); fan.gain.value = 0;
    hum.buffer = noise; hum.loop = true; band.type = 'bandpass'; band.frequency.value = 340; band.Q.value = 1.4;
    hum.connect(band).connect(fan).connect(sfx); hum.start();
    apply();
    when = ctx.currentTime + 0.1;
    timer = setInterval(schedule, 40);
  }
  function apply() {
    if (!ctx) return;
    music.gain.setTargetAtTime(opts.music ? 0.3 * opts.musicVol / 70 : 0, ctx.currentTime, 0.05);
    sfx.gain.setTargetAtTime(opts.sfx ? 0.75 * opts.sfxVol / 70 : 0, ctx.currentTime, 0.05);
  }
  document.addEventListener('visibilitychange', () => { if (ctx) document.hidden ? ctx.suspend() : ctx.resume(); });

  const freq = (deg, oct = 0) => {
    const o = Math.floor(deg / 7);
    return 440 * 2 ** ((song.root + SCALE[song.style.scale][deg - o * 7] + 12 * (o + oct)) / 12);
  };
  function tone(out, { f, to, t = 0, len = 0.1, vol = 0.2, wave = 'square', at = ctx.currentTime, attack = 0.002, notes, vib, flat }) {
    const o = ctx.createOscillator(), g = ctx.createGain(), s = at + t;
    if (typeof wave === 'number') o.setPeriodicWave(pulse[wave]); else o.type = wave;
    o.frequency.setValueAtTime(f, s);
    if (to) o.frequency.exponentialRampToValueAtTime(to, s + len);
    if (notes) for (let k = 1; k * 0.022 < len; k++) o.frequency.setValueAtTime(notes[k % notes.length], s + k * 0.022);   // chord as rapid arpeggio
    if (vib) {
      const l = ctx.createOscillator(), depth = ctx.createGain();
      l.frequency.value = 6; depth.gain.setValueAtTime(0, s); depth.gain.linearRampToValueAtTime(f * 0.014, s + len * 0.7);
      l.connect(depth).connect(o.frequency); l.start(s); l.stop(s + len + 0.02);
    }
    g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(vol, s + attack); if (flat) g.gain.setValueAtTime(vol, s + len * 0.92); g.gain.exponentialRampToValueAtTime(0.0008, s + len);
    o.connect(g).connect(out); o.start(s); o.stop(s + len + 0.02);
  }
  function hiss(out, { f = 2000, to, t = 0, len = 0.08, vol = 0.2, type = 'highpass', at = ctx.currentTime, flat }) {
    const n = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain(), s = at + t;
    n.buffer = noise; n.loop = true; b.type = type; b.frequency.setValueAtTime(f, s);
    if (to) b.frequency.exponentialRampToValueAtTime(to, s + len);
    g.gain.setValueAtTime(vol, s); if (flat) g.gain.setValueAtTime(vol, s + len * 0.92); g.gain.exponentialRampToValueAtTime(0.0008, s + len);
    n.connect(b).connect(g).connect(out); n.start(s, Math.random() * 0.5); n.stop(s + len + 0.02);
  }

  // Invented modem call: dial tone, number, answer whistle, warble, scramble noise, two low bongs. Any input hangs up.
  function modem() {
    const band = ctx.createBiquadFilter(), LEN = 3.1;   // sounds like a small speaker
    hush();
    line = ctx.createGain(); band.type = 'bandpass'; band.frequency.value = 1500; band.Q.value = 0.5;
    line.connect(band).connect(sfx);
    const w = (t, len, f, to) => tone(line, { t, len, f, to, vol: 0.16, wave: 'sine', attack: 0.008, flat: true });
    w(0, 0.4, 425);
    for (let k = 0; k < 7; k++) { w(0.45 + k * 0.085, 0.06, [690, 770, 850, 940][Math.random() * 4 | 0]); w(0.45 + k * 0.085, 0.06, [1210, 1340, 1480][Math.random() * 3 | 0]); }
    w(1.15, 0.3, 2080); w(1.45, 0.12, 1180, 1190); w(1.57, 0.14, 2240, 1650);
    for (let k = 0; k < 8; k++) w(1.72 + k * 0.045, 0.043, k % 2 ? 1230 : 1890);
    for (const [t, len, f] of [[2.08, 0.16, 1100], [2.24, 0.1, 2600], [2.34, 0.42, 1700]]) hiss(line, { t, len, f, vol: 0.5, type: 'bandpass', flat: true });
    w(2.34, 0.42, 1800); w(2.34, 0.42, 610);
    w(2.8, 0.11, 520, 390); w(2.93, 0.13, 390, 300);
    duck.gain.setTargetAtTime(0.12, ctx.currentTime, 0.03);
    duck.gain.setTargetAtTime(1, ctx.currentTime + LEN, 0.3);
    for (const e of ['pointerdown', 'keydown']) addEventListener(e, hush, { capture: true, once: true });
  }
  function hush() {
    for (const e of ['pointerdown', 'keydown']) removeEventListener(e, hush, { capture: true });
    if (!line) return;
    line.gain.setTargetAtTime(0, ctx.currentTime, 0.01);
    duck.gain.cancelScheduledValues(ctx.currentTime); duck.gain.setTargetAtTime(1, ctx.currentTime, 0.1);
    line = null;
  }

  // Every level gets the next style, plus its own key, chords and tunes from the seed.
  function compose(seed, boss, level) {
    const all = heard(), own = all.filter(n => n >= STYLES.length === boss), list = own.length ? own : all;
    now = { seed, n: list[(boss ? level / 10 | 0 : level - 1) % list.length] };
    write();
  }
  const silent = n => (opts.hidden || []).includes(TRACKS[n].name), heard = () => [...TRACKS.keys()].filter(n => !silent(n));   // hidden tracks only play when somebody picks them
  function choose(n) { now.n = n; write(); }   // until the next level brings its own track
  function next() { const all = heard(); choose(all.find(n => n > now.n) ?? all[0]); }
  function hide(n) {   // or bring it back. One track always stays
    const { name } = TRACKS[n];
    if (silent(n)) opts.hidden = opts.hidden.filter(q => q !== name);
    else if (heard().length > 1) { opts.hidden = [...(opts.hidden || []), name]; if (now.n === n) next(); }
  }
  function write() {
    let h = now.seed | 1;
    const r = n => { h = Math.imul(h ^ (h >>> 13), 0x5BD1E995) + 0x3039 | 0; return ((h >>> 8) & 0xffff) % n; };
    const style = TRACKS[now.n], chords = style.chords[r(style.chords.length)];
    const rhythm = () => Array.from({ length: 16 }, (_, i) => r(10) < (i % 8 === 0 ? 9 : i % 4 === 0 ? style.busy : i % 2 ? style.busy - 6 : style.busy - 2));
    // A tune: two rhythms in turn, chord notes on strong beats, steps in between, a held chord note at the end.
    const tune = () => {
      const beats = [rhythm(), rhythm()];
      let d = 7 + r(4);
      return chords.map((chord, bar) => {
        const notes = beats[bar % 2].map((on, i) => {
          if (!on || (bar === 3 && i > 8)) return null;
          d += r(5) - 2;
          const way = d > 10 ? -1 : 1;
          if (i % 4 === 0) while (![0, 2, 4].includes((d - chord + 70) % 7)) d += way;
          d = Math.max(4, Math.min(14, d));
          return d;
        });
        return notes.map((n, i) => {   // length: up to the next note, half a bar at most
          if (n === null) return null;
          const next = notes.findIndex((q, k) => k > i && q !== null);
          return { n, len: Math.min(8, (next < 0 ? 16 : next) - i) };
        });
      });
    };
    song = { root: -12 + r(7), style, chords, bpm: style.bpm + r(9) - 4, tunes: { A: tune(), B: tune() }, run: [[0, 2, 4, 7], [0, 4, 2, 4], [7, 4, 2, 4], [0, 2, 4, 2]][r(4)] };
    step = 0;
  }
  function schedule() {
    if (!song || ctx.state !== 'running') return;
    if (when < ctx.currentTime - 0.3) when = ctx.currentTime + 0.05;
    while (when < ctx.currentTime + 0.4) {   // far enough ahead for a busy phone
      if (opts.music) tick(when, step);
      step++;
      when += 15 / (song.bpm * (1 + Math.max(0, heat - 60) / 200));   // tempo picks up from 60°
    }
  }
  function tick(at, n) {
    const { style: y, chords, tunes, run } = song, beat = 15 / song.bpm;
    const s = n % 16, bar = Math.floor(n / 16), chord = chords[bar % 4], part = FORM[Math.floor(bar / 4) % FORM.length], fill = bar % 4 === 3 && s >= 12;
    if (y.swing && s % 2) at += beat * y.swing;
    const triad = [0, 2, 4].map(d => freq(chord + d, 0));
    if (y.arp === 'fast' && s % 8 === 0) tone(music, { at, f: triad[0], notes: triad, len: beat * 7, vol: 0.11, wave: 0 });
    if (y.arp === 'stab' && s % 4 === 2) tone(music, { at, f: triad[0], notes: triad, len: beat * 1.4, vol: 0.15, wave: 0 });
    if (y.arp === 'run' && (part.lead === '-' || s % 2 === 0)) tone(music, { at, f: freq(chord + run[(part.lead === '-' ? s : s / 2) % 4], 0), len: beat * 0.9, vol: 0.11, wave: 0 });
    const b = { 0: [0, 1], 8: [0, 2], 5: [4, 1] }[y.bass[s]];
    if (b) tone(music, { at, f: freq(chord + b[0], -2) * b[1], len: beat * 1.7, vol: 0.5, wave: 'triangle' });
    const note = tunes[part.lead]?.[bar % 4][s];
    if (note) {
      const f = freq(note.n, part.high ? 1 : 0), len = beat * note.len * 0.95, vol = y.wave === 'triangle' ? 0.34 : part.high ? 0.12 : 0.17;
      tone(music, { at, f, len: Math.max(0.12, len), vol, wave: y.wave, attack: 0.008, vib: y.vib && note.len >= 4 });
      if (part.echo) tone(music, { at, t: beat * 3, f, len: Math.max(0.1, len * 0.7), vol: vol * 0.3, wave: y.wave });
    }
    if (part.quiet && !fill) return;
    if (y.kick[s] === 'x') tone(music, { at, f: 150, to: 42, len: 0.13, vol: 0.7, wave: 'triangle' });
    if (y.snare[s] === 'x' || fill) hiss(music, { at, f: 1500, len: 0.12, vol: fill ? 0.12 + (s - 12) * 0.06 : 0.3 });
    if (y.hat[s] === 'x') hiss(music, { at, f: 7000, len: 0.03, vol: s % 4 === 2 ? 0.14 : 0.07 });
  }

  const FX = {
    // start of a new sector: its jingle, or one of the two connection sounds
    sector: ({ jingle }) => { if (Array.isArray(jingle)) jingle.forEach((d, k) => { tone(sfx, { t: k * 0.1, f: freq(d, 0), len: k === jingle.length - 1 ? 0.5 : 0.14, vol: 0.17, wave: 1 }); tone(sfx, { t: k * 0.1, f: freq(d, -1), len: 0.16, vol: 0.2, wave: 'triangle' }); }); else FX[jingle](); },
    modem,
    digital: () => [[0, 0.09, 880], [0.13, 0.09, 880], [0.26, 0.4, 1320], [0.26, 0.4, 660]].forEach(([t, len, f]) => tone(sfx, { t, len, f, vol: 0.13, wave: 'sine', attack: 0.006, flat: true })),
    duplex: () => { hiss(sfx, { f: 2300, type: 'bandpass', len: 0.05, vol: 0.25 }); [4, 7].forEach((d, k) => tone(sfx, { t: 0.04 + k * 0.06, f: freq(d, 0), len: 0.1, vol: 0.07, wave: 'sine' })); },   // short and soft, it comes often: paper, and two notes in the key of the music
    coin: () => { for (const [t, d, len] of [[0.12, 7, 0.07], [0.19, 11, 0.3]]) { tone(sfx, { t, f: freq(d, 0), len, vol: 0.12, wave: 1 }); tone(sfx, { t, f: freq(d, 1), len, vol: 0.06, wave: 'sine' }); } },   // two notes in the key of the music, after the click of the match
    plug: () => { hiss(sfx, { t: 0.1, f: 1800, type: 'bandpass', len: 0.04, vol: 0.7 }); [0, 4, 7].forEach((d, k) => tone(sfx, { t: 0.15 + k * 0.05, f: freq(d, 1), len: 0.14, vol: 0.12, wave: 'sine' })); },
    unplug: () => { hiss(sfx, { t: 0.1, f: 900, type: 'bandpass', len: 0.05, vol: 0.7 }); [7, 3, 0].forEach((d, k) => tone(sfx, { t: 0.15 + k * 0.09, f: freq(d, -1), len: 0.13, vol: 0.16 })); },
    click: () => { for (const t of [0, 0.07]) { hiss(sfx, { t, f: 3200, type: 'bandpass', len: 0.018, vol: 0.8 }); tone(sfx, { t, f: 1500, to: 900, len: 0.02, vol: 0.1 }); } },
    dial: () => { tone(sfx, { f: 2080, len: 0.08, vol: 0.11, wave: 'sine', flat: true }); for (let k = 0; k < 4; k++) tone(sfx, { t: 0.09 + k * 0.045, f: k % 2 ? 1230 : 1890, len: 0.043, vol: 0.11, wave: 'sine', flat: true }); hiss(sfx, { t: 0.28, f: 1700, type: 'bandpass', len: 0.13, vol: 0.35 }); },   // the call from above in short: answer whistle, warble, scramble noise
    tube: () => { tone(sfx, { f: 60, to: 118, len: 0.3, vol: 0.4, wave: 'triangle' }); tone(sfx, { t: 0.05, f: 2600, to: 5200, len: 0.3, vol: 0.05, wave: 'sine' }); },
    memory: () => [0, 7, 0, 7].forEach((d, k) => tone(sfx, { t: k * 0.05, f: freq(d + (k > 1 ? 2 : 0), 1), len: 0.05, vol: 0.12, wave: 0 })),
    print: () => { for (let k = 0; k < 9; k++) { hiss(sfx, { t: k * 0.03, f: 2300 + (k % 3) * 500, type: 'bandpass', len: 0.022, vol: 0.5 }); tone(sfx, { t: k * 0.03, f: 420 + (k % 2) * 60, len: 0.02, vol: 0.06, wave: 'sawtooth' }); } },
    laser: () => { tone(sfx, { f: 420, to: 2400, len: 0.28, vol: 0.13, wave: 'sine' }); tone(sfx, { t: 0.2, f: freq(9, 1), len: 0.14, vol: 0.1, wave: 0 }); },
    beep: () => { for (const t of [0, 0.09, 0.18]) tone(sfx, { t, f: 2050, len: 0.055, vol: 0.1, wave: 1, flat: true }); },
    snap: () => { hiss(sfx, { f: 2600, type: 'bandpass', len: 0.025, vol: 0.8 }); tone(sfx, { t: 0.03, f: 320, to: 210, len: 0.05, vol: 0.22 }); },
    stamp: () => { tone(sfx, { f: 150, to: 50, len: 0.11, vol: 0.7, wave: 'triangle' }); hiss(sfx, { f: 900, type: 'lowpass', len: 0.05, vol: 0.7 }); },
    talk: ({ size }) => { for (let k = 0; k < Math.min(9, 3 + size / 16); k++) tone(sfx, { t: k * 0.07, f: freq([7, 9, 8, 11, 7, 10][(k * 5 + size | 0) % 6], 0), to: freq(8 + k % 3, 0), len: 0.055, vol: 0.12, wave: 0 }); },
    select: () => tone(sfx, { f: freq(7, 1), len: 0.04, vol: 0.1 }),
    swap: () => { hiss(sfx, { f: 900, type: 'bandpass', len: 0.03, vol: 0.6 }); tone(sfx, { f: 190, to: 260, len: 0.05, vol: 0.18 }); hiss(sfx, { t: 0.06, f: 1300, type: 'bandpass', len: 0.03, vol: 0.5 }); },
    nope: () => { tone(sfx, { f: 130, len: 0.09, vol: 0.2 }); tone(sfx, { t: 0.1, f: 98, len: 0.14, vol: 0.2 }); },
    match: ({ chain, size }) => {   // click, bass thump and a chord that climbs with every chain
      const base = (chain - 1) * 2;
      hiss(sfx, { f: 3000, len: 0.05, vol: 0.3 });
      tone(sfx, { f: 170, to: 55, len: 0.14, vol: 0.55, wave: 'triangle' });
      for (let k = 0; k < Math.min(7, 2 + Math.ceil(size / 2)); k++) {
        tone(sfx, { t: k * 0.042, f: freq(base + k * 2, 0), len: 0.17, vol: 0.17, wave: 1 });
        tone(sfx, { t: k * 0.042, f: freq(base + k * 2, 1), len: 0.24, vol: 0.09, wave: 'sine' });
      }
    },
    land: () => { tone(sfx, { f: 115, to: 70, len: 0.05, vol: 0.28, wave: 'triangle' }); hiss(sfx, { f: 600, type: 'lowpass', len: 0.03, vol: 0.3 }); },
    line: ({ power = 1, late = 0 } = {}) => { const v = 0.75 + Math.random() * 0.5; tone(sfx, { t: late, f: 2400 * v, to: 160, len: 0.3, vol: 0.2, wave: 'sawtooth' }); hiss(sfx, { t: late, f: 6000 * v, to: 700, type: 'bandpass', len: 0.3, vol: 0.5 }); tone(sfx, { t: late + 0.03, f: 130 * v, to: 32, len: 0.25 + power * 0.05, vol: 0.55, wave: 'triangle' }); },
    bomb: ({ power = 1, late = 0 } = {}) => {   // a crack, a falling bass, rumble, and debris: four mixes, never the same pitch twice
      const v = 0.85 + Math.random() * 0.35, mix = Math.random() * 4 | 0, len = 0.45 + power * 0.09;
      hiss(sfx, { t: late, f: 1800 * v, len: 0.05, vol: 0.55 });
      tone(sfx, { t: late, f: 170 * v, to: 26, len, vol: 0.95, wave: mix === 1 ? 'sine' : 'triangle' });
      hiss(sfx, { t: late, f: [3500, 1800, 5200, 2600][mix] * v, to: 60, type: 'lowpass', len: len + 0.15, vol: 0.8 });
      if (mix === 2) tone(sfx, { t: late, f: 90 * v, to: 30, len: 0.3, vol: 0.25, wave: 'sawtooth' });
      if (mix === 3) { tone(sfx, { t: late + 0.09, f: 130 * v, to: 24, len, vol: 0.6, wave: 'triangle' }); hiss(sfx, { t: late + 0.09, f: 2200, to: 80, type: 'lowpass', len: 0.4, vol: 0.4 }); }
      for (let n = Math.round(power * 1.5); n > 0; n--) hiss(sfx, { t: late + 0.2 + Math.random() * 0.45, f: 1200 + Math.random() * 2600, type: 'bandpass', len: 0.03, vol: 0.16 });
      if (!line && power > 2) { duck.gain.setTargetAtTime(0.35, ctx.currentTime + late, 0.01); duck.gain.setTargetAtTime(1, ctx.currentTime + late + 0.25, 0.2); }   // music steps back
    },
    magnet: () => { for (let k = 0; k < 10; k++) tone(sfx, { t: k * 0.035, f: freq(k, 0), to: freq(k + 3, 1), len: 0.09, vol: 0.13 }); tone(sfx, { f: 60, to: 180, len: 0.4, vol: 0.4, wave: 'triangle' }); },
    seek: ({ far }) => { for (let k = 0; k < 3 + far; k++) { const t = k * 0.045 + (k % 3) * 0.012; hiss(sfx, { t, f: 1400 + (k * 7 % 5) * 300, type: 'bandpass', len: 0.016, vol: 0.6 }); tone(sfx, { t, f: 95 + (k % 2) * 30, to: 60, len: 0.022, vol: 0.2, wave: 'triangle' }); } },
    tick: ({ size }) => { for (let k = 0; k < Math.min(8, size); k++) hiss(sfx, { t: k * 0.035, f: 2200 + k * 220, type: 'bandpass', len: 0.02, vol: 0.55 }); tone(sfx, { f: freq(7, 0), len: 0.05, vol: 0.08 }); },
    made: () => [0, 4, 7, 9].forEach((d, k) => tone(sfx, { t: 0.1 + k * 0.05, f: freq(d, 1), len: 0.13, vol: 0.13, wave: 0 })),
    cool: () => hiss(sfx, { f: 5000, to: 900, type: 'bandpass', len: 0.35, vol: 0.22 }),
    spray: () => { hiss(sfx, { f: 7000, to: 1800, len: 0.6, vol: 0.4 }); tone(sfx, { f: 1200, to: 200, len: 0.5, vol: 0.1, wave: 'sine' }); },
    spread: () => { tone(sfx, { f: 110, to: 165, len: 0.25, vol: 0.2, wave: 'sawtooth' }); tone(sfx, { f: 117, to: 174, len: 0.25, vol: 0.2, wave: 'sawtooth' }); },
    boss: () => [0, 1, 2].forEach(k => { tone(sfx, { t: k * 0.12, f: 92, to: 60, len: 0.12, vol: 0.32, wave: 'sawtooth' }); tone(sfx, { t: k * 0.12, f: 98, to: 63, len: 0.12, vol: 0.25 }); }),
    hurt: () => { tone(sfx, { t: 0.38, f: 420, to: 90, len: 0.16, vol: 0.3 }); hiss(sfx, { t: 0.38, f: 1500, to: 300, type: 'bandpass', len: 0.12, vol: 0.5 }); },
    stagger: () => { tone(sfx, { f: 900, to: 90, len: 0.35, vol: 0.2 }); hiss(sfx, { f: 2000, len: 0.1, vol: 0.4 }); },
    win: () => [0, 2, 4, 7, 4, 7, 9, 14].forEach((d, k) => { tone(sfx, { t: k * 0.09, f: freq(d, 0), len: 0.22, vol: 0.2, wave: 1 }); tone(sfx, { t: k * 0.09, f: freq(d, -1), len: 0.2, vol: 0.25, wave: 'triangle' }); }),
    crash: () => { for (let k = 0; k < 9; k++) tone(sfx, { t: k * 0.08, f: 520 - k * 50, to: 60, len: 0.12, vol: 0.18, wave: 'sawtooth' }); hiss(sfx, { t: 0.7, f: 1500, to: 60, type: 'lowpass', len: 0.9, vol: 0.7 }); },
    card: () => { hiss(sfx, { f: 700, type: 'bandpass', len: 0.09, vol: 0.9 }); tone(sfx, { t: 0.09, f: 120, to: 60, len: 0.09, vol: 0.6, wave: 'triangle' }); [0, 4, 7].forEach((d, k) => tone(sfx, { t: 0.18 + k * 0.06, f: freq(d, 1), len: 0.18, vol: 0.14, wave: 1 })); },
    build: ({ n }) => {   // workshop: parts rattle, a hammer, then a run that climbs higher with every stage
      for (let k = 0; k < 6; k++) hiss(sfx, { t: k * 0.045, f: 5200 - k * 500, type: 'bandpass', len: 0.06, vol: 0.3 });
      for (const t of [0.32, 0.46, 0.6]) { tone(sfx, { t, f: 1450, to: 900, len: 0.07, vol: 0.13 }); hiss(sfx, { t, f: 2600, type: 'bandpass', len: 0.05, vol: 0.5 }); }
      for (let k = 0; k <= n + 1; k++) tone(sfx, { t: 0.76 + k * 0.07, f: freq(k * 2, 0), len: k > n ? 0.6 : 0.12, vol: 0.16, wave: 1, vib: k > n });
    },
    mind: () => { for (let k = 0; k < 10; k++) tone(sfx, { t: k * 0.04, f: freq([0, 4, 7, 9, 2][k * 3 % 5], k % 2 ? 1 : 0), len: 0.04, vol: 0.1, wave: 0 }); tone(sfx, { f: 90, to: 360, len: 0.42, vol: 0.18, wave: 'triangle' }); },   // counts through the board
    surge: ({ n, end }) => {   // a run up, higher and longer with every step. Before the big one everything is pulled in
      if (end) { hiss(sfx, { f: 300, to: 6000, type: 'bandpass', len: 0.4, vol: 0.4 }); return tone(sfx, { f: 60, to: 480, len: 0.4, vol: 0.2, wave: 'sawtooth' }); }
      for (let k = 0; k < 3; k++) tone(sfx, { t: k * 0.035, f: freq(n * 2 + k * 2, 0), len: 0.07, vol: 0.12 + n * 0.01, wave: 1 });
      tone(sfx, { t: 0.1, f: 120 + n * 10, to: 34, len: 0.2 + n * 0.07, vol: 0.4 + n * 0.08, wave: 'triangle' });
    },
    sweep: () => { for (const t of [0, 0.17, 0.34]) hiss(sfx, { t, f: 1200, to: 4200, type: 'bandpass', len: 0.13, vol: 0.4 }); tone(sfx, { t: 0.45, f: freq(9, 1), len: 0.2, vol: 0.1, wave: 'sine' }); },
    rewind: () => { hiss(sfx, { f: 700, type: 'bandpass', len: 0.03, vol: 0.7 }); for (let k = 0; k < 9; k++) tone(sfx, { t: 0.03 + k * 0.035, f: 700 + (k * 5 % 4) * 230 + k * 60, to: 1500 + (k * 3 % 5) * 160, len: 0.034, vol: 0.09, wave: 'sawtooth' }); },   // spools squeal
    trainer: () => [0, 7, 12, 3, 10, 15, 0, 7, 12].forEach((d, k) => tone(sfx, { t: k * 0.055, f: 220 * 2 ** (d / 12), len: 0.05, vol: 0.12, wave: 1 })),   // menu of an old cheat module
    award: () => [4, 7, 6, 9, 11].forEach((d, k) => { tone(sfx, { t: k * 0.075, f: freq(d, 1), len: k === 4 ? 0.5 : 0.1, vol: 0.15, wave: 0, vib: k === 4 }); tone(sfx, { t: k * 0.075, f: freq(d, 0), len: 0.16, vol: 0.14, wave: 'triangle' }); }),
    mail: () => { hiss(sfx, { f: 1100, type: 'bandpass', len: 0.05, vol: 0.6 }); [4, 9].forEach((d, k) => tone(sfx, { t: 0.05 + k * 0.08, f: freq(d, 1), len: 0.16, vol: 0.14, wave: 'sine' })); },
    copy: () => { for (let k = 0; k < 3; k++) hiss(sfx, { t: k * 0.07, f: 2400 - k * 400, type: 'bandpass', len: 0.05, vol: 0.4 }); tone(sfx, { t: 0.2, f: freq(3, 0), len: 0.1, vol: 0.14 }); },
    popup: () => [7, 11].forEach((d, k) => tone(sfx, { t: k * 0.06, f: freq(d, 0), to: freq(d + 2, 0), len: 0.08, vol: 0.16, wave: 0 })),
    close: () => { tone(sfx, { f: freq(9, 0), to: freq(2, 0), len: 0.1, vol: 0.14, wave: 0 }); hiss(sfx, { t: 0.08, f: 1600, type: 'bandpass', len: 0.03, vol: 0.5 }); },
    trial: () => { tone(sfx, { f: 180, to: 1400, len: 0.5, vol: 0.12, wave: 'sine' }); [0, 2, 4, 7].forEach((d, k) => tone(sfx, { t: 0.3 + k * 0.06, f: freq(d, 1), len: 0.18, vol: 0.13, wave: 1 })); },   // a drive spins up
    expire: () => tone(sfx, { f: 900, to: 90, len: 0.45, vol: 0.13, wave: 'sine' }),
    flush: () => { hiss(sfx, { f: 500, to: 5000, type: 'bandpass', len: 0.6, vol: 0.5 }); for (let k = 0; k < 6; k++) tone(sfx, { t: k * 0.06, f: freq(k * 2, 0), len: 0.16, vol: 0.13, wave: 'sine' }); },
    phase: () => { tone(sfx, { f: 70, to: 30, len: 0.9, vol: 0.8, wave: 'triangle' }); [0, 1, 0, 6, 7].forEach((d, k) => { tone(sfx, { t: 0.15 + k * 0.14, f: freq(d, -1), len: k === 4 ? 0.7 : 0.13, vol: 0.22, wave: 'sawtooth' }); tone(sfx, { t: 0.15 + k * 0.14, f: freq(d, 0), len: k === 4 ? 0.7 : 0.13, vol: 0.14, wave: 1, vib: k === 4 }); }); },
    needles: ({ text, n }) => {   // dot matrix printer
      const back = n % 2 ? 0.94 : 1, STEP = 0.064, end = text.length * STEP;   // the way back sounds a bit lower
      tone(sfx, { f: 587 * back, len: end, vol: 0.035, wave: 0, flat: true }); tone(sfx, { f: 2349 * back, len: end, vol: 0.018, wave: 'square', flat: true });   // the motor of the carriage sings all the way
      [...text].forEach((c, k) => {
        if (c === ' ') return;
        const t = k * STEP, f = back * [1047, 1319, 1175, 1480, 1245][c.charCodeAt() % 5];
        tone(sfx, { t, f, len: 0.05, vol: 0.13, wave: 0, flat: true }); tone(sfx, { t, f: f * 2.76, len: 0.045, vol: 0.06, wave: 'square', flat: true });   // pins at full speed screech, one pitch per letter
        for (let h = 0; h < 4; h++) hiss(sfx, { t: t + h * 0.012, f: 3400 + h % 2 * 1500, type: 'bandpass', len: 0.008, vol: 1.3 });   // and hammer like nails on metal
      });
      for (let k = 0; k < 7; k++) { tone(sfx, { t: end + 0.03 + k * 0.017, f: 392 + k * 45, len: 0.013, vol: 0.12, wave: 0 }); hiss(sfx, { t: end + 0.03 + k * 0.017, f: 2200, type: 'bandpass', len: 0.008, vol: 0.7 }); }   // the paper moves up: zzip
      tone(sfx, { t: end + 0.16, f: 150, to: 60, len: 0.06, vol: 0.2, wave: 'triangle' });
    },
    ending: () => {   // the fever goes down: a slow fall, then a warm chord
      [11, 9, 10, 7, 8, 5, 4].forEach((d, k) => { tone(sfx, { t: k * 0.16, f: freq(d, 0), len: 0.3, vol: 0.18, wave: 1, vib: true }); tone(sfx, { t: k * 0.16 + 0.08, f: freq(d - 3, 0), len: 0.2, vol: 0.09, wave: 'sine' }); });
      [0, 4, 7, 9, 14].forEach((d, k) => tone(sfx, { t: 1.2 + k * 0.05, f: freq(d, 0), len: 1.6, vol: 0.13, wave: 'triangle' }));
      hiss(sfx, { t: 1.1, f: 4000, to: 500, type: 'bandpass', len: 1.2, vol: 0.16 });
    },
    boot: () => { tone(sfx, { f: 1000, len: 0.13, vol: 0.14 }); for (let k = 0; k < 7; k++) hiss(sfx, { t: 0.25 + k * 0.07 + (k % 3) * 0.02, f: 500 + (k * 7 % 5) * 160, type: 'bandpass', len: 0.045, vol: 0.7 }); },
  };
  return {
    start, apply, compose, next, choose, hide,
    get tracks() { return TRACKS.map(({ name }, n) => ({ name, on: now?.n === n, hidden: silent(n), last: !silent(n) && heard().length === 1 })); },
    play(name, arg = {}) { if (ctx?.state === 'running' && song && opts.sfx) FX[name](arg); },
    setHeat(v) { heat = v; if (ctx) fan.gain.setTargetAtTime(0.03 + v / 100 * 0.16, ctx.currentTime, 0.3); },
    sleep() { ctx?.suspend(); },   // until start()
    stopFan() { if (ctx) fan.gain.setTargetAtTime(0, ctx.currentTime, 0.3); },
  };
}
