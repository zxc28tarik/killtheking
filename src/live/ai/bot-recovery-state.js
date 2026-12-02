        function resetBotNavigation(bot) {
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
        }

        function resetBotCombatRecovery(bot) {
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
        }

        function clearBotAggro(bot) {
            bot.arenaAggroType = null;
            bot.arenaAggroId = null;
            bot.arenaAggroUntil = 0;
        }

