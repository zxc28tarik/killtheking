import { buildSpatialGrid } from './battle-spatial.mjs'; // KTK_MODULE_ONLY
import { updateCombatPosture } from './battle-formations.mjs'; // KTK_MODULE_ONLY
import { updateCommandStatus } from './battle-commands-and-routes.mjs'; // KTK_MODULE_ONLY
import { deliverCommanderSignals } from './battle-communications.mjs'; // KTK_MODULE_ONLY
import { updateTeamPlan } from './battle-team-plan-update.mjs'; // KTK_MODULE_ONLY
import { moveSquad } from './battle-squad-movement.mjs'; // KTK_MODULE_ONLY
import { advanceProjectiles } from './battle-projectile-contacts.mjs'; // KTK_MODULE_ONLY
import { updateMorale, computeActiveRanks } from './battle-morale-and-ranks.mjs'; // KTK_MODULE_ONLY
import { updateSoldierBatch } from './battle-soldier-update.mjs'; // KTK_MODULE_ONLY
 function oneTick(state,dt){
  state.elapsed+=dt;state.tick++;
  state.playerHitCooldown=Math.max(0,state.playerHitCooldown-dt);
  deliverCommanderSignals(state,'blue');
  deliverCommanderSignals(state,'red');
  if(state.tick===1||state.tick%54===0){
   updateMorale(state);
   updateTeamPlan(state,'blue',true);
   updateTeamPlan(state,'red',true);
  }
  for(const s of state.squads)if(s.alive)moveSquad(state,s,dt);
  for(const s of state.squads)if(s.alive)updateCombatPosture(state,s);
  // Build ONCE per physics tick. Querying a 2.5/8/13m radius should not
  // scan all 140 soldiers for every person in a large open field.
  state._spatialIndex=buildSpatialGrid(state);
  // Keep rows compact as casualties open gaps in the line. Stable original
  // soldier order prevents shuffling every frame, and player commands remain
  // authoritative over which formation is used.
  const {nextRank,activeRank}=computeActiveRanks(state);
  updateSoldierBatch(state,dt,nextRank,activeRank);
  // Acknowledgement reflects actual troop locations, never just a button click.
  if(state.tick%3===0)updateCommandStatus(state);
  // No indexed data escapes this tick; arrow/raycast handlers read live poses.
  state._spatialIndex=null;
  // Progress every flying arrow, including incoming fire against the player.
  advanceProjectiles(state,dt);
  for(const s of state.squads)if(s.volleyReady&&state.elapsed>=s.volleyWindowUntil)
   s.volleyReady=false;
  const blue=state.squads.filter(s=>s.team==='blue').reduce((a,s)=>a+s.alive,0);
  const red=state.squads.filter(s=>s.team==='red').reduce((a,s)=>a+s.alive,0);
  if(!blue||!red)state.winner=blue>red?'blue':red>blue?'red':'draw';
 }
 function step(state,dt){
  if(state.winner||!Number.isFinite(dt)||dt<=0)return;
  state.accumulator=Math.min(.35,state.accumulator+dt);
  while(state.accumulator>=.08&&!state.winner){oneTick(state,.08);state.accumulator-=.08;}
 }
export { oneTick, step }; // KTK_MODULE_ONLY
