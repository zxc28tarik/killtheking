        // ============================================================================
        // 7. DISTINCT AI MEDIEVAL BOTS v2.0 (Knights, Pikemen, Tower Archers, Musketeers)
        // ============================================================================
        const BOT_PROFILES = [
            { name: 'Şövalye_34', role: 'knight', weapon: 'Kılıç & Kalkan', color: 0xb91c1c, range: 3.9, speed: 9.8, damage: 20, preferWall: false },
            { name: 'Ahmet_1600', role: 'musket', weapon: 'Tüfek', color: 0x78350f, range: 34.0, speed: 7.4, damage: 90, preferWall: true },
            { name: 'Mızraklı_Kurt', role: 'pikeman', weapon: 'Kargı', color: 0x1d4ed8, range: 5.8, speed: 10.4, damage: 35, preferWall: false },
            { name: 'Okçu_Reis', role: 'archer', weapon: 'Uzun Yay', color: 0x15803d, range: 32.0, speed: 8.2, damage: 23, preferWall: true },
            { name: 'Kara_Şövalye', role: 'knight', weapon: 'Çelik Kılıç', color: 0x374151, range: 3.9, speed: 9.5, damage: 20, preferWall: false },
            { name: 'Yeniçeri_Ali', role: 'musket', weapon: 'Tüfek', color: 0x991b1b, range: 30.0, speed: 7.8, damage: 90, preferWall: false }
        ];

        const COURTYARD_SPAWNS = [
            new THREE.Vector3(-24, 2, -20),
            new THREE.Vector3(24, 2, -20),
            new THREE.Vector3(-25, 2, 20),
            new THREE.Vector3(25, 2, 20),
            new THREE.Vector3(0, 2, -16)
        ];

        const RAMPART_SPAWNS = [
            new THREE.Vector3(-39, 9, -10),
            new THREE.Vector3(39, 9, 10),
            new THREE.Vector3(0, 9, 40),
            new THREE.Vector3(-18, 9, -40),
            new THREE.Vector3(18, 9, -40)
        ];

