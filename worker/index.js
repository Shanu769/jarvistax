// The build embeds these UI files in the single deployable Worker module.
const assets = /* EMBED_UI */ {};
const serviceIds = new Set(['personal','business','cross','planning','notice','review']);
const reply = (data,status) => Response.json(data,{status,headers:{'Cache-Control':'no-store'}});
export default {
  async fetch(request,env){
    const url=new URL(request.url);
    if(url.pathname==='/api/consultations'){
      if(request.method!=='POST')return reply({error:'Use POST'},405);
      const origin=request.headers.get('Origin');
      if(origin && origin!==url.origin)return reply({error:'Invalid origin'},403);
      if(!(request.headers.get('Content-Type')||'').startsWith('application/json'))return reply({error:'Use JSON'},415);
      let data;
      try{const payload=await request.text();if(payload.length>4096)return reply({error:'Request too large'},413);data=JSON.parse(payload)}catch{return reply({error:'Invalid request'},400)}
      const name=typeof data?.name==='string'?data.name.trim():'',email=typeof data?.email==='string'?data.email.trim():'';
      if(!name||name.length>100||email.length>254||!/^\S+@[^\s@]+\.[^\s@]+$/.test(email)||!serviceIds.has(data?.service)||!(/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(data?.token)))return reply({error:'Invalid contact details'},400);
      try{
        await env.DB.prepare('INSERT INTO consultation_requests (id,name,email,service,created_at) VALUES (?,?,?,?,?) ON CONFLICT(id) DO NOTHING').bind(data.token,name,email,data.service,new Date().toISOString()).run();
        return reply({reference:'JGA-'+data.token.slice(0,8).toUpperCase()},201);
      }catch{return reply({error:'Unable to save request'},503)}
    }
    if(!['GET','HEAD'].includes(request.method))return new Response('Method not allowed',{status:405});
    const asset=Object.hasOwn(assets,url.pathname)?assets[url.pathname]:null;
    if(!asset)return new Response('Not found',{status:404});
    return new Response(request.method==='HEAD'?null:asset[1],{headers:{'Content-Type':asset[0]+'; charset=utf-8','X-Content-Type-Options':'nosniff','Referrer-Policy':'strict-origin-when-cross-origin'}});
  }
};
