import {chromium} from 'playwright';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {yt01Launch,yt01Environment} from './yt01_benchmark_backend.mjs';
import {installCaptureGate,withStableFrame} from './final_capture.mjs';
const map='arena',classIdx=Number(process.env.KTK_CLASS||0);
assert.ok(Number.isInteger(classIdx)&&classIdx>=0&&classIdx<4);
const report={source:process.env.GITHUB_SHA??null,map,classIdx,method:'OPT39 first-person arm rigid sibling batching, frozen exact RGBA, not FPS',errors:[],samples:[]};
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
  Object.assign(report,await p.evaluate(classIdx=>{
   if(player.classIdx!==classIdx||!weaponHolder.visible)throw Error('wrong player class or view');
   const gl=renderer.getContext(),w=gl.drawingBufferWidth,h=gl.drawingBufferHeight;
   const vm=viewmodels[classIdx],records=[],arms=[];
   // The original arm factory makes groups of twelve direct rigid mesh children.
   // Only consider such leaf groups; no separately moving meshes or model root.
   vm.traverse(o=>{if(o.isGroup&&o.children.length===12&&o.children.every(m=>m.isMesh&&!m.children.length))arms.push(o);});
   for(const arm of arms){
    const groups=new Map();
    for(const m of arm.children){
     const g=m.geometry,mat=m.material;
     if(!m.visible||m.isSkinnedMesh||m.isInstancedMesh||m.castShadow||m.receiveShadow||!mat||
       Array.isArray(mat)||mat.transparent||!mat.depthWrite||mat.alphaTest>0||mat.displacementMap||
       m.customDepthMaterial||m.customDistanceMaterial||!g||Object.keys(g.morphAttributes).length||
       Object.keys(g.attributes).sort().join(',')!=='normal,position,uv')continue;
     m.updateMatrix();
     if(!(m.matrix.determinant()>0))continue;
     const key=[mat.uuid,m.renderOrder,m.layers.mask].join('|');
     if(!groups.has(key))groups.set(key,[]);
     groups.get(key).push(m);
    }
    for(const meshes of groups.values()){
     if(meshes.length<2)continue;
     const values={position:[],normal:[],uv:[]};
     for(const m of meshes){
      const g=m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone();
      g.applyMatrix4(m.matrix);
      for(const key of Object.keys(values))for(const v of g.attributes[key].array)values[key].push(v);
      g.dispose();
     }
     const g=new THREE.BufferGeometry();
     for(const key of Object.keys(values))g.setAttribute(key,new THREE.Float32BufferAttribute(values[key],key==='uv'?2:3));
     g.computeBoundingSphere();g.computeBoundingBox();
     const batch=new THREE.Mesh(g,meshes[0].material);
     batch.renderOrder=meshes[0].renderOrder;batch.layers.mask=meshes[0].layers.mask;batch.visible=false;
     arm.add(batch);
     records.push({batch,arm,meshes,flags:meshes.map(m=>m.visible),matrices:meshes.map(m=>m.matrix.elements.slice())});
    }
   }
   const originals=new Set(records.flatMap(r=>r.meshes)),batches=new Set(records.map(r=>r.batch));
   const set=enabled=>{for(const r of records){r.batch.visible=enabled;r.meshes.forEach((m,i)=>m.visible=enabled?false:r.flags[i]);}};
   const verify=()=>{for(const r of records)for(let i=0;i<r.meshes.length;i++){
    const m=r.meshes[i];if(m.parent!==r.arm||!m.matrix.elements.every((v,j)=>v===r.matrices[i][j]))throw Error('arm source changed');
   }};
   const originalDraw=renderer.renderBufferDirect;let calls;
   renderer.renderBufferDirect=function(cam,sc,geo,mat,obj,group){
    if(originals.has(obj)||batches.has(obj))calls++;
    return originalDraw.call(this,cam,sc,geo,mat,obj,group);
   };
   const draw=enabled=>{
    set(enabled);calls=0;
    try{
     const t=performance.now();renderActiveMap();const submitMs=performance.now()-t;
     const pixels=new Uint8Array(w*h*4);gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
     if(gl.getError()!==gl.NO_ERROR)throw Error('readback error');
     verify();return {pixels,submitMs,readbackMs:performance.now()-t,calls,totalCalls:renderer.info.render.calls,triangles:renderer.info.render.triangles};
    }finally{set(false);}
   };
   const diff=(a,b)=>{let pixels=0,max=0;for(let i=0;i<a.length;i+=4){let d=0;for(let j=0;j<4;j++)d=Math.max(d,Math.abs(a[i+j]-b[i+j]));if(d){pixels++;max=Math.max(max,d);}}return {pixels,max};};
   const samples=[],position=vm.position.clone(),rotation=vm.quaternion.clone();
   try{
    for(const [name,x,y] of [['normal',0,0],['tilt',.12,-.08],['reverse-tilt',-.15,.1]]){
     vm.position.copy(position);vm.quaternion.copy(rotation).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(x,y,0)));
     draw(false);draw(true);
     const a=draw(false),b=draw(true),c=draw(false);
     const {pixels:ap,...am}=a,{pixels:bp,...bm}=b,{pixels:cp,...cm}=c;
     samples.push({name,a:am,b:bm,c:cm,comparison:diff(ap,bp),repeat:diff(ap,cp)});
    }
   }finally{
    set(false);renderer.renderBufferDirect=originalDraw;
    for(const r of records){r.arm.remove(r.batch);r.batch.geometry.dispose();}
    vm.position.copy(position);vm.quaternion.copy(rotation);vm.updateMatrixWorld(true);
   }
   return {eligible:records.length,arms:arms.length,originals:originals.size,samples};
  },classIdx));
 });
 assert.equal(report.samples.length,3);
 for(const s of report.samples){
  assert.equal(s.repeat.pixels,0,s.name+' unstable baseline');
  assert.equal(s.comparison.pixels,0,s.name+' visual mismatch');
  assert.ok(s.b.calls<=s.a.calls);
 }
 assert.deepEqual(report.errors,[]);
}catch(e){report.failure=e.stack||String(e);}
finally{writeFileSync('opt39-arm-batch-'+classIdx+'.json',JSON.stringify(report,null,2));console.log('OPT39',JSON.stringify(report));await browser.close();}
assert.ok(!report.failure,report.failure);
