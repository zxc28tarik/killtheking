 function updateMorale(state){
  for(const squad of state.squads){
   if(!squad.alive){squad.morale=0;continue;}
   const fraction=squad.alive/squad.startCount;
   let supporters=0,pressure=0,memberCount=0,suppressionSum=0;
   for(const other of state.squads){
    if(other.alive<=0)continue;
    if(other.team===squad.team){
     if(other.id!==squad.id&&dist(other,squad)<65)supporters++;
    }else if(dist(other,squad)<45)pressure++;
   }
   const reformBonus=squad.aiRole==='rally'&&squad.order==='hold'?.12:0;
   for(const u of state.soldiers){
    if(!u.alive||u.squadId!==squad.id)continue;
    memberCount++;suppressionSum+=u.suppression||0;
   }
   const incoming=memberCount?suppressionSum/memberCount:0;
   const captainNerve=squad.nerve??.7;
   squad.morale=clamp(.23+fraction*.56+supporters*.075-pressure*.085+
    reformBonus-incoming*(.12+(1-captainNerve)*.12),.08,1);
   const physical=squadCohesionEstimate(state,squad);
   squad.cohesion=clamp(.40+supporters*.12+(squad.order==='hold'?.20:0)-
     (squad.order==='charge'?.18:0),.2,1)*.55+physical*.45;
  }
 }
 // Private per-match scratch; no serialized state or cross-match aliasing.
 const formationRankScratch=new WeakMap();
 function computeActiveRanks(state){
  let scratch=formationRankScratch.get(state);
  if(!scratch){
   scratch={nextRank:[],activeRank:[]};
   formationRankScratch.set(state,scratch);
  }
  const {nextRank,activeRank}=scratch;
  nextRank.length=state.squads.length;nextRank.fill(0);
  activeRank.length=state.soldiers.length;activeRank.fill(undefined);
  for(const soldier of state.soldiers)if(soldier.alive)
   activeRank[soldier.id]=nextRank[soldier.squadId]++;
  return scratch;
 }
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
  for(const soldier of state.soldiers){
   if(!soldier.alive)continue;
   const squad=state.squads[soldier.squadId],role=TYPES[soldier.type];
   const ranged=isRanged(soldier.type);
   soldier.suppression=Math.max(0,(soldier.suppression||0)-dt*.085);
   soldier.stamina=clamp((soldier.stamina??1)+dt*(squad.order==='charge'?-.014:.008),.45,1);
   if(soldier.commandSeen!==squad.commandRevision){
    soldier.commandSeen=squad.commandRevision;
    soldier.responseAt=state.elapsed+soldier.reactionDelay*(1.45-soldier.discipline);
   }
   const reacting=state.elapsed<soldier.responseAt;
   const slot=formationOffset(squad,activeRank[soldier.id],Math.max(1,nextRank[soldier.squadId]));
   // Individuals don't occupy perfect grid coordinates or walk at identical pace.
   let destX=squad.x+slot.x+soldier.offsetX,destZ=squad.z+slot.z+soldier.offsetZ;
   let nearFoe=nearestEnemy(state,soldier,ranged?role.range:18,
     squad.targetSquadId);
   const closeThreat=nearestEnemy(state,soldier,ranged?15:8,null);
   const personal=updatePersonalTactics(state,soldier,squad,closeThreat,
    destX,destZ);
   if(personal==='assist'&&soldier.assistTargetId!=null){
    const supportedEnemy=state.soldiers[soldier.assistTargetId];
    if(supportedEnemy?.alive&&dist(soldier,supportedEnemy)<14){
     // Prefer a local rescue target, but never ignore an attacker at arm's
     // length and never pull a holding rank away by more than six units.
     if(!nearFoe||dist(soldier,nearFoe)>6.5)nearFoe=supportedEnemy;
     const dirX=supportedEnemy.x-soldier.x,dirZ=supportedEnemy.z-soldier.z;
     const d=Math.max(.01,Math.hypot(dirX,dirZ));
     const assistStep=squad.order==='hold'?3.2:6.2;
     destX+=dirX/d*assistStep;destZ+=dirZ/d*assistStep;
    }
   }
   // Archer and musketeer self-preservation: two soldiers who heard the same
   // order may peel apart to make room without abandoning their officer.
   if(personal==='evade'&&closeThreat&&squad.order!=='charge'){
    const dd=Math.max(.1,dist(soldier,closeThreat));
    const nx=(soldier.x-closeThreat.x)/dd,nz=(soldier.z-closeThreat.z)/dd;
    const lateral=2.5+(1-soldier.discipline)*1.7;
    destX+=nx*4.3-nz*lateral*soldier.sidestepSide;
    destZ+=nz*4.3+nx*lateral*soldier.sidestepSide;
   }
   // Pike crews prefer their weapon's reach instead of allowing swordsmen
   // to hug the shaft. The movement stays bounded around the assigned slot.
   if(soldier.type==='pike'&&closeThreat&&personal==='evade'&&
       dist(soldier,closeThreat)<2.8){
    const d=Math.max(.01,dist(soldier,closeThreat));
    destX+=(soldier.x-closeThreat.x)/d*2.8;
    destZ+=(soldier.z-closeThreat.z)/d*2.8;
   }
   // Tactical spacing independent of arbitrary animation timing.
   const spacing=distanceManeuver(soldier,squad,closeThreat,state.elapsed);
   if(!reacting&&(personal==='evade'||personal==='engage'||personal==='guard')){
    destX+=spacing.x;destZ+=spacing.z;
    if(spacing.kind!=='none'&&state.tick%5===soldier.id%5)soldier.spacingCount++;
   }
   if(soldier.sidestepUntil>state.elapsed&&nearFoe){
    const dd=Math.max(.1,dist(soldier,nearFoe));
    destX+=(nearFoe.z-soldier.z)/dd*2.6*soldier.sidestepSide;
    destZ-=(nearFoe.x-soldier.x)/dd*2.6*soldier.sidestepSide;
   }
   // Melee fighters disengage slightly from the row when threatened. A hold
   // command limits pursuit, but never forbids self-defence at arm's length.
   const mayFight=!reacting&&personal!=='guard'&&personal!=='return'&&
    (!ranged&&(
    personal==='assist'||squad.order==='charge'||squad.order==='advance'||squad.order==='flank'||
    squad.order==='skirmish'||((squad.order==='hold'||squad.order==='position')&&
      nearFoe&&dist(soldier,nearFoe)<6.7)));
   if(mayFight&&nearFoe&&dist(soldier,nearFoe)>role.range*.68){
    const d=dist(soldier,nearFoe),desired=squad.order==='hold'?2.5:role.range*.66;
    const push=clamp((d-desired)/Math.max(1,d),0,1);
    destX+= (nearFoe.x-destX)*push*(.45+.45*soldier.initiative);
    destZ+= (nearFoe.z-destZ)*push*(.45+.45*soldier.initiative);
   }
   // Mevzi tut is not a pursuit command. Self-defence is limited to a small
   // personal bubble; the soldier rejoins the rank after danger passes.
   if((squad.order==='hold'||squad.order==='position')&&personal!=='formation'){
    const leash=personal==='evade'?8:personal==='guard'?3.5:6;
    const ax=destX-(squad.x+slot.x+soldier.offsetX);
    const az=destZ-(squad.z+slot.z+soldier.offsetZ);
    const length=Math.hypot(ax,az);
    if(length>leash){destX-=ax*(1-leash/length);destZ-=az*(1-leash/length);}
   }
   // Small personal anticipation/side-step; seeded, smooth and bounded.
   const wiggle=.27+.38*(1-soldier.discipline);
   destX+=Math.sin(state.elapsed*(.5+soldier.initiative*.4)+soldier.id*2.17)*wiggle;
   destZ+=Math.cos(state.elapsed*(.47+soldier.initiative*.3)+soldier.id*1.93)*wiggle;
   if(reacting){destX=soldier.x;destZ=soldier.z;}
   // Deterministic local personal-space repulsion. Prevent troop models from
   // stacking at the same point during a charge or while ranks re-form.
   let avoidX=0,avoidZ=0;
   for(const other of nearbySoldiers(state,soldier.x,soldier.z,2.5)){
    if(!other.alive||other.id===soldier.id)continue;
    const sx=soldier.x-other.x,sz=soldier.z-other.z;
    if(Math.abs(sx)>2.5||Math.abs(sz)>2.5)continue;
    const sepSq=sx*sx+sz*sz;
    if(sepSq>0.01&&sepSq<2.5*2.5){
     const sep=Math.sqrt(sepSq),force=(2.5-sep)/2.5;
     avoidX+=sx/sep*force;avoidZ+=sz/sep*force;
    }else if(sepSq<=.01){
     avoidX+=(soldier.id<other.id?-1:1)*.5;
    }
   }
   if(!reacting){
    destX+=clamp(avoidX,-2.8,2.8);
    destZ+=clamp(avoidZ,-2.8,2.8);
   }
   // G4.3: each man takes his own detour if the direct slot is behind
   // a solid obstacle. Cache per-soldier paths instead of running A* every tick.
   if(squad.playerControlled&&state.worldObstacles.length&&!reacting){
    const from={x:soldier.x,z:soldier.z},goal={x:destX,z:destZ};
    const clear=routeSegmentClear(state,from,goal,.65);
    if(clear){soldier.personalRoute=[];}
    else{
     const changed=soldier.routeTargetX==null||
      Math.hypot(soldier.routeTargetX-destX,soldier.routeTargetZ-destZ)>8;
     if((changed||state.elapsed-soldier.routeComputedAt>1.7)&&
        !(!changed&&soldier.personalRoute.length)){
      soldier.personalRoute=planSquadRoute(state,from,goal,.70)||[];
      soldier.routeComputedAt=state.elapsed;
      soldier.routeTargetX=destX;soldier.routeTargetZ=destZ;
     }
     while(soldier.personalRoute.length>1&&
       dist(from,soldier.personalRoute[0])<1.3)soldier.personalRoute.shift();
     if(soldier.personalRoute.length){
      const next=soldier.personalRoute[0];
      destX=next.x;destZ=next.z;
     }
    }
   }
   const dx=destX-soldier.x,dz=destZ-soldier.z,d=Math.hypot(dx,dz);
   if(d>.3){const move=Math.min(Math.max(0,d-(squad.order==='charge'&&!ranged?.85:.3)),role.speed*dt*soldier.pace*(squad.formation==='shield'?.72:1));
    let nextX=clamp(soldier.x+dx/d*move*(.82+.18*soldier.stamina),-BOUNDS,BOUNDS);
    let nextZ=clamp(soldier.z+dz/d*move*(.82+.18*soldier.stamina),-BOUNDS,BOUNDS);
    // Player-led ranks cannot cut straight through a physical obstacle even
    // when their personal formation offsets differ from the squad center path.
    if(squad.playerControlled&&state.worldObstacles.length){
     const from={x:soldier.x,z:soldier.z};
     if(!routeSegmentClear(state,from,{x:nextX,z:nextZ},.55)){
      if(routeSegmentClear(state,from,{x:nextX,z:soldier.z},.55))nextZ=soldier.z;
      else if(routeSegmentClear(state,from,{x:soldier.x,z:nextZ},.55))nextX=soldier.x;
      else {nextX=soldier.x;nextZ=soldier.z;}
     }
    }
    soldier.stalledTicks=(Math.hypot(nextX-soldier.x,nextZ-soldier.z)<.002&&d>2)?
     (soldier.stalledTicks||0)+1:0;
    if(soldier.stalledTicks>18){soldier.routeComputedAt=-Infinity;
     soldier.personalRoute=[];soldier.stalledTicks=0;}
    soldier.x=nextX;soldier.z=nextZ;
   }
   const enemy=nearestEnemy(state,soldier,role.range,
    squad.targetSquadId);
   // Individual turns are eased rather than every head instantly snapping
   // to the exact same heading as the rest of the formation.
   // A limited, deterministic share of opposing soldiers may notice the
   // real human even while other soldiers are in range. No dogpile: only
   // one soldier in five actively prioritizes the human at a given moment.
   const nearbyPlayer=soldier.team!==state.playerTeam&&state.playerActive&&
    ((soldier.id+state.seed)%5===0)&&dist(soldier,state.playerPosition)<role.range;
   const turnToPlayer=nearbyPlayer&&(!enemy||
    dist(soldier,state.playerPosition)<Math.max(15,dist(soldier,enemy)*1.0));
   const defensiveThreat=(personal==='guard'||personal==='evade')&&closeThreat;
   // Explicit player-facing orders govern the rank unless a danger is truly
   // close; archers should not silently swivel toward distant targets.
   const orderedFacing=squad.playerControlled&&squad.lockedFacing!=null&&
    (!nearFoe||dist(soldier,nearFoe)>11);
   const desiredFacing=defensiveThreat?
    Math.atan2(closeThreat.x-soldier.x,closeThreat.z-soldier.z):orderedFacing?
    squad.lockedFacing:turnToPlayer?
    Math.atan2(state.playerPosition.x-soldier.x,state.playerPosition.z-soldier.z):enemy?
    Math.atan2(enemy.x-soldier.x,enemy.z-soldier.z):
    d>.3?Math.atan2(dx,dz):squad.facing;
   const turnDelta=Math.atan2(Math.sin(desiredFacing-soldier.facing),
    Math.cos(desiredFacing-soldier.facing));
   const turnStep=dt*(1.8+soldier.discipline*2.4);
   soldier.facing+=clamp(turnDelta,-turnStep,turnStep);
   soldier.attackPose=Math.max(0,soldier.attackPose-dt);
   soldier.hitPose=Math.max(0,soldier.hitPose-dt);
   soldier.reload=Math.max(0,soldier.reload-dt);
   if(soldier.reload>0||(ranged&&squad.fireMode==='hold'))continue;
   if(personal==='guard'&&soldier.guardUntil>state.elapsed)continue;
   if(personal==='return'&&(!enemy||dist(soldier,enemy)>role.range*.8))continue;
   if(ranged&&squad.fireMode==='volley'&&!squad.volleyReady)continue;
   // A blocked line is re-evaluated in short intervals, not every 80ms.
   if(ranged&&soldier.laneRetryUntil>state.elapsed)continue;
   // Enemy soldiers can target the real human commander regardless of his team.
   // Limit simultaneous attention so a musket line isn't an instant kill.
   const playerDist=dist(soldier,state.playerPosition);
   const playerThreat=soldier.team!==state.playerTeam&&state.playerActive&&
    playerDist<role.range&&(!enemy||playerDist<Math.max(15,dist(soldier,enemy)*1.0))&&
    ((soldier.id+state.seed)%5===0);
   if(!enemy&&!playerThreat)continue;
   const actualTarget=playerThreat?state.playerPosition:enemy;
   // No magical attacks while a body is still turning to face an opponent.
   const targetDistance=Math.max(.01,dist(soldier,actualTarget));
   const aimDot=((actualTarget.x-soldier.x)*Math.sin(soldier.facing)+
    (actualTarget.z-soldier.z)*Math.cos(soldier.facing))/targetDistance;
   if(aimDot<(ranged?.67:.32))continue;
   if(ranged&&((!playerThreat&&rangedBodyBlocked(state,soldier,enemy))||
      (playerThreat&&worldLineBlocked(state,
       {x:soldier.x,y:bodyFeetY(soldier)+1.85,z:soldier.z},
       {x:state.playerPosition.x,y:bodyFeetY(state.playerPosition)+1.85,z:state.playerPosition.z}))||
      (playerThreat&&(friendlyFireLaneBlocked(state,soldier,
       {...state.playerPosition,alive:true})||firstBodyBeforePlayer(state,soldier))))){
    // Don't expend ammunition through the backs of our own troops. A small
    // lateral lane-search lets soldiers eventually find a clear firing lane.
    if(state.elapsed>=soldier.sidestepUntil){
     soldier.sidestepSide=seeded(state.seed,soldier.id,state.tick+71)>.5?1:-1;
     soldier.sidestepUntil=state.elapsed+2.6;
    }
    soldier.laneRetryUntil=state.elapsed+.24+seeded(state.seed,soldier.id,971)*.18;
    continue;
   }
   soldier.reload=role.cooldown*(.88+.26*seeded(state.seed,soldier.id,87))*
    (soldier.counterUntil>state.elapsed&& !ranged?.78:1);
   if(soldier.counterUntil>state.elapsed)soldier.counterUntil=0;
   soldier.stamina=clamp(soldier.stamina-.018,.45,1);
   soldier.attackPose=.3;
   if(playerThreat)strikePlayer(state,soldier,role);
   else strike(state,soldier,enemy,role);
  }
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
