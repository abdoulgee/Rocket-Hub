import { NETWORKS, json, pipeline, dayKey, isAdmin, hashToNumbers } from '../../_lib.js';
export async function onRequest({request,env}){
  if(!await isAdmin(request,env))return json({error:'Not logged in'},401);
  const days=Array.from({length:14},(_,i)=>dayKey(13-i));
  try{
    const r=await pipeline(env,[['GET','tot:v'],['GET','tot:c'],['PFCOUNT','u:all'],['PFCOUNT','cu:all'],['HGETALL','net'],['HGETALL','srcv'],['HGETALL','srcc'],['LRANGE','ev',0,199],...days.map(d=>['HGETALL',`d:${d}`]),...days.map(d=>['PFCOUNT',`u:${d}`])]);
    const[views,clicks,uniques,clickers,net,srcv,srcc,ev]=r,dayHashes=r.slice(8,22).map(hashToNumbers),dayUniques=r.slice(22),sv=hashToNumbers(srcv),sc=hashToNumbers(srcc),sources=[...new Set([...Object.keys(sv),...Object.keys(sc)])].map(source=>({source,visits:sv[source]||0,clicks:sc[source]||0})).sort((a,b)=>b.visits-a.visits).slice(0,10),n=hashToNumbers(net);
    return json({storage:'redis',totals:{views:Number(views)||0,clicks:Number(clicks)||0,uniques:Number(uniques)||0,clickers:Number(clickers)||0},networks:Object.fromEntries(NETWORKS.map(k=>[k,n[k]||0])),daily:days.map((day,i)=>({day,views:dayHashes[i].v||0,uniques:Number(dayUniques[i])||0,clicks:dayHashes[i].c||0,...Object.fromEntries(NETWORKS.map(k=>[k,dayHashes[i][k]||0]))})),sources,events:(ev||[]).map(e=>{try{return JSON.parse(e)}catch{return null}}).filter(Boolean)},200,{'Cache-Control':'no-store'});
  }catch(e){console.error('stats failed',e);return json({error:'Could not load stats: '+e.message},500);}
}
