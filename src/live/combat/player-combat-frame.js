        function updatePlayerCombatTimers(dt,cls) {
            // 1. Cooldowns, Bow Draw & Multi-Stage 1600s Musket Reload
            if (player.attackCooldown > 0) player.attackCooldown = Math.max(0, player.attackCooldown - dt);
            if (player.attackAnimTime > 0) player.attackAnimTime = Math.max(0, player.attackAnimTime - dt * (cls.type === 'melee' ? 3.7 : 4.2));
            player.weaponKick = THREE.MathUtils.lerp(player.weaponKick, 0, Math.min(1, dt * 17));
            player.weaponTilt = THREE.MathUtils.lerp(player.weaponTilt, 0, Math.min(1, dt * 15));
            player.cameraImpactPitch = THREE.MathUtils.lerp(player.cameraImpactPitch, 0, Math.min(1, dt * 19));
            player.cameraImpactYaw = THREE.MathUtils.lerp(player.cameraImpactYaw, 0, Math.min(1, dt * 19));
            if (player.quickMeleeTime > 0) player.quickMeleeTime = Math.max(0, player.quickMeleeTime - dt * 4.5);
            if (player.abilityCooldown > 0) {
                player.abilityCooldown = Math.max(0, player.abilityCooldown - dt);
                updateHUD();
            }

            if (player.isDrawingBow) {
                player.bowDrawSeconds = Math.min(ArenaWeaponBalance.BOW_DRAW_SECONDS,
                    player.bowDrawSeconds + dt);
                player.bowCharge = ArenaWeaponBalance.bowStrength(player.bowDrawSeconds);
                const pct = Math.round(player.bowCharge * 100);
                const wait = ArenaWeaponBalance.bowReleaseWait(
                    player.lastBowShotAt,arenaClock,player.bowDrawSeconds);
                setHudText(document.getElementById('bow-charge-label'),wait > .001
                    ? '🏹 GERİLİYOR: '+pct+'% • ATIŞA '+wait.toFixed(1)+'s'
                    : pct >= 100 ? '🔥 TAM GERİLDİ • BIRAK VE AT!'
                    : '🏹 ATIŞ HAZIR • GÜÇ: '+pct+'%');
                const chargeFill=document.getElementById('bow-charge-fill'),chargeWidth=`${pct}%`;
                if(chargeFill.style.width!==chargeWidth)chargeFill.style.width=chargeWidth;
            }

            if (player.isReloading) {
                player.reloadTimer -= dt;
                const total = CLASSES[3].reloadTime;
                const progress = (total - player.reloadTimer) / total;
                const pct = Math.min(100, Math.max(0, progress * 100));
                document.getElementById('reload-bar-fill').style.width = `${pct}%`;

                const stageEl = document.getElementById('reload-stage-text');
                if (progress < 0.38) {
                    stageEl.textContent = '1/3 BARUT DÖKÜLÜYOR...';
                } else if (progress < 0.78) {
                    stageEl.textContent = '2/3 HARBİ İLE SIKIŞTIRILIYOR...';
                    if (player.lastReloadStep === 1) { player.lastReloadStep = 2; sfx.playReloadStep(2); }
                } else {
                    stageEl.textContent = '3/3 ÇAKMAKTAŞI KURULUYOR...';
                    if (player.lastReloadStep === 2) { player.lastReloadStep = 3; sfx.playReloadStep(3); }
                }

                if (player.reloadTimer <= 0) {
                    player.isReloading = false;
                    player.ammo = 1;
                    document.getElementById('reload-indicator').classList.add('hidden');
                    updateHUD();
                }
            }

        }

        function updatePlayerWeaponSwing(dt) {
            // Trace the animated sword arc or spear thrust on each frame.
            if (activeWeaponSwing && isGameActive && player.classIdx === activeWeaponSwing.classIdx) {
                const swing = activeWeaponSwing;
                const origin = playerAttackOrigin();
                const orientation = camera.quaternion.clone();
                // Keep one candidate buffer per swing and ignore distant
                // dynamic combatants; static castle geometry always stays in.
                const targets = swing.contactTargets || (swing.contactTargets = []);
                targets.length = 0;
                for (const mesh of worldMeshes) targets.push(mesh);
                for (const bot of bots) {
                    if (bot.dead || !ArenaWeaponSweep.withinReach(origin, bot.mesh.position, swing.reach, 4)) continue;
                    bot.mesh.traverse(c => {
                        if (c.isMesh && c.userData.hitZone !== 'ignore') targets.push(c);
                    });
                }
                for (const barrel of barrels) {
                    if (!barrel.active || !ArenaWeaponSweep.withinReach(origin, barrel.pos, swing.reach, 4)) continue;
                    barrel.group.traverse(c => { if (c.isMesh) targets.push(c); });
                }
                const castSegment = (localFrom, localTo, worldSpace) => {
                    // World-space bridges cover player displacement between frames;
                    // the usual animation segments remain local to the camera.
                    const from = worldSpace
                        ? new THREE.Vector3(localFrom.x, localFrom.y, localFrom.z)
                        : origin.clone().add(new THREE.Vector3(
                            localFrom.x, localFrom.y, localFrom.z).applyQuaternion(orientation));
                    const to = worldSpace
                        ? new THREE.Vector3(localTo.x, localTo.y, localTo.z)
                        : origin.clone().add(new THREE.Vector3(
                            localTo.x, localTo.y, localTo.z).applyQuaternion(orientation));
                    const direction = to.sub(from);
                    const length = direction.length();
                    if (length < 0.001) return null;
                    swing.raycastCount = (swing.raycastCount || 0) + 1;
                    raycaster.set(from, direction.multiplyScalar(1 / length));
                    raycaster.near = 0.001;
                    raycaster.far = length;
                    const hit = raycaster.intersectObjects(targets, false)[0];
                    const battleHit=meadowBattleMode&&meadowBattleState?
                        ArenaArmyBattle.raycastSoldier(meadowBattleState,from,
                            direction,length,'blue',{firstBody:true}):null;
                    if(battleHit&&(!hit||battleHit.distance<hit.distance))
                        return {kind:'army',hit:battleHit,distance:battleHit.distance};
                    if (!hit) return null;
                    const index = hit.object.userData.botIndex;
                    if (index !== undefined && bots[index] && !bots[index].dead)
                        return {kind:'bot',bot:bots[index],point:hit.point,
                            hitZone:ArenaWeaponBalance.zoneFromMesh(
                                hit.object,hit.point.y,bots[index].mesh.position.y),
                            isHead:!!hit.object.userData.isHead,distance:hit.distance};
                    const barrelIndex = hit.object.userData.barrelIndex;
                    if (barrelIndex !== undefined && barrels[barrelIndex] && barrels[barrelIndex].active)
                        return {kind:'barrel',barrel:barrels[barrelIndex],distance:hit.distance};
                    return {kind:'world',distance:hit.distance};
                };
                let impact = null;
                if (!player.isThirdPerson && visualWeaponTipMarkers[swing.classIdx] &&
                    visualWeaponGripMarkers[swing.classIdx]) {
                    // Use current rendered model transforms, including recoil, sway and bob.
                    const marker = visualWeaponTipMarkers[swing.classIdx];
                    const gripMarker = visualWeaponGripMarkers[swing.classIdx];
                    camera.updateMatrixWorld(true);
                    const tip = camera.worldToLocal(marker.getWorldPosition(new THREE.Vector3()));
                    const grip = camera.worldToLocal(gripMarker.getWorldPosition(new THREE.Vector3()));
                    const proxy = ArenaModelWeaponContact.proxy({
                        kind: swing.kind, reach: swing.reach, origin,
                        forward: new THREE.Vector3(0, 0, -1).applyQuaternion(orientation),
                        right: new THREE.Vector3(1, 0, 0).applyQuaternion(orientation),
                        grip, tip
                    });
                    impact = ArenaModelWeaponContact.advance(swing, dt,
                        proxy ? {origin,point:proxy.point} : null,
                        (from, to) => castSegment(from, to, true));
                } else {
                    // TPS has a hidden camera-attached viewmodel: keep the
                    // original player-centered sweep until TPS is calibrated.
                    impact = ArenaWeaponSweep.advance(swing, dt, castSegment, localTip => {
                        const tip = new THREE.Vector3(localTip.x, localTip.y, localTip.z);
                        return tip.applyQuaternion(orientation).add(origin);
                    });
                }
                if (impact && impact.kind === 'barrel') triggerBarrelExplosion(impact.barrel);
                else if (impact && impact.kind === 'army') {
                    const kind=swing.classIdx===1?'spear':'sword';
                    playerHitArmySoldier(impact.hit,
                        ArenaWeaponBalance.damage(kind,impact.hit.zone)+swing.bonus,
                        swing.weaponName);
                } else if (impact && impact.kind === 'bot') {
                    const kind = swing.classIdx === 1 ? 'spear' : 'sword';
                    const zone = impact.hitZone || (impact.isHead ? 'head'
                        : ArenaWeaponBalance.zoneFromAim(impact.point && impact.point.y,
                            impact.bot.mesh.position.y));
                    const damage = ArenaWeaponBalance.damage(kind,zone) + swing.bonus;
                    damageBot(impact.bot, damage, zone === 'head', swing.weaponName, swing.tag, impact.point);
                }
                if (swing.finished || swing.resolved) {
                    lastWeaponSwingRaycasts = swing.raycastCount || 0;
                    activeWeaponSwing = null;
                }
            } else if (activeWeaponSwing && (!isGameActive || player.classIdx !== activeWeaponSwing.classIdx)) {
                activeWeaponSwing = null;
            }

        }

