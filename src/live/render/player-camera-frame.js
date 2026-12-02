        const playerCameraDependencies={player,camera,THREE,frameCamBack,frameUp,colliders,playerClassModels,
            get gameSettings(){return gameSettings;},get playerCharGroup(){return playerCharGroup;},
            get lastProjectedFov(){return lastProjectedFov;},set lastProjectedFov(value){lastProjectedFov=value;},
            thirdPersonCameraFraction:(...args)=>thirdPersonCameraFraction(...args),
            applyPlayerTpsMotion:(...args)=>applyPlayerTpsMotion(...args)};
        function updatePlayerCameraFrame(dt,displaySpeed,wantsSlide,safeGroundTravel) {
            return stepPlayerCamera(playerCameraDependencies,dt,displaySpeed,wantsSlide,safeGroundTravel);
        }

