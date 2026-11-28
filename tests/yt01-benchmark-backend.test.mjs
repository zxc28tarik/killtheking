import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {yt01Quality,isSoftwareOrVirtual,yt01Launch,yt01Environment} from '../qa/yt01_benchmark_backend.mjs';
test('YT01 hardware mode never forces software rendering and rejects software identity',async()=>{
 let options;const chromium={launch:async o=>(options=o)};
 await yt01Launch(chromium,{KTK_BACKEND:'hardware',KTK_BROWSER:'msedge'});
 assert.equal(options.headless,false);assert.equal(options.channel,'msedge');assert.ok(!options.args.some(a=>/swiftshader/.test(a)));
 await yt01Launch(chromium,{});assert.ok(options.args.some(a=>/swiftshader/.test(a)));
 for(const name of [null,'','ANGLE (Google, Vulkan SwiftShader)','llvmpipe','Microsoft Basic Render Driver','VMware SVGA','virgl'])assert.equal(isSoftwareOrVirtual(name),true);
 const page={evaluate:async()=>({renderer:'SwiftShader'})};await assert.rejects(yt01Environment(page,{KTK_BACKEND:'hardware'}));
 const info=await yt01Environment({evaluate:async()=>({renderer:'ANGLE NVIDIA GeForce RTX 3060'})},{KTK_BACKEND:'hardware'});
 assert.equal(info.physicalDeviceVerified,false);
});
test('YT01 local and CI use the same natural long benchmark source and quality presets',()=>{
 for(const quality of ['low','medium','high'])assert.equal(yt01Quality(quality),quality);
 assert.throws(()=>yt01Quality('auto'));
 for(const [kind,workflow] of [['arena','arena_10min_benchmark'],['army','army_maps_10min_benchmark']]){
  const code=readFileSync(new URL('../qa/yt01_'+kind+'_10min.mjs',import.meta.url),'utf8');
  const yml=readFileSync(new URL('../.github/workflows/'+workflow+'.yml',import.meta.url),'utf8');
  assert.ok(yml.includes('node qa/yt01_'+kind+'_10min.mjs'));
  assert.match(code,/yt01Launch\(chromium,process\.env\)/);
  assert.match(code,/yt01Environment\(p,process\.env\)/);
  assert.match(code,/krunkerPerformanceReport\(\)/);
  assert.doesNotMatch(code,/#ui32-back/);
 }
});
