        // ============================================================================
        // FREE-FOR-ALL ARENA AI: six independent fighters + the player.
        // This module deliberately keeps the original model, rendering and player combat.
        // ============================================================================
        const arenaSightRay = new THREE.Raycaster();
        const arenaAimTmp = new THREE.Vector3();
        const arenaAimOrigin = new THREE.Vector3();
        // FIT03c: synchronous sight queries reuse scratch storage. Raycaster
        // appends to its optional target array, so clear it before AND after.
        const arenaSightHits = [];
        function arenaSightBlocked() {
            arenaSightHits.length=0;
            arenaSightRay.intersectObjects(worldMeshes,false,arenaSightHits);
            const blocked=arenaSightHits.length>0;
            arenaSightHits.length=0;
            return blocked;
        }

        function arenaActorPosition(type, id) {
            if (type === 'player') return isGameActive ? player.pos : null;
            const foe = bots[id];
            return foe && !foe.dead ? foe.mesh.position : null;
        }

        function arenaTargetDistance(bot, type, id, pos = arenaActorPosition(type, id)) {
            if (!pos) return Infinity;
            const dx = pos.x - bot.mesh.position.x;
            const dz = pos.z - bot.mesh.position.z;
            const dy = pos.y - bot.mesh.position.y;
            // Height adds a targeting penalty; use the ramp network when it connects.
            return Math.hypot(dx, dz, dy * 1.2);
        }

        function arenaTargetCounts(excludeId) {
            const byBot = new Map();
            let playerCount = 0;
            for (const other of bots) {
                if (other.id === excludeId || other.dead) continue;
                if (other.arenaTargetType === 'player') playerCount++;
                else if (other.arenaTargetType === 'bot') {
                    const id = other.arenaTargetId;
                    byBot.set(id, (byBot.get(id) || 0) + 1);
                }
            }
            return { byBot, playerCount };
        }

        function setArenaTarget(bot, type, id) {
            const changed=bot.arenaTargetType!==type||
                (type==='bot'&&bot.arenaTargetId!==id);
            bot.arenaTargetType=type;
            bot.arenaTargetId=type==='bot'?id:null;
            if(changed){
                bot.arenaLockTime=arenaClock+2.1+bot.id*.23;
                bot.tacticRefresh=0;
                bot.navRefresh=0;
            }
        }

        function chooseArenaTarget(bot) {
            if(bot.dead||!isGameActive)return null;
            const maxDetection=arenaMap==='meadow'?420:bot.range>8?48:38;
            const keyFor=(type,id)=>type==='player'?'player:player':'bot:'+id;
            const current=arenaActorPosition(bot.arenaTargetType,bot.arenaTargetId);
            const currentDistance=arenaTargetDistance(bot,bot.arenaTargetType,bot.arenaTargetId,current);
            const currentKey=current?keyFor(bot.arenaTargetType,bot.arenaTargetId):null;
            const currentValid=!!(current&&currentDistance<maxDetection+5&&
                arenaCanTarget(bot,bot.arenaTargetType,bot.arenaTargetId)&&
                ArenaBotRecovery.allows(bot.navRecovery,currentKey));
            // A successful parry opens a short counterattack opportunity.  Still
            // requires a living HOSTILE, nav-reachable enemy and normal weapon cadence.
            const counterId=ArenaBotDuel.counterTarget(bot.duel,arenaClock,id=>{
                const foe=bots[id];
                return !!(foe&&!foe.dead&&arenaCanTarget(bot,'bot',id)&&
                    arenaTargetDistance(bot,'bot',id)<maxDetection&&
                    ArenaBotRecovery.allows(bot.navRecovery,'bot:'+id));
            });
            if(counterId!==null){
                setArenaTarget(bot,'bot',counterId);
                return {type:'bot',id:counterId,position:bots[counterId].mesh.position};
            }
            // Cache perception for ~0.5s, but still check deaths/target validity every frame.
            if(currentValid&&arenaClock<bot.brainTargetRefresh)
                return {type:bot.arenaTargetType,id:bot.arenaTargetId,position:current};
            if(!currentValid&&arenaClock<bot.brainTargetRefresh)
                bot.brainTargetRefresh=0;
            bot.brainTargetRefresh=arenaClock+.43+bot.id*.047;
            const aggroKey=bot.arenaAggroType&&arenaClock<bot.arenaAggroUntil?
                keyFor(bot.arenaAggroType,bot.arenaAggroId):null;
            const candidates=[];
            const targetCounts=arenaTargetCounts(bot.id);
            for(const other of bots){
                if(other===bot||other.dead||!arenaCanTarget(bot,'bot',other.id))continue;
                if(!ArenaBotRecovery.allows(bot.navRecovery,'bot:'+other.id))continue;
                const dist=arenaTargetDistance(bot,'bot',other.id,other.mesh.position);
                if(dist>=maxDetection)continue;
                candidates.push({type:'bot',id:other.id,role:other.role,
                    position:other.mesh.position,
                    distance:dist,attackers:targetCounts.byBot.get(other.id)||0,
                    hpFraction:other.hp/other.maxHp,range:bot.range,
                    visible:arenaLineOfSight(bot,other.mesh.position,false)});
            }
            const playerDistance=arenaTargetDistance(bot,'player',null);
            const retaliating=aggroKey==='player:player';
            // Allow one normal player pursuer; direct retaliation is the exception.
            if(playerDistance<Math.min(maxDetection,arenaMap==='meadow'?120:26)&&
                arenaCanTarget(bot,'player',null)&&
                ArenaBotRecovery.allows(bot.navRecovery,'player:player')&&
                (retaliating||currentKey==='player:player'||
                 targetCounts.playerCount===0)){
                candidates.push({type:'player',id:null,
                    role:['knight','pikeman','archer','musket'][player.classIdx]||'knight',
                    position:player.pos,
                    distance:playerDistance,attackers:targetCounts.playerCount,
                    hpFraction:Math.max(0,player.hp)/Math.max(1,player.maxHp),
                    range:bot.range,visible:arenaLineOfSight(bot,player.pos,true)});
            }
            const pick=ArenaBotBrain.selectTarget({role:bot.role,candidates,
                oldKey:currentKey,aggroKey,lockActive:arenaClock<bot.arenaLockTime});
            if(!pick){
                bot.arenaTargetType=null;
                bot.arenaTargetId=null;
                bot.arenaLockTime=0;
                return null;
            }
            setArenaTarget(bot,pick.type,pick.id);
            return {type:pick.type,id:pick.id,position:pick.position};
        }

        function markArenaAggro(victim, type, attackerId) {
            victim.arenaAggroType = type;
            victim.arenaAggroId = type === 'bot' ? attackerId : null;
            victim.arenaAggroUntil = arenaClock + 3.7;
            victim.arenaLockTime = 0;
            victim.brainTargetRefresh = 0;
        }

        // Combat foundation: prevent strikes and hitscan shots from hitting through stone/props.
        // Only static world colliders participate; characters are checked separately.
        function arenaWorldBlockBetween(from, to) {
            const displacement = arenaAimTmp.copy(to).sub(from);
            const distance = displacement.length();
            if (distance <= 0.15) return false;
            arenaSightRay.set(from, displacement.multiplyScalar(1 / distance));
            arenaSightRay.near = 0.05;
            arenaSightRay.far = distance - 0.10;
            return arenaSightBlocked();
        }

        function arenaLineOfSight(bot, targetPos, targetIsPlayer) {
            return arenaCanSeeFrom(bot.mesh.position, targetPos, targetIsPlayer);
        }

        // Tactical vantage checks use the same world occlusion as real shots.
        function arenaCanSeeFrom(point, targetPos, targetIsPlayer) {
            const origin = arenaAimOrigin.set(point.x,point.y+1.8,point.z);
            const end = arenaAimTmp.copy(targetPos);
            end.y += targetIsPlayer ? 1.0 : 1.65;
            const direction = end.sub(origin), distance = direction.length();
            if (distance < 0.01) return true;
            arenaSightRay.set(origin, direction.multiplyScalar(1 / distance));
            arenaSightRay.near = 0.12;
            arenaSightRay.far = Math.max(0.12, distance - 0.55);
            return !arenaSightBlocked();
        }
        function arenaShotTracer(start, end, isArrow) {
            const path = end.clone().sub(start);
            const length = path.length();
            if (length < 0.1 || !admitParticle(true)) return;
            const geometry = new THREE.CylinderGeometry(isArrow ? 0.015 : 0.027, isArrow ? 0.015 : 0.027, length, 5);
            const material = new THREE.MeshBasicMaterial({ color: isArrow ? 0xfde68a : 0xffc879,
                transparent: true, opacity: isArrow ? 0.85 : 0.94, depthWrite: false });
            const beam = new THREE.Mesh(geometry, material);
            beam.position.copy(start).addScaledVector(path, 0.5);
            beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), path.normalize());
            scene.add(beam);
            const lifetime = isArrow ? 0.16 : 0.085;
            particles.push({ mesh: beam, vel: new THREE.Vector3(), life: lifetime,
                maxLife: lifetime });
        }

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
