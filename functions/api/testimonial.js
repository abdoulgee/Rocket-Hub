import { NETWORKS, DEFAULT_CONFIG, json, readJson, pipeline } from '../_lib.js';
export async function onRequestPost({ request, env }) {
  const { name, city, network, text } = await readJson(request);
  if (!name || !city || !network || !text) return json({ error:'Missing required fields' },400);
  if (!NETWORKS.includes(network)) return json({ error:'Invalid network' },400);
  const testimony = { name:String(name).trim().slice(0,40), city:String(city).trim().slice(0,40), network, text:String(text).trim().slice(0,280) };
  try {
    const [raw] = await pipeline(env,[['GET','config']]); let cfg={}; try { cfg=raw?JSON.parse(raw):{}; } catch {}
    await pipeline(env,[['SET','config',JSON.stringify({ ...DEFAULT_CONFIG,...cfg,testimonials:[...(Array.isArray(cfg.testimonials)?cfg.testimonials:[]),testimony] })]]);
    return json({ ok:true });
  } catch(e) { console.error('testimonial failed',e); return json({ error:'Failed to save testimony' },500); }
}
export const onRequest = () => json({ error:'Method not allowed' },405,{ Allow:'POST' });
