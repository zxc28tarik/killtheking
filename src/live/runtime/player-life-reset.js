        // BUG17/18: reset the physical life independently of round-only weapon clocks.
        function resetPlayerLifeMotion() {
            resetPlayerMotionState(player,ArenaCharacterMotion);
            activeWeaponSwing=null;
            lastWeaponSwingRaycasts=0;
            resetPlayerTransientCombatState(player);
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
            resetPlayerRoundData(player,keys);
            document.getElementById('reload-indicator').classList.add('hidden');
            document.getElementById('reload-bar-fill').style.width='0%';
            document.getElementById('reload-stage-text').textContent='1/3 BARUT DÖKÜLÜYOR...';
            for(const id of ['medal-container','score-popup-container'])document.getElementById(id).replaceChildren();
        }

