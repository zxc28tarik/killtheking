import {chromium} from 'playwright';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {yt01Launch,yt01Environment} from './yt01_benchmark_backend.mjs';
import {checkObservation,requireComplete} from './time02_clock_evidence.mjs';
const strategy=process.env.KTK_SIEGE_STRATEGY;
const commands={tower:['F6'],ram:['F7'],catapult:['F8'],combined:['F6','F7','F8']};
assert.ok(commands[strategy]);
const browser=await yt01Launch(chromium,process.env);
const p=await browser.newPage({viewport:{width:1280,height:720},deviceScaleFactor:1});
const report={source:process.env.GITHUB_SHA,strategy,method:'natural 240s match, up to 360 wall seconds; real menu and key input; no state injection or artificial acceleration; stationary player',samples:[],errors:[]};
p.on('pageerror',e=>report.errors.push(e.stack||e.message));
try{
 await p.goto(pathToFileURL(resolve('index.html')).href);
 await p.waitForFunction(()=>window.ktkUI32Status?.().ready==='true',null,{timeout:30000});
 report.environment=await yt01Environment(p,process.env);
 await p.locator('[data-focus-map="arena"]').click();
 await p.locator('#fm-toggle-settings').click();
 await p.locator('[data-focus-duration="240"]').click();
 await p.locator('#fm-quality').selectOption('medium');
 await p.locator('#fm-toggle-settings').click();
 await p.locator('[data-focus-map="siege"]').click();
 await p.locator('[data-approved-class="0"]:visible').click();
 await p.locator('#play-btn').click();
 await p.waitForFunction(()=>arenaMatch.phase==='playing'&&document.pointerLockElement===canvas,null,{timeout:30000});
 report.initial=await p.evaluate(()=>({map:window.krunkerPerformanceReport().match.map,army:meadowBattleState.soldiers.length,redInside:nativeSiegeDeploymentEvidence.redInside,blueOutside:nativeSiegeDeploymentEvidence.blueOutside}));
 assert.equal(report.initial.map,'siege');assert.equal(report.initial.army,140);assert.equal(report.initial.redInside,70);assert.equal(report.initial.blueOutside,70);
 for(const key of commands[strategy])await p.keyboard.press(key);
 const deadline=Date.now()+360000;let assaultSent=false;
 while(Date.now()<deadline){
  const s=await p.evaluate(()=>({phase:arenaMatch.phase,remaining:arenaMatch.remaining,sim:meadowBattleState.elapsed,blue:meadowBattleState.soldiers.filter(u=>u.alive&&u.team==='blue').length,red:meadowBattleState.soldiers.filter(u=>u.alive&&u.team==='red').length,stats:window.ktkNativeSiegeMapStatus?.()??null}));
  report.samples.push(s);
  if(s.phase==='results')break;
  assert.equal(s.phase,'playing');
  if(s.stats?.gateOpen&&!assaultSent){await p.keyboard.press('F9');assaultSent=true;}
  await p.waitForTimeout(2500);
 }
 report.result=await p.evaluate(()=>({phase:arenaMatch.phase,remaining:arenaMatch.remaining,result:arenaMatch.result,performance:window.krunkerPerformanceReport()}));
 report.completion=checkObservation(report.result,240,requireComplete(process.env));
 if(report.completion.completed)assert.ok(report.result.result?.siegeDepth);
 assert.ok(report.samples.some(s=>s.stats?.depthEvidence),'no depth evidence sampled');
 assert.ok(report.samples.some(s=>s.stats?.actualCrewOrders>0),'no accepted crew order');assert.deepEqual(report.errors,[]);
}catch(e){report.failure=e.stack||String(e);}
finally{writeFileSync('yt05-siege.json',JSON.stringify(report,null,2));console.log('YT05_SIEGE',JSON.stringify({strategy,initial:report.initial,samples:report.samples.length,last:report.samples.at(-1),result:report.result,completion:report.completion,failure:report.failure,errors:report.errors}));await browser.close();}
assert.ok(!report.failure,report.failure);
