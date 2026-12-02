        const inactiveMapMatrixGate=createInactiveMapMatrixGate(THREE,scene,[
            {name:'castle',roots:castleMapData.visuals,inactive:()=>arenaMap!=='castle'},
            {name:'meadow',roots:meadowMapData.visuals,inactive:()=>arenaMap!=='meadow'},
            {name:'siege',roots:[nativeSiegeParts],inactive:()=>!nativeSiegeCastleEnabled}
        ]);
        window.ktkInactiveMapMatrixStatus=()=>inactiveMapMatrixGate.status();

