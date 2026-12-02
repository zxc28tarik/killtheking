import { TYPES, TYPE_ORDER, FORMATIONS, ORDERS, FIRE_MODES, COMBAT_POSTURES, DEPLOYMENTS, BOUNDS, ARROW_SPEED, ARROW_GRAVITY, MAX_ARROWS, meleeElevationReach } from './battle-config.mjs'; // KTK_MODULE_ONLY
import { buildSpatialGrid, nearbySoldiers, distanceManeuver, localAssessment } from './battle-spatial.mjs'; // KTK_MODULE_ONLY
import { setWorldObstacles, firstWorldObstacle, worldLineBlocked, rangedBodyBlocked, friendlyFireLaneBlocked } from './battle-obstacles.mjs'; // KTK_MODULE_ONLY
import { squadCohesionEstimate, formationOffset, updateCombatPosture } from './battle-formations.mjs'; // KTK_MODULE_ONLY
import { create } from './battle-state.mjs'; // KTK_MODULE_ONLY
import { issueOrder, setFormation, routeSegmentClear, planSquadRoute, setTargetSquad, setFrontage, setDepthScale, setDestination, appendWaypoint, clearWaypoints, setFacing, clearFacing, setSpacing, personalCommandAvailable, commandScope, describeCommandStatus, describeMapRejection, updateCommandStatus, setFireMode, setPlayerPosition } from './battle-commands-and-routes.mjs'; // KTK_MODULE_ONLY
import { threatToRanged, readEnemyDoctrine, buildOperation } from './battle-team-planning.mjs'; // KTK_MODULE_ONLY
import { interpositionPoint, buildSupportPlan } from './battle-support-plan.mjs'; // KTK_MODULE_ONLY
import { finishWithdrawal, updateWithdrawalPlan, withdrawalGuardPost } from './battle-withdrawal.mjs'; // KTK_MODULE_ONLY
import { sendCommanderSignal, deliverCommanderSignals, negotiateSupport } from './battle-communications.mjs'; // KTK_MODULE_ONLY
import { updateTeamPlan } from './battle-team-plan-update.mjs'; // KTK_MODULE_ONLY
import { selectEnemySquad } from './battle-squad-target-selection.mjs'; // KTK_MODULE_ONLY
import { nearestEnemy, incomingMeleeWarning, findSupportOpportunity, updatePersonalTactics } from './battle-soldier-behavior.mjs'; // KTK_MODULE_ONLY
import { soldierGuard, traceRangedAttack, launchArrow, raycastPlayer, advanceProjectiles, tracePlayerMusket } from './battle-projectile-contacts.mjs'; // KTK_MODULE_ONLY
import { damageSoldier, raycastSoldier, soldierInCone, firstBodyBeforePlayer, setPlayerHealth, drainPlayerHits, drainCombatEvents } from './battle-damage-and-hit-resolution.mjs'; // KTK_MODULE_ONLY
import { step } from './battle-simulation.mjs'; // KTK_MODULE_ONLY
import { snapshot } from './battle-snapshot.mjs'; // KTK_MODULE_ONLY
 const armyApi = {TYPES,TYPE_ORDER,FORMATIONS,COMBAT_POSTURES,ORDERS,FIRE_MODES,DEPLOYMENTS,BOUNDS,
  updateCombatPosture,
  create,issueOrder,setFormation,setFireMode,setPlayerPosition,
  setDestination,appendWaypoint,clearWaypoints,setFacing,clearFacing,setSpacing,setFrontage,setDepthScale,
  setTargetSquad,planSquadRoute,routeSegmentClear,updateCommandStatus,describeCommandStatus,describeMapRejection,personalCommandAvailable,commandScope,formationOffset,step,snapshot,
  updateTeamPlan,buildOperation,buildSupportPlan,interpositionPoint,negotiateSupport,
  updateWithdrawalPlan,withdrawalGuardPost,finishWithdrawal,
  deliverCommanderSignals,sendCommanderSignal,readEnemyDoctrine,selectEnemySquad,threatToRanged,nearestEnemy,
  damageSoldier,soldierGuard,traceRangedAttack,raycastSoldier,soldierInCone,meleeElevationReach,setPlayerHealth,drainPlayerHits,drainCombatEvents,
  launchArrow,advanceProjectiles,raycastPlayer,tracePlayerMusket,ARROW_SPEED,ARROW_GRAVITY,MAX_ARROWS,
  setWorldObstacles,firstWorldObstacle,worldLineBlocked,rangedBodyBlocked,firstBodyBeforePlayer,
  localAssessment,friendlyFireLaneBlocked,squadCohesionEstimate,
  updatePersonalTactics,incomingMeleeWarning,findSupportOpportunity,
  buildSpatialGrid,nearbySoldiers,distanceManeuver};
export default armyApi; // KTK_MODULE_ONLY
