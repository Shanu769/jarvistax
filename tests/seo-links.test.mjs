import {test} from 'node:test';
import {readGuides} from '../scripts/read-guides.mjs';
import assert from 'node:assert/strict';
import {cp,mkdir,mkdtemp,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';

const root=fileURLToPath(new URL('../',import.meta.url));
const expected={
  individual:['first-time-filer-checklist','moving-between-states-during-the-year','form-1040-nr-filing-guide'],
  business:['single-member-llc-federal-filing','form-1065-filing-guide','form-1120-s-filing-guide'],
  'foreign-reporting':['fbar-aggregate-balance-calculation','fatca-form-8938-thresholds'],
  'indian-tax':['indian-itr-for-us-residents','nri-us-tax-filing-checklist'],
  bookkeeping:['catch-up-bookkeeping-before-filing','month-end-bookkeeping-checklist']
};
test('generated service pages and guides link to relevant existing canonical destinations',async()=>{
  const temp=await mkdtemp(join(tmpdir(),'jarvis-link-test-'));
  try {
    for(const dir of ['content','scripts'])await cp(join(root,dir),join(temp,dir),{recursive:true});
    await mkdir(join(temp,'ui'));
    await cp(join(root,'ui/tax-engine.mjs'),join(temp,'ui/tax-engine.mjs'));
    execFileSync(process.execPath,['scripts/build-pages.mjs'],{cwd:temp,env:{...process.env,SITE_URL:'https://jarvistax.vercel.app'}});
    const html=path=>readFile(join(temp,'ui',path.slice(1)+'.html'),'utf8');
    const catalog=JSON.parse(await readFile(join(temp,'content/catalog.json'),'utf8'));
    const sitemap=await readFile(join(temp,'ui/sitemap.xml'),'utf8');
    const expectedHeadings={individual:'US Individual Tax Filing',business:'US Small Business Tax Filing','foreign-reporting':'US Foreign Account &amp; FBAR Reporting','indian-tax':'US–India Tax Filing &amp; NRI Advisory',bookkeeping:'Small Business Bookkeeping &amp; Accounting'};
    const keywordDoc=await readFile(join(root,'docs/seo-keyword-map.md'),'utf8');
    const keywordPaths=[...keywordDoc.matchAll(/^\| \d+ \| [^|]+ \| P[123] \| [^|]+ \| (\/[^ ]*) \|$/gm)].map(m=>m[1]);
    assert.equal(keywordPaths.length,50);
    for(const path of keywordPaths)assert.ok(sitemap.includes('<loc>https://jarvistax.vercel.app'+path+'</loc>'),path);
    for(const [id,slugs] of Object.entries(expected)){
      const path='/services/'+id;
      const service=await html(path);
      assert.ok(service.includes('<title>'+expectedHeadings[id]+' · Jarvis Tax</title>'),id);
      assert.ok(service.includes('<h1>'+expectedHeadings[id]+'</h1>'),id);
      const description=service.match(/<meta name="description" content="([^"]+)"/ )?.[1];
      assert.ok(description&&description.length>80&&description.length<170,id);
      assert.ok(service.includes('<p>'+description+'</p>'),id);
      const linksSection=service.match(/<section class="section further" aria-label="Relevant tax guides">([\s\S]*?)<\/section>/)?.[1];
      assert.ok(linksSection,path);
      const links=[...linksSection.matchAll(/href="(\/resources\/blogs\/[^"]+)"/g)].map(m=>m[1]);
      assert.equal(new Set(links).size,6,path);
      for(const slug of slugs)assert.ok(links.includes('/resources/blogs/'+slug),slug);
      for(const link of links){
        assert.ok(sitemap.includes('<loc>https://jarvistax.vercel.app'+link+'</loc>'),link);
        assert.ok((await html(link)).includes('<link rel="canonical" href="https://jarvistax.vercel.app'+link+'">'),link);
      }
    }
    const blogs=await readGuides(join(temp,'content'));
    const pricing=JSON.parse(await readFile(join(temp,'content/pricing.json'),'utf8'));
    const settings=JSON.parse(await readFile(join(temp,'content/settings.json'),'utf8'));
    const serviceOverrides={'form-1040-nr-filing-guide':'individual','first-year-h-1b-tax-guide':'individual','form-1065-filing-guide':'business','fbar-aggregate-balance-calculation':'foreign-reporting','indian-itr-for-us-residents':'indian-tax','month-end-bookkeeping-checklist':'bookkeeping'};
    for(const b of blogs){
      const article=await html('/resources/blogs/'+b.slug);
      const sidebar=article.match(/<aside class="article-side">([\s\S]*?)<\/aside>/)?.[1];
      assert.ok(sidebar,b.slug);
      const links=[...sidebar.matchAll(/href="\/services\/([^"]+)"/g)].map(m=>m[1]);
      assert.equal(links.length,1,b.slug);
      assert.ok(catalog[links[0]],b.slug);
      const price=sidebar.match(/href="\/pricing\/([^"]+)"/)?.[1];
      const pick=sidebar.match(/data-pick="([^"]+)"/)?.[1];
      assert.equal(price,Object.hasOwn(pricing,links[0])?links[0]:'individual',b.slug);
      assert.ok(sidebar.includes('href="'+settings.booking+'"'),b.slug);
      assert.ok(links[0]==='individual'?['personal','planning'].includes(pick):links[0]===pick,b.slug);
      if(['foreign-reporting','indian-tax'].includes(links[0]))assert.ok(sidebar.includes('custom quote for this service'),b.slug);

      if(serviceOverrides[b.slug])assert.equal(links[0],serviceOverrides[b.slug],b.slug);
      assert.ok(sitemap.includes('<loc>https://jarvistax.vercel.app/services/'+links[0]+'</loc>'),b.slug);
    }
    const accounting=await html('/services/accounting');
    assert.ok(accounting.includes('<link rel="canonical" href="https://jarvistax.vercel.app/services/bookkeeping">'));
    assert.ok(!sitemap.includes('<loc>https://jarvistax.vercel.app/services/accounting</loc>'));
  } finally {await rm(temp,{recursive:true,force:true});}
});
