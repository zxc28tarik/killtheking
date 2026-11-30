import {chromium} from 'playwright';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
import {yt01Launch} from './yt01_benchmark_backend.mjs';
const errors=[],report={errors,views:[]};
const browser=await yt01Launch(chromium,process.env);
const cases=[['arena',3,{width:1366,height:768}],['meadow',2,{width:960,height:540}],['siege',0,{width:1366,height:768}],['arena',1,{width:390,height:844}]];
try{
 for(const [map,role,viewport] of cases){
  const p=await browser.newPage({viewport,deviceScaleFactor:1});
  p.on('pageerror',e=>errors.push(e.stack||e.message));
  await p.goto(pathToFileURL(resolve('index.html')).href);
  await p.waitForFunction(()=>!document.getElementById('ktk-entry-start').disabled&&typeof window.krunkerArenaStatus==='function',null,{timeout:45000});
  assert.equal(await p.locator('#ktk-entry:visible').count(),1);
  assert.equal(await p.locator('#menu-overlay,#focus-menu,#ktk-engine-menu-bindings,[data-focus-map],[data-approved-class],#play-btn').count(),0);
  await p.locator('label:has(input[name="map"][value="'+map+'"])').click();
  await p.locator('label:has(input[name="role"][value="'+role+'"])').click();
  await p.locator('select[name="duration"]').selectOption('120');
  assert.match(await p.locator('#ktk-entry-summary').textContent(),/2 dk/);
  await p.locator('#ktk-entry-start').click();
  await p.waitForFunction(()=>arenaMatch.phase==='playing'&&document.pointerLockElement===canvas,null,{timeout:45000});
  const live=await p.evaluate(()=>({map:nativeSiegeMode?'siege':meadowBattleMode?'meadow':'arena',role:player.classIdx,duration:arenaMatch.durationSeconds,hidden:document.getElementById('ktk-entry').hidden}));
  assert.deepEqual(live,{map,role,duration:120,hidden:true});
  await p.evaluate(()=>document.exitPointerLock());
  await p.waitForFunction(()=>arenaMatch.phase==='paused',null,{timeout:10000});
  await p.mouse.click(viewport.width/2,viewport.height/2);
  await p.waitForFunction(()=>arenaMatch.phase==='playing'&&document.pointerLockElement===canvas,null,{timeout:45000});
  report.views.push({viewport,live,resumed:true});
  await p.close();
 }
 assert.deepEqual(errors,[]);
}catch(e){report.failure=e.stack||String(e);}
finally{await browser.close();writeFileSync('menu-delete-evidence.json',JSON.stringify(report,null,2));console.log('MENU_ENTRY',JSON.stringify(report));}
assert.ok(!report.failure,report.failure);
