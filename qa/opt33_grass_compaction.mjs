import {chromium} from 'playwright';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {yt01Launch,yt01Environment} from './yt01_benchmark_backend.mjs';
import {installCaptureGate,withStableFrame} from './final_capture.mjs';
import {grassDrawSelection,grassPackPrefix} from './opt33_grass_helpers.mjs';
const report={source:process.env.GITHUB_SHA??null,method:'QA-only same real Meadow scene; warmed A/B/A; remove exact zero scale and conservative offscreen tile slots; full RGBA readback; no natural FPS claim',samples:[],errors:[]};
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
 await p.locator('[data-focus-map="meadow"]:visible').click();
 await p.locator('[data-approved-class="0"]:visible').click();
 await p.locator('#play-btn').click();
 await p.waitForFunction(()=>arenaMatch.phase==='playing'&&document.pointerLockElement===canvas,null,{timeout:60000});
 await withStableFrame(p,async()=>{
  report.samples=await p.evaluate(({selectionSource,packSource})=>{
   const select=Function('return ('+selectionSource+')')(),pack=Function('return ('+packSource+')')();
   const root=meadowDenseGrass,data=root.userData,gl=renderer.getContext(),width=gl.drawingBufferWidth,height=gl.drawingBufferHeight;
   const pos=camera.position.clone(),rot=camera.quaternion.clone(),tileSize=ArenaMeadowGrass.NEAR_TILE_SIZE;
   const box=new THREE.Box3(),scratch=new Map();
   if(data.chunks.length!==25||!root.visible||!ktkMeshyGrassHero.visible)throw Error('missing live grass');
   const savedGrassCompactor=typeof meadowGrassDrawCompaction==='undefined'?null:meadowGrassDrawCompaction;
   const savedGrassOwner=typeof meadowGrassDrawOwner==='undefined'?null:meadowGrassDrawOwner;
   if(typeof createGrassDrawCompaction==='function'){meadowGrassDrawCompaction={prepare(){},restore(){}};meadowGrassDrawOwner=root;}
   const before={remaining:arenaMatch.remaining,tick:meadowBattleState.tick,roster:meadowBattleState.soldiers.length};
   const views=[{name:'normal',position:pos.clone(),quaternion:rot.clone()},{name:'turn',position:pos.clone(),target:pos.clone().add(new THREE.Vector3(1,0,0))},{name:'near-edge',position:pos.clone().add(new THREE.Vector3(tileSize*2,0,tileSize)),target:pos.clone()},{name:'downward',position:pos.clone().add(new THREE.Vector3(0,15,0)),target:pos.clone()}];
   const diff=(a,b)=>{let pixels=0,max=0;for(let i=0;i<a.length;i+=4){let d=0;for(let j=0;j<4;j++)d=Math.max(d,Math.abs(a[i+j]-b[i+j]));if(d){pixels++;max=Math.max(max,d);}}return {pixels,max};};
   const draw=candidate=>{
    cullGrassChunks(root,camera);
    const records=[],metrics={submitted:0,blocked:0,outside:0,triangleEstimate:0,compactionMs:0,restoreMs:0};
    const started=performance.now();
    try{
     for(const c of data.chunks){
      if(!c.simple.visible&&!c.detail.visible)continue;
      const tileVisible=c.tiles.map(t=>{
       if(!t)return true; // unknown tiles fail open
       box.min.set(t.x-1,-1,t.z-1);box.max.set(t.x+tileSize+1,2,t.z+tileSize+1);
       return data.frustum.intersectsBox(box);
      });
      for(const [mesh,tileSlots] of [[c.simple,90],[c.detail,30]]){
       if(!mesh.visible)continue;
       const count=mesh.count,attr=mesh.instanceMatrix,color=mesh.instanceColor;
       const r=candidate?select(attr.array,count,tileSlots,tileVisible):{slots:null,blocked:0,outside:0};
       const n=candidate?r.slots.length:count;
       metrics.submitted+=n;metrics.blocked+=r.blocked;metrics.outside+=r.outside;
       metrics.triangleEstimate+=n*(mesh.geometry.index?.count??mesh.geometry.attributes.position.count)/3;
       if(n===count)continue;
       let tmp=scratch.get(mesh);
       if(!tmp){tmp={matrix:new Float32Array(attr.array.length),color:color?new Float32Array(color.array.length):null};scratch.set(mesh,tmp);}
       const rec={mesh,count,visible:mesh.visible,attr,array:attr.array,color,colorArray:color?.array};
       records.push(rec);
       pack(attr.array,tmp.matrix,r.slots,16);attr.array=tmp.matrix;attr.updateRange.count=-1;attr.needsUpdate=true;
       if(color){pack(color.array,tmp.color,r.slots,3);color.array=tmp.color;color.updateRange.count=-1;color.needsUpdate=true;}
       mesh.count=n;if(!n)mesh.visible=false;
      }
     }
     metrics.compactionMs=performance.now()-started;
     const renderStart=performance.now();renderActiveMap();const submitMs=performance.now()-renderStart;
     const pixels=new Uint8Array(width*height*4);
     gl.readPixels(0,0,width,height,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
     if(gl.getError()!==gl.NO_ERROR)throw Error('WebGL readback failed');
     return {pixels,submitMs,readbackMs:performance.now()-renderStart,calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,metrics};
    }finally{
     const t=performance.now();
     for(const r of records){
      r.attr.array=r.array;r.attr.updateRange.count=-1;r.attr.needsUpdate=true;
      if(r.color){r.color.array=r.colorArray;r.color.updateRange.count=-1;r.color.needsUpdate=true;}
      r.mesh.count=r.count;r.mesh.visible=r.visible;
     }
     metrics.restoreMs=performance.now()-t;
    }
   };
   const out=[];
   try{
    for(const v of views){
     camera.position.copy(v.position);if(v.quaternion)camera.quaternion.copy(v.quaternion);else camera.lookAt(v.target);
     camera.updateMatrixWorld(true);
     draw(false);draw(true);
     const a=draw(false),b=draw(true),c=draw(false);
     const {pixels:ap,...am}=a,{pixels:bp,...bm}=b,{pixels:cp,...cm}=c;
     out.push({name:v.name,a:am,b:bm,c:cm,repeat:diff(ap,cp),comparison:diff(ap,bp)});
    }
    const after={remaining:arenaMatch.remaining,tick:meadowBattleState.tick,roster:meadowBattleState.soldiers.length};
    if(JSON.stringify(before)!==JSON.stringify(after)||after.roster!==140)throw Error('game state changed');
   }finally{if(typeof createGrassDrawCompaction==='function'){meadowGrassDrawCompaction=savedGrassCompactor;meadowGrassDrawOwner=savedGrassOwner;}camera.position.copy(pos);camera.quaternion.copy(rot);camera.updateMatrixWorld(true);cullGrassChunks(root,camera);}
   return out;
  },{selectionSource:grassDrawSelection.toString(),packSource:grassPackPrefix.toString()});
 });
 assert.equal(report.samples.length,4);
 for(const s of report.samples){
  assert.equal(s.repeat.pixels,0,s.name+' baseline unstable');
  assert.equal(s.comparison.pixels,0,s.name+' grass candidate changed pixels');
  assert.ok(s.b.metrics.triangleEstimate<=s.a.metrics.triangleEstimate);
  assert.equal(s.a.metrics.submitted-s.b.metrics.submitted,s.b.metrics.blocked+s.b.metrics.outside);
  assert.ok(s.b.triangles<=s.a.triangles);
 }
 assert.deepEqual(report.errors,[]);
}catch(e){report.failure=e.stack||String(e);}
finally{writeFileSync('opt33-grass-evidence.json',JSON.stringify(report,null,2));console.log('OPT33',JSON.stringify(report));await browser.close();}
assert.ok(!report.failure,report.failure);
