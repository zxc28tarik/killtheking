import {readFileSync,writeFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import assert from 'node:assert/strict';
import {flankCover,measureField} from './yt04_meadow_model.mjs';
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const scripts=[...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)].map(m=>m[1]),ctx={};
for(const name of ['ArenaWeaponBalance','ArenaMeadowLayout','ArenaArmyBattle']){
 const code=scripts.find(s=>s.includes('root.'+name+'=api;'));assert.ok(code,name);runInNewContext(code,ctx);
}
const A=ctx.ArenaArmyBattle,layout=ctx.ArenaMeadowLayout.spec(),seed=Number(process.env.KTK_SEED||1600),terrain=process.env.KTK_TERRAIN||'original';
assert.ok([1600,1601,1602].includes(seed));assert.ok(['original','flank-cover'].includes(terrain));
const boxes=layout.boxes.concat(terrain==='flank-cover'?flankCover():[]);
const report={source:process.env.GITHUB_SHA,seed,terrain,method:'actual army engine fixed 0.08s simulation ticks; no browser, no human player; no wall-clock FPS claim',half:layout.half,solidBoxes:boxes.filter(b=>b.solid).length,scenarios:[]};
for(const order of ['hold','advance','flank']){
 const state=A.create(seed,'pike','blue');
 A.setWorldObstacles(state,boxes);
 assert.equal(state.soldiers.length,140);assert.equal(state.squads.length,8);
 assert.ok(A.issueOrder(state,state.playerSquadId,order));
 const checkpoints=[],samples=[measureField(state)],own=state.squads[state.playerSquadId];
 let hits=0,firstLoss=null,previousAlive=140;
 for(let tick=1;tick<=6000&&!state.winner;tick++){
  A.step(state,.08);
  // Do not reset or heal the player. Stand-in follows no artificial route;
  // resolve received damage against the actual state and record the limit.
  const batch=A.drainPlayerHits(state);hits+=batch.length;
  if(batch.length)A.setPlayerHealth(state,Math.max(0,state.playerHealth-batch.reduce((n,h)=>n+h.damage,0)));
  A.drainCombatEvents(state);
  const alive=state.soldiers.filter(u=>u.alive).length;
  if(alive<previousAlive&&firstLoss===null)firstLoss=state.elapsed;
  previousAlive=alive;
  if(tick%125===0||state.winner)samples.push(measureField(state));
  if(tick%1500===0||state.winner)checkpoints.push({elapsed:state.elapsed,...measureField(state)});
  assert.ok(state.soldiers.every(u=>Number.isFinite(u.x)&&Number.isFinite(u.z)&&Number.isFinite(u.hp)));
 }
 const final=measureField(state);
 const outcomes=[120,240,480].map(limit=>{
  const item=state.winner&&state.elapsed<=limit?final:checkpoints.find(c=>Math.abs(c.elapsed-limit)<.1);
  if(!item)return {limit,missing:true};
  const sum=side=>Object.values(item.units[side]).reduce((a,b)=>a+b,0),blue=sum('blue'),red=sum('red');
  return {limit,elapsed:item.elapsed,blue,red,reason:item.winner?'elimination':'time-limit',winner:item.winner||(blue===red?'draw':blue>red?'blue':'red')};
 });
 report.scenarios.push({order,firstLoss,hits,playerHealth:state.playerHealth,ownFinal:{x:own.x,z:own.z,alive:own.alive,kills:own.kills,commandStatus:own.commandStatus},outcomes,samples,final});
 console.log('YT04_SCENARIO',JSON.stringify({seed,terrain,order,firstLoss,hits,ownFinal:report.scenarios.at(-1).ownFinal,outcomes,final}));
 assert.ok(outcomes.every(x=>!x.missing),'missing duration checkpoint');
}
writeFileSync('yt04-meadow.json',JSON.stringify(report,null,2));
