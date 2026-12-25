// Meeting point for duels: a room for each code, for two players at most. Whatever one sends goes to the other.
// A room keeps two things for a while: the game in turns, and whom to call with a notification. Both go when nobody has touched them for some time.
import { DurableObject } from 'cloudflare:workers';
import { newKeys, call } from './push.js';

const PATH = /^\/([A-Z2-9]{6})$/, ID = /^[a-z0-9]{8,32}$/, MAX = 16384;   // longest message
const FULL = 4001, AGAIN = 4002;   // why a connection was closed, see js/net.js
const DAY = 86400000, WAIT = DAY, GAME = 14 * DAY;   // how long a room keeps who waits, and a game after its last turn
const KEYS = 'keys';   // the room that only holds the key for notifications. No code is that short

export default {
  async fetch(request, env) {
    const url = new URL(request.url), code = url.pathname.match(PATH)?.[1], origin = request.headers.get('Origin');
    if (!env.ORIGINS.split(' ').includes(origin)) return new Response('Pwned duel', { status: 403 });
    if (url.pathname === '/key') return new Response((await env.ROOMS.get(env.ROOMS.idFromName(KEYS)).keys()).open, { headers: { 'Access-Control-Allow-Origin': origin } });
    if (request.headers.get('Upgrade') !== 'websocket') return new Response('Pwned duel', { status: 426 });
    if (!code || !ID.test(url.searchParams.get('id'))) return new Response('Wrong code', { status: 400 });
    return env.ROOMS.get(env.ROOMS.idFromName(code)).fetch(request);
  },
};

export class Room extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));   // keeps the line open without waking the room
  }
  async keys() {
    const { storage } = this.ctx, old = await storage.get('keys');
    if (old) return old;
    const made = await newKeys();
    await storage.put('keys', made);
    return made;
  }
  open(except) { return this.ctx.getWebSockets().filter(ws => ws !== except && ws.readyState === WebSocket.OPEN); }
  idOf(ws) { return this.ctx.getTags(ws)[0]; }
  // subs: { id of a player: { endpoint, called: already told since the last visit } }. game: { ids: who has played in it, data }.
  async kept() { const { storage } = this.ctx; return { subs: await storage.get('subs') || {}, game: await storage.get('game') }; }
  async keep(what) {
    const { storage } = this.ctx;
    await storage.put(what);
    await storage.setAlarm(Date.now() + (await storage.get('game') ? GAME : WAIT));
  }
  async alarm() { await this.ctx.storage.deleteAll(); }

  async fetch(request) {
    const id = new URL(request.url).searchParams.get('id'), [client, server] = Object.values(new WebSocketPair()), { subs, game } = await this.kept();
    const others = this.open().filter(ws => this.idOf(ws) !== id), taken = new Set([...others.map(ws => this.idOf(ws)), ...Object.keys(subs), ...(game?.ids || [])]);
    taken.delete(id);
    if (taken.size > 1) { server.accept(); server.close(FULL, 'full'); return new Response(null, { status: 101, webSocket: client }); }
    for (const ws of this.ctx.getWebSockets(id)) ws.close(AGAIN, 'again');   // the same player came back before the old connection was noticed to be dead
    this.ctx.acceptWebSocket(server, [id]);
    if (subs[id]?.called) { subs[id].called = false; await this.keep({ subs }); }
    if (game) server.send(JSON.stringify({ room: 'kept', game: game.data }));
    if (others.length) for (const ws of [...others, server]) ws.send('{"room":"peer"}');
    else if (!game) this.ctx.waitUntil(this.tell(id));   // in turns there is only something to do after a move
    return new Response(null, { status: 101, webSocket: client });
  }
  async tell(from) {   // a notification for the other player, once until they come back
    const { subs } = await this.kept(), here = this.open().map(ws => this.idOf(ws)), id = Object.keys(subs).find(q => q !== from && !here.includes(q) && !subs[q].called);
    if (!id) return;
    const { endpoint } = subs[id], keys = await this.env.ROOMS.get(this.env.ROOMS.idFromName(KEYS)).keys(), gone = !await call(endpoint, keys, this.env.ORIGINS.split(' ')[0]);
    const now = (await this.kept()).subs;   // they may have come back in the meantime
    if (now[id]?.endpoint !== endpoint) return;
    if (gone) delete now[id]; else now[id].called = true;
    await this.keep({ subs: now });
  }
  async webSocketMessage(ws, text) {
    if (typeof text !== 'string' || text.length > MAX) return ws.close(1009, 'too long');
    if (text.startsWith('{"room":')) return this.order(ws, text);
    this.pass(ws, text);
  }
  pass(ws, text) { for (const other of this.open(ws)) if (this.idOf(other) !== this.idOf(ws)) other.send(text); }
  async order(ws, text) {   // for the room itself
    let m;
    try { m = JSON.parse(text); } catch { return; }
    const id = this.idOf(ws), { subs, game } = await this.kept();
    if (m.room === 'sub' && typeof m.endpoint === 'string') return this.keep({ subs: { ...subs, [id]: { endpoint: m.endpoint, called: false } } });
    if (m.room === 'quiet' && subs[id]) { delete subs[id]; return this.keep({ subs }); }
    if (m.room === 'clear') return void await this.ctx.storage.delete('game');
    if (m.room !== 'keep' || !Array.isArray(m.game?.acts)) return;
    if (game && game.data.seed === m.game.seed && game.data.acts.length >= m.game.acts.length) return ws.send(JSON.stringify({ room: 'kept', game: game.data }));   // nothing new in it, or both moved at once
    await this.keep({ game: { ids: [...new Set([...(game?.ids || []), id])], data: m.game } });
    this.pass(ws, JSON.stringify({ room: 'kept', game: m.game }));
    if (m.game.acts.length || game) await this.tell(id);   // not for the very first board, nobody else knows of it yet
  }
  webSocketClose(ws) {
    if (ws.readyState !== WebSocket.CLOSED) ws.close();   // answers the goodbye
    const rest = this.open(ws);
    if (!rest.some(other => this.idOf(other) === this.idOf(ws))) for (const other of rest) other.send('{"room":"gone"}');
  }
  webSocketError(ws) { this.webSocketClose(ws); }
}
