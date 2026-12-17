// The GitHub token is stored encrypted: PBKDF2(username + password) -> AES-GCM.
const ITER = 600000;
const toB64 = (a) => { let s = ''; a.forEach((c) => { s += String.fromCharCode(c); }); return btoa(s); };
const fromB64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

async function deriveKey(user, pass, salt, iter) {
  const km = await crypto.subtle.importKey('raw', new TextEncoder().encode(user.trim().toLowerCase() + '\u0000' + pass), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: iter, hash: 'SHA-256' }, km, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}

export async function seal(obj, user, pass) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveKey(user, pass, salt, ITER);
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(JSON.stringify(obj)));
  return { v: 1, iter: ITER, salt: toB64(salt), iv: toB64(iv), data: toB64(new Uint8Array(ct)) };
}

export async function unseal(v, user, pass) {
  const iter = Math.min(Math.max(+v.iter || ITER, 100000), 2000000);
  const key = await deriveKey(user, pass, fromB64(v.salt), iter);
  const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: fromB64(v.iv) }, key, fromB64(v.data));
  return JSON.parse(new TextDecoder().decode(pt));
}
