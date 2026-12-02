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
            meadowLightActive=map==='meadow';
            window.__ktkMeadowLightActive=meadowLightActive;
            setAtmosphere(currentAtmosphereIdx);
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

