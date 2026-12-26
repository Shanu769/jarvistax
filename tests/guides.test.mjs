import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile,cp,mkdtemp,writeFile,rm,readdir} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
import {readGuides} from '../scripts/read-guides.mjs';
const contentRoot=fileURLToPath(new URL('../content/',import.meta.url));

const content = async name => JSON.parse(await readFile(new URL('../content/'+name+'.json',import.meta.url),'utf8'));
const [guides, sources] = await Promise.all([readGuides(),content('references')]);

test('each guide has distinct content and a stable route',()=>{
  assert.ok(guides.length>=250);
  for(const field of ['title','slug','summary','detail','example','nextStep']){
    const values = guides.map(g=>g[field].trim().toLowerCase());
    assert.ok(values.every(Boolean),field);
    assert.equal(new Set(values).size,guides.length,field);
  }
  for(const g of guides){
    assert.match(g.slug,/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
    assert.equal(new Date(g.updated).toISOString().slice(0,10),g.updated);
  }
});

test('related guides and official references resolve in the catalog',()=>{
  const slugs = new Set(guides.map(g=>g.slug));
  for(const g of guides){
    assert.equal(new Set(g.related).size,2,g.slug);
    assert.ok(g.related.every(link=>link!==g.slug && slugs.has(link)),g.slug);
    assert.ok(g.sources.length>0,g.slug);
    for(const key of g.sources){
      const source = sources[key];
      assert.ok(source?.label.trim(),key);
      const url = new URL(source.url);
      assert.equal(url.protocol,'https:');
      assert.match(url.hostname,/(?:^|\.)(?:gov|gov\.in|taxadmin\.org)$/);
    }
  }
});

// A guide is an isolated, additive record, never a catalog replacement.
test('standalone guide loader leaves original catalog untouched and rejects collisions',async()=>{
 const tmp=await mkdtemp(join(tmpdir(),'jarvis-guide-addition-'));
 try{
  await cp(contentRoot,tmp,{recursive:true});
  const before=await readFile(join(tmp,'blogs.json'));
  const beforeRefs=await readFile(join(tmp,'references.json'));
  const base=JSON.parse(before);
  const loaded=await readGuides(tmp);
  const additions=await readdir(join(tmp,"guides"));
  assert.equal(loaded.length,base.length+additions.length);
  const slug='2026-ira-contribution-in-2027-roth-conversion-form-8606';
  const article=loaded.find(g=>g.slug===slug);
  assert.ok(article);
  const baseSlugs=new Set(base.map(g=>g.slug));
  assert.deepEqual(loaded.filter(g=>baseSlugs.has(g.slug)),base);
  assert.deepEqual(await readFile(join(tmp,'blogs.json')),before);
  assert.deepEqual(await readFile(join(tmp,'references.json')),beforeRefs);
  const path=join(tmp,'guides',slug+'.json');
  await writeFile(path,JSON.stringify({...article,slug:base[0].slug}));
  await assert.rejects(readGuides(tmp),/Duplicate or mismatched guide slug/);
  await writeFile(path,JSON.stringify({...article,sources:['not-an-approved-source']}));
  await assert.rejects(readGuides(tmp),/Invalid guide sources/);
  await writeFile(path,JSON.stringify({...article,related:['missing-guide','another-missing-guide']}));
  await assert.rejects(readGuides(tmp),/Unknown related guide/);
 }finally{await rm(tmp,{recursive:true,force:true})}
});
