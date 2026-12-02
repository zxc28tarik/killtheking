        let nativeSiegeCastleEnabled=false;
        const nativeSiegeWallBoxes=[
          nativeSiegeAabb(-26,3.5,-42,36,7,5),
          nativeSiegeAabb(26,3.5,-42,36,7,5)
        ];
        // Real siege-only world geometry, not another FPS or gameplay mode.
        const nativeSiegeExpansionV25=KTKSiegeExpansionV25.install(
          THREE,document,nativeSiegeParts,nativeSiegeMesh,nativeSiegeAabb,
          {stone:nativeSiegeStone,wood:nativeSiegeWood,gate:nativeSiegeGateMat});
        nativeSiegeWallBoxes.push(...nativeSiegeExpansionV25.wallBoxes);
        // AK26 layered physical fortification — same original siege actor
        // collision, world raycast, and G5.4 squad navigation authority.
        const nativeSiegeDefenseV26=KTKSiegeFortificationV26.install(
          THREE,nativeSiegeParts,nativeSiegeMesh,nativeSiegeAabb,
          {stone:nativeSiegeStone,wood:nativeSiegeWood});
        nativeSiegeWallBoxes.push(...nativeSiegeDefenseV26.wallBoxes);
        // AK31: real interior/casemate collision, projectile cover and navigation.
        const nativeSiegeInteriorV31=KTKSiegeInteriorV31.install(
          THREE,nativeSiegeParts,nativeSiegeMesh,nativeSiegeAabb,
          {stone:nativeSiegeStone,wood:nativeSiegeWood});
        nativeSiegeWallBoxes.push(...nativeSiegeInteriorV31.wallBoxes);
        // OPT-06 KU2: draw-only regional batching of the three IMMOBILE
