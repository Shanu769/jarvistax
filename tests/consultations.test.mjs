import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {calculateEstimate,sheetSummary} from '../ui/tax-engine.mjs';
const source=(await readFile(new URL('../api/consultations.js',import.meta.url),'utf8')).replace("import { get, put } from '@vercel/blob';",'').replace("import { calculateEstimate, sheetSummary } from '../ui/tax-engine.mjs';",'').replace('export const maxDuration = 60;','').replace('export default async function','return async function');
const base={name:'QA Example',firstName:'QA',lastName:'Example',email:'qa@example.com',phone:'+1 202 555 0143',service:'bookkeeping',plan:'bookkeeping:Core',situation:'Business owner',message:'Automated validation only',token:'90902bcd-322a-4e2f-8ff3-882a2fddce10'};
async function request(payload,put=async()=>{},get=async()=>{},extra={}){
 const handler=new Function('put','get','calculateEstimate','sheetSummary',source)(put,get,calculateEstimate,sheetSummary);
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
test('storage failure is reported without forwarding an unconfirmed record',async()=>{
 const fail=async()=>{throw Error('offline')}; let calls=0;
 globalThis.fetch=async()=>{calls++;return {ok:true,json:async()=>({ok:true})}};
 assert.equal((await request(base,fail,fail)).code,503);assert.equal(calls,0);
});
test('retry reads the original private record and syncs only that immutable request',async()=>{
 let saved,synced; const fail=async()=>{throw Error('exists')};
 await request({...base,attribution:{area:'home',analyticsOptIn:true,channel:'google'}},async(path,value)=>{saved=JSON.parse(value)});
 saved.created_at='2026-08-01T08:00:00.000Z';
 const read=async(path,options)=>{assert.equal(path,'consultations/'+base.token+'.json');assert.deepEqual(options,{access:'private',useCache:false});return {statusCode:200,stream:new Response(JSON.stringify(saved)).body}};
 globalThis.fetch=async(url,options)=>{synced=JSON.parse(options.body);return {ok:true,json:async()=>({ok:true})}};
 assert.equal((await request({...base,attribution:{area:'pricing'}},fail,read)).code,201);
 assert.equal(synced.submittedAt,saved.created_at);assert.equal(synced.message,base.message);
 assert.ok(!('attribution' in synced));
 let forwarded=0; globalThis.fetch=async()=>{forwarded++;return {ok:true,json:async()=>({ok:true})}};
 assert.equal((await request({...base,message:'changed inquiry'},fail,read)).code,409);
 assert.equal((await request({...base,email:'different@example.com'},fail,read)).code,409);
 assert.equal(forwarded,0);
});
test('only allowlisted private attribution is retained; webhook contract is unchanged',async()=>{
 let record,synced;
 const capture=async(path,value)=>{record=JSON.parse(value)};
 globalThis.fetch=async(url,options)=>{synced=JSON.parse(options.body);return {ok:true,json:async()=>({ok:true})}};
 assert.equal((await request({...base,attribution:{area:'blogs',analyticsOptIn:true,channel:'linkedin',rawUrl:'https://example.com?email=someone@example.com',utm:'private-tax-data'}},capture)).code,201);
 assert.deepEqual(record.attribution,{area:'blogs',channel:'linkedin'});
 assert.ok(!('attribution' in synced));assert.ok(!('source' in synced));
 assert.equal((await request({...base,attribution:{area:'contact',analyticsOptIn:false,channel:'google'}},capture)).code,201);
 assert.deepEqual(record.attribution,{area:'contact'});
 assert.equal((await request({...base,attribution:{area:'https://example.com/path',analyticsOptIn:true,channel:'PII@example.com'}},capture)).code,201);
 assert.equal(record.attribution,undefined);
});
test('cross-origin request rejected',async()=>{assert.equal((await request(base,()=>assert.fail(),async()=>{},{headers:{origin:'https://example.com',host:'jarvistax.vercel.app'}})).code,403)});
test('sheet sync retries once and reports a delayed confirmation',async()=>{
 let calls=0;globalThis.fetch=async()=>{calls+=1;throw Error('offline')};
 const r=await request(base);assert.equal(r.code,503);assert.equal(calls,2);
});
const estimate={year:2026,status:'single',state:'TX',wages:80000,ssWages:80000,medicareWages:80000,federalPaid:10000};
test('all estimator submissions are rejected before storage or sheet sync, including cached clients',async()=>{
 let reads=0,writes=0,forwards=0;
 globalThis.fetch=async()=>{forwards++;throw Error('unexpected network')};
 for(const value of [estimate,{...estimate,notes:'SYNTHETIC financial note'},null,undefined]){
  const r=await request({...base,service:'planning',estimator:value,estimatorConsent:true},async()=>{writes++},async()=>{reads++});
  assert.equal(r.code,409);assert.match(r.body.error,/paused for privacy/);
 }
 assert.deepEqual([reads,writes,forwards],[0,0,0]);
});
test('historic estimator UUID cannot be reused to forward previously stored figures',async()=>{
 const old={...base,id:base.token,created_at:'2026-12-01T00:00:00Z',estimator:{input:estimate},estimatorConsent:true};
 let forwarded=0;globalThis.fetch=async()=>{forwarded++;throw Error('unexpected network')};
 const r=await request(base,async()=>{throw Error('exists')},async()=>({statusCode:200,stream:new Response(JSON.stringify(old)).body}));
 assert.equal(r.code,409);assert.equal(forwarded,0);
});
test('local estimator has no contact form, submission request or tracking of entered figures',async()=>{
 const browser=await readFile(new URL('../ui/tax-estimator.js',import.meta.url),'utf8');
 const page=await readFile(new URL('../scripts/estimator-page.mjs',import.meta.url),'utf8');
 assert.doesNotMatch(browser,/\bfetch\s*\(|XMLHttpRequest|sendBeacon|localStorage|sessionStorage/);
 assert.doesNotMatch(page,/id="estimate-contact"|estimatorConsent/);
 assert.match(browser,/saved=\{result:r,reference:'LOCAL-/);
 assert.match(browser,/downloadPdf/);assert.match(page,/estimate-csv/);
});
test('all currently offered inquiry services use the same sheet flow',async()=>{
 for(const service of ['foreign-reporting','indian-tax'])assert.equal((await request({...base,service})).code,201);
});

