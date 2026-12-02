        const environmentFrameDependencies={muzzleLight,skyClouds,torches,barrels,player,barrelProjection,camera,THREE,
            get particles(){return particles;},
            admitParticle:()=>admitParticle(),acquireEffectCube:(...args)=>acquireEffectCube(...args),
            restoreBarrel:(...args)=>restoreBarrel(...args),now:()=>performance.now(),random:()=>Math.random(),viewport:window};
        function updateEnvironmentFrame(dt) {
            return stepEnvironmentFrame(environmentFrameDependencies,dt);
        }

