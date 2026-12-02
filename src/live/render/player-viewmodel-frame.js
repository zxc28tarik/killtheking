        function updatePlayerViewmodelFrame(dt,horizSpeed,wantsSlide,isZoomed) {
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

