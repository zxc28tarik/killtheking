import { clamp, dist } from './battle-config.mjs'; // KTK_MODULE_ONLY
import { squadCohesionEstimate } from './battle-formations.mjs'; // KTK_MODULE_ONLY
 function updateMorale(state){
  for(const squad of state.squads){
   if(!squad.alive){squad.morale=0;continue;}
   const fraction=squad.alive/squad.startCount;
   let supporters=0,pressure=0,memberCount=0,suppressionSum=0;
   for(const other of state.squads){
    if(other.alive<=0)continue;
    if(other.team===squad.team){
     if(other.id!==squad.id&&dist(other,squad)<65)supporters++;
    }else if(dist(other,squad)<45)pressure++;
   }
   const reformBonus=squad.aiRole==='rally'&&squad.order==='hold'?.12:0;
   for(const u of state.soldiers){
    if(!u.alive||u.squadId!==squad.id)continue;
    memberCount++;suppressionSum+=u.suppression||0;
   }
   const incoming=memberCount?suppressionSum/memberCount:0;
   const captainNerve=squad.nerve??.7;
   squad.morale=clamp(.23+fraction*.56+supporters*.075-pressure*.085+
    reformBonus-incoming*(.12+(1-captainNerve)*.12),.08,1);
   const physical=squadCohesionEstimate(state,squad);
   squad.cohesion=clamp(.40+supporters*.12+(squad.order==='hold'?.20:0)-
     (squad.order==='charge'?.18:0),.2,1)*.55+physical*.45;
  }
 }
 // Private per-match scratch; no serialized state or cross-match aliasing.
 const formationRankScratch=new WeakMap();
 function computeActiveRanks(state){
  let scratch=formationRankScratch.get(state);
  if(!scratch){
   scratch={nextRank:[],activeRank:[]};
   formationRankScratch.set(state,scratch);
  }
  const {nextRank,activeRank}=scratch;
  nextRank.length=state.squads.length;nextRank.fill(0);
  activeRank.length=state.soldiers.length;activeRank.fill(undefined);
  for(const soldier of state.soldiers)if(soldier.alive)
   activeRank[soldier.id]=nextRank[soldier.squadId]++;
  return scratch;
 }
export { updateMorale, formationRankScratch, computeActiveRanks }; // KTK_MODULE_ONLY
