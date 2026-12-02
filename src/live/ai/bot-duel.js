
/* Kill the King — normal arena V5: fair reaction-time dueling.
 * Reads visible, hostile, targeted melee windups. No free dodges,
 * no invulnerability, no damage/cadence changes, no hidden information.
 */
(function(root,factory){
 const api=factory();
 if(typeof module!=='undefined'&&module.exports)module.exports=api;
 root.ArenaBotDuel=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
 function create(){return {
  threatKey:null,readAt:Infinity,dodgeUntil:0,dodgeCooldownUntil:0,
  feintUntil:0,feintCooldownUntil:0,feintAttempts:0,
  counterUntil:0,counterTargetId:null
 };}
 function reset(state){Object.assign(state,create());return state;}
 function selectThreat(threats=[]){
  let best=null,bestScore=Infinity;
  for(const threat of threats){
   if(!threat||!threat.hostile||!threat.visible||!threat.aimingAtMe||
      !Number.isFinite(threat.windup)||threat.windup<=0||
      !Number.isFinite(threat.distance)||threat.distance<0||
      threat.distance>(threat.role==='pikeman'?7.8:6.5))continue;
   const score=threat.windup+threat.distance*.012;
   if(score<bestScore){bestScore=score;best=threat;}
  }
  return best;
 }
 function tick(state,{now,id=0,role='knight',threats=[],guardCooldown=0}={}){
  const threat=selectThreat(threats);
  if(!threat){state.threatKey=null;state.readAt=Infinity;
   return {guard:false,evade:false,threat:null};}
  if(state.threatKey!==threat.key){
   state.threatKey=threat.key;
   // Reaction takes time: no instant parry on observing the animation.
   state.readAt=now+.11+(Math.abs(id)%4)*.025;
  }
  if(now<state.readAt)return {guard:false,evade:false,threat};
  // Consume one reaction per windup, even when on cooldown.
  state.readAt=Infinity;
  if(role==='knight'&&guardCooldown<=0){
   // Some readable parries, but most reactions are ordinary blocking.
   const parry=threat.windup<=.23&&(Math.abs(id+(threat.id??1))%3!==0);
   return {guard:true,evade:false,threat,
     guardTime:.48,parryTime:parry?clamp(threat.windup+.065,.12,.29):0,
     cooldown:2.3};
  }
  if(now>=state.dodgeCooldownUntil){
   state.dodgeCooldownUntil=now+1.55+(Math.abs(id)%3)*.15;
   state.dodgeUntil=now+.50;
   return {guard:false,evade:true,threat};
  }
  return {guard:false,evade:false,threat};
 }
 function shouldFeint({role,guarding,withinReach,windup,now,state,id=0}={}){
  if(role!=='knight'&&role!=='pikeman')return false;
  if(!state||!guarding||!withinReach||now<state.feintCooldownUntil||
      !Number.isFinite(windup)||windup<.13||windup>.31)return false;
  // Not every bot is an expert at baiting guards.
  return (id+state.feintAttempts)%3!==0;
 }
 function recordFeint(state,now){
  state.feintAttempts++;
  state.feintCooldownUntil=now+5.5;
  state.feintUntil=now+.65;
 }
 function registerParry(state,now,attackerId){
  if(!Number.isInteger(attackerId)||attackerId<0)return false;
  state.counterUntil=now+1.25;
  state.counterTargetId=attackerId;
  return true;
 }
 function counterTarget(state,now,available){
  if(!state||now>=state.counterUntil)return null;
  return available(state.counterTargetId)?state.counterTargetId:null;
 }
 return {create,reset,selectThreat,tick,shouldFeint,recordFeint,
   registerParry,counterTarget};
});

