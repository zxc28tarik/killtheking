        // Simulation orchestration has no browser or global game-state dependency.
        function createFramePipeline(deps) {
            return function stepFrame(dt,clockDt=dt) {
                deps.advanceClock(dt);
                const player=deps.player;
                if (player.shieldParryTime > 0) {
                    player.shieldParryTime = Math.max(0, player.shieldParryTime - dt);
                    if (player.shieldParryTime === 0 && player.isShielding) deps.onParryEnd();
                }
                player.shieldParryCooldown = Math.max(0, player.shieldParryCooldown - dt);
                const cls = deps.classes[player.classIdx];
                deps.environment(dt);
                deps.combatTimers(dt,cls);
                deps.movement(dt,cls);
                deps.weaponSwing(dt);
                deps.projectiles(dt);
                deps.effects(dt);
                deps.arenaBots(dt);
                deps.armyBattle(dt);
                deps.match(dt,clockDt);
            };
        }

export { createFramePipeline }; // KTK_MODULE_ONLY
