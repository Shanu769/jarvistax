import {test} from 'node:test';
import assert from 'node:assert/strict';
import {cp,mkdir,mkdtemp,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
const root=fileURLToPath(new URL('../',import.meta.url));
test('national state directory covers 50 states and DC, with canonical navigation and verified source structure',async()=>{
 const temp=await mkdtemp(join(tmpdir(),'jarvis-state-test-'));
 try{
  for(const dir of ['content','scripts'])await cp(join(root,dir),join(temp,dir),{recursive:true});
  await mkdir(join(temp,'ui'));
  await cp(join(root,'ui/tax-engine.mjs'),join(temp,'ui/tax-engine.mjs'));
  execFileSync(process.execPath,['scripts/build-pages.mjs'],{cwd:temp,env:{...process.env,SITE_URL:'https://jarvistax.vercel.app'}});
  const states=JSON.parse(await readFile(join(temp,'content/state-tax-resources.json'),'utf8'));
  const path='/resources/state-tax-filing';
  const html=await readFile(join(temp,'ui',path.slice(1)+'.html'),'utf8');
  assert.equal(states.length,51);
  const names='Alabama|Alaska|Arizona|Arkansas|California|Colorado|Connecticut|Delaware|District of Columbia|Florida|Georgia|Hawaii|Idaho|Illinois|Indiana|Iowa|Kansas|Kentucky|Louisiana|Maine|Maryland|Massachusetts|Michigan|Minnesota|Mississippi|Missouri|Montana|Nebraska|Nevada|New Hampshire|New Jersey|New Mexico|New York|North Carolina|North Dakota|Ohio|Oklahoma|Oregon|Pennsylvania|Rhode Island|South Carolina|South Dakota|Tennessee|Texas|Utah|Vermont|Virginia|Washington|West Virginia|Wisconsin|Wyoming'.split('|');
  assert.deepEqual(states.map(x=>x.state),names);
  const ids=[...html.matchAll(/<li class="state-card" id="state-([^"]+)"/g)].map(x=>x[1]);
  assert.equal(new Set(ids).size,51);
  for(const state of states){
   assert.ok(ids.includes(state.slug),state.state);
   assert.ok(html.includes('href="#state-'+state.slug+'"'),state.state);
   assert.equal(new URL(state.irs).hostname,'www.irs.gov');
   assert.ok(html.includes(state.irs),state.state);
   if(state.forms)assert.equal(new URL(state.forms).protocol,'https:');
   if(state.topicUrl){assert.equal(new URL(state.topicUrl).protocol,'https:');assert.ok(html.includes(state.topicUrl));}
  }
  assert.ok(html.includes('<link rel="canonical" href="https://jarvistax.vercel.app'+path+'">'));
  assert.ok(html.includes('<title>US State Tax Filing Guide: All 50 States · Jarvis Global Advisory</title>'));
  const sitemap=await readFile(join(temp,'ui/sitemap.xml'),'utf8');
  assert.equal(sitemap.split('<loc>https://jarvistax.vercel.app'+path+'</loc>').length,2);
  for(const f of ['index','resources','services/individual','services/business','resources/refund-payments','resources/blogs/first-time-filer-checklist','resources/blogs/moving-between-states-during-the-year']){
   const html=await readFile(join(temp,'ui',f+'.html'),'utf8');
   assert.ok(html.includes('href="'+path+'"'),f);
  }
  assert.ok(!/we file in all 50 states/i.test(html));
 }finally{await rm(temp,{recursive:true,force:true});}
});
