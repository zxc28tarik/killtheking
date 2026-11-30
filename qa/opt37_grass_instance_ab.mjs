import {chromium} from 'playwright';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {yt01Launch,yt01Environment} from './yt01_benchmark_backend.mjs';
import {installCaptureGate,withStableFrame} from './final_capture.mjs';
const report={source:process.env.GITHUB_SHA??null,method:'OPT37 detail grass per-instance conservative bounds after production tile culling; frozen A/B/B/A exact RGBA; not natural FPS',samples:[],errors:[]};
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
  report.samples=await p.evaluate(()=>{
   const root=meadowDenseGrass,gl=renderer.getContext(),width=gl.drawingBufferWidth,height=gl.drawingBufferHeight;
   const data=root.userData,pos=camera.position.clone(),rot=camera.quaternion.clone(),tileSize=ArenaMeadowGrass.NEAR_TILE_SIZE;
   if(data.chunks.length!==25||!root.visible||!ktkMeshyGrassHero.visible)throw Error('missing live grass');
   const saved=meadowGrassDrawCompaction,owner=meadowGrassDrawOwner;
   const production=createGrassDrawCompaction(THREE,root);
   const cache=new Map(),records=[];
   let extra;
   const frustum=new THREE.Frustum(),vp=new THREE.Matrix4(),local=new THREE.Matrix4(),world=new THREE.Matrix4(),box=new THREE.Box3();
   function restoreExtra(){
    for(const r of records){r.mesh.instanceMatrix=r.matrix;r.mesh.instanceColor=r.color;r.mesh.count=r.count;}
    records.length=0;
   }
   function prepareExtra(){
    const started=performance.now();
    extra={tested:0,omitted:0,copiedFloats:0,prepareMs:0,cacheBytes:0};
    camera.updateMatrixWorld(true);
    vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    frustum.setFromProjectionMatrix(vp);
    for(const c of data.chunks){
     const mesh=c.detail;
     if(!mesh.visible||!mesh.count||mesh.castShadow||mesh.material.displacementMap)continue;
     const matrix=mesh.instanceMatrix,color=mesh.instanceColor,count=mesh.count;
     if(matrix.itemSize!==16||!(matrix.array instanceof Float32Array)||matrix.array.length<count*16||
      (color&&(color.itemSize!==3||!(color.array instanceof Float32Array)||color.array.length<count*3)))continue;
     mesh.updateWorldMatrix(true,false);
     if(!mesh.geometry.boundingBox)mesh.geometry.computeBoundingBox();
     const bounds=mesh.geometry.boundingBox;
     if(!bounds||bounds.isEmpty()||![bounds.min.x,bounds.min.y,bounds.min.z,bounds.max.x,bounds.max.y,bounds.max.z].every(Number.isFinite))continue;
     const slots=[];
     for(let i=0;i<count;i++){
      extra.tested++;
      mesh.getMatrixAt(i,local);world.multiplyMatrices(mesh.matrixWorld,local);
      if(!world.elements.every(Number.isFinite)){slots.push(i);continue;}
      box.copy(bounds).applyMatrix4(world).expandByScalar(.02);
      if(frustum.intersectsBox(box))slots.push(i);
     }
     if(slots.length===count)continue;
     records.push({mesh,matrix,color,count});extra.omitted+=count-slots.length;
     if(slots.every((s,i)=>s===i)){mesh.count=slots.length;continue;}
     let entry=cache.get(mesh);
     if(!entry){
      entry={matrix:new THREE.BufferAttribute(new Float32Array(matrix.array.length),16).setUsage(THREE.DynamicDrawUsage),
      color:color?new THREE.BufferAttribute(new Float32Array(color.array.length),3).setUsage(THREE.DynamicDrawUsage):null};
      cache.set(mesh,entry);
     }
     if(entry.matrix.array.length!==matrix.array.length||!!entry.color!==!!color||
       (color&&entry.color.array.length!==color.array.length)){records.pop();extra.omitted-=count-slots.length;continue;}
     for(let i=0;i<slots.length;i++){
      const s=slots[i];
      entry.matrix.array.set(matrix.array.subarray(s*16,s*16+16),i*16);
      if(color)entry.color.array.set(color.array.subarray(s*3,s*3+3),i*3);
     }
     extra.copiedFloats+=slots.length*(16+(color?3:0));
     entry.matrix.needsUpdate=true;if(color)entry.color.needsUpdate=true;
     mesh.instanceMatrix=entry.matrix;mesh.instanceColor=entry.color;mesh.count=slots.length;
    }
    for(const e of cache.values())extra.cacheBytes+=e.matrix.array.byteLength+(e.color?.array.byteLength??0);
    extra.prepareMs=performance.now()-started;
   }
   const experimental={
    prepare(){production.prepare();try{prepareExtra();}catch(e){restoreExtra();production.restore();throw e;}},
    restore(){try{restoreExtra();}finally{production.restore();}},
    status:()=>({...production.status(),extra:{...extra}})
   };
   const source=data.chunks.flatMap(c=>[c.simple,c.detail]).map(mesh=>({mesh,count:mesh.count,matrix:mesh.instanceMatrix,color:mesh.instanceColor,matrixBits:new Uint32Array(mesh.instanceMatrix.array.buffer).slice(),colorBits:mesh.instanceColor?new Uint32Array(mesh.instanceColor.array.buffer).slice():null,version:mesh.instanceMatrix.version,colorVersion:mesh.instanceColor?.version}));
   const before={remaining:arenaMatch.remaining,tick:meadowBattleState.tick,roster:meadowBattleState.soldiers.length};
   const verify=()=>{for(const r of source){
    if(r.mesh.count!==r.count||r.mesh.instanceMatrix!==r.matrix||r.mesh.instanceColor!==r.color||r.matrix.version!==r.version||r.color?.version!==r.colorVersion)throw Error('grass source identity/count/version changed');
    if(!new Uint32Array(r.matrix.array.buffer).every((v,i)=>v===r.matrixBits[i])||(r.color&&!new Uint32Array(r.color.array.buffer).every((v,i)=>v===r.colorBits[i])))throw Error('grass source bytes changed');
   }};
   const views=[{name:'normal',position:pos.clone(),quaternion:rot.clone()},{name:'turn',position:pos.clone(),target:pos.clone().add(new THREE.Vector3(1,0,0))},{name:'near-edge',position:pos.clone().add(new THREE.Vector3(tileSize*2,0,tileSize)),target:pos.clone()},{name:'downward',position:pos.clone().add(new THREE.Vector3(0,15,0)),target:pos.clone()}];
   const diff=(a,b)=>{let pixels=0,max=0;for(let i=0;i<a.length;i+=4){let d=0;for(let j=0;j<4;j++)d=Math.max(d,Math.abs(a[i+j]-b[i+j]));if(d){pixels++;max=Math.max(max,d);}}return {pixels,max};};
   const draw=optimized=>{
    meadowGrassDrawCompaction=optimized?experimental:production;meadowGrassDrawOwner=root;
    const started=performance.now();renderActiveMap();const submitMs=performance.now()-started;
    const pixels=new Uint8Array(width*height*4);gl.readPixels(0,0,width,height,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
    if(gl.getError()!==gl.NO_ERROR)throw Error('WebGL readback failed');
    const out={pixels,submitMs,readbackMs:performance.now()-started,calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,cache:optimized?experimental.status():production.status()};
    verify();return out;
   };
   const out=[];
   try{
    for(const v of views){
     camera.position.copy(v.position);if(v.quaternion)camera.quaternion.copy(v.quaternion);else camera.lookAt(v.target);
     camera.updateMatrixWorld(true);draw(false);draw(true);
     const a=draw(false),b=draw(true),b2=draw(true),c=draw(false);
     const {pixels:ap,...am}=a,{pixels:bp,...bm}=b,{pixels:b2p,...b2m}=b2,{pixels:cp,...cm}=c;
     out.push({name:v.name,a:am,b:bm,b2:b2m,c:cm,repeat:diff(ap,cp),comparison:diff(ap,bp),candidateRepeat:diff(bp,b2p)});
    }
    const after={remaining:arenaMatch.remaining,tick:meadowBattleState.tick,roster:meadowBattleState.soldiers.length};
    if(JSON.stringify(before)!==JSON.stringify(after)||after.roster!==140)throw Error('game state changed');
   }finally{experimental.restore();meadowGrassDrawCompaction=saved;meadowGrassDrawOwner=owner;camera.position.copy(pos);camera.quaternion.copy(rot);camera.updateMatrixWorld(true);cullGrassChunks(root,camera);}
   return out;
  });
 });
 assert.equal(report.samples.length,4);
 for(const s of report.samples){
  assert.equal(s.repeat.pixels,0,s.name+' baseline unstable');assert.equal(s.comparison.pixels,0,s.name+' cache changed pixels');assert.equal(s.candidateRepeat.pixels,0);
  assert.ok(s.b.triangles<=s.a.triangles);assert.equal(s.b.triangles,s.b2.triangles);assert.ok(s.b.calls<=s.a.calls);
  assert.ok(s.b.cache.extra.tested>=s.b.cache.extra.omitted);assert.equal(s.b.cache.extra.omitted,s.b2.cache.extra.omitted);
  assert.ok(s.b2.cache.cacheBytes<=876000);assert.ok(s.b2.cache.extra.cacheBytes<=192000);
 }
 assert.ok(report.samples.some(s=>s.b.cache.extra.omitted>0),'no additional grass rejection');
 assert.deepEqual(report.errors,[]);
}catch(e){report.failure=e.stack||String(e);}
finally{writeFileSync('opt37-grass-instance-evidence.json',JSON.stringify(report,null,2));console.log('OPT37',JSON.stringify(report));await browser.close();}
assert.ok(!report.failure,report.failure);
