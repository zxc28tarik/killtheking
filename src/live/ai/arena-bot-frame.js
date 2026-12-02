        function updateArenaBotFrame(dt) {
            // 5. Existing six arena bots do not run during the 70-soldier battle.
            if(!meadowBattleMode)bots.forEach(bot => {
                if (bot.dead) {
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
                        bot.mesh.rotation.x = 0;
                        bot.mesh.rotation.z = 0;
                        bot.mesh.scale.set(1, 1, 1);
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
                        bot.arenaAggroType = null;
                        bot.arenaAggroId = null;
                        bot.arenaAggroUntil = 0;
                    }
                    return;
                }
                if (bot.staggerTime > 0) {
                    bot.staggerTime = Math.max(0, bot.staggerTime - dt);
                    bot.attackTimer = Math.max(bot.attackTimer, 0.2);
                    applyBotMotion(bot, dt);
                    return;
                }
                const distToPlayer = Math.hypot(
                    player.pos.x - bot.mesh.position.x,
                    player.pos.z - bot.mesh.position.z);
                // V5 duel anticipation: only READABLE windups aimed at this actor.
                // Delayed reactions leave ordinary attack opportunities intact.
                bot.guardCooldown = Math.max(0, bot.guardCooldown - dt);
                bot.guardTime = Math.max(0, bot.guardTime - dt);
                bot.guardParryTime = Math.max(0, bot.guardParryTime - dt);
                const threats=[];
                for(const foe of bots){
                    if(foe===bot||foe.dead||foe.meleeWindup<=0||
                       foe.arenaTargetType!=='bot'||foe.arenaTargetId!==bot.id||
                       !arenaCanTarget(bot,'bot',foe.id))continue;
                    const distance=Math.hypot(foe.mesh.position.x-bot.mesh.position.x,
                        foe.mesh.position.z-bot.mesh.position.z);
                    if(distance>=9)continue;
                    threats.push({key:'bot:'+foe.id,id:foe.id,role:foe.role,
                        distance,windup:foe.meleeWindup,hostile:true,aimingAtMe:true,
                        visible:arenaLineOfSight(foe,bot.mesh.position,false)});
                }
                if(arenaCanTarget(bot,'player',null)&&
                   ArenaBotOffense.playerMeleeThreat({
                     classIdx:player.classIdx,attackTime:player.attackAnimTime,
                     distance:distToPlayer,
                     visible:arenaLineOfSight(bot,player.pos,true)})){
                    threats.push({key:'player',id:-1,
                        role:player.classIdx===1?'pikeman':'knight',
                        distance:distToPlayer,windup:Math.min(.3,player.attackAnimTime),
                        hostile:true,visible:true,aimingAtMe:true});
                }
                const duelResponse=ArenaBotDuel.tick(bot.duel,{
                    now:arenaClock,id:bot.id,role:bot.role,
                    threats,guardCooldown:bot.guardCooldown});
                if(duelResponse.guard){
                    const source=duelResponse.threat.key==='player'
                        ?player.pos:bots[duelResponse.threat.id].mesh.position;
                    const dx=source.x-bot.mesh.position.x;
                    const dz=source.z-bot.mesh.position.z;
                    bot.guardFacingYaw=Math.atan2(-dx,-dz);
                    bot.guardTime=duelResponse.guardTime;
                    bot.guardParryTime=duelResponse.parryTime;
                    bot.guardCooldown=duelResponse.cooldown;
                    bot.guardAttempts++;
                }
                if(duelResponse.evade){
                    // Force immediate tactical replanning; A* and collision still
                    // decide whether an evasive step is actually possible.
                    bot.tacticRefresh=0;
                }
                let arenaTarget = chooseArenaTarget(bot);
                const targetPosition = arenaTarget ? arenaTarget.position : null;
                const arenaDist = arenaTarget
                    ? arenaTargetDistance(bot, arenaTarget.type, arenaTarget.id) : Infinity;

                let moveTarget = bot.targetPoint;
                if (targetPosition) {
                    moveTarget = targetPosition;
                } else if (bot.mesh.position.distanceTo(bot.targetPoint) < 3.5) {
                    const pool = arenaSpawnPool(bot.preferWall);
                    bot.targetPoint = pool[Math.floor(Math.random() * pool.length)].clone();
                    moveTarget = bot.targetPoint;
                }

                // Navigation 2.0: route around world colliders and refresh moving-target paths.
                const botGround = {
                    x: bot.mesh.position.x, z: bot.mesh.position.z,
                    y: navigator.heightAt(bot.mesh.position.x, bot.mesh.position.z)
                };
                const goal = {
                    x: moveTarget.x, z: moveTarget.z,
                    y: navigator.heightAt(moveTarget.x, moveTarget.z)
                };
                const hasClearShot = !!(targetPosition &&
                    arenaLineOfSight(bot, targetPosition, arenaTarget.type === 'player'));
                // Perceive nearby threats and allies without altering FFA fairness.
                let nearbyEnemies=0,nearbyAllies=0;
                let attackersFocusedOnMe=0,attackerWinding=0;
                for(const other of bots){
                    if(other===bot||other.dead)continue;
                    const gap=Math.hypot(other.mesh.position.x-botGround.x,
                        other.mesh.position.z-botGround.z);
                    const hostile=arenaCanTarget(bot,'bot',other.id);
                    if(hostile&&gap<32&&other.arenaTargetType==='bot'&&
                        other.arenaTargetId===bot.id){
                        attackersFocusedOnMe++;
                        if((other.meleeWindup>0||other.rangedWindup>0)&&
                            gap<(other.role==='musket'||other.role==='archer'?32:9))
                            attackerWinding=Math.max(attackerWinding,
                                other.meleeWindup,other.rangedWindup);
                    }
                    if(gap>13)continue;
                    if(hostile)nearbyEnemies++;
                    else nearbyAllies++;
                }
                const brainContext=ArenaBotBrain.tacticsContext({
                    role:bot.role,hp:bot.hp,maxHp:bot.maxHp,
                    underFire:arenaClock<bot.underFireUntil,
                    enemyDistance:arenaDist,nearbyEnemies,nearbyAllies,
                    attackReady:bot.attackTimer<=0&&bot.rangedWindup<=0&&
                        bot.meleeWindup<=0
                });
                const targetRole=arenaTarget ? arenaTarget.type==='player'
                    ? ['knight','pikeman','archer','musket'][player.classIdx]
                    : (bots[arenaTarget.id]&&bots[arenaTarget.id].role) : null;
                const judgement=ArenaBotBrain.engagement({
                    role:bot.role,opponentRole:targetRole,distance:arenaDist,
                    hp:bot.hp,maxHp:bot.maxHp,underFire:brainContext.underPressure,
                    attackReady:bot.attackTimer<=0&&bot.rangedWindup<=0,
                    enemyWindup:attackerWinding,nearbyEnemies,nearbyAllies,
                    focusedBy:attackersFocusedOnMe
                });
                let needsApproach = true;
                if (targetPosition) {
                    const key = arenaTarget.type + ':' + (arenaTarget.id == null ? 'player' : arenaTarget.id);
                    const moved = !bot.tacticLastTarget ||
                        Math.hypot(bot.tacticLastTarget.x - targetPosition.x,
                            bot.tacticLastTarget.z - targetPosition.z) > 5;
                    bot.tacticRefresh -= dt;
                    if (key !== bot.tacticTargetKey || moved || bot.tacticRefresh <= 0) {
                        const tactic = ArenaCombatTactics.plan({
                            role: bot.role, from: botGround, target: targetPosition,
                            range: bot.range, hasLineOfSight: hasClearShot,
                            underPressure: brainContext.underPressure,
                            lowHealth: brainContext.lowHealth,
                            outnumbered: brainContext.outnumbered,
                            seekCover: judgement.seekCover||brainContext.seekCover,
                            enemyRole:targetRole,avoidStrike:judgement.avoidStrike,
                            evade:arenaClock<bot.duel.dodgeUntil,
                            feint:arenaClock<bot.duel.feintUntil,
                            flank:judgement.flank,
                            attackReady: bot.attackTimer<=0,
                            navigator, seed: bot.id + Math.floor(arenaClock/6)%4,
                            canSeeFrom: (candidate, opponent) => arenaCanSeeFrom(
                                candidate, opponent, arenaTarget.type === 'player')
                        });
                        bot.tacticMode = tactic.mode;
                        bot.tacticGoal = tactic.goal;
                        bot.tacticTargetKey = key;
                        bot.tacticLastTarget = targetPosition.clone();
                        bot.tacticRefresh = 0.52 + bot.id * 0.055;
                        bot.navPath.length = 0;
                        bot.navRefresh = 0;
                    }
                    needsApproach = bot.tacticMode !== 'hold';
                    if (bot.tacticGoal) {
                        goal.x = bot.tacticGoal.x;
                        goal.z = bot.tacticGoal.z;
                        goal.y = bot.tacticGoal.y;
                    }
                } else {
                    bot.tacticMode = 'patrol';
                    bot.tacticGoal = null;
                    bot.tacticTargetKey = null;
                }
                const directRoute = navigator.clearSegment(botGround, goal);

                bot.navRefresh -= dt;
                if (!directRoute && needsApproach &&
                    (!bot.navGoal || bot.navRefresh <= 0 ||
                     Math.hypot(goal.x - bot.navGoal.x, goal.z - bot.navGoal.z) > 4)) {
                    bot.navPath = navigator.findPath(botGround, goal);
                    bot.navGoal = goal;
                    bot.navRefresh = 0.75 + bot.id * 0.13;
                }
                if (directRoute) {
                    bot.navPath.length = 0;
                    bot.navGoal = goal;
                }

                let steerTarget = null;
                if (directRoute) {
                    steerTarget = goal;
                } else if (bot.navPath.length) {
                    while (bot.navPath.length > 1 &&
                        Math.hypot(bot.navPath[0].x - botGround.x,
                            bot.navPath[0].z - botGround.z) < 1.3) bot.navPath.shift();
                    steerTarget = bot.navPath[0];
                }
                let animationTravel = 0;
                let recoveryAttempting = needsApproach && !steerTarget && !directRoute;
                if (needsApproach && steerTarget) {
                    const stepDir = new THREE.Vector3(
                        steerTarget.x - botGround.x, 0, steerTarget.z - botGround.z);
                    const remaining = stepDir.length();
                    if (remaining > 0.1) {
                        recoveryAttempting = true;
                        stepDir.normalize();
                        const separation=ArenaBotBrain.separate({
                            from:botGround,direction:{x:stepDir.x,z:stepDir.z},
                            selfId:bot.id,spacing:3.8,weight:0.65,
                            neighbors:ArenaBotBrain.separationNeighbors(bot,bots)
                        });
                        stepDir.set(separation.x,0,separation.z);
                        bot.mesh.rotation.y = ArenaCharacterMotion.turnToward(
                            bot.mesh.rotation.y, Math.atan2(stepDir.x, stepDir.z), dt);
                        const beforeX = bot.mesh.position.x, beforeZ = bot.mesh.position.z;
                        const newPos = navigator.safeAdvance(botGround, stepDir,
                            Math.min(bot.speed * dt, remaining));
                        bot.mesh.position.x = newPos.x;
                        bot.mesh.position.z = newPos.z;
                        const madeProgress = Math.hypot(newPos.x-beforeX,newPos.z-beforeZ);
                        if (madeProgress > 0.025) animationTravel = madeProgress;
                    }
                } else {
                    // Hold tactical facing but ease the walk animation to idle.
                    if (targetPosition) {
                        const dx = targetPosition.x - bot.mesh.position.x;
                        const dz = targetPosition.z - bot.mesh.position.z;
                        if (dx * dx + dz * dz > 0.04) {
                            bot.mesh.rotation.y = ArenaCharacterMotion.turnToward(
                                bot.mesh.rotation.y, Math.atan2(dx, dz), dt);
                        }
                    }
                }
                const recovery = ArenaBotRecovery.advance(bot.navRecovery, dt, {
                    attempting: recoveryAttempting, travel: animationTravel,
                    targetKey: arenaTarget ? arenaTarget.type + ':' +
                        (arenaTarget.type === 'player' ? 'player' : arenaTarget.id) : null
                });
                // This reports actual sustained obstruction rather than resetting after
                // every retry; movement still only uses navigator.safeAdvance.
                bot.navStuck = bot.navRecovery.blockedFor;
                if (recovery.replan) {
                    bot.navPath.length = 0;
                    bot.navGoal = null;
                    bot.navRefresh = 0;
                    bot.tacticRefresh = 0;
                }
                if (recovery.retarget) {
                    // Stop pursuing an opponent behind an inaccessible route, briefly
                    // omit that opponent from candidate selection, and repath normally.
                    bot.arenaTargetType = null;
                    bot.arenaTargetId = null;
                    bot.arenaLockTime = 0;
                    bot.brainTargetRefresh = 0;
                    bot.arenaAggroType = null;
                    bot.arenaAggroId = null;
                    bot.arenaAggroUntil = 0;
                    bot.tacticGoal = null;
                    bot.tacticTargetKey = null;
                    bot.meleeWindup = 0;
                    bot.rangedWindup = 0;
                    bot.windupTargetKey = null;
                    arenaTarget = null; // Prevent a stale same-frame combat strike.
                }

                // Hit reaction is visibly different from walk/breath cycle.
                if (bot.hitReactionTime > 0) {
                    bot.hitReactionTime = Math.max(0, bot.hitReactionTime - dt);
                    const impactEnvelope = Math.sin((bot.hitReactionTime / 0.24) * Math.PI);
                    bot.mesh.rotation.z = bot.hitLeanSign * Math.max(0, impactEnvelope) * 0.17;
                    bot.mesh.rotation.x = -Math.max(0, impactEnvelope) * 0.11;
                } else {
                    bot.mesh.rotation.z = THREE.MathUtils.lerp(bot.mesh.rotation.z, 0, dt * 12);
                    bot.mesh.rotation.x = THREE.MathUtils.lerp(bot.mesh.rotation.x, 0, dt * 12);
                }
                bot.mesh.scale.lerp(botDefaultScale, Math.min(1, dt * 14));
                // Ramp and upper-walkway elevation remain consistent with the route.
                const navHeight = navigator.heightAt(bot.mesh.position.x, bot.mesh.position.z);
                const travelSlope = animationTravel > 0.025
                    ? THREE.MathUtils.clamp((navHeight - botGround.y) / animationTravel, -1, 1)
                    : 0;
                bot.mesh.position.y = THREE.MathUtils.lerp(bot.mesh.position.y,
                    navHeight, Math.min(1, dt * 10));

                // Aim towards any visible opponent within weapon reach while preparing
                // an attack, without rotating the movement vector or changing A* routes.
                if (targetPosition && hasClearShot && arenaDist <= bot.range) {
                    const dx = targetPosition.x - bot.mesh.position.x;
                    const dz = targetPosition.z - bot.mesh.position.z;
                    if (Math.hypot(dx, dz) > 0.05) {
                        bot.mesh.rotation.y = ArenaCharacterMotion.turnToward(
                            bot.mesh.rotation.y, Math.atan2(dx, dz), dt, 12);
                    }
                }
                // A windup belongs to a specific opponent; it cannot silently
                // switch to a different fighter during its final frame.
                const attackTargetKey = arenaTarget ? arenaTarget.type + ':' +
                    (arenaTarget.type === 'player' ? 'player' : arenaTarget.id) : null;
                // Melee and ranged bots telegraph before striking, leaving a chance
                // to move behind a wall or parry; all attacks still require clear sight.
                if (bot.rangedWindup > 0) {
                    bot.rangedWindup = Math.max(0, bot.rangedWindup - dt);
                    if (!arenaTarget || attackTargetKey !== bot.windupTargetKey ||
                        arenaDist > bot.range ||
                        !arenaLineOfSight(bot, targetPosition, arenaTarget.type === 'player')) {
                        bot.rangedWindup = 0;
                        bot.windupTargetKey = null;
                        bot.attackTimer = 0.35;
                    } else if (bot.rangedWindup <= 0) {
                        arenaBotAttack(bot, arenaTarget);
                    }
                } else if (bot.meleeWindup > 0) {
                    // Shield bait: sometimes abort a real telegraph and sidestep.
                    // No fake hits, damage or bypassing attacker cooldown.
                    const foeBot=arenaTarget&&arenaTarget.type==='bot'
                        ?bots[arenaTarget.id]:null;
                    const guarded=foeBot
                        ? !!(foeBot.guardTime>0&&ArenaCombatDefense.assessShield({
                            shielding:true,defender:foeBot.mesh.position,
                            attacker:bot.mesh.position,yaw:foeBot.guardFacingYaw,
                            melee:true}).facing)
                        : !!(arenaTarget&&arenaTarget.type==='player'&&
                            player.classIdx===0&&player.isShielding&&
                            ArenaCombatDefense.assessShield({
                                shielding:true,defender:player.pos,
                                attacker:bot.mesh.position,yaw:player.yaw,
                                melee:true}).facing);
                    if(ArenaBotDuel.shouldFeint({role:bot.role,guarding:guarded,
                        withinReach:arenaDist<=bot.range,windup:bot.meleeWindup,
                        now:arenaClock,state:bot.duel,id:bot.id})){
                        ArenaBotDuel.recordFeint(bot.duel,arenaClock);
                        bot.meleeWindup=0;
                        bot.windupTargetKey=null;
                        bot.attackTimer=Math.max(bot.attackTimer,.65);
                        bot.tacticRefresh=0;
                    } else {
                    bot.meleeWindup = Math.max(0, bot.meleeWindup - dt);
                    // Motion layer renders the attack preparation pose.
                    if (!isGameActive || !arenaTarget ||
                        attackTargetKey !== bot.windupTargetKey ||
                        arenaDist > bot.range ||
                        !arenaLineOfSight(bot, targetPosition, arenaTarget.type === 'player')) {
                        bot.meleeWindup = 0;
                        bot.windupTargetKey = null;
                        bot.attackTimer = 0.35;
                    } else if (bot.meleeWindup <= 0) {
                        arenaBotAttack(bot, arenaTarget);
                    }
                    }
                } else if (isGameActive && arenaTarget && arenaDist <= bot.range) {
                    bot.attackTimer -= dt;
                    if (bot.attackTimer <= 0) {
                        bot.windupTargetKey = attackTargetKey;
                        if (bot.role === 'knight' || bot.role === 'pikeman') {
                            bot.meleeWindup = ArenaBotOffense.windup(bot.role);
                            bot.attackTimer = 0;
                        } else {
                            bot.rangedWindup = ArenaBotOffense.windup(bot.role);
                            bot.strikePoseTime = Math.max(bot.strikePoseTime, 0.16);
                            bot.attackTimer = 0;
                        }
                    }
                } else if (bot.attackTimer > 0) {
                    bot.attackTimer -= dt * 0.45;
                }

                applyBotMotion(bot, dt, animationTravel, travelSlope);

                // Project bot nameplate in place without temporary frame allocations.
                const projected = distToPlayer<75 ? botHeadProjection.set(
                    bot.mesh.position.x, bot.mesh.position.y + 3.4,
                    bot.mesh.position.z).project(camera):null;
                if (projected && projected.z < 1.0) {
                    const sx = (projected.x * 0.5 + 0.5) * window.innerWidth;
                    const sy = (-projected.y * 0.5 + 0.5) * window.innerHeight;
                    bot.label.style.display = 'flex';
                    bot.label.style.left = `${sx}px`;
                    bot.label.style.top = `${sy}px`;
                    bot.hpFill.style.width = `${Math.max(0, (bot.hp / bot.maxHp) * 100)}%`;
                } else {
                    bot.label.style.display = 'none';
                }
            });

            // Observations every game-time second; pausing stops updateGame entirely.
            // Sampling is measurement-only: never influences targeting or damage.
            telemetrySampleAccumulator += dt;
            if (telemetrySampleAccumulator >= 1) {
                ArenaTelemetry.sampleTargets(arenaTelemetry, bots);
                telemetrySampleAccumulator -= 1;
            }

        }

