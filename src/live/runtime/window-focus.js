        function suspendUnfocusedGame(){
            return suspendGameForWindowFocus({clearPlayerCombatInput,kissArmyBlockedKeys,kissArmyReturnMessage,arenaMatch,armyTacticalOverlay,ArenaMatch,document,canvas,ktkMenuSync,
                set kissArmyReturning(value){kissArmyReturning=value;},
                set armyTacticalOpen(value){armyTacticalOpen=value;},
                set isGameActive(value){isGameActive=value;},
                set activeWeaponSwing(value){activeWeaponSwing=value;}});
        }
        window.addEventListener('blur',suspendUnfocusedGame);
        document.addEventListener('visibilitychange',()=>{
            if(document.hidden)suspendUnfocusedGame();
        });

