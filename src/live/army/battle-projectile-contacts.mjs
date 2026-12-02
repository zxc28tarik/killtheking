import { WeaponBalance, TYPES, BOUNDS, ARROW_SPEED, ARROW_GRAVITY, MAX_ARROWS, ARROW_LIFETIME, clamp, seeded, dist, isRanged, bodyFeetY } from './battle-config.mjs'; // KTK_MODULE_ONLY
import { firstWorldObstacle } from './battle-obstacles.mjs'; // KTK_MODULE_ONLY
import { damageSoldier, raycastSoldier } from './battle-damage-and-hit-resolution.mjs'; // KTK_MODULE_ONLY
 function awarenessScore(soldier){return (soldier.awareness+soldier.discipline)*.5;}
 // Facing matters: only a ready, front-facing shield can deflect an attack.
 // Muskets remain fully effective against these shields; pike bracing protects
 // against a frontal melee rush but is not treated as bulletproof armor.
 function soldierGuard(state,target,opts={},rawDamage=0){
  const weapon=opts.weapon,zone=opts.zone||'body';
  if(!weapon||weapon==='musket'||weapon==='bash'||zone==='head')
   return {blocked:false,damage:rawDamage,guarded:false};
  const enemy=opts.attackerPosition||
   (opts.attackerId==null?null:state.soldiers[opts.attackerId]);
  if(!enemy||!Number.isFinite(enemy.x)||!Number.isFinite(enemy.z))
   return {blocked:false,damage:rawDamage,guarded:false};
  const ex=enemy.x-target.x,ez=enemy.z-target.z,length=Math.hypot(ex,ez);
  if(length<.1)return {blocked:false,damage:rawDamage,guarded:false};
  const frontal=(Math.sin(target.facing)*ex+Math.cos(target.facing)*ez)/length;
  if(frontal<.4)return {blocked:false,damage:rawDamage,guarded:false};
  const squad=state.squads[target.squadId];
  const activelyGuarding=target.microState==='guard'&&target.guardUntil>state.elapsed;
  const swordShield=target.type==='sword'&&
   (target.attackPose<=.13||activelyGuarding);
  const pikeBrace=target.type==='pike'&&
   (squad.formation==='shield'||activelyGuarding)&&
   (weapon==='sword'||weapon==='spear'||weapon==='dagger');
  if(!swordShield&&!pikeBrace)return {blocked:false,damage:rawDamage,guarded:false};
  const probability=swordShield?
   (weapon==='bow'?.26:squad.formation==='shield'?.56:.40)+(activelyGuarding?.17:0):
   .20+(activelyGuarding?.24:0);
  const defenderRoll=seeded(state.seed,target.id,state.tick*7+23);
  if(defenderRoll<probability)return {blocked:true,damage:0,guarded:true};
  return {blocked:false,damage:rawDamage*(swordShield?.78:.87),guarded:true};
 }
 // A simulated AI shot has a target-height error and horizontal dispersion.
 // Its first actual body/solid intersection determines the result, not a
 // percentage roll that magically damages the intended target through others.
 // Note: this is still instantaneous fire, not a physical arrow flight mesh.
 function traceRangedAttack(state,attacker,target,options={}){
  if(!state||!attacker?.alive||!target?.alive||!isRanged(attacker.type))return null;
  const role=TYPES[attacker.type],range=role.range;
  const targetDistance=dist(attacker,target);
  if(targetDistance<.05||targetDistance>range+.75)return null;
  const origin={x:attacker.x,y:bodyFeetY(attacker)+1.85,z:attacker.z};
  const hRoll=options.horizontalRoll??seeded(state.seed,attacker.id,state.tick*31+target.id*17+301);
  const vRoll=options.verticalRoll??seeded(state.seed,attacker.id,state.tick*47+target.id*11+709);
  // Suppression and charging make aim more erratic, without randomizing every frame.
  const squad=state.squads[attacker.squadId],penalty=
   1+(attacker.suppression||0)*.65+(squad.order==='charge'?.32:0);
  const h=clamp(.5+(hRoll-.5)*penalty,0,1);
  const v=clamp(.5+(vRoll-.5)*penalty,0,1);
  const aim=WeaponBalance.aimedShot(attacker.type==='bow'?'archer':'musket',
   origin,{x:target.x,y:bodyFeetY(target),z:target.z},h,v,3.2);
  const direction={x:aim.point.x-origin.x,y:aim.point.y-origin.y,z:aim.point.z-origin.z};
  const hit=raycastSoldier(state,origin,direction,range+.85,attacker.team,
   {firstBody:true,returnFriendly:true,ignoreSoldierId:attacker.id});
  return {impact:hit,aim:aim.point,blockedByFriend:!!hit&&hit.soldier.team===attacker.team};
 }
 // Physical, finite-speed bot arrows. They are authoritative gameplay
 // objects, unlike the previous instant ray against the intended target.
 // Both enemy and friendly bodies stop arrows; only enemies lose HP.
 function makeArrowAim(state,attacker,targetBase,salt=0,options={}){
  const origin={x:attacker.x,y:bodyFeetY(attacker)+1.85,z:attacker.z};
  const dx=targetBase.x-origin.x,dz=targetBase.z-origin.z;
  const distance=Math.hypot(dx,dz);
  if(distance<.25||distance>TYPES.bow.range+2)return null;
  const squad=state.squads[attacker.squadId];
  const penalty=1+(attacker.suppression||0)*.65+(squad.order==='charge'?.32:0);
  const h=clamp(.5+((options.horizontalRoll??seeded(state.seed,attacker.id,state.tick*31+salt+301))-.5)*penalty,0,1);
  const v=clamp(.5+((options.verticalRoll??seeded(state.seed,attacker.id,state.tick*47+salt+709))-.5)*penalty,0,1);
  const aim=WeaponBalance.aimedShot('archer',origin,targetBase,h,v,3.2);
  const flyDistance=Math.hypot(aim.point.x-origin.x,aim.point.z-origin.z);
  const duration=flyDistance/ARROW_SPEED;
  if(duration<=0)return null;
  return {origin,velocity:{x:(aim.point.x-origin.x)/duration,
   y:(aim.point.y-origin.y)/duration+ARROW_GRAVITY*duration*.5,
   z:(aim.point.z-origin.z)/duration},range:flyDistance};
 }
 function launchArrow(state,attacker,target,options={}){
  if(!state||!attacker?.alive||attacker.type!=='bow'||!target)return null;
  const targetBase={x:target.x,y:bodyFeetY(target),z:target.z};
  const aim=makeArrowAim(state,attacker,targetBase,target.id??197,options);
  if(!aim)return null;
  // Bounded projectile pool prevents unbounded gameplay/render memory use.
  if(state.projectiles.length>=MAX_ARROWS)return null;
  const p={id:state.nextProjectileId++,ownerId:attacker.id,team:attacker.team,
   x:aim.origin.x,y:aim.origin.y,z:aim.origin.z,
   vx:aim.velocity.x,vy:aim.velocity.y,vz:aim.velocity.z,
   life:0,distance:0,range:Math.min(TYPES.bow.range+8,aim.range+12)};
  state.projectiles.push(p);
  return p;
 }
 // A player's standing body is a bounded capsule-like cylinder. The first
 // physical contact along the segment determines its anatomical hit zone.
 function raycastPlayer(state,origin,direction,maxDistance){
  if(!state.playerActive||state.playerHealth<=0||maxDistance<=0)return null;
  const length=Math.hypot(direction.x,direction.y,direction.z);
  if(length<1e-8)return null;
  const dx=direction.x/length,dy=direction.y/length,dz=direction.z/length;
  const px=origin.x-state.playerPosition.x,pz=origin.z-state.playerPosition.z;
  const aa=dx*dx+dz*dz,rad=.8;
  const feet=Number.isFinite(state.playerPosition.y)?state.playerPosition.y:0;
  const height=Number.isFinite(state.playerBodyHeight)?clamp(state.playerBodyHeight,1.9,3.55):3.55;
  const scale=height/3.55;
  let near=0,far=maxDistance;
  if(aa<1e-10){if(px*px+pz*pz>rad*rad)return null;}
  else{
   const bb=2*(px*dx+pz*dz),cc=px*px+pz*pz-rad*rad;
   const discr=bb*bb-4*aa*cc;if(discr<0)return null;
   const root=Math.sqrt(discr);
   near=Math.max(0,(-bb-root)/(2*aa));
   far=Math.min(far,(-bb+root)/(2*aa));
  }
  if(Math.abs(dy)>1e-10){
   const lo=(feet+.2*scale-origin.y)/dy,hi=(feet+height-origin.y)/dy;
   near=Math.max(near,Math.min(lo,hi));far=Math.min(far,Math.max(lo,hi));
  }else if(origin.y<feet+.2*scale||origin.y>feet+height)return null;
  if(near>far||near>maxDistance)return null;
  const y=origin.y+near*dy;
  const lateral=Math.abs(px*dz-pz*dx);
  const zone=y-feet>2.52*scale?'head':y-feet<1.1*scale?'leg':lateral>.55?'arm':'body';
  return {distance:near,zone,point:{x:origin.x+near*dx,y,z:origin.z+near*dz}};
 }
 function damagePlayer(state,attacker,amount,zone='body'){
  if(!state.playerActive||state.playerHealth<=0||state.playerHitCooldown>0||
      attacker.team===state.playerTeam||!Number.isFinite(amount)||amount<=0)return false;
  state.playerHealth=Math.max(0,state.playerHealth-amount);
  state.playerHitCooldown=.28;
  state.playerHits.push({attackerId:attacker.id,type:attacker.type,
   damage:amount,zone});
  if(state.playerHealth<=0)state.playerActive=false;
  return true;
 }
 function advanceProjectiles(state,dt){
  if(!state.projectiles?.length||dt<=0)return;
  for(let i=state.projectiles.length-1;i>=0;i--){
   const p=state.projectiles[i],owner=state.soldiers[p.ownerId];
   if(!owner){state.projectiles.splice(i,1);continue;}
   const start={x:p.x,y:p.y,z:p.z};
   const next={x:p.x+p.vx*dt,y:p.y+p.vy*dt-ARROW_GRAVITY*dt*dt*.5,z:p.z+p.vz*dt};
   const direction={x:next.x-start.x,y:next.y-start.y,z:next.z-start.z};
   const length=Math.hypot(direction.x,direction.y,direction.z);
   if(length<1e-6){state.projectiles.splice(i,1);continue;}
   const world=firstWorldObstacle(state,start,direction,length);
   const body=raycastSoldier(state,start,direction,length,p.team,
    {firstBody:true,returnFriendly:true,ignoreSoldierId:p.ownerId});
   const player=p.team!==state.playerTeam?raycastPlayer(state,start,direction,length):null;
   let first=length+1,kind=null;
   if(world!==null&&world<=first){first=world;kind='world';}
   if(body&&body.distance<first){first=body.distance;kind='soldier';}
   if(player&&player.distance<first){first=player.distance;kind='player';}
   // Ground plane absorbs falling arrows even where there is no scenery.
   if(start.y>.06&&next.y<=.06){
    const ground=length*(start.y-.06)/(start.y-next.y);
    if(ground<first){first=ground;kind='ground';}
   }
   p.x=next.x;p.y=next.y;p.z=next.z;
   p.vy-=ARROW_GRAVITY*dt;p.life+=dt;p.distance+=length;
   if(kind==='soldier'&&body.soldier.team!==p.team)
    damageSoldier(state,body.targetId,WeaponBalance.damage('bow',body.zone,.55),
     {attackerId:owner.id,weapon:'bow',zone:body.zone,projectile:p});
   else if(kind==='player')damagePlayer(state,owner,
    WeaponBalance.damage('bow',player.zone,.55),player.zone);
   if(kind||p.life>=ARROW_LIFETIME||p.distance>p.range||p.y<-.1||
      Math.abs(p.x)>BOUNDS||Math.abs(p.z)>BOUNDS)
    state.projectiles.splice(i,1);
  }
 }
 function tracePlayerMusket(state,attacker,options={}){
  if(attacker.team===state.playerTeam||!state.playerActive)return null;
  const target={x:state.playerPosition.x,y:bodyFeetY(state.playerPosition),z:state.playerPosition.z};
  const origin={x:attacker.x,y:bodyFeetY(attacker)+1.85,z:attacker.z};
  const h=options.horizontalRoll??seeded(state.seed,attacker.id,state.tick*31+311);
  const v=options.verticalRoll??seeded(state.seed,attacker.id,state.tick*47+719);
  const aim=WeaponBalance.aimedShot('musket',origin,target,h,v,3.2);
  const dir={x:aim.point.x-origin.x,y:aim.point.y-origin.y,z:aim.point.z-origin.z};
  const range=Math.min(TYPES.musket.range+1,Math.hypot(dir.x,dir.y,dir.z)+1);
  const player=raycastPlayer(state,origin,dir,range);
  if(!player)return null;
  const body=raycastSoldier(state,origin,dir,player.distance,attacker.team,
   {firstBody:true,returnFriendly:true,ignoreSoldierId:attacker.id});
  if(body&&body.distance<=player.distance+.01)return null;
  const obstacle=firstWorldObstacle(state,origin,dir,player.distance);
  if(obstacle!==null&&obstacle<=player.distance+.01)return null;
  return player;
 }
export { awarenessScore, soldierGuard, traceRangedAttack, makeArrowAim, launchArrow, raycastPlayer, damagePlayer, advanceProjectiles, tracePlayerMusket }; // KTK_MODULE_ONLY
