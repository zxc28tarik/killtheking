        // BUG19: logical and visible state share a single restore path.
        function restoreBarrel(barrel,visible) {
            barrel.active=true;
            barrel.hp=40;
            barrel.respawnTimer=0;
            barrel.group.visible=visible;
            barrel.label.style.display='none';
        }
        function syncBarrelVisibility(castle,meadow,map) {
            for(const [name,data] of [['castle',castle],['meadow',meadow]])
                for(const barrel of data.barrels){
                    barrel.group.visible=name===map&&barrel.active;
                    barrel.label.style.display='none';
                }
        }
        function resetRoundBarrels(castle,meadow,map) {
            for(const [name,data] of [['castle',castle],['meadow',meadow]])
                for(const barrel of data.barrels)restoreBarrel(barrel,name===map);
        }
        // BUG27/28: the same blast falloff and physical cover apply in every mode.
        function barrelBlastDamage(center,target,blocked){
            const dist=Math.hypot(target.x-center.x,target.y-center.y,target.z-center.z);
            if(dist>=11.5||blocked(center,target))return 0;
            return Math.round(160*(1-dist/12.5));
        }
        function triggerBarrelExplosion(barrel) {
            if (!barrel.active) return;
            barrel.active = false;
            barrel.group.visible = false;
            barrel.label.style.display = 'none';
            barrel.respawnTimer = 15.0; // Respawns after 15s

            sfx.playExplosion();
            player.shakeIntensity = Math.max(player.shakeIntensity, 0.55);

            const center = barrel.pos.clone().add(new THREE.Vector3(0, 1.2, 0));

            // Fiery explosion cubes + dark smoke cloud
            for (let i = 0; i < 36; i++) {
                const cols = [0xff4500, 0xf59e0b, 0xef4444, 0x374151];
                const size = 0.35 + Math.random() * 0.65;
                if(!admitParticle(i<8))continue;
                const p = acquireEffectCube('basic', cols[i % cols.length], 0.9, size);
                p.position.copy(center);
                particles.push({
                    mesh: p,
                    vel: new THREE.Vector3(
                        (Math.random() - 0.5) * 18,
                        3 + Math.random() * 12,
                        (Math.random() - 0.5) * 18
                    ),
                    life: 0.7 + Math.random() * 0.8,
                    maxLife: 1.5,
                    grow: true, baseSize: size,
                    gravity: i > 18
                });
            }

            // Use the actual active mode's actors, never the hidden legacy bots.
            let killedByBarrel = 0;
            if(meadowBattleMode&&meadowBattleState){
                for(const soldier of meadowBattleState.soldiers){
                    if(!soldier.alive||soldier.team===meadowBattleState.playerTeam)continue;
                    const point=new THREE.Vector3(soldier.x,(soldier.siegeY||0)+1.2,soldier.z);
                    const dmg=barrelBlastDamage(center,point,arenaWorldBlockBetween);
                    if(!dmg)continue;
                    const result=playerHitArmySoldier({targetId:soldier.id,soldier,point,zone:'body'},dmg,'Barut Fıçısı');
                    if(result?.killed)killedByBarrel++;
                }
            }else{
                for(const bot of bots){
                    if(bot.dead||!ArenaTeams.canDamage(arenaMode,ArenaTeams.PLAYER_TEAM,botTeam(bot)))continue;
                    const point=bot.mesh.position.clone().add(new THREE.Vector3(0,1.2,0));
                    const dmg=barrelBlastDamage(center,point,arenaWorldBlockBetween);
                    if(!dmg)continue;
                    damageBot(bot,dmg,false,'Barut Fıçısı','💥 ',point);
                    if(bot.hp<=0)killedByBarrel++;
                }
            }

            if (killedByBarrel > 0) {
                showMedal('💥 BARUT İMHA!', meadowBattleMode?'+100 KUŞATMA PATLAMASI':'BARUT FIÇISIYLA İMHA', 'bg-orange-600 border-amber-300');
            }
        }

