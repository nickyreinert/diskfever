// The line between two players of a duel. They meet in a room of the worker (see worker/index.js), then WebRTC connects them directly.
// Until that works, or where a network does not allow it, the messages go through the room.
const local = globalThis.location?.hostname === 'localhost';
export const SERVER = local ? 'ws://localhost:8787' : 'wss://pwned-duell.nyrt.workers.dev';   // address of the worker, starting with wss://. Empty: no duels
const STUN = [{ urls: 'stun:stun.cloudflare.com:3478' }], FULL = 4001, AGAIN = 4002;
const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', LENGTH = 6;   // none that look alike
export const newId = () => crypto.randomUUID().replaceAll('-', '');   // tells the room who is back
export const newCode = () => [...crypto.getRandomValues(new Uint8Array(LENGTH))].map(n => LETTERS[n % LETTERS.length]).join('');
export const cleanCode = text => { const code = String(text).trim().toUpperCase().split('=').at(-1); return new RegExp(`^[${LETTERS}]{${LENGTH}}$`).test(code) ? code : null; };   // a code, or a link with one

// first: tells whether this side calls the other one for a direct line. on: { open: the room answers, peer: both are here, also after a break, data: a message came, kept: the game in turns the room holds, full: two others are in this room }
export function connect(code, id, first, on) {
  let ws, pc, channel, there = false, left = false, asleep = false, retry, early = [];
  const direct = () => channel?.readyState === 'open' && pc.connectionState === 'connected', online = () => ws?.readyState === WebSocket.OPEN;
  const post = m => { if (online()) ws.send(JSON.stringify(m)); };
  const hear = c => { channel = c; c.onmessage = e => take(e.data); };
  function hangUp() { pc?.close(); pc = channel = null; early = []; }
  function dial() {
    hangUp();
    if (!globalThis.RTCPeerConnection) return;
    const mine = pc = new RTCPeerConnection({ iceServers: STUN });
    mine.onicecandidate = e => { if (e.candidate && pc === mine) post({ ice: e.candidate }); };
    mine.ondatachannel = e => hear(e.channel);
    if (first()) { hear(mine.createDataChannel('duel')); mine.setLocalDescription().then(() => { if (pc === mine) post({ sdp: mine.localDescription }); }).catch(() => {}); }
  }
  async function signal({ sdp, ice }) {
    const mine = pc;
    if (!mine) return;
    try {
      if (ice) return mine.remoteDescription ? await mine.addIceCandidate(ice) : void early.push(ice);
      await mine.setRemoteDescription(sdp);
      for (const c of early.splice(0)) await mine.addIceCandidate(c);
      if (sdp.type === 'offer') { await mine.setLocalDescription(); if (pc === mine) post({ sdp: mine.localDescription }); }
    } catch { /* no direct line then, the room carries the messages */ }
  }
  function take(text) {
    if (left || text === 'pong') return;
    let m;
    try { m = JSON.parse(text); } catch { return; }
    if (m?.room === 'peer') { there = true; dial(); on.peer(); } else if (m?.room === 'gone') there = false; else if (m?.room === 'kept') on.kept(m.game);
    else if (m?.sdp || m?.ice) signal(m); else on.data(m);
  }
  function call() {
    clearTimeout(retry);
    if (left || asleep || online()) return;
    const mine = ws = new WebSocket(`${SERVER}/${code}?id=${id}`);
    mine.onopen = () => { if (ws === mine) on.open(); };
    mine.onmessage = e => take(e.data);
    mine.onclose = e => {
      if (left || ws !== mine || e.code === AGAIN) return;
      there = false;
      if (e.code === FULL) { hang(); on.full(); } else retry = setTimeout(call, 1000);
    };
  }
  const beat = setInterval(() => { if (online()) ws.send('ping'); }, 30000);
  function hang() { left = true; clearTimeout(retry); clearInterval(beat); hangUp(); ws.close(); }
  function sleep() { asleep = true; there = false; hangUp(); ws.close(); }   // the room has to know that nobody looks, or it would not send a notification
  function wake() { asleep = false; call(); }
  call();
  return { hang, direct, sleep, wake, room: post, here: () => direct() || (online() && there), send: m => direct() ? channel.send(JSON.stringify(m)) : post(m) };
}
