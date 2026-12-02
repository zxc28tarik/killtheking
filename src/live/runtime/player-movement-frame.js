        const playerMovementDependencies={player,keys,THREE,frameForward,frameRight,frameMove,frameUp,document,frameUiQueue,
            get isGameActive(){return isGameActive;},
            adjustPlayerHeight:(...args)=>adjustPlayerHeight(...args),
            resolvePlayerCollisions:(...args)=>resolvePlayerCollisions(...args),
            setHudText:(...args)=>setHudText(...args),setHudClass:(...args)=>setHudClass(...args),
            updatePlayerCameraFrame:(...args)=>updatePlayerCameraFrame(...args),
            updatePlayerViewmodelFrame:(...args)=>updatePlayerViewmodelFrame(...args),
            updateFieldPlayerLoadoutVisual:()=>updateFieldPlayerLoadoutVisual()};
        function updatePlayerMovementFrame(dt,cls) {
            return stepPlayerMovement(playerMovementDependencies,dt,cls);
        }

