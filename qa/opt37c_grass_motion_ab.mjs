import {chromium} from 'playwright';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {yt01Launch,yt01Environment} from './yt01_benchmark_backend.mjs';
import {installCaptureGate,withStableFrame} from './final_capture.mjs';
const report={source:process.env.GITHUB_SHA??null,method:'OPT37C moving camera and real grass regeneration; per-state exact RGBA; not natural FPS',samples:[],errors:[]};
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
   const cache=new Map(),boundsCache=new Map(),records=[];
   let extra;
   const frustum=new THREE.Frustum(),vp=new THREE.Matrix4(),local=new THREE.Matrix4(),world=new THREE.Matrix4(),box=new THREE.Box3();
   function restoreExtra(){
    for(const r of records){r.mesh.instanceMatrix=r.matrix;r.mesh.instanceColor=r.color;r.mesh.count=r.count;}
    records.length=0;
   }
   function prepareExtra(){
    const started=performance.now();
    extra={tested:0,omitted:0,copiedFloats:0,prepareMs:0,cacheBytes:0,boundsBytes:0,recomputedBounds:0,reusedBounds:0,reusedSelection:0,reusedUploads:0};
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
     let bc=boundsCache.get(mesh);
     const geomKey=[bounds.min.x,bounds.min.y,bounds.min.z,bounds.max.x,bounds.max.y,bounds.max.z];
     const same=(a,b)=>a&&a.length===b.length&&a.every((v,i)=>v===b[i]);
     if(!bc||bc.matrix!==matrix||bc.version!==matrix.version||bc.count!==count||bc.geometry!==mesh.geometry||
        !same(bc.world,mesh.matrixWorld.elements)||!same(bc.geomKey,geomKey)){
      const boxes=new Float64Array(count*6);
      for(let i=0;i<count;i++){
       mesh.getMatrixAt(i,local);world.multiplyMatrices(mesh.matrixWorld,local);
       if(!world.elements.every(Number.isFinite)){boxes[i*6]=NaN;continue;}
       box.copy(bounds).applyMatrix4(world).expandByScalar(.02);
       boxes.set([box.min.x,box.min.y,box.min.z,box.max.x,box.max.y,box.max.z],i*6);
      }
      bc={matrix,version:matrix.version,count,geometry:mesh.geometry,world:mesh.matrixWorld.elements.slice(),geomKey,boxes};
      boundsCache.set(mesh,bc);extra.recomputedBounds+=count;
     }else extra.reusedBounds+=count;
     let slots;
     if(same(bc.vp,vp.elements)){slots=bc.slots;extra.reusedSelection+=count;}
     else{
      slots=[];
      for(let i=0;i<count;i++){
       const k=i*6,a=bc.boxes;
       if(!Number.isFinite(a[k])){slots.push(i);continue;}
       box.min.set(a[k],a[k+1],a[k+2]);box.max.set(a[k+3],a[k+4],a[k+5]);
       if(frustum.intersectsBox(box))slots.push(i);
      }
      bc.vp=vp.elements.slice();bc.slots=slots;
     }
     extra.tested+=count;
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
     const reuse=entry.source===matrix&&entry.version===matrix.version&&entry.colorSource===color&&entry.colorVersion===color?.version&&same(entry.slots,slots);
     if(!reuse){
     for(let i=0;i<slots.length;i++){
      const s=slots[i];
      entry.matrix.array.set(matrix.array.subarray(s*16,s*16+16),i*16);
      if(color)entry.color.array.set(color.array.subarray(s*3,s*3+3),i*3);
     }
     extra.copiedFloats+=slots.length*(16+(color?3:0));
     entry.matrix.needsUpdate=true;if(color)entry.color.needsUpdate=true;
     entry.source=matrix;entry.version=matrix.version;entry.colorSource=color;entry.colorVersion=color?.version;entry.slots=slots.slice();
     }else extra.reusedUploads++;
     mesh.instanceMatrix=entry.matrix;mesh.instanceColor=entry.color;mesh.count=slots.length;
    }
    for(const e of cache.values())extra.cacheBytes+=e.matrix.array.byteLength+(e.color?.array.byteLength??0);
    for(const e of boundsCache.values())extra.boundsBytes+=e.boxes.byteLength;
    extra.prepareMs=performance.now()-started;
   }
   const experimental={
    prepare(){production.prepare();try{prepareExtra();}catch(e){restoreExtra();production.restore();throw e;}},
    restore(){try{restoreExtra();}finally{production.restore();}},
    status:()=>({...production.status(),extra:{...extra}})
   };
   const snapshot=()=>data.chunks.flatMap(c=>[c.simple,c.detail]).map(mesh=>({mesh,count:mesh.count,matrix:mesh.instanceMatrix,color:mesh.instanceColor,matrixBits:new Uint32Array(mesh.instanceMatrix.array.buffer).slice(),colorBits:mesh.instanceColor?new Uint32Array(mesh.instanceColor.array.buffer).slice():null,version:mesh.instanceMatrix.version,colorVersion:mesh.instanceColor?.version}));
   let source=snapshot();
   const before={remaining:arenaMatch.remaining,tick:meadowBattleState.tick,roster:meadowBattleState.soldiers.length};
   const verify=()=>{for(const r of source){
    if(r.mesh.count!==r.count||r.mesh.instanceMatrix!==r.matrix||r.mesh.instanceColor!==r.color||r.matrix.version!==r.version||r.color?.version!==r.colorVersion)throw Error('grass source identity/count/version changed');
    if(!new Uint32Array(r.matrix.array.buffer).every((v,i)=>v===r.matrixBits[i])||(r.color&&!new Uint32Array(r.color.array.buffer).every((v,i)=>v===r.colorBits[i])))throw Error('grass source bytes changed');
   }};
   const originalTileX=data.lastTileX,originalTileZ=data.lastTileZ;
   const centerX=(originalTileX+.5)*tileSize,centerZ=(originalTileZ+.5)*tileSize;
   const shifted=(dx,dz)=>pos.clone().add(new THREE.Vector3(dx*tileSize,0,dz*tileSize));
   const aimed=(yaw,pitch)=>rot.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch,yaw,0,'YXZ')));
   const views=[
    {name:'initial',position:pos.clone(),quaternion:rot.clone(),dx:0,dz:0},
    {name:'small-turn',position:pos.clone(),quaternion:aimed(.025,0),dx:0,dz:0},
    {name:'large-turn',position:pos.clone(),quaternion:aimed(.6,-.1),dx:0,dz:0},
    {name:'subtile-step',position:shifted(.2,.15),quaternion:aimed(.63,-.1),dx:0,dz:0},
    {name:'tile-crossing',position:shifted(1,0),quaternion:aimed(.65,-.1),dx:1,dz:0},
    {name:'diagonal-crossing',position:shifted(2,1),quaternion:aimed(1.2,-.2),dx:2,dz:1},
    {name:'reverse-crossing',position:shifted(-2,-1),quaternion:aimed(-.8,0),dx:-2,dz:-1},
    {name:'full-grid-shift',position:shifted(10,0),quaternion:rot.clone(),dx:10,dz:0},
    {name:'return',position:pos.clone(),quaternion:rot.clone(),dx:0,dz:0}
   ];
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
     camera.updateMatrixWorld(true);
     const regenerated=updateNearbyTuftsOptimized(root,meadowSpec,centerX+v.dx*tileSize,centerZ+v.dz*tileSize);
     const tiles=regenerated?data.lastRegeneratedTiles:0;
     source=snapshot();
     const a=draw(false),b=draw(true),b2=draw(true),c=draw(false);
     const {pixels:ap,...am}=a,{pixels:bp,...bm}=b,{pixels:b2p,...b2m}=b2,{pixels:cp,...cm}=c;
     out.push({name:v.name,regenerated,tiles,a:am,b:bm,b2:b2m,c:cm,repeat:diff(ap,cp),comparison:diff(ap,bp),candidateRepeat:diff(bp,b2p)});
    }
    const after={remaining:arenaMatch.remaining,tick:meadowBattleState.tick,roster:meadowBattleState.soldiers.length};
    if(JSON.stringify(before)!==JSON.stringify(after)||after.roster!==140)throw Error('game state changed');
   }finally{experimental.restore();updateNearbyTuftsOptimized(root,meadowSpec,centerX,centerZ);meadowGrassDrawCompaction=saved;meadowGrassDrawOwner=owner;camera.position.copy(pos);camera.quaternion.copy(rot);camera.updateMatrixWorld(true);cullGrassChunks(root,camera);}
   return out;
  });
 });
 assert.equal(report.samples.length,9);
 for(const s of report.samples){
  assert.equal(s.repeat.pixels,0,s.name+' baseline unstable');assert.equal(s.comparison.pixels,0,s.name+' cached instance culling changed pixels');assert.equal(s.candidateRepeat.pixels,0);
  assert.ok(s.b.triangles<=s.a.triangles);assert.equal(s.b.triangles,s.b2.triangles);assert.ok(s.b.calls<=s.a.calls);
  assert.ok(s.b.cache.extra.tested>=s.b.cache.extra.omitted);assert.equal(s.b.cache.extra.omitted,s.b2.cache.extra.omitted);
  assert.equal(s.b2.cache.extra.recomputedBounds,0);assert.equal(s.b2.cache.extra.copiedFloats,0);assert.equal(s.b2.cache.extra.reusedSelection,s.b2.cache.extra.tested);assert.ok(s.b2.cache.extra.boundsBytes<=144000);
  assert.ok(s.b2.cache.cacheBytes<=876000);assert.ok(s.b2.cache.extra.cacheBytes<=192000);
 }
 assert.ok(report.samples.some(s=>s.b.cache.extra.omitted>0),'no additional grass rejection');
 assert.ok(report.samples.some(s=>s.tiles>0&&s.b.cache.extra.recomputedBounds>0),'no observed regeneration invalidation');
 assert.ok(report.samples.some(s=>s.name==='small-turn'&&s.b.cache.extra.reusedSelection<s.b.cache.extra.tested),'moving camera did not invalidate selection');
 assert.ok(report.samples.some(s=>s.name==='small-turn'&&s.b.cache.extra.reusedBounds>0),'no bounds reuse during camera movement');
 assert.ok(report.samples.find(s=>s.name==='full-grid-shift').tiles===100,'expected all tiles regenerated');
 assert.deepEqual(report.errors,[]);
}catch(e){report.failure=e.stack||String(e);}
finally{writeFileSync('opt37c-grass-motion-evidence.json',JSON.stringify(report,null,2));console.log('OPT37C',JSON.stringify(report));await browser.close();}
assert.ok(!report.failure,report.failure);
