        // BUG17/18: reset the physical life independently of round-only weapon clocks.
        function resetPlayerLifeMotion() {
            player.vel.set(0,0,0);
            player.currentHeight=player.standHeight;
            player.onGround=false;
            player.isSliding=false;
            player.bhopChain=0;
            player.walkCycle=0;
            player.tpsMotionState=ArenaCharacterMotion.createState();
            activeWeaponSwing=null;
            lastWeaponSwingRaycasts=0;
            Object.assign(player,{attackAnimTime:0,isDrawingBow:false,bowCharge:0,bowDrawSeconds:0,
                isRMBDown:false,isShielding:false,shieldParryTime:0,lastFieldSwordAt:-Infinity,swayX:0,swayY:0,
                shakeIntensity:0,weaponKick:0,weaponTilt:0,cameraImpactPitch:0,cameraImpactYaw:0});
            impactHoldSeconds=0;
        }

        function resetPlayerCombatHud() {
            for(const id of ['bow-charge-ui'])document.getElementById(id).classList.add('hidden');
            for(const id of ['shield-overlay','ads-overlay','damage-overlay','hitmarker'])
                document.getElementById(id).style.opacity='0';
            document.getElementById('crosshair').style.transform='scale(1)';
            document.getElementById('hud-status-badge').textContent='HAZIR';
            document.getElementById('hud-slide-indicator').textContent='';
            document.getElementById('bow-charge-fill').style.width='0%';
            clearTimeout(damageOverlayTimeout);damageOverlayTimeout=null;
            clearTimeout(hitmarkerTimeout);hitmarkerTimeout=null;
            clearTimeout(impactTextTimeout);impactTextTimeout=null;
            impactTextEl.textContent='';
            impactVignetteEl.className='impact-vignette';
            muzzleLight.intensity=0;
        }

        function respawnPlayerAt(spawn) {
            resetPlayerLifeMotion();
            player.hp=player.maxHp;
            player.pos.set(spawn.x,spawn.y+player.currentHeight,spawn.z);
            resetPlayerCombatHud();
        }

        function resetPlayerRoundState() {
            clearTimeout(pendingMusketReload);pendingMusketReload=null;
            Object.assign(player,{kills:0,deaths:0,streak:0,parries:0,ammo:1,
                lastBowShotAt:-Infinity,lastMusketShotAt:-Infinity,isReloading:false,reloadTimer:0,
                lastReloadStep:1,attackCooldown:0,abilityCooldown:0,quickMeleeTime:0,
                shieldParryCooldown:0,comboStep:0});
            Object.keys(keys).forEach(key=>{keys[key]=false;});
            document.getElementById('reload-indicator').classList.add('hidden');
            document.getElementById('reload-bar-fill').style.width='0%';
            document.getElementById('reload-stage-text').textContent='1/3 BARUT DÖKÜLÜYOR...';
            for(const id of ['medal-container','score-popup-container'])document.getElementById(id).replaceChildren();
        }

        function resetFreeForAllRound() {
            const roundSetupStarted=performance.now();
            clearRoundTransients();
            resetRoundBarrels(castleMapData,meadowMapData,arenaMap);
            frameUiQueue.clear();
            renderSpeedLines(0);
            KTKNativeArmyMatchFinish.restoreHud(document);
            KTKBattlefieldVisualV19.setBattleUi(document,meadowBattleMode);
            hideLiveScoreboard();
            scoreboardRefreshSeconds = 0;
            ArenaTelemetry.reset(arenaTelemetry);
            telemetrySampleAccumulator = 0;
            resetPlayerRoundState();
            const safeSpawn = chooseArenaRespawn(arenaSpawnPool(false), null, false);
            respawnPlayerAt(safeSpawn);
            bots.forEach(bot => {
                const patrolPool=arenaSpawnPool(bot.preferWall);
                bot.targetPoint=patrolPool[(bot.id+2)%patrolPool.length].clone();
                bot.arenaKills = 0;
                bot.arenaDeaths = 0;
                bot.lastRangedShotAt = -Infinity;
                bot.hp = bot.maxHp;
                bot.dead = false;
                bot.respawnTimer = 0;
                bot.hasHelmet = true;
                bot.mesh._parts.helmetGroup.visible = true;
                bot.mesh.rotation.x = 0;
                bot.mesh.rotation.z = 0;
                bot.mesh.scale.set(1, 1, 1);
                bot.mesh.position.copy(chooseArenaRespawn(
                    arenaSpawnPool(bot.preferWall), bot, false));
                bot.navPath.length = 0;
                bot.navGoal = null;
                bot.navRefresh = 0;
                bot.navStuck = 0;
                ArenaBotRecovery.reset(bot.navRecovery);
                bot.navLastPosition.copy(bot.mesh.position);
                bot.tacticGoal = null;
                bot.tacticTargetKey = null;
                bot.tacticLastTarget = null;
                bot.tacticRefresh = 0;
                bot.tacticMode = 'patrol';
                bot.hitReactionTime = 0;
                bot.underFireUntil = 0;
                bot.staggerTime = 0;
                bot.meleeWindup = 0;
                bot.rangedWindup = 0;
                bot.windupTargetKey = null;
                bot.strikePoseTime = 0;
                bot.motionState = ArenaCharacterMotion.createState();
                bot.guardTime = 0;
                bot.guardParryTime = 0;
                bot.guardCooldown = 0;
                ArenaBotDuel.reset(bot.duel);
                bot.attackTimer = 0.8 + Math.random() * 0.8;
                bot.arenaTargetType = null;
                bot.arenaTargetId = null;
                bot.arenaLockTime = 0;
                bot.brainTargetRefresh = 0;
                bot.arenaAggroType = null;
                bot.arenaAggroId = null;
                bot.arenaAggroUntil = 0;
            });
            armyTacticalOpen=false;armyTacticalOverlay.classList.add('hidden');
            // F10 shows the new 624m siege field; Meadow stays at 240.
            armyMapZoom=nativeSiegeMode?312:240;
            if(meadowBattleMode){
                if(!meadowBattleVisual){
                    meadowBattleState=ArenaArmyBattle.create(1600,armyTypeByClass[player.classIdx]);
                    meadowBattleVisual=ArenaArmyRender.create(THREE,scene,meadowBattleState,
                        profile=>createBotMesh(profile.role==='knight'
                            ?{...profile,role:'pikeman',fieldSwordsman:true,fieldKit:true}
                            :{...profile,fieldKit:true}),ArenaCharacterMotion);
                    // OPT14: lossless indexed vertex buffers, shared by Meadow and Siege.
                    optimizeArmyVertexBuffers(THREE,meadowBattleVisual);
                }else meadowBattleState=ArenaArmyBattle.create(1600,armyTypeByClass[player.classIdx]);
                if(nativeSiegeMode){
                    nativeSiegeCastleGeometry(true);
                    nativeSiegeDeployOriginalG54(meadowBattleState);
                }
                ArenaArmyBattle.setWorldObstacles(meadowBattleState,
                    nativeSiegeMode?nativeSiegeNativeBoxes():meadowSpec.boxes);
                // The original G5.4 route authority must see ALL live AK26
                // stone before a defender captain plans a single move.
                nativeSiegeDoctrineV27=nativeSiegeMode?
                  KTKSiegeDefenderDoctrineV27.create(meadowBattleState,ArenaArmyBattle):null;
                nativeSiegeRouteWatchV28=nativeSiegeMode?
                  KTKSiegeRouteWatchV28.create(
                    meadowBattleState,ArenaArmyBattle,nativeSiegeDoctrineV27):null;
                meadowBattleVisual.group.visible=true;
                meadowBattleVisual.update(meadowBattleState);
                syncArmyArrowDrawCount();
                for(const bot of bots){
                    bot.dead=true;
                    bot.respawnTimer=Infinity;
                    bot.mesh.visible=false;
                    bot.label.style.display='none';
                }
                const own=meadowBattleState.squads[meadowBattleState.playerSquadId];
                player.pos.set(nativeSiegeMode?0:own.x-12,player.currentHeight,
                    nativeSiegeMode?-69:own.z);
                ArenaArmyBattle.setPlayerPosition(meadowBattleState,player.pos.x,player.pos.z,
                    player.pos.y-player.currentHeight,player.currentHeight);
                if(nativeSiegeMode){
                    nativeSiegeDeploymentEvidence=KTKSiegeExpansionV25.deployment(
                      meadowBattleState,player.pos);
                    if(nativeSiegeDeploymentEvidence.redInside!==70||
                       nativeSiegeDeploymentEvidence.blueOutside!==70||
                       !nativeSiegeDeploymentEvidence.playerOutside)
                      throw Error('AK25: real G5.4 70v70 must start on opposite castle sides');
                    // AK26: reject actual soldiers starting inside a wall.
                    // Read authentic post-deployment G5.4 positions only.
                    nativeSiegeDefenseSpawnIntrusions=meadowBattleState.soldiers.filter(u=>
                      nativeSiegeDefenseV26.wallBoxes.some(b=>
                        u.x>b.minX-.65&&u.x<b.maxX+.65&&
                        u.z>b.minZ-.65&&u.z<b.maxZ+.65)).length;
                    if(nativeSiegeDefenseSpawnIntrusions)
                      throw Error('AK26: genuine G5.4 soldiers spawned in defensive stone');
                }
                if(nativeSiegeMode)nativeSiegeResetEquipment();
                meadowArmySelectedOrder='hold';
                // Class remains the player's weapon class, but now also dictates troop ownership.
                player.yaw=nativeSiegeMode?Math.PI:-Math.PI/2; // Castle attackers look toward north (+z).

            } else {
                meadowBattleState=null;
                if(meadowBattleVisual)meadowBattleVisual.group.visible=false;
                for(const bot of bots){bot.mesh.visible=true;bot.dead=false;}
            }
            armyBattleHud.classList.toggle('hidden',!meadowBattleMode);
            nativeSiegePanel.classList.toggle('hidden',!nativeSiegeMode);
            KTKNativeSiegeHud.setMode(nativeSiegeMode);
            syncKissMeadowMode();
            meadowBattleHudTimer=0;
            document.getElementById('kill-feed').replaceChildren();
            document.getElementById('reload-indicator').classList.add('hidden');
            document.getElementById('bow-charge-ui').classList.add('hidden');
            document.getElementById('shield-overlay').style.opacity = '0';
            prepareArenaShadersForRound();
            ArenaMatch.begin(arenaMatch);
            lastTime=performance.now();fpsFrames=0;fpsTimer=0;
            KTKRoundPerformance.begin(performanceSamples,{map:nativeSiegeMode?'siege':meadowBattleMode?'meadow':arenaMap==='castle'?'arena':arenaMap,engineMap:arenaMap,mode:arenaMode,durationSeconds:arenaMatch.durationSeconds,setupMs:lastTime-roundSetupStarted,quality:gameSettings.quality,pixelRatio:renderer.getPixelRatio()});
            performanceSamples.firstFrameStarted=lastTime;
            matchTimeSeconds = arenaMatch.remaining;
            setHudText(document.getElementById('hud-timer'),ArenaMatch.clock(matchTimeSeconds));
            matchResultsOverlay.classList.add('hidden');
            lastTeamHud = '';
            renderTeamHUD();
            updateTeamAppearance();
            updateHUD();
        }

