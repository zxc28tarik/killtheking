        function resetPlayerMotionState(player,ArenaCharacterMotion) {
            player.vel.set(0,0,0);
            player.currentHeight=player.standHeight;
            player.onGround=false;
            player.isSliding=false;
            player.bhopChain=0;
            player.walkCycle=0;
            player.tpsMotionState=ArenaCharacterMotion.createState();
        }

        function resetPlayerTransientCombatState(player) {
            Object.assign(player,{attackAnimTime:0,isDrawingBow:false,bowCharge:0,bowDrawSeconds:0,
                isRMBDown:false,isShielding:false,shieldParryTime:0,lastFieldSwordAt:-Infinity,swayX:0,swayY:0,
                shakeIntensity:0,weaponKick:0,weaponTilt:0,cameraImpactPitch:0,cameraImpactYaw:0});
        }

        function resetPlayerRoundData(player,keys) {
            Object.assign(player,{kills:0,deaths:0,streak:0,parries:0,ammo:1,
                lastBowShotAt:-Infinity,lastMusketShotAt:-Infinity,isReloading:false,reloadTimer:0,
                lastReloadStep:1,attackCooldown:0,abilityCooldown:0,quickMeleeTime:0,
                shieldParryCooldown:0,comboStep:0});
            Object.keys(keys).forEach(key=>{keys[key]=false;});
        }

export { resetPlayerMotionState, resetPlayerTransientCombatState, resetPlayerRoundData }; // KTK_MODULE_ONLY
