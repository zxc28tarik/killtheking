/** Assemble the active native game without changing classic-script execution order.
 * --write refreshes both tracked standalone distributions; --check is read-only.
 */
import {readFileSync,writeFileSync} from 'node:fs';
import {resolve,relative,isAbsolute,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url));
const template=resolve(root,'src/live/game.html');
const targets=['index.html','playables/KillTheKing_AK30_Amblemler_Korundu_Tam_Ekran_Arka_Plan.html'];
const mode=process.argv[2]||'--check';
if(!['--write','--check'].includes(mode))throw Error('Expected --write or --check');
const html=readFileSync(template,'utf8').replace(/\{\{KTK:([^{}]+)\}\}/g,(_,name)=>{
 const path=resolve(root,name), rel=relative(root,path);
 if(isAbsolute(rel)||rel==='..'||rel.startsWith('../')||rel.startsWith('..\\'))throw Error('Invalid source path: '+name);
 // Canonical sources may never silently fall back to archived engines.
 const normalized=rel.split(sep).join('/');
 if(!normalized.startsWith('src/live/')&&normalized!=='vendor/three-r128.js')
  throw Error('Non-live source in canonical template: '+name);
 return readFileSync(path,'utf8');
});
if(mode==='--write'){
 for(const target of targets)writeFileSync(resolve(root,target),html,'utf8');
}else{
 for(const target of targets)if(readFileSync(resolve(root,target),'utf8')!==html)
  throw Error(target+' is outdated. Run node tools/sync_canonical_entrypoint.mjs --write');
}
console.log(mode==='--write'?'Canonical HTML outputs updated':'Canonical HTML outputs match source');
