export const NETWORKS = ['mtn', 'airtel', 'glo'];
export const DEFAULT_CONFIG = { links: { mtn: '', airtel: '', glo: '' }, subscribers: 0, testimonials: [], priceNote: '' };

export const json = (data, status = 200, headers = {}) => new Response(JSON.stringify(data), {
  status, headers: { 'Content-Type': 'application/json; charset=utf-8', ...headers },
});
export const noContent = () => new Response(null, { status: 204 });
export const readJson = async (request) => { try { return await request.json(); } catch { return {}; } };

export async function pipeline(env, cmds) {
  const url = env.UPSTASH_REDIS_REST_URL || env.KV_REST_API_URL;
  const token = env.UPSTASH_REDIS_REST_TOKEN || env.KV_REST_API_TOKEN;
  if (!url || !token) throw new Error('Redis credentials are not configured');
  const res = await fetch(`${url.replace(/\/$/, '')}/pipeline`, {
    method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify(cmds),
  });
  if (!res.ok) throw new Error(`Redis HTTP ${res.status}`);
  const out = await res.json();
  return out.map((r) => { if (r.error) throw new Error(r.error); return r.result; });
}
export const cmd = async (env, ...args) => (await pipeline(env, [args]))[0];
export async function getConfig(env) {
  let saved = {};
  try { const raw = await cmd(env, 'GET', 'config'); saved = raw ? JSON.parse(raw) : {}; } catch {}
  return { ...DEFAULT_CONFIG, ...saved, links: { ...DEFAULT_CONFIG.links, ...(saved.links || {}) } };
}
export const query = (request) => Object.fromEntries(new URL(request.url).searchParams);
export const dayKey = (offset = 0) => new Date(Date.now() + 3600e3 - offset * 864e5).toISOString().slice(0, 10);
export const cleanSource = (s) => String(s || 'direct').toLowerCase().replace(/[^a-z0-9._-]/g, '').slice(0, 32) || 'direct';
export const cleanId = (s) => String(s || '').replace(/[^a-zA-Z0-9-]/g, '').slice(0, 40);
export const isBot = (ua = '') => /bot|crawl|spider|slurp|preview|facebookexternalhit|whatsapp|headless|lighthouse/i.test(ua);
export const device = (ua = '') => /iphone|ipad|ipod/i.test(ua) ? 'iPhone' : /android/i.test(ua) ? 'Android' : /windows|macintosh|linux|cros/i.test(ua) ? 'Desktop' : 'Other';
export function visitorMeta(request) {
  const h = request.headers;
  return { ua: h.get('user-agent') || '', ip: (h.get('cf-connecting-ip') || h.get('x-forwarded-for') || '').split(',')[0].trim(), country: h.get('cf-ipcountry') || '', city: h.get('cf-ipcity') || '' };
}
const COOKIE = 'rk_admin', MAX_AGE = 7 * 86400;
const enc = (s) => btoa(String.fromCharCode(...new TextEncoder().encode(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const dec = (s) => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - s.length % 4) % 4)), c => c.charCodeAt(0)));
const secretFor = (env) => env.ADMIN_SECRET || `rk:${env.ADMIN_USER || 'admin'}:${env.ADMIN_PASS || 'demo'}`;
async function sign(payload, secret) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = new Uint8Array(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(payload)));
  return btoa(String.fromCharCode(...sig)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
export async function isAdmin(request, env) {
  const token = (request.headers.get('cookie') || '').match(/(?:^|;\s*)rk_admin=([^;]+)/)?.[1];
  if (!token) return false;
  const [payload, signature] = token.split('.');
  if (!payload || !signature || signature !== await sign(payload, secretFor(env))) return false;
  try { return JSON.parse(dec(payload)).exp > Date.now(); } catch { return false; }
}
export async function sessionCookie(request, env) {
  const payload = enc(JSON.stringify({ u: env.ADMIN_USER || 'admin', exp: Date.now() + MAX_AGE * 1000 }));
  return `${COOKIE}=${payload}.${await sign(payload, secretFor(env))}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${MAX_AGE}${new URL(request.url).protocol === 'https:' ? '; Secure' : ''}`;
}
export const clearCookie = (request) => `${COOKIE}=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0${new URL(request.url).protocol === 'https:' ? '; Secure' : ''}`;
export const redirect = (to) => new Response(null, { status: 302, headers: { Location: to, 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer-when-downgrade' } });
export function hashToNumbers(flat) { const o = {}; for (let i = 0; i < (flat || []).length; i += 2) o[flat[i]] = Number(flat[i + 1]) || 0; return o; }
