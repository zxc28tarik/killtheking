import { WeaponBalance, TYPES, clamp, seeded, dist, isRanged, bodyFeetY, meleeElevationReach } from './battle-config.mjs'; // KTK_MODULE_ONLY
import { firstWorldObstacle, worldLineBlocked } from './battle-obstacles.mjs'; // KTK_MODULE_ONLY
import { soldierGuard, traceRangedAttack, launchArrow, damagePlayer, tracePlayerMusket } from './battle-projectile-contacts.mjs'; // KTK_MODULE_ONLY
 // Gameplay-authoritative damage path shared by soldier AI and player weapons.
 function damageSoldier(state,targetId,amount,opts={}){
  const target=state.soldiers[targetId];
  if(!target||!target.alive||!Number.isFinite(amount)||amount<=0)return null;
  const playerSource=opts.source==='player';
  const attacker=opts.attackerId==null?null:state.soldiers[opts.attackerId];
  // BUG14: only an already-launched, still-active arrow may outlive its owner.
   const projectile=opts.projectile;
   const inFlight=!!attacker&&opts.weapon==='bow'&&attacker.type==='bow'&&
    projectile?.ownerId===attacker.id&&projectile.team===attacker.team&&
    !!state.projectiles?.includes(projectile);
   if(playerSource?target.team===state.playerTeam:
    (!attacker||(!attacker.alive&&!inFlight)||attacker.team===target.team))return null;
  const squad=state.squads[target.squadId];
  const guard=soldierGuard(state,target,opts,amount);
  if(guard.blocked){
   if(opts.attackerId!=null&&target.microState==='guard'){
    target.counterUntil=state.elapsed+.70;
    target.guardUntil=state.elapsed;
   }
   state.combatEvents.push({kind:'shield',source:playerSource?'player':'soldier',
    attackerId:attacker?.id??null,targetId,damage:0,killed:false,
    zone:opts.zone||'body',x:target.x,z:target.z,team:target.team});
   if(state.combatEvents.length>240)state.combatEvents.splice(0,state.combatEvents.length-240);
   return {damage:0,killed:false,blocked:true,targetId,zone:opts.zone||'body'};
  }
  const effective=Math.min(target.hp,guard.damage);
  target.hp=Math.max(0,target.hp-effective);
  target.hitPose=.22;
  target.underFireUntil=state.elapsed+(target.type==='musket'?2.2:1.35);
  target.suppression=clamp((target.suppression||0)+.13+amount/Math.max(1,target.maxHp)*.25,0,1);
  // Repeated hits from the SAME soldier build a short-lived, imperfect
  // defensive adaptation. A new attacker resets that memory.
  if(attacker&&attacker.alive){
   target.repeatAttackerHits=(target.lastEnemyId===attacker.id&&
    target.repeatWindowUntil>state.elapsed)?
    Math.min(4,(target.repeatAttackerHits||0)+1):1;
   target.repeatWindowUntil=state.elapsed+6;
   target.lastEnemyAt=state.elapsed;
  }else{target.repeatAttackerHits=0;target.repeatWindowUntil=0;}
  target.lastEnemyId=attacker?.id??null;
  const killed=target.hp<=0;
  if(killed){
   target.alive=false;squad.alive--;
   if(target.team==='blue')state.blueDeaths++;else state.redDeaths++;
   if(playerSource)state.playerKills++;
   else{attacker.kills++;state.squads[attacker.squadId].kills++;}
   state.events.push((playerSource?'Oyuncu':state.squads[attacker.squadId].name)+
     ': '+TYPES[target.type].name+' düştü');
   if(state.events.length>12)state.events.shift();
  }
  state.combatEvents.push({kind:'soldier',source:playerSource?'player':'soldier',
   attackerId:attacker?.id??null,targetId,damage:Math.round(effective*10)/10,
   killed,zone:opts.zone||'body',guarded:guard.guarded,x:target.x,z:target.z,team:target.team});
  if(state.combatEvents.length>240)state.combatEvents.splice(0,state.combatEvents.length-240);
  return {damage:effective,killed,guarded:guard.guarded,targetId,zone:opts.zone||'body'};
 }
 function strike(state,attacker,target,role){
  const victimSquad=state.squads[target.squadId],attackerSquad=state.squads[attacker.squadId];
  const d=dist(attacker,target);
  // Neither pikes nor swords may reach across impossible heights or solid cover.
  if(!isRanged(attacker.type)&&!meleeElevationReach(attacker,target,role.range))return null;
  if(worldLineBlocked(state,{x:attacker.x,y:bodyFeetY(attacker)+1.85,z:attacker.z},
    {x:target.x,y:bodyFeetY(target)+1.85,z:target.z}))return null;
  if(attacker.type==='bow')return launchArrow(state,attacker,target);
  if(isRanged(attacker.type)){
   // Muskets use near-instant geometric raycasts, bows have real flight.
   const shot=traceRangedAttack(state,attacker,target);
   const hit=shot?.impact;
   if(!hit||hit.soldier.team===attacker.team)return null;
   const weapon=attacker.type==='bow'?'bow':'musket';
   const power=WeaponBalance.damage(weapon,hit.zone,.55);
   return damageSoldier(state,hit.targetId,power,
    {attackerId:attacker.id,weapon,zone:hit.zone});
  }
  let chance=isRanged(attacker.type)?
   (attacker.type==='musket'?.68:.57)*(.55+.45*(1-d/role.range)) : .93;
  if(isRanged(attacker.type)&&attackerSquad.order==='charge')chance*=.65;
  if(victimSquad.formation==='loose'&&isRanged(attacker.type))chance*=.73;
  if(victimSquad.formation==='shield'&&!isRanged(attacker.type))chance*=.82;
  // An attack from the rear of a line is more damaging than a frontal clash.
  // Shields and braced pikes resist charges from the front; flanking matters.
  const vx=attacker.x-target.x,vz=attacker.z-target.z,vl=Math.max(.01,Math.hypot(vx,vz));
  const frontal=(Math.sin(target.facing)*vx+Math.cos(target.facing)*vz)/vl;
  const rear=frontal<-.48;
  if(rear&&!isRanged(attacker.type))chance=Math.min(.98,chance*1.12);
  if(!rear&&frontal>.45&&target.type==='pike'&&attacker.type==='sword'&&
   (victimSquad.formation==='square'||victimSquad.formation==='shield'))chance*=.76;
  const rng=(Math.imul(state.tick+1,1664525)^Math.imul(attacker.id+1,1013904223)^Math.imul(target.id+1,1639))>>>0;
  chance*=1-(attacker.suppression||0)*.28;
  chance*=.83+.17*(attacker.stamina??1);
  if(rng/4294967296>chance)return null;
  const multiplier=(victimSquad.formation==='square'&&attacker.type==='sword'?.84:1)*
   (rear&&!isRanged(attacker.type)?(attacker.type==='sword'?1.24:1.12):1);
  return damageSoldier(state,target.id,role.damage*multiplier,
   {attackerId:attacker.id,weapon:attacker.type==='pike'?'spear':'sword',zone:'body'});
 }
 // Army soldier ray volume: standing body height 0.25..3.65m, radius 0.75m.
 // Intersect cylinder analytically to avoid instanced-mesh bounding box/raycast bugs.
 function raycastSoldier(state,origin,direction,maxDistance,team='blue',options={}){
  if(!state||!origin||!direction||!Number.isFinite(maxDistance)||maxDistance<=0)return null;
  const len=Math.hypot(direction.x,direction.y,direction.z);
  if(len<1e-6)return null;
  const dx=direction.x/len,dy=direction.y/len,dz=direction.z/len;
  const aa=dx*dx+dz*dz,radius=.80;
  let bestTarget=null,bestY=0,bestZone=null,limit=maxDistance;
  const vertical=Math.abs(dy)>1e-9;
  for(const target of state.soldiers){
   if(!target.alive||target.id===options.ignoreSoldierId)continue;
   if(target.team===team&&!options.firstBody)continue;
   const feet=Number.isFinite(target.siegeY)?target.siegeY:0;
   if(!vertical&&(origin.y<feet+.20||origin.y>feet+3.55))continue;
   const px=origin.x-target.x,pz=origin.z-target.z;
   let low,high;
   if(aa<1e-9){if(px*px+pz*pz>radius*radius)continue;low=0;high=limit;}
   else{
    const bb=2*(px*dx+pz*dz),cc=px*px+pz*pz-radius*radius;
    const det=bb*bb-4*aa*cc;if(det<0)continue;
    const root=Math.sqrt(det);low=(-bb-root)/(2*aa);high=(-bb+root)/(2*aa);
    if(high<0||low>limit)continue;
   }
   let entry=Math.max(0,low),exit=Math.min(limit,high);
   if(vertical){
    const ya=(feet+.20-origin.y)/dy,yb=(feet+3.55-origin.y)/dy;
    entry=Math.max(entry,Math.min(ya,yb));exit=Math.min(exit,Math.max(ya,yb));
   }
   if(entry>exit||entry>limit)continue;
   // Ignore almost-zero entry distances (a player starts inside an ally's
   // personal space), but do not allow firing through an ally 1m in front.
   if(entry<.02&&target.team===team)continue;
   const y=origin.y+entry*dy;
   const lateral=Math.abs(px*dz-pz*dx);
   const zone=y-feet>2.52?'head':y-feet<1.1?'leg':lateral>.55?'arm':'body';
   limit=entry;
   bestTarget=target;bestY=y;bestZone=zone;
  }
  if(!bestTarget)return null;
  const block=firstWorldObstacle(state,origin,{x:dx,y:dy,z:dz},limit);
  if(block!==null&&block<limit-.03)return null;
  // firstBody is used by army AI for shared obstruction checks. Human shots
  // never damage an ally, even though the ally physically intercepts the ray.
  if(bestTarget.team===team&&!options.returnFriendly)return null;
  return {soldier:bestTarget,targetId:bestTarget.id,distance:limit,
   point:{x:origin.x+limit*dx,y:bestY,z:origin.z+limit*dz},zone:bestZone};
 }
 function soldierInCone(state,origin,forward,range,team='blue',halfAngleCos=.65){
  const len=Math.hypot(forward.x,forward.z)||1,fx=forward.x/len,fz=forward.z/len;
  let found=null,best=range;
  for(const s of state.soldiers){
   if(!s.alive||s.team===team)continue;
   const dx=s.x-origin.x,dz=s.z-origin.z,d=Math.hypot(dx,dz);
   if(d>range+.65||d<1e-5||d>=best)continue;
   if((dx*fx+dz*fz)/d<halfAngleCos)continue;
   if(!meleeElevationReach(origin,s,range))continue;
   const origin3={x:origin.x,y:bodyFeetY(origin)+1.65,z:origin.z};
   const dy=bodyFeetY(s)+1.65-origin3.y;
   const hit=raycastSoldier(state,origin3,{x:dx,y:dy,z:dz},Math.hypot(d,dy)+.8,team,
    {firstBody:true,returnFriendly:true});
   if(!hit||hit.targetId!==s.id)continue;
   best=d;found=s;
  }
  return found;
 }
 function firstBodyBeforePlayer(state,attacker){
  const origin={x:attacker.x,y:bodyFeetY(attacker)+1.85,z:attacker.z};
  const direction={x:state.playerPosition.x-attacker.x,y:bodyFeetY(state.playerPosition)+1.85-origin.y,z:state.playerPosition.z-attacker.z};
  const length=Math.hypot(direction.x,direction.y,direction.z);
  if(length<1)return false;
  const impact=raycastSoldier(state,origin,direction,length-.8,attacker.team,
   {firstBody:true,returnFriendly:true,ignoreSoldierId:attacker.id});
  return impact!==null;
 }
 function strikePlayer(state,attacker,role){
  if(!state.playerActive||state.playerHealth<=0)return null;
  const d=dist(attacker,state.playerPosition);
  if(d>role.range)return null;
  if(attacker.type==='bow')
   return launchArrow(state,attacker,state.playerPosition);
  if(attacker.type==='musket'){
   const hit=tracePlayerMusket(state,attacker);
   return hit?damagePlayer(state,attacker,
     WeaponBalance.damage('musket',hit.zone),hit.zone):null;
  }
  if(state.playerHitCooldown>0||d>role.range||!meleeElevationReach(attacker,state.playerPosition,role.range))return null;
  if(worldLineBlocked(state,{x:attacker.x,y:bodyFeetY(attacker)+1.85,z:attacker.z},
    {x:state.playerPosition.x,y:bodyFeetY(state.playerPosition)+1.85,z:state.playerPosition.z}))return null;
  const rng=seeded(state.seed,attacker.id,state.tick+933);
  if(rng>.77)return null;
  return damagePlayer(state,attacker,role.damage,'body');
 }
 function setPlayerHealth(state,hp){
  if(!state||!Number.isFinite(hp))return;
  state.playerHealth=Math.max(0,hp);state.playerActive=hp>0;
 }
 function drainPlayerHits(state){return state.playerHits.splice(0);}
 function drainCombatEvents(state){return state.combatEvents.splice(0);}
export { damageSoldier, strike, raycastSoldier, soldierInCone, firstBodyBeforePlayer, strikePlayer, setPlayerHealth, drainPlayerHits, drainCombatEvents }; // KTK_MODULE_ONLY
