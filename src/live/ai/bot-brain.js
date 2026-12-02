
/* Kill the King: deterministic tactical perception and short-range separation.
 * Pure helpers for six normal arena fighters. Independent of 140-unit battle.
 */
(function(root,factory){
 const api=factory();
 if(typeof module!=='undefined'&&module.exports)module.exports=api;
 root.ArenaBotBrain=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 const PROFILES=Object.freeze({
  knight:{ideal:3,close:7}, pikeman:{ideal:5,close:8},
  archer:{ideal:21,close:13},musket:{ideal:23,close:12}
 });
 const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
 const actorKey=c=>c.type==='player'?'player:player':'bot:'+c.id;
 function targetScore({role,candidate,oldKey=null,aggroKey=null,lockActive=false}){
  const p=PROFILES[role]||PROFILES.knight,c=candidate;
  if(!c||!Number.isFinite(c.distance)||c.distance<0)return Infinity;
  const ranged=role==='musket'||role==='archer';
  // Close opponents can actually be engaged; distant and occluded targets cost time.
  let score=c.distance*(ranged?.53:1.0);
  if(c.visible)score-=ranged?10:6;
  else score+=ranged?24:8;
  if(ranged&&c.distance<p.close)score+=14;
  // Weapon-specific matchup: ranged units respect close melee threats;
  // melee units prefer shutting down unprotected missile troops.
  if(ranged&&(c.role==='knight'||c.role==='pikeman')&&c.distance<16)score+=9;
  if(!ranged&&(c.role==='archer'||c.role==='musket')&&c.distance<23)score-=5;
  if(ranged&&c.distance>c.range*.8)score+=12;
  score+=Math.max(0,c.attackers||0)*16;
  score+=clamp(c.hpFraction??1,0,1)*9;
  // Normal FFA never makes the player the sole center of all AI attention.
  if(c.type==='player')score+=18;
  const key=actorKey(c);
  if(key===oldKey)score-=lockActive?26:8;
  if(key===aggroKey)score-=22;
  // Stable deterministic tiny tie-break, not per-frame Math.random jitter.
  score+=((c.id??13)*7%11)*.13;
  return score;
 }
 function selectTarget(args){
  const {candidates=[]}=args;
  let best=null,bestScore=Infinity;
  for(const candidate of candidates){
   const score=targetScore({...args,candidate});
   if(score<bestScore){best=candidate;bestScore=score;}
  }
  return best;
 }
 function separate({from,direction,neighbors=[],selfId=-1,spacing=3.15,weight=.85}){
  if(!from||!direction)return {x:0,z:0,nearby:0};
  let sx=direction.x||0,sz=direction.z||0,nearby=0;
  for(const b of neighbors){
   if(!b||b.id===selfId||b.dead)continue;
   const dx=from.x-b.x,dz=from.z-b.z,dist=Math.hypot(dx,dz);
   if(dist>=spacing)continue;
   nearby++;
   // IDs make exact overlaps separate in stable opposite directions.
   const side=dist<.001?(selfId<b.id?-1:1):0;
   const nx=side||dx/(dist||1),nz=side?0:dz/(dist||1);
   const pressure=(spacing-dist)/spacing;
   sx+=nx*pressure*2.4*weight;
   sz+=nz*pressure*2.4*weight;
  }
  const length=Math.hypot(sx,sz);
  if(length<.0001)return {x:direction.x||0,z:direction.z||0,nearby};
  return {x:sx/length,z:sz/length,nearby};
 }
 function tacticsContext({role,hp=100,maxHp=100,underFire=false,enemyDistance=Infinity,
   nearbyEnemies=0,nearbyAllies=0,attackReady=true}={}){
  const health=clamp(hp/Math.max(1,maxHp),0,1);
  const ranged=role==='archer'||role==='musket';
  return {
   lowHealth:health<.34,
   outnumbered:nearbyEnemies>nearbyAllies+1,
   underPressure:underFire||(ranged&&!attackReady&&enemyDistance<23),
   seekCover:ranged&&(underFire||health<.45)
  };
 }
 function engagement({role,opponentRole=null,distance=Infinity,hp=100,maxHp=100,
     underFire=false,attackReady=true,enemyWindup=0,nearbyEnemies=0,
     nearbyAllies=0,focusedBy=0}={}){
  const ranged=role==='archer'||role==='musket';
  const enemyRanged=opponentRole==='archer'||opponentRole==='musket';
  const lowHealth=hp/Math.max(1,maxHp)<.38;
  const outnumbered=nearbyEnemies>nearbyAllies+1;
  const threatened=enemyWindup>0&&distance<(enemyRanged?36:9);
  const escape=ranged&&(distance<(role==='archer'?11:10)||
      (lowHealth&&outnumbered&&distance<25));
  // A musket on cooldown cannot stand and exchange blows with a charging swordsman.
  const seekCover=ranged&&!attackReady&&(underFire||focusedBy>0||
      (enemyRanged&&distance<40))&&!escape;
  const flank=!ranged&&enemyRanged&&distance>5&&distance<26;
  return {seekCover,avoidStrike:threatened,flank,escape,
      danger:underFire||threatened||outnumbered,
      cautious:lowHealth||outnumbered,enemyRanged};
 }
 function separationNeighbors(bot,bots){
  const out=[];
  for(const other of bots){
   if(other===bot||other.dead)continue;
   const dx=bot.mesh.position.x-other.mesh.position.x;
   const dz=bot.mesh.position.z-other.mesh.position.z;
   if(dx*dx+dz*dz<36)out.push({id:other.id,x:other.mesh.position.x,
       z:other.mesh.position.z});
  }
  return out;
 }
 return {PROFILES,targetScore,selectTarget,separate,tacticsContext,
   engagement,separationNeighbors,actorKey};
});

