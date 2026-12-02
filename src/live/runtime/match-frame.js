        const matchFrameDependencies={ArenaMatch,arenaMatch,KTKNativeArmyMatchFinish,frameUiQueue,
            get matchTimeSeconds(){return matchTimeSeconds;},set matchTimeSeconds(value){matchTimeSeconds=value;},
            get meadowBattleMode(){return meadowBattleMode;},get meadowBattleState(){return meadowBattleState;},
            get tabScoreboardHeld(){return tabScoreboardHeld;},
            get scoreboardRefreshSeconds(){return scoreboardRefreshSeconds;},set scoreboardRefreshSeconds(value){scoreboardRefreshSeconds=value;},
            get radarRefreshElapsed(){return radarRefreshElapsed;},set radarRefreshElapsed(value){radarRefreshElapsed=value;},
            renderTimer:value=>setHudText(document.getElementById('hud-timer'),value),
            showMatchResults:()=>showMatchResults()};
        function updateMatchFrame(dt,clockDt) {
            return stepMatchFrame(matchFrameDependencies,dt,clockDt);
        }

