        // BUG24: input state is owned by the active, focused game view.
        function clearPlayerCombatInput(){
            clearKissClassNotice();
            for(const code in keys)keys[code]=false;
            player.isDrawingBow=false;
            player.bowCharge=0;
            player.bowDrawSeconds=0;
            player.isRMBDown=false;
            player.isShielding=false;
            player.shieldParryTime=0;
            document.getElementById('bow-charge-ui').classList.add('hidden');
            document.getElementById('shield-overlay').style.opacity='0';
            document.getElementById('ads-overlay').style.opacity='0';
            document.getElementById('crosshair').style.transform='scale(1)';
            document.getElementById('hud-status-badge').textContent='HAZIR';
            hideLiveScoreboard();
        }
        document.addEventListener('pointerlockchange', () => {
            if (document.pointerLockElement === canvas) {
                if(armyTacticalOpen&&kissArmyReturning)finishArmyTacticalReturn();
                if (arenaMatch.phase === 'paused') {ArenaMatch.resume(arenaMatch);lastTime=performance.now();}
                isGameActive = arenaMatch.phase === 'playing';
                ktkMainMenu.hidden=true;
                ktkMainMenu.setAttribute('aria-hidden','true');
            } else {
                clearPlayerCombatInput();
                if(armyTacticalOpen&&meadowBattleMode&&arenaMatch.phase==='playing'){
                    isGameActive=true;
                    return;
                }
                if (arenaMatch.phase === 'playing') ArenaMatch.pause(arenaMatch);
                isGameActive = false;
                activeWeaponSwing = null;
                if(arenaMatch.phase==='paused')ktkMenuSync();
            }
        });

