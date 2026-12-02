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
        }

