import { FORMATIONS, ORDERS, FIRE_MODES, BOUNDS, clamp, dist, isRanged } from './battle-config.mjs'; // KTK_MODULE_ONLY
import { formationOffset } from './battle-formations.mjs'; // KTK_MODULE_ONLY
 function issueOrder(state,squadId,order,onlyPlayer=true){
  const s=state.squads[squadId];
  if(!s||!ORDERS[order]||(onlyPlayer&&!s.playerControlled)||!s.alive)return false;
  s.order=order;s.commandElapsed=0;s.stanceChanges++;s.commandRevision++;
  s.commandIssuedAt=state.elapsed;s.commandArrivedAt=null;s.commandStatus='issued';
  if(order!=='position'){s.commandRoute=[];s.routeGoal=null;s.waypoints=[];
   s.transitMode=false;s.stuckSeconds=0;}
  if(order==='hold'){s.targetX=s.x;s.targetZ=s.z;}
  if(order==='position'&&(!Number.isFinite(s.targetX)||!Number.isFinite(s.targetZ))){s.targetX=s.x;s.targetZ=s.z;}
  return true;
 }
 function setFormation(state,squadId,formation,onlyPlayer=true){
  const s=state.squads[squadId];
  if(!s||!FORMATIONS[formation]||(onlyPlayer&&!s.playerControlled)||!s.alive)return false;
  s.formation=formation;s.stanceChanges++;s.commandRevision++;
  s.commandIssuedAt=state.elapsed;s.commandArrivedAt=null;s.commandStatus='issued';return true;
 }
 // G4: Only the player-led squad may receive tactical-map position,
 // custom facing, or spacing. AI commanders retain their own autonomous plans.
 function pointBlocked(state,x,z){
  return (state.worldObstacles||[]).some(b=>
   x>b.minX-2&&x<b.maxX+2&&z>b.minZ-2&&z<b.maxZ+2);
 }
 // G4.2 obstacle-aware commander routes. Corners are grown beyond the
 // collider by a safety margin, then connected by visible straight segments.
 // The graph is planned ONCE per player click, not on every 80ms army tick.
 const ROUTE_CLEARANCE=3.4;
 function routePointClear(state,x,z,clearance=ROUTE_CLEARANCE){
  return Math.abs(x)<=BOUNDS&&Math.abs(z)<=BOUNDS&&
   !(state.worldObstacles||[]).some(b=>x>=b.minX-clearance&&x<=b.maxX+clearance&&
     z>=b.minZ-clearance&&z<=b.maxZ+clearance);
 }
 function routeSegmentClear(state,a,b,clearance=ROUTE_CLEARANCE){
  const dx=b.x-a.x,dz=b.z-a.z;
  for(const q of state.worldObstacles||[]){
   // Liang-Barsky parametric segment against expanded AABB, inclusive.
   const box={minX:q.minX-clearance,maxX:q.maxX+clearance,
     minZ:q.minZ-clearance,maxZ:q.maxZ+clearance};
   let lo=0,hi=1;
   for(const [v,d,min,max] of [[a.x,dx,box.minX,box.maxX],
      [a.z,dz,box.minZ,box.maxZ]]){
    if(Math.abs(d)<1e-10){if(v<min||v>max){lo=2;hi=1;break;}continue;}
    const t0=(min-v)/d,t1=(max-v)/d;
    lo=Math.max(lo,Math.min(t0,t1));hi=Math.min(hi,Math.max(t0,t1));
    if(lo>hi)break;
   }
   if(lo<=hi)return false;
  }
  return true;
 }
 function planSquadRoute(state,from,to,clearance=ROUTE_CLEARANCE){
  if(!routePointClear(state,to.x,to.z,clearance))return null;
  if(routeSegmentClear(state,from,to,clearance))return [{...to}];
  const corners=[];
  // Build navigation candidates beyond each expanded obstacle's corners.
  // An epsilon outside the clearance keeps their adjoining edges legal.
  const pad=clearance+.35;
  for(const b of state.worldObstacles||[]){
   for(const x of [b.minX-pad,b.maxX+pad])for(const z of [b.minZ-pad,b.maxZ+pad])
    if(routePointClear(state,x,z,clearance))corners.push({x,z});
  }
  const points=[from,...corners,to],goal=points.length-1;
  const costs=Array(points.length).fill(Infinity),prev=Array(points.length).fill(-1),done=new Set();
  costs[0]=0;
  while(done.size<points.length){
   let u=-1,best=Infinity;
   for(let i=0;i<points.length;i++)if(!done.has(i)&&costs[i]<best){best=costs[i];u=i;}
   if(u<0||u===goal)break;
   done.add(u);
   for(let v=1;v<points.length;v++){
    if(v===u||done.has(v))continue;
    const length=dist(points[u],points[v]);
    if(best+length>=costs[v]||!routeSegmentClear(state,points[u],points[v],clearance))continue;
    costs[v]=best+length;prev[v]=u;
   }
  }
  if(!Number.isFinite(costs[goal]))return null;
  const route=[];
  for(let id=goal;id>0;id=prev[id]){
   if(id<0)return null;
   route.push({...points[id]});
  }
  return route.reverse();
 }
 function setTargetSquad(state,squadId,targetId,onlyPlayer=true){
  const s=state.squads[squadId],enemy=state.squads[targetId];
  if(!s||!s.alive||(onlyPlayer&&!s.playerControlled)||!enemy||!enemy.alive||
    s.team===enemy.team)return false;
  s.targetSquadId=enemy.id;
  s.commandStatus='issued';s.commandIssuedAt=state.elapsed;
  s.commandRevision++;s.stanceChanges++;
  return true;
 }
 function setFrontage(state,squadId,count,onlyPlayer=true){
  const s=state.squads[squadId];
  if(!s||!s.alive||(onlyPlayer&&!s.playerControlled)||!Number.isInteger(count)||
    count<2||count>s.startCount)return false;
  s.frontage=count;s.commandRevision++;s.stanceChanges++;
  s.commandStatus='issued';s.commandIssuedAt=state.elapsed;s.commandArrivedAt=null;
  return true;
 }
 function setDepthScale(state,squadId,depth,onlyPlayer=true){
  const s=state.squads[squadId];
  if(!s||!s.alive||(onlyPlayer&&!s.playerControlled)||!Number.isFinite(depth)||
    depth<.6||depth>1.7)return false;
  s.depthScale=Math.round(depth*100)/100;
  s.commandRevision++;s.stanceChanges++;
  s.commandStatus='issued';s.commandIssuedAt=state.elapsed;s.commandArrivedAt=null;
  return true;
 }
 // G4.3: A compact two-file route is allowed through real 5-6m gaps.
 // Route safety never drops below a 1.9m center clearance; soldiers use
 // their own radius/steering and the normal formation is restored afterwards.
 const NARROW_CLEARANCE=1.9,MAX_WAYPOINTS=8;
 function tacticalRoute(state,from,to){
  const normal=planSquadRoute(state,from,to);
  // A wide formation may have to go all the way around a narrow passage.
  // Compare a safe two-file route against that detour before deciding.
  const compact=planSquadRoute(state,from,to,NARROW_CLEARANCE);
  if(!normal&&!compact)return null;
  if(!normal)return {route:compact,clearance:NARROW_CLEARANCE};
  if(!compact)return {route:normal,clearance:ROUTE_CLEARANCE};
  const length=route=>{
   let total=0,prev=from;
   for(const node of route){total+=dist(prev,node);prev=node;}
   return total;
  };
  return length(compact)*1.35<length(normal)?
   {route:compact,clearance:NARROW_CLEARANCE}:
   {route:normal,clearance:ROUTE_CLEARANCE};
 }
 function setDestination(state,squadId,x,z,onlyPlayer=true){
  const s=state.squads[squadId];
  if(!s||!s.alive||(onlyPlayer&&!s.playerControlled)||
   !Number.isFinite(x)||!Number.isFinite(z)||Math.abs(x)>BOUNDS||Math.abs(z)>BOUNDS||
   pointBlocked(state,x,z))return false;
  const path=tacticalRoute(state,{x:s.x,z:s.z},{x,z});
  if(!path)return false;
  s.commandRoute=path.route;s.routeGoal={x,z};s.routeClearance=path.clearance;
  s.targetX=x;s.targetZ=z;s.waypoints=[];s.stuckSeconds=0;
  return issueOrder(state,squadId,'position',onlyPlayer);
 }
 function appendWaypoint(state,squadId,x,z,onlyPlayer=true){
  const s=state.squads[squadId];
  if(!s||!s.alive||(onlyPlayer&&!s.playerControlled)||
    !Number.isFinite(x)||!Number.isFinite(z)||
    Math.abs(x)>BOUNDS||Math.abs(z)>BOUNDS||pointBlocked(state,x,z))return false;
  // First click starts movement, subsequent clicks extend the queue.
  if(s.order!=='position'||!s.routeGoal)return setDestination(state,squadId,x,z,onlyPlayer);
  if(s.waypoints.length>=MAX_WAYPOINTS)return false;
  const last=s.waypoints.length?s.waypoints[s.waypoints.length-1]:s.routeGoal;
  if(dist(last,{x,z})<2)return false;
  if(!tacticalRoute(state,last,{x,z}))return false; // Validate atomically.
  s.waypoints.push({x,z});
  s.commandStatus='moving';s.commandArrivedAt=null;
  return true;
 }
 function clearWaypoints(state,squadId,onlyPlayer=true){
  const s=state.squads[squadId];
  if(!s||!s.alive||(onlyPlayer&&!s.playerControlled))return false;
  s.waypoints=[];
  if(s.order==='position')s.commandStatus='moving';
  return true;
 }
 function nearbyObstacleDistance(state,x,z){
  let best=Infinity;
  for(const b of state.worldObstacles||[]){
   const dx=Math.max(0,b.minX-x,x-b.maxX),dz=Math.max(0,b.minZ-z,z-b.maxZ);
   best=Math.min(best,Math.hypot(dx,dz));
  }
  return best;
 }
 function updateTransitFormation(state,s){
  if(!s.playerControlled||s.order!=='position')return;
  const gap=nearbyObstacleDistance(state,s.x,s.z);
  const ahead=s.commandRoute?.[0];
  const narrowRoute=s.routeClearance<ROUTE_CLEARANCE&&ahead&&
   dist(s,ahead)<32;
  const start=s.commandRoute?.length&&gap<9||narrowRoute;
  const retain=gap<17||(narrowRoute&&dist(s,ahead)<38);
  if(!s.transitMode&&start){
   s.transitMode=true;s.transitChangedAt=state.elapsed;s.commandRevision++;
  }else if(s.transitMode&&!retain&&state.elapsed-s.transitChangedAt>1.5){
   s.transitMode=false;s.transitChangedAt=state.elapsed;s.commandRevision++;
  }
 }
 function setFacing(state,squadId,x,z,onlyPlayer=true){
  const s=state.squads[squadId];
  if(!s||!s.alive||(onlyPlayer&&!s.playerControlled)||
   !Number.isFinite(x)||!Number.isFinite(z))return false;
  const dx=x-s.x,dz=z-s.z;
  if(dx*dx+dz*dz<.04)return false;
  s.lockedFacing=Math.atan2(dx,dz);
  s.commandIssuedAt=state.elapsed;s.commandArrivedAt=null;s.commandStatus='issued';
  s.commandRevision++;s.stanceChanges++;
  return true;
 }
 function clearFacing(state,squadId,onlyPlayer=true){
  const s=state.squads[squadId];
  if(!s||!s.alive||(onlyPlayer&&!s.playerControlled))return false;
  s.lockedFacing=null;s.commandRevision++;
  s.commandStatus='issued';s.commandIssuedAt=state.elapsed;s.commandArrivedAt=null;
  return true;
 }
 function setSpacing(state,squadId,scale,onlyPlayer=true){
  const s=state.squads[squadId];
  if(!s||!s.alive||(onlyPlayer&&!s.playerControlled)||
   !Number.isFinite(scale)||scale<.65||scale>1.65)return false;
  s.spacingScale=Math.round(scale*100)/100;
  s.commandRevision++;s.stanceChanges++;
  s.commandStatus='issued';s.commandIssuedAt=state.elapsed;s.commandArrivedAt=null;
  return true;
 }
 // YT-06: read-only command feedback, separate from simulation.
 function personalCommandAvailable(state){
  const own=state?.squads?.[state.playerSquadId];
  return !!(own&&own.alive>0&&own.playerControlled);
 }
 function commandScope(state,squad){
  return squad.id===state.playerSquadId?'personal':squad.siegeEquipmentRole&&squad.team===state.playerTeam?'siege':'other';
 }
 function describeCommandStatus(s){
  if(!s||!s.alive)return 'Birlik kalmadı';
  if(s.commandStatus==='complete')return s.order==='position'?'Hedefe ulaştı · Diziliş hazır':'Emir etkin · Diziliş hazır';
  return ({issued:'Emir alındı',moving:'Hedefe ilerliyor',forming:'Diziliş kuruluyor',ready:'Hazır',unavailable:'Birlik kalmadı'})[s.commandStatus]||'Durum bilinmiyor';
 }
 function describeMapRejection(state,squadId,action,x,z){
  const s=state.squads[squadId];
  if(!s||!s.alive)return 'Birlik kalmadı.';
  if(!s.playerControlled)return 'Bu birlik senin komutanda değil.';
  if(!Number.isFinite(x)||!Number.isFinite(z))return 'Geçersiz konum.';
  if(action==='facing')return 'Yön için birlik merkezinden farklı bir nokta seç.';
  if(Math.abs(x)>BOUNDS||Math.abs(z)>BOUNDS)return 'Hedef savaş alanı dışında.';
  if(pointBlocked(state,x,z))return 'Hedef fiziksel engelin içinde veya çok yakınında.';
  if(action==='waypoint'&&s.order==='position'&&s.routeGoal){
   if(s.waypoints.length>=MAX_WAYPOINTS)return 'En fazla 8 bekleyen yol noktası eklenebilir.';
   const last=s.waypoints.length?s.waypoints[s.waypoints.length-1]:s.routeGoal;
   if(dist(last,{x,z})<2)return 'Yeni nokta önceki hedefe çok yakın.';
  }
  return 'Hedefe geçilebilir rota bulunamadı.';
 }
 function updateCommandStatus(state){
  const s=state.squads[state.playerSquadId];
  if(!s||!s.alive)return;
  const arrived=s.order==='position'?
   dist(s,{x:s.targetX,z:s.targetZ})<=2.8:true;
  const moving=s.order==='position'&&(!arrived||s.commandRoute?.length>1||s.waypoints?.length>0);
  if(moving){s.commandStatus='moving';return;}
  const allies=state.soldiers.filter(u=>u.alive&&u.squadId===s.id);
  if(!allies.length){s.commandStatus='unavailable';return;}
  let close=0;
  for(let i=0;i<allies.length;i++){
   const u=allies[i],slot=formationOffset(s,i,allies.length);
   const dx=u.x-(s.x+slot.x+u.offsetX),dz=u.z-(s.z+slot.z+u.offsetZ);
   if(dx*dx+dz*dz<6.25*6.25&&state.elapsed>=u.responseAt)close++;
  }
  const headingReady=s.lockedFacing==null||
   Math.abs(Math.atan2(Math.sin(s.facing-s.lockedFacing),Math.cos(s.facing-s.lockedFacing)))<.20;
  s.commandStatus=(close/allies.length>=.72&&headingReady)?'complete':'forming';
  if(s.commandStatus==='complete'&&s.commandArrivedAt==null)s.commandArrivedAt=state.elapsed;
 }
 function setFireMode(state,squadId,mode,onlyPlayer=true){
  const s=state.squads[squadId];
  if(!s||!FIRE_MODES[mode]||!isRanged(s.type)||(onlyPlayer&&!s.playerControlled))return false;
  s.fireMode=mode;s.volleyClock=0;s.volleyReady=false;s.volleyWindowUntil=0;s.stanceChanges++;return true;
 }
 function setPlayerPosition(state,x,z,feetY=0,eyeHeight=2.35){
  if(Number.isFinite(x)&&Number.isFinite(z)){
   state.playerPosition.x=clamp(x,-BOUNDS,BOUNDS);
   state.playerPosition.z=clamp(z,-BOUNDS,BOUNDS);
   state.playerPosition.y=Number.isFinite(feetY)?feetY:0;
   // BUG13: preserve standing geometry; interpolate towards Arena crouch height.
   const standFraction=clamp((Number.isFinite(eyeHeight)?eyeHeight:2.35)-1.35,0,1);
   state.playerBodyHeight=1.9+1.65*standFraction;
  }
 }
export { issueOrder, setFormation, pointBlocked, ROUTE_CLEARANCE, routePointClear, routeSegmentClear, planSquadRoute, setTargetSquad, setFrontage, setDepthScale, NARROW_CLEARANCE, MAX_WAYPOINTS, tacticalRoute, setDestination, appendWaypoint, clearWaypoints, nearbyObstacleDistance, updateTransitFormation, setFacing, clearFacing, setSpacing, personalCommandAvailable, commandScope, describeCommandStatus, describeMapRejection, updateCommandStatus, setFireMode, setPlayerPosition }; // KTK_MODULE_ONLY
