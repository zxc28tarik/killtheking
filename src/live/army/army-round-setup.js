        function setupArmyRound() {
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
        }

