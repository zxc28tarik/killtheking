// QA-only symmetric low cover candidate; production geometry is unchanged.
export const flankCover=()=>[-1,1].flatMap(x=>[-1,1].map(z=>({x:x*65,y:.9,z:z*130,w:9,h:1.8,d:3,material:'stone',solid:true})));
export function fieldRegion(x,z,team){
 if(Math.abs(z)>=100)return 'flank';
 if((team==='blue'?x:-x)<-135)return 'rear';
 return 'center';
}
export function measureField(state){
 const units={blue:{center:0,flank:0,rear:0},red:{center:0,flank:0,rear:0}};
 let sumX=0,sumZ=0;
 for(const u of state.soldiers)if(u.alive){units[u.team][fieldRegion(u.x,u.z,u.team)]++;sumX=Math.max(sumX,Math.abs(u.x));sumZ=Math.max(sumZ,Math.abs(u.z));}
 return {elapsed:state.elapsed,units,extent:{x:sumX,z:sumZ},winner:state.winner,
 squads:state.squads.map(s=>({id:s.id,team:s.team,type:s.type,x:s.x,z:s.z,alive:s.alive,kills:s.kills,order:s.order,formation:s.formation,commandStatus:s.commandStatus,morale:s.morale,cohesion:s.cohesion,routeReplans:s.routeReplans}))};
}
