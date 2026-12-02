        function sampleArenaFrameTelemetry(dt) {
            // Observations every game-time second; pausing stops updateGame entirely.
            // Sampling is measurement-only: never influences targeting or damage.
            telemetrySampleAccumulator += dt;
            if (telemetrySampleAccumulator >= 1) {
                ArenaTelemetry.sampleTargets(arenaTelemetry, bots);
                telemetrySampleAccumulator -= 1;
            }
        }

