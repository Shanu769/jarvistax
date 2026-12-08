import {readdir,readFile,writeFile} from 'node:fs/promises';

const source=process.argv[2];
const output=process.argv[3];
if(!source||!output)throw new Error('Usage: node scripts/import-live-blogs.mjs <download-directory> <output-json>');

const match=(html,pattern,label)=>{
  const value=html.match(pattern)?.[1];
  if(!value)throw new Error('Missing '+label);
  return value.trim();
};

const files=(await readdir(source)).filter(file=>file.endsWith('.html')).sort();
const blogs=[];
for(const file of files){
  const html=await readFile(source+'/'+file,'utf8');
  const article=match(html,/<article>([\s\S]*?)<\/article>/,'article in '+file);
  const meta=match(article,/<div class="article-meta">([\s\S]*?)<\/div>/,'metadata in '+file);
  const body=article.slice(article.indexOf('</div>',article.indexOf('article-meta'))+6,article.indexOf('<aside class="article-note">')).trim();
  blogs.push({
    slug:file.slice(0,-5),
    category:match(article,/<div class="eyebrow">([\s\S]*?)<\/div>/,'category in '+file),
    title:match(article,/<h1>([\s\S]*?)<\/h1>/,'title in '+file),
    summary:match(article,/<p class="article-lead">([\s\S]*?)<\/p>/,'summary in '+file),
    read:meta.match(/·\s*([^·]+?read)(?:\s*·|$)/)?.[1]?.trim()||'6 min read',
    body
  });
}
await writeFile(output,JSON.stringify(blogs,null,2)+'\n');
console.log('Imported '+blogs.length+' blog guides.');
