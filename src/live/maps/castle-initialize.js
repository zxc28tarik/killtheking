        buildCastleArena();
        const castleSolidBatchStats=batchCastleSolidVisuals(THREE,scene,scene.children.slice(castleBegin));
        window.ktkCastleSolidBatchStatus=()=>({...castleSolidBatchStats});
        const castleDecorBatchStats=batchStaticDecorations(THREE,scene,scene.children.slice(castleBegin));
        window.ktkCastleDecorBatchStatus=()=>({...castleDecorBatchStats});
        const castleVisuals = scene.children.slice(castleBegin);
        const castleMapData = {
            colliders:colliders.slice(),ramps:ramps.slice(),
            worldMeshes:worldMeshes.slice(),torches:torches.slice(),
            jumpPads:jumpPads.slice(),barrels:barrels.slice(),
            visuals:castleVisuals,
            navigation:{min:-43.75,max:43.75,step:1.25,upperEdge:39.5,upperLevel:7}
        };
        function clearArenaGeometry() {
            colliders.length=0;ramps.length=0;worldMeshes.length=0;
            torches.length=0;jumpPads.length=0;barrels.length=0;
        }
        let meadowNearGrass=null;
        let meadowDenseGrass=null;
