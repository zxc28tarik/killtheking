        const frameForward=new THREE.Vector3(),frameRight=new THREE.Vector3(),
            frameMove=new THREE.Vector3(),frameUp=new THREE.Vector3(0,1,0),
            frameCamBack=new THREE.Vector3(),barrelProjection=new THREE.Vector3();
        const framePipeline=createFramePipeline({
            player,classes:CLASSES,
            advanceClock:dt=>{arenaClock+=dt;},
            onParryEnd:()=>{document.getElementById('hud-status-badge').textContent='🛡️ KALKAN AÇIK';},
            environment:dt=>updateEnvironmentFrame(dt),
            combatTimers:(dt,cls)=>updatePlayerCombatTimers(dt,cls),
            movement:(dt,cls)=>updatePlayerMovementFrame(dt,cls),
            weaponSwing:dt=>updatePlayerWeaponSwing(dt),
            projectiles:dt=>updateProjectileFrame(dt),
            effects:dt=>updateTransientEffectFrame(dt),
            arenaBots:dt=>updateArenaBotFrame(dt),
            armyBattle:dt=>updateArmyBattleFrame(dt),
            match:(dt,clockDt)=>updateMatchFrame(dt,clockDt)
        });
        function updateGame(dt,clockDt=dt) {
            return framePipeline(dt,clockDt);
        }

