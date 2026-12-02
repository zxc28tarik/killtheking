        let isGameActive = false;
        let arenaMode = 'ffa'; // Default stays the approved everyone-vs-everyone mode.
        let arenaMap = 'castle'; // Original castle remains the default.
        let meadowBattleMode = false; // Existing native G5.4 army gameplay.
        let nativeSiegeMode = false; // SAME gameplay, castle siege map + equipment.
        let meadowBattleState = null;
        let meadowBattleVisual = null;
        let meadowBattleHudTimer = 0;
        // The player's selected class chooses their *own* blue troop unit.
        const armyTypeByClass=['sword','pike','bow','musket'];
        let meadowArmySelectedOrder='hold';

