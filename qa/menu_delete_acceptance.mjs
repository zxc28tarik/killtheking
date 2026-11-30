import {chromium} from 'playwright';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
import {yt01Launch} from './yt01_benchmark_backend.mjs';
const errors=[],report={errors,views:[]};
const browser=await yt01Launch(chromium,process.env);
try{
 for(const viewport of [{width:1366,height:768},{width:960,height:540},{width:390,height:844}]){
  const p=await browser.newPage({viewport,deviceScaleFactor:1});
  p.on('pageerror',e=>errors.push(e.stack||e.message));
  await p.goto(pathToFileURL(resolve('index.html')).href);
  await p.waitForFunction(()=>typeof window.krunkerArenaStatus==='function',null,{timeout:45000});
  const before=await p.evaluate(()=>({
   phase:krunkerArenaStatus().matchPhase,
   old:document.querySelectorAll('#menu-overlay,#focus-menu,#ktk-engine-menu-bindings,[data-focus-map],[data-approved-class],#play-btn').length,
   canvas:!!document.getElementById('game-canvas'),
   scroll:document.documentElement.scrollHeight>innerHeight+1
  }));
  assert.equal(before.old,0);assert.equal(before.canvas,true);assert.equal(before.scroll,false);
  // Physical click, not synthetic selector UI.
  await p.mouse.click(viewport.width/2,viewport.height/2);
  await p.waitForFunction(()=>arenaMatch.phase==='playing'&&document.pointerLockElement===canvas,null,{timeout:45000});
  const live=await p.evaluate(()=>({phase:arenaMatch.phase,old:document.querySelectorAll('#menu-overlay,#focus-menu,#ktk-engine-menu-bindings,[data-focus-map],[data-approved-class]').length}));
  assert.equal(live.old,0);
  await p.evaluate(()=>document.exitPointerLock());
  await p.waitForFunction(()=>arenaMatch.phase==='paused',null,{timeout:10000});
  await p.mouse.click(viewport.width/2,viewport.height/2);
  await p.waitForFunction(()=>arenaMatch.phase==='playing'&&document.pointerLockElement===canvas,null,{timeout:45000});
  report.views.push({viewport,before,live,resumed:true});
  await p.close();
 }
 assert.deepEqual(errors,[]);
}catch(e){report.failure=e.stack||String(e);}
finally{await browser.close();writeFileSync('menu-delete-evidence.json',JSON.stringify(report,null,2));console.log('MENU_DELETE',JSON.stringify(report));}
assert.ok(!report.failure,report.failure);
