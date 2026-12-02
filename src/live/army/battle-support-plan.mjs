import { BOUNDS, clamp, dist, isRanged, frontDir } from './battle-config.mjs'; // KTK_MODULE_ONLY
import { pointBlocked } from './battle-commands-and-routes.mjs'; // KTK_MODULE_ONLY
import { teamMembers } from './battle-team-planning.mjs'; // KTK_MODULE_ONLY
import { nearestEnemy } from './battle-soldier-behavior.mjs'; // KTK_MODULE_ONLY
import { step } from './battle-simulation.mjs'; // KTK_MODULE_ONLY
 // Geometry is recomputed at decision cadence; the move-level escort uses
 // live positions to avoid a stale guard post while the shooters retreat.
 function interpositionPoint(shooter,attacker,distance=15){
  if(!shooter)return null;
  const dx=attacker?attacker.x-shooter.x:frontDir(shooter.team);
  const dz=attacker?attacker.z-shooter.z:0;
  const len=Math.max(.01,Math.hypot(dx,dz));
  return {x:clamp(shooter.x+dx/len*distance,-BOUNDS,BOUNDS),
   z:clamp(shooter.z+dz/len*distance,-BOUNDS,BOUNDS)};
 }
 // Both ranged companies hold a shared defensive fire base instead of
 // independently charging, flanking and abandoning each other's firing lanes.
 // All squad ids are stable, but missing/destroyed squads are re-evaluated every
 // strategy cycle. This is advisory: the player's squad is never commandeered.
 function buildSupportPlan(state,team,plan){
  const friendly=teamMembers(state,team),enemy=teamMembers(state,team==='blue'?'red':'blue');
  const shooters=friendly.filter(s=>isRanged(s.type));
  if(!shooters.length)return null;
  const musket=shooters.find(s=>s.type==='musket')||null;
  const bow=shooters.find(s=>s.type==='bow')||null;
  const melee=friendly.filter(s=>!isRanged(s.type));
  const availableAI=melee.filter(s=>!s.playerControlled&&s.morale>.1);
  const screen=availableAI.find(s=>s.type==='pike')||availableAI.find(s=>s.type==='sword')||null;
  const intercept=availableAI.find(s=>s.type==='sword'&&s.id!==screen?.id)||
   availableAI.find(s=>s.id!==screen?.id)||null;
  let centerZ=shooters.reduce((a,s)=>a+s.homeZ,0)/shooters.length;
  const frontX=melee.length?melee.reduce((a,s)=>a+s.x,0)/melee.length:
   shooters.reduce((a,s)=>a+s.x,0)/shooters.length;
  const nearestFront=enemy.reduce((best,e)=>Math.min(best,Math.abs(e.x-frontX)),Infinity);
  const direction=frontDir(team);
  const behind=nearestFront>130?12:nearestFront>80?0:nearestFront>42?-30:-48;
  let anchorX=clamp(frontX+direction*behind,-BOUNDS+65,BOUNDS-65);
  // G5.4 contact recovery v2: after escorts are lost, the surviving AI
  // firing line advances towards an actual reachable firing position in BOTH
  // world axes. The previous X-only approach ignored lateral Z separation:
  // opposing companies could both wait 120m apart even though their ranged
  // weapon ranges are < 100m, or travel in parallel across the meadow.
  // Derive one center from living shooters, preserve the formation offsets,
  // and cap the tactical correction per planning cycle. The human's HOLD
  // command remains authoritative: its squad is never repositioned here.
  if(!melee.length){
   const shooterCenterX=shooters.reduce((sum,s)=>sum+s.x,0)/shooters.length;
   const shooterCenterZ=shooters.reduce((sum,s)=>sum+s.z,0)/shooters.length;
   const nearestEnemy=enemy.reduce((best,e)=>{
    const dd=shooters.reduce((d,s)=>Math.min(d,dist(s,e)),Infinity);
    return !best||dd<best.distance?{enemy:e,distance:dd}:best;
   },null);
   if(nearestEnemy){
    const deltaX=nearestEnemy.enemy.x-shooterCenterX;
    const deltaZ=nearestEnemy.enemy.z-shooterCenterZ;
    const distance=Math.hypot(deltaX,deltaZ);
    const preferredStandOff=shooters.some(s=>s.type==='bow')?73:82;
    const step=clamp(distance-preferredStandOff,-12,14);
    const aimX=distance>.01?deltaX/distance:direction;
    const aimZ=distance>.01?deltaZ/distance:0;
    const avgRow=shooters.reduce((sum,s)=>sum+(s.type==='musket'?2:-9),0)/shooters.length;
    const avgFlank=shooters.reduce((sum,s)=>sum+(s.type==='musket'?-17:17),0)/shooters.length;
    anchorX=clamp(shooterCenterX+aimX*step+direction*avgRow,
     -BOUNDS+65,BOUNDS-65);
    centerZ=clamp(shooterCenterZ+aimZ*step-avgFlank,
     -BOUNDS+65,BOUNDS-65);
   }else{
    anchorX=clamp(shooterCenterX,-BOUNDS+65,BOUNDS-65);
    centerZ=clamp(shooterCenterZ,-BOUNDS+65,BOUNDS-65);
   }
  }
  const threats=[];
  for(const shooter of shooters){
   const pursuer=enemy.filter(e=>!isRanged(e.type))
    .map(e=>({enemy:e,shooter,distance:dist(e,shooter)}))
    .sort((a,b)=>a.distance-b.distance)[0];
   if(pursuer&&pursuer.distance<100)threats.push(pursuer);
  }
  threats.sort((a,b)=>a.distance-b.distance||a.enemy.id-b.enemy.id);
  const priority=threats[0]||null;
  const endangered=!!priority&&priority.distance<67;
  const teamPhase=shooters.length===1?'single-fire-base':
   endangered?'under-attack':nearestFront<155?'protected-fire-base':'forming-fire-base';
  const slot=type=>{
   const row=type==='musket'?2:-9;
   const flank=type==='musket'?-17:17;
   return {x:clamp(anchorX-direction*row,-BOUNDS,BOUNDS),z:clamp(centerZ+flank,-BOUNDS,BOUNDS)};
  };
  const screenPost={x:clamp(anchorX+direction*25,-BOUNDS,BOUNDS),z:centerZ};
  if(priority){
   // The guard should interpose rather than sprint beyond a raider.
   const victim=priority.shooter,raider=priority.enemy;
   const dd=Math.max(1,dist(victim,raider)),reach=clamp(dd*.42,12,25);
   screenPost.x=clamp(victim.x+(raider.x-victim.x)/dd*reach,-BOUNDS,BOUNDS);
   screenPost.z=clamp(victim.z+(raider.z-victim.z)/dd*reach,-BOUNDS,BOUNDS);
  }
  // G5.1: both ranged companies get their OWN threat assessment. Never
  // reassign the human captain, even when the whole firing line is threatened.
  const coverage=shooters.map(shooter=>{
   const candidates=enemy.filter(e=>!isRanged(e.type))
    .map(e=>({enemy:e,distance:dist(shooter,e)}))
    .sort((a,b)=>a.distance-b.distance||a.enemy.id-b.enemy.id);
   const nearest=candidates[0];
   return {shooterId:shooter.id,enemyId:nearest?.enemy.id??null,
    distance:nearest?.distance??Infinity,
    urgency:nearest?clamp((115-nearest.distance)/115,0,1):0};
  });
  const second=coverage.filter(c=>c.enemyId!==null&&c.distance<105&&
   c.shooterId!==(priority?.shooter.id??null))
   .sort((a,b)=>a.distance-b.distance||a.shooterId-b.shooterId)[0]||null;
  const retreating=shooters.filter(sh=>sh.order==='retreat')
   .map(sh=>({sh,threat:coverage.find(c=>c.shooterId===sh.id)}))
   .filter(o=>o.threat&&o.threat.distance<115)
   .sort((a,b)=>a.threat.distance-b.threat.distance)[0]||null;
  const escort=retreating?(screen||intercept):null;
  // A second guard can react at the other firing position instead of marching
  // to the primary threatened shooter along with the spear wall.
  const secondPost=second?interpositionPoint(
   state.squads[second.shooterId],state.squads[second.enemyId],16):null;
  const escortPost=retreating?interpositionPoint(
   retreating.sh,state.squads[retreating.threat.enemyId],13):null;
  // G5.4 — keep the existing firing base, but pivot its protecting wing
  // towards the strongest ACTUAL melee threat. The rotation is capped per
  // strategy cycle and decays gradually when pressure disappears, preventing
  // implausible synchronous left/right jumps by the entire army.
  const flankThreats=coverage.filter(c=>c.enemyId!==null&&c.distance<90)
   .map(c=>({ ...c,sh:state.squads[c.shooterId],foe:state.squads[c.enemyId]}))
   .filter(c=>c.sh?.alive&&c.foe?.alive);
  let weighted=0,weights=0;
  for(const c of flankThreats){
   const weight=1+3*c.urgency;
   const offset=c.foe.z-c.sh.z;
   const wing=Math.abs(offset)>3?Math.sign(offset):Math.sign(c.sh.z-centerZ)||1;
   weighted+=wing*weight;weights+=weight;
  }
  const desiredShift=weights?clamp(weighted/weights*26,-26,26):0;
  const previousShift=Number.isFinite(plan.defense?.flankShift)?plan.defense.flankShift:0;
  const flankShift=previousShift+clamp(desiredShift-previousShift,-9,9);
  const biasPosition=(pt,delta)=>pt?{
   x:pt.x,z:clamp(pt.z+delta,-BOUNDS+25,BOUNDS-25)}:null;
  // The spear screen leans toward the threatened wing. An available sword
  // intercept stays on the other flank when two shooters face split threats.
  const adjustedScreen=biasPosition(screenPost,flankShift);
  const adjustedSecond=secondPost?biasPosition(secondPost,-flankShift*.3):null;
  const positions={musket:slot('musket'),bow:slot('bow')};
  for(const shooter of shooters){
   if(shooter.playerControlled)continue; // Never displace a human-held post.
   const cover=coverage.find(c=>c.shooterId===shooter.id);
   if(!cover||cover.distance>=85)continue;
   const foe=state.squads[cover.enemyId];
   const side=Math.sign(shooter.z-(foe?.z??shooter.z))||
    (shooter.type==='musket'?-1:1);
   const post=positions[shooter.type];
   const retreat=cover.distance<42?10:cover.distance<65?6:2;
   const shifted={x:clamp(post.x-direction*retreat,-BOUNDS+25,BOUNDS-25),
    z:clamp(post.z+side*Math.min(14,4+cover.urgency*10),-BOUNDS+25,BOUNDS-25)};
   // Preserve a legal open firing post instead of walking into a tree/trunk.
   if(!pointBlocked(state,shifted.x,shifted.z))positions[shooter.type]=shifted;
  }
  return {phase:teamPhase,anchorX,anchorZ:centerZ,
   flankShift,flankThreats:flankThreats.length,frontRevision:
    (plan.defense?.frontRevision||0)+(Math.abs(flankShift-previousShift)>1?1:0),
   musketId:musket?.id??null,bowId:bow?.id??null,
   screenId:screen?.id??null,interceptId:intercept?.id??null,
   threatId:priority?.enemy.id??null,protectedId:priority?.shooter.id??null,
   danger:endangered,threatDistance:priority?.distance??null,
   screenPost:adjustedScreen,positions,
   coverage,secondThreatId:second?.enemyId??null,
   secondProtectedId:second?.shooterId??null,secondPost:adjustedSecond,
   escortId:escort?.id??null,escortSquadId:retreating?.sh.id??null,
   escortPost,refreshedAt:state.elapsed};
 }
export { interpositionPoint, buildSupportPlan }; // KTK_MODULE_ONLY
