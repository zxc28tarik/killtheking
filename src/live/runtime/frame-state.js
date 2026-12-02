        // ============================================================================
        // 13. MAIN GAME LOOP v2.0
        // ============================================================================
        const initialFrameState=createFrameState(()=>performance.now(),ArenaMatch,ArenaTelemetry);
        let {lastTime,telemetrySampleAccumulator,matchTimeSeconds}=initialFrameState;
        const {arenaMatch,arenaTelemetry}=initialFrameState;
