        function createFrameState(now,ArenaMatch,ArenaTelemetry) {
            const lastTime=now();
            const arenaMatch=ArenaMatch.create();
            const arenaTelemetry=ArenaTelemetry.create();
            return {lastTime,arenaMatch,arenaTelemetry,telemetrySampleAccumulator:0,matchTimeSeconds:arenaMatch.remaining};
        }

export { createFrameState }; // KTK_MODULE_ONLY
