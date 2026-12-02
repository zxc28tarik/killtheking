        function resetArenaBotsForRound() {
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
                resetBotNavigation(bot);
                resetBotCombatRecovery(bot);
                bot.brainTargetRefresh = 0;
                clearBotAggro(bot);
            });
        }

