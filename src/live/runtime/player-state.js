        // ============================================================================
        // 6. PLAYER STATE & KRUNKER SLIDE-HOPPING / ABILITY MECHANICS
        // ============================================================================
        // Declared before initial selectClass(3) to avoid pre-init TDZ.
        let arenaClock = 0;
        const player = {
            pos: new THREE.Vector3(0, 2.5, 28),
            vel: new THREE.Vector3(0, 0, 0),
            yaw: 0,
            pitch: 0,
            standHeight: 2.35,
            crouchHeight: 1.35,
            currentHeight: 2.35,
            radius: 0.75,
            onGround: false,
            isSliding: false,
            isThirdPerson: false,
            walkCycle: 0,
            // TPS pose is visual-only; movement/collisions stay in player physics.
            tpsMotionState: ArenaCharacterMotion.createState(),
            hp: 100,
            maxHp: 100,
            classIdx: 3, // Starts as 1600 Musketeer
            ammo: 1,
            isReloading: false,
            reloadTimer: 0,
            attackCooldown: 0,
            attackAnimTime: 0,
            comboStep: 0,
            // Bow drawing
            isDrawingBow: false,
            bowCharge: 0,
            bowDrawSeconds: 0,
            // Persistent across mid-round class switches: switching cannot reload early.
            lastBowShotAt: -Infinity,
            lastMusketShotAt: -Infinity,
            // Right-Click / Secondary Ability States
            isRMBDown: false,
            isShielding: false,
            shieldParryTime: 0,
            shieldParryCooldown: 0,
            parries: 0,
            abilityCooldown: 0,
            quickMeleeTime: 0,
            // Camera Feel (Sway & Shake)
            swayX: 0,
            swayY: 0,
            shakeIntensity: 0,
            weaponKick: 0,
            weaponTilt: 0,
            cameraImpactPitch: 0,
            cameraImpactYaw: 0,
            // Stats
            kills: 0,
            deaths: 0,
            streak: 0,
            bhopChain: 0
        };

        const keys = {};
        let activeWeaponSwing = null;
        let pendingMusketReload = null;
        let damageOverlayTimeout = null;
        let lastWeaponSwingRaycasts = 0;
