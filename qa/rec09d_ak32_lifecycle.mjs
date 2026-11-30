import {chromium} from 'playwright';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {writeFileSync,unlinkSync,readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {yt01Launch,yt01Environment} from './yt01_benchmark_backend.mjs';
import {installCaptureGate,withStableFrame} from './final_capture.mjs';
import {buildRec09dCandidate} from './rec09d_ak32_candidate.mjs';
const report={source:process.env.GITHUB_SHA??null,method:'REC09D temporary patched HTML, real menu map lifecycle and player traversal; no production integration',errors:[],transitions:[],samples:[]};
const file=resolve('.rec09d-candidate.html'),canonical=readFileSync('index.html','utf8');
const browser=await yt01Launch(chromium,process.env);
try{
 writeFileSync(file,buildRec09dCandidate(canonical));
 const p=await browser.newPage({viewport:{width:960,height:540},deviceScaleFactor:1});
 p.on('pageerror',e=>report.errors.push(e.stack||e.message));
 await installCaptureGate(p);await p.goto(pathToFileURL(file).href);
 await p.waitForFunction(()=>window.ktkUI32Status?.().ready==='true',null,{timeout:45000});
 report.environment=await yt01Environment(p,process.env);
 for(const map of ['arena','siege','meadow','siege','arena','siege']){
  await p.locator('[data-focus-map="'+map+'"]:visible').click();
  const state=await p.evaluate(()=>{
   const w=nativeSiegeWallAccessV32;
   const count=(a,items)=>items.reduce((n,x)=>n+a.filter(v=>v===x).length,0);
   return {map:nativeSiegeMode?'siege':meadowBattleMode?'meadow':'arena',visible:w.root.visible&&nativeSiegeParts.visible,
     active:[count(ramps,w.ramps),count(colliders,w.wallBoxes),count(worldMeshes,w.highCoverAndRampShotMeshes)],
     castle:[count(castleMapData.ramps,w.ramps),count(castleMapData.colliders,w.wallBoxes),count(castleMapData.worldMeshes,w.highCoverAndRampShotMeshes)],
     ground: w.wallBoxes.some(b=>nativeSiegeWallBoxes.includes(b)),
     highExcluded:nativeSiegeNativeBoxes().every(b=>b.y-b.h/2<2.65)};
  });
  report.transitions.push(state);
  assert.equal(state.map,map);assert.equal(state.visible,map==='siege');
  assert.deepEqual(state.active,map==='siege'?[4,36,48]:[0,0,0]);
  assert.deepEqual(state.castle,state.active);assert.equal(state.ground,false);assert.equal(state.highExcluded,true);
 }
 await p.locator('#fm-toggle-settings').click();
 await p.locator('#fm-quality').selectOption('medium');
 await p.locator('#fm-toggle-settings').click();
 await p.locator('[data-approved-class="0"]:visible').click();await p.locator('#play-btn').click();
 await p.waitForFunction(()=>arenaMatch.phase==='playing'&&document.pointerLockElement===canvas,null,{timeout:60000});
 await withStableFrame(p,async()=>{
  Object.assign(report,await p.evaluate(()=>{
   const w=nativeSiegeWallAccessV32,st=meadowBattleState;
   const before={pos:player.pos.clone(),vel:player.vel.clone(),ground:player.onGround,tick:st.tick,clock:arenaMatch.remaining,soldiers:JSON.stringify(st.soldiers)};
   if(!nativeSiegeMode||st.soldiers.length!==140||st.rec09dUpperBoxes!==w.wallBoxes)throw Error('missing live candidate');
   const samples=[];
   function walk(dx,dz,steps){
    for(let i=0;i<steps;i++){player.vel.x=dx*60;player.vel.z=dz*60;player.vel.y-=30/60;resolvePlayerCollisions(1/60);}
    return {x:player.pos.x,z:player.pos.z,feet:player.pos.y-player.currentHeight};
   }
   try{
    for(const r of w.ramps){
     const x=(r.minX+r.maxX)/2;
     player.pos.set(x,player.currentHeight,r.maxZ+.6);player.vel.set(0,0,0);player.onGround=true;
     const up=walk(0,-.2,134);
     // Continue from actual ascent, no position reset at landing.
     const land=walk(Math.sign(x)*.2,0,28);
     const back=walk(-Math.sign(x)*.2,0,28);
     const down=walk(0,.2,140);
     samples.push({name:r.ak32Name,up,land,back,down});
    }
    const savedUpper=st.rec09dUpperBoxes;
    const groundBefore=JSON.stringify(st.worldObstacles);
    // Existing equipment refresh must not remove the separate elevated list.
    ArenaArmyBattle.setWorldObstacles(st,nativeSiegeNativeBoxes());
    const preserved=st.rec09dUpperBoxes===savedUpper&&JSON.stringify(st.worldObstacles)===groundBefore;
    return {samples,preserved,roster:st.soldiers.length,armyUnchanged:JSON.stringify(st.soldiers)===before.soldiers&&st.tick===before.tick&&arenaMatch.remaining===before.clock};
   }finally{player.pos.copy(before.pos);player.vel.copy(before.vel);player.onGround=before.ground;}
  }));
 });
 assert.equal(report.samples.length,4);assert.equal(report.roster,140);assert.equal(report.preserved,true);assert.equal(report.armyUnchanged,true);
 for(const s of report.samples){
  assert.ok(s.up.feet>=8.8,s.name+' ascent');assert.ok(s.land.feet>=8.8,s.name+' landing');
  assert.ok(Math.abs(s.land.x-s.up.x)>=5,s.name+' lateral travel');
  assert.ok(Math.abs(s.back.x-s.up.x)<.2,s.name+' return');
  assert.ok(s.down.feet<.15,s.name+' descent');
 }
 assert.equal(readFileSync('index.html','utf8'),canonical);assert.deepEqual(report.errors,[]);
}catch(e){report.failure=e.stack||String(e);}
finally{writeFileSync('rec09d-ak32-lifecycle-evidence.json',JSON.stringify(report,null,2));console.log('REC09D',JSON.stringify(report));await browser.close();try{unlinkSync(file);}catch{}}
assert.ok(!report.failure,report.failure);
