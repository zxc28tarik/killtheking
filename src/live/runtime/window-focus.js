        function suspendUnfocusedGame(){
            clearPlayerCombatInput();
            kissArmyBlockedKeys.clear();kissArmyReturning=false;kissArmyReturnMessage.hidden=true;
            if (arenaMatch.phase !== 'playing') return;
            armyTacticalOpen=false;
            armyTacticalOverlay.classList.add('hidden');
            ArenaMatch.pause(arenaMatch);
            isGameActive=false;
            activeWeaponSwing=null;
            if(document.pointerLockElement===canvas&&document.exitPointerLock)
                document.exitPointerLock();
        }
        window.addEventListener('blur',suspendUnfocusedGame);
        document.addEventListener('visibilitychange',()=>{
            if(document.hidden)suspendUnfocusedGame();
        });

