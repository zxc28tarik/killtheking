        function updateProjectileFrame(dt) {
            // 3. Update Physical Arrows, Wind Trails & Sticking Impact
            for (let i = arrows.length - 1; i >= 0; i--) {
                const arr = arrows[i];
                arr.life -= dt;
                arr.vel.y -= arr.gravityFactor * dt;

                const prevPos = arr.mesh.position.clone();
                arr.mesh.position.addScaledVector(arr.vel, dt);
                orientPlayerArrow(arr.mesh,arr.vel);

                // Spawn wind trail cube behind arrow
                arr.trailTimer -= dt;
                if (arr.trailTimer <= 0) {
                    arr.trailTimer = 0.025;
                    if(admitParticle()){
                        const trail = acquireEffectCube('basic', 0xe5e7eb, 0.55, 0.05, 0.05, 0.28);
                        trail.position.copy(prevPos);
                        trail.quaternion.copy(arr.mesh.quaternion);
                        particles.push({ mesh: trail, vel: effectStillVelocity, life: 0.22, maxLife: 0.22, grow: false });
                    }
                }

                // Swept collision: find the FIRST obstruction along the complete frame segment.
                // Earlier frame-end overlap checks could hit a bot behind a wall.
                let impact = ArenaArrowCollision.sweep(prevPos, arr.mesh.position, {
                    barrels:barrels,
                    bots:meadowBattleMode?[]:bots,
                    groundY: 0.15,
                    worldHit(from, to) {
                        const travel = to.clone().sub(from);
                        const distance = travel.length();
                        if (distance <= 0.000001) return null;
                        raycaster.set(from, travel.multiplyScalar(1 / distance));
                        raycaster.near = 0;
                        raycaster.far = distance;
                        return raycaster.intersectObjects(worldMeshes, false)[0] || null;
                    }
                });
                if(meadowBattleMode&&meadowBattleState){
                    const movement=arr.mesh.position.clone().sub(prevPos);
                    const travel=movement.length();
                    if(travel>.00001){
                        const armyImpact=ArenaArmyBattle.raycastSoldier(meadowBattleState,
                            prevPos,movement,travel,'blue',{firstBody:true,returnFriendly:true});
                        if(armyImpact&&(!impact||armyImpact.distance<
                            prevPos.distanceTo(new THREE.Vector3(impact.point.x,impact.point.y,impact.point.z))))
                            impact={type:armyImpact.soldier.team==='blue'?'army-friendly':'army',
                                point:armyImpact.point,target:armyImpact.soldier,
                                battleHit:armyImpact};
                    }
                }
                if (impact) {
                    arr.mesh.position.set(impact.point.x, impact.point.y, impact.point.z);
                    if (impact.type === 'barrel') {
                        triggerHitmarker(false);
                        triggerBarrelExplosion(impact.target);
                        releaseArrow(arr.mesh);
                    } else if(impact.type==='army-friendly'){
                        // Friendly body absorbs the arrow. No friendly damage and
                        // no phasing through the ally to hit an enemy behind.
                        showFriendlyLaneBlocked();
                        releaseArrow(arr.mesh);
                    } else if(impact.type==='army'){
                        playerHitArmySoldier(impact.battleHit,
                            ArenaWeaponBalance.damage('bow',impact.battleHit.zone,arr.charge),
                            arr.attackContext.name,arr.attackContext);
                        releaseArrow(arr.mesh);
                    } else if (impact.type === 'bot') {
                        const bot = impact.target;
                        const zone = ArenaWeaponBalance.zoneFromAim(
                            impact.point.y, bot.mesh.position.y);
                        const baseDmg = ArenaWeaponBalance.damage('bow',zone,arr.charge);
                        damageBot(bot, baseDmg, zone === 'head', arr.attackContext.name, '', arr.mesh.position);
                        releaseArrow(arr.mesh);
                    } else {
                        if (isGameActive && arr.mesh.position.distanceTo(player.pos) < 35) sfx.playArrowThud();
                        stuckArrows.push({ mesh: arr.mesh, life: 10.0 });
                    }
                    arrows.splice(i, 1);
                    continue;
                }

                if (arr.life <= 0) {
                    releaseArrow(arr.mesh);
                    arrows.splice(i, 1);
                }
            }

            // Cleanup stuck arrows after 10s
            for (let i = stuckArrows.length - 1; i >= 0; i--) {
                stuckArrows[i].life -= dt;
                if (stuckArrows[i].life <= 0) {
                    releaseArrow(stuckArrows[i].mesh);
                    stuckArrows.splice(i, 1);
                }
            }

        }

        function updateTransientEffectFrame(dt) {
            // Update Pop-off Flying Helmets
            for (let i = flyingHelmets.length - 1; i >= 0; i--) {
                const fh = flyingHelmets[i];
                fh.life -= dt;
                fh.vel.y -= 24 * dt;
                fh.mesh.position.addScaledVector(fh.vel, dt);
                fh.mesh.rotation.x += fh.rotVel.x * dt;
                fh.mesh.rotation.y += fh.rotVel.y * dt;
                fh.mesh.rotation.z += fh.rotVel.z * dt;
                if (fh.mesh.position.y < 0.25) {
                    fh.mesh.position.y = 0.25;
                    fh.vel.y *= -0.45;
                }
                if (fh.life <= 0) {
                    scene.remove(fh.mesh);
                    flyingHelmets.splice(i, 1);
                }
            }

            // 4. Update Particles
            for (let i = particles.length - 1; i >= 0; i--) {
                const p = particles[i];
                p.life -= dt;
                if (p.gravity) p.vel.y -= 18 * dt;
                if (p.drag) p.vel.multiplyScalar(p.drag);
                p.mesh.position.addScaledVector(p.vel, dt);
                if (p.grow) {
                    // Original geometry had size "baseSize" and a unit scale;
                    // pooled geometry is 1x1x1, so preserve identical expansion.
                    p.mesh.scale.addScalar(dt * 1.45 * (p.baseSize || 1));
                    if (p.mesh.material.transparent) {
                        p.mesh.material.opacity = Math.max(0, (p.life / p.maxLife) * 0.75);
                    }
                }
                if (p.life <= 0) {
                    releaseParticle(p.mesh);
                    particles.splice(i, 1);
                }
            }

        }

