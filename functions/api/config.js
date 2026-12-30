import { NETWORKS, DEFAULT_CONFIG, json, pipeline } from '../_lib.js';
export async function onRequestGet({ env }) {
  let cfg = DEFAULT_CONFIG, claims = 0, recent = [];
  try {
    const [raw, tot, ev] = await pipeline(env, [['GET','config'],['GET','tot:c'],['LRANGE','ev',0,60]]);
    if (raw) cfg = { ...DEFAULT_CONFIG, ...JSON.parse(raw) };
    claims = Number(tot) || 0;
    recent = (ev || []).map((e) => { try { return JSON.parse(e); } catch { return null; } }).filter(e => e?.t === 'c').slice(0,6).map(e => ({ n:e.n, ts:e.ts, ci:e.ci || '' }));
  } catch (e) { console.error('config failed', e); }
  return json({ live: Object.fromEntries(NETWORKS.map(n => [n, Boolean((cfg.links || {})[n])])), subscribers:Number(cfg.subscribers)||0, claims, priceNote:cfg.priceNote||DEFAULT_CONFIG.priceNote, testimonials:Array.isArray(cfg.testimonials)?cfg.testimonials:[], recent }, 200, { 'Cache-Control':'public, max-age=0, s-maxage=20, stale-while-revalidate=120' });
}
