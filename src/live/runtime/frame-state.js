        // ============================================================================
        // 13. MAIN GAME LOOP v2.0
        // ============================================================================
        let lastTime = performance.now();
        const arenaMatch = ArenaMatch.create();
        const arenaTelemetry = ArenaTelemetry.create();
        let telemetrySampleAccumulator = 0;
        let matchTimeSeconds = arenaMatch.remaining;
