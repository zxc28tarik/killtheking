        function updatePlayerMovementFrame(dt,cls) {
            // 2. Player Movement & True Krunker Slide-Hopping Mechanic
            if (isGameActive) {
                const wantsSlide = keys['ShiftLeft'] || keys['ShiftRight'] || keys['KeyC'];
                player.isSliding = wantsSlide;
                const targetHeight = wantsSlide ? player.crouchHeight : player.standHeight;
                adjustPlayerHeight(THREE.MathUtils.lerp(player.currentHeight, targetHeight, dt * 14));

                const forward = frameForward.set(0,0,-1).applyAxisAngle(frameUp,player.yaw);
                const right = frameRight.set(1,0,0).applyAxisAngle(frameUp,player.yaw);

                const moveDir = frameMove.set(0,0,0);
                if (keys['KeyW'] || keys['ArrowUp']) moveDir.add(forward);
                if (keys['KeyS'] || keys['ArrowDown']) moveDir.sub(forward);
                if (keys['KeyD'] || keys['ArrowRight']) moveDir.add(right);
                if (keys['KeyA'] || keys['ArrowLeft']) moveDir.sub(right);
                if (moveDir.lengthSq() > 0) moveDir.normalize();

                // Slide-Hop & Bunny-Hop Jump
                if (keys['Space'] && player.onGround) {
                    player.vel.y = 12.6;
                    player.onGround = false;
                    if (moveDir.lengthSq() > 0) {
                        // Jumping out of a slide (Shift/C) grants huge Krunker slide-hop boost!
                        const gain = wantsSlide ? 1.45 : 0.85;
                        player.bhopChain = Math.min(6.5, player.bhopChain + gain);
                        if (wantsSlide && player.bhopChain > 2.5) {
                            document.getElementById('hud-slide-indicator').textContent = `⚡ SLIDE-HOP x${player.bhopChain.toFixed(1)}!`;
                        }
                    }
                } else if (player.onGround && !keys['Space']) {
                    // Sliding on ground preserves momentum much longer than walking!
                    const decayRate = wantsSlide ? 1.8 : 6.5;
                    player.bhopChain = Math.max(0, player.bhopChain - dt * decayRate);
                    if (player.bhopChain < 0.5) {
                        document.getElementById('hud-slide-indicator').textContent = '';
                    }
                }

                const slowFactor = (player.isShielding || player.isDrawingBow) ? 0.76 : 1.0;
                const baseMoveSpeed = (cls.speed / 100) * 14.5 * slowFactor;
                const bhopMultiplier = 1.0 + player.bhopChain * 0.135;
                const targetSpeed = baseMoveSpeed * bhopMultiplier;

                const accel = player.onGround ? (wantsSlide ? 8.0 : 14.0) : 5.2;
                player.vel.x = THREE.MathUtils.lerp(player.vel.x, moveDir.x * targetSpeed, accel * dt);
                player.vel.z = THREE.MathUtils.lerp(player.vel.z, moveDir.z * targetSpeed, accel * dt);

                player.vel.y -= 30.0 * dt;
                // Drive TPS footfall by actual post-collision translation, not velocity
                // (bots and players may have high velocity while pressed against walls).
                const oldTPSX = player.pos.x, oldTPSZ = player.pos.z;
                resolvePlayerCollisions(dt);
                const actualGroundTravel = Math.hypot(player.pos.x-oldTPSX, player.pos.z-oldTPSZ);
                const safeGroundTravel = actualGroundTravel < 3.5 ? actualGroundTravel : 0;

                const horizSpeed = Math.hypot(player.vel.x, player.vel.z);
                const displaySpeed = Math.round((horizSpeed / 14.5) * cls.speed);
                const speedEl = document.getElementById('hud-speed');
                setHudText(speedEl,displaySpeed > 5 ? displaySpeed : 0);
                setHudClass(speedEl,displaySpeed > 135 ? 'text-sky-300' : displaySpeed > 110 ? 'text-amber-400' : 'text-white');

                frameUiQueue.speed(displaySpeed);

                // Dynamic FOV & Screen Shake
                const isZoomed = (player.classIdx === 3 || player.classIdx === 2) && player.isRMBDown;
                const targetFov = isZoomed ? 48 : (80 + Math.max(0, displaySpeed - 100) * 0.18);
                camera.fov = THREE.MathUtils.lerp(camera.fov, targetFov, dt * 12);
                // Only refresh projection for visually meaningful accumulated FOV change.
                if (Math.abs(camera.fov - lastProjectedFov) >= 0.025) {
                    camera.updateProjectionMatrix();
                    lastProjectedFov = camera.fov;
                }

                // Camera Shake decay
                let shakeX = 0, shakeY = 0;
                if (player.shakeIntensity > 0) {
                    shakeX = (Math.random() - 0.5) * player.shakeIntensity * 0.15;
                    shakeY = (Math.random() - 0.5) * player.shakeIntensity * 0.15;
                    player.shakeIntensity = Math.max(0, player.shakeIntensity - dt * 2.2);
                }

                // First-Person vs [P] Third-Person Over-the-Shoulder Camera
                const shakeScale = gameSettings.lowMotion ? 0 : 1;
                const impactScale = gameSettings.lowMotion ? .25 : 1;
                camera.rotation.y = player.yaw + shakeX*shakeScale +
                    player.cameraImpactYaw*impactScale;
                camera.rotation.x = player.pitch + shakeY*shakeScale +
                    player.cameraImpactPitch*impactScale;
                camera.rotation.z = THREE.MathUtils.lerp(camera.rotation.z, wantsSlide ? -0.035 : 0, dt * 10);

                if (player.isThirdPerson && playerCharGroup) {
                    const camBack = frameCamBack.set(.65,.65,4.2).applyAxisAngle(frameUp,player.yaw);
                    const cameraFraction=thirdPersonCameraFraction(player.pos,camBack,colliders);
                    camera.position.copy(player.pos).addScaledVector(camBack,cameraFraction);

                    // Update player's own 3D character mesh pose & animations
                    playerCharGroup.position.set(player.pos.x, player.pos.y - player.currentHeight, player.pos.z);
                    playerCharGroup.rotation.y = player.yaw + Math.PI;

                    const activeModel = playerClassModels[player.classIdx];
                    applyPlayerTpsMotion(activeModel, dt, safeGroundTravel);
                } else {
                    camera.position.copy(player.pos);
                }

                // Relax weapon sway back to center
                player.swayX = THREE.MathUtils.lerp(player.swayX, 0, dt * 10);
                player.swayY = THREE.MathUtils.lerp(player.swayY, 0, dt * 10);

                const vm = viewmodels[player.classIdx];
                if (vm) {
                    const bobTime = performance.now() * 0.011;
                    const isMoving = horizSpeed > 1.5 && player.onGround && !wantsSlide;
                    const bobX = isMoving ? Math.cos(bobTime) * 0.025 : 0;
                    const bobY = isMoving ? Math.abs(Math.sin(bobTime * 2)) * 0.028 : 0;

                    const adsOffsetX = isZoomed ? -0.17 : 0;
                    const adsOffsetY = isZoomed ? 0.055 : 0;

                    const anim = Math.sin(player.attackAnimTime * Math.PI);
                    let atkRotX = 0, atkRotZ = 0, atkZ = 0;

                    if (player.classIdx === 0) { // Knight Sword + Shield + Glowing Slash Arc
                        if (activeWeaponSwing && activeWeaponSwing.kind === 'sword') {
                            const phase = THREE.MathUtils.clamp(1 - player.attackAnimTime / 0.82, 0, 1);
                            const visual = ArenaWeaponSweep.visualPose('sword', activeWeaponSwing.side, phase);
                            atkRotX = visual.rotationX;
                            atkRotZ = visual.rotationZ;
                            atkZ = visual.offsetZ;
                        } else {
                            atkRotX = -anim * 1.15;
                            atkRotZ = (player.comboStep === 0 ? 1 : -0.7) * anim * 0.85;
                            atkZ = -anim * 0.25;
                        }
                        if (meleeSlashTrailMesh) {
                            meleeSlashTrailMesh.material.opacity = anim * 0.68;
                            meleeSlashTrailMesh.rotation.z = (player.comboStep === 0 ? -1 : 1) * player.attackAnimTime * 2.5;
                        }
                        if (leftShieldGroup) {
                            leftShieldGroup.position.x = THREE.MathUtils.lerp(leftShieldGroup.position.x, player.isShielding ? -0.16 : -0.42, dt * 14);
                            leftShieldGroup.position.y = THREE.MathUtils.lerp(leftShieldGroup.position.y, player.isShielding ? -0.10 : -0.24, dt * 14);
                            leftShieldGroup.rotation.y = THREE.MathUtils.lerp(leftShieldGroup.rotation.y, player.isShielding ? 0.05 : 0.35, dt * 14);
                        }
                    } else if (player.classIdx === 1) { // Pikeman Spear
                        if (activeWeaponSwing && activeWeaponSwing.kind === 'spear') {
                            const phase = THREE.MathUtils.clamp(1 - player.attackAnimTime / 0.82, 0, 1);
                            atkZ = ArenaWeaponSweep.visualPose('spear', activeWeaponSwing.side, phase).offsetZ;
                        } else {
                            atkZ = -anim * 0.72;
                        }
                        if (meleeSlashTrailMesh) meleeSlashTrailMesh.material.opacity = 0;
                    } else if (player.classIdx === 2) { // Archer Bow Draw
                        atkZ = anim * 0.14;
                        if (meleeSlashTrailMesh) meleeSlashTrailMesh.material.opacity = 0;
                        if (bowArrowMesh && bowStringMesh) {
                            const pullZ = player.isDrawingBow ? player.bowCharge * 0.26 : 0;
                            bowArrowMesh.position.z = -0.68 + pullZ;
                            bowStringMesh.position.z = -0.52 + pullZ;
                        }
                    } else if (player.classIdx === 3) { // 1600 Musket + Animated Ramrod & Hammer
                        atkZ = anim * 0.28;
                        if (meleeSlashTrailMesh) meleeSlashTrailMesh.material.opacity = 0;
                        const reloadPose = player.isReloading?ArenaCharacterMotion.musketReloadPose(player.reloadTimer,CLASSES[3].reloadTime):null;
                        atkRotX = anim * 0.38 + (reloadPose?.pitch||0);
                        if (musketHammerMesh) {
                            musketHammerMesh.rotation.x = reloadPose?reloadPose.hammer:player.ammo===1?-.45:.25;
                        }
                        if (musketRamrodMesh) {
                            if (player.isReloading) {
                                musketRamrodMesh.position.y = reloadPose.rodY;
                                musketRamrodMesh.position.z = reloadPose.rodZ;
                            } else {
                                musketRamrodMesh.position.y = -0.20;
                                musketRamrodMesh.position.z = -0.88;
                            }
                        }
                    }

                    vm.position.set(adsOffsetX + bobX + player.swayX, adsOffsetY - bobY + player.swayY - player.weaponKick * 0.13, atkZ + player.weaponKick);
                    vm.rotation.x = (player.classIdx === 0 ? -0.22 : 0) + atkRotX + player.weaponKick * 0.36;
                    vm.rotation.z = (player.classIdx === 0 ? 0.08 : player.classIdx === 2 ? 0.18 : 0) + atkRotZ + player.weaponTilt;
                }

                // Field sidearm uses the drawn sword; Arena retains its old dagger.
                if (quickDaggerGroup&&fieldSwordGroup) {
                    const sword=meadowBattleMode&&player.classIdx>0;
                    const active=sword?fieldSwordGroup:quickDaggerGroup;
                    quickDaggerGroup.visible=!sword&&player.quickMeleeTime>0;
                    fieldSwordGroup.visible=sword&&player.quickMeleeTime>0;
                    if (player.quickMeleeTime>0) {
                        const sAnim=Math.sin(player.quickMeleeTime*Math.PI);
                        active.position.set(-.15+sAnim*.2,-.18,-.35-sAnim*.55);
                        active.rotation.x=-sAnim*.4;
                    }
                }
            }

            // Third-person field loadout really draws the carried sword.
            const fieldModel=fieldPlayerClassModels[player.classIdx];
            if(fieldModel?.userData.fieldDrawnSword){
                const drawn=meadowBattleMode&&player.quickMeleeTime>0;
                fieldModel.userData.fieldDrawnSword.visible=drawn;
                fieldModel.userData.fieldPrimaryWeapon.visible=!drawn;
                if(fieldModel.userData.fieldScabbard)
                    fieldModel.userData.fieldScabbard.visible=!drawn;
            }

        }

