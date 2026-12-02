        // OPT-O2/AR2/KU2: level-owned immutable resources. Mesh identity,
        // transforms, UV repeat, material parameters and collision stay unchanged.
        const staticBoxGeometries=new Map(),staticStoneMaterials=new Map();
        let staticBoxRequests=0,staticStoneRequests=0;
        function sharedStaticBoxGeometry(w,h,d){
            staticBoxRequests++;
            const key=JSON.stringify([w,h,d]);
            let geo=staticBoxGeometries.get(key);
            if(!geo){geo=new THREE.BoxGeometry(w,h,d);staticBoxGeometries.set(key,geo);}
            return geo;
        }
        function sharedStaticStoneMaterial(w,h,d){
            staticStoneRequests++;
            const rx=Math.max(1,Math.round(Math.max(w,d)/6));
            const ry=Math.max(1,Math.round(h/6));
            const key=rx+':'+ry;
            let material=staticStoneMaterials.get(key);
            if(!material){
                const clonedMap=stoneTexBundle.map.clone(),clonedBump=stoneTexBundle.bumpMap.clone();
                clonedMap.repeat.set(rx,ry);clonedBump.repeat.set(rx,ry);
                clonedMap.needsUpdate=true;clonedBump.needsUpdate=true;
                material=new THREE.MeshStandardMaterial({
                    map:clonedMap,bumpMap:clonedBump,bumpScale:.14,roughness:.85,metalness:.05
                });
                staticStoneMaterials.set(key,material);
            }
            return material;
        }
        window.ktkStaticResourceStatus=()=>({boxRequests:staticBoxRequests,uniqueBoxes:staticBoxGeometries.size,
            stoneRequests:staticStoneRequests,uniqueStoneMaterials:staticStoneMaterials.size,
            avoidedBoxAllocations:staticBoxRequests-staticBoxGeometries.size,
            avoidedStoneTextureClones:2*(staticStoneRequests-staticStoneMaterials.size)});
        function addBox(x, y, z, w, h, d, mat, isSolid = true, castShadow = true) {
            const useMat=mat===stoneMat?sharedStaticStoneMaterial(w,h,d):mat;
            const mesh = new THREE.Mesh(sharedStaticBoxGeometry(w,h,d), useMat);
            mesh.userData.ktkStaticDecoration=!isSolid;
            mesh.userData.ktkStaticSolid=isSolid;
            mesh.position.set(x, y, z);
            mesh.castShadow = castShadow;
            mesh.receiveShadow = true;
            scene.add(mesh);
            if (isSolid) {
                colliders.push({
                    minX: x - w / 2, maxX: x + w / 2,
                    minY: y - h / 2, maxY: y + h / 2,
                    minZ: z - d / 2, maxZ: z + d / 2
                });
                worldMeshes.push(mesh);
            }
            return mesh;
        }

