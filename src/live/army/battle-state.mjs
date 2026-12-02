import { TYPES, DEPLOYMENTS, BOUNDS, clamp, seeded, isRanged } from './battle-config.mjs'; // KTK_MODULE_ONLY
import { formationOffset } from './battle-formations.mjs'; // KTK_MODULE_ONLY
 function create(seed=1600,playerType='sword',playerTeam='blue'){
  if(!TYPES[playerType])throw new RangeError('Unknown player troop type');
  if(playerTeam!=='blue'&&playerTeam!=='red')throw new RangeError('Unknown player team');
  const squads=[],soldiers=[];
  for(const def of DEPLOYMENTS){
   const role=TYPES[def.type],isPlayer=def.team===playerTeam&&def.type===playerType;
   const squad={id:squads.length,type:def.type,team:def.team,name:def.name,
    playerControlled:isPlayer,x:def.x,z:def.z,homeX:def.x,homeZ:def.z,
    facing:def.team==='blue'?Math.PI/2:-Math.PI/2,
    startCount:role.count,alive:role.count,kills:0,enemyId:null,
    spacingScale:1,depthScale:1,frontage:null,lockedFacing:null,
    transitMode:false,transitChangedAt:0,routeClearance:3.4,
    waypoints:[],routeReplans:0,stuckSeconds:0,lastMoveX:def.x,lastMoveZ:def.z,
    commandRoute:[],routeGoal:null,targetSquadId:null,commandStatus:'ready',commandIssuedAt:0,
    commandArrivedAt:null,
    formation:role.formation,combatPosture:'standard',combatPostureSince:0,
    combatPostureCheckAt:0,combatPostureChanges:0,
    order:isPlayer?'hold':'advance',
    fireMode:isRanged(def.type)?'free':'hold',commandElapsed:0,
    morale:1,volleyClock:0,volleyReady:false,volleyWindowUntil:0,
    targetX:def.x,targetZ:def.z,aiCooldown:0,retreatUntil:0,
    stanceChanges:0,commandRevision:0,aiRole:isRanged(def.type)?'fire-support':'frontline',
    tacticalReason:'Hedef arıyor',flankSide:squads.length%2?1:-1,
    rallyX:def.x,rallyZ:def.z,decisionCount:0,lastDecisionAt:-Infinity,
    cohesion:1,underPressure:false,regroupUntil:0,reformUntil:0,nextRetreatEligibleAt:0,operationRole:null,
    aggression:.34+seeded(seed,squads.length,101)*.62,
    judgement:.48+seeded(seed,squads.length,102)*.5,
    nerve:.48+seeded(seed,squads.length,103)*.5,
    initiative:seeded(seed,squads.length,104),
    threatLevel:0,lastThreatAt:-Infinity,lastCounterAt:-Infinity,
    localAdvantage:1,commandStyle:'İlerle',defenseRole:null,supportSquadId:null,aidMissionId:null,aidDecisions:0,
    aidReturnPost:null,aidReturnUntil:0,aidReturnMissionId:null,
    counterStart:null,counterOutcome:null,counterOutcomes:0,
    lastWithdrawalId:null,withdrawalReturns:0,withdrawalRecoveryUntil:0,
    counterGoAt:0,counterIntentId:null,counterPreparations:0};
   squads.push(squad);
   for(let i=0;i<role.count;i++){
    const slot=formationOffset(squad,i);
    soldiers.push({id:soldiers.length,squadId:squad.id,formationIndex:i,team:def.team,
     type:def.type,hp:role.hp,maxHp:role.hp,alive:true,
     x:clamp(squad.x+slot.x,-BOUNDS,BOUNDS),z:clamp(squad.z+slot.z,-BOUNDS,BOUNDS),
     facing:squad.facing,reload:((i*13+seed)%17)*.09,
     attackPose:0,windup:0,hitPose:0,kills:0,
     discipline:.64+seeded(seed,soldiers.length,11)*.36,
     initiative:seeded(seed,soldiers.length,12),
     pace:.85+seeded(seed,soldiers.length,13)*.28,
     offsetX:(seeded(seed,soldiers.length,14)-.5)*1.65,
     offsetZ:(seeded(seed,soldiers.length,15)-.5)*1.6,
     reactionDelay:.12+seeded(seed,soldiers.length,16)*1.15,
     commandSeen:0,responseAt:0,
     suppression:0,sidestepSide:seeded(seed,soldiers.length,17)>.5?1:-1,
     sidestepUntil:0,laneRetryUntil:0,underFireUntil:0,lastEnemyId:null,lastEnemyAt:-Infinity,
     stamina:.75+seeded(seed,soldiers.length,18)*.25,
     // G2: deterministic individual awareness/courage, finite defensive windows.
     awareness:.48+seeded(seed,soldiers.length,19)*.48,
     courage:.38+seeded(seed,soldiers.length,20)*.59,
     microState:'formation',microUntil:0,nextMicroDecision:0,
     guardUntil:0,guardCooldownUntil:0,counterUntil:0,
     rejoinUntil:0,lastThreatAt:-Infinity,threatId:null,
     assistTargetId:null,assistUntil:0,nextSupportCheck:0,
     assistanceCount:0,anticipatedCount:0,
     personalRoute:[],routeComputedAt:-Infinity,routeTargetX:null,routeTargetZ:null,
     stalledTicks:0,
     repeatAttackerHits:0,repeatWindowUntil:0,spacingCount:0});
   }
  }
  return {seed,elapsed:0,tick:0,playerType,playerTeam,playerSquadId:squads.find(s=>s.playerControlled).id,
   squads,soldiers,blueDeaths:0,redDeaths:0,winner:null,events:[],accumulator:0,
   playerPosition:{x:playerTeam==='blue'?-176:176,y:0,z:squads.find(s=>s.playerControlled).z},
   playerBodyHeight:3.55,playerHealth:100,playerActive:true,playerKills:0,playerHitCooldown:0,
   playerHits:[],combatEvents:[],worldObstacles:[],projectiles:[],nextProjectileId:1,
   teamPlans:{blue:{phase:'deploy',focusId:null,lastAt:-Infinity,rallies:0,operation:null,defense:null,
     support:null,supportHistory:[],nextSupportId:1,lastSupportAt:-Infinity,
     communications:{pending:[],history:[],nextId:1,delivered:0,expired:0},
     assaultHistory:[],reassignmentHistory:[],counterHistory:[],
     withdrawal:null,withdrawalHistory:[],nextWithdrawalId:1,lastWithdrawalAt:-Infinity,
     intelligence:{observations:0,enemyRecords:{},doctrine:'unknown',weakFlankSide:-1,exposedId:null,
      mode:'observe',reason:'Düşman gözlemleniyor',failedAssaults:0,lastModeAt:-Infinity}},
    red:{phase:'deploy',focusId:null,lastAt:-Infinity,rallies:0,operation:null,defense:null,
     support:null,supportHistory:[],nextSupportId:1,lastSupportAt:-Infinity,
     communications:{pending:[],history:[],nextId:1,delivered:0,expired:0},
     assaultHistory:[],reassignmentHistory:[],counterHistory:[],
     withdrawal:null,withdrawalHistory:[],nextWithdrawalId:1,lastWithdrawalAt:-Infinity,
     intelligence:{observations:0,enemyRecords:{},doctrine:'unknown',weakFlankSide:1,exposedId:null,
      mode:'observe',reason:'Düşman gözlemleniyor',failedAssaults:0,lastModeAt:-Infinity}}}};
 }
export { create }; // KTK_MODULE_ONLY
