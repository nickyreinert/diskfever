// Meeting point for duels: a room for each code, for two players at most. Whatever one sends goes to the other. Nothing is stored.
import { DurableObject } from 'cloudflare:workers';

const PATH = /^\/([A-Z2-9]{6})$/, ID = /^[a-z0-9]{8,32}$/, MAX = 16384;   // longest message
const FULL = 4001, AGAIN = 4002;   // why a connection was closed, see js/net.js

export default {
  async fetch(request, env) {
    const url = new URL(request.url), code = url.pathname.match(PATH)?.[1];
    if (request.headers.get('Upgrade') !== 'websocket') return new Response('Pwned duel', { status: 426 });
    if (!env.ORIGINS.split(' ').includes(request.headers.get('Origin'))) return new Response('Wrong origin', { status: 403 });
    if (!code || !ID.test(url.searchParams.get('id'))) return new Response('Wrong code', { status: 400 });
    return env.ROOMS.get(env.ROOMS.idFromName(code)).fetch(request);
  },
};

export class Room extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));   // keeps the line open without waking the room
  }
  open(except) { return this.ctx.getWebSockets().filter(ws => ws !== except && ws.readyState === WebSocket.OPEN); }
  idOf(ws) { return this.ctx.getTags(ws)[0]; }
  fetch(request) {
    const id = new URL(request.url).searchParams.get('id'), [client, server] = Object.values(new WebSocketPair());
    const others = this.open().filter(ws => this.idOf(ws) !== id);
    if (others.length > 1) { server.accept(); server.close(FULL, 'full'); return new Response(null, { status: 101, webSocket: client }); }
    for (const ws of this.ctx.getWebSockets(id)) ws.close(AGAIN, 'again');   // the same player came back before the old connection was noticed to be dead
    this.ctx.acceptWebSocket(server, [id]);
    if (others.length) for (const ws of [...others, server]) ws.send('{"room":"peer"}');
    return new Response(null, { status: 101, webSocket: client });
  }
  webSocketMessage(ws, text) {
    if (typeof text !== 'string' || text.length > MAX) return ws.close(1009, 'too long');
    for (const other of this.open(ws)) if (this.idOf(other) !== this.idOf(ws)) other.send(text);
  }
  webSocketClose(ws) {
    if (ws.readyState !== WebSocket.CLOSED) ws.close();   // answers the goodbye
    const rest = this.open(ws);
    if (!rest.some(other => this.idOf(other) === this.idOf(ws))) for (const other of rest) other.send('{"room":"gone"}');
  }
  webSocketError(ws) { this.webSocketClose(ws); }
}
