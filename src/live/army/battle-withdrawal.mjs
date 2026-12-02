import { BOUNDS, clamp, dist, isRanged, frontDir } from './battle-config.mjs'; // KTK_MODULE_ONLY
import { teamMembers } from './battle-team-planning.mjs'; // KTK_MODULE_ONLY
import { interpositionPoint } from './battle-support-plan.mjs'; // KTK_MODULE_ONLY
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
export { finishWithdrawal, withdrawalRally, rotateWithdrawalGuards, updateWithdrawalPlan, withdrawalGuardPost }; // KTK_MODULE_ONLY
