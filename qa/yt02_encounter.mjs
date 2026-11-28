import {chromium} from 'playwright';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {yt01Launch,yt01Environment} from './yt01_benchmark_backend.mjs';
const map=process.env.KTK_MAP,cls=Number(process.env.KTK_CLASS);
assert.ok(['arena','meadow','siege'].includes(map));assert.ok(Number.isInteger(cls)&&cls>=0&&cls<=3);
const browser=await yt01Launch(chromium,process.env);
const p=await browser.newPage({viewport:{width:1280,height:720},deviceScaleFactor:1});
const report={source:process.env.GITHUB_SHA,map,cls,quality:'medium',input:'scripted',samples:[],errors:[],actions:0};
p.on('pageerror',e=>report.errors.push(e.stack||e.message));
let held=false;
try{
 await p.goto(pathToFileURL(resolve('index.html')).href);
 await p.waitForFunction(()=>window.ktkUI32Status?.().ready==='true',null,{timeout:30000});
 report.environment=await yt01Environment(p,process.env);
 await p.locator('[data-focus-map="arena"]').click();
 await p.locator('#fm-toggle-settings').click();
 await p.locator('[data-focus-mode="ffa"]').click();
 await p.locator('[data-focus-duration="120"]').click();
 await p.locator('#fm-quality').selectOption('medium');
 await p.locator('#fm-toggle-settings').click();
 await p.locator('[data-focus-map="'+map+'"]').click();
 await p.locator('[data-approved-class="'+cls+'"]:visible').click();
 await p.locator('#play-btn').click();
 await p.waitForFunction(()=>arenaMatch.phase==='playing'&&document.pointerLockElement===canvas,null,{timeout:30000});
 assert.equal(await p.evaluate(()=>window.krunkerPerformanceReport().match.map),map);
 const start=Date.now();let step=0;
 while(Date.now()-start<60000){
  const state=await p.evaluate(()=>{
   const enemies=meadowBattleMode?meadowBattleState.soldiers.filter(s=>s.alive&&s.team!=='blue').map(s=>({x:s.x,y:(s.siegeY||0)+1.55,z:s.z})):bots.filter(b=>!b.dead).map(b=>({x:b.mesh.position.x,y:b.mesh.position.y+1.55,z:b.mesh.position.z}));
   const target=enemies.sort((a,b)=>(a.x-player.pos.x)**2+(a.z-player.pos.z)**2-(b.x-player.pos.x)**2-(b.z-player.pos.z)**2)[0];
   let distance=null;
   if(target){const dx=target.x-player.pos.x,dz=target.z-player.pos.z,dy=target.y-player.pos.y;distance=Math.hypot(dx,dz);const yaw=Math.atan2(-dx,-dz),pitch=Math.atan2(dy,distance);const delta=Math.atan2(Math.sin(yaw-player.yaw),Math.cos(yaw-player.yaw));document.dispatchEvent(new MouseEvent('mousemove',{movementX:Math.round(-delta/(.0022*mouseSensitivity)),movementY:Math.round(-(pitch-player.pitch)/(.0022*mouseSensitivity)),bubbles:true}));}
   return {phase:arenaMatch.phase,remaining:arenaMatch.remaining,cls:player.classIdx,hp:player.hp,kills:player.kills,deaths:player.deaths,parries:player.parries,camera:player.isThirdPerson?'TPS':'FPS',distance,bow: Number.isFinite(player.lastBowShotAt)?player.lastBowShotAt:null,musket:Number.isFinite(player.lastMusketShotAt)?player.lastMusketShotAt:null,ammo:player.ammo,reloading:player.isReloading,attackCooldown:player.attackCooldown,army:meadowBattleMode?{elapsed:meadowBattleState.elapsed,alive:meadowBattleState.soldiers.filter(s=>s.alive).length}:null};
  });
  report.samples.push(state);assert.equal(state.cls,cls);
  assert.ok([state.hp,state.remaining,state.attackCooldown].every(Number.isFinite));
  if(state.phase==='results')break;
  assert.equal(state.phase,'playing');
  if(step===0&&map==='siege')for(const key of ['F6','F7','F8'])await p.keyboard.press(key);
  if(step===0&&map==='meadow')await p.keyboard.press('k');
  if(step%12===0){
   const before=await p.evaluate(()=>player.isThirdPerson);
   await p.keyboard.press('p');
   await p.waitForFunction(old=>player.isThirdPerson!==old,before,{timeout:15000});
  }
  const key=state.distance!==null&&state.distance>(cls===0?4:cls===1?6:18)?'w':step%2?'a':'d';
  await p.keyboard.down(key);
  try{
   if(cls===2){if(!held){await p.mouse.down();held=true;}else if(step%5===0){await p.mouse.up();held=false;}}
   else {await p.mouse.click(640,360);if(step%6===0)await p.keyboard.press('f');}
   if(cls===0&&step%4===0){await p.mouse.down({button:'right'});await p.mouse.up({button:'right'});}
   await p.waitForTimeout(650);
  }finally{await p.keyboard.up(key);}
  report.actions++;step++;
 }
 if(held){await p.mouse.up();held=false;}
 report.performance=await p.evaluate(()=>window.krunkerPerformanceReport());
 report.telemetry=await p.evaluate(()=>window.krunkerArenaStatus().telemetry);
 report.summary={samples:report.samples.length,actions:report.actions,last:report.samples.at(-1),cameras:[...new Set(report.samples.map(s=>s.camera))],observedBowStamps:[...new Set(report.samples.map(s=>s.bow).filter(x=>x!==null))],observedMusketStamps:[...new Set(report.samples.map(s=>s.musket).filter(x=>x!==null))]};
 assert.ok(report.actions>0&&report.samples.length>0,'no actual battle input');
 assert.ok(report.summary.cameras.includes('FPS')&&report.summary.cameras.includes('TPS'),'both camera perspectives must be sampled');assert.deepEqual(report.errors,[]);
}catch(e){report.failure=e.stack||String(e);}
finally{if(held)await p.mouse.up().catch(()=>{});writeFileSync('yt02-encounter.json',JSON.stringify(report,null,2));console.log('YT02_ENCOUNTER',JSON.stringify({map,cls,summary:report.summary,performance:report.performance,failure:report.failure,errors:report.errors}));await browser.close();}
assert.ok(!report.failure,report.failure);
