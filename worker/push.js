// Notifications (Web Push) without any content: the service worker of the game knows what to say, so the push service learns nothing.
const HOSTS = ['googleapis.com', 'google.com', 'mozilla.com', 'apple.com', 'windows.com'];   // the push services of the browsers. Nothing else is called
const CURVE = { name: 'ECDSA', namedCurve: 'P-256' };
const base = bytes => btoa(String.fromCharCode(...new Uint8Array(bytes))).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
const text = v => base(new TextEncoder().encode(JSON.stringify(v)));

export async function newKeys() {   // open: what the browser gets to see
  const pair = await crypto.subtle.generateKey(CURVE, true, ['sign', 'verify']);
  return { open: base(await crypto.subtle.exportKey('raw', pair.publicKey)), secret: await crypto.subtle.exportKey('jwk', pair.privateKey) };
}
export async function pass(endpoint, { open, secret }, page) {   // tells the push service who is calling
  const key = await crypto.subtle.importKey('jwk', secret, CURVE, false, ['sign']);
  const head = `${text({ typ: 'JWT', alg: 'ES256' })}.${text({ aud: new URL(endpoint).origin, exp: Math.floor(Date.now() / 1000) + 43200, sub: page })}`;
  return `vapid t=${head}.${base(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, new TextEncoder().encode(head)))}, k=${open}`;
}
export function known(endpoint) {
  try { const { protocol, hostname } = new URL(endpoint); return protocol === 'https:' && HOSTS.some(h => hostname === h || hostname.endsWith(`.${h}`)); } catch { return false; }
}
export async function call(endpoint, keys, page) {   // false: this address is no longer good
  if (!known(endpoint)) return false;
  const answer = await fetch(endpoint, { method: 'POST', headers: { Authorization: await pass(endpoint, keys, page), TTL: '86400', Urgency: 'high' } });
  if (!answer.ok) console.log('push', answer.status, await answer.text());
  return ![403, 404, 410].includes(answer.status);
}
