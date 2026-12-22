import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {calculateEstimate,sheetSummary} from '../ui/tax-engine.mjs';
const source=(await readFile(new URL('../api/consultations.js',import.meta.url),'utf8')).replace("import { head, put } from '@vercel/blob';",'').replace("import { calculateEstimate, sheetSummary } from '../ui/tax-engine.mjs';",'').replace('export const maxDuration = 60;','').replace('export default async function','return async function');
const base={name:'QA Example',firstName:'QA',lastName:'Example',email:'qa@example.com',phone:'+1 202 555 0143',service:'bookkeeping',plan:'bookkeeping:Core',situation:'Business owner',message:'Automated validation only',token:'90902bcd-322a-4e2f-8ff3-882a2fddce10'};
async function request(payload,put=async()=>{},head=async()=>{},extra={}){
 const handler=new Function('put','head','calculateEstimate','sheetSummary',source)(put,head,calculateEstimate,sheetSummary);
 const res={code:0,setHeader(){},status(code){this.code=code;return this},json(body){this.body=body;return this}};
 await handler({method:'POST',headers:{'content-type':'application/json',host:'jarvistax.vercel.app',origin:'https://jarvistax.vercel.app'},body:payload,...extra},res);return res;
}
const originalFetch=globalThis.fetch;
const originalUrl=process.env.GOOGLE_SHEET_WEBHOOK_URL;
const originalSecret=process.env.GOOGLE_SHEET_WEBHOOK_SECRET;
test.beforeEach(()=>{
 process.env.GOOGLE_SHEET_WEBHOOK_URL='https://script.google.test/macros/s/test/exec';
 process.env.GOOGLE_SHEET_WEBHOOK_SECRET='test-secret';
 globalThis.fetch=async()=>({ok:true,json:async()=>({ok:true})});
});
test.after(()=>{
 globalThis.fetch=originalFetch;
 if(originalUrl===undefined) delete process.env.GOOGLE_SHEET_WEBHOOK_URL; else process.env.GOOGLE_SHEET_WEBHOOK_URL=originalUrl;
 if(originalSecret===undefined) delete process.env.GOOGLE_SHEET_WEBHOOK_SECRET; else process.env.GOOGLE_SHEET_WEBHOOK_SECRET=originalSecret;
});
test('all inquiry fields are saved privately with selected plan',async()=>{
 let saved,synced;globalThis.fetch=async(url,options)=>{synced={url,body:JSON.parse(options.body)};return {ok:true,json:async()=>({ok:true})}};
 const r=await request(base,async(path,value,options)=>{saved={path,value:JSON.parse(value),options}});
 assert.equal(r.code,201);assert.equal(saved.value.phone,base.phone);assert.equal(saved.value.plan,'bookkeeping:Core');assert.equal(saved.value.message,base.message);assert.equal(saved.options.access,'private');assert.equal(saved.options.allowOverwrite,false);
 assert.equal(synced.body.submissionId,base.token);assert.equal(synced.body.secret,'test-secret');assert.equal(synced.body.email,base.email);
});
test('invalid and spam requests do not write records',async()=>{
 for(const mutation of [{email:'bad'},{service:'unsupported'},{phone:'-------'},{phone:''},{firstName:' '},{lastName:''},{website:'spam'},{message:'x'.repeat(2001)}]){const r=await request({...base,...mutation},()=>assert.fail('unexpected write'));assert.equal(r.code,400)}
});
test('storage failure is reported and a committed retry succeeds',async()=>{
 const fail=async()=>{throw Error('offline')};assert.equal((await request(base,fail,fail)).code,503);assert.equal((await request(base,fail,async()=>({}))).code,201);
});
test('cross-origin request rejected',async()=>{assert.equal((await request(base,()=>assert.fail(),async()=>{},{headers:{origin:'https://example.com',host:'jarvistax.vercel.app'}})).code,403)});
test('sheet sync retries once and reports a delayed confirmation',async()=>{
 let calls=0;globalThis.fetch=async()=>{calls+=1;throw Error('offline')};
 const r=await request(base);assert.equal(r.code,503);assert.equal(calls,2);
});
const estimate={year:2026,status:'single',state:'TX',wages:80000,ssWages:80000,medicareWages:80000,federalPaid:10000};
test('estimator is recalculated on server and synced through the existing sheet webhook',async()=>{
 let stored,synced;globalThis.fetch=async(url,options)=>{synced=JSON.parse(options.body);return {ok:true,json:async()=>({ok:true})}};
 const r=await request({...base,service:'planning',estimator:estimate,estimatorConsent:true,federalTax:0},async(path,value)=>{stored=JSON.parse(value)});
 assert.equal(r.code,201);assert.equal(stored.estimator.federalTax,8770);assert.equal(stored.estimator.input.wages,80000);assert.equal(stored.estimatorConsent,true);
 assert.equal(synced.phone,base.phone);assert.equal(synced.plan,'Tax estimator: quick');assert.match(synced.message,/Federal refund \(\+\) \/ balance due \(-\): 1230.00/);assert.equal(synced.submissionId,base.token);
 assert.ok(synced.message.length<=2000);assert.match(synced.message,/State refund/);
});
test('estimator rejects missing consent, missing phone, invalid numbers and dividend mismatches before writing',async()=>{
 for(const mutation of [{estimatorConsent:false},{phone:''},{estimator:{...estimate,wages:-1}},{estimator:{...estimate,dividends:10,qualifiedDividends:20}},{estimator:{...estimate,year:2025}}]){
  const r=await request({...base,service:'planning',estimator:estimate,estimatorConsent:true,...mutation},()=>assert.fail('Invalid estimate written'));assert.equal(r.code,400);
 }
});
test('all currently offered inquiry services use the same sheet flow',async()=>{
 for(const service of ['foreign-reporting','indian-tax'])assert.equal((await request({...base,service})).code,201);
});
