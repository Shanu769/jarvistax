import {test} from 'node:test';
import {readGuides} from '../scripts/read-guides.mjs';
import assert from 'node:assert/strict';
import {cp,mkdir,mkdtemp,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
const root=fileURLToPath(new URL('../',import.meta.url));
test('branded entry pages have accurate consultation and crawlable logo signals',async()=>{
 const tmp=await mkdtemp(join(tmpdir(),'jarvis-brand-'));
 try {
  for(const dir of ['content','scripts'])await cp(join(root,dir),join(tmp,dir),{recursive:true});
  await mkdir(join(tmp,'ui'));await cp(join(root,'ui/tax-engine.mjs'),join(tmp,'ui/tax-engine.mjs'));
  execFileSync(process.execPath,['scripts/build-pages.mjs'],{cwd:tmp});
  const read=path=>readFile(join(tmp,'ui',path),'utf8');
  const home=await read('index.html'),about=await read('about.html'),contact=await read('contact.html'),logo=await read('jarvis-icon.svg');
  assert.match(home,/<h1>US tax filing, <em>with a clear plan\.<\/em><\/h1>/);
  assert.match(home,/One team for all your financial needs/);
  assert.match(home,/google-site-verification/);
  assert.match(home,/rel="icon" type="image\/svg\+xml" sizes="any" href="\/jarvis-icon.svg"/);
  assert.match(logo,/width="192" height="192"/);
  const org=JSON.parse(home.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)[1])['@graph'].find(o=>o['@type']==='Organization');
  assert.equal(org.logo.url,'https://jarvistax.vercel.app/jarvis-icon.svg');
  assert.equal(org.name,'Jarvis Global Advisory');
  assert.equal(org.alternateName,'Jarvis Tax');
  for(const html of [home,contact,about]){
    const graph=JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)[1])['@graph'];
    const websites=graph.filter(o=>o['@type']==='WebSite');
    assert.equal(websites.length,1);
    assert.deepEqual(websites[0].alternateName,['Jarvis Global Advisory']);
    assert.equal(websites[0].name,'Jarvis Tax');
    assert.equal(websites[0].url,'https://jarvistax.vercel.app/');
    assert.equal(websites[0].publisher['@id'],org['@id']);
    assert.match(html,/<meta property="og:site_name" content="Jarvis Tax">/);
    assert.match(html,/<b>Jarvis Tax<\/b><small>GLOBAL ADVISORY<\/small>/);
  }
  assert.match(home,/Jarvis Tax, by Jarvis Global Advisory/);

  assert.match(about,/Know who is handling your return/);assert.match(about,/relevant qualifications and experience/);assert.match(contact,/request a preferred callback time and time zone/);
  for(const html of [home,contact,about])assert.match(html,/href="https:\/\/cal\.com\/jarvistax\/30min"/);
  const guides=await readGuides(join(tmp,'content'));
  const sitemap=await read('sitemap.xml');
  assert.equal((sitemap.match(/<loc>/g)||[]).length,guides.length+20);
  const directory=await read('resources/blogs.html');
  assert.ok(directory.includes(guides.length+' guides'));
  for(const g of guides)assert.ok(sitemap.includes('<loc>https://jarvistax.vercel.app/resources/blogs/'+g.slug+'</loc>'),g.slug);
  assert.match(await readFile(join(root,'ui/app.js'),'utf8'),/\['US tax filing,','with a clear plan\.'/);
 }finally{await rm(tmp,{recursive:true,force:true})}
});
