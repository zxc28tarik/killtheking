 // Observe active defender counter-charges at strategy cadence. A squad's
 // contribution is judged by actual attrition and distance from friendly shooters.
 function evaluateCounterCharges(state,team,plan){
  const allies=teamMembers(state,team);
  const shooters=allies.filter(a=>isRanged(a.type));
  for(const captain of allies){
   if(captain.playerControlled||isRanged(captain.type))continue;
   const target=state.squads[captain.targetSquadId];
   // Destroying the attacker completes a defensive counter-charge immediately.
   const prior=captain.counterStart;
   if(prior&&target&&target.team!==team&&target.alive<=0&&
      prior.targetId===target.id){
    const audit={at:state.elapsed,captainId:captain.id,targetId:target.id,
     enemyLoss:prior.enemyStart,friendlyLoss:Math.max(0,prior.ownStart-captain.alive),
     protectionGain:0,outcome:'successful'};
    plan.counterHistory.push(audit);
    if(plan.counterHistory.length>12)plan.counterHistory.shift();
    captain.counterOutcome='successful';captain.counterOutcomes++;
    captain.counterStart=null;
    continue;
   }
   const active=captain.aiRole==='counter-charge'&&target?.alive>0&&target.team!==team;
   if(!active){captain.counterStart=null;continue;}
   const guardDistance=()=>shooters.length?Math.min(...shooters.map(s=>dist(s,target))):0;
   if(!prior||prior.targetId!==target.id){
    captain.counterStart={at:state.elapsed,targetId:target.id,
     ownStart:captain.alive,enemyStart:target.alive,guardDistance:guardDistance()};
    continue;
   }
   if(state.elapsed-prior.at<9)continue;
   const enemyLoss=Math.max(0,prior.enemyStart-target.alive);
   const friendlyLoss=Math.max(0,prior.ownStart-captain.alive);
   const protectionGain=guardDistance()-prior.guardDistance;
   const outcome=enemyLoss>friendlyLoss+1||protectionGain>15?'successful':
    friendlyLoss>enemyLoss+2?'failed':'contested';
   const audit={at:state.elapsed,captainId:captain.id,targetId:target.id,
    enemyLoss,friendlyLoss,protectionGain:Math.round(protectionGain*10)/10,outcome};
   plan.counterHistory.push(audit);
   if(plan.counterHistory.length>12)plan.counterHistory.shift();
   captain.counterOutcome=outcome;captain.counterOutcomes++;
   captain.counterStart=null;
  }
 }
 function updateTeamPlan(state,team,force=false){
  const plan=state.teamPlans[team];
  if(!force&&state.elapsed-plan.lastAt<4.5)return plan;
  plan.lastAt=state.elapsed;
  const allies=teamMembers(state,team),enemies=state.squads.filter(s=>s.team!==team&&s.alive>0);
  if(!enemies.length){
   if(plan.withdrawal)finishWithdrawal(state,team,plan,'Savaş sona erdi');
   plan.phase='victory';plan.focusId=null;plan.operation=null;plan.defense=null;
   if(plan.support&&(plan.support.status==='accepted'||plan.support.status==='requested'))
    recordSupportStatus(state,team,plan.support,'fulfilled','Savaş sona erdi');
   return plan;}
  const ownCount=allies.reduce((v,s)=>v+s.alive,0);
  const enemyCount=enemies.reduce((v,s)=>v+s.alive,0);
  const nearestPair=allies.reduce((best,a)=>{
   for(const e of enemies){const d=dist(a,e);if(d<best.d)best={d,a,e};}
   return best;
  },{d:Infinity,a:null,e:null});
  plan.phase=ownCount<enemyCount*.48?'recover':
   nearestPair.d>105?'approach':nearestPair.d>35?'engage':'press';
  // Shared target creates converging pressure, but a role can override to
  // protect vulnerable friendly ranged squads from a close melee threat.
  const candidates=enemies.map(e=>{
   const near=allies.reduce((best,a)=>Math.min(best,dist(a,e)),Infinity);
   const fragile=e.type==='musket'?2.3:e.type==='bow'?2.0:e.type==='sword'?1.0:.5;
   const weakened=1-e.alive/e.startCount;
   return {e,score:fragile+weakened*2.2+Math.max(0,(150-near)/65)
    +threatToRanged(state,e,team)*1.25};
  }).sort((a,b)=>b.score-a.score||a.e.id-b.e.id);
  plan.focusId=candidates[0]?.e.id??null;
  const intel=readEnemyDoctrine(state,team,plan);
  // An exposed firing unit is a valid opportunity for a flank commander,
  // but do not interrupt a coordinated assault every 4.5 seconds.
  const active=plan.operation&&['pinning','enveloping','assault','regroup'].includes(plan.operation.stage)&&
   state.squads[plan.operation.targetId]?.alive>0;
  if(!active&&intel.exposedId!==null&&intel.mode==='exploit-gap')
   plan.focusId=intel.exposedId;
  if(active)plan.focusId=plan.operation.targetId;
  plan.operation=buildOperation(state,team,plan);
  evaluateCounterCharges(state,team,plan);
  plan.defense=buildSupportPlan(state,team,plan);
  updateWithdrawalPlan(state,team,plan);
  negotiateSupport(state,team,plan);
  plan.rallies++;
  return plan;
 }
 function targetScore(state,s,enemy,plan){
  const d=dist(s,enemy),frac=enemy.alive/enemy.startCount;
  const vulnerability=(1-frac)*3;
  let matchup=0;
  if(s.type==='sword')matchup=enemy.type==='musket'?4.5:enemy.type==='bow'?3.7:enemy.type==='pike'?-2:1;
  else if(s.type==='pike')matchup=enemy.type==='sword'?4:enemy.type==='pike'?1.5:enemy.type==='musket'?.5:0;
  else if(s.type==='musket')matchup=enemy.type==='pike'?3:enemy.type==='sword'?2.7:enemy.type==='bow'?1:0;
  else matchup=enemy.type==='sword'?3:enemy.type==='pike'?1.7:enemy.type==='bow'?1:0;
  const protect=threatToRanged(state,enemy,s.team)*(s.type==='pike'?4:s.type==='sword'?2.5:1.5);
  return matchup+vulnerability+protect+Math.max(0,(180-d)/45)
   +(plan.focusId===enemy.id?1.8:0)+(s.targetSquadId===enemy.id?1.25:0);
 }
 function selectEnemySquad(state,s,plan){
  const enemies=state.squads.filter(e=>e.alive>0&&e.team!==s.team);
  if(!enemies.length)return null;
  let best=enemies[0],bestScore=-Infinity;
  for(const e of enemies){const score=targetScore(state,s,e,plan);
   if(score>bestScore){best=e;bestScore=score;}}
  // Do not flip a target every tick; lose the lock only when a new target
  // is genuinely more important or the current one has been destroyed.
  const previous=state.squads[s.targetSquadId];
  if(previous&&previous.alive>0&&previous.team!==s.team){
   const oldScore=targetScore(state,s,previous,plan);
   if(bestScore<oldScore+2)return previous;
  }
  return best;
 }
 function nearestEnemySquad(state,squad){
  const plan=state.teamPlans[squad.team];
  return selectEnemySquad(state,squad,plan);
 }
 function closestFriendlyRanged(state,squad){
  const options=teamMembers(state,squad.team).filter(s=>isRanged(s.type));
  return options.reduce((best,s)=>!best||dist(s,squad)<dist(best,squad)?s:best,null);
 }
 function decideAI(state,squad,enemy){
  if(squad.playerControlled||!enemy||squad.aiCooldown>0)return;
  const role=squad.type,d=dist(squad,enemy),fraction=squad.alive/squad.startCount;
  const immediateThreat=Math.min(...state.squads.filter(e=>e.team!==squad.team&&e.alive>0)
   .map(e=>dist(squad,e)));
  const plan=state.teamPlans[squad.team];
  const oldOrder=squad.order,oldFormation=squad.formation;
  const previousFocus=squad.targetSquadId;
  const op=plan.operation;
  const defense=plan.defense;
  const aid=plan.support?.status==='accepted'&&plan.support.responderId===squad.id
   ?plan.support:null;
  const opRole=op?(squad.id===op.pinId?'pin':squad.id===op.flankId?'flank':
   squad.id===op.reserveId?'reserve':null):null;
  // A finished support assignment is temporary; release its return waypoint
  // on arrival, expiry or if a real close-range threat forces a new mission.
  if(squad.aidReturnPost&&(state.elapsed>=squad.aidReturnUntil||
     dist(squad,squad.aidReturnPost)<=8))squad.aidReturnPost=null;
  squad.operationRole=opRole;
  squad.aidMissionId=aid?.id??null;
  squad.defenseRole=defense&&(squad.id===defense.screenId?'screen':
   squad.id===defense.interceptId?'intercept':isRanged(role)?'fire-base':null);
  squad.supportSquadId=defense?.protectedId??defense?.musketId??defense?.bowId??null;
  squad.targetSquadId=(opRole&&state.squads[op.targetId]?.alive>0)?op.targetId:enemy.id;
  squad.decisionCount++;
  squad.lastDecisionAt=state.elapsed;
  squad.underPressure=d<45&&(enemy.type==='sword'||enemy.type==='pike');
  const local=localAssessment(state,squad);
  squad.localAdvantage=local.localAdvantage;
  squad.threatLevel=local.hostileStrength;
  if(local.hostileStrength>0)squad.lastThreatAt=state.elapsed;
  const allyRanged=closestFriendlyRanged(state,squad);
  const nearbyRangedDanger=allyRanged&&state.squads.some(e=>e.alive>0&&e.team!==squad.team&&
   !isRanged(e.type)&&dist(e,allyRanged)<60);
  // Staged withdrawal overrides new offensive plans only for assigned bots.
  const withdrawal=plan.withdrawal;
  const guarding=withdrawal&&(squad.id===withdrawal.screenId||
   squad.id===withdrawal.rearId);
  const isShooter=!!withdrawal?.shooterIds?.includes(squad.id);
  if(guarding){
   squad.aiRole=squad.id===(withdrawal.activeScreenId??withdrawal.screenId)?'retreat-escort':'rear-guard';
   squad.order=withdrawal.stage==='reform'?'hold':'advance';
   squad.formation='shield';
   squad.targetSquadId=withdrawal.enemyId;
   squad.tacticalReason=withdrawal.stage==='reform'?
    'Arka hatta koruma perdesini yeniden kur':squad.aiRole==='rear-guard'?
    'Geri çekilme artçısı: düşmanı oyalayıp koru':
    'Menzilli geri çekilmeye kademeli koruma';
  }else if(isShooter&&!squad.playerControlled){
   squad.aiRole=withdrawal.stage==='reform'?'withdrawal-reform':'staged-withdrawal';
   squad.order=withdrawal.stage==='reform'?'hold':'retreat';
   squad.formation=withdrawal.stage==='reform'?'line':'loose';
   squad.tacticalReason=withdrawal.stage==='reform'?
    'Arka hatta yeniden saf kur':'Korunan geri çekilme koridorunda ilerle';
  }else if(isRanged(role)&&state.elapsed<squad.withdrawalRecoveryUntil&&
           immediateThreat>22){
   squad.aiRole='rear-defensive-line';squad.order='hold';squad.formation='line';
   squad.tacticalReason='Arka hatta ortak savunmayı koru';
  }else if(state.elapsed>=squad.nextRetreatEligibleAt&&((fraction<.24&&immediateThreat<90)||
   (squad.morale<.26+(1-squad.nerve)*.12&&immediateThreat<65))){
   if(state.elapsed>=squad.retreatUntil&&state.elapsed>=squad.reformUntil){
    // Choose a rally post behind the own front, near a friendly support unit.
    const support=teamMembers(state,squad.team).filter(a=>a.id!==squad.id)
     .sort((a,b)=>dist(a,squad)-dist(b,squad))[0];
    const behind=squad.x-frontDir(squad.team)*38;
    squad.rallyX=clamp(support?support.x-frontDir(squad.team)*17:behind,-BOUNDS,BOUNDS);
    squad.rallyZ=clamp(support?support.z+(squad.id%2?10:-10):squad.z,-BOUNDS,BOUNDS);
    squad.retreatUntil=state.elapsed+7;
    squad.reformUntil=squad.retreatUntil+5;
    // Give survivors time to rejoin the battle after reforming ranks.
    squad.nextRetreatEligibleAt=squad.reformUntil+19;
   }
   squad.order=state.elapsed<squad.retreatUntil?'retreat':'hold';
   squad.formation=squad.order==='hold'?(isRanged(role)?'line':'shield'):'loose';
   squad.aiRole='rally';
   squad.tacticalReason=squad.order==='hold'?'Kayıplardan sonra safları yeniden kur':'Ağır kayıp: toparlanma mevzisine çekil';
  }else if(state.elapsed<squad.retreatUntil){
   squad.order='retreat';squad.formation='loose';
   squad.aiRole='rally';squad.tacticalReason='Toparlanma noktasına çekil';
  }else if(state.elapsed<squad.reformUntil){
   squad.order='hold';squad.formation=isRanged(role)?'line':'shield';
   squad.aiRole='rally';squad.tacticalReason='Yeniden saf oluştur';
  }else if(role==='sword'&&defense?.escortId!==squad.id&&local.endangeredRanged&&
   dist(squad,local.endangeredRanged.ally)<88&&
   dist(local.endangeredRanged.enemy,local.endangeredRanged.ally)<48&&
   (role==='pike'||squad.aggression>.68)&&
   state.elapsed>squad.lastCounterAt+4){
   // A nearby collapse overrides the grand plan: intercept close-range raiders.
   squad.aiRole='counter-charge';squad.formation=role==='pike'?'shield':'wedge';
   squad.order='advance';squad.targetSquadId=local.endangeredRanged.enemy.id;
   squad.lastCounterAt=state.elapsed;
   squad.tacticalReason='Menzilli birlikleri kurtarmak için karşı hücum';
  }else if(!isRanged(role)&&local.localAdvantage<.48&&d<48&&
   squad.nerve<.82&&squad.alive<squad.startCount*.78){
   squad.aiRole='elastic-defense';squad.formation='shield';
   squad.order='retreat';squad.tacticalReason='Sayısal üstünlüğe karşı hattı esnet';
  }else if(opRole&&op?.stage==='regroup'&&!isRanged(role)){
   // A bot-led attacking unit breaks contact in an orderly way after failure.
   // Its human-led ally keeps whatever orders the player issued.
   const support=closestFriendlyRanged(state,squad);
   squad.rallyX=clamp((support?.x??squad.homeX)-frontDir(squad.team)*18,-BOUNDS,BOUNDS);
   squad.rallyZ=clamp((support?.z??squad.homeZ)+(squad.id%2?9:-9),-BOUNDS,BOUNDS);
   squad.aiRole='operational-reform';
   squad.order=dist(squad,{x:squad.rallyX,z:squad.rallyZ})>7?'retreat':'hold';
   squad.formation=squad.order==='hold'?'shield':'column';
   squad.tacticalReason='Başarısız hücumdan ayrıl, yeni saf kur';
  }else if(squad.aidReturnPost&&!isRanged(role)&&
   state.elapsed<squad.aidReturnUntil&&!local.meleeThreat&&
   dist(squad,squad.aidReturnPost)>8){
   squad.aiRole='returning-support';squad.order='advance';
   squad.formation=squad.defenseRole==='screen'?'shield':'column';
   squad.tacticalReason='Yardım tamamlandı: ana savunma hattına geri dön';
  }else if(defense?.escortId===squad.id&&!isRanged(role)&&
     state.squads[defense.escortSquadId]?.order==='retreat'){
   // A withdrawing firing company is not abandoned. The AI escort keeps
   // between its live position and the approaching melee attacker.
   squad.aiRole='retreat-escort';squad.formation='shield';
   squad.order='advance';
   squad.targetSquadId=defense.threatId??enemy.id;
   squad.tacticalReason='Geri çekilen menzilli birliğe hareketli koruma';
  }else if(aid&&!isRanged(role)){
   // Keep the existing SCREEN assignment when the designated guard is already
   // protecting the firing line. An aid mission is additional responsibility,
   // not an excuse to abandon the spear-wall doctrine.
   squad.aiRole=squad.defenseRole==='screen'?'screen':'emergency-support';
   squad.order='advance';squad.formation='shield';squad.targetSquadId=aid.enemyId;
   squad.tacticalReason='Menzilli birliklerin yardım talebini karşıla';
  }else if(defense&&role==='sword'&&squad.defenseRole==='screen'){
   // If the human commands the pikemen (or pikes perish), a sword company
   // stands in as escort instead of abandoning the ranged companies.
   squad.aiRole='screen';squad.formation=defense.danger?'shield':'line';
   squad.order=defense.danger&&d<15?'charge':'advance';
   if(defense.threatId!==null)squad.targetSquadId=defense.threatId;
   squad.tacticalReason=defense.danger?'Menzilli hattı korumak için düşmanı karşıla':
    'Menzilli birliklere kılıçlı yakın koruma sağla';
  }else if(defense&&role==='pike'&&squad.defenseRole==='screen'){
   squad.aiRole='screen';squad.formation='shield';
   squad.order=defense.danger&&d<17?'charge':'advance';
   if(defense.threatId!==null)squad.targetSquadId=defense.threatId;
   squad.tacticalReason=defense.danger?'Menzilli (okçu-tüfekçi) hattına yaklaşanı durdur':
    'Menzilli birliklerin önünde savunma perdesi kur';
  }else if(defense&&role==='sword'&&defense.danger&&
   squad.defenseRole==='intercept'&&defense.threatId!==null&&
   dist(squad,state.squads[defense.threatId])<125){
   // G5: a short intercept, not an indefinite charge beyond the firing line.
   const second=defense.secondThreatId!=null&&
    state.squads[defense.secondThreatId]?.alive>0;
   const candidateId=second?defense.secondThreatId:defense.threatId;
   squad.aiRole='counter-charge';squad.formation='wedge';
   squad.order='advance';squad.targetSquadId=candidateId;
   squad.tacticalReason='Atıcılarımızı tehdit eden birliğe karşı mevzi al';
  }else if(defense&&isRanged(role)){
   // Ranged captains choose a defensible firing line and remain mutual support.
   const risk=local.meleeThreat&&dist(squad,local.meleeThreat)<38;
   squad.aiRole=opRole==='reserve'?(op.reserveReleased?'committed-reserve':'reserve'):'defensive-fire';
   squad.formation=risk?'loose':role==='musket'?'line':'loose';
   squad.fireMode=risk?'free':role==='musket'?'volley':'free';
   const post=defense.positions[role];
   squad.order=risk?'retreat':
    opRole==='reserve'&&op.reserveReleased?'skirmish':
    Math.hypot(post.x-squad.x,post.z-squad.z)>5?'advance':'hold';
   squad.tacticalReason=risk?'Ateş hattını koruyarak tehditten uzaklaş':
    opRole==='reserve'&&!op.reserveReleased?'Savunma ihtiyatında ateş desteği':
    'Okçu-tüfekçi ortak savunma ateş hattını tut';
  }else if(opRole==='pin'&&role==='pike'&&nearbyRangedDanger){
   squad.aiRole='screen';
   squad.formation='shield';
   squad.order=d<17?'charge':'advance';
   squad.tacticalReason='Menzilli birliklerin önünü kapat';
  }else if(opRole==='pin'){
   squad.aiRole='pin';
   squad.targetSquadId=op.targetId;
   squad.formation=role==='pike'?'shield':isRanged(role)?'line':'line';
   const entrench=plan.intelligence?.doctrine==='entrenched';
   squad.order=entrench&&d<65?'hold':d<18?'charge':d<31?'hold':'advance';
   squad.tacticalReason=entrench?'Savunmaya karşı hücum yerine cepheyi sabitle':
    'Düşman cephesini oyalayıp kanadı aç';
  }else if(opRole==='flank'){
   squad.aiRole='envelopment';
   squad.targetSquadId=op.targetId;
   squad.flankSide=op.flankSide;
   squad.formation=op.stage==='assault'?'wedge':'column';
   squad.order=op.stage==='assault'&&d<37?'charge':'flank';
   squad.tacticalReason=op.stage==='assault'?'Arka hatta eşzamanlı hücum':'Cephe dışından kanada dolan';
  }else if(opRole==='reserve'){
   squad.aiRole=op.reserveReleased?'committed-reserve':'reserve';
   squad.targetSquadId=op.targetId;
   squad.formation=isRanged(role)?'line':'square';
   squad.fireMode=isRanged(role)?'free':squad.fireMode;
   squad.order=op.reserveReleased?(isRanged(role)?'skirmish':'charge'):
    (d>115?'advance':'hold');
   squad.tacticalReason=op.reserveReleased?'İhtiyat cephedeki boşluğu kapatıyor':'İhtiyat: muharebe anını bekle';
  }else if(plan.phase==='recover'&&isRanged(role)&&d>45){
   squad.aiRole='fallback-support';
   squad.formation='loose';squad.fireMode='free';
   squad.order=d<80?'skirmish':'hold';
   squad.tacticalReason='Cephe çözülüyor: savunma hattı kur';
  }else if(role==='musket'){
   squad.aiRole='fire-support';
   squad.formation=d<48?'loose':'line';
   squad.fireMode=d<45?'free':'volley';
   squad.order=d<35?'retreat':d>105?'advance':d<55?'skirmish':'hold';
   squad.tacticalReason=d<35?'Yakın tehditle mesafe aç':d>105?'Ateş hattına ilerle':'Ateş hattını koru';
  }else if(role==='bow'){
   squad.aiRole='harass';squad.formation='loose';squad.fireMode='free';
   squad.order=d<34?'retreat':d>103?'advance':d<62?'skirmish':'flank';
   squad.tacticalReason=d<34?'Taciz ateşiyle geri çekil':d>103?'Görüş ve menzil kazan':'Dağınık taciz ve yer değiştirme';
  }else if(role==='pike'){
   // Priority #1 is keeping hostile swordsmen away from friendly shooters.
   squad.aiRole='screen';
   squad.formation=nearbyRangedDanger||d<38?'shield':'square';
   squad.order=nearbyRangedDanger&&d<17?'charge':d<12?'hold':'advance';
   squad.tacticalReason=nearbyRangedDanger?'Menzilli birliklerin önünü kapat':'Mızrak hattını koru';
  }else{
   squad.aiRole=nearbyRangedDanger?'counter-charge':'flanker';
   squad.formation=d<45?'wedge':d>90?'column':'line';
   squad.flankSide=squad.team==='blue'?-1:1;
   squad.order=d<35?'charge':nearbyRangedDanger?'advance':d>95?'advance':'flank';
   squad.tacticalReason=nearbyRangedDanger?'Dost menzillileri koru':d<35?'Açık hedefe hücum':'Kanattan kuşat';
  }
  // Independent commanders sometimes favor an opportunistic maneuver without
  // disobeying their tactical role, unlike a globally synchronized state machine.
  if(squad.aiRole==='envelopment'&&squad.formation==='column'&&
   squad.aggression>.82&&d<72){
   squad.formation='wedge';squad.tacticalReason='Fırsat: kanatta erken baskı';
  }
  if(squad.aiRole==='fire-support'&&local.meleeThreat&&
   dist(squad,local.meleeThreat)<46){
   squad.order='retreat';squad.formation='loose';squad.fireMode='free';
   squad.tacticalReason='Yakın dövüş baskısından ateş hattını kurtar';
  }
  // G5.4: All sword counter-attack entry paths (including emergency local
  // intervention) use the same finite preparation window. A near breach is
  // an emergency exception; distant threats never trigger instant charges.
  if(squad.aiRole==='counter-charge'&&role==='sword'&&!withdrawal){
   const attacker=state.squads[squad.targetSquadId];
   const victim=closestFriendlyRanged(state,squad);
   if(attacker?.alive&&victim?.alive){
    if(squad.counterIntentId!==attacker.id||
      squad.counterGoAt<=state.elapsed-9){
     squad.counterIntentId=attacker.id;
     squad.counterGoAt=state.elapsed+1.1+seeded(state.seed,squad.id,
       800+squad.counterPreparations)*1.8;
     squad.counterPreparations++;
    }
    const breach=dist(attacker,victim)<19;
    squad.order=breach||state.elapsed>=squad.counterGoAt?'charge':'advance';
    squad.tacticalReason=squad.order==='charge'?
     'Savunma kanadından zamanlı karşı hücum':
     'Atıcıları koru: karşı hücum zamanını bekle';
   }
  }
  squad.commandStyle=squad.aiRole;
  // If a new HOLD is chosen, freeze right here, not at original deployment.
  if(squad.order==='hold'&&oldOrder!=='hold'){
   squad.targetX=squad.x;squad.targetZ=squad.z;
  }
  if(oldOrder!==squad.order||oldFormation!==squad.formation||previousFocus!==squad.targetSquadId)
   {squad.stanceChanges++;squad.commandRevision++;}
  // Real commanders have different observe/decide delays: not a shared tick.
  const tempo=1.32-squad.judgement*.42-squad.initiative*.18;
  squad.aiCooldown=(2.6+seeded(state.seed,squad.id,squad.decisionCount+29)*3.1)*tempo;
 }
