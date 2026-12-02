        // BUG24: input state is owned by the active, focused game view.
        function clearPlayerCombatInput(){
            return resetFocusedPlayerInput({player,keys,document,clearKissClassNotice,hideLiveScoreboard});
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

