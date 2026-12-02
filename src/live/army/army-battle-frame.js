        function updateArmyBattleFrame(dt) {
            // 6. Bot commanders and their units own the field battle simulation.
            if(meadowBattleMode&&meadowBattleState){
                // The selected squad receives the actual player's position each frame.
                ArenaArmyBattle.setPlayerPosition(meadowBattleState,player.pos.x,player.pos.z,
                    player.pos.y-player.currentHeight,player.currentHeight);
                ArenaArmyBattle.setPlayerHealth(meadowBattleState,player.hp);
                const siegePreviousPositions=nativeSiegeMode?
                    captureSiegePoses(meadowBattleState.soldiers):null;
                if(nativeSiegeMode){
                    nativeSiegeTowerProtectNativeActors();
                    nativeSiegeDefenderCounterfire();
                }
                ArenaArmyBattle.step(meadowBattleState,dt);
                stepFieldSecondaryWeapons(meadowBattleState);
                if(siegePreviousPositions)nativeSiegeConstrainOriginalG54(siegePreviousPositions);
                // Make actual soldier-vs-soldier casualties visible, without
                // spawning hundreds of DOM labels or 3D particle meshes/frame.
                const recentHits=ArenaArmyBattle.drainCombatEvents(meadowBattleState);
                sfx.playBattleContacts(recentHits,meadowBattleState,player.pos,player.yaw);
                let visibleHits=0;
                for(const h of recentHits){
                    if(h.source==='player'||visibleHits>=3)continue;
                    if(h.kind==='shield')continue;
                    if(Math.hypot(h.x-player.pos.x,h.z-player.pos.z)>85)continue;
                    spawnFloatingDamage(new THREE.Vector3(h.x,2.1,h.z),h.damage,
                        h.zone==='head',h.killed?'☠ ':'');
                    visibleHits++;
                }
                for(const hit of ArenaArmyBattle.drainPlayerHits(meadowBattleState)){
                    const attacker=meadowBattleState.soldiers[hit.attackerId];
                    const defense=ArenaCombatDefense.assessShield({
                        shielding:player.classIdx===0&&player.isShielding,
                        defender:player.pos,attacker:{x:attacker.x,z:attacker.z},
                        yaw:player.yaw,parryTime:player.shieldParryTime,
                        melee:hit.type==='sword'||hit.type==='pike'
                    });
                    if(defense.kind==='parry'){
                        player.shieldParryTime=0;player.parries++;
                        sfx.playMetalClang();
                        continue;
                    }
                    const amount=defense.kind==='block'?
                        Math.max(1,Math.round(hit.damage*defense.multiplier)):hit.damage;
                    player.hp=Math.max(0,player.hp-amount);
                    if(defense.kind==='block')sfx.playMetalClang();
                    else{sfx.playPlayerHit();player.shakeIntensity=Math.max(player.shakeIntensity,.2);}
                    if(player.hp<=0){
                        player.deaths++;player.streak=0;
                        addKillFeed('Kırmızı '+ArenaArmyBattle.TYPES[hit.type].name,
                            'Meydan Savaşı','Sen_1600',false);
                        addScorePopup('YENİDEN DOĞDUN!', 'text-rose-400');
                        const own=meadowBattleState.squads[meadowBattleState.playerSquadId];
                        respawnPlayerAt({x:own.x-16,y:0,z:own.z});
                        ArenaArmyBattle.setPlayerPosition(meadowBattleState,player.pos.x,player.pos.z,
                    player.pos.y-player.currentHeight,player.currentHeight);
                        ArenaArmyBattle.setPlayerHealth(meadowBattleState,player.hp);
                        // The drained batch was generated for the previous life.
                        // Do not transfer its remaining contacts to the new spawn.
                        updateHUD();
                        break;
                    }
                    updateHUD();
                }
                meadowBattleVisual.update(meadowBattleState,dt);
                syncArmyArrowDrawCount();
                if(nativeSiegeMode){
                    nativeSiegeUpdate(dt);
                    nativeSiegeTowerRenderSoldiers();
                }
                meadowBattleHudTimer-=dt;
                if(meadowBattleHudTimer<=0){
                    refreshMeadowArmyHud();
                    meadowBattleHudTimer=.35;
                }
            }
        }

