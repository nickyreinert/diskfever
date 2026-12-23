// Motion sensors: counts steps for a walk with Bello during the nap, and follows the phone when it writes in the air. Nothing is stored or sent.
export const STEPS = 100;
const RHYTHM = 4;   // so many steps in a row before they count: picking the phone up is no walk

// Feed it the acceleration with gravity (m/s²) and the time (ms), it returns the steps so far.
export function counter() {
  let last, base, wave = 0, low = true, step = -Infinity, row = 0, steps = 0;
  return (x, y, z, now) => {
    const m = Math.hypot(x, y, z), dt = last === undefined ? 0 : Math.min(200, now - last);
    last = now; base ??= m;
    base += (m - base) * (1 - Math.exp(-dt / 800));             // gravity, slowly
    wave += (m - base - wave) * (1 - Math.exp(-dt / 60));       // the bounce of each step, without the trembling
    if (wave < 0.2) low = true;
    if (low && wave > 0.9 && now - step > 280) {
      low = false;
      row = now - step < 1500 ? row + 1 : 1;
      step = now;
      if (row >= RHYTHM) steps += row === RHYTHM ? RHYTHM : 1;
    }
    return steps;
  };
}
export const canWalk = () => 'DeviceMotionEvent' in window && matchMedia('(pointer: coarse)').matches;
// Starts counting, has to be called from a tap: iPhones ask for permission. onStep(steps) for each change, fail() when there is no sensor. Returns a function that stops it.
export function walk(onStep, fail) {
  const count = counter();
  let steps = 0, alive = false, over = false, lock;
  const listen = ({ accelerationIncludingGravity: a, timeStamp }) => {
    if (a?.x == null) return;
    alive = true;
    const n = count(a.x, a.y, a.z, timeStamp);
    if (n !== steps) onStep(steps = n);
  };
  const stop = () => { over = true; removeEventListener('devicemotion', listen); lock?.release(); };
  (async () => {
    try { if (await (DeviceMotionEvent.requestPermission?.() ?? 'granted') !== 'granted') throw 0; } catch { if (!over) fail(); return; }
    if (over) return;
    addEventListener('devicemotion', listen);
    setTimeout(() => { if (!alive && !over) { stop(); fail(); } }, 2500);
    try { lock = await navigator.wakeLock.request('screen'); if (over) lock.release(); } catch { /* the screen may go dark, then the walk waits */ }
  })();
  return stop;
}

// ---------- Writing in the air ----------
const matrix = (a, b, c) => {   // angles of the sensor as a turn from the phone to the world
  const [ca, cb, cc] = [a, b, c].map(v => Math.cos(v * Math.PI / 180)), [sa, sb, sc] = [a, b, c].map(v => Math.sin(v * Math.PI / 180));
  return [[ca * cc - sa * sb * sc, -cb * sa, ca * sc + cc * sa * sb], [cc * sa + ca * sb * sc, ca * cb, sa * sc - ca * cc * sb], [-cb * sc, sb, cb * cc]];
};
// Feed it the three angles, it returns how far the back of the phone moved to the right and up since the last time, in degrees.
export function pointer() {
  let old;
  return (a, b, c, turned = 0) => {
    const now = matrix(a, b, c), was = old || now, back = k => -now.reduce((sum, row, r) => sum + was[r][k] * row[2], 0);   // seen from where the phone was
    old = now;
    const x = Math.atan2(back(0), -back(2)) * 180 / Math.PI, y = Math.atan2(back(1), -back(2)) * 180 / Math.PI, t = turned * Math.PI / 180;
    return [x * Math.cos(t) - y * Math.sin(t), x * Math.sin(t) + y * Math.cos(t)];
  };
}
// Like walk: call it from a tap. onMove(right, up) in degrees. Returns a function that stops it.
export function point(onMove, fail) {
  const moved = pointer();
  let alive = false, over = false;
  const listen = ({ alpha, beta, gamma }) => { if (beta === null) return; alive = true; onMove(...moved(alpha || 0, beta, gamma, screen.orientation?.angle)); };
  const stop = () => { over = true; removeEventListener('deviceorientation', listen); };
  (async () => {
    try { if (await (DeviceOrientationEvent.requestPermission?.() ?? 'granted') !== 'granted') throw 0; } catch { if (!over) fail(); return; }
    if (over) return;
    addEventListener('deviceorientation', listen);
    setTimeout(() => { if (!alive && !over) { stop(); fail(); } }, 2500);
  })();
  return stop;
}
