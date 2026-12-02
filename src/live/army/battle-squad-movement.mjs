import { TYPES, BOUNDS, clamp, dist, isRanged, frontDir } from './battle-config.mjs'; // KTK_MODULE_ONLY
import { tacticalRoute, updateTransitFormation } from './battle-commands-and-routes.mjs'; // KTK_MODULE_ONLY
import { interpositionPoint } from './battle-support-plan.mjs'; // KTK_MODULE_ONLY
import { withdrawalRally, withdrawalGuardPost } from './battle-withdrawal.mjs'; // KTK_MODULE_ONLY
import { nearestEnemySquad, closestFriendlyRanged } from './battle-squad-target-selection.mjs'; // KTK_MODULE_ONLY
import { decideAI } from './battle-commander-decisions.mjs'; // KTK_MODULE_ONLY
 function moveSquad(state,s,dt){
  const enemy=s.playerControlled
   ?state.squads.find(e=>e.alive>0&&e.team!==s.team&&e.id===s.targetSquadId)||
     state.squads.find(e=>e.alive>0&&e.team!==s.team&&e.id===s.enemyId)||
     state.squads.filter(e=>e.alive>0&&e.team!==s.team)
       .sort((a,b)=>dist(a,s)-dist(b,s))[0]
   :nearestEnemySquad(state,s);
  s.enemyId=enemy?enemy.id:null;
  if(!enemy){s.order='hold';return;}
  s.aiCooldown=Math.max(0,s.aiCooldown-dt);
  decideAI(state,s,enemy);
  const op=state.teamPlans[s.team].operation;
  const interrupt=(!s.playerControlled&&s.aiRole==='counter-charge')||
   (!s.playerControlled&&s.aiRole==='elastic-defense')||
   (!s.playerControlled&&s.aiRole==='emergency-support');
  const personalTarget=state.squads[s.targetSquadId];
  const objective=!s.playerControlled&&!interrupt&&s.operationRole&&op&&
   state.squads[op.targetId]?.alive>0?state.squads[op.targetId]:
   (interrupt&&personalTarget?.alive>0?personalTarget:enemy);
  if(!s.playerControlled&&!s.operationRole&&!s.defenseRole)s.targetSquadId=enemy.id;
  const d=dist(s,objective),dirX=(objective.x-s.x)/Math.max(.01,d),dirZ=(objective.z-s.z)/Math.max(.01,d);
  let targetX=s.x,targetZ=s.z;
  const targetRange=isRanged(s.type)?s.type==='musket'?64:60:8;
  if(s.order==='follow'){
   targetX=state.playerPosition.x+frontDir(s.team)*8;
   targetZ=state.playerPosition.z;
  }else if(s.order==='retreat'){
   if(!s.playerControlled&&(s.aiRole==='rally'||s.aiRole==='operational-reform')){
    targetX=s.rallyX;targetZ=s.rallyZ;
   }else{
    const fallBack=(!s.playerControlled&&s.aiRole==='elastic-defense')?26:35;
    targetX=s.x-dirX*fallBack;targetZ=s.z-dirZ*fallBack;
   }
  }else if(s.order==='position'&&s.playerControlled){
   // Ordered waypoints advance only after the current route goal is reached.
   if(s.routeGoal&&dist(s,s.routeGoal)<2.8&&s.waypoints.length){
    const next=s.waypoints[0],planned=tacticalRoute(state,s,next);
    if(planned){s.waypoints.shift();s.commandRoute=planned.route;
     s.routeGoal={...next};s.targetX=next.x;s.targetZ=next.z;
     s.routeClearance=planned.clearance;s.commandRevision++;}
   }
   updateTransitFormation(state,s);
   // Advance via the planned corners; never cut diagonally through cover.
   if(s.commandRoute?.length){
    while(s.commandRoute.length>1&&dist(s,s.commandRoute[0])<3.0)s.commandRoute.shift();
    const node=s.commandRoute[0];targetX=node.x;targetZ=node.z;
   }else{targetX=s.targetX;targetZ=s.targetZ;}
  }else if(s.order==='flank'&&!s.playerControlled&&s.operationRole==='flank'&&op){
   // Stage laterally behind a screening unit before swinging into the rear;
   // only then convert the operation into a close-range charge.
   const stage=op.stage==='enveloping'||op.stage==='assault';
   targetX=objective.x+frontDir(s.team)*(stage?20:-35);
   targetZ=objective.z+op.flankSide*(stage?24:58);
  }else if(s.order==='flank'){
   const flankSide=s.playerControlled?(s.id%2?1:-1):s.flankSide;
   const lateral=48*flankSide;
   targetX=objective.x-dirX*targetRange+dirZ*lateral;
   targetZ=objective.z-dirZ*targetRange-dirX*lateral;
  }else if(s.order==='advance'||s.order==='charge'||s.order==='skirmish'){
   const range=s.order==='charge'?2:s.order==='skirmish'?targetRange*.85:targetRange;
   const remaining=Math.max(0,d-range);
   targetX=s.x+dirX*remaining;targetZ=s.z+dirZ*remaining;
   if(s.order==='skirmish'&&d<targetRange*.5){
    targetX=s.x-dirX*12;targetZ=s.z-dirZ*12;
   }
  }else if(s.order==='hold'){
   if(!s.playerControlled&&s.aiRole==='rally'){
    targetX=s.rallyX;targetZ=s.rallyZ;
   }else if(!s.playerControlled&&s.aiRole==='reserve'){
    // The reserve may move into firing distance but never runs past the line.
    targetX=s.x;targetZ=s.z;
   }else{targetX=s.targetX;targetZ=s.targetZ;}
  }
  // A pike screen should stand between nearby attackers and friendly archers/
  // musketeers, not chase a distant enemy and expose the firing line.
  if(!s.playerControlled&&s.aiRole==='screen'&&s.order==='advance'){
   const support=closestFriendlyRanged(state,s);
   if(support){
    const localThreat=state.squads.filter(e=>e.team!==s.team&&e.alive>0)
      .sort((a,b)=>dist(a,support)-dist(b,support))[0];
    if(localThreat){
     const dd=Math.max(.01,dist(localThreat,support));
     const guardDist=clamp(dd*.34,10,25);
     const guardX=support.x+(localThreat.x-support.x)/dd*guardDist;
     const guardZ=support.z+(localThreat.z-support.z)/dd*guardDist;
     // Don't hold a distant guard post when the target is already threatening us.
     if(dd<125){targetX=guardX;targetZ=guardZ;}
     // Adaptive flank shift is bounded: still protects the live shooter.
     if(state.teamPlans[s.team]?.defense?.screenPost){
      targetX=clamp(targetX,-BOUNDS,BOUNDS);
      targetZ=clamp((targetZ+state.teamPlans[s.team].defense.screenPost.z)/2,-BOUNDS,BOUNDS);
     }
    }
   }
  }
  // Support posts are world-space rally destinations. Troops can still
  // defend themselves locally; their commander does not chase across the map.
  const defense=state.teamPlans[s.team]?.defense;
  if(!s.playerControlled&&defense){
   const urgent=s.aiRole==='rally'||s.aiRole==='elastic-defense'||
    (isRanged(s.type)&&s.order==='retreat');
   if(!urgent&&isRanged(s.type)&&
     (s.aiRole==='defensive-fire'||s.aiRole==='reserve'||s.aiRole==='committed-reserve')){
    const post=defense.positions[s.type];
    if(post){targetX=post.x;targetZ=post.z;}
   }else if(!urgent&&s.aiRole==='screen'&&s.defenseRole==='screen'&&
     s.order!=='charge'){
    targetX=defense.screenPost.x;targetZ=defense.screenPost.z;
   }
  }
  const aid=state.teamPlans[s.team]?.support;
  if(!s.playerControlled&&s.aidMissionId===aid?.id&&
     aid?.status==='accepted'&&aid.responderId===s.id){
   const victim=state.squads[aid.requesterId],enemyAid=state.squads[aid.enemyId];
   if(victim?.alive&&enemyAid?.alive){
    const dd=Math.max(1,dist(victim,enemyAid)),reach=clamp(dd*.4,10,24);
    const postX=clamp(victim.x+(enemyAid.x-victim.x)/dd*reach,-BOUNDS,BOUNDS);
    const postZ=clamp(victim.z+(enemyAid.z-victim.z)/dd*reach,-BOUNDS,BOUNDS);
    aid.post={x:postX,z:postZ};
    targetX=postX;targetZ=postZ;
   }
  }
  if(!s.playerControlled&&s.aiRole==='returning-support'&&s.aidReturnPost&&
   s.order==='advance'){
   targetX=s.aidReturnPost.x;targetZ=s.aidReturnPost.z;
  }
  // G5.1: escort never outruns the company it protects, and a sword
  // counter-charge is bounded by the firing line (prevents endless pursuit).
  if(!s.playerControlled&&defense){
   if(s.aiRole==='retreat-escort'&&s.id===defense.escortId){
    const sh=state.squads[defense.escortSquadId];
    const enemyEscort=state.squads[defense.threatId];
    if(sh?.alive){const post=interpositionPoint(sh,enemyEscort?.alive?enemyEscort:null,13);
     targetX=post.x;targetZ=post.z;}
   }else if(s.defenseRole==='intercept'&&s.aiRole==='counter-charge'){
    const sh=state.squads[defense.secondProtectedId??defense.protectedId];
    if(sh?.alive){
     const threat=state.squads[s.targetSquadId];
     const post=interpositionPoint(sh,threat?.alive?threat:null,20);
     // Wait at a real covering position until the charge is released.
     if(state.elapsed<s.counterGoAt&&s.order!=='charge'||dist(s,sh)>68){
      targetX=post.x;targetZ=post.z;
     }
    }
   }else if(s.defenseRole==='intercept'&&
    s.aiRole!=='counter-charge'&&s.aiRole!=='rally'&&
    defense.secondPost&&s.order==='advance'){
    targetX=defense.secondPost.x;targetZ=defense.secondPost.z;
   }
  }
  // G5.2 coordinated falling back: fixed shooter rally, moving shield, bounded
  // rear guard. This does not alter the player's own movement or orders.
  const withdrawal=state.teamPlans[s.team]?.withdrawal;
  if(!s.playerControlled&&withdrawal){
   if(withdrawal.shooterIds?.includes(s.id)){
    const rally=withdrawalRally(withdrawal,s.id);
    if(withdrawal.stage==='reform'||s.order==='retreat'){
     targetX=rally.x;targetZ=rally.z;
    }
   }else if(s.id===withdrawal.screenId||s.id===withdrawal.rearId){
    const post=withdrawalGuardPost(state,withdrawal,s.id);
    if(post){targetX=post.x;targetZ=post.z;}
   }
  }
  // Ally squads are cohesive blocks: avoid occupying the same center.
  if(!s.playerControlled&&s.order!=='hold'&&s.order!=='follow'){
   let avoidX=0,avoidZ=0;
   for(const ally of state.squads){
    if(ally.id===s.id||ally.team!==s.team||!ally.alive)continue;
    const ax=s.x-ally.x,az=s.z-ally.z,ad=Math.hypot(ax,az);
    if(ad<17){const weight=(17-ad)/17;
     avoidX+=(ad>.01?ax/ad:(s.id<ally.id?-1:1))*weight*12;
     avoidZ+=(ad>.01?az/ad:0)*weight*12;}
   }
   targetX+=avoidX;targetZ+=avoidZ;
  }
  const stepX=targetX-s.x,stepZ=targetZ-s.z,len=Math.hypot(stepX,stepZ);
  let speed=TYPES[s.type].speed*(s.order==='charge'?1.07:s.order==='retreat'?1.1:.67);
  if(s.formation==='shield'||s.formation==='square')speed*=.78;
  if(len>.2){const delta=Math.min(len,speed*dt);s.x=clamp(s.x+stepX/len*delta,-BOUNDS,BOUNDS);s.z=clamp(s.z+stepZ/len*delta,-BOUNDS,BOUNDS);}
  if(s.playerControlled&&s.order==='position'){
   const traveled=Math.hypot(s.x-s.lastMoveX,s.z-s.lastMoveZ);
   s.stuckSeconds=traveled<.025&&len>3?s.stuckSeconds+dt:0;
   if(s.stuckSeconds>2.5&&s.routeGoal){
    const recover=tacticalRoute(state,s,s.routeGoal);
    if(recover){s.commandRoute=recover.route;s.routeClearance=recover.clearance;
     s.routeReplans++;s.stuckSeconds=0;}
   }
   s.lastMoveX=s.x;s.lastMoveZ=s.z;
  }
  // Turning to a target is deliberately smoother than teleporting soldiers.
  const desired=s.playerControlled&&s.lockedFacing!=null?s.lockedFacing:
   Math.atan2(objective.x-s.x,objective.z-s.z);
  const angle=Math.atan2(Math.sin(desired-s.facing),Math.cos(desired-s.facing));
  s.facing+=clamp(angle,-2*dt,2*dt);
  s.commandElapsed+=dt;
  if(isRanged(s.type)&&s.fireMode==='volley'){
   s.volleyClock+=dt;
   if(s.volleyClock>=TYPES[s.type].cooldown){
    s.volleyReady=true;s.volleyWindowUntil=state.elapsed+1.35;s.volleyClock=0;
   }
  }
 }
export { moveSquad }; // KTK_MODULE_ONLY
