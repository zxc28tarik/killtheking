import { bodyFeetY } from './battle-config.mjs'; // KTK_MODULE_ONLY
import { raycastSoldier } from './battle-damage-and-hit-resolution.mjs'; // KTK_MODULE_ONLY
 // Physical ray paths shared by the army and the human player.
 // Decorations are not colliders; each true meadow AABB may stop a shot.
 function setWorldObstacles(state,boxes=[]){
  if(!state||!Array.isArray(boxes))return false;
  state.worldObstacles=boxes.filter(box=>box&&box.solid===true&&
   [box.x,box.y,box.z,box.w,box.h,box.d].every(Number.isFinite)&&
   box.w>0&&box.h>0&&box.d>0).map(box=>({
    minX:box.x-box.w/2,maxX:box.x+box.w/2,
    minY:box.y-box.h/2,maxY:box.y+box.h/2,
    minZ:box.z-box.d/2,maxZ:box.z+box.d/2
   }));
  return true;
 }
 function boxRayEntry(origin,dir,distance,b){
  let entry=0,exit=distance;
  for(const axis of ['x','y','z']){
   const low=b['min'+axis.toUpperCase()],high=b['max'+axis.toUpperCase()];
   const d=dir[axis],o=origin[axis];
   if(Math.abs(d)<1e-9){if(o<low||o>high)return Infinity;continue;}
   const a=(low-o)/d,c=(high-o)/d;
   entry=Math.max(entry,Math.min(a,c));exit=Math.min(exit,Math.max(a,c));
   if(entry>exit)return Infinity;
  }
  return exit>=.01?Math.max(0,entry):Infinity;
 }
 function firstWorldObstacle(state,origin,direction,range){
  if(!state||!Number.isFinite(range)||range<=0)return null;
  const length=Math.hypot(direction.x,direction.y,direction.z);
  if(length<1e-8)return null;
  const ray={x:direction.x/length,y:direction.y/length,z:direction.z/length};
  let best=Infinity;
  for(const box of state.worldObstacles||[])
   best=Math.min(best,boxRayEntry(origin,ray,range,box));
  return best<=range?best:null;
 }
 function worldLineBlocked(state,from,to){
  const direction={x:to.x-from.x,y:to.y-from.y,z:to.z-from.z};
  const distance=Math.hypot(direction.x,direction.y,direction.z);
  const world=firstWorldObstacle(state,from,direction,distance);
  return world!==null&&world<distance-.15;
 }
 // For a real projectile the first living body must win, irrespective of
 // affiliation. Friendly body blocks damage; projectile does not pass through.
 function rangedBodyBlocked(state,attacker,target){
  const origin={x:attacker.x,y:bodyFeetY(attacker)+1.85,z:attacker.z};
  const to={x:target.x,y:bodyFeetY(target)+1.85,z:target.z};
  const dir={x:to.x-origin.x,y:to.y-origin.y,z:to.z-origin.z};
  const distance=Math.hypot(dir.x,dir.y,dir.z);
  if(distance<.05)return false;
  const first=raycastSoldier(state,origin,dir,distance+.85,attacker.team,
   {firstBody:true,returnFriendly:true,ignoreSoldierId:attacker.id});
  if(worldLineBlocked(state,origin,to))return true;
  return !!first&&first.targetId!==target.id;
 }
 // Shots must never pass through living friendly soldiers, even with friendly
 // damage disabled. Blocking an attack also prompts the shooter to find a gap.
 function friendlyFireLaneBlocked(state,attacker,target){
  if(!attacker||!target||!attacker.alive||!target.alive)return false;
  const dx=target.x-attacker.x,dz=target.z-attacker.z,distSq=dx*dx+dz*dz;
  if(distSq<1)return false;
  for(const ally of state.soldiers){
   if(!ally.alive||ally.id===attacker.id||ally.team!==attacker.team)continue;
   const t=((ally.x-attacker.x)*dx+(ally.z-attacker.z)*dz)/distSq;
   if(t<=0||t>=.99)continue;
   const acrossX=attacker.x+t*dx-ally.x,acrossZ=attacker.z+t*dz-ally.z;
   const shotY=bodyFeetY(attacker)+1.85+t*(bodyFeetY(target)-bodyFeetY(attacker));
   const allyFeet=bodyFeetY(ally);
   if(acrossX*acrossX+acrossZ*acrossZ<.75*.75&&shotY>=allyFeet+.2&&shotY<=allyFeet+3.55)return true;
  }
  return false;
 }
export { setWorldObstacles, boxRayEntry, firstWorldObstacle, worldLineBlocked, rangedBodyBlocked, friendlyFireLaneBlocked }; // KTK_MODULE_ONLY
