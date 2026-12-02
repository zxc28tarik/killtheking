        function performPrimaryAttack() {
            if (!isGameActive) return;
            const cls = CLASSES[player.classIdx];

            // If Knight is holding Shield (Right-Click) + clicks Left-Click -> Shield Bash!
            if (cls.id === 0 && player.isShielding && player.abilityCooldown <= 0) {
                performQuickAbilityOrMelee();
                return;
            }

            if (player.attackCooldown > 0 || player.isReloading) return;
            if (cls.id === 3 && !ArenaWeaponBalance.ready(
                player.lastMusketShotAt, arenaClock, 'musket')) return;

            if (cls.id === 3 && player.ammo <= 0) {
                startReload();
                return;
            }

            player.attackCooldown = cls.id === 3 ? 0.30 : cls.cooldown;
            player.attackAnimTime = cls.type === 'melee' ? 0.82 : 1.0;
            registerWeaponSwing(cls.id === 3 ? 'musket' : cls.id === 1 ? 'spear' : 'melee');
            player.comboStep = (player.comboStep + 1) % 2;

            const origin = playerAttackOrigin();
            const dir = playerAttackDirection();

            // [0] SWORD or [1] MOMENTUM SPEAR
            if (cls.type === 'melee') {
                sfx.playMeleeSwing(cls.id === 1 ? 0.85 : (player.comboStep === 0 ? 1.0 : 1.18));

                // Damage is resolved throughout the visible animation, not on click.
                const horizSpeed = Math.hypot(player.vel.x, player.vel.z);
                const speedRatio = Math.max(1.0, horizSpeed / 13.5);
                // Skill reward remains, but cannot erase the intended 3-hit baseline.
                const momentumBonus = cls.id === 1
                    ? Math.min(12, Math.round((speedRatio - 1.0) * 7)) : 0;
                activeWeaponSwing = ArenaWeaponSweep.begin(cls.id === 1 ? 'spear' : 'sword',
                    meadowBattleMode&&cls.id===1?10.8:cls.range, player.comboStep);
                activeWeaponSwing.classIdx = player.classIdx;
                activeWeaponSwing.damage = cls.damage;
                activeWeaponSwing.headshotDamage = cls.headshotDamage;
                activeWeaponSwing.bonus = momentumBonus;
                activeWeaponSwing.weaponName = cls.weaponName;
                activeWeaponSwing.tag = momentumBonus >= 20 ? '⚡ HIZ ' : '';
            }
            // [3] 1600 FLINTLOCK MUSKET
            else if (cls.type === 'hitscan') {
                sfx.playMusketBoom();
                player.ammo = 0;
                player.lastMusketShotAt = arenaClock;
                player.shakeIntensity = 0.35;
                muzzleLight.position.copy(origin).addScaledVector(dir, 1.2);
                muzzleLight.intensity = 3.5;
                updateHUD();

                // Camera and viewmodel recoil are now handled as decaying impulses.

                // Volumetric lingering black-powder smoke cloud
                spawnSmokeCloud(meadowBattleMode?origin.clone().addScaledVector(dir,5):origin,dir,meadowBattleMode?8:22,meadowBattleMode?1.0:3.0);

                const impact=nearestMusketImpact(cls.range,origin,dir);
                if(impact?.kind==='barrel'){
                    triggerHitmarker(false);
                    triggerBarrelExplosion(impact.barrel);
                }else if(impact?.kind==='friendly'){
                    showFriendlyLaneBlocked();
                }else if(impact?.kind==='army'){
                    playerHitArmySoldier(impact.hit,
                        ArenaWeaponBalance.damage('musket',impact.hit.zone),cls.weaponName);
                }else if(impact?.kind==='bot'){
                    const {bot,hit}=impact;
                    const zone=ArenaWeaponBalance.zoneFromMesh(hit.object,hit.point.y,bot.mesh.position.y);
                    damageBot(bot,ArenaWeaponBalance.damage('musket',zone),
                        zone==='head',cls.weaponName,'',hit.point);
                }

                clearTimeout(pendingMusketReload);
                pendingMusketReload = setTimeout(() => {
                    pendingMusketReload=null;
                    if (player.classIdx === 3 && player.ammo === 0 && !player.isReloading) {
                        startReload();
                    }
                }, 260);
            }
        }

