import { dist, isRanged } from './battle-config.mjs'; // KTK_MODULE_ONLY
import { teamMembers, threatToRanged, readEnemyDoctrine, buildOperation } from './battle-team-planning.mjs'; // KTK_MODULE_ONLY
import { buildSupportPlan } from './battle-support-plan.mjs'; // KTK_MODULE_ONLY
import { finishWithdrawal, updateWithdrawalPlan } from './battle-withdrawal.mjs'; // KTK_MODULE_ONLY
import { recordSupportStatus, negotiateSupport } from './battle-communications.mjs'; // KTK_MODULE_ONLY
 // Observe active defender counter-charges at strategy cadence. A squad's
 // contribution is judged by actual attrition and distance from friendly shooters.
 function evaluateCounterCharges(state,team,plan){
  const allies=teamMembers(state,team);
  const shooters=allies.filter(a=>isRanged(a.type));
  for(const captain of allies){
   if(captain.playerControlled||isRanged(captain.type))continue;
   const target=state.squads[captain.targetSquadId];
   // Destroying the attacker completes a defensive counter-charge immediately.
   const prior=captain.counterStart;
   if(prior&&target&&target.team!==team&&target.alive<=0&&
      prior.targetId===target.id){
    const audit={at:state.elapsed,captainId:captain.id,targetId:target.id,
     enemyLoss:prior.enemyStart,friendlyLoss:Math.max(0,prior.ownStart-captain.alive),
     protectionGain:0,outcome:'successful'};
    plan.counterHistory.push(audit);
    if(plan.counterHistory.length>12)plan.counterHistory.shift();
    captain.counterOutcome='successful';captain.counterOutcomes++;
    captain.counterStart=null;
    continue;
   }
   const active=captain.aiRole==='counter-charge'&&target?.alive>0&&target.team!==team;
   if(!active){captain.counterStart=null;continue;}
   const guardDistance=()=>shooters.length?Math.min(...shooters.map(s=>dist(s,target))):0;
   if(!prior||prior.targetId!==target.id){
    captain.counterStart={at:state.elapsed,targetId:target.id,
     ownStart:captain.alive,enemyStart:target.alive,guardDistance:guardDistance()};
    continue;
   }
   if(state.elapsed-prior.at<9)continue;
   const enemyLoss=Math.max(0,prior.enemyStart-target.alive);
   const friendlyLoss=Math.max(0,prior.ownStart-captain.alive);
   const protectionGain=guardDistance()-prior.guardDistance;
   const outcome=enemyLoss>friendlyLoss+1||protectionGain>15?'successful':
    friendlyLoss>enemyLoss+2?'failed':'contested';
   const audit={at:state.elapsed,captainId:captain.id,targetId:target.id,
    enemyLoss,friendlyLoss,protectionGain:Math.round(protectionGain*10)/10,outcome};
   plan.counterHistory.push(audit);
   if(plan.counterHistory.length>12)plan.counterHistory.shift();
   captain.counterOutcome=outcome;captain.counterOutcomes++;
   captain.counterStart=null;
  }
 }
 function updateTeamPlan(state,team,force=false){
  const plan=state.teamPlans[team];
  if(!force&&state.elapsed-plan.lastAt<4.5)return plan;
  plan.lastAt=state.elapsed;
  const allies=teamMembers(state,team),enemies=state.squads.filter(s=>s.team!==team&&s.alive>0);
  if(!enemies.length){
   if(plan.withdrawal)finishWithdrawal(state,team,plan,'Savaş sona erdi');
   plan.phase='victory';plan.focusId=null;plan.operation=null;plan.defense=null;
   if(plan.support&&(plan.support.status==='accepted'||plan.support.status==='requested'))
    recordSupportStatus(state,team,plan.support,'fulfilled','Savaş sona erdi');
   return plan;}
  const ownCount=allies.reduce((v,s)=>v+s.alive,0);
  const enemyCount=enemies.reduce((v,s)=>v+s.alive,0);
  const nearestPair=allies.reduce((best,a)=>{
   for(const e of enemies){const d=dist(a,e);if(d<best.d)best={d,a,e};}
   return best;
  },{d:Infinity,a:null,e:null});
  plan.phase=ownCount<enemyCount*.48?'recover':
   nearestPair.d>105?'approach':nearestPair.d>35?'engage':'press';
  // Shared target creates converging pressure, but a role can override to
  // protect vulnerable friendly ranged squads from a close melee threat.
  const candidates=enemies.map(e=>{
   const near=allies.reduce((best,a)=>Math.min(best,dist(a,e)),Infinity);
   const fragile=e.type==='musket'?2.3:e.type==='bow'?2.0:e.type==='sword'?1.0:.5;
   const weakened=1-e.alive/e.startCount;
   return {e,score:fragile+weakened*2.2+Math.max(0,(150-near)/65)
    +threatToRanged(state,e,team)*1.25};
  }).sort((a,b)=>b.score-a.score||a.e.id-b.e.id);
  plan.focusId=candidates[0]?.e.id??null;
  const intel=readEnemyDoctrine(state,team,plan);
  // An exposed firing unit is a valid opportunity for a flank commander,
  // but do not interrupt a coordinated assault every 4.5 seconds.
  const active=plan.operation&&['pinning','enveloping','assault','regroup'].includes(plan.operation.stage)&&
   state.squads[plan.operation.targetId]?.alive>0;
  if(!active&&intel.exposedId!==null&&intel.mode==='exploit-gap')
   plan.focusId=intel.exposedId;
  if(active)plan.focusId=plan.operation.targetId;
  plan.operation=buildOperation(state,team,plan);
  evaluateCounterCharges(state,team,plan);
  plan.defense=buildSupportPlan(state,team,plan);
  updateWithdrawalPlan(state,team,plan);
  negotiateSupport(state,team,plan);
  plan.rallies++;
  return plan;
 }
export { evaluateCounterCharges, updateTeamPlan }; // KTK_MODULE_ONLY
