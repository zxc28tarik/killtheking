// QA-only adapter for the engine's minimal main menu contract.
// The optional map/class/quality setup below runs inside Playwright only.
// It must never create a user-facing picker or alter production game code.
import assert from 'node:assert/strict';

export async function startDirectGame(page,{map='arena',quality='medium',duration=240,classIdx=3,timeout=60000}={}){
 assert.ok(['arena','meadow','siege'].includes(map),'invalid QA map');
 assert.ok(['low','medium','high'].includes(quality),'invalid QA quality');
 assert.ok([120,240,480].includes(duration),'invalid QA duration');
 assert.ok(Number.isInteger(classIdx)&&classIdx>=0&&classIdx<=3,'invalid QA class');

 await page.waitForFunction(()=>typeof window.krunkerArenaStatus==='function',null,{timeout});
 const configured=await page.evaluate(({map,quality,duration,classIdx})=>{
  if(arenaMatch.phase!=='menu')throw Error('direct-start QA requires fresh game');
  if(document.getElementById('ktk-entry')||document.getElementById('focus-menu'))
   throw Error('deleted startup menu reappeared');
  // Match mode/map is configured for test coverage, not exposed as a player menu.
  meadowBattleMode=map!=='arena';
  nativeSiegeMode=map==='siege';
  arenaMode='ffa';
  switchArenaMap(map==='meadow'?'meadow':'castle');
  gameSettings.quality=quality;
  renderer.setPixelRatio(ktkQualityPixelRatio(quality,window.devicePixelRatio));
  renderer.setSize(window.innerWidth,window.innerHeight);
  ArenaMatch.configure(arenaMatch,duration);
  window.selectClass(classIdx);
  return {phase:arenaMatch.phase,map:arenaMap,army:meadowBattleMode,
   siege:nativeSiegeMode,classIdx:player.classIdx,quality:gameSettings.quality,
   duration:arenaMatch.durationSeconds};
 },{map,quality,duration,classIdx});
 assert.equal(configured.phase,'menu');
 assert.equal(configured.map,map==='meadow'?'meadow':'castle');
 assert.equal(configured.army,map!=='arena');
 assert.equal(configured.siege,map==='siege');
 assert.equal(configured.quality,quality);
 assert.equal(configured.duration,duration);
 assert.equal(configured.classIdx,map!=='arena'&&classIdx===0?1:classIdx);

 const vp=page.viewportSize();
 assert.ok(vp,'viewport required for direct-start QA');
 assert.equal(await page.locator('#ktk-main-menu').isVisible(),true);
 await page.locator('#ktk-menu-play').click();
 await page.locator('#ktk-menu-class-panel:visible').waitFor({timeout});
 await page.locator('[data-ktk-class="'+classIdx+'"]').click();
 const selected=await page.evaluate(()=>player.classIdx);
 assert.equal(selected,configured.classIdx,'class selection did not reach engine');
 await page.locator('#ktk-class-confirm').click();
 await page.waitForFunction(()=>arenaMatch.phase==='playing'&&isGameActive&&
  document.pointerLockElement===canvas,null,{timeout});
 return configured;
}
