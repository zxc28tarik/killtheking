        function botTeam(bot) { return ArenaTeams.teamForBot(bot.id); }
        function arenaCanTarget(bot,type,id) {
            if (arenaMode !== 'tdm') return true;
            const targetTeam = type === 'player' ? ArenaTeams.PLAYER_TEAM
                : bots[id] ? ArenaTeams.teamForBot(bots[id].id) : null;
            return !!targetTeam && ArenaTeams.mayTarget(arenaMode,botTeam(bot),targetTeam);
        }
        // Use the known level-design spawn pool, but prefer locations away from living fighters.
        function chooseArenaRespawn(pool, excludedBot = null, includePlayer = true) {
            const team = excludedBot ? botTeam(excludedBot) : ArenaTeams.PLAYER_TEAM;
            const candidates = ArenaTeams.spawnCandidates(pool,arenaMode,team);
            // All living actors count for clearance: even a same-team ally
            // should not spawn directly on top of a teammate.
            const threats = bots.filter(other => other !== excludedBot && !other.dead)
                .map(other => other.mesh.position);
            if (includePlayer && isGameActive) threats.push(player.pos);
            const preferred = ArenaSpawnSafety.chooseSpawn(candidates, threats);
            // Use the nearest valid point so a new fighter cannot spawn in battlements.
            const cell = navigator.nearest(preferred);
            return cell ? new THREE.Vector3(cell.x, cell.y, cell.z) : preferred;
        }
