/** Assemble the active game while preserving classic-script scope and source order.
 * --write refreshes both tracked standalone distributions; --check is read-only.
 * --list prints active source paths without assembling the game.
 */
import {readFileSync,writeFileSync} from 'node:fs';
import {resolve,relative,isAbsolute,sep} from 'node:path';
import {fileURLToPath} from 'node:url';

const root=fileURLToPath(new URL('../',import.meta.url));
const templatePath='src/live/game.html';
const targets=['index.html','playables/KillTheKing_AK30_Amblemler_Korundu_Tam_Ekran_Arka_Plan.html'];
const mode=process.argv[2]||'--check';
if(!['--write','--check','--list'].includes(mode))throw Error('Expected --write, --check or --list');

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
 return name.endsWith('.mjs')?source.replace(/^.* \/\/ KTK_MODULE_ONLY\r?\n/gm,''):source;
}
function orderedSources(name){
 if(!name.endsWith('.list'))throw Error('Expected source list: '+name);
 return readSource(name).split(/\r?\n/).map(line=>line.trim()).filter(line=>line&&!line.startsWith('#'));
}
const template=readSource(templatePath);
const active=[templatePath];
const placeholder=/\{\{KTK(_LIST)?:([^{}]+)\}\}/g;
const html=template.replace(placeholder,(_,list,name)=>{
 sourcePath(name);
 if(list)active.push(name);
 const sources=list?orderedSources(name):[name];
 for(const source of sources){sourcePath(source);active.push(source);}
 return mode==='--list'?'':sources.map(browserSource).join('');
});
if(mode==='--list'){
 console.log([...new Set(active)].join('\n'));
}else if(mode==='--write'){
 for(const target of targets)writeFileSync(resolve(root,target),html,'utf8');
 console.log('Canonical HTML outputs updated');
}else{
 for(const target of targets)if(readFileSync(resolve(root,target),'utf8')!==html)
  throw Error(target+' is outdated. Run node tools/sync_canonical_entrypoint.mjs --write');
 console.log('Canonical HTML outputs match source');
}
