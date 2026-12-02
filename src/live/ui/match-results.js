        function showMatchResults() {
            const result = ArenaMatch.finish(arenaMatch, player, bots);
            // Tactical commands may keep the battle running without pointer lock.
            // Clear that interface before displaying results or starting a replay.
            if(armyTacticalOpen)finishArmyTacticalReturn();
            else clearPlayerCombatInput();
            kissArmyBlockedKeys.clear();
            isGameActive=false;
            activeWeaponSwing=null;
            if(meadowBattleMode&&meadowBattleState){
                const summary=ArenaArmyBattle.snapshot(meadowBattleState);
                KTKNativeArmyMatchFinish.decorate(arenaMatch,result,summary,nativeSiegeMode,
                  !!(nativeSiegeMode&&nativeSiegeEquipment?.win));
                if(nativeSiegeMode&&nativeSiegeEquipment)result.siegeDepth=siegeDepthSnapshot(meadowBattleState.soldiers,nativeSiegeEquipment,nativeSiegeGateOpen);
                setHudText(document.getElementById('yt08-result-reason'),ArenaMatch.describeOutcome(nativeSiegeMode?'siege':'meadow',arenaMode,result));
                const personal=summary.squads[summary.playerSquadId];
                setHudText(document.getElementById('yt08-result-contribution'),'Sen: '+summary.playerKills+' etkisiz · Kendi bölüğün: '+personal.alive+'/'+personal.total+' asker, '+personal.kills+' etkisiz');
                matchDurationLabel.textContent=ArenaMatch.clock(result.seconds);
                document.getElementById('match-results-mode-label').textContent=
                    (nativeSiegeMode?'KALE KUŞATMASI • 140 ASKER':
                     'MEYDAN SAVAŞI • 140 ASKER • '+(result.battleReason==='elimination'?'ORDUNUN TÜKENMESİ':'SÜRE SONU · KALAN ASKER SAYISI'));
                teamResults.classList.remove('hidden');
                teamResults.textContent='MAVİ '+summary.blue+' asker — '+summary.red+' asker KIRMIZI';
                matchWinnerTitle.textContent=nativeSiegeMode?
                    (nativeSiegeEquipment?.win?'🏆 MAVİ ORDU KALEYİ ELE GEÇİRDİ!':
                     summary.winner==='blue'?'🏆 MAVİ ORDU KALE SAVUNUCULARINI YENDİ!':
                     summary.winner==='red'?'🏰 KIRMIZI KALE SAVUNMASI KAZANDI!':
                     '🏰 KUŞATMA SÜRESİ DOLDU • KALE ELE GEÇİRİLEMEDİ'):
                    summary.winner==='blue'?'🏆 MAVİ ORDU KAZANDI!'
                    :summary.winner==='red'?'🏆 KIRMIZI ORDU KAZANDI!'
                    :summary.blue===summary.red?'⚔️ MEYDAN MUHAREBESİ BERABERE!'
                    :summary.blue>summary.red?'🏆 MAVİ ORDU ÜSTÜN!':'🏆 KIRMIZI ORDU ÜSTÜN!';
                matchResultsTable.replaceChildren();
                for(const unit of summary.squads){
                    const row=document.createElement('div');
                    row.className='p-2 rounded bg-slate-800/80 font-bold';
                    row.style.color=unit.team==='blue'?'#93c5fd':'#fda4af';
                    row.textContent=unit.name+' • '+unit.alive+'/'+unit.total+
                        ' asker • '+unit.kills+' etkisiz hâle getirilen düşman';
                    matchResultsTable.appendChild(row);
                }
                armyBattleHud.classList.add('hidden');
                matchResultsOverlay.classList.remove('hidden');
                KTKNativeArmyMatchFinish.showResults(document);
                if(document.pointerLockElement===canvas&&document.exitPointerLock)
                    document.exitPointerLock();
                return;
            }
            KTKNativeArmyMatchFinish.restoreHud(document);
            const teamResult = ArenaTeams.result(arenaMode,player,bots);
            if (teamResult) Object.assign(result,teamResult);
            setHudText(document.getElementById('yt08-result-reason'),ArenaMatch.describeOutcome('arena',arenaMode,result));
            const ownResult=result.standings.find(row=>row.isPlayer);
            setHudText(document.getElementById('yt08-result-contribution'),'Sen: '+ownResult.kills+' öldürme · '+ownResult.deaths+' ölüm · Sıra '+ownResult.rank);
            matchDurationLabel.textContent = ArenaMatch.clock(result.seconds);
            document.getElementById('match-results-mode-label').textContent =
                (arenaMode === 'tdm' ? 'TAKIM SAVAŞI • 4v3 • TAKIM ÖLDÜRME TOPLAMI' : 'SERBEST ARENA • ÖLDÜRME, EŞİTLİKTE AZ ÖLÜM')+
                (arenaMap==='meadow' ? ' • ÇİMENLİK MEYDAN' : ' • KALE');
            teamResults.classList.toggle('hidden',arenaMode !== 'tdm');
            if (teamResult) {
                teamResults.textContent = 'MAVİ '+teamResult.scores.blue+
                    ' — '+teamResult.scores.red+' KIRMIZI';
            }
            matchResultsTable.replaceChildren();
            matchWinnerTitle.textContent = arenaMode === 'tdm'
                ? (teamResult.winner === 'draw' ? '🤝 TAKIMLAR BERABERE!'
                    : teamResult.playerWon ? '🏆 MAVİ TAKIM KAZANDI!'
                    : '🏆 KIRMIZI TAKIM KAZANDI!')
                : result.playerWon ? '🏆 ARENAYI KAZANDIN!'
                : '🏆 KAZANAN: ' + result.winnerName;
            result.standings.forEach(entry => {
                const line = document.createElement('div');
                line.className = 'grid grid-cols-[2.5rem_1fr_3rem_3rem_3.5rem] items-center gap-2 rounded-lg px-3 py-2 border border-white/10 ' +
                    (entry.isPlayer ? 'bg-amber-500/20 text-amber-200' : 'bg-slate-800/80 text-slate-100');
                for (const value of [entry.rank, entry.name, entry.kills, entry.deaths, entry.kd.toFixed(2)]) {
                    const cell = document.createElement('span');
                    cell.className = 'text-sm sm:text-base font-bold krunker-text truncate';
                    const team = entry.isPlayer ? ArenaTeams.PLAYER_TEAM
                        : ArenaTeams.teamForBot(Number(entry.id.slice(4)));
                    cell.textContent = arenaMode === 'tdm' && value === entry.name
                        ? (team === 'blue' ? '🔵 ' : '🔴 ') + entry.name
                        : String(value);
                    line.appendChild(cell);
                }
                matchResultsTable.appendChild(line);
            });
            matchResultsOverlay.classList.remove('hidden');
            if (document.pointerLockElement === canvas && document.exitPointerLock)
                document.exitPointerLock();
        }

        // Apply saved engine settings without startup controls.
        mouseSensitivity=gameSettings.sensitivity;
        sfx.setVolume(gameSettings.volume);
        const targetRatio=ktkQualityPixelRatio(gameSettings.quality,window.devicePixelRatio);
        if(Math.abs(renderer.getPixelRatio()-targetRatio)>.001){
            renderer.setPixelRatio(targetRatio);
            invalidateIdleScene();
        }
