        // ============================================================================
        // 6. PLAYER STATE & KRUNKER SLIDE-HOPPING / ABILITY MECHANICS
        // ============================================================================
        // Declared before initial selectClass(3) to avoid pre-init TDZ.
        let arenaClock = 0;
        const player = createPlayerState(THREE,ArenaCharacterMotion);

        const keys = {};
        let activeWeaponSwing = null;
        let pendingMusketReload = null;
        let damageOverlayTimeout = null;
        let lastWeaponSwingRaycasts = 0;
