        const teamHud = document.getElementById('hud-team-score');
        const teamResults = document.getElementById('match-team-results');
        let tabScoreboardHeld = false;
        let scoreboardRefreshSeconds = 0;

        function hideLiveScoreboard() {
            tabScoreboardHeld = false;
            liveScoreboardOverlay.classList.add('hidden');
            liveScoreboardOverlay.setAttribute('aria-hidden', 'true');
        }

        let lastTeamHud = '';
        function renderTeamHUD() {
            const enabled = arenaMode === 'tdm' && !meadowBattleMode;
            teamHud.classList.toggle('hidden',!enabled);
            if (!enabled) {
                lastTeamHud = '';
                return;
            }
            const scores = ArenaTeams.scores(arenaMode,player,bots);
            const key = scores.blue+':'+scores.red;
            if (key !== lastTeamHud) {
                document.getElementById('hud-team-blue').textContent = scores.blue;
                document.getElementById('hud-team-red').textContent = scores.red;
                lastTeamHud = key;
            }
        }
        function updateTeamAppearance() {
            bots.forEach(bot => {
                const label = bot.label.firstElementChild;
                if (label) label.style.color = arenaMode !== 'tdm' ? ''
                    : botTeam(bot) === 'blue' ? '#7dd3fc' : '#fda4af';
            });
        }

        function refreshMeadowArmyHud(){
            const on=meadowBattleMode&&meadowBattleState&&arenaMatch.phase==='playing';
            armyBattleHud.classList.toggle('hidden',!on);
            if(!on)return;
            const score=ArenaArmyBattle.snapshot(meadowBattleState);
            document.getElementById('meadow-army-blue-count').textContent=score.blue;
            document.getElementById('meadow-army-red-count').textContent=score.red;
            const own=score.squads[score.playerSquadId];
            const meadowOnly=!nativeSiegeMode;
            const squad=currentSquad();
            const orderNames={follow:'Takip',hold:'Mevzi tut',advance:'İlerle',charge:'Hücum',retreat:'Çekil',flank:'Kanat',skirmish:'Taciz',position:'Hedefe git'};
            const formationNames={line:'Saf',column:'Kol',square:'Kare',wedge:'Kama',loose:'Dağınık',shield:'Kalkan duvarı'};
            setHudText(armyBattleOwnLabel,meadowOnly?own.name:'SENİN BİRLİĞİN: '+own.name);
            {
                const warning=own.alive<=own.total/4?' · Ağır kayıp':'';
                const loss=own.alive===0?'lost':own.alive<=own.total/4?'critical':'normal';
                if(armyBattleOwnStatus.dataset.yt08Loss!==loss)armyBattleOwnStatus.dataset.yt08Loss=loss;
                const fireNames={free:'Serbest atış',volley:'Toplu ateş',hold:'Ateşi kes'};
                const fire=own.fireMode?' · '+(fireNames[squad.fireMode]||own.fireMode):'';
                setHudText(armyBattleOwnStatus,own.alive===0?'0/'+own.total+' asker · Bireysel savaş sürüyor':own.alive+'/'+own.total+' asker · '+(orderNames[squad.order]||own.order)+' · '+(formationNames[squad.formation]||own.formation)+fire+warning);
            }
            const showIntel=armyTacticalOpen&&kissArmyView==='intel';
            if(showIntel){
            const blueOp=score.teamPlans.blue.operation;
            const redOp=score.teamPlans.red.operation;
            const opText=op=>!op?'komuta planı yok':({
                forming:'Cephe hazırlanıyor',pinning:'Cephe sabitleme',
                enveloping:'Kanattan kuşatma',assault:'Eşzamanlı hücum',
                direct:'Doğrudan baskı',regroup:'Saf yenileme / taktik değişimi'
            }[op.stage]||op.stage)+(op.reserveReleased?' • ihtiyat devrede':' • ihtiyat bekliyor');
            const detailedStatus=own.alive+'/'+own.total+' asker • '+own.formation+' • '+own.order+
                (own.fireMode?' • '+own.fireMode:'')+
                ' • SENİN ETKİSİZ: '+score.playerKills+
                ' • MAVİ: '+opText(blueOp)+' / KIRMIZI: '+opText(redOp)+
                ' • Savunma: '+(score.teamPlans.blue.defense?.phase==='under-attack'?'Atıcılar tehlikede':'Ortak ateş hattı')+
                ' • G5 koruma: '+['blue','red'].map(team=>{
                    const d=score.teamPlans[team].defense;
                    if(!d)return (team==='blue'?'Mavi':'Kırmızı')+' yok';
                    return (team==='blue'?'Mavi':'Kırmızı')+
                        (d.escortId!=null?' geri çekilme eskortu':' ateş hattı')+
                        (d.secondThreatId!=null?' / iki kanat tehdidi':'');
                }).join(' • ')+
                ' • Hareketli savunma: '+['blue','red'].map(team=>{
                    const d=score.teamPlans[team].defense;
                    if(!d)return (team==='blue'?'Mavi':'Kırmızı')+' hat yok';
                    const shift=d.flankShift||0;
                    return (team==='blue'?'Mavi':'Kırmızı')+' '+
                     (Math.abs(shift)<3?'merkez korunuyor':shift>0?'sağ kanada kayıyor':'sol kanada kayıyor')+
                     ' / tehdit '+(d.flankThreats||0);
                }).join(' • ')+
                ' • Kademeli çekilme: '+['blue','red'].map(team=>{
                    const w=score.teamPlans[team].withdrawal;
                    if(!w)return (team==='blue'?'Mavi':'Kırmızı')+' normal hat';
                    const phase={withdraw:'Çekilme',cover:'Artçı koruması',reform:'Saf yenileme'};
                    return (team==='blue'?'Mavi':'Kırmızı')+' '+(phase[w.stage]||w.stage)+
                        ' / '+(w.shooterIds?.length||1)+' atıcı bölük'+' / görev değişimi '+(w.guardRotations||0)+' / hedefe '+Math.round(w.distanceToRally||0)+' birim';
                }).join(' • ')+
                ' • Mavi komuta: '+(score.teamPlans.blue.intelligence?.reason||'Gözlemde')+
                ' • Kırmızı komuta: '+(score.teamPlans.red.intelligence?.reason||'Gözlemde')+
                ' • Hücum sonucu: '+['blue','red'].map(team=>{
                    const h=score.teamPlans[team].assaultHistory;
                    const last=h?.[h.length-1];
                    return (team==='blue'?'Mavi':'Kırmızı')+' '+(!last?'henüz yok':
                        ({successful:'başarılı',failed:'başarısız',contested:'çekişmeli'}[last.outcome]||last.outcome));
                }).join(' / ')+
                ' • Geri dönen destek: '+score.squads.filter(s=>s.aidReturnPost&&!s.playerControlled).length+
                ' • Görev değişimi: '+['blue','red'].map(team=>score.teamPlans[team].reassignmentHistory.length).join('/')+
                ' • Karşı hücum: '+['blue','red'].map(team=>{
                    const h=score.teamPlans[team].counterHistory;const last=h?.[h.length-1];
                    return (team==='blue'?'Mavi':'Kırmızı')+' '+(!last?'yok':
                      ({successful:'başarılı',failed:'başarısız',contested:'çekişmeli'}[last.outcome]||last.outcome));
                }).join(' / ')+
                ' • Haberleşme: '+['blue','red'].map(team=>{
                    const c=score.teamPlans[team].communications;
                    return (team==='blue'?'Mavi':'Kırmızı')+' '+c.pending.length+' yolda / '+
                        c.delivered+' ulaştı / '+c.expired+' gecikti';
                }).join(' • ')+
                ' • Destek: '+['blue','red'].map(team=>{
                    const m=score.teamPlans[team].support;
                    if(!m)return (team==='blue'?'Mavi':'Kırmızı')+' sakin';
                    const status={requested:'mesaj yolda',accepted:'destek yolda',declined:'reddedildi',
                        fulfilled:'tamamlandı',expired:'süresi doldu'}[m.status]||m.status;
                    return (team==='blue'?'Mavi':'Kırmızı')+' '+status;
                }).join(' / ');
            setHudText(kissArmyDiagnostics,detailedStatus);
            kissArmyDiagnostics.hidden=!document.body.classList.contains('ktk-kiss-debug');
            }
            armyOrderButtons.forEach(b=>b.classList.toggle('selected',b.dataset.armyOrder===currentSquad().order));
            armyFormationButtons.forEach(b=>b.classList.toggle('selected',b.dataset.armyFormation===currentSquad().formation));
            armySpacingButtons.forEach(b=>b.classList.toggle('selected',Math.abs(Number(b.dataset.armySpacing)-own.spacingScale)<.02));
            const available=ArenaArmyBattle.personalCommandAvailable(meadowBattleState);
            const commandText=available?(orderNames[squad.order]||own.order)+' · '+ArenaArmyBattle.describeCommandStatus(squad):'Birlik kalmadı · Kişisel emirler kapalı';
            if(armyTacticalOpen){
                setHudText(document.getElementById('yt06-personal-scope'),available?
                    'Sınıfına bağlı bölük: '+own.name+' · Moral %'+own.morale+' · Birlik düzeni %'+own.cohesion:
                    'Bölüğün yok oldu. Bireysel savaş devam eder.'+(nativeSiegeMode?' Kalan kuşatma görevleri ayrıca kullanılabilir.':' Komuta başka bir bölüğe geçmez.'));
                for(const b of [...armyOrderButtons,...armyFormationButtons,...armySpacingButtons,...mapActionButtons,
                    ...document.querySelectorAll('[data-army-depth],#army-frontage-minus,#army-frontage-plus,#army-map-clear-waypoints,#army-map-clear-facing')]){
                    const disabled=!available&&b.dataset.armyOrder!=='position';
                    if(b.disabled!==disabled)b.disabled=disabled;
                }
            }
            setHudText(armyMapProgress,commandText);
            document.getElementById('army-frontage-value').textContent=own.frontage||'Oto';
            document.querySelectorAll('[data-army-depth]').forEach(btn=>btn.classList.toggle('selected',Math.abs(Number(btn.dataset.armyDepth)-own.depthScale)<.02));
            if(armyTacticalOpen&&kissArmyView==='map'){
                const target=own.targetSquadId!=null?score.squads[own.targetSquadId]:null;
                setHudText(document.getElementById('yt06-map-progress'),commandText+
                    (available&&squad.order==='position'?' · Hedef: '+Math.round(own.targetX)+', '+Math.round(own.targetZ):'')+
                    (available&&target?' · Düşman: '+target.name+(target.alive?'':' (yok edildi)'):'')+
                    (available&&own.waypoints?.length?' · Bekleyen nokta: '+own.waypoints.length:'')+
                    (available&&own.lockedFacing!=null?' · Yön kilitli':'')+
                    (available&&own.transitMode?' · Geçit: sütun düzeni':''));
            }
            if(armyTacticalOpen&&kissArmyView==='map')drawArmyTacticalMap();
            document.getElementById('kiss-army-fire-group').hidden=own.type!=='musket'&&own.type!=='bow';
            armyFireButtons.forEach(b=>{
                b.classList.toggle('selected',b.dataset.armyFire===currentSquad().fireMode);
                b.disabled=!own.alive||(own.type!=='musket'&&own.type!=='bow');
            });
            if(!showIntel)return;
            armyBattleHudRows.replaceChildren();
            for(const squad of score.squads){
                const line=document.createElement('div');
                line.style.color=squad.team==='blue'?'#93c5fd':'#fda4af';
                const raw=meadowBattleState.squads[squad.id];
                const scope=ArenaArmyBattle.commandScope(meadowBattleState,raw);
                const prefix=scope==='personal'?'★ ':scope==='siege'?'Kuşatma görevi · ':'';
                line.textContent=!document.body.classList.contains('ktk-kiss-debug')?prefix+squad.name+' — '+squad.alive+'/'+squad.total+' asker'+(squad.alive?' · '+(orderNames[raw.order]||squad.order)+' · '+(formationNames[raw.formation]||squad.formation)+' · Moral %'+squad.morale+' · Düzen %'+squad.cohesion:' · Birlik yok oldu'):prefix+squad.name+' — '+squad.alive+'/'+squad.total+
                    ' • '+squad.order+' • '+squad.formation+
                    (squad.playerControlled?'':' • DİZİLİŞ: '+squad.combatPostureName)+
                    (squad.playerControlled?'':' • '+squad.tacticalReason+
                    (squad.defenseRole?' • GÖREV: '+({screen:'Koruma hattı',intercept:'Karşı hücum',
                    'fire-base':'Savunma ateşi'}[squad.defenseRole]||squad.defenseRole):'')+
                    ' • '+squad.personality+' • moral '+squad.morale+'% • düzen '+squad.cohesion+'%'+
                    ' • savunma '+(squad.behaviors?.guard||0)+
                    ' / kaçınma '+(squad.behaviors?.evade||0)+
                    ' / safa dönüş '+(squad.behaviors?.return||0)+
                    ' / dost desteği '+(squad.behaviors?.assist||0));
                armyBattleHudRows.appendChild(line);
            }
        }

