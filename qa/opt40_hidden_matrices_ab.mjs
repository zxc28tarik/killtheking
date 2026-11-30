import {chromium} from 'playwright';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {yt01Launch,yt01Environment} from './yt01_benchmark_backend.mjs';
import {installCaptureGate,withStableFrame} from './final_capture.mjs';
const map='arena',classIdx=0;
const report={source:process.env.GITHUB_SHA??null,map,classIdx,method:'OPT40 render-only hidden player visual branch matrix traversal, exact RGBA and CPU-only comparison',errors:[],samples:[]};
const browser=await yt01Launch(chromium,process.env);
try{
 const p=await browser.newPage({viewport:{width:960,height:540},deviceScaleFactor:1});
 p.on('pageerror',e=>report.errors.push(e.stack||e.message));
 await installCaptureGate(p);
 await p.goto(pathToFileURL(resolve('index.html')).href);
 await p.waitForFunction(()=>window.ktkUI32Status?.().ready==='true',null,{timeout:45000});
 report.environment=await yt01Environment(p,process.env);
 await p.locator('[data-focus-map="arena"]').click();
 await p.locator('#fm-toggle-settings').click();
 await p.locator('#fm-quality').selectOption('medium');
 await p.locator('#fm-toggle-settings').click();
 await p.locator('[data-approved-class="'+classIdx+'"]:visible').click();
 await p.locator('#play-btn').click();
 await p.waitForFunction(()=>arenaMatch.phase==='playing'&&document.pointerLockElement===canvas,null,{timeout:60000});
 await withStableFrame(p,async()=>{
  Object.assign(report,await p.evaluate(()=>{
   if(THREE.REVISION!=='128'||viewmodels.length!==4||playerClassModels.length!==4)throw Error('unexpected visual layout');
   const gl=renderer.getContext(),w=gl.drawingBufferWidth,h=gl.drawingBufferHeight;
   const roots=[weaponHolder,playerCharGroup,...viewmodels,...playerClassModels];
   const expectedParents=[camera,scene,...viewmodels.map(()=>weaponHolder),...playerClassModels.map(()=>playerCharGroup)];
   const records=roots.map((o,i)=>({o,parent:expectedParents[i],original:o.updateMatrixWorld,nodes:0}));
   for(const r of records){r.o.traverse(()=>r.nodes++);if(r.o.parent!==r.parent)throw Error('unexpected parent');}
   let active=false,skips=0,nodes=0;
   for(const r of records)r.o.updateMatrixWorld=function(force){
    if(active&&this===r.o&&this.parent===r.parent&&this.visible===false){skips++;nodes+=r.nodes;return;}
    return r.original.call(this,force);
   };
   const originals={classIdx:player.classIdx,tps:player.isThirdPerson};
   const snapshot=()=>{
    const out=[];
    for(const root of [weaponHolder,playerCharGroup])root.traverseVisible(o=>out.push([o.id,...o.matrixWorld.elements]));
    return JSON.stringify(out);
   };
   const draw=enabled=>{
    skips=0;nodes=0;active=enabled;
    try{
     const t=performance.now();renderActiveMap();const submitMs=performance.now()-t;
     const pixels=new Uint8Array(w*h*4);gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
     if(gl.getError()!==gl.NO_ERROR)throw Error('readback error');
     return {pixels,submitMs,readbackMs:performance.now()-t,calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,skips,nodes,matrices:snapshot()};
    }finally{active=false;}
   };
   const diff=(a,b)=>{let pixels=0,max=0;for(let i=0;i<a.length;i+=4){let d=0;for(let j=0;j<4;j++)d=Math.max(d,Math.abs(a[i+j]-b[i+j]));if(d){pixels++;max=Math.max(max,d);}}return {pixels,max};};
   const samples=[];
   try{
    for(const tps of [false,true,false])for(let i=0;i<4;i++){
     if(player.isThirdPerson!==tps)window.toggleThirdPerson();
     window.selectClass(i);
     if(player.classIdx!==i||player.isThirdPerson!==tps)throw Error('class or view switch failed');
     // Candidate first after switch: no baseline traversal to pre-refresh matrices.
     const b=draw(true),a=draw(false),c=draw(false);
     const {pixels:ap,matrices:amx,...am}=a,{pixels:bp,matrices:bmx,...bm}=b,{pixels:cp,matrices:cmx,...cm}=c;
     if(amx!==bmx||amx!==cmx)throw Error('visible world matrices differ');
     // Explicit non-render matrix updates always retain original semantics.
     for(const r of records){r.o.updateMatrixWorld(true);}
     const timed=enabled=>{
      skips=0;nodes=0;active=enabled;const t=performance.now();
      try{for(let j=0;j<200;j++)scene.updateMatrixWorld(true);}
      finally{active=false;}
      return {ms:(performance.now()-t)/200,skips,nodes};
     };
     timed(false);timed(true);
     const base=[],candidate=[];
     for(let j=0;j<3;j++){base.push(timed(false));candidate.push(timed(true));candidate.push(timed(true));base.push(timed(false));}
     samples.push({name:(tps?'third':'first')+'-'+i,a:am,b:bm,c:cm,comparison:diff(ap,bp),repeat:diff(ap,cp),cpu:{base,candidate}});
    }
   }finally{
    active=false;
    for(const r of records)r.o.updateMatrixWorld=r.original;
    if(player.isThirdPerson!==originals.tps)window.toggleThirdPerson();
    window.selectClass(originals.classIdx);
    scene.updateMatrixWorld(true);
   }
   return {registered:records.length,samples};
  }));
 });
 assert.equal(report.samples.length,12);
 for(const s of report.samples){
  assert.equal(s.repeat.pixels,0,s.name+' unstable baseline');
  assert.equal(s.comparison.pixels,0,s.name+' visual mismatch');
  assert.equal(s.b.calls,s.a.calls);assert.equal(s.b.triangles,s.a.triangles);assert.ok(s.b.skips>0&&s.b.nodes>0);
 }
 assert.deepEqual(report.errors,[]);
}catch(e){report.failure=e.stack||String(e);}
finally{writeFileSync('opt40-hidden-matrices-evidence.json',JSON.stringify(report,null,2));console.log('OPT40',JSON.stringify(report));await browser.close();}
assert.ok(!report.failure,report.failure);
