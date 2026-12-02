        function updateDeadArenaBot(bot,dt) {
                    // Brief readable collapse, then a clean respawn with restored pose.
                    bot.respawnTimer -= dt;
                    bot.label.style.display = 'none';
                    const fallen = THREE.MathUtils.clamp((1.15 - bot.respawnTimer) / 0.32, 0, 1);
                    bot.mesh.rotation.z = bot.fallDirection * fallen * 1.22;
                    bot.mesh.rotation.x = -fallen * 0.20;
                    bot.mesh.scale.set(1.07, 1 - fallen * 0.18, 1.03);
                    const deathPose = ArenaCharacterMotion.deathPose(fallen, bot.fallDirection);
                    const parts = bot.mesh._parts;
                    parts.leftLeg.rotation.x = deathPose.leftLeg;
                    parts.rightLeg.rotation.x = deathPose.rightLeg;
                    if (parts.leftArm) parts.leftArm.rotation.x = deathPose.leftArm;
                    if (parts.rightArm) parts.rightArm.rotation.x = deathPose.rightArm;
                    if (parts.torso) {
                        parts.torso.rotation.x = deathPose.torsoX;
                        parts.torso.rotation.z = deathPose.torsoZ;
                    }
                    if (parts.head) parts.head.rotation.x = deathPose.headX;
                    if (bot.respawnTimer <= 0) {
                        bot.dead = false;
                        bot.hp = bot.maxHp;
                        bot.hasHelmet = true;
                        bot.mesh._parts.helmetGroup.visible = true;
                        const spawns = arenaSpawnPool(bot.preferWall);
                        bot.mesh.position.copy(chooseArenaRespawn(spawns, bot, true));
                        resetBotNavigation(bot);
                        bot.mesh.rotation.x = 0;
                        bot.mesh.rotation.z = 0;
                        bot.mesh.scale.set(1, 1, 1);
                        resetBotCombatRecovery(bot);
                        clearBotAggro(bot);
                    }
        }

