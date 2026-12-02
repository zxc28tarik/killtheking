        function releaseChargedBow() {
            if (!player.isDrawingBow) return;
            if (!isGameActive || armyTacticalOpen || document.pointerLockElement !== canvas || arenaMatch.phase !== 'playing') {
                player.isDrawingBow = false;
                player.bowCharge = 0;
                player.bowDrawSeconds = 0;
                document.getElementById('bow-charge-ui').classList.add('hidden');
                return;
            }
            const drawSeconds = player.bowDrawSeconds;
            const charge = ArenaWeaponBalance.bowStrength(drawSeconds);
            const canFire = ArenaWeaponBalance.bowCanRelease(
                player.lastBowShotAt,arenaClock,drawSeconds);
            player.isDrawingBow = false;
            player.bowCharge = 0;
            player.bowDrawSeconds = 0;
            document.getElementById('bow-charge-ui').classList.add('hidden');
            if (!canFire) {
                // Releasing prematurely cancels the draw. No invisible shot or
                // four-second post-release lockout; the user must draw again.
                const remaining = ArenaWeaponBalance.bowReleaseWait(
                    player.lastBowShotAt,arenaClock,drawSeconds);
                document.getElementById('hud-status-badge').textContent =
                    '🏹 ATIŞ HAZIR DEĞİL ('+remaining.toFixed(1)+'s)';
                return;
            }
            player.lastBowShotAt = arenaClock;
            player.attackCooldown = ArenaWeaponBalance.BOW_RECOVERY_SECONDS;
            player.attackAnimTime = 1.0;
            registerWeaponSwing('bow');

            sfx.playBowRelease(charge);
            const origin = playerAttackOrigin();
            const dir = playerAttackDirection();

            // Create physical 3D arrow with feathered fletching
            const arrowGroup = createPlayerArrowMesh();
            // Sweep from the player itself, including the first 0.9 m of travel.
            arrowGroup.position.copy(origin);
            orientPlayerArrow(arrowGroup,dir);
            scene.add(arrowGroup);

            const speed = 38 + charge * 46; // Up to 84 speed at full draw!
            arrows.push({
                mesh: arrowGroup,
                attackContext:Object.freeze({weapon:'bow',name:CLASSES[2].weaponName,origin:Object.freeze({x:origin.x,z:origin.z})}),
                vel: dir.clone().multiplyScalar(speed),
                charge,
                gravityFactor: 18 * (1.25 - charge * 0.75), // Flatter trajectory at full draw
                life: 3.5,
                trailTimer: 0
            });
        }

        function startReload() {
            if (player.classIdx !== 3 || player.isReloading || player.ammo === 1) return;
            sfx.playReloadStep(1);
            player.isReloading = true;
            player.reloadTimer = Math.max(0.01,
                ArenaWeaponBalance.SHOT_INTERVAL.musket -
                (arenaClock - player.lastMusketShotAt));
            player.lastReloadStep = 1;
            document.getElementById('reload-indicator').classList.remove('hidden');
            updateHUD();
        }

