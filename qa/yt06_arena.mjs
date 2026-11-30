import {chromium} from 'playwright';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {yt01Launch,yt01Environment} from './yt01_benchmark_backend.mjs';
import {checkObservation,requireComplete} from './time02_clock_evidence.mjs';
const browser=await yt01Launch(chromium,process.env);
const report={source:process.env.GITHUB_SHA,method:'QA-only observation wrappers, 120s natural match, up to 200 wall seconds, stationary player; no AI changes; route calls include all callers of active navigator; repeated tactics do not prove waste',errors:[]};
try{
 const p=await browser.newPage({viewport:{width:1280,height:720},deviceScaleFactor:1});
 p.on('pageerror',e=>report.errors.push(e.message));
 await p.goto(pathToFileURL(resolve('index.html')).href);
 await p.waitForFunction(()=>window.ktkUI32Status?.().ready==='true',null,{timeout:30000});
 report.environment=await yt01Environment(p,process.env);
 await p.locator('[data-focus-map="arena"]').click();
 await p.locator('#fm-toggle-settings').click();
 await p.locator('[data-focus-mode="ffa"]').click();
 await p.locator('[data-focus-duration="120"]').click();
 await p.locator('#fm-quality').selectOption('medium');
 await p.locator('#fm-toggle-settings').click();
 await p.locator('[data-approved-class="0"]:visible').click();
 await p.locator('#play-btn').click();
 await p.waitForFunction(()=>arenaMatch.phase==='playing'&&document.pointerLockElement===canvas,null,{timeout:30000});
 await p.evaluate(()=>{
  const q={decisions:0,pathCalls:0,emptyPaths:0,modes:{},frames:0,samples:[],previous:{}};
  window.__yt06=q;
  const plan=ArenaCombatTactics.plan;
  ArenaCombatTactics.plan=function(...args){
   const out=plan.apply(this,args);q.decisions++;q.modes[out.mode]=(q.modes[out.mode]||0)+1;return out;
  };
  const path=navigator.findPath;
  navigator.findPath=function(...args){const out=path.apply(this,args);q.pathCalls++;if(!out.length)q.emptyPaths++;return out;};
  function sample(){
   if(arenaMatch.phase!=='playing')return;
   q.frames++;
   for(const b of bots){
    if(b.dead)continue;
    const old=q.previous[b.id],cur={mode:b.tacticMode,target:b.tacticTargetKey,x:b.mesh.position.x,z:b.mesh.position.z,path:b.navPath.length};
    if(old&&(cur.mode!==old.mode||cur.target!==old.target))q.samples.push({id:b.id,remaining:arenaMatch.remaining,from:old.mode,to:cur.mode,targetChanged:cur.target!==old.target,displacement:Math.hypot(cur.x-old.x,cur.z-old.z)});
    q.previous[b.id]=cur;
   }
   requestAnimationFrame(sample);
  }
  requestAnimationFrame(sample);
 });
 const deadline=Date.now()+200000;
 while(Date.now()<deadline){
  const phase=await p.evaluate(()=>arenaMatch.phase);
  if(phase==='results')break;
  assert.equal(phase,'playing');
  await p.waitForTimeout(1000);
 }
 report.data=await p.evaluate(()=>({ ...window.__yt06,phase:arenaMatch.phase,remaining:arenaMatch.remaining,performance:window.krunkerPerformanceReport(),result:arenaMatch.result}));
 report.completion=checkObservation(report.data,120,requireComplete(process.env));
 assert.ok(report.data.frames>0);assert.deepEqual(report.errors,[]);
}catch(e){report.failure=e.stack||String(e);}
finally{writeFileSync('yt06-arena.json',JSON.stringify(report,null,2));console.log('YT06_ARENA',JSON.stringify(report));await browser.close();}
assert.ok(!report.failure,report.failure);
