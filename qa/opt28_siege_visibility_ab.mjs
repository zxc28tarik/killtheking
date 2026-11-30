import {chromium} from 'playwright';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {yt01Launch,yt01Environment} from './yt01_benchmark_backend.mjs';
import {installCaptureGate,withStableFrame} from './final_capture.mjs';
const variant=process.env.KTK_VISIBILITY_AB||'bounds';
assert.ok(['bounds','matrix','box','joint','transform'].includes(variant));
const report={source:process.env.GITHUB_SHA??null,variant,method:variant==='bounds'?'frozen actual Siege scene, original Frobenius radius vs current OPT27 radius, A/B/A raw WebGL pixel equality and draw submission; not natural FPS':variant==='matrix'?'frozen actual Siege scene, OPT19 in-place vs OPT29 adaptive scratch compaction, same bounds, A/B/A raw WebGL pixel equality; not natural FPS':variant==='box'?'frozen actual Siege scene, OPT27 sphere vs OPT30 sphere plus affine box, A/B/A raw WebGL pixel equality; not natural FPS':variant==='joint'?'QA-only OPT31 joint-group compaction vs current soldier-group compaction, warm A/B/B/A identical frozen state; no production change or FPS claim':'OPT32 old vs exact transform fast paths, warm A/B/B/A frozen real scene; no FPS claim',samples:[],errors:[]};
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
 await p.locator('[data-focus-map="siege"]:visible').click();
 await p.locator('[data-approved-class="0"]:visible').click();
 await p.locator('#play-btn').click();
 await p.waitForFunction(()=>arenaMatch.phase==='playing'&&document.pointerLockElement===canvas,null,{timeout:60000});
 await withStableFrame(p,async()=>{
  report.samples=await p.evaluate(variant=>{
   const original=siegeAffineRadiusScale,originalBox=siegeJointBoxIntersects,oldPosition=camera.position.clone(),oldQuaternion=camera.quaternion.clone();
   const legacy=e=>Math.hypot(e[0],e[1],e[2],e[4],e[5],e[6],e[8],e[9],e[10]);
   const savedCompactor=siegeArmyVisibility,savedOwner=siegeArmyVisibilityOwner;
   let oldCompactor=null,newCompactor=null;
   if(variant==='matrix'){
    const factory=createMeadowArmyVisibility,anchor='if(array.length<2*changed&&record.backup.length===array.length){';
    const source=factory.toString();
    if(source.split(anchor).length!==2)throw Error('OPT29 comparison anchor missing');
    try{
     createMeadowArmyVisibility=Function('return ('+source.replace(anchor,'if(false){')+')')();
     oldCompactor=createSiegeArmyVisibility(THREE,meadowBattleVisual);
    }finally{createMeadowArmyVisibility=factory;}
    newCompactor=createSiegeArmyVisibility(THREE,meadowBattleVisual);
   }
   // OPT31: same existing conservative policy, but one role entry per rig joint.
   // A part group shares the original slots and all of its original meshes.
   // No new models, material changes, shadow changes, or simulation changes.
   const matrixSnapshots=[];
   if(variant==='joint'){
    const visual=meadowBattleVisual,roles={},seen=new Set();
    for(const [type,role] of Object.entries(visual.roles)){
     for(const [name,part] of Object.entries(role.parts)){
      if(!part.meshes.length)continue;
      roles[type+'/'+name]={slots:role.slots,parts:{[name]:part}};
      for(const mesh of part.meshes){
       if(seen.has(mesh))throw Error('joint prototype: duplicate mesh');
       seen.add(mesh);
       const attr=mesh.instanceMatrix,array=attr.array;
       matrixSnapshots.push({mesh,attr,array,count:mesh.count,visible:mesh.visible,bits:new Uint32Array(array.buffer,array.byteOffset,array.length).slice()});
      }
     }
    }
    if(!seen.size)throw Error('joint prototype: no source meshes');
    oldCompactor=createSiegeArmyVisibility(THREE,visual);
    newCompactor=createSiegeArmyVisibility(THREE,{group:visual.group,roles,isFalling:id=>visual.isFalling?.(id)});
   }
   const verifyRestore=()=>{
    for(const r of matrixSnapshots){
     if(r.mesh.instanceMatrix!==r.attr||r.attr.array!==r.array||r.mesh.count!==r.count||r.mesh.visible!==r.visible)throw Error('joint prototype changed source identity/count/visibility');
     const bits=new Uint32Array(r.array.buffer,r.array.byteOffset,r.array.length);
     if(!bits.every((v,i)=>v===r.bits[i]))throw Error('joint prototype changed source matrix bytes');
    }
   };
   if(variant==='transform'){
    oldCompactor=createSiegeArmyVisibility(THREE,meadowBattleVisual,false);
    newCompactor=createSiegeArmyVisibility(THREE,meadowBattleVisual,true);
   }
   const gl=renderer.getContext();
   const width=gl.drawingBufferWidth,height=gl.drawingBufferHeight;
   const draw=baseline=>{
    if(variant==='bounds'){
     siegeAffineRadiusScale=baseline?legacy:original;
     siegeJointBoxIntersects=()=>true; // isolate OPT27, exclude OPT30 in both arms
    }else if(variant==='box'){
     siegeJointBoxIntersects=baseline?()=>true:originalBox;
    }else{siegeArmyVisibility=baseline?oldCompactor:newCompactor;siegeArmyVisibilityOwner=meadowBattleVisual;}
    const start=performance.now();
    renderActiveMap();
    const submitMs=performance.now()-start;
    const pixels=new Uint8Array(width*height*4);
    gl.readPixels(0,0,width,height,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
    if(gl.getError()!==gl.NO_ERROR)throw Error('WebGL readback failed');
    const readbackTotalMs=performance.now()-start;
    const result={pixels,submitMs,readbackTotalMs,calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,visibility:window.ktkSiegeArmyVisibilityStatus(),liveSoldiers:meadowBattleState.soldiers.filter(s=>s.alive).length};
    verifyRestore();
    return result;
   };
   const diff=(a,b)=>{
    let pixels=0,max=0;
    for(let i=0;i<a.length;i+=4){
     let d=0;for(let c=0;c<4;c++)d=Math.max(d,Math.abs(a[i+c]-b[i+c]));
     if(d){pixels++;max=Math.max(max,d);}
    }
    return {pixels,max};
   };
   const views=[{name:'normal',position:oldPosition.clone(),quaternion:oldQuaternion.clone()}];
   const units=meadowBattleState.soldiers.filter(u=>u.alive);
   for(const [team,distance,heightOffset] of [['blue',18,2.5],['red',45,4],['red',18,28]]){
    const u=units.find(s=>s.team===team);
    if(!u)throw Error('missing real soldier for comparison');
    views.push({name:team+'-'+distance+'-'+heightOffset,position:new THREE.Vector3(u.x-distance,u.siegeY||0,u.z+distance*.4).add(new THREE.Vector3(0,heightOffset,0)),target:new THREE.Vector3(u.x,(u.siegeY||0)+1.5,u.z)});
   }
   const battleBefore={remaining:arenaMatch.remaining,tick:meadowBattleState.tick,elapsed:meadowBattleState.elapsed,roster:meadowBattleState.soldiers.length};
   const result=[];
   try{
    for(const view of views){
     camera.position.copy(view.position);
     if(view.quaternion)camera.quaternion.copy(view.quaternion);else camera.lookAt(view.target);
     camera.updateMatrixWorld(true);
     // Warm both paths outside the measured samples. A/B/B/A gives
     // two observations per arm; readback timing is still only diagnostic.
     if(variant==='joint'||variant==='transform'){draw(true);draw(false);}
     const a=draw(true),b=draw(false),b2=(variant==='joint'||variant==='transform')?draw(false):null,c=draw(true);
     const {pixels:ap,...am}=a,{pixels:bp,...bm}=b,{pixels:cp,...cm}=c;
     const extra=b2?{secondCandidate:(()=>{const {pixels,...metrics}=b2;return metrics;})(),candidateRepeat:diff(bp,b2.pixels)}:{};
     result.push({name:view.name,width,height,a:am,b:bm,c:cm,...extra,repeat:diff(ap,cp),comparison:diff(ap,bp)});
    }
    const battleAfter={remaining:arenaMatch.remaining,tick:meadowBattleState.tick,elapsed:meadowBattleState.elapsed,roster:meadowBattleState.soldiers.length};
    if(JSON.stringify(battleBefore)!==JSON.stringify(battleAfter)||battleAfter.roster!==140)throw Error('simulation state changed during frozen comparison');
   }finally{
    siegeAffineRadiusScale=original;siegeJointBoxIntersects=originalBox;
    siegeArmyVisibility=savedCompactor;siegeArmyVisibilityOwner=savedOwner;
    camera.position.copy(oldPosition);camera.quaternion.copy(oldQuaternion);camera.updateMatrixWorld(true);
   }
   return result;
  },variant);
 });
 assert.equal(report.samples.length,4);
 for(const s of report.samples){
  assert.equal(s.repeat.pixels,0,s.name+' baseline repeat must be stable');
  assert.equal(s.comparison.pixels,0,s.name+' OPT27 altered pixels');
  assert.ok(s.b.visibility.submittedTriangles<=s.a.visibility.submittedTriangles,s.name+' expanded army submission');
  assert.equal(s.a.liveSoldiers,s.b.liveSoldiers);
  assert.ok(s.a.visibility.fullTriangles>0);
  if(variant==='joint'){
   // The prototype counts joint-slots rather than unique soldiers in
   // visibility.alive; compare the actual live roster separately.
   assert.equal(s.a.visibility.fullTriangles,s.b.visibility.fullTriangles);
   assert.equal(s.candidateRepeat.pixels,0);
   assert.ok(s.b.triangles<=s.a.triangles);
   assert.ok(s.b.calls<=s.a.calls);
   assert.equal(s.secondCandidate.triangles,s.b.triangles);
   assert.equal(s.secondCandidate.calls,s.b.calls);
  }else assert.equal(s.a.visibility.alive,s.b.visibility.alive);
  if(variant==='transform'){
   assert.equal(s.candidateRepeat.pixels,0);
   assert.equal(s.a.triangles,s.b.triangles);
   assert.equal(s.a.calls,s.b.calls);
   assert.equal(s.a.visibility.visible,s.b.visibility.visible);
   assert.equal(s.a.visibility.matrixFloatsCopied,s.b.visibility.matrixFloatsCopied);
   assert.equal(s.a.visibility.jointWorldMultiplies,s.b.visibility.jointWorldMultiplies+s.b.visibility.jointIdentityBypasses);
   assert.ok(s.b.visibility.jointParentTraversals<=s.a.visibility.jointParentTraversals);
  }
  if(variant==='matrix'){
   assert.equal(s.a.triangles,s.b.triangles);
   assert.equal(s.a.calls,s.b.calls);
   assert.equal(s.a.visibility.visible,s.b.visibility.visible);
   assert.equal(s.a.visibility.submittedTriangles,s.b.visibility.submittedTriangles);
   assert.ok(s.b.visibility.matrixFloatsCopied<=s.a.visibility.matrixFloatsCopied,s.name+' copy cost increased');
  }
 }
 assert.deepEqual(report.errors,[]);
}catch(e){report.failure=e.stack||String(e);}
finally{writeFileSync('opt28-siege-evidence.json',JSON.stringify(report,null,2));console.log('OPT28',JSON.stringify(report));await browser.close();}
assert.ok(!report.failure,report.failure);
