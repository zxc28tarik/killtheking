        function stepMatchFrame(deps,dt,clockDt) {
            const {ArenaMatch,arenaMatch,KTKNativeArmyMatchFinish,frameUiQueue}=deps;
            // Match Timer, Radar & FPS Counter
            const matchFinished = ArenaMatch.tick(arenaMatch,
                arenaMatch.remaining-clockDt<1e-8?arenaMatch.remaining:clockDt);
            deps.matchTimeSeconds = arenaMatch.remaining;
            deps.renderTimer(ArenaMatch.clock(deps.matchTimeSeconds));
            const nativeArmyWinner=deps.meadowBattleMode&&deps.meadowBattleState&&deps.meadowBattleState.winner;
            KTKNativeArmyMatchFinish.acceptEarlyWin(arenaMatch,nativeArmyWinner);
            if (matchFinished || nativeArmyWinner) deps.showMatchResults();
            frameUiQueue.team();
            if (deps.tabScoreboardHeld && arenaMatch.phase === 'playing') {
                deps.scoreboardRefreshSeconds -= dt;
                if (deps.scoreboardRefreshSeconds <= 0) {
                    frameUiQueue.score();
                    deps.scoreboardRefreshSeconds = 0.15;
                }
            }

            deps.radarRefreshElapsed += dt;
            if (deps.radarRefreshElapsed >= 1 / 30) {
                deps.radarRefreshElapsed %= 1 / 30;
                frameUiQueue.radar();
            }

        }

export { stepMatchFrame }; // KTK_MODULE_ONLY
