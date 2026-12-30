import { json, readJson, visitorMeta, pipeline, isAdmin, sessionCookie, clearCookie } from '../../_lib.js';
export async function onRequest({ request, env }) {
  if(request.method==='GET')return json({ok:await isAdmin(request,env)},200,{'Cache-Control':'no-store'});
  if(request.method==='DELETE')return json({ok:true},200,{'Set-Cookie':clearCookie(request)});
  if(request.method!=='POST')return json({error:'Method not allowed'},405,{Allow:'GET, POST, DELETE'});
  const key=`rl:${visitorMeta(request).ip||'x'}`;let attempts=0;try{[attempts]=await pipeline(env,[['INCR',key],['EXPIRE',key,900]]);}catch(e){console.error('login rate limit failed',e);}
  if(attempts>10)return json({error:'Too many attempts. Try again in 15 minutes.'},429);
  const body=await readJson(request),user=env.ADMIN_USER||'admin',pass=env.ADMIN_PASS||'demo';
  if(body.user!==user||body.pass!==pass)return json({error:'Wrong username or password.'},401);
  return json({ok:true},200,{'Set-Cookie':await sessionCookie(request,env)});
}
