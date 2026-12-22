import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

const content = async name => JSON.parse(await readFile(new URL('../content/'+name+'.json',import.meta.url),'utf8'));
const [guides, sources] = await Promise.all([content('blogs'),content('references')]);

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
