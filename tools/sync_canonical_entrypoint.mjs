/** Single source assembler for local development and offline distribution.
 * --serve reads current sources on every page reload; --list does not assemble.
 * --out writes one playable, --write refreshes tracked outputs, --check compares them.
 */
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {resolve,relative,isAbsolute,sep,dirname} from 'node:path';
import {createServer} from 'node:http';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const root=fileURLToPath(new URL('../',import.meta.url));
const templatePath='src/live/game.html';
const targets=['index.html','playables/KillTheKing_AK30_Amblemler_Korundu_Tam_Ekran_Arka_Plan.html'];
const mode=process.argv[2]||'--check';
if(!['--serve','--out','--write','--check','--list'].includes(mode))throw Error('Expected --serve, --out, --write, --check or --list');

function sourcePath(name){
 const path=resolve(root,name),rel=relative(root,path);
 if(isAbsolute(rel)||rel==='..'||rel.startsWith('..'+sep))throw Error('Invalid source path: '+name);
 const normalized=rel.split(sep).join('/');
 if(!normalized.startsWith('src/live/')&&normalized!=='vendor/three-r128.js')
  throw Error('Non-live source in canonical template: '+name);
 return path;
}
function readSource(name){return readFileSync(sourcePath(name),'utf8');}
// ES module declarations are used by Node; the offline browser retains the same classic scope.
function browserSource(name){
 const source=readSource(name);
 return name.endsWith('.mjs')?source.replace(/^[ \t]*(?:import|export)\b[^\r\n]* \/\/ KTK_MODULE_ONLY(?:\r?\n|$)/gm,''):source;
}
function orderedSources(name){
 if(!name.endsWith('.list'))throw Error('Expected source list: '+name);
 return readSource(name).split(/\r?\n/).map(line=>line.trim()).filter(line=>line&&!line.startsWith('#'));
}
function assemble(listOnly=false){
 const template=readSource(templatePath);
 const active=[templatePath];
 const placeholder=/\{\{KTK(_LIST)?:([^{}]+)\}\}/g;
 const html=template.replace(placeholder,(_,list,name)=>{
 sourcePath(name);
 if(list)active.push(name);
 const sources=list?orderedSources(name):[name];
 for(const source of sources){sourcePath(source);active.push(source);}
 return listOnly?'':sources.map(source=>{
  const code=browserSource(source);
  return list&&code&&!code.endsWith('\n')?code+'\n':code;
 }).join('');
});
 return {html,active:[...new Set(active)]};
}
function writePlayable(name,html){
 const target=resolve(root,name),rel=relative(root,target);
 if(!rel||isAbsolute(rel)||rel==='..'||rel.startsWith('..'+sep)||!rel.toLowerCase().endsWith('.html'))
  throw Error('Output must be an HTML path within the repository');
 // Do not overwrite the modular template or any other active source.
 if(rel.split(sep).join('/').startsWith('src/'))throw Error('Cannot overwrite source files');
 mkdirSync(dirname(target),{recursive:true});
 writeFileSync(target,html,'utf8');
 return target;
}
if(mode==='--serve'){
 const host='127.0.0.1',port=5173,url='http://'+host+':'+port+'/';
 const server=createServer((req,res)=>{
  const path=(req.url||'/').split('?')[0];
  if(req.method!=='GET'&&req.method!=='HEAD'){res.writeHead(405,{Allow:'GET, HEAD'});res.end();return;}
  if(path!=='/'&&path!=='/index.html'){res.writeHead(404);res.end();return;}
  try{
   const {html}=assemble();
   res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'});
   res.end(req.method==='HEAD'?undefined:html);
  }catch(error){
   console.error(error);
   res.writeHead(500,{'Content-Type':'text/plain; charset=utf-8','Cache-Control':'no-store'});
   res.end('Source assembly failed: '+error.message);
  }
 });
 server.on('error',error=>{console.error('Local server: '+error.message);process.exitCode=1;});
 server.listen(port,host,()=>{
  console.log('Kill the King: '+url+' (refresh after editing; Ctrl+C to stop)');
  if(process.argv.includes('--open')&&process.platform==='win32'){
   const browser=spawn('explorer.exe',[url],{detached:true,stdio:'ignore'});
   browser.on('error',()=>console.log('Open the URL above in Chrome or Edge.'));
   browser.unref();
  }
 });
}else if(mode==='--list'){
 console.log(assemble(true).active.join('\n'));
}else if(mode==='--out'){
 const out=process.argv[3];
 if(!out)throw Error('Expected an output HTML path');
 console.log('Playable: '+writePlayable(out,assemble().html));
}else{
 const {html}=assemble();
 if(mode==='--write'){
  for(const target of targets)writePlayable(target,html);
  console.log('Canonical HTML outputs updated');
 }else{
  for(const target of targets)if(readFileSync(resolve(root,target),'utf8')!==html)
   throw Error(target+' is outdated. Run node tools/sync_canonical_entrypoint.mjs --write');
  console.log('Canonical HTML outputs match source');
 }
}
