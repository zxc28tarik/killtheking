        // BUG17/18: reset the physical life independently of round-only weapon clocks.
        function resetPlayerLifeMotion() {
            player.vel.set(0,0,0);
            player.currentHeight=player.standHeight;
            player.onGround=false;
            player.isSliding=false;
            player.bhopChain=0;
            player.walkCycle=0;
            player.tpsMotionState=ArenaCharacterMotion.createState();
            activeWeaponSwing=null;
            lastWeaponSwingRaycasts=0;
            Object.assign(player,{attackAnimTime:0,isDrawingBow:false,bowCharge:0,bowDrawSeconds:0,
                isRMBDown:false,isShielding:false,shieldParryTime:0,lastFieldSwordAt:-Infinity,swayX:0,swayY:0,
                shakeIntensity:0,weaponKick:0,weaponTilt:0,cameraImpactPitch:0,cameraImpactYaw:0});
            impactHoldSeconds=0;
        }

        function resetPlayerCombatHud() {
            for(const id of ['bow-charge-ui'])document.getElementById(id).classList.add('hidden');
            for(const id of ['shield-overlay','ads-overlay','damage-overlay','hitmarker'])
                document.getElementById(id).style.opacity='0';
            document.getElementById('crosshair').style.transform='scale(1)';
            document.getElementById('hud-status-badge').textContent='HAZIR';
            document.getElementById('hud-slide-indicator').textContent='';
            document.getElementById('bow-charge-fill').style.width='0%';
            clearTimeout(damageOverlayTimeout);damageOverlayTimeout=null;
            clearTimeout(hitmarkerTimeout);hitmarkerTimeout=null;
            clearTimeout(impactTextTimeout);impactTextTimeout=null;
            impactTextEl.textContent='';
            impactVignetteEl.className='impact-vignette';
            muzzleLight.intensity=0;
        }

        function respawnPlayerAt(spawn) {
            resetPlayerLifeMotion();
            player.hp=player.maxHp;
            player.pos.set(spawn.x,spawn.y+player.currentHeight,spawn.z);
            resetPlayerCombatHud();
        }

        function resetPlayerRoundState() {
            clearTimeout(pendingMusketReload);pendingMusketReload=null;
            Object.assign(player,{kills:0,deaths:0,streak:0,parries:0,ammo:1,
                lastBowShotAt:-Infinity,lastMusketShotAt:-Infinity,isReloading:false,reloadTimer:0,
                lastReloadStep:1,attackCooldown:0,abilityCooldown:0,quickMeleeTime:0,
                shieldParryCooldown:0,comboStep:0});
            Object.keys(keys).forEach(key=>{keys[key]=false;});
            document.getElementById('reload-indicator').classList.add('hidden');
            document.getElementById('reload-bar-fill').style.width='0%';
            document.getElementById('reload-stage-text').textContent='1/3 BARUT DÖKÜLÜYOR...';
            for(const id of ['medal-container','score-popup-container'])document.getElementById(id).replaceChildren();
        }

