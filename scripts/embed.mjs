import {readFile,writeFile,readdir} from 'node:fs/promises';
const assets={};
async function collect(dir){
 for(const entry of await readdir(dir,{withFileTypes:true})){
  const path=dir+'/'+entry.name;
  if(entry.isDirectory()){await collect(path);continue}
  const route=path.slice(2);
  const type=entry.name.endsWith('.html')?'text/html':entry.name.endsWith('.css')?'text/css':entry.name.endsWith('.js')?'text/javascript':entry.name.endsWith('.xml')?'application/xml':'application/json';
  const asset=[type,await readFile(path,'utf8')];assets[route]=asset;
  if(route.endsWith('.html'))assets[route.slice(0,-5)]=asset;
 }
}
await collect('ui');assets['/']=assets['/index.html'];
const code=await readFile('worker/index.js','utf8');
await writeFile('dist/server/index.js',code.replace('/* EMBED_UI */ {}',()=>JSON.stringify(assets)));
