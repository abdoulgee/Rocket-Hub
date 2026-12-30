import { NETWORKS, DEFAULT_CONFIG, visitorMeta, isBot, cleanId, cleanSource, dayKey, device, pipeline, redirect } from '../_lib.js';
export async function onRequest({ request, env, params }) {
  const net=NETWORKS.includes(params.net)?params.net:null; if(!net)return redirect('/#networks');
  const url=new URL(request.url),meta=visitorMeta(request),bot=isBot(meta.ua),vid=cleanId(url.searchParams.get('v'))||cleanId(meta.ip)||'anon',source=cleanSource(url.searchParams.get('s')),clickId=crypto.randomUUID().replace(/-/g,'').slice(0,16),day=dayKey();
  const cmds=[['GET','config']];
  if(!bot)cmds.push(['INCR','tot:c'],['HINCRBY',`d:${day}`,'c',1],['HINCRBY',`d:${day}`,net,1],['HINCRBY','net',net,1],['HINCRBY','srcc',source,1],['PFADD','cu:all',vid],['LPUSH','ev',JSON.stringify({t:'c',n:net,ts:Date.now(),s:source,d:device(meta.ua),c:meta.country,ci:meta.city,id:clickId})],['LTRIM','ev',0,499]);
  let link='';try{const[raw]=await pipeline(env,cmds);link=((raw?JSON.parse(raw):DEFAULT_CONFIG).links||{})[net]||'';}catch(e){console.error('go failed',e);}
  if(!/^https?:\/\//i.test(link))return redirect(`/?soon=${net}#networks`);
  return redirect(link.replaceAll('{clickid}',clickId).replaceAll('{source}',encodeURIComponent(source)));
}
