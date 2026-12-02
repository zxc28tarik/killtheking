        function arenaFriendlyShotBlock(bot,origin,impact) {
            if (arenaMode !== 'tdm' || !impact) return false;
            const shooterTeam = botTeam(bot);
            for (const ally of bots) {
                if (ally === bot || ally.dead || botTeam(ally) !== shooterTeam) continue;
                const first = ArenaCombatHit3D.resolveBot(THREE,origin,impact.point,ally.mesh);
                if (first && first.distance < impact.distance - 0.04) return true;
            }
            if (shooterTeam === ArenaTeams.PLAYER_TEAM) {
                const playerBlock = ArenaCombatHit3D.resolvePlayer(THREE,origin,impact.point,player);
                if (playerBlock && playerBlock.distance < impact.distance - 0.04)
                    return true;
            }
            return false;
        }

        function arenaBotAttack(bot, target) {
            if (!target || !isGameActive || bot.dead || bot.staggerTime > 0) return;
            if (!arenaCanTarget(bot,target.type,target.id)) return;
            const targetPos = arenaActorPosition(target.type, target.id);
            if (!targetPos) return;
            const isRanged = bot.role === 'archer' || bot.role === 'musket';
            // Melee combatants also require a clear path; walls block every weapon type.
            if (!arenaLineOfSight(bot, targetPos, target.type === 'player')) return;
            // The bot must actually face its opponent; its shot cannot land sideways.
            if (!ArenaBotOffense.facing(bot.role, bot.mesh.rotation.y, bot.mesh.position, targetPos)) {
                bot.attackTimer = Math.max(bot.attackTimer, 0.18);
                return;
            }
            const weapon = ArenaWeaponBalance.weaponForRole(bot.role);
            const cadence = isRanged
                ? ArenaWeaponBalance.SHOT_INTERVAL[weapon] : null;
            // Absolute shot time survives death/respawn and temporary target loss.
            if (isRanged && !ArenaWeaponBalance.ready(bot.lastRangedShotAt,arenaClock,weapon)) {
                bot.attackTimer = Math.max(bot.attackTimer,
                    cadence-(arenaClock-bot.lastRangedShotAt));
                return;
            }
            let origin, targetPoint, shotDir, hit3d = null;
            if (isRanged) {
                origin = bot.mesh.position.clone();
                origin.y += 1.8;
                const targetBase = target.type === 'player'
                    ? {x:player.pos.x,y:player.pos.y-player.currentHeight,z:player.pos.z}
                    : targetPos;
                const shot = ArenaWeaponBalance.aimedShot(
                    bot.role,origin,targetBase,Math.random(),Math.random(),
                    target.type === 'player' && player.isSliding ? 1.9 : 3);
                if (!shot.point) return;
                targetPoint = new THREE.Vector3(shot.point.x,shot.point.y,shot.point.z);
                hit3d = target.type === 'bot'
                    ? ArenaCombatHit3D.resolveBot(THREE, origin, targetPoint,
                        bots[target.id] && bots[target.id].mesh)
                    : ArenaCombatHit3D.resolvePlayer(THREE, origin, targetPoint, player);
                shotDir = targetPoint.clone().sub(origin).normalize();
            }
            // Archer reloads hands for 1s, then draws for 3s. The absolute
            // 4s shot timestamp still enforces at most 15 arrows/min.
            bot.attackTimer = bot.role === 'archer'
                ? ArenaWeaponBalance.BOW_RECOVERY_SECONDS
                : isRanged ? cadence
                : ArenaBotOffense.nextCooldown(bot.role, Math.random());
            bot.strikePoseTime = isRanged ? 0.17 : 0.25;
            if (isRanged) {
                bot.lastRangedShotAt = arenaClock;
                const visualEndpoint = hit3d ? hit3d.point : targetPoint;
                arenaShotTracer(origin, visualEndpoint, bot.role === 'archer');
                if (bot.role === 'musket') spawnSmokeCloud(origin, shotDir, 8, 1.0);
                // An actual triangle or 3D body-volume intersection is required.
                // Existing static-world collision remains authoritative.
                const hitConfirmed = !!(hit3d &&
                    !arenaWorldBlockBetween(origin,hit3d.point) &&
                    !arenaFriendlyShotBlock(bot,origin,hit3d));
                ArenaTelemetry.recordRangedShot(arenaTelemetry,bot.role,
                    hitConfirmed ? hit3d.zone : null);
                if (!hitConfirmed) return;
            }
            // Both AI and human participants use the same weapon+zone damage table.
            // Close-range strikes hit the body; ranged impacts derive from the actual aim.
            const zone = isRanged ? hit3d.zone : 'body';
            const impactDamage = ArenaWeaponBalance.damage(weapon, zone,
                bot.role === 'archer' ? 0.5 : 1);
            if (target.type === 'bot') {
                const enemy = bots[target.id];
                if (enemy && !enemy.dead) damageBotFromBot(bot, enemy, impactDamage);
                return;
            }
            let incomingDmg = impactDamage;
            const defense = ArenaCombatDefense.assessShield({
                shielding: player.classIdx === 0 && player.isShielding,
                defender: player.pos, attacker: bot.mesh.position,
                yaw: player.yaw, parryTime: player.shieldParryTime,
                melee: !isRanged
            });
            if (defense.kind === 'parry') {
                // Parry interrupts the attacker; no kill, heal or credit.
                player.shieldParryTime = 0;
                player.parries++;
                bot.staggerTime = ArenaCombatDefense.STAGGER_DURATION;
                bot.meleeWindup = 0;
                bot.attackTimer = Math.max(bot.attackTimer, 0.8);
                bot.hitReactionTime = 0.24;
                bot.hitFlashTimer = 0.15;
                sfx.playMetalClang();
                addScorePopup('⚔️ KUSURSUZ SAVUŞTURMA!', 'text-amber-300');
                document.getElementById('hud-status-badge').textContent = '⚔️ PARRY BAŞARILI';
                updateHUD();
                return;
            }
            if (defense.kind === 'block') {
                incomingDmg = Math.round(incomingDmg * defense.multiplier);
                sfx.playMetalClang();
                addScorePopup('🛡️ ÖNDEN BLOK!', 'text-sky-300');
            } else {
                sfx.playPlayerHit();
                player.shakeIntensity = Math.max(player.shakeIntensity, 0.19);
                player.cameraImpactYaw += (Math.random() - 0.5) * 0.045;
                const overlay = document.getElementById('damage-overlay');
                overlay.style.opacity = '1';
                clearTimeout(damageOverlayTimeout);
                damageOverlayTimeout = setTimeout(() => { overlay.style.opacity = '0'; damageOverlayTimeout=null; }, 180);
            }
            player.hp -= incomingDmg;
            if (player.hp <= 0) {
                player.deaths++;
                bot.arenaKills++;
                ArenaTelemetry.recordKill(arenaTelemetry, 'bot:' + bot.id, 'player', {
                    weapon:bot.weapon,
                    second:arenaMatch.durationSeconds - arenaMatch.remaining
                });
                player.streak = 0;
                addKillFeed(bot.name, bot.weapon, 'Sen_1600', false);
                addScorePopup('YENİDEN DOĞDUN!', 'text-rose-400');
                const sp = chooseArenaRespawn(arenaSpawnPool(false), null, false);
                respawnPlayerAt(sp);
                // The killer returns to fighting the whole arena, not camping the respawn.
                bot.arenaTargetType = null;
                bot.arenaTargetId = null;
                bot.arenaLockTime = 0;
                bot.brainTargetRefresh = 0;
                bot.arenaAggroType = null;
                bot.arenaAggroUntil = 0;
            }
            updateHUD();
        }

        // BUG11: the camera controls aim, never the physical attack origin.
