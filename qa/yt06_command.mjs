import {readFileSync,writeFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import assert from 'node:assert/strict';
const h=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const scripts=[...h.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)].map(m=>m[1]),ctx={};
for(const name of ['ArenaWeaponBalance','ArenaMeadowLayout','ArenaArmyBattle']){
 const code=scripts.find(s=>s.includes('root.'+name+'=api;'));assert.ok(code,name);runInNewContext(code,ctx);
}
const A=ctx.ArenaArmyBattle,layout=ctx.ArenaMeadowLayout.spec();
const report={source:process.env.GITHUB_SHA,method:'actual CPU army simulation, 0.08s ticks, 120 simulated seconds, fixed seed; no human/GPU claim',scenarios:[]};
for(const order of ['hold','advance','flank','position']){
 const st=A.create(1600,'pike','blue'),own=st.squads[st.playerSquadId];
 A.setWorldObstacles(st,layout.boxes);
 assert.ok(order==='position'?A.setDestination(st,own.id,0,own.z):A.issueOrder(st,own.id,order));
 const records=st.squads.map(q=>({id:q.id,name:q.name,decisions:0,successfulRouteReplans:0,orderChanges:0,positionChanges:0,previousOrder:q.order,previousX:q.x,previousZ:q.z}));
 const statuses={};let samples=0;
 for(let i=0;i<1500&&!st.winner;i++){
  A.step(st,.08);const hits=A.drainPlayerHits(st);
  if(hits.length)A.setPlayerHealth(st,Math.max(0,st.playerHealth-hits.reduce((n,h)=>n+h.damage,0)));
  A.drainCombatEvents(st);
  statuses[own.commandStatus]=(statuses[own.commandStatus]||0)+1;samples++;
  for(const q of st.squads){
   const row=records[q.id];row.decisions=q.decisionCount;row.successfulRouteReplans=q.routeReplans||0;
   if(q.order!==row.previousOrder)row.orderChanges++;
   if(Math.hypot(q.x-row.previousX,q.z-row.previousZ)>.025)row.positionChanges++;
   row.previousOrder=q.order;row.previousX=q.x;row.previousZ=q.z;
  }
 }
 report.scenarios.push({order,elapsed:st.elapsed,samples,statuses,records,own:{alive:own.alive,order:own.order,commandStatus:own.commandStatus,position:{x:own.x,z:own.z},morale:own.morale,cohesion:own.cohesion}});
}
writeFileSync('yt06-command.json',JSON.stringify(report,null,2));
console.log('YT06_COMMAND',JSON.stringify(report));
