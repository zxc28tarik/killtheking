        const teamHud = document.getElementById('hud-team-score');
        const teamResults = document.getElementById('match-team-results');
        let tabScoreboardHeld = false;
        let scoreboardRefreshSeconds = 0;

        function hideLiveScoreboard() {
            tabScoreboardHeld = false;
            liveScoreboardOverlay.classList.add('hidden');
            liveScoreboardOverlay.setAttribute('aria-hidden', 'true');
        }

        let lastTeamHud = '';
        function renderTeamHUD() {
            const enabled = arenaMode === 'tdm' && !meadowBattleMode;
            teamHud.classList.toggle('hidden',!enabled);
            if (!enabled) {
                lastTeamHud = '';
                return;
            }
            const scores = ArenaTeams.scores(arenaMode,player,bots);
            const key = scores.blue+':'+scores.red;
            if (key !== lastTeamHud) {
                document.getElementById('hud-team-blue').textContent = scores.blue;
                document.getElementById('hud-team-red').textContent = scores.red;
                lastTeamHud = key;
            }
        }
        function updateTeamAppearance() {
            bots.forEach(bot => {
                const label = bot.label.firstElementChild;
                if (label) label.style.color = arenaMode !== 'tdm' ? ''
                    : botTeam(bot) === 'blue' ? '#7dd3fc' : '#fda4af';
            });
        }

