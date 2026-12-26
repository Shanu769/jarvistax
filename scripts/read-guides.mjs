import {readFile,readdir} from 'node:fs/promises';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';

const defaultContent=fileURLToPath(new URL('../content/',import.meta.url));
const required=['slug','category','title','summary','detail','example','sources','related','updated','nextStep'];
const optional=['nextHeading'];
const textFields=['slug','category','title','summary','detail','example','updated','nextStep'];
const slugPattern=/^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const normalize=value=>value.trim().toLowerCase();

// Keep the original catalog unchanged. Independent guide files are additive only.
export async function readGuides(contentDir=defaultContent){
 const read=async name=>JSON.parse(await readFile(join(contentDir,name),'utf8'));
 const [baseline,refs]=await Promise.all([read('blogs.json'),read('references.json')]);
 const dir=join(contentDir,'guides');
 let entries=[];
 try{entries=await readdir(dir,{withFileTypes:true})}catch(error){if(error.code!=='ENOENT')throw error}
 const categories=new Set(baseline.map(g=>g.category)), additions=[];
 const slugs=new Set(baseline.map(g=>g.slug));
 const fields=['title','summary','detail','example','nextStep'];
 const values=Object.fromEntries(fields.map(key=>[key,new Set(baseline.map(g=>normalize(g[key])))]));
 for(const entry of entries){
  if(!entry.isFile()||!entry.name.endsWith('.json')||!slugPattern.test(entry.name.slice(0,-5)))throw Error('Invalid guide file: '+entry.name);
  const g=await read('guides/'+entry.name);
  if(!g||Array.isArray(g)||Object.keys(g).some(k=>!required.includes(k)&&!optional.includes(k))||required.some(k=>!Object.hasOwn(g,k))||textFields.some(k=>typeof g[k]!=='string'||!g[k].trim())||optional.some(k=>Object.hasOwn(g,k)&&(typeof g[k]!=='string'||!g[k].trim())))throw Error('Invalid guide record: '+entry.name);
  if(g.slug!==entry.name.slice(0,-5)||slugs.has(g.slug))throw Error('Duplicate or mismatched guide slug: '+g.slug);
  if(!categories.has(g.category)||!/^\d{4}-\d{2}-\d{2}$/.test(g.updated)||!Number.isFinite(Date.parse(g.updated))||new Date(g.updated).toISOString().slice(0,10)!==g.updated)throw Error('Invalid guide category or date: '+g.slug);
  if(!Array.isArray(g.sources)||!g.sources.length||new Set(g.sources).size!==g.sources.length||g.sources.some(k=>typeof k!=='string'||!Object.hasOwn(refs,k)))throw Error('Invalid guide sources: '+g.slug);
  if(!Array.isArray(g.related)||g.related.length!==2||new Set(g.related).size!==2||g.related.some(k=>typeof k!=='string'||k===g.slug))throw Error('Invalid related guide identifiers: '+g.slug);
  for(const field of fields){const v=normalize(g[field]);if(values[field].has(v))throw Error('Duplicate '+field+': '+g.slug);values[field].add(v)}
  slugs.add(g.slug);additions.push(g);
 }
 for(const g of additions)if(g.related.some(k=>!slugs.has(k)))throw Error('Unknown related guide: '+g.slug);
 // Preserve the lead filing-season guide and relative order of all original articles.
 additions.sort((a,b)=>b.updated.localeCompare(a.updated)||a.slug.localeCompare(b.slug));
 return [baseline[0],...additions,...baseline.slice(1)];
}
