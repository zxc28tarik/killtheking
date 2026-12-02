import { TYPES, seeded, dist, isRanged } from './battle-config.mjs'; // KTK_MODULE_ONLY
import { nearbySoldiers } from './battle-spatial.mjs'; // KTK_MODULE_ONLY
import { awarenessScore } from './battle-projectile-contacts.mjs'; // KTK_MODULE_ONLY
 function nearestEnemy(state,soldier,range,preferredSquadId=null){
  let best=range*range,target=null,preferred=null,preferredD=range*range;
  let remembered=null,rememberedDist=Infinity;
  const remembers=state.elapsed-(soldier.lastEnemyAt??-Infinity)<4.2;
  for(const other of nearbySoldiers(state,soldier.x,soldier.z,range)){
   if(!other.alive||other.team===soldier.team)continue;
   const dx=other.x-soldier.x,dz=other.z-soldier.z,dd=dx*dx+dz*dz;
   if(dd<best){best=dd;target=other;}
   if(other.squadId===preferredSquadId&&dd<preferredD){preferredD=dd;preferred=other;}
   if(remembers&&soldier.lastEnemyId===other.id&&dd<range*range){
    remembered=other;rememberedDist=dd;
   }
  }
  // Memory only breaks near-ties; imminent attackers always win and the
  // commander's assigned target must not be overridden by distant revenge.
  if(target&&remembered&&rememberedDist<=best*1.34&&
    (isRanged(soldier.type)||best>3.6*3.6))target=remembered;
  if(preferred&&preferredD<best*(isRanged(soldier.type)?1.75:1.23)&&
     !(remembered&&rememberedDist<preferredD*.72))return preferred;
  return target;
 }
 // Do not grant omniscience: ready melee attacks are only readable if the
 // attacker is facing this soldier and is almost in striking range. The old
 // personal reaction delay still applies after the threat is first observed.
 function incomingMeleeWarning(soldier,threat){
  if(!threat||!threat.alive||isRanged(threat.type))return false;
  const range=dist(soldier,threat),reach=TYPES[threat.type].range;
  if(range>reach+1.6||range<.1)return false;
  const facing=(Math.sin(threat.facing)*(soldier.x-threat.x)+
   Math.cos(threat.facing)*(soldier.z-threat.z))/range;
  return facing>.56&&(threat.reload??0)<.43;
 }
 // A finite squad-neighborhood request, remembered for a short time. A unit
 // may help a pressured nearby ally, but never changes the captain's order.
 function findSupportOpportunity(state,soldier,squad){
  if(isRanged(soldier.type)||squad.order==='retreat'||
    (squad.order==='hold'&&soldier.discipline>.97))return null;
  let best=null,bestSq=13*13;
  for(const ally of nearbySoldiers(state,soldier.x,soldier.z,13)){
   if(!ally.alive||ally.team!==soldier.team||ally.id===soldier.id||
    (ally.lastEnemyAt??-Infinity)<state.elapsed-2.4||
    (ally.suppression||0)<.10)continue;
   const dx=ally.x-soldier.x,dz=ally.z-soldier.z,dd=dx*dx+dz*dz;
   if(dd>bestSq)continue;
   const foe=state.soldiers[ally.lastEnemyId];
   if(!foe||!foe.alive||foe.team===soldier.team||dist(foe,ally)>7.5||
      dist(foe,soldier)>14)continue;
   const slotDx=foe.x-(squad.x+soldier.offsetX);
   const slotDz=foe.z-(squad.z+soldier.offsetZ);
   if(squad.order==='hold'&&Math.hypot(slotDx,slotDz)>17)continue;
   bestSq=dd;best={allyId:ally.id,targetId:foe.id};
  }
  return best;
 }
 // G2 — bounded individual combat decisions. Orders still belong to the
 // commander: no soldier may change squad.order or squad.formation.
 // Called at most once per local decision window; reactions are deterministic
 // but staggered by soldier awareness, discipline and personality.
 function updatePersonalTactics(state,soldier,squad,threat,slotX,slotZ){
  const now=state.elapsed,range=threat?dist(soldier,threat):Infinity;
  const close=threat?.alive&&range<(isRanged(soldier.type)?15:8);
  // Support checks are staggered: do not do an all-soldier scan each 80ms.
  if(!close&&!isRanged(soldier.type)&&now>=soldier.nextSupportCheck){
   soldier.nextSupportCheck=now+.72+seeded(state.seed,soldier.id,251)*.48;
   const aid=findSupportOpportunity(state,soldier,squad);
   if(aid&&now>=soldier.assistUntil){
    soldier.assistTargetId=aid.targetId;
    soldier.assistUntil=now+1.05+(1-soldier.discipline)*.5;
    soldier.microState='assist';soldier.assistanceCount++;
   }
  }
  if(!close&&soldier.microState==='assist'){
   const foe=state.soldiers[soldier.assistTargetId];
   if(foe?.alive&&foe.team!==soldier.team&&now<soldier.assistUntil&&
     dist(soldier,foe)<14)return 'assist';
   soldier.assistTargetId=null;soldier.assistUntil=0;
  }
  if(!close){
   if(soldier.microState!=='formation'&&soldier.microState!=='return'){
    soldier.microState='return';soldier.rejoinUntil=now+.35;
    soldier.microUntil=now+.35;
   }
   if(soldier.microState==='return'&&now>=soldier.rejoinUntil&&
      Math.hypot(soldier.x-slotX,soldier.z-slotZ)<1.7){
    soldier.microState='formation';soldier.threatId=null;
   }
   return soldier.microState;
  }
  soldier.lastThreatAt=now;
  const threatChanged=soldier.threatId!==threat.id;
  // No instant omniscient response: see enemy, then evaluate after a short
  // individual delay. Changing threat may shorten, but not erase the delay.
  if(threatChanged){
   soldier.threatId=threat.id;
   soldier.nextMicroDecision=Math.max(now,
    now+.12+(1-soldier.awareness)*.48-(soldier.hitPose>0?.12:0));
   if(soldier.microState==='return')soldier.microState='formation';
   return soldier.microState;
  }
  if(now<soldier.nextMicroDecision)return soldier.microState;
  const opponentFacing=Math.sin(threat.facing||0)*(soldier.x-threat.x)+
   Math.cos(threat.facing||0)*(soldier.z-threat.z);
  const facingRisk=opponentFacing/Math.max(.1,range)>.20;
  const meleeEnemy=!isRanged(threat.type);
  const vulnerable=meleeEnemy&&range<(isRanged(soldier.type)?11:5.3);
  const underPressure=soldier.hitPose>0||(soldier.suppression||0)>.38;
  const decideRoll=seeded(state.seed,soldier.id,
   Math.floor(now/1.15)+Math.imul(threat.id+1,97));
  const anticipated=incomingMeleeWarning(soldier,threat);
  const isMemoryThreat=soldier.lastEnemyId===threat.id&&
   now-(soldier.lastEnemyAt??-Infinity)<3.5;
  const repeatThreat=isMemoryThreat&&soldier.repeatAttackerHits>=2&&
   soldier.repeatWindowUntil>now;
  let next='engage',duration=.75;
  if(isRanged(soldier.type)){
   if(vulnerable&&(facingRisk||underPressure||range<5||anticipated)){
    next='evade';duration=1.0+(1-soldier.courage)*.7;
   }else next='formation';
  }else if((soldier.type==='sword'||soldier.type==='pike')&&
      meleeEnemy&&range<6.5&&facingRisk&&
      now>=soldier.guardCooldownUntil&&
      (underPressure||anticipated||repeatThreat||
       decideRoll<(.22+.42*awarenessScore(soldier)))){
   next='guard';duration=.50+(1-soldier.initiative)*.42;
   if(anticipated)soldier.anticipatedCount++;
   soldier.guardUntil=now+duration;
   soldier.guardCooldownUntil=now+duration+.9+(1-soldier.discipline)*.65;
  }else if(soldier.type==='pike'&&range<2.65&&
      now>=soldier.guardCooldownUntil&&decideRoll<.53){
   next='evade';duration=.48;
   soldier.guardCooldownUntil=now+1.35;
  }
  // Recent attackers are recognised, but orders and threat proximity still
  // control engagement. No long-range revenge pursuits or order changes.
  if(isMemoryThreat&&next==='engage'&&!isRanged(soldier.type)&&range<6.5)
   soldier.counterUntil=Math.max(soldier.counterUntil,now+.15);
  if(squad.order==='retreat'&&next==='engage')next='return';
  soldier.microState=next;
  soldier.microUntil=now+duration;
  // Bound local thinking to ~1 decision/sec; no frame-rate dependent rolls.
  soldier.nextMicroDecision=now+duration+.24+(1-soldier.awareness)*.35;
  return next;
 }
export { nearestEnemy, incomingMeleeWarning, findSupportOpportunity, updatePersonalTactics }; // KTK_MODULE_ONLY
