import { json, noContent, readJson, pipeline, visitorMeta, isBot, cleanId, cleanSource, dayKey, device } from '../_lib.js';
export async function onRequestPost({ request, env }) {
  const meta = visitorMeta(request); if (isBot(meta.ua)) return noContent();
  const body = await readJson(request), vid = cleanId(body.v) || cleanId(meta.ip) || 'anon', source = cleanSource(body.s), day = dayKey();
  const event = JSON.stringify({ t:'v', ts:Date.now(), s:source, d:device(meta.ua), c:meta.country, ci:meta.city, r:String(body.r||'').slice(0,80) });
  try { await pipeline(env, [['INCR','tot:v'],['HINCRBY',`d:${day}`,'v',1],['PFADD','u:all',vid],['PFADD',`u:${day}`,vid],['EXPIRE',`u:${day}`,120*864e2],['HINCRBY','srcv',source,1],['LPUSH','ev',event],['LTRIM','ev',0,499]]); }
  catch(e) { console.error('track failed',e); }
  return noContent();
}
export const onRequest = () => json({ error:'Method not allowed' },405,{ Allow:'POST' });
