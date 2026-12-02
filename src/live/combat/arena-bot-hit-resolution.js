        function damageBotFromBot(attacker, victim, damage) {
            if (!attacker || attacker.dead || !victim || victim.dead || attacker.id === victim.id) return;
            if (!ArenaTeams.canDamage(arenaMode,botTeam(attacker),botTeam(victim))) return;
            // Knight defenders must raise their shield DURING an observed wind-up.
            // Never retroactively decide to parry when a hit is registered.
            if (victim.role === 'knight' && victim.guardTime > 0) {
                const defense = ArenaCombatDefense.assessShield({
                    shielding: true, defender: victim.mesh.position,
                    attacker: attacker.mesh.position, yaw: victim.guardFacingYaw,
                    parryTime: victim.guardParryTime,
                    melee: attacker.role === 'knight' || attacker.role === 'pikeman'
                });
                if (defense.kind === 'parry') {
                    attacker.staggerTime = ArenaCombatDefense.STAGGER_DURATION;
                    attacker.meleeWindup = 0;
                    victim.guardParryTime = 0;
                    victim.guardTime = 0;
                    ArenaBotDuel.registerParry(victim.duel,arenaClock,attacker.id);
                    markArenaAggro(victim,'bot',attacker.id);
                    victim.tacticRefresh = 0;
                    const spark = victim.mesh.position.clone().add(new THREE.Vector3(0, 1.8, 0));
                    spawnHitSparks(spark, false, 'Kalkan');
                    sfx.playMetalClang();
                    return;
                }
                if (defense.kind === 'block') {
                    damage = Math.round(damage * defense.multiplier);
                    sfx.playMetalClang();
                }
            }
            victim.hp = Math.max(0, victim.hp - damage);
            const lethal = victim.hp <= 0;
            const delta = victim.mesh.position.clone().sub(attacker.mesh.position);
            delta.y = 0;
            victim.hitFlashTimer = 0.17;
            victim.hitReactionTime = lethal ? 0.38 : 0.24;
            if (!lethal) {
                victim.underFireUntil = (typeof arenaClock === 'number' ? arenaClock : 0) + 2;
                victim.tacticRefresh = 0;
            }
            victim.hitLeanSign = delta.x < 0 ? -1 : 1;
            victim.mesh.scale.set(lethal ? 1.17 : 1.10, lethal ? 0.86 : 0.91, 1.08);
            if (delta.lengthSq() > 0.0001) {
                applyBotWorldKnockback(victim, delta, lethal ? 0.34 : 0.14);
            }
            const impactPoint = victim.mesh.position.clone().add(new THREE.Vector3(0, 1.7, 0));
            spawnHitSparks(impactPoint, false, attacker.weapon);
            // Bot-vs-bot blows must NEVER show a player hitmarker or heal/score the player.
            if (lethal) {
                attacker.arenaKills++;
                victim.arenaDeaths++;
                ArenaTelemetry.recordKill(arenaTelemetry, 'bot:' + attacker.id,
                    'bot:' + victim.id, {weapon:attacker.weapon,
                        second:arenaMatch.durationSeconds - arenaMatch.remaining});
                addKillFeed(attacker.name, attacker.weapon, victim.name, false);
                victim.dead = true;
                victim.hp = 0;
                victim.respawnTimer = 1.15;
                victim.fallDirection = victim.hitLeanSign;
                victim.label.style.display = 'none';
                victim.arenaTargetType = null;
                victim.arenaTargetId = null;
                victim.arenaAggroType = null;
                victim.arenaAggroUntil = 0;
            } else {
                markArenaAggro(victim, 'bot', attacker.id);
            }
        }

        // Friendly bodies intercept AI projectiles instead of becoming invisible
        // cover the shooter can fire through. The check uses real 3D ray impacts.
