        function resetFocusedPlayerInput(deps){
            const {player,keys,document,clearKissClassNotice,hideLiveScoreboard}=deps;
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

        function suspendGameForWindowFocus(deps){
            const {clearPlayerCombatInput,kissArmyBlockedKeys,kissArmyReturnMessage,arenaMatch,armyTacticalOverlay,ArenaMatch,document,canvas,ktkMenuSync}=deps;
            clearPlayerCombatInput();
            kissArmyBlockedKeys.clear();deps.kissArmyReturning=false;kissArmyReturnMessage.hidden=true;
            if (arenaMatch.phase !== 'playing') return;
            deps.armyTacticalOpen=false;
            armyTacticalOverlay.classList.add('hidden');
            ArenaMatch.pause(arenaMatch);
            deps.isGameActive=false;
            deps.activeWeaponSwing=null;
            // No pointerlockchange is emitted if the tactical map already released it.
            ktkMenuSync();
            if(document.pointerLockElement===canvas&&document.exitPointerLock)
                document.exitPointerLock();
        }

export { resetFocusedPlayerInput, suspendGameForWindowFocus }; // KTK_MODULE_ONLY
