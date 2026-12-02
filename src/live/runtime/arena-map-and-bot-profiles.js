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

        // A* grid built once from the castle's existing collision geometry and ramps.
        let navigator = ArenaNavigation.createNavigator(
            colliders, ramps, castleMapData.navigation);
        function switchArenaMap(map) {
            if(!['castle','meadow'].includes(map))throw Error('Invalid arena map');
            if(map===arenaMap)return;
            invalidateIdleScene();
            const selected=map==='castle'?castleMapData:meadowMapData;
            for(const [active,items] of [
                [colliders,selected.colliders],[ramps,selected.ramps],
                [worldMeshes,selected.worldMeshes],[torches,selected.torches],
                [jumpPads,selected.jumpPads],[barrels,selected.barrels]
            ]){active.length=0;active.push(...items);}
            castleMapData.visuals.forEach(obj=>{obj.visible=map==='castle';});
            meadowMapData.visuals.forEach(obj=>{obj.visible=map==='meadow';});
            scene.fog.density=map==='meadow'?.00065:.0046;
            scene.fog.color.setHex(map==='meadow'?0xb9b7a3:0xd9824c);
            skyClouds.forEach(c=>{c.mesh.visible=map==='castle';});
            window.ktkMeadowSkyVisualStatus=()=>({skyRadius:240*skyDomeMesh.scale.x,meadowHalf:meadowSpec.half,mode:arenaMap,visibleClouds:skyClouds.filter(c=>c.mesh.visible).length});
            scene.background.setHex(map==='meadow'?0xb9c5b6:0xd97736);
            // A map toggle must not revive a destroyed barrel or show stale labels.
            syncBarrelVisibility(castleMapData,meadowMapData,map);
            // Build a fresh A* graph against the selected map's actual solids.
            // Old navigator instances must not retain the shared mutable arrays.
            navigator=ArenaNavigation.createNavigator(colliders,ramps,selected.navigation);
            arenaMap=map;
            window.__ktkMeadowLightActive=map==='meadow';
            window.setAtmosphere(currentAtmosphereIdx);
            // New ~1697-unit meadow requires enough draw distance for its edges.
            // The original castle retains its 350-unit camera clip.
            camera.far=map==='meadow'?2400:350;
            camera.updateProjectionMatrix();
            // Scale atmosphere, not sun or physical map geometry.
            if(skyDomeMesh) skyDomeMesh.scale.setScalar(
                map==='meadow'?Math.max(8,meadowSpec.half/90):1);
            activeArenaFogMultiplier=map==='meadow'?.12:1;
            scene.fog.density=ATMOSPHERES[currentAtmosphereIdx].fogDensity*
                activeArenaFogMultiplier;
            // OPT26: reactivated map matrices must be current even before the
            // first rendered frame (e.g. immediate raycasts and spawn checks).
            scene.updateMatrixWorld(true);
        }

        // AK-MAP-01 — SIEGE IS A MAP VARIANT OF THE ORIGINAL G5.4 / KRUNKER ENGINE.
        // No separate FPS camera, no different weapon models, no alternate combat simulator.
        const nativeSiegeOriginalSouthVisual=castleMapData.visuals.find(m=>m.isMesh&&
          Math.abs(m.position.x)<.01&&Math.abs(m.position.z+42)<.01&&
          m.geometry?.parameters?.width===88&&m.geometry?.parameters?.height===7);
        const nativeSiegeOriginalSouthCollider=castleMapData.colliders.find(b=>
          Math.abs(b.minX+44)<.01&&Math.abs(b.maxX-44)<.01&&
          Math.abs(b.minZ+44.5)<.01&&Math.abs(b.maxZ+39.5)<.01);
        if(!nativeSiegeOriginalSouthVisual||!nativeSiegeOriginalSouthCollider)
          throw Error('Cannot locate original G5.4 castle south wall for siege map variant');
        // Inner keep gets a genuine 16m north postern only in siege.
        const nativeSiegeOriginalNorthVisual=castleMapData.visuals.find(m=>m.isMesh&&
          Math.abs(m.position.x)<.01&&Math.abs(m.position.z-42)<.01&&
          m.geometry?.parameters?.width===88&&m.geometry?.parameters?.height===7);
        const nativeSiegeOriginalNorthCollider=castleMapData.colliders.find(b=>
          Math.abs(b.minX+44)<.01&&Math.abs(b.maxX-44)<.01&&
          Math.abs(b.minZ-39.5)<.01&&Math.abs(b.maxZ-44.5)<.01);
        if(!nativeSiegeOriginalNorthVisual||!nativeSiegeOriginalNorthCollider)
          throw Error('AK25: G5.4 inner keep north wall not found');
