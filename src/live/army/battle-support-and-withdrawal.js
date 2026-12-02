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
 // G5.2 — phased withdrawal is a team-level *support plan*, not an order
 // to the human captain. A bounded rear-guard allows retreating firing lines
 // to reach a fixed rally point, while leaving all player commands intact.
 function finishWithdrawal(state,team,plan,reason){
  const w=plan.withdrawal;
  if(!w)return;
  plan.withdrawalHistory.push({id:w.id,at:state.elapsed,stage:'finished',
   shooterId:w.shooterId,shooterIds:[...(w.shooterIds||[w.shooterId])],
   screenId:w.screenId,rearId:w.rearId,guardRotations:w.guardRotations||0,reason});
  if(plan.withdrawalHistory.length>12)plan.withdrawalHistory.shift();
  for(const id of [w.screenId,w.rearId]){
   const unit=state.squads[id];
   if(unit&&!unit.playerControlled&&unit.alive>0){
    unit.lastWithdrawalId=w.id;unit.withdrawalReturns++;
    // A rear guard returns to its original defense doctrine on its next
    // decision. It never retains a target from a completed rear action.
    unit.aiCooldown=0;
   }
  }
  for(const shooterId of w.shooterIds||[w.shooterId]){
   const shooter=state.squads[shooterId];
   if(shooter&&!shooter.playerControlled&&shooter.alive>0){
    shooter.aiCooldown=0;
    // Newly regrouped firing lines hold the shared rear defense briefly
    // rather than immediately restarting the same unsafe advance.
    if(w.stage==='reform')shooter.withdrawalRecoveryUntil=state.elapsed+8;
    if(shooter.order==='retreat'){
     shooter.order='hold';shooter.formation='line';
     shooter.targetX=shooter.x;shooter.targetZ=shooter.z;
    }
   }
  }
  plan.lastWithdrawalAt=state.elapsed;
  plan.withdrawal=null;
 }
 // G5.3: paired firing-line withdrawal, one shared protection plan, two
 // independently reached rally slots. A human company only joins if it
 // explicitly orders retreat; no bot ever changes the player's orders.
 function withdrawalRally(w,id){
  return w.rallies?.[id]||w.rally;
 }
 function rotateWithdrawalGuards(w){
  if(w.rearId==null||w.rearId===w.screenId)return;
  [w.activeScreenId,w.activeRearId]=[w.activeRearId,w.activeScreenId];
  w.guardRotations=(w.guardRotations||0)+1;
 }
 function updateWithdrawalPlan(state,team,plan){
  const now=state.elapsed;
  let w=plan.withdrawal;
  if(w){
   const screen=state.squads[w.screenId];
   if(!screen?.alive||screen.playerControlled||now>=w.startedAt+37+((w.shooterIds?.length||1)-1)*6){
    finishWithdrawal(state,team,plan,'Koruma kaybı veya azami süre');return null;
   }
   const current=(w.shooterIds||[w.shooterId]).filter(id=>state.squads[id]?.alive>0);
   if(!current.length){finishWithdrawal(state,team,plan,'Atıcı birlikler kaybedildi');return null;}
   w.shooterIds=current;
   if(!current.includes(w.shooterId))w.shooterId=current[0];
   const shooters=current.map(id=>state.squads[id]);
   const nearEnemies=teamMembers(state,team==='blue'?'red':'blue');
   const nearest=shooters.reduce((best,sh)=>{
    for(const e of nearEnemies){const d=dist(e,sh);
     if(!best||d<best.d)best={d,enemy:e};}
    return best;
   },null);
   // One stage transition is permitted per planning tick; this avoids
   // skipping straight through cover when a frame arrives late.
   const arrived=shooters.every(sh=>dist(sh,withdrawalRally(w,sh.id))<26);
   const tightlyArrived=shooters.every(sh=>dist(sh,withdrawalRally(w,sh.id))<15);
   if(w.stage==='withdraw'&&(arrived||now>=w.stageAt+6+((w.shooterIds?.length||1)-1)*2)){
    w.stage='cover';w.stageAt=now;
    rotateWithdrawalGuards(w);
    plan.withdrawalHistory.push({id:w.id,at:now,stage:'cover',
     shooterIds:[...current],screenId:w.activeScreenId});
   }else if(w.stage==='cover'&&now>=w.stageAt+2&&
      (tightlyArrived||now>=w.stageAt+12)){
    w.stage='reform';w.stageAt=now;
    // The original spear screen returns to the front of the firing line.
    w.activeScreenId=w.screenId;w.activeRearId=w.rearId;
    for(const sh of shooters)if(!sh.playerControlled){
     const rally=withdrawalRally(w,sh.id);
     sh.order='hold';sh.formation='line';sh.targetX=rally.x;sh.targetZ=rally.z;
     sh.aiCooldown=0;
    }
    plan.withdrawalHistory.push({id:w.id,at:now,stage:'reform',shooterIds:[...current]});
   }else if(w.stage==='reform'&&now>=w.stageAt+5&&
       (arrived||(nearest?.d??Infinity)>100||now>=w.stageAt+11)){
    finishWithdrawal(state,team,plan,'Ortak arka savunma kuruldu');return null;
   }
   if(plan.withdrawalHistory.length>12)plan.withdrawalHistory.splice(0,plan.withdrawalHistory.length-12);
   w.enemyId=nearest?.enemy.id??null;
   w.distanceToRally=Math.max(...shooters.map(sh=>dist(sh,withdrawalRally(w,sh.id))));
   return w;
  }
  if(now-plan.lastWithdrawalAt<12)return null;
  const all=teamMembers(state,team);
  const enemies=teamMembers(state,team==='blue'?'red':'blue');
  const ranged=all.filter(sh=>isRanged(sh.type));
  const assessed=ranged.map(sh=>{
   const enemy=enemies.filter(e=>!isRanged(e.type)).reduce((best,e)=>
    !best||dist(e,sh)<dist(best,sh)?e:best,null);
   return {sh,enemy,d:enemy?dist(enemy,sh):Infinity};
  });
  const candidates=assessed.filter(c=>c.sh.order==='retreat'&&c.d<112)
   .sort((a,b)=>a.d-b.d||a.sh.id-b.sh.id);
  const candidate=candidates[0];
  if(!candidate)return null;
  const available=all.filter(s=>!s.playerControlled&&!isRanged(s.type)&&
   s.alive>0&&s.morale>.16).sort((a,b)=>(a.type==='pike'?-1:1)-
     (b.type==='pike'?-1:1)||dist(a,candidate.sh)-dist(b,candidate.sh));
  const screen=available[0];
  if(!screen)return null;
  const rear=available.find(s=>s.id!==screen.id&&s.type==='sword')||
   available.find(s=>s.id!==screen.id)||null;
  // Second firing company may participate when also retreating, or when
  // threatened closely enough and AI-led. Never coerce a player into retreat.
  const joined=assessed.filter(c=>c.sh.id!==candidate.sh.id&&c.d<105&&
   (c.sh.order==='retreat'||!c.sh.playerControlled&&c.d<88));
  const shooters=[candidate.sh,...joined.map(c=>c.sh)].slice(0,2);
  const away=frontDir(team);
  const avgZ=shooters.reduce((v,sh)=>v+sh.z,0)/shooters.length;
  const center={x:clamp(Math.min(...shooters.map(sh=>away*sh.x))-54,-BOUNDS+25,BOUNDS-25)*away,
   z:clamp(avgZ,-BOUNDS+25,BOUNDS-25)};
  const rallies={};
  shooters.forEach((sh,i)=>{
   rallies[sh.id]={x:center.x,z:clamp(center.z+(i-(shooters.length-1)/2)*20,-BOUNDS+25,BOUNDS-25)};
  });
  w={id:plan.nextWithdrawalId++,team,shooterId:candidate.sh.id,
   shooterIds:shooters.map(sh=>sh.id),rallies,
   screenId:screen.id,rearId:rear?.id??null,
   activeScreenId:screen.id,activeRearId:rear?.id??null,guardRotations:0,
   enemyId:candidate.enemy.id,startedAt:now,stageAt:now,stage:'withdraw',
   rally:rallies[candidate.sh.id],distanceToRally:dist(candidate.sh,rallies[candidate.sh.id])};
  plan.withdrawal=w;
  plan.withdrawalHistory.push({id:w.id,at:now,stage:'started',
   shooterId:w.shooterId,shooterIds:[...w.shooterIds],
   screenId:w.screenId,rearId:w.rearId});
  if(plan.withdrawalHistory.length>12)plan.withdrawalHistory.shift();
  return w;
 }
 function withdrawalGuardPost(state,w,guardId){
  const shooters=(w.shooterIds||[w.shooterId]).map(id=>state.squads[id]).filter(sh=>sh?.alive);
  if(!shooters.length)return null;
  const sh=shooters.reduce((a,b)=>({x:a.x+b.x,z:a.z+b.z}),{x:0,z:0});
  sh.x/=shooters.length;sh.z/=shooters.length;
  const enemy=state.squads[w.enemyId];
  const isRear=guardId===(w.activeRearId??w.rearId);
  if(w.stage==='reform')return {x:clamp(w.rally.x+frontDir(w.team)*15,-BOUNDS,BOUNDS),
   z:clamp(w.rally.z+(isRear?12:-6),-BOUNDS,BOUNDS)};
  const base=interpositionPoint(sh,enemy?.alive?enemy:null,isRear?25:17);
  const lateral=isRear?12:0;
  const dx=enemy?.alive?enemy.x-sh.x:frontDir(w.team),
   dz=enemy?.alive?enemy.z-sh.z:0;
  const d=Math.max(1,Math.hypot(dx,dz));
  return {x:clamp(base.x-dz/d*lateral,-BOUNDS,BOUNDS),
   z:clamp(base.z+dx/d*lateral,-BOUNDS,BOUNDS)};
 }
