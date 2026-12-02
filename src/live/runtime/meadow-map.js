        function buildMeadowSquare() {
            const spec=ArenaMeadowLayout.spec();
            // Ground mesh and stable turf detail cover the entire 300x original area.
            // A small generated tiling texture breaks up flat green without
            // adding geometry or modifying any accepted 3D character art.
            const grassTexture=ArenaMeadowGrass.createTexture(THREE,document);
            // Keep each grass pattern at its old physical size after 15x area growth.
            const turfRepeats=96*Math.sqrt(ArenaMeadowLayout.EXPANSION_MULTIPLIER);
            grassTexture.repeat.set(turfRepeats,turfRepeats);
            const grassGround=new THREE.Mesh(
                new THREE.PlaneGeometry(112*spec.linearScale,112*spec.linearScale),
                new THREE.MeshStandardMaterial({
                    map:grassTexture,color:0xffffff,roughness:.96,metalness:0
                }));
            grassGround.rotation.x=-Math.PI/2;
            const meadowSurfaceStatus=KTKMeadowSurfaceVisual.apply(THREE,grassGround,spec);
            window.ktkMeadowSurfaceStatus=()=>meadowSurfaceStatus;
            grassGround.receiveShadow=true;
            scene.add(grassGround);
            worldMeshes.push(grassGround);
            // Procedural full-field turf plus the approved bounded instanced detail.
            meadowNearGrass=ArenaMeadowGrass.createInstancedTufts(THREE,spec,2700);
            meadowNearGrass.geometry.scale(.40,.40,.40);
            scene.add(meadowNearGrass);
            // BUG05/06: identical 12,000 logical placements, packed into 25
            // spatial batches per material. No zero-scale duplicate for Meshy.
            meadowDenseGrass=createGrassChunkSet();
            ktkMeshyGrassHero=meadowDenseGrass.userData.ktkMeshyGrassHero;
            scene.add(meadowDenseGrass);
            scene.add(ktkMeshyGrassHero);
            window.ktkMeshyGrassStatus=()=>({
                source:'uploaded stylized_medieval_gra.glb',
                trianglesPerClump:156,
                simpleTrianglesPerClump:3,
                grassStrategy:'half-replacement: high geometry cost',
                originalTriangleBudget:3000*156+(9000+2700)*3,
                currentTriangleBudget:7200*156+(4800+2700)*3,
                replacementRatio:7200/(12000+2700),
                threeDClumps:ktkMeshyGrassHero.count,
                simpleClumps:meadowDenseGrass.count-ktkMeshyGrassHero.count,
                totalNearClumps:meadowDenseGrass.count,
                distantClumps:meadowNearGrass.count,
                textures:0,
                visible:ktkMeshyGrassHero.visible,
                lastRegeneratedTiles:meadowDenseGrass.userData.lastRegeneratedTiles,
                visibleChunks:meadowDenseGrass.userData.visibleChunks||0,
                totalChunks:25,coarseVisibleChunks:meadowDenseGrass.userData.coarseVisibleChunks||0,seamChunksRejected:meadowDenseGrass.userData.seamChunksRejected||0,scheduledComponents:meadowDenseGrass.userData.scheduledComponents||0
            });
            window.ktkMeadowGrassVisualStatus=()=>({count:meadowNearGrass.count,nearbyCount:meadowDenseGrass.count,visible:meadowNearGrass.visible,nearbyVisible:meadowDenseGrass.visible,lastTileX:meadowDenseGrass.userData.lastTileX});
            const meadowHorizon=KTKMeadowHorizon.build(THREE,scene,spec);
            const v19Groves=KTKBattlefieldVisualV19.addMeadowGroves(THREE,scene,spec);
            window.ktkMeadowGrovesV19Status=()=>({trees:v19Groves.trees,drawBatches:v19Groves.drawBatches,minDistanceFromCenter:v19Groves.minDistanceFromCenter,visible:v19Groves.group.visible,noColliders:true});
            window.ktkMeadowHorizonStatus=()=>({triangles:meadowHorizon.triangles,vertices:meadowHorizon.vertices,visible:meadowHorizon.mesh.visible,innerRadius:meadowHorizon.innerRadius});
            const leafMat=new THREE.MeshStandardMaterial({color:0x477a32,roughness:.95});
            const pathwayMat=new THREE.MeshStandardMaterial({color:0x5f8b36,roughness:.96});
            const meadowMaterials={wood:woodMat,stone:darkStoneMat,leaves:leafMat,path:pathwayMat};
            for(const box of spec.boxes){
                addBox(box.x,box.y,box.z,box.w,box.h,box.d,
                    meadowMaterials[box.material],box.solid,box.solid);
            }
            return spec;
        }
        // The meadow contains no castle ramps, explosive barrels or launch pads.
        const meadowBegin=scene.children.length;
        clearArenaGeometry();
        const meadowSpec=buildMeadowSquare();
        const meadowMapData={
            colliders:colliders.slice(),ramps:ramps.slice(),
            worldMeshes:worldMeshes.slice(),torches:torches.slice(),
            jumpPads:jumpPads.slice(),barrels:barrels.slice(),
            visuals:scene.children.slice(meadowBegin),
            navigation:meadowSpec.navigation
        };
        meadowMapData.visuals.forEach(obj=>{obj.visible=false;});
        clearArenaGeometry();
        for(const [active,items] of [
            [colliders,castleMapData.colliders],[ramps,castleMapData.ramps],
            [worldMeshes,castleMapData.worldMeshes],[torches,castleMapData.torches],
            [jumpPads,castleMapData.jumpPads],[barrels,castleMapData.barrels]
        ])active.push(...items);

