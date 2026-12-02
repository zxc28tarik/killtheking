        document.getElementById('match-replay-btn').addEventListener('click', () => {
            resetFreeForAllRound();
            isGameActive = true;
            if (canvas.requestPointerLock) canvas.requestPointerLock();
        });
        // Optional local diagnostic export after a round; no network or gameplay mutation.
        document.getElementById('match-qa-export-btn').addEventListener('click', () => {
            if (arenaMatch.phase !== 'results' || !arenaMatch.result) return;
            const report = {
                schema: 'killtheking-match-qa-v2',
                mode: arenaMode,
                renderPerformance: window.krunkerPerformanceReport(),
                matchResult: arenaMatch.result,
                metrics: window.krunkerArenaBalanceReport()
            };
            const blob = new Blob([JSON.stringify(report, null, 2)],
                {type:'application/json'});
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = 'KillTheKing_' + arenaMode.toUpperCase() + '_QA_' +
                Math.round(arenaMatch.durationSeconds / 60) + 'min.json';
            document.body.appendChild(link);
            link.click();
            link.remove();
            setTimeout(() => URL.revokeObjectURL(url), 1000);
        });
