import { dist, isRanged } from './battle-config.mjs'; // KTK_MODULE_ONLY
import { teamMembers, threatToRanged } from './battle-team-planning.mjs'; // KTK_MODULE_ONLY
 function targetScore(state,s,enemy,plan){
  const d=dist(s,enemy),frac=enemy.alive/enemy.startCount;
  const vulnerability=(1-frac)*3;
  let matchup=0;
  if(s.type==='sword')matchup=enemy.type==='musket'?4.5:enemy.type==='bow'?3.7:enemy.type==='pike'?-2:1;
  else if(s.type==='pike')matchup=enemy.type==='sword'?4:enemy.type==='pike'?1.5:enemy.type==='musket'?.5:0;
  else if(s.type==='musket')matchup=enemy.type==='pike'?3:enemy.type==='sword'?2.7:enemy.type==='bow'?1:0;
  else matchup=enemy.type==='sword'?3:enemy.type==='pike'?1.7:enemy.type==='bow'?1:0;
  const protect=threatToRanged(state,enemy,s.team)*(s.type==='pike'?4:s.type==='sword'?2.5:1.5);
  return matchup+vulnerability+protect+Math.max(0,(180-d)/45)
   +(plan.focusId===enemy.id?1.8:0)+(s.targetSquadId===enemy.id?1.25:0);
 }
 function selectEnemySquad(state,s,plan){
  const enemies=state.squads.filter(e=>e.alive>0&&e.team!==s.team);
  if(!enemies.length)return null;
  let best=enemies[0],bestScore=-Infinity;
  for(const e of enemies){const score=targetScore(state,s,e,plan);
   if(score>bestScore){best=e;bestScore=score;}}
  // Do not flip a target every tick; lose the lock only when a new target
  // is genuinely more important or the current one has been destroyed.
  const previous=state.squads[s.targetSquadId];
  if(previous&&previous.alive>0&&previous.team!==s.team){
   const oldScore=targetScore(state,s,previous,plan);
   if(bestScore<oldScore+2)return previous;
  }
  return best;
 }
 function nearestEnemySquad(state,squad){
  const plan=state.teamPlans[squad.team];
  return selectEnemySquad(state,squad,plan);
 }
 function closestFriendlyRanged(state,squad){
  const options=teamMembers(state,squad.team).filter(s=>isRanged(s.type));
  return options.reduce((best,s)=>!best||dist(s,squad)<dist(best,squad)?s:best,null);
 }
export { targetScore, selectEnemySquad, nearestEnemySquad, closestFriendlyRanged }; // KTK_MODULE_ONLY
