        const frameForward=new THREE.Vector3(),frameRight=new THREE.Vector3(),
            frameMove=new THREE.Vector3(),frameUp=new THREE.Vector3(0,1,0),
            frameCamBack=new THREE.Vector3(),barrelProjection=new THREE.Vector3();
        function updateGame(dt,clockDt=dt) {
            arenaClock += dt;
            if (player.shieldParryTime > 0) {
                player.shieldParryTime = Math.max(0, player.shieldParryTime - dt);
                if (player.shieldParryTime === 0 && player.isShielding) {
                    document.getElementById('hud-status-badge').textContent = '🛡️ KALKAN AÇIK';
                }
            }
            player.shieldParryCooldown = Math.max(0, player.shieldParryCooldown - dt);
            const cls = CLASSES[player.classIdx];

            updateEnvironmentFrame(dt);
            updatePlayerCombatTimers(dt,cls);
            updatePlayerMovementFrame(dt,cls);
            updatePlayerWeaponSwing(dt);
            updateProjectileFrame(dt);
            updateTransientEffectFrame(dt);
            updateArenaBotFrame(dt);
            updateArmyBattleFrame(dt);
            updateMatchFrame(dt,clockDt);
        }

