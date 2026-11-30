import {chromium} from 'playwright';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {yt01Launch,yt01Environment} from './yt01_benchmark_backend.mjs';
import {arenaRegion,tallyRegions} from './yt03_arena_regions.mjs';
import {checkObservation,requireComplete} from './time02_clock_evidence.mjs';
const mode=process.env.KTK_MODE,cls=Number(process.env.KTK_CLASS);
assert.ok(['ffa','tdm'].includes(mode));assert.ok(Number.isInteger(cls)&&cls>=0&&cls<=3);
const browser=await yt01Launch(chromium,process.env);
const report={source:process.env.GITHUB_SHA,mode,cls,quality:'medium',rounds:[],errors:[],strategy:'two observations of natural 120s matches, up to 200 wall seconds each; direct pursuit vs lateral reposition; not human preference'};
try{
 for(let round=0;round<2;round++){
  const p=await browser.newPage({viewport:{width:1280,height:720},deviceScaleFactor:1});
  let held=false,right=false;
  try{
   p.on('pageerror',e=>report.errors.push(e.stack||e.message));
   await p.goto(pathToFileURL(resolve('index.html')).href);
   await p.waitForFunction(()=>window.ktkUI32Status?.().ready==='true',null,{timeout:30000});
   report.environment=await yt01Environment(p,process.env);
   await p.locator('[data-focus-map="arena"]').click();
   await p.locator('#fm-toggle-settings').click();
   await p.locator('[data-focus-mode="'+mode+'"]').click();
   await p.locator('[data-focus-duration="120"]').click();
   await p.locator('#fm-quality').selectOption('medium');
   await p.locator('#fm-toggle-settings').click();
   await p.locator('[data-approved-class="'+cls+'"]:visible').click();
   await p.evaluate(()=>{
    const q={samples:[],kills:[],pads:[],barrels:[],active:true,previous:null};
    window.__yt03=q;
    const at=()=>({x:player.pos.x,z:player.pos.z,feet:player.pos.y-player.currentHeight,grounded:player.onGround,cls:player.classIdx,remaining:arenaMatch.remaining});
    const kill=ArenaTelemetry.recordKill;
    ArenaTelemetry.recordKill=function(...args){
     const result=kill.apply(this,args);
     if(q.active&&result&&arenaMatch.phase==='playing')q.kills.push({...at(),attacker:args[1],victim:args[2],weapon:args[3]?.weapon??null});
     return result;
    };
    const pad=sfx.playJumpPad;
    sfx.playJumpPad=function(...args){if(q.active&&arenaMatch.phase==='playing')q.pads.push(at());return pad.apply(this,args);};
    const barrel=triggerBarrelExplosion;
    triggerBarrelExplosion=function(b){if(q.active&&arenaMatch.phase==='playing'&&b.active)q.barrels.push({...at(),barrelX:b.pos.x,barrelZ:b.pos.z,barrelY:b.pos.y});return barrel.call(this,b);};
    function sample(t){
     if(!q.active)return;
     if(arenaMatch.phase==='playing'&&isGameActive){
      if(q.previous!==null&&t>q.previous)q.samples.push({...at(),seconds:(t-q.previous)/1000});
      q.previous=t;
     }else q.previous=null;
     requestAnimationFrame(sample);
    }
    requestAnimationFrame(sample);
   });
   await p.locator('#play-btn').click();
   await p.waitForFunction(()=>arenaMatch.phase==='playing'&&document.pointerLockElement===canvas,null,{timeout:30000});
   assert.equal(await p.evaluate(()=>arenaMode),mode);
   const deadline=Date.now()+200000;let step=0;
   while(Date.now()<deadline){
    const state=await p.evaluate(()=>{
     if(arenaMatch.phase!=='playing')return {phase:arenaMatch.phase};
     const enemies=bots.filter(b=>!b.dead&&ArenaTeams.canDamage(arenaMode,ArenaTeams.PLAYER_TEAM,botTeam(b)));
     enemies.sort((a,b)=>a.mesh.position.distanceToSquared(player.pos)-b.mesh.position.distanceToSquared(player.pos));
     const b=enemies[0];let distance=null;
     if(b){const d=b.mesh.position.clone().sub(player.pos);d.y+=1.55;distance=Math.hypot(d.x,d.z);const yaw=Math.atan2(-d.x,-d.z),pitch=Math.atan2(d.y,distance),dy=Math.atan2(Math.sin(yaw-player.yaw),Math.cos(yaw-player.yaw));document.dispatchEvent(new MouseEvent('mousemove',{movementX:Math.round(-dy/(.0022*mouseSensitivity)),movementY:Math.round(-(pitch-player.pitch)/(.0022*mouseSensitivity)),bubbles:true}));}
     return {phase:arenaMatch.phase,distance,cls:player.classIdx};
    });
    if(state.phase==='results')break;
    assert.equal(state.phase,'playing');assert.equal(state.cls,cls);
    const reach=cls===0?4:cls===1?6:18;
    const key=round===1&&step%3!==0?(step%2?'a':'d'):state.distance!==null&&state.distance>reach?'w':step%2?'a':'d';
    await p.keyboard.down(key);
    try{
     if(cls===2){if(!held){await p.mouse.down();held=true;}else if(step%5===0){await p.mouse.up();held=false;}}
     else{await p.mouse.click(640,360);if(step%7===0)await p.keyboard.press('f');}
     if(cls===0&&step%5===0){await p.mouse.down({button:'right'});right=true;await p.waitForTimeout(150);await p.mouse.up({button:'right'});right=false;}
     if(step%9===0)await p.keyboard.press('Space');
     await p.waitForTimeout(650);
    }finally{await p.keyboard.up(key);}
    step++;
   }
   if(held){await p.mouse.up();held=false;}
   const raw=await p.evaluate(()=>{
    const q=window.__yt03;q.active=false;
    return {samples:q.samples,kills:q.kills,pads:q.pads,barrels:q.barrels,result:arenaMatch.result,phase:arenaMatch.phase,remaining:arenaMatch.remaining,performance:window.krunkerPerformanceReport(),title:document.getElementById('match-winner-title')?.textContent??null};
   });
   const tagged=arr=>arr.map(e=>({...e,region:arenaRegion(e.x,e.z,e.feet,e.grounded)}));
   const samples=tagged(raw.samples),kills=tagged(raw.kills);
   const {samples:unused,...rest}=raw;
   const completion=checkObservation(raw,120,requireComplete(process.env));
   report.rounds.push({...rest,completion,round,actions:step,regions:tallyRegions(samples),samples,kills,pads:tagged(raw.pads),barrels:tagged(raw.barrels)});
   assert.ok(samples.length>0&&step>0);
   if(completion.completed){
    assert.equal(raw.remaining,0);assert.ok(raw.result?.standings?.length===7);
    if(mode==='tdm')assert.ok(raw.result.scores&&['blue','red','draw'].includes(raw.result.winner));
   }
  }finally{if(held)await p.mouse.up().catch(()=>{});if(right)await p.mouse.up({button:'right'}).catch(()=>{});await p.close();}
 }
 assert.deepEqual(report.errors,[]);
}catch(e){report.failure=e.stack||String(e);}
finally{
 writeFileSync('yt03-arena.json',JSON.stringify(report,null,2));
 console.log('YT03_ARENA',JSON.stringify({mode,cls,environment:report.environment,rounds:report.rounds.map(r=>({round:r.round,completion:r.completion,actions:r.actions,regions:r.regions,kills:r.kills,pads:r.pads,barrels:r.barrels,result:r.result,performance:r.performance})),failure:report.failure,errors:report.errors}));
 await browser.close();
}
assert.ok(!report.failure,report.failure);
