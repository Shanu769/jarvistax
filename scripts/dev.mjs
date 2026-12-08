import {createServer} from 'node:http';
import {readFileSync} from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import worker from '../dist/server/index.js';
const database=new DatabaseSync(':memory:');
database.exec(readFileSync(new URL('../drizzle/0000_consultations.sql',import.meta.url),'utf8'));
const DB={prepare(sql){return {bind(...values){return {run(){return database.prepare(sql).run(...values)}}}}}};
function arg(name,fallback){const i=process.argv.indexOf(name);return i<0?fallback:process.argv[i+1]}
createServer(async(req,res)=>{
  try{
    const chunks=[];for await(const part of req)chunks.push(part);
    const origin=req.headers.origin||'http://'+req.headers.host;
    const request=new Request(new URL(req.url,origin),{method:req.method,headers:req.headers,body:chunks.length?Buffer.concat(chunks):undefined});
    const reply=await worker.fetch(request,{DB});res.writeHead(reply.status,Object.fromEntries(reply.headers));res.end(await reply.text());
  }catch{res.writeHead(500).end()}
}).listen(Number(arg('--port','4173')),arg('--host','127.0.0.1'));
