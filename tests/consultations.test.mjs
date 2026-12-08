import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const source=(await readFile(new URL('../api/consultations.js',import.meta.url),'utf8')).replace("import { head, put } from '@vercel/blob';",'').replace('export default async function','return async function');
const base={name:'QA Example',firstName:'QA',lastName:'Example',email:'qa@example.com',phone:'+1 202 555 0143',service:'bookkeeping',plan:'bookkeeping:Core',situation:'Business owner',message:'Automated validation only',token:'90902bcd-322a-4e2f-8ff3-882a2fddce10'};
async function request(payload,put=async()=>{},head=async()=>{},extra={}){
 const handler=new Function('put','head',source)(put,head);
 const res={code:0,setHeader(){},status(code){this.code=code;return this},json(body){this.body=body;return this}};
 await handler({method:'POST',headers:{'content-type':'application/json',host:'jarvistax.vercel.app',origin:'https://jarvistax.vercel.app'},body:payload,...extra},res);return res;
}
test('all inquiry fields are saved privately with selected plan',async()=>{
 let saved;const r=await request(base,async(path,value,options)=>{saved={path,value:JSON.parse(value),options}});
 assert.equal(r.code,201);assert.equal(saved.value.phone,base.phone);assert.equal(saved.value.plan,'bookkeeping:Core');assert.equal(saved.value.message,base.message);assert.equal(saved.options.access,'private');assert.equal(saved.options.allowOverwrite,false);
});
test('invalid and spam requests do not write records',async()=>{
 for(const mutation of [{email:'bad'},{service:'unsupported'},{phone:'-------'},{website:'spam'},{message:'x'.repeat(2001)}]){const r=await request({...base,...mutation},()=>assert.fail('unexpected write'));assert.equal(r.code,400)}
});
test('storage failure is reported and a committed retry succeeds',async()=>{
 const fail=async()=>{throw Error('offline')};assert.equal((await request(base,fail,fail)).code,503);assert.equal((await request(base,fail,async()=>({}))).code,201);
});
test('cross-origin request rejected',async()=>{assert.equal((await request(base,()=>assert.fail(),async()=>{},{headers:{origin:'https://example.com',host:'jarvistax.vercel.app'}})).code,403)});
