import {chromium} from 'playwright';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {yt01Launch,yt01Environment} from './yt01_benchmark_backend.mjs';
import {installCaptureGate,withStableFrame} from './final_capture.mjs';
const original=readFileSync('recovered/native-siege/native-siege-wall-access-v32.js','utf8');
const anchor='physical(bridgeX,8.86,e.minZ-.8,12.4,.28,8.0,';
assert.ok(original.includes(anchor),'historical landing anchor missing');
const corrected=original.replace(anchor,'physical(bridgeX,8.86,e.minZ-1.8,12.4,.28,3.6,');
const report={source:process.env.GITHUB_SHA??null,method:'REC09C compare original and corrected landing with native gravity; frozen QA, no production integration',errors:[],samples:[]};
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
  report.variants=[];
  for(const [name,source] of [['original',original],['corrected',corrected]]){
   const result=await p.evaluate(source=>{
   if(!nativeSiegeMode||!nativeSiegeCastleEnabled||arenaMap!=='castle'||meadowBattleState.soldiers.length!==140)throw Error('wrong scene');
   const mod=new Function(source+'\nreturn KTKSiegeWallAccessV32;')();
   const before={pos:player.pos.clone(),vel:player.vel.clone(),onGround:player.onGround,clock:arenaMatch.remaining,tick:meadowBattleState.tick,
    arrays:[colliders,ramps,worldMeshes,castleMapData.colliders,castleMapData.ramps,castleMapData.worldMeshes].map(a=>({a,items:a.slice()})),
    nav:JSON.stringify(nativeSiegeNativeBoxes()),walls:nativeSiegeWallBoxes.slice(),soldiers:JSON.stringify(meadowBattleState.soldiers)};
   const built=mod.install(THREE,nativeSiegeParts,nativeSiegeMesh,nativeSiegeAabb,{stone:nativeSiegeStone,wood:nativeSiegeWood});
   const samples=[];let added=false;
   const remove=()=>{for(const {a,items} of before.arrays){a.length=0;a.push(...items);}built.root.visible=false;added=false;};
   function install(){
    for(const a of [ramps,castleMapData.ramps])a.push(...built.ramps);
    for(const a of [colliders,castleMapData.colliders])a.push(...built.wallBoxes);
    for(const a of [worldMeshes,castleMapData.worldMeshes])a.push(...built.highCoverAndRampShotMeshes);
    built.root.visible=true;nativeSiegeParts.updateWorldMatrix(true,true);added=true;
   }
   function move(x,z,feet,dx,dz,steps){
    player.pos.set(x,feet+player.currentHeight,z);
    player.vel.set(0,0,0);player.onGround=true;
    const checkpoints=[];
    for(let i=0;i<steps;i++){
     player.vel.x=dx*60;player.vel.z=dz*60;player.vel.y-=30/60;
     resolvePlayerCollisions(1/60);
     if(i===0||i===steps-1||(i+1)%20===0)checkpoints.push({x:player.pos.x,z:player.pos.z,feet:player.pos.y-player.currentHeight});
    }
    return {x:player.pos.x,z:player.pos.z,feet:player.pos.y-player.currentHeight,checkpoints};
   }
   const baseline=built.ramps.map(r=>getRampHeightAt((r.minX+r.maxX)/2,(r.minZ+r.maxZ)/2));
   try{
    install();
    if(JSON.stringify(nativeSiegeNativeBoxes())!==before.nav)throw Error('ground nav changed');
    if(nativeSiegeWallBoxes.length!==before.walls.length||!nativeSiegeWallBoxes.every((b,i)=>b===before.walls[i]))throw Error('original ground constraint changed');
    for(const r of built.ramps){
     const x=(r.minX+r.maxX)/2,mid=(r.minZ+r.maxZ)/2;
     const heights=[getRampHeightAt(x,r.maxZ),getRampHeightAt(x,mid),getRampHeightAt(x,r.minZ)];
     const up=move(x,r.maxZ+.6,0,0,-.2,134);
     const down=move(x,r.minZ+.2,getRampHeightAt(x,r.minZ+.2),0,.2,140);
     const inward=Math.sign(x)*-1;
     const side=move(x+inward*(2.75+2),mid,0,-inward*.2,0,18);
     const landing=move(x,r.minZ-1,9,Math.sign(x)*.2,0,28);
     samples.push({name:r.ak32Name,heights,up,down,side,landing,
      climbOK:up.feet>=8.8&&Math.abs(up.z-(r.maxZ+.6-26.8))<.5,
      descentOK:down.feet<.15&&down.z>r.maxZ,
      sideOK:side.feet<.15&&Math.abs(side.x-x)>=2.75+.3,
      landingOK:landing.feet>=8.8&&Math.abs(landing.x-x)>=5});
    }
    const counts={ramps:built.ramps.length,boxes:built.wallBoxes.length,meshes:built.highCoverAndRampShotMeshes.length};
    remove();
    const cleared=before.arrays.every(({a,items})=>a.length===items.length&&a.every((v,i)=>v===items[i]));
    const restoredHeights=built.ramps.map(r=>getRampHeightAt((r.minX+r.maxX)/2,(r.minZ+r.maxZ)/2));
    return {samples,counts,baseline,restoredHeights,cleared,groundNavUnchanged:JSON.stringify(nativeSiegeNativeBoxes())===before.nav,
     armyUnchanged:JSON.stringify(meadowBattleState.soldiers)===before.soldiers&&meadowBattleState.tick===before.tick&&arenaMatch.remaining===before.clock};
   }finally{
    if(added)remove();
    nativeSiegeParts.remove(built.root);
    // Shared box geometries/materials belong to the live scene; only dispose
    // independently constructed slope/beam geometry from this candidate.
    for(const mesh of built.rampVisualMeshes)mesh.geometry.dispose();
    player.pos.copy(before.pos);player.vel.copy(before.vel);player.onGround=before.onGround;
   }
   },source);report.variants.push({name,...result});
  }
  Object.assign(report,report.variants.find(v=>v.name==='corrected'));
  report.originalFailures=report.variants[0].samples.filter(s=>!s.climbOK).length;
 });
 assert.equal(report.variants.length,2);assert.equal(report.originalFailures,4);
 assert.equal(report.samples.length,4);
 assert.equal(report.counts.ramps,4);assert.equal(report.cleared,true);
 assert.deepEqual(report.baseline,report.restoredHeights);
 assert.equal(report.groundNavUnchanged,true);assert.equal(report.armyUnchanged,true);
 for(const s of report.samples){
  assert.deepEqual(s.heights,[0,4.5,9],s.name+' slope mismatch');
  assert.ok(s.climbOK,s.name+' native ascent failed');
  assert.ok(s.descentOK,s.name+' native descent failed');
  assert.ok(s.sideOK,s.name+' side entry guard failed');
  assert.ok(s.landingOK,s.name+' wall landing transfer failed');
 }
 assert.deepEqual(report.errors,[]);
}catch(e){report.failure=e.stack||String(e);}
finally{writeFileSync('rec09c-ak32-landing-evidence.json',JSON.stringify(report,null,2));console.log('REC09C',JSON.stringify(report));await browser.close();}
assert.ok(!report.failure,report.failure);
