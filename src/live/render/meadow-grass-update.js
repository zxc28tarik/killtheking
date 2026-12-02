        function updateActiveMeadowGrass(){
            if(ktkMeshyGrassHero)
                ktkMeshyGrassHero.visible=arenaMap==='meadow'&&!!meadowDenseGrass?.visible;
            if(arenaMap!=='meadow'||!meadowDenseGrass||!meadowDenseGrass.visible)return false;
            const changed=updateNearbyTuftsOptimized(meadowDenseGrass,meadowSpec,player.pos.x,player.pos.z);
            return changed;
        }
        // KTK-TIME-01: match clock follows bounded simulation budget; excess wall time is diagnostic only.

