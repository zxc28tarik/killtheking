import { dist, isRanged, CLOSE_THREAT } from './battle-config.mjs'; // KTK_MODULE_ONLY
import { step } from './battle-simulation.mjs'; // KTK_MODULE_ONLY
 // G2.3: a rebuilt, tick-local fixed grid for SHORT-RANGE soldier lookups.
 // Large-range weapon raycasts retain the authoritative full-body scan.
 const GRID_CELL=12;
 function buildSpatialGrid(state){
  const cells=new Map();
  for(const unit of state.soldiers){
   if(!unit.alive)continue;
   const x=Math.floor(unit.x/GRID_CELL),z=Math.floor(unit.z/GRID_CELL);
   const key=x+','+z;
   let bucket=cells.get(key);
   if(!bucket){bucket=[];cells.set(key,bucket);}
   bucket.push(unit);
  }
  return {cells,cellSize:GRID_CELL};
 }
 function nearbySoldiers(state,x,z,radius){
  // Outside the simulation tick, return authoritative live data. Tests and
  // immediate event handlers must never depend on stale indexed positions.
  const index=state._spatialIndex;
  if(!index||radius>24||!Number.isFinite(radius))return state.soldiers;
  // A unit may have moved by one physics step since the grid was built.
  // Padding covers that drift; callers still test exact world-space distance.
  const reach=radius+2;
  const minX=Math.floor((x-reach)/GRID_CELL),maxX=Math.floor((x+reach)/GRID_CELL);
  const minZ=Math.floor((z-reach)/GRID_CELL),maxZ=Math.floor((z+reach)/GRID_CELL);
  const members=[];
  for(let cx=minX;cx<=maxX;cx++)for(let cz=minZ;cz<=maxZ;cz++){
   const bucket=index.cells.get(cx+','+cz);
   if(bucket)members.push(...bucket);
  }
  // Preserve stable old tie-breaking by soldier id across cell boundaries.
  if(members.length>1)members.sort((a,b)=>a.id-b.id);
  return members;
 }
 function distanceManeuver(soldier,squad,threat,now){
  if(!threat||!threat.alive||squad.order==='retreat')return {x:0,z:0,kind:'none'};
  const dx=soldier.x-threat.x,dz=soldier.z-threat.z,range=Math.hypot(dx,dz);
  if(range<.1||range>19)return {x:0,z:0,kind:'none'};
  const nx=dx/range,nz=dz/range;
  const repeated=soldier.lastEnemyId===threat.id&&
   (soldier.repeatAttackerHits||0)>=2&&(soldier.repeatWindowUntil||0)>now;
  // Pike: a too-close swordsman is a serious threat; disengage only a few
  // paces, never abandon the formation even under a HOLD command.
  if(soldier.type==='pike'&&range<4.2){
   const back=range<2.7?3.2:1.5;
   return {x:nx*back,z:nz*back,kind:'pike-spacing'};
  }
  // Swords: approach exposed flank rather than colliding head-on with a ready
  // shield. The manoeuvre is brief and bounded by the existing rank leash.
  if(soldier.type==='sword'&&range<7.8&&
      (threat.type==='pike'||threat.type==='sword')&&squad.order!=='hold'){
   const side=soldier.sidestepSide;
   const orbit=repeated?3.2:2.0;
   return {x:-nz*side*orbit,z:nx*side*orbit,kind:'circle'};
  }
  // Ranged fighters recover some breathing room against close melee pressure.
  if(isRanged(soldier.type)&&!isRanged(threat.type)&&range<18){
   const retreat=range<8?4.8:range<14?2.8:1.0;
   const flank=repeated?1.9:.7;
   return {x:nx*retreat-nz*soldier.sidestepSide*flank,
    z:nz*retreat+nx*soldier.sidestepSide*flank,kind:'ranged-spacing'};
  }
  return {x:0,z:0,kind:'none'};
 }
 function localAssessment(state,squad){
  const enemies=state.squads.filter(s=>s.alive>0&&s.team!==squad.team);
  const allies=state.squads.filter(s=>s.alive>0&&s.team===squad.team);
  const nearbyEnemies=enemies.filter(s=>dist(s,squad)<CLOSE_THREAT);
  const friendlyStrength=allies.filter(s=>dist(s,squad)<CLOSE_THREAT)
   .reduce((sum,s)=>sum+s.alive,0);
  const hostileStrength=nearbyEnemies.reduce((sum,s)=>sum+s.alive,0);
  const meleeThreat=nearbyEnemies.filter(s=>!isRanged(s.type))
   .sort((a,b)=>dist(a,squad)-dist(b,squad))[0]||null;
  const localAdvantage=(friendlyStrength+4)/(hostileStrength+4);
  // Enemy pressing a friendly ranged squad matters more than the distant plan.
  const endangeredRanged=allies.filter(s=>isRanged(s.type)&&s.id!==squad.id)
   .map(ally=>({ally,enemy:enemies.filter(e=>!isRanged(e.type))
    .sort((a,b)=>dist(ally,a)-dist(ally,b))[0]}))
   .filter(pair=>pair.enemy&&dist(pair.enemy,pair.ally)<72)
   .sort((a,b)=>dist(a.ally,squad)-dist(b.ally,squad))[0]||null;
  return {nearbyEnemies,meleeThreat,localAdvantage,endangeredRanged,
   friendlyStrength,hostileStrength};
 }
export { GRID_CELL, buildSpatialGrid, nearbySoldiers, distanceManeuver, localAssessment }; // KTK_MODULE_ONLY
