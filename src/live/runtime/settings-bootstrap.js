

        // Browser file:// storage may be blocked; use defaults without crashing.
        const arenaSettingsStore = (() => {
            try { return window.localStorage; } catch (_) { return null; }
        })();
        let gameSettings = ArenaSettings.load(arenaSettingsStore);
        // YT-01B: explicit resolution presets, even at DPR=1. High remains identical.
        function ktkQualityPixelRatio(quality,dpr){
            const base=ArenaSettings.pixelRatio(quality,dpr);
            const scale=quality==='low'?.75:quality==='medium'?.9:1;
            return Math.max(.5,base*scale);
        }
