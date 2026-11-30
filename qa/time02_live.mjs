import {chromium} from 'playwright';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {yt01Launch,yt01Environment} from './yt01_benchmark_backend.mjs';
import {checkClock} from './time02_clock_evidence.mjs';
const map=process.env.KTK_MAP;
assert.ok(['arena','meadow','siege'].includes(map));
const report={source:process.env.GITHUB_SHA,map,method:'real Chromium game loop, deliberately blocked main thread for 1s, no game-state or time injection',errors:[]};
const browser=await yt01Launch(chromium,process.env);
try{
 const p=await browser.newPage({viewport:{width:960,height:540},deviceScaleFactor:1});
 p.on('pageerror',e=>report.errors.push(e.message));
 await p.goto(pathToFileURL(resolve('index.html')).href);
 await p.waitForFunction(()=>window.ktkUI32Status?.().ready==='true',null,{timeout:30000});
 report.environment=await yt01Environment(p,process.env);
 await p.locator('[data-focus-map="arena"]').click();
 await p.locator('#fm-toggle-settings').click();
 await p.locator('[data-focus-duration="120"]').click();
 await p.locator('#fm-quality').selectOption('low');
 await p.locator('#fm-toggle-settings').click();
 await p.locator('[data-focus-map="'+map+'"]:visible').click();
 await p.locator('[data-approved-class="0"]:visible').click();
 await p.locator('#play-btn').click();
 await p.waitForFunction(()=>arenaMatch.phase==='playing'&&document.pointerLockElement===canvas,null,{timeout:60000});
 report.evidence=await p.evaluate(async()=>{
  const read=()=>({phase:arenaMatch.phase,remaining:arenaMatch.remaining,army:meadowBattleMode?meadowBattleState.elapsed:null,roster:meadowBattleMode?meadowBattleState.soldiers.length:null,clock:arenaClock,report:window.krunkerPerformanceReport()});
  const next=()=>new Promise(requestAnimationFrame);
  await next();await next();
  const before=read();
  const start=performance.now();
  while(performance.now()-start<1000){}
  await next();await next();
  return {before,after:read()};
 });
 const {before,after}=report.evidence;
 assert.equal(before.phase,'playing');assert.equal(after.phase,'playing');
 assert.equal(after.report.match.map,map);
 checkClock(before.report,before.army);checkClock(after.report,after.army);
 const delta=k=>after.report[k]-before.report[k];
 assert.ok(delta('matchClockSeconds')>0);
 assert.ok(delta('catchupLostSeconds')>=.7,'controlled stall must be excluded from match clock');
 assert.ok(delta('activeWallSeconds')>=.9);
 assert.ok(delta('matchClockSeconds')<=delta('matchFrameCount')*.200001);
 assert.ok(Math.abs(before.remaining-after.remaining-delta('matchClockSeconds'))<1e-6);
 assert.ok(Math.abs(after.clock-before.clock-delta('simulationSeconds'))<1e-6);
 if(map!=='arena'){assert.equal(after.roster,140);assert.ok(after.army>before.army);}
 assert.deepEqual(report.errors,[]);
}catch(e){report.failure=e.stack||String(e);}
finally{writeFileSync('time02-'+map+'.json',JSON.stringify(report,null,2));console.log('TIME02',JSON.stringify(report));await browser.close();}
assert.ok(!report.failure,report.failure);
