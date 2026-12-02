        const stoneTexBundle = createStoneBrickTextures();
        const crateTexBundle = createWoodCrateTextures();
        const groundTexBundle = createCourtyardGroundTextures();
        const roofTex = createRoofTileTexture();

        const stoneMat = new THREE.MeshStandardMaterial({
            map: stoneTexBundle.map,
            bumpMap: stoneTexBundle.bumpMap,
            bumpScale: 0.14,
            roughness: 0.85,
            metalness: 0.05
        });
        const darkStoneMat = new THREE.MeshStandardMaterial({
            color: 0x3b404a,
            bumpMap: stoneTexBundle.bumpMap,
            bumpScale: 0.1,
            roughness: 0.88,
            metalness: 0.12
        });
        const roofMat = new THREE.MeshStandardMaterial({
            map: roofTex,
            roughness: 0.75,
            metalness: 0.08
        });
        const crateMat = new THREE.MeshStandardMaterial({
            map: crateTexBundle.map,
            bumpMap: crateTexBundle.bumpMap,
            bumpScale: 0.10,
            roughness: 0.78,
            metalness: 0.08
        });
        const woodMat = new THREE.MeshStandardMaterial({ color: 0x6b4226, roughness: 0.85 });
        const grassMat = new THREE.MeshStandardMaterial({ color: 0x4b7a30, roughness: 0.92 });
        const ironMat = new THREE.MeshStandardMaterial({ color: 0x27272a, metalness: 0.82, roughness: 0.32 });

