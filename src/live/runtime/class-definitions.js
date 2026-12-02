        // ============================================================================
        // 2. WEAPON & CLASS DEFINITIONS v2.0 (1600s ERA)
        // ============================================================================
        const CLASSES = [
            {
                id: 0,
                key: '1',
                name: 'ŞÖVALYE (KILIÇ & KALKAN)',
                weaponName: 'Çelik Kılıç',
                ammoText: 'SINIRSIZ (KILIÇ)',
                tipText: 'Sağ Tık (Basılı): Kalkan Blok | [F] veya Kalkan+Sol Tık: Kalkan Çarpması',
                speed: 112,
                maxHp: 130,
                type: 'melee',
                range: 5.5,
                damage: 20,
                headshotDamage: 30,
                cooldown: 0.34,
                svgIcon: `<svg width="95" height="26" viewBox="0 0 100 30" fill="none"><path d="M10 15H75L88 15L75 11H10V15Z" fill="#E5E7EB"/><path d="M22 6V24H27V6H22Z" fill="#F59E0B"/><rect x="6" y="12" width="16" height="6" fill="#78350F"/><circle cx="5" cy="15" r="4" fill="#F59E0B"/></svg>`
            },
            {
                id: 1,
                key: '2',
                name: 'PİYADE (MOMENTUM KARGI)',
                weaponName: 'Kargı',
                ammoText: 'HIZ HASARLI (KARGI)',
                tipText: 'Pasif: Hızlandıkça Hasar Katlanır! | Sağ Tık / [F]: Kargı Hücumu',
                speed: 104,
                maxHp: 110,
                type: 'melee',
                range: 8.2,
                damage: 35,
                headshotDamage: 52.5,
                cooldown: 0.44,
                svgIcon: `<svg width="110" height="24" viewBox="0 0 110 26" fill="none"><rect x="4" y="11" width="80" height="4" fill="#92400E"/><polygon points="84,7 106,13 84,19" fill="#E5E7EB"/><rect x="78" y="9" width="6" height="8" fill="#DC2626"/></svg>`
            },
            {
                id: 2,
                key: '3',
                name: 'OKÇU (GERİLEBİLİR YAY)',
                weaponName: 'Uzun Yay',
                ammoText: 'SINIRSIZ (OK)',
                tipText: '🏹 Atıştan sonra 1sn toparlan • 2sn ger • 3sn tam güç | [F]: Hançer',
                speed: 108,
                maxHp: 100,
                type: 'bow',
                range: 110,
                damage: 23,
                headshotDamage: 34.5,
                cooldown: 4,
                svgIcon: `<svg width="90" height="28" viewBox="0 0 90 32" fill="none"><path d="M35 2C55 8 55 24 35 30" stroke="#92400E" stroke-width="4" fill="none"/><line x1="35" y1="2" x2="35" y2="30" stroke="#E5E7EB" stroke-width="1.5"/><line x1="20" y1="16" x2="72" y2="16" stroke="#D97706" stroke-width="2.5"/><polygon points="72,12 82,16 72,20" fill="#E5E7EB"/></svg>`
            },
            {
                id: 3,
                key: '4',
                name: 'TÜFEKÇİ (1600 MUSKET)',
                weaponName: 'Çakmaklı Tüfek',
                ammoText: '1 / 1 (BARUT)',
                tipText: 'Sağ Tık: Zoom (ADS) | [R]: Barut Doldur | [F]: Süngü / Hançer Darbesi',
                speed: 96,
                maxHp: 100,
                type: 'hitscan',
                range: 150,
                damage: 90,
                headshotDamage: 135,
                cooldown: 15,
                reloadTime: 15,
                svgIcon: `<svg width="115" height="26" viewBox="0 0 115 28" fill="none"><rect x="28" y="9" width="82" height="4" fill="#9CA3AF"/><path d="M6 22L28 13H65V17H32L14 25H6V22Z" fill="#78350F"/><rect x="36" y="5" width="7" height="5" fill="#D1D5DB"/></svg>`
            }
        ];

