import { NETWORKS, json, readJson, cmd, getConfig, isAdmin } from '../../_lib.js';
const clip=(s,n)=>String(s??'').trim().slice(0,n);
export async function onRequest({request,env}){
  if(!await isAdmin(request,env))return json({error:'Not logged in'},401);
  if(request.method==='GET')return json(await getConfig(env),200,{'Cache-Control':'no-store'});
  if(request.method!=='PUT')return json({error:'Method not allowed'},405,{Allow:'GET, PUT'});
  const body=await readJson(request),errors={},links={};
  for(const n of NETWORKS){const v=clip(body.links?.[n],2000);if(v&&!/^https?:\/\/[^\s]+$/i.test(v))errors[n]='Must start with https:// and contain no spaces';links[n]=v;}
  if(Object.keys(errors).length)return json({error:'Fix the highlighted links',fields:errors},400);
  const cfg={links,subscribers:Math.max(0,Math.floor(Number(body.subscribers)||0)),priceNote:clip(body.priceNote,240),testimonials:(Array.isArray(body.testimonials)?body.testimonials:[]).map(t=>({name:clip(t.name,40),city:clip(t.city,40),network:NETWORKS.includes(t.network)?t.network:'',text:clip(t.text,280)})).filter(t=>t.name&&t.text).slice(0,12)};
  await cmd(env,'SET','config',JSON.stringify(cfg));return json(cfg);
}
