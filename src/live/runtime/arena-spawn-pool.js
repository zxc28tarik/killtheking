        function arenaSpawnPool(preferWall=false) {
            if(arenaMap==='meadow'){
                const source=preferWall?meadowSpec.rangedSpawns:meadowSpec.courtyardSpawns;
                return source.map(p=>new THREE.Vector3(p[0],p[1],p[2]));
            }
            return preferWall?RAMPART_SPAWNS:COURTYARD_SPAWNS;
        }
        const bots = [];
