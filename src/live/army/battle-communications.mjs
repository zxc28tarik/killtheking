import { BOUNDS, clamp, seeded, dist, isRanged } from './battle-config.mjs'; // KTK_MODULE_ONLY
import { teamMembers } from './battle-team-planning.mjs'; // KTK_MODULE_ONLY
 // G3.4 -- bounded, deterministic courier messages. Every captain uses an
 // imperfect communication channel; the mission is not accepted on the same
 // frame as the request, and the human-led company is never commandeered.
 function sendCommanderSignal(state,team,kind,missionId,fromId,toId,priority=1,ttl=12,payload=null){
  const c=state.teamPlans[team].communications;
  const from=state.squads[fromId],to=Number.isInteger(toId)?state.squads[toId]:null;
  const distance=from&&to?dist(from,to):40;
  const id=c.nextId++;
  const jitter=seeded(state.seed,id,team==='blue'?351:352)*.65;
  // Urgent runners leave sooner. Even a priority message cannot teleport.
  const delay=clamp(1.15+distance/95+jitter-(priority>=3?.72:priority===2?.28:0),.55,4.8);
  const item={id,team,kind,missionId,fromId,toId,priority,createdAt:state.elapsed,
   observedAt:state.elapsed,arrivesAt:state.elapsed+delay,expiresAt:state.elapsed+ttl,
   payload:payload?{...payload}:null};
  c.pending.push(item);
  c.history.push({id,kind,event:'sent',at:state.elapsed,priority,fromId,toId});
  if(c.history.length>32)c.history.splice(0,c.history.length-32);
  return item;
 }
 function recordSupportStatus(state,team,mission,status,reason){
  const now=state.elapsed,plan=state.teamPlans[team];
  if(mission.status===status&&status!=='requested')return;
  const wasActive=mission.status==='accepted';
  mission.status=status;mission.reason=reason;mission.updatedAt=now;
  if(wasActive&&(status==='fulfilled'||status==='expired')){
   const guard=state.squads[mission.responderId];
   if(guard&&!guard.playerControlled&&guard.alive>0){
    const screen=plan.defense?.screenId===guard.id?plan.defense.screenPost:null;
    const post=screen||mission.origin;
    if(post){guard.aidReturnPost={x:post.x,z:post.z};
     guard.aidReturnUntil=now+24;guard.aidReturnMissionId=mission.id;
     guard.aiCooldown=0;guard.aidMissionId=null;}
   }
  }
  plan.supportHistory.push({id:mission.id,at:now,status,requesterId:mission.requesterId,
   responderId:mission.responderId,reason});
  if(plan.supportHistory.length>12)plan.supportHistory.splice(0,plan.supportHistory.length-12);
 }
 function assessSupportResponders(state,team,mission){
  const allies=teamMembers(state,team),enemies=teamMembers(state,team==='blue'?'red':'blue');
  const victim=state.squads[mission.requesterId],enemy=state.squads[mission.enemyId];
  if(!victim?.alive||!enemy?.alive)return null;
  const urgency=mission.urgency;
  return allies.filter(a=>!isRanged(a.type)&&!a.playerControlled&&a.alive>0)
   .map(guard=>{
    const d=dist(guard,victim);
    const opponents=enemies.filter(e=>dist(e,guard)<31);
    const exhausted=guard.morale<.28||guard.alive/guard.startCount<.28;
    const op=state.teamPlans[team].operation;
    const committed=op?.stage==='assault'&& (op.pinId===guard.id||op.flankId===guard.id);
    const eligible=!exhausted&&d<195&&(!committed||urgency>1.55)&&
      (opponents.length===0||urgency>1.55||dist(enemy,guard)<36);
    return {guard,eligible,score:(guard.type==='pike'?44:25)-d*.22+
      guard.morale*28+guard.nerve*14-(committed?24:0)-opponents.length*22};
   }).filter(x=>x.eligible).sort((a,b)=>b.score-a.score||a.guard.id-b.guard.id);
 }
 function deliverCommanderSignals(state,team){
  const plan=state.teamPlans[team],c=plan.communications,now=state.elapsed;
  if(!c.pending.length)return 0;
  const messages=c.pending.splice(0);
  // Priority matters on congestion, but no message arrives before its due time.
  messages.sort((a,b)=>a.arrivesAt-b.arrivesAt||b.priority-a.priority||a.id-b.id);
  let count=0;
  for(const msg of messages){
   if(msg.expiresAt<now){
    c.expired++;c.history.push({id:msg.id,kind:msg.kind,event:'expired',at:now});
    if(msg.kind==='assault-go'&&plan.operation?.synchronization?.signalId===msg.id){
     plan.operation.synchronization.signalId=null;
     plan.operation.synchronization.received=false;
    }
    const mission=plan.support;
    if(mission?.id===msg.missionId&&mission.status==='requested')
     recordSupportStatus(state,team,mission,'expired','Ulaşmayan mesajın süresi doldu');
    continue;
   }
   if(msg.arrivesAt>now){c.pending.push(msg);continue;}
   c.delivered++;count++;
   c.history.push({id:msg.id,kind:msg.kind,event:'received',at:now,
    priority:msg.priority,fromId:msg.fromId,toId:msg.toId});
   if(msg.kind==='support-request'){
    const m=plan.support,victim=state.squads[msg.fromId],enemy=state.squads[msg.payload?.enemyId];
    if(!m||m.id!==msg.missionId||m.status!=='requested')continue;
    // A stale observed threat is not considered omniscient live intelligence.
    if(!victim?.alive||!enemy?.alive||dist(victim,enemy)>115){
     recordSupportStatus(state,team,m,'expired','Düşman mesaj ulaşmadan uzaklaştı');continue;
    }
    const candidates=assessSupportResponders(state,team,m);
    if(!candidates?.length){
     recordSupportStatus(state,team,m,'declined','Uygun bot koruma birliği bulunamadı');continue;
    }
    const guard=candidates[0].guard;
    m.responderId=guard.id;m.receivedAt=now;
    m.origin={x:guard.x,z:guard.z};
    const d=Math.max(1,dist(victim,enemy)),reach=clamp(d*.45,12,26);
    m.post={x:clamp(victim.x+(enemy.x-victim.x)/d*reach,-BOUNDS,BOUNDS),
     z:clamp(victim.z+(enemy.z-victim.z)/d*reach,-BOUNDS,BOUNDS)};
    m.reason='Dost komutan yanıtı bekleniyor';
    // The recipient's acknowledgement travels back before executing a task.
    sendCommanderSignal(state,team,'support-ack',m.id,guard.id,victim.id,
     m.urgency>=1.5?3:2,11,{guardId:guard.id,enemyId:enemy.id});
   }else if(msg.kind==='support-ack'){
    const m=plan.support,guard=state.squads[msg.fromId],victim=state.squads[msg.toId],enemy=state.squads[msg.payload?.enemyId];
    if(!m||m.id!==msg.missionId||m.status!=='requested')continue;
    if(!guard?.alive||guard.playerControlled||!victim?.alive||!enemy?.alive||
       dist(victim,enemy)>118||guard.morale<.24){
     recordSupportStatus(state,team,m,'declined','Destek yanıtı geldiğinde koşullar değişti');continue;
    }
    guard.aidReturnPost=null;guard.aidReturnUntil=0;
    guard.aidDecisions=(guard.aidDecisions||0)+1;
    m.acceptedAt=now;
    recordSupportStatus(state,team,m,'accepted','Komutan yanıtı ulaştı: destek yolda');
   }else if(msg.kind==='assault-go'){
    const op=plan.operation,flank=state.squads[msg.toId];
    if(op&&op.revision===msg.payload?.revision&&op.stage==='enveloping'&&
       flank?.alive&&!flank.playerControlled){
     op.synchronization.received=true;
     op.synchronization.receivedAt=now;
    }
   }
  }
  if(c.history.length>32)c.history.splice(0,c.history.length-32);
  return count;
 }
 function negotiateSupport(state,team,plan){
  const now=state.elapsed,allies=teamMembers(state,team);
  const enemies=teamMembers(state,team==='blue'?'red':'blue');
  const previous=plan.support;
  if(previous&&(previous.status==='accepted'||previous.status==='requested')){
   const victim=state.squads[previous.requesterId],guard=state.squads[previous.responderId];
   const enemy=state.squads[previous.enemyId];
   if(!victim?.alive||!enemy?.alive)
    recordSupportStatus(state,team,previous,'fulfilled','Tehdit sona erdi');
   else if(previous.status==='accepted'&&!guard?.alive)
    recordSupportStatus(state,team,previous,'expired','Yardım birliği kaybedildi');
   else if(now>=previous.expiresAt)
    recordSupportStatus(state,team,previous,'expired','Destek süresi doldu');
   else if(dist(victim,enemy)>105)
    recordSupportStatus(state,team,previous,'fulfilled','Düşman savunma hattından uzaklaştı');
   else if(previous.status==='accepted'&&dist(guard,previous.post)<19){
    previous.arrived=true;previous.reason='Destek bölüğü koruma noktasına ulaştı';
   }
   if(previous.status==='accepted'||previous.status==='requested')return previous;
  }
  if(now-plan.lastSupportAt<9.5)return previous;
  const requests=[];
  for(const victim of allies.filter(a=>isRanged(a.type))){
   for(const enemy of enemies.filter(e=>!isRanged(e.type))){
    const d=dist(victim,enemy);
    if(d>98)continue;
    const urgency=clamp((99-d)/99,0,1)*1.8+
     (enemy.type==='sword'?.35:.15)+(1-victim.morale)*.45;
    requests.push({victim,enemy,urgency});
   }
  }
  requests.sort((a,b)=>b.urgency-a.urgency||a.victim.id-b.victim.id);
  if(!requests.length)return previous;
  const {victim,enemy,urgency}=requests[0];
  const mission={id:plan.nextSupportId++,team,requesterId:victim.id,
   responderId:null,enemyId:enemy.id,status:'requested',reason:'Koruma talebi yolda',
   requestedAt:now,updatedAt:now,expiresAt:now+24,arrived:false,
   urgency:Math.round(urgency*100)/100,observedAt:now,
   lastSeen:{x:enemy.x,z:enemy.z},post:{x:victim.x,z:victim.z}};
  plan.support=mission;plan.lastSupportAt=now;
  recordSupportStatus(state,team,mission,'requested','Yakın dövüş tehdidine karşı yardım istendi');
  sendCommanderSignal(state,team,'support-request',mission.id,victim.id,null,
   urgency>=1.5?3:urgency>=.9?2:1,12,{enemyId:enemy.id,
    observedAt:now,enemyX:enemy.x,enemyZ:enemy.z});
  return mission;
 }
export { sendCommanderSignal, recordSupportStatus, assessSupportResponders, deliverCommanderSignals, negotiateSupport }; // KTK_MODULE_ONLY
