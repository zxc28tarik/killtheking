        document.addEventListener('mousemove', (e) => {
            if (!isGameActive||armyTacticalOpen||document.pointerLockElement!==canvas) return;
            const isZoomed = (player.classIdx === 3 || player.classIdx === 2) && player.isRMBDown;
            const sens = 0.0022 * mouseSensitivity * (isZoomed ? 0.55 : 1.0);
            player.yaw -= e.movementX * sens;
            player.pitch -= e.movementY * sens;
            player.pitch = Math.max(-Math.PI / 2.1, Math.min(Math.PI / 2.1, player.pitch));

            // Add weapon sway impulse
            player.swayX = THREE.MathUtils.clamp(player.swayX - e.movementX * 0.0006, -0.08, 0.08);
            player.swayY = THREE.MathUtils.clamp(player.swayY + e.movementY * 0.0006, -0.08, 0.08);
        });

        window.addEventListener('mousedown', (e) => {
            if (!isGameActive || armyTacticalOpen || document.pointerLockElement !== canvas) return;
            if (e.button === 0) {
                if (player.classIdx === 2) {
                    // The old four-second cooldown is now incorporated into
                    // recovery + drawing; no drawing for the first 1s after a shot.
                    if (!player.isDrawingBow && player.attackCooldown <= 0 &&
                        ArenaWeaponBalance.bowCanDraw(player.lastBowShotAt,arenaClock)) {
                        player.isDrawingBow = true;
                        player.bowCharge = 0;
                        player.bowDrawSeconds = 0;
                        document.getElementById('bow-charge-ui').classList.remove('hidden');
                    }
                } else {
                    performPrimaryAttack();
                }
            } else if (e.button === 2) {
                player.isRMBDown = true;
                if (player.classIdx === 0) {
                    // Fresh shield raise grants a short parry, never spammable.
                    if (!player.isShielding && player.shieldParryCooldown <= 0) {
                        player.shieldParryTime = ArenaCombatDefense.PARRY_DURATION;
                        player.shieldParryCooldown = ArenaCombatDefense.PARRY_COOLDOWN;
                    }
                    player.isShielding = true;
                    document.getElementById('shield-overlay').style.opacity = '1';
                    document.getElementById('hud-status-badge').textContent = player.shieldParryTime > 0 ? '⚔️ SAVUŞTURMA PENCERESİ' : '🛡️ KALKAN AÇIK';
                } else if (player.classIdx === 1) {
                    // Pikeman triggers Kargı Hücumu!
                    performQuickAbilityOrMelee();
                } else {
                    // Archer / Musketeer ADS Zoom
                    document.getElementById('ads-overlay').style.opacity = '1';
                    document.getElementById('crosshair').style.transform = 'scale(0.65)';
                }
            }
        });

        window.addEventListener('mouseup', (e) => {
            if (e.button === 0 && player.classIdx === 2 && player.isDrawingBow) {
                releaseChargedBow();
            } else if (e.button === 2) {
                player.isRMBDown = false;
                player.isShielding = false;
                player.shieldParryTime = 0;
                document.getElementById('shield-overlay').style.opacity = '0';
                document.getElementById('ads-overlay').style.opacity = '0';
                document.getElementById('crosshair').style.transform = 'scale(1)';
                document.getElementById('hud-status-badge').textContent = 'HAZIR';
            }
        });

        window.addEventListener('contextmenu', e => e.preventDefault());

