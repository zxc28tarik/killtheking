import { FORMATIONS, COMBAT_POSTURES, clamp, seeded, dist, isRanged } from './battle-config.mjs'; // KTK_MODULE_ONLY
 function squadCohesionEstimate(state,squad){
  let count=0,spread=0;
  for(const u of state.soldiers){
   if(!u.alive||u.squadId!==squad.id)continue;
   count++;spread+=Math.hypot(u.x-squad.x,u.z-squad.z);
  }
  if(!count)return 0;
  return clamp(1-(spread/count)/(squad.formation==='loose'?38:31),.18,1);
 }

 function formationOffset(squad,index,activeCount=squad.startCount){
  const n=activeCount,transit=!!(squad.playerControlled&&squad.transitMode&&squad.order==='position');
  // G4.4: AI tactical posture temporarily reshapes the ranks. Player
  // formations and G4.3 narrow-passage column always have priority.
  const posture=!transit&&!squad.playerControlled?
   COMBAT_POSTURES[squad.combatPosture||'standard']:null;
  const form=transit?'column':posture?.form||squad.formation;
  const space=transit?2.15:FORMATIONS[form].spacing*(squad.spacingScale||1)*(posture?.spacing||1);
  const depthScale=transit?.78:(squad.depthScale||1)*(posture?.depth||1);
  let x,z;
  if(form==='wedge'){
   const rank=Math.floor(Math.sqrt(index)),before=rank*rank,inRank=index-before;
   x=(inRank-rank)*space*.95;z=rank*space*.87*depthScale;
  }else{
   const defaultCols=form==='line'?12:form==='column'?3:
    form==='shield'?10:form==='loose'?6:Math.ceil(Math.sqrt(n));
   const cols=transit?Math.min(2,n):Math.min(n,Math.max(2,
    posture?.frontage||squad.frontage||defaultCols));
   const row=Math.floor(index/cols),col=index%cols;
   const rowCount=Math.min(cols,n-row*cols);
   x=(col-(rowCount-1)/2)*space;
   z=row*space*depthScale*(form==='loose'?1.15:1);
  }
  // Local +z is backwards, local +x is right, rotate toward the current enemy.
  const dirX=Math.sin(squad.facing),dirZ=Math.cos(squad.facing);
  return {x:x*dirZ-z*dirX,z:-x*dirX-z*dirZ};
 }
 // G4.4: Observe nearby companies at a bounded cadence, not every soldier
 // or every animation frame. Only AI commanders apply the temporary overlay.
 // Emergency scattering overrides the dwell delay when a melee foe closes in.
 function updateCombatPosture(state,squad){
  if(!squad||!squad.alive)return 'standard';
  if(squad.playerControlled){
   squad.combatPosture='standard';return 'standard';
  }
  if(state.elapsed<(squad.combatPostureCheckAt||0))return squad.combatPosture;
  squad.combatPostureCheckAt=state.elapsed+.48+seeded(state.seed,squad.id,733)*.22;
  let nearest=null,nearestDistance=Infinity;
  let melee=null,meleeDistance=Infinity;
  for(const other of state.squads){
   if(!other.alive||other.team===squad.team)continue;
   const d=dist(squad,other);
   if(d<nearestDistance){nearestDistance=d;nearest=other;}
   if(!isRanged(other.type)&&d<meleeDistance){meleeDistance=d;melee=other;}
  }
  let next='standard';
  const hasSupport=state.squads.some(other=>other.alive&&
   other.team===squad.team&&other.id!==squad.id&&
   (squad.type==='pike'?isRanged(other.type):other.type==='pike'||other.type==='sword')&&
   dist(other,squad)<110);
  if(isRanged(squad.type)){
   if(melee&&meleeDistance<26)next='scatter';
   else if(nearest&&nearestDistance<142&&hasSupport&&squad.order!=='retreat')next='fireline';
  }else if(squad.type==='pike'){
   if(nearest&&nearestDistance<83&&
      (squad.order==='hold'||squad.defenseRole==='screen'||squad.aiRole==='screen'||
       squad.aiRole==='emergency-support'||squad.formation==='shield'))next='brace';
  }else if(squad.type==='sword'){
   if(nearest&&nearestDistance<73&&
     (squad.order==='charge'||squad.order==='advance'||squad.order==='flank'||
      squad.aiRole==='counter-charge')&&squad.morale>.26)next='assault';
  }
  // When casualties reduce a holding unit and danger passes, close gaps.
  if(next==='standard'&&squad.alive<squad.startCount*.65&&
      (squad.order==='hold'||squad.aiRole==='rally')&&nearestDistance>38)
   next='reform';
  const old=squad.combatPosture||'standard';
  const emergency=next==='scatter'&&meleeDistance<15;
  if(next!==old&&(emergency||state.elapsed-(squad.combatPostureSince||0)>=1.8)){
   squad.combatPosture=next;squad.combatPostureSince=state.elapsed;
   squad.combatPostureChanges=(squad.combatPostureChanges||0)+1;
  }
  return squad.combatPosture;
 }
export { squadCohesionEstimate, formationOffset, updateCombatPosture }; // KTK_MODULE_ONLY
