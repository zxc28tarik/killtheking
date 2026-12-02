        function performQuickAbilityOrMelee() {
            if (!isGameActive) return;

            // Class 0 (Knight): Shield Bash Dash!
            if (player.classIdx === 0 && player.abilityCooldown <= 0) {
                player.abilityCooldown = 2.6;
                sfx.playMetalClang();
                sfx.playMeleeSwing(0.8);
                player.shakeIntensity = 0.25;
                const forward = new THREE.Vector3(0, 0, -1).applyAxisAngle(new THREE.Vector3(0, 1, 0), player.yaw);
                player.vel.x = forward.x * 28;
                player.vel.z = forward.z * 28;
                player.attackAnimTime = 0.82;
                registerWeaponSwing('spear');

                // Field-battle shield charge reaches the real squad soldiers.
                if(meadowBattleMode&&meadowBattleState){
                    for(const unit of meadowBattleState.soldiers){
                        if(!unit.alive||unit.team!=='red')continue;
                        const point=shieldBashPoint({x:unit.x,y:Number.isFinite(unit.siegeY)?unit.siegeY:0,z:unit.z},forward,.52);
                        if(!point)continue;
                        playerHitArmySoldier({targetId:unit.id,soldier:unit,zone:'body',point},
                            85,'Kalkan Çarpması');
                    }
                }
                // Knockback & damage nearby bots in front
                bots.forEach(bot => {
                    if (bot.dead) return;
                    if (shieldBashPoint(bot.mesh.position,forward,.5)) {
                        if(!ArenaTeams.canDamage(arenaMode,ArenaTeams.PLAYER_TEAM,botTeam(bot)))showFriendlyLaneBlocked();
                        else {
                        damageBot(bot, 85, false, 'Kalkan Çarpması', '🛡️ ');
                        applyBotWorldKnockback(bot, forward, 4.5);
                        }
                    }
                });
                updateHUD();
                return;
            }

            // Class 1 (Pikeman): Momentum Spear Charge Surge!
            if (player.classIdx === 1 && player.abilityCooldown <= 0) {
                player.abilityCooldown = 3.0;
                sfx.playMeleeSwing(1.3);
                const forward = new THREE.Vector3(0, 0, -1).applyAxisAngle(new THREE.Vector3(0, 1, 0), player.yaw);
                player.vel.x = forward.x * 30;
                player.vel.z = forward.z * 30;
                player.bhopChain = Math.min(6, player.bhopChain + 2);
                addScorePopup('⚡ KARGI HÜCUMU!', 'text-sky-300');
                performPrimaryAttack();
                updateHUD();
                return;
            }

            // Both army maps use a carried sword instead of the short dagger.
            if(meadowBattleMode&&player.classIdx>=2){performFieldSwordStrike();return;}
            // Arena-only bayonet / dagger strike (legacy arena rules unchanged).
            if (player.quickMeleeTime > 0) return;
            player.quickMeleeTime = 0.82;
            registerWeaponSwing('melee');
            sfx.playMeleeSwing(1.35);

            if(meadowBattleMode&&meadowBattleState){
                const armyContact=armyPlayerConeContact(5.2);
                if(armyContact)playerHitArmySoldier(armyContact,
                    ArenaWeaponBalance.damage('dagger','body'),'Süngü / Hançer');
                return;
            }
            const contact = arenaPlayerMeleeContact('dagger', 5.2);
            if (contact && contact.kind === 'barrel') {
                triggerBarrelExplosion(contact.barrel);
            } else if (contact && contact.kind === 'bot') {
                damageBot(contact.bot, ArenaWeaponBalance.damage('dagger','body'), false,
                    'Süngü / Hançer', '🗡️ ', contact.point);
            }
        }

