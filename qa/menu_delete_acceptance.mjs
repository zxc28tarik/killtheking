import {chromium} from 'playwright';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {yt01Launch} from './yt01_benchmark_backend.mjs';
const errors=[],report={errors,views:[],clock:'shortened only in QA; real engine result path'};
const url=pathToFileURL(resolve('index.html')).href;
const evidence='menu-entry-evidence';
mkdirSync(evidence,{recursive:true});
const browser=await yt01Launch(chromium,process.env);
const cases=[['arena',3,'ffa',{width:1366,height:768}],['meadow',2,'tdm',{width:960,height:540}],['siege',1,'tdm',{width:1366,height:768}],['arena',1,'tdm',{width:390,height:844}]];
const legacy='#menu-overlay,#focus-menu,#ktk-engine-menu-bindings,[data-focus-map],[data-approved-class],#play-btn';
const state=p=>p.evaluate(()=>({map:nativeSiegeMode?'siege':meadowBattleMode?'meadow':'arena',role:player.classIdx,mode:arenaMode,duration:arenaMatch.durationSeconds,phase:arenaMatch.phase,hidden:document.getElementById('ktk-entry').hidden,inert:document.getElementById('ktk-entry').inert,result:!!arenaMatch.result}));
async function select(p,map,role,mode,duration){
 await p.locator('label:has(input[name="map"][value="'+map+'"])').click();
 await p.locator('label:has(input[name="role"][value="'+role+'"])').click();
 if(map==='arena')await p.locator('select[name="mode"]').selectOption(mode);
 assert.equal(await p.locator('select[name="mode"]').isDisabled(),map!=='arena');
 await p.locator('select[name="duration"]').selectOption(String(duration));
 assert.match(await p.locator('#ktk-entry-summary').textContent(),new RegExp(duration/60+' dk'));
}
async function playing(p,map,role,mode,duration){
 await p.waitForFunction(()=>arenaMatch.phase==='playing'&&document.pointerLockElement===canvas&&isGameActive,null,{timeout:45000});
 assert.deepEqual(await state(p),{map,role,mode,duration,phase:'playing',hidden:true,inert:true,result:false});
 assert.equal(await p.locator('#match-results-overlay').isVisible(),false);
}
async function finish(p){
 // No fake results, direct result-render call or match phase override: the real timer ends the round.
 await p.evaluate(()=>{arenaMatch.remaining=Math.min(arenaMatch.remaining,0.01);});
 await p.waitForFunction(()=>arenaMatch.phase==='results'&&!!arenaMatch.result&&document.pointerLockElement===null&&!isGameActive,null,{timeout:45000});
 assert.equal(await p.locator('#match-results-overlay').isVisible(),true);
 assert.equal(await p.locator('#ktk-entry').isVisible(),false);
 assert.ok((await p.locator('#yt08-result-reason').textContent()).trim());
}
try{
 assert.deepEqual(readFileSync('index.html'),readFileSync('playables/KillTheKing_AK30_Amblemler_Korundu_Tam_Ekran_Arka_Plan.html'));
 const cold=await browser.newPage({viewport:{width:1366,height:768},javaScriptEnabled:false});
 try{
  await cold.goto(url);
  assert.equal(await cold.locator(legacy).count(),0);
  assert.equal(await cold.locator('#ktk-entry:visible').count(),1);
  assert.equal(await cold.locator('#ktk-entry-start').isDisabled(),true);
  await cold.screenshot({path:evidence+'/cold-boot.png'});
  report.coldBoot=true;
 }finally{await cold.close();}
 for(const [map,role,mode,viewport] of cases){
  const p=await browser.newPage({viewport,deviceScaleFactor:1});
  const id=map+'-'+mode+'-'+viewport.width;
  const row={id,map,role,mode,viewport,checks:[]};report.views.push(row);
  p.on('pageerror',e=>errors.push({id,error:e.stack||e.message}));
  try{
   await p.goto(url);
   await p.waitForFunction(()=>!document.getElementById('ktk-entry-start').disabled&&typeof window.krunkerArenaStatus==='function',null,{timeout:45000});
   assert.equal(await p.locator('#ktk-entry:visible').count(),1);
   assert.equal(await p.locator(legacy).count(),0);
   await select(p,map,role,mode,120);
   await p.locator('#ktk-entry-start').click();
   await playing(p,map,role,mode,120);row.checks.push('start');
   await p.evaluate(()=>document.exitPointerLock());
   await p.waitForFunction(()=>arenaMatch.phase==='paused'&&!isGameActive,null,{timeout:10000});
   const remaining=await p.evaluate(()=>arenaMatch.remaining);
   await p.waitForTimeout(200);
   assert.equal(await p.evaluate(()=>arenaMatch.remaining),remaining);
   assert.equal(await p.locator('#ktk-entry').isVisible(),false);row.checks.push('pause');
   await p.mouse.click(viewport.width/2,viewport.height/2);
   await playing(p,map,role,mode,120);
   await p.waitForFunction(before=>arenaMatch.remaining<before,remaining,{timeout:15000});row.checks.push('resume');
   await finish(p);row.checks.push('results');
   await p.locator('#match-replay-btn').click();
   await playing(p,map,role,mode,120);
   assert.ok(await p.evaluate(()=>arenaMatch.remaining>60));row.checks.push('replay');
   await finish(p);
   await p.locator('#ktk-entry-return').click();
   assert.equal(await p.locator('#ktk-entry').isVisible(),true);
   assert.equal(await p.locator('#match-results-overlay').isVisible(),false);
   assert.equal(await p.locator('#ktk-entry').evaluate(e=>e.inert),false);
   assert.equal(await p.locator('input[name="map"]:checked').inputValue(),map);
   assert.equal(await p.locator('input[name="role"]:checked').inputValue(),String(role));
   assert.equal(await p.locator('select[name="duration"]').inputValue(),'120');
   assert.equal(await p.locator('#ktk-entry-start').evaluate(e=>document.activeElement===e),true);
   row.checks.push('return');
   const next={arena:'meadow',meadow:'siege',siege:'arena'}[map],nextRole=next!=='arena'&&(role+1)%4===0?1:(role+1)%4,nextMode='tdm';
   await select(p,next,nextRole,nextMode,240);
   await p.locator('#ktk-entry-start').click();
   await playing(p,next,nextRole,nextMode,240);row.checks.push('switch-map');
   assert.equal(await p.locator(legacy).count(),0);
   assert.deepEqual(errors,[]);
  }catch(e){
   await p.screenshot({path:evidence+'/'+id+'-failure.png',timeout:10000}).catch(()=>{});
   row.failure=e.stack||String(e);throw e;
  }finally{await p.close();}
 }
 assert.deepEqual(errors,[]);
}catch(e){report.failure=e.stack||String(e);}
finally{await browser.close();writeFileSync('menu-delete-evidence.json',JSON.stringify(report,null,2));console.log('MENU_ENTRY',JSON.stringify(report));}
assert.ok(!report.failure,report.failure);
