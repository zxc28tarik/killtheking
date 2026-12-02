        // BUG30: derive live standings from the active army, not dormant arena bots.
        function armyLiveScoreRows(state,playerDeaths){
            const rows=state.squads.map(s=>({
                name:(s.team==='blue'?'🔵 ':'🔴 ')+s.name,
                kills:s.kills,deaths:s.startCount-s.alive,isPlayer:false
            }));
            rows.push({name:'★ Sen (bireysel)',kills:state.playerKills,deaths:playerDeaths,isPlayer:true});
            rows.sort((a,b)=>b.kills-a.kills||a.deaths-b.deaths);
            return rows;
        }
        // OPT15: persistent rows, update only changed text/classes. The row
        // order and all labels remain exactly the original scoreboard values.
        function syncLiveScoreRows(table,rows,doc){
            while(table.children.length>rows.length)table.lastElementChild.remove();
            for(let i=0;i<rows.length;i++){
                const entry=rows[i];
                let row=table.children[i];
                if(!row){
                    row=doc.createElement('div');
                    for(let j=0;j<5;j++){
                        const cell=doc.createElement('span');
                        cell.className='match-live-cell';row.appendChild(cell);
                    }
                    table.appendChild(row);
                }
                const className='match-live-row'+(entry.isPlayer?' is-player':'');
                if(row.className!==className)row.className=className;
                for(let j=0;j<5;j++){
                    const cell=row.children[j],value=String(entry.values[j]);
                    if(cell.textContent!==value)cell.textContent=value;
                }
            }
        }
        function renderLiveScoreboard() {
            if (!tabScoreboardHeld || arenaMatch.phase !== 'playing') return;
            const army=meadowBattleMode&&meadowBattleState;
            document.getElementById('match-live-actor-label').textContent=army?'BİRLİK / OYUNCU':'OYUNCU';
            document.getElementById('match-live-hint').textContent=army?
                'Bölükler ve bireysel oyuncu verisi • Savaş sonucu aktif hedef kurallarına bağlıdır':
                'En çok öldürme kazanır • Eşitlikte az ölüm öne geçer';
            if(army){
                const alive=team=>army.squads.reduce((n,s)=>n+(s.team===team?s.alive:0),0);
                document.getElementById('match-live-mode').textContent=nativeSiegeMode?'KALE KUŞATMASI':'MEYDAN SAVAŞI';
                const summary=document.getElementById('match-live-team-score');
                summary.classList.remove('hidden');
                summary.textContent='MAVİ '+alive('blue')+' — '+alive('red')+' KIRMIZI • Hayatta kalan asker';
                syncLiveScoreRows(liveScoreboardTable,armyLiveScoreRows(army,player.deaths).map((entry,i)=>({
                    isPlayer:entry.isPlayer,values:[i+1,entry.name,entry.kills,entry.deaths,
                        (entry.kills/Math.max(1,entry.deaths)).toFixed(2)]
                })),document);
                liveScoreboardOverlay.classList.remove('hidden');
                liveScoreboardOverlay.setAttribute('aria-hidden','false');
                return;
            }
            const standings = ArenaMatch.leaderboard(player, bots);
            document.getElementById('match-live-mode').textContent =
                arenaMode === 'tdm' ? 'TAKIM SAVAŞI • 4v3' : 'SERBEST ARENA';
            const teamLiveScore = document.getElementById('match-live-team-score');
            teamLiveScore.classList.toggle('hidden',arenaMode !== 'tdm');
            if (arenaMode === 'tdm') {
                const points = ArenaTeams.scores(arenaMode,player,bots);
                teamLiveScore.textContent = 'MAVİ '+points.blue+' — '+points.red+' KIRMIZI';
            }
            syncLiveScoreRows(liveScoreboardTable,standings.map(entry=>{
                const team=entry.isPlayer?ArenaTeams.PLAYER_TEAM:ArenaTeams.teamForBot(Number(entry.id.slice(4)));
                const values=[entry.rank,entry.name,entry.kills,entry.deaths,entry.kd.toFixed(2)].map(value=>
                    arenaMode==='tdm'&&value===entry.name?(team==='blue'?'🔵 ':'🔴 ')+entry.name:String(value));
                return {isPlayer:entry.isPlayer,values};
            }),document);
            liveScoreboardOverlay.classList.remove('hidden');
            liveScoreboardOverlay.setAttribute('aria-hidden', 'false');
        }

