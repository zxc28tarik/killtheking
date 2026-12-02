        const armyBattleOwnLabel=document.getElementById('meadow-army-own-name');
        const armyBattleOwnStatus=document.getElementById('meadow-army-own-status');
        function currentSquad(){
            return meadowBattleState?.squads[meadowBattleState.playerSquadId]||null;
        }
        function canUsePersonalCommands(report=false){
            if(!meadowBattleMode||!meadowBattleState||arenaMatch.phase!=='playing')return false;
            if(ArenaArmyBattle.personalCommandAvailable(meadowBattleState))return true;
            if(report)addScorePopup('Birliğin yok oldu · Bireysel savaş sürüyor','text-amber-300');
            return false;
        }
        function issuePlayerOrder(order){
            if(!canUsePersonalCommands(true))return false;
            const ok=ArenaArmyBattle.issueOrder(meadowBattleState,meadowBattleState.playerSquadId,order);
            if(ok){meadowArmySelectedOrder=order;refreshMeadowArmyHud();}
            return ok;
        }
        function changeArmyFormation(formation){
            if(!canUsePersonalCommands(true))return false;
            const ok=ArenaArmyBattle.setFormation(meadowBattleState,meadowBattleState.playerSquadId,formation);
            if(ok)refreshMeadowArmyHud();
            return ok;
        }
        function changeArmyFire(mode){
            if(!canUsePersonalCommands(true))return false;
            const ok=ArenaArmyBattle.setFireMode(meadowBattleState,meadowBattleState.playerSquadId,mode);
            if(ok)refreshMeadowArmyHud();
            return ok;
        }
        function setArmyFrontage(delta){
            if(!canUsePersonalCommands(true))return false;
            const s=currentSquad();if(!s)return false;
            const value=Math.min(s.startCount,Math.max(2,(s.frontage||
                (s.formation==='line'?12:s.formation==='shield'?10:s.formation==='column'?3:6))+delta));
            const ok=ArenaArmyBattle.setFrontage(meadowBattleState,s.id,value);
            if(ok){refreshMeadowArmyHud();}return ok;
        }
        function setArmyDepth(value){
            if(!canUsePersonalCommands(true))return false;
            const s=currentSquad();if(!s)return false;
            const ok=ArenaArmyBattle.setDepthScale(meadowBattleState,s.id,value);
            if(ok){refreshMeadowArmyHud();}return ok;
        }
        function setArmySpacing(value){
            if(!canUsePersonalCommands(true))return false;
            const ok=ArenaArmyBattle.setSpacing(meadowBattleState,meadowBattleState.playerSquadId,value);
            if(ok)refreshMeadowArmyHud();
            return ok;
        }
