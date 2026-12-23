import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const app=await readFile(new URL('../ui/app.js',import.meta.url),'utf8');
const section=app.slice(app.indexOf('function leadAttribution()'),app.indexOf('function consultation('));
function setup({path='/pricing/business',search='',referrer='',optIn=false,fetch=async()=>({ok:true,status:201,json:async()=>({reference:'JGA-AABBCCDD'})})}={}){
 const location={pathname:path,search,origin:'https://jarvistax.vercel.app'};
 const document={referrer,createElement:()=>({})};
 const fields={firstName:field('QA'),lastName:field('Example'),email:field('qa@example.com'),phone:field('+1 202 555 0147'),service:field('business'),plan:field('business:Custom'),message:field('Synthetic QA'),situation:field('')};
 const required=Object.values(fields).slice(0,4),submit={disabled:false,textContent:''},status={textContent:''};
 const form={elements:fields,innerHTML:'initial',closest:()=>null,addEventListener(){},querySelector(selector){
  if(selector==='[type=submit]')return submit;if(selector==='[role=status]')return status;return null;
 },querySelectorAll(selector){if(selector==='[required]')return required;if(selector==='[data-audience]')return [];return Object.values(fields)}};
 class FormData { constructor(){return Object.entries(fields).filter(([,f])=>!f.disabled).map(([key,f])=>[key,f.value]);}}
 function field(value){return {value,validity:{valid:true},disabled:false,setCustomValidity(message){this.validity.valid=!message},addEventListener(){},setAttribute(){},after(){}}}
 const bindings=new Function('location','document','stored','crypto','FormData','fetch',section+'\nreturn {leadAttribution,wireForm};')(
 location,document,key=>key==='analytics-opt'&&optIn?'yes':null,{randomUUID:()=> 'aabbccdd-1234-4234-8234-123456789abc'},FormData,fetch);
 return {...bindings,fields,required,submit,status,form};
}
test('coarse area only without opt-in; known channel with consent, never raw referrer or query',()=>{
 const raw='?utm_source=google&email=private@example.com';
 const ref='https://www.google.com/search?q=secret';
 assert.deepEqual(setup({path:'/resources/blogs/private-page',search:raw,referrer:ref}).leadAttribution(),{area:'blogs'});
 assert.deepEqual(setup({path:'/resources/blogs/private-page',search:raw,referrer:ref,optIn:true}).leadAttribution(),{area:'blogs',analyticsOptIn:true,channel:'google'});
 assert.deepEqual(setup({search:'?utm_source=private@example.com',referrer:'https://www.linkedin.com/company/example?email=private@example.com',optIn:true}).leadAttribution(),{area:'pricing',analyticsOptIn:true,channel:'linkedin'});
 assert.deepEqual(setup({referrer:'https://google.com.example.org/path?secret=1',optIn:true}).leadAttribution(),{area:'pricing',analyticsOptIn:true,channel:'other-referral'});
});
test('quote form preserves original body and UUID when retrying unknown or delayed confirmation',async()=>{
 const bodies=[];
 const w=setup({search:'?utm_source=google',optIn:true,fetch:async(url,options)=>{
  assert.equal(url,'/api/consultations');bodies.push(JSON.parse(options.body));
  return bodies.length===1?{ok:false,status:503,json:async()=>({error:'Request saved, but confirmation is still processing. Please retry.'})}:{ok:true,status:201,json:async()=>({reference:'JGA-AABBCCDD'})};
 }});
 w.wireForm(w.form);
 assert.equal(w.submit.disabled,false);
 await w.form.onsubmit({preventDefault(){}});
 assert.equal(w.submit.disabled,false);assert.equal(w.submit.textContent,'Retry my inquiry');assert.match(w.status.textContent,/original details are preserved/);
 assert.ok(w.required.every(f=>f.disabled));
 w.fields.message.value='changed despite locked field';
 await w.form.onsubmit({preventDefault(){}});
 assert.equal(bodies.length,2);assert.deepEqual(bodies[0],bodies[1]);assert.equal(bodies[1].message,'Synthetic QA');
 assert.match(w.form.innerHTML,/Request received/);
});
test('quote form unlocks after definite validation rejection and accepts corrections',async()=>{
 const bodies=[];
 const w=setup({fetch:async(url,options)=>{
  assert.equal(url,'/api/consultations');bodies.push(JSON.parse(options.body));
  return bodies.length===1?{ok:false,status:400,json:async()=>({error:'Invalid inquiry field'})}:{ok:true,status:201,json:async()=>({reference:'JGA-AABBCCDD'})};
 }});
 w.wireForm(w.form);await w.form.onsubmit({preventDefault(){}});
 assert.ok(w.required.every(f=>!f.disabled));
 w.fields.message.value='corrected message';await w.form.onsubmit({preventDefault(){}});
 assert.equal(bodies.length,2);assert.equal(bodies[1].message,'corrected message');assert.equal(bodies[1].token,bodies[0].token);
});
test('combined first and last name length is validated before submission',()=>{
 const w=setup();w.fields.firstName.value='a'.repeat(60);w.fields.lastName.value='b'.repeat(60);
 w.wireForm(w.form);assert.equal(w.submit.disabled,true);
});
