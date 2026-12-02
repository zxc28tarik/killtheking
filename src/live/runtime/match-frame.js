        function updateMatchFrame(dt,clockDt) {
            // Match Timer, Radar & FPS Counter
            const matchFinished = ArenaMatch.tick(arenaMatch,
                arenaMatch.remaining-clockDt<1e-8?arenaMatch.remaining:clockDt);
            matchTimeSeconds = arenaMatch.remaining;
            setHudText(document.getElementById('hud-timer'),ArenaMatch.clock(matchTimeSeconds));
            const nativeArmyWinner=meadowBattleMode&&meadowBattleState&&meadowBattleState.winner;
            KTKNativeArmyMatchFinish.acceptEarlyWin(arenaMatch,nativeArmyWinner);
            if (matchFinished || nativeArmyWinner) showMatchResults();
            frameUiQueue.team();
            if (tabScoreboardHeld && arenaMatch.phase === 'playing') {
                scoreboardRefreshSeconds -= dt;
                if (scoreboardRefreshSeconds <= 0) {
                    frameUiQueue.score();
                    scoreboardRefreshSeconds = 0.15;
                }
            }

            radarRefreshElapsed += dt;
            if (radarRefreshElapsed >= 1 / 30) {
                radarRefreshElapsed %= 1 / 30;
                frameUiQueue.radar();
            }

        }

