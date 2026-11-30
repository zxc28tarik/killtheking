import {chromium} from 'playwright';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {yt01Launch,yt01Environment} from './yt01_benchmark_backend.mjs';
import {installCaptureGate,withStableFrame} from './final_capture.mjs';
const map=process.env.KTK_MAP||'arena';
assert.ok(['arena','siege'].includes(map));
const report={source:process.env.GITHUB_SHA??null,map,method:'OPT38 static castle decorative batch world bounds; main and shadow independent native frustum culling; frozen exact RGBA, not FPS',errors:[],samples:[]};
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
 if(map==='siege')await p.locator('[data-focus-map="siege"]:visible').click();
 await p.locator('[data-approved-class="0"]:visible').click();
 await p.locator('#play-btn').click();
 await p.waitForFunction(()=>arenaMatch.phase==='playing'&&document.pointerLockElement===canvas,null,{timeout:60000});
 await withStableFrame(p,async()=>{
  Object.assign(report,await p.evaluate(map=>{
   if((nativeSiegeMode?'siege':meadowBattleMode?'meadow':'arena')!==map)throw Error('wrong map');
   const gl=renderer.getContext(),w=gl.drawingBufferWidth,h=gl.drawingBufferHeight;
   const pos=camera.position.clone(),rot=camera.quaternion.clone(),records=[];
   const local=new THREE.Matrix4(),box=new THREE.Box3(),union=new THREE.Box3();
   for(const mesh of castleMapData.visuals){
    if(mesh.name!=='OPT static decorative batch'||!mesh.isInstancedMesh||mesh.frustumCulled||!mesh.visible||
       !mesh.count||mesh.material.transparent||mesh.material.displacementMap||mesh.customDepthMaterial||
       mesh.customDistanceMaterial||mesh.geometry.morphAttributes.position?.length)continue;
    const g=mesh.geometry;
    if(!g.boundingBox)g.computeBoundingBox();
    if(!g.boundingBox||g.boundingBox.isEmpty())continue;
    union.makeEmpty();let safe=true;
    for(let i=0;i<mesh.count;i++){
     mesh.getMatrixAt(i,local);
     if(!local.elements.every(Number.isFinite)){safe=false;break;}
     union.union(box.copy(g.boundingBox).applyMatrix4(local));
    }
    if(!safe||union.isEmpty()||![...union.min.toArray(),...union.max.toArray()].every(Number.isFinite))continue;
    // Independent QA geometry, identical attributes and triangles, own batch-local bound.
    const probe=g.clone();probe.boundingBox=union.clone().expandByScalar(.02);
    probe.boundingSphere=probe.boundingBox.getBoundingSphere(new THREE.Sphere());
    records.push({mesh,g,probe,flag:mesh.frustumCulled,matrix:mesh.instanceMatrix,version:mesh.instanceMatrix.version,count:mesh.count});
   }
   const targets=new Set(records.map(r=>r.mesh));
   const set=enabled=>{for(const r of records){r.mesh.geometry=enabled?r.probe:r.g;r.mesh.frustumCulled=enabled?true:r.flag;}};
   const verify=()=>{for(const r of records){if(r.mesh.instanceMatrix!==r.matrix||r.matrix.version!==r.version||r.mesh.count!==r.count)throw Error('source instances changed');}};
   const originalDraw=renderer.renderBufferDirect;
   let calls;
   renderer.renderBufferDirect=function(cam,sc,geo,mat,obj,group){
    if(targets.has(obj)){if(cam===camera)calls.main++;else calls.shadow++;}
    return originalDraw.call(this,cam,sc,geo,mat,obj,group);
   };
   const draw=enabled=>{
    set(enabled);calls={main:0,shadow:0};
    try{
     const t=performance.now();renderActiveMap();const submitMs=performance.now()-t;
     const pixels=new Uint8Array(w*h*4);gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
     if(gl.getError()!==gl.NO_ERROR)throw Error('readback error');
     verify();
     return {pixels,submitMs,readbackMs:performance.now()-t,calls:{...calls},totalCalls:renderer.info.render.calls,triangles:renderer.info.render.triangles};
    }finally{set(false);}
   };
   const diff=(a,b)=>{let pixels=0,max=0;for(let i=0;i<a.length;i+=4){let d=0;for(let j=0;j<4;j++)d=Math.max(d,Math.abs(a[i+j]-b[i+j]));if(d){pixels++;max=Math.max(max,d);}}return {pixels,max};};
   const samples=[];
   const views=[{name:'normal',position:pos.clone(),quaternion:rot.clone()},{name:'turn',position:pos.clone(),target:pos.clone().add(new THREE.Vector3(1,0,0))},{name:'reverse',position:pos.clone(),quaternion:rot.clone().multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),Math.PI))},{name:'elevated',position:pos.clone().add(new THREE.Vector3(0,15,0)),target:pos.clone()}];
   try{
    for(const v of views){
     camera.position.copy(v.position);if(v.quaternion)camera.quaternion.copy(v.quaternion);else camera.lookAt(v.target);camera.updateMatrixWorld(true);
     draw(false);draw(true);
     const a=draw(false),b=draw(true),c=draw(false);
     const {pixels:ap,...am}=a,{pixels:bp,...bm}=b,{pixels:cp,...cm}=c;
     samples.push({name:v.name,a:am,b:bm,c:cm,comparison:diff(ap,bp),repeat:diff(ap,cp)});
    }
   }finally{
    set(false);renderer.renderBufferDirect=originalDraw;
    for(const r of records)r.probe.dispose();
    camera.position.copy(pos);camera.quaternion.copy(rot);camera.updateMatrixWorld(true);
   }
   return {eligible:records.length,instances:records.reduce((n,r)=>n+r.count,0),samples};
  },map));
 });
 assert.equal(report.samples.length,4);
 for(const s of report.samples){
  assert.equal(s.repeat.pixels,0,s.name+' unstable baseline');
  assert.equal(s.comparison.pixels,0,s.name+' visual mismatch');
  assert.ok(s.b.calls.main<=s.a.calls.main);
  assert.ok(s.b.calls.shadow<=s.a.calls.shadow);
 }
 assert.deepEqual(report.errors,[]);
}catch(e){report.failure=e.stack||String(e);}
finally{writeFileSync('opt38-static-bounds-'+map+'.json',JSON.stringify(report,null,2));console.log('OPT38',JSON.stringify(report));await browser.close();}
assert.ok(!report.failure,report.failure);
