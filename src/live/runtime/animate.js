        function animate() {
            requestAnimationFrame(animate);
            const now = performance.now();
            const rawDt = (now - lastTime) / 1000;
            lastTime = now;
            // BUG09/10: bounded cleanup and frozen-frame rendering.
            if(damageNumberActive.length)expireDamageNumbers(now);
            const playing=isGameActive&&arenaMatch.phase==='playing';
            const hidden=false;
            if(!shouldRenderScene(idleSceneState,playing,hidden))return;
            if(playing){
                KTKRoundPerformance.record(performanceSamples,rawDt);
                fpsFrames++;fpsTimer+=Math.max(0,rawDt);
                if(fpsTimer>=.5){
                    document.getElementById('hud-fps').textContent=Math.round(fpsFrames/fpsTimer);
                    fpsFrames=0;fpsTimer=0;
                }
                runActiveFrame(rawDt,arenaMatch.remaining,
                    ()=>isGameActive&&arenaMatch.phase==='playing',
                    (sim,clock,wall)=>{
                        // Intentional hit-stop stays separate; unprocessed frame stalls never consume match time.
                        const hold=Math.min(Math.max(0,impactHoldSeconds),sim);
                        impactHoldSeconds=Math.max(0,impactHoldSeconds-clock);
                        KTKRoundPerformance.step(performanceSamples,wall,sim,sim-hold*.84);
                        updateGame(sim-hold*.84,clock);
                    });
                frameUiQueue.flush(renderSpeedLines,renderTeamHUD,renderLiveScoreboard,renderRadar);
            }
            inactiveMapMatrixGate.begin();
            try{
                updateActiveMeadowGrass();
                renderActiveMap();
                if(playing&&performanceSamples.firstFrameMs===null)
                    performanceSamples.firstFrameMs=performance.now()-performanceSamples.firstFrameStarted;
            }finally{inactiveMapMatrixGate.end();}
            acknowledgeSceneRender(idleSceneState);
        }

        // Perf report is computed only when inspected; no network logging.
        window.krunkerPerformanceReport = () =>
            ({...KTKRoundPerformance.snapshot(performanceSamples,renderer),
                currentRender:{quality:gameSettings.quality,pixelRatio:renderer.getPixelRatio(),
                    width:canvas.width,height:canvas.height,shadows:renderer.shadowMap.enabled}});
        // Read-only runtime snapshot for arena QA; no controls or game state changes.
        window.krunkerArenaStatus = () => ({
            mode: arenaMode,
            map: arenaMap,
            meadowBattleMode,
            meadowBattle: meadowBattleState ? ArenaArmyBattle.snapshot(meadowBattleState) : null,
            teamScores: ArenaTeams.scores(arenaMode,player,bots),
            matchPhase: arenaMatch.phase,
            matchRemaining: arenaMatch.remaining,
            matchDurationSeconds: arenaMatch.durationSeconds,
            liveScoreboardVisible: !liveScoreboardOverlay.classList.contains('hidden'),
            telemetry: ArenaTelemetry.snapshot(arenaTelemetry),
            matchResults: arenaMatch.result,
            matchStandings: ArenaMatch.leaderboard(player, bots),
            playerClassIdx: player.classIdx,
            playerClassName: CLASSES[player.classIdx].name,
            botCount: bots.length,
            bots: bots.map(b => ({ name: b.name, role: b.role, team: botTeam(b),
                weapon: b.weapon, hp: b.hp, dead: b.dead,
                remainingWaypoints: b.navPath.length, navigationStuckTime: b.navStuck,
                tacticalMode: b.tacticMode, meleeWindup: b.meleeWindup,
                guarding: b.guardTime > 0, guardParryTime: b.guardParryTime,
                walkBlend: b.motionState.weight, strikePoseTime: b.strikePoseTime,
                target: b.arenaTargetType === 'bot' && bots[b.arenaTargetId]
                    ? bots[b.arenaTargetId].name : b.arenaTargetType,
                arenaKills: b.arenaKills, arenaDeaths: b.arenaDeaths })),
            playerKills: player.kills,
            playerParries: player.parries,
            playerDeaths: player.deaths,
            playerTPSWalkBlend: player.tpsMotionState.weight,
            weaponSwingActive: !!activeWeaponSwing,
            lastWeaponSwingRaycasts,
            // Only sampled when inspected; doesn't add work to the game loop.
            visualWeaponTip: (player.classIdx < 2 && visualWeaponTipMarkers[player.classIdx])
                ? (() => {
                    const marker = visualWeaponTipMarkers[player.classIdx];
                    const world = marker.getWorldPosition(new THREE.Vector3());
                    const local = camera.worldToLocal(world);
                    return {x:local.x,y:local.y,z:local.z};
                })() : null
        });
        // Read-only A2 combat balance QA: computed only on explicit developer inspection.
        window.krunkerArenaBalanceReport = () => ArenaQAReport.summarize(window.krunkerArenaStatus());

        window.onload = function() {
            animate();
        };
    
