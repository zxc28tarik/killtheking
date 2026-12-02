import { BOUNDS, clamp, dist, isRanged, frontDir } from './battle-config.mjs'; // KTK_MODULE_ONLY
import { sendCommanderSignal } from './battle-communications.mjs'; // KTK_MODULE_ONLY
 // All commanders on the same team share a limited, periodically refreshed plan.
 // The player's squad is never issued orders by this layer.
 function teamMembers(state,team){return state.squads.filter(s=>s.team===team&&s.alive>0);}
 function threatToRanged(state,enemy,team){
  let result=0;
  for(const ally of teamMembers(state,team)){
   if(!isRanged(ally.type))continue;
   const d=dist(ally,enemy);
   if(d<92)result+=Math.max(0,(92-d)/92)*(enemy.type==='sword'?3:enemy.type==='pike'?2:1.4);
  }
  return result;
 }
 // G3: delayed, persistent battlefield intelligence. A commander observes a
 // succession of squad states instead of reading perfect future intentions.
 function readEnemyDoctrine(state,team,plan){
  const intel=plan.intelligence;
  const hostiles=teamMembers(state,team==='blue'?'red':'blue');
  const allies=teamMembers(state,team);
  if(!hostiles.length)return intel;
  let entrenched=0,charging=0,flanking=0;
  const newRecords={};
  for(const enemy of hostiles){
   const old=intel.enemyRecords[enemy.id];
   const moved=old?dist(enemy,old):0;
   // Repeated holding or pressing must last more than one strategic sample.
   const holding=enemy.order==='hold'||enemy.order==='skirmish';
   const pressing=enemy.order==='charge'||enemy.order==='advance';
   const sideStep=old?Math.abs(enemy.z-old.z):0;
   const record={x:enemy.x,z:enemy.z,alive:enemy.alive,
    held:holding?(old?.held||0)+1:0,
    rushed:pressing?(old?.rushed||0)+1:0,
    outflanked:enemy.order==='flank'&&sideStep>3?(old?.outflanked||0)+1:0,
    observedAt:state.elapsed};
   newRecords[enemy.id]=record;
   if(record.held>=2&&moved<8)entrenched++;
   if(record.rushed>=2)charging++;
   if(record.outflanked>=2)flanking++;
  }
  intel.enemyRecords=newRecords;intel.observations++;
  const previous=intel.doctrine;
  const doctrine=flanking>0?'flanking':charging>=2?'aggressive':
   entrenched>=2?'entrenched':'mixed';
  // Do not snap back to mixed on a single temporary behavior change.
  intel.doctrine=(doctrine==='mixed'&&previous!=='unknown'&&intel.observations%3!==0)?previous:doctrine;
  const shooters=hostiles.filter(e=>isRanged(e.type));
  const guard=hostiles.filter(e=>!isRanged(e.type));
  const attackers=allies.filter(e=>!isRanged(e.type)&&!e.playerControlled);
  let bestExposed=null,bestExposure=-Infinity;
  for(const target of shooters){
   const protection=guard.length?Math.min(...guard.map(g=>dist(g,target))):140;
   const nearest=attackers.length?Math.min(...attackers.map(a=>dist(a,target))):400;
   const exposure=Math.min(120,protection)*.035+Math.max(0,(145-nearest)/95)+
    (1-target.alive/target.startCount)*2;
   if(protection>=34&&exposure>bestExposure){bestExposure=exposure;bestExposed=target;}
  }
  intel.exposedId=bestExposed?.id??null;
  const objective=state.squads[plan.focusId]||hostiles[0];
  // Prefer the flank with fewer melee defenders, not a fixed color direction.
  const nearbyGuard=guard.filter(g=>dist(g,objective)<130);
  const plus=nearbyGuard.filter(g=>g.z>objective.z+4).reduce((n,g)=>n+g.alive,0);
  const minus=nearbyGuard.filter(g=>g.z<objective.z-4).reduce((n,g)=>n+g.alive,0);
  if(Math.abs(plus-minus)>3)intel.weakFlankSide=plus<minus?1:-1;
  const threatenedShooters=allies.filter(a=>isRanged(a.type)).some(a=>
   hostiles.some(e=>!isRanged(e.type)&&dist(e,a)<65));
  const mode=threatenedShooters||intel.doctrine==='flanking'?'protect-flank':
   intel.doctrine==='entrenched'?'probe-flank':
   intel.exposedId!==null?'exploit-gap':
   intel.doctrine==='aggressive'?'counter-attack':'combined-arms';
  // Hysteresis: avoid changing the whole plan with every new observation.
  if(mode!==intel.mode&&state.elapsed-intel.lastModeAt>=8){
   intel.mode=mode;intel.lastModeAt=state.elapsed;
  }
  intel.reason=({
   'protect-flank':'Tehdit altındaki kanadı koru',
   'probe-flank':'Sağlam cepheyi zorlamadan zayıf kanadı yokla',
   'exploit-gap':'Korumasız menzilli bölüğe baskı kur',
   'counter-attack':'Düşmanın hücumunu karşıla, uygun anda vur',
   'combined-arms':'Cephe ve kanat hücumunu eşgüdümle',
   'observe':'Düşman gözlemleniyor'
  })[intel.mode];
  return intel;
 }
 // Coordinated front-fix + side-attack + timed reserve. Select living AI
 // commanders only: the human-led formation is never commandeered.
 function flankUnitFallback(state,id){return Number.isInteger(id)?state.squads[id]:null;}
 function buildOperation(state,team,plan){
  const allies=teamMembers(state,team).filter(s=>!s.playerControlled);
  const enemies=teamMembers(state,team==='blue'?'red':'blue');
  if(!enemies.length||!allies.length)return null;
  const choose=(types,exclude=[])=>types.map(type=>allies.find(s=>
   s.type===type&&!exclude.includes(s.id)&&s.morale>.16)).find(Boolean);
  const pin=choose(['pike','sword','musket','bow']);
  const flank=choose(['sword','pike','bow'],pin?[pin.id]:[]);
  const reserve=choose(['bow','musket','pike','sword'],[pin?.id,flank?.id].filter(Number.isInteger));
  const target=state.squads[plan.focusId]||enemies[0];
  if(!pin||!target)return null;
  const previous=plan.operation;
  // Retain direction and command assignments while they remain viable;
  // short tactical cycles must not reset maneuvers to the starting line.
  const stable=previous&&previous.pinId===pin.id&&previous.flankId===(flank?.id??null)
   &&previous.reserveId===(reserve?.id??null)&&state.squads[previous.targetId]?.alive>0;
  const op=stable?previous:{
   stage:'forming',pinId:pin.id,flankId:flank?.id??null,
   reserveId:reserve?.id??null,targetId:target.id,
   flankSide:plan.intelligence?.weakFlankSide??(team==='blue'?-1:1),
   startedAt:state.elapsed,lastStageAt:state.elapsed,
   reserveReleased:false,breakthrough:false,revision:(previous?.revision??0)+1,
   reassignments:(previous?.reassignments??0)+(previous?1:0),assaultMetrics:null,
   failedAssaults:0,lastPinDistance:Infinity,lastProgressAt:state.elapsed,regroupUntil:0,
   synchronization:{pinReady:false,flankReady:false,goAt:null,waiting:true}
  };
  if(!stable&&previous){
   const notice={at:state.elapsed,from:previous.revision,to:op.revision,
    oldPinId:previous.pinId,pinId:op.pinId,oldFlankId:previous.flankId,flankId:op.flankId,
    oldReserveId:previous.reserveId,reserveId:op.reserveId,
    reason:'Kayıplar / düşen moral nedeniyle komuta görevi yeniden dağıtıldı'};
   plan.reassignmentHistory.push(notice);
   if(plan.reassignmentHistory.length>12)plan.reassignmentHistory.shift();
  }
  const objective=state.squads[op.targetId]||target;
  const pinDistance=dist(pin,objective);
  // G3.3: judge an assault by actual target casualties and attacker losses;
  // stage changes alone are not a victory signal.
  if(op.stage==='assault'&&op.assaultMetrics&&!op.assaultMetrics.outcome&&
    state.elapsed-op.assaultMetrics.at>=10){
   const m=op.assaultMetrics;
   const lostTarget=Math.max(0,m.enemyStart-objective.alive);
   const currentAttackers=pin.alive+(flankUnitFallback(state,op.flankId)?.alive??0);
   const lostOwn=Math.max(0,m.ownStart-currentAttackers);
   const gainedGround=m.startDistance-pinDistance;
   const score=lostTarget*1.2-lostOwn*.9+gainedGround*.025;
   const result=lostTarget>lostOwn*.75&&score>2?'successful':
    (lostOwn>lostTarget+2||gainedGround<-18)?'failed':'contested';
   m.outcome=result;m.score=Math.round(score*100)/100;
   m.lostTarget=lostTarget;m.lostOwn=lostOwn;m.gainedGround=Math.round(gainedGround*10)/10;
   plan.assaultHistory.push({at:state.elapsed,revision:op.revision,stage:'assault',
    outcome:result,score:m.score,lostTarget,lostOwn,gainedGround:m.gainedGround});
   if(plan.assaultHistory.length>12)plan.assaultHistory.shift();
   if(result==='failed'){
    op.stage='regroup';op.lastStageAt=state.elapsed;op.regroupUntil=state.elapsed+11;
    op.failedAssaults++;op.revision++;op.breakthrough=false;op.flankSide*=-1;
    if(plan.intelligence){plan.intelligence.failedAssaults++;
     plan.intelligence.reason='Karşı hücum kayıpları yüksek: safları yenile';}
   }
  }
  // A stalled pin or collapsing assault must not be repeated forever.
  // Only assess a failed operation after it has had time to engage.
  if(pinDistance<op.lastPinDistance-7){op.lastPinDistance=pinDistance;op.lastProgressAt=state.elapsed;}
  if(op.stage==='assault'&&state.elapsed-op.lastStageAt>7&&(
      pin.alive/pin.startCount<.36||
      (pinDistance>70&&state.elapsed-op.lastProgressAt>19))){
   op.stage='regroup';op.lastStageAt=state.elapsed;op.regroupUntil=state.elapsed+11;
   op.failedAssaults++;op.revision++;op.breakthrough=false;
   op.flankSide*=-1;
   if(plan.intelligence){plan.intelligence.failedAssaults++;plan.intelligence.mode='regroup';
    plan.intelligence.reason='Başarısız hücum: saf toparla ve başka kanattan dene';
    plan.intelligence.lastModeAt=state.elapsed;}
  }
  if(op.stage==='regroup'){
   if(state.elapsed>=op.regroupUntil){
    op.stage='forming';op.lastStageAt=state.elapsed;op.startedAt=state.elapsed;
    op.lastPinDistance=Infinity;op.lastProgressAt=state.elapsed;
   }else return op;
  }
  const flankUnit=flank;
  const sidePoint={x:objective.x-frontDir(team)*35,
   z:clamp(objective.z+op.flankSide*58,-BOUNDS+25,BOUNDS-25)};
  const flankPositioned=!!flankUnit&&dist(flankUnit,sidePoint)<38;
  const threatened=enemies.some(e=>reserve&&dist(reserve,e)<62);
  if(!flankUnit){
   op.stage='direct';
  }else if(op.stage==='forming'&&(pinDistance<100||state.elapsed-op.startedAt>16)){
   op.stage='pinning';op.lastStageAt=state.elapsed;
  }else if(op.stage==='pinning'&&(flankPositioned||state.elapsed-op.lastStageAt>14)){
   op.stage='enveloping';op.lastStageAt=state.elapsed;
  }else if(op.stage==='enveloping'){
   const pinReady=pinDistance<110&&pin.morale>.23&&pin.alive>0;
   const flankReady=flankUnit?.alive>0&&
     (dist(flankUnit,objective)<52||flankPositioned);
   const overdue=state.elapsed-op.lastStageAt>24;
   const sync=op.synchronization;
   if(sync.receivedAt!==undefined&&state.elapsed-sync.receivedAt>8){
    sync.received=false;sync.signalId=null;sync.receivedAt=undefined;
   }
   sync.pinReady=pinReady;sync.flankReady=flankReady;
   sync.waiting=true;
   if(pinReady&&flankReady&&!sync.signalId){
    const go=sendCommanderSignal(state,team,'assault-go',op.revision,
     pin.id,flankUnit.id,3,11,{revision:op.revision});
    sync.signalId=go.id;sync.goAt=null;
   }
   if(pinReady&&flankReady&&sync.received){
    op.stage='assault';op.lastStageAt=state.elapsed;
    op.assaultMetrics={at:state.elapsed,ownStart:pin.alive+flankUnit.alive,
     enemyStart:objective.alive,startDistance:pinDistance,outcome:null};
    sync.waiting=false;
    sync.goAt=state.elapsed;
   }else if(overdue&&state.elapsed-op.lastStageAt>42){
    op.stage='regroup';op.lastStageAt=state.elapsed;
    op.regroupUntil=state.elapsed+10;op.flankSide*=-1;op.revision++;
   }
  }
  // Reserve remains a firing-screen until pressure, breakthroughs or the
  // main assault justify committing it. No permanent passive unit.
  const pinCasualties=pin.alive/pin.startCount<.58;
  const reserveThreat=threatened||pinCasualties||
   (op.stage==='assault')||(state.elapsed-op.startedAt>38);
  if(reserve&&!op.reserveReleased&&reserveThreat){
   op.reserveReleased=true;
   op.lastReserveAt=state.elapsed;
  }
  op.breakthrough=op.stage==='assault';
  return op;
 }
export { teamMembers, threatToRanged, readEnemyDoctrine, flankUnitFallback, buildOperation }; // KTK_MODULE_ONLY
