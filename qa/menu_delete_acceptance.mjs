import {chromium} from 'playwright';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {yt01Launch} from './yt01_benchmark_backend.mjs';
const report={checks:[],views:[],errors:[],goal:'Minimal visible main menu, no class/map selectors, start/pause/replay'};
const url=pathToFileURL(resolve('index.html')).href;
const evidence='menu-entry-evidence';mkdirSync(evidence,{recursive:true});
const forbidden='#menu-overlay,#focus-menu,#ktk-entry,#ktk-entry-form,#ktk-entry-start,#ktk-engine-menu-bindings,#play-btn,input[name="map"],input[name="role"],select[name="duration"]';
const browser=await yt01Launch(chromium,process.env);
try{
 assert.deepEqual(readFileSync('index.html'),readFileSync('playables/KillTheKing_AK30_Amblemler_Korundu_Tam_Ekran_Arka_Plan.html'));
 const cold=await browser.newPage({viewport:{width:1366,height:768},javaScriptEnabled:false});
 try{await cold.goto(url);assert.equal(await cold.locator(forbidden).count(),0);assert.equal(await cold.locator('#game-canvas').count(),1);assert.equal(await cold.locator('#ktk-main-menu').isVisible(),true);assert.equal(await cold.locator('#ktk-menu-play').isVisible(),true);await cold.screenshot({path:evidence+'/cold-no-picker.png'});report.checks.push('cold-no-picker');}finally{await cold.close();}
 for(const viewport of [{width:1366,height:768},{width:960,height:540},{width:390,height:844}]){
  const page=await browser.newPage({viewport,deviceScaleFactor:1});const id=viewport.width+'x'+viewport.height;const row={id,checks:[]};report.views.push(row);
  page.on('pageerror',e=>report.errors.push({id,error:e.stack||e.message}));
  try{
   await page.goto(url);
   await page.waitForFunction(()=>typeof window.krunkerArenaStatus==='function',null,{timeout:45000});
   assert.equal(await page.locator(forbidden).count(),0);assert.equal(await page.evaluate(()=>arenaMatch.phase),'menu');
   row.checks.push('no-picker');
   assert.equal(await page.locator('#ktk-main-menu').isVisible(),true);
   await page.locator('#ktk-menu-settings').click();
   assert.equal(await page.locator('#ktk-menu-settings-panel').isVisible(),true);
   await page.locator('.ktk-menu-back:visible').click();
   await page.locator('#ktk-menu-help').click();
   assert.equal(await page.locator('#ktk-menu-help-panel').isVisible(),true);
   await page.locator('.ktk-menu-back:visible').click();
   row.checks.push('main-menu');
   await page.locator('#ktk-menu-play').click();
   assert.equal(await page.locator('#ktk-menu-class-panel').isVisible(),true);
   assert.equal(await page.locator('[data-ktk-class]').count(),4);
   for(const chosen of [0,1,2,3]){
    await page.locator('[data-ktk-class="'+chosen+'"]').click();
    assert.equal(await page.evaluate(()=>player.classIdx),chosen);
    assert.equal(await page.locator('[data-ktk-class="'+chosen+'"]').getAttribute('aria-pressed'),'true');
   }
   await page.locator('#ktk-class-back').click();
   assert.equal(await page.locator('#ktk-menu-home').isVisible(),true);
   await page.locator('#ktk-menu-play').click();
   assert.equal(await page.locator('#ktk-menu-class-panel').isVisible(),true);
   await page.locator('#ktk-class-confirm').click();
   await page.waitForFunction(()=>arenaMatch.phase==='playing'&&isGameActive&&document.pointerLockElement===canvas,null,{timeout:45000});
   assert.equal(await page.evaluate(()=>player.classIdx),3);assert.equal(await page.locator('#ktk-main-menu').isVisible(),false);row.checks.push('class-confirm-start');
   await page.evaluate(()=>document.exitPointerLock());
   await page.waitForFunction(()=>arenaMatch.phase==='paused'&&!isGameActive,null,{timeout:12000});
   assert.equal(await page.locator('#ktk-main-menu').isVisible(),true);
   assert.equal(await page.locator('#ktk-menu-play').textContent(),'DEVAM ET');
   const remaining=await page.evaluate(()=>arenaMatch.remaining);await page.waitForTimeout(200);assert.equal(await page.evaluate(()=>arenaMatch.remaining),remaining);row.checks.push('pause-menu');
   await page.locator('#ktk-menu-play').click();
   await page.waitForFunction(()=>arenaMatch.phase==='playing'&&isGameActive&&document.pointerLockElement===canvas,null,{timeout:45000});row.checks.push('resume');
   await page.evaluate(()=>{arenaMatch.remaining=Math.min(arenaMatch.remaining,0.01);});
   await page.waitForFunction(()=>arenaMatch.phase==='results'&&!!arenaMatch.result&&!isGameActive,null,{timeout:45000});
   assert.equal(await page.locator('#match-results-overlay').isVisible(),true);assert.equal(await page.locator('#ktk-entry-return').count(),0);row.checks.push('results');
   await page.locator('#match-replay-btn').click();
   await page.waitForFunction(()=>arenaMatch.phase==='playing'&&isGameActive&&document.pointerLockElement===canvas,null,{timeout:45000});
   assert.ok(await page.evaluate(()=>arenaMatch.remaining>60));assert.equal(await page.locator(forbidden).count(),0);row.checks.push('replay');
  }catch(e){row.failure=e.stack||String(e);
   row.diagnostics=await page.evaluate(()=>({
    readyState:document.readyState,
    engineStatus:typeof window.krunkerArenaStatus,
    siegeStatus:typeof window.ktkNativeSiegeMapStatus,
    phase:typeof arenaMatch==='undefined'?'unavailable':arenaMatch.phase,
    active:typeof isGameActive==='undefined'?null:isGameActive,
    pointerLocked:document.pointerLockElement===document.getElementById('game-canvas'),
    startupError:document.getElementById('ktk-startup-error')?.textContent||null
   })).catch(()=>null);
   await page.screenshot({path:evidence+'/'+id+'-failure.png',timeout:10000}).catch(()=>{});throw e;}finally{await page.close();}
 }
 assert.deepEqual(report.errors,[]);
}catch(e){report.failure=e.stack||String(e);}
finally{await browser.close();writeFileSync('menu-delete-evidence.json',JSON.stringify(report,null,2));console.log('MENU-START01',JSON.stringify(report));}
assert.ok(!report.failure,report.failure);
