        // Retain exact geometry, UV, material, matrix and shadow flags. Never
        // batch physical walls, barrels, lights or any dynamic siege object.
        function batchStaticDecorations(THREE,root,objects,cellSize=48){
            const groups=new Map(),stats={originals:0,batches:0,avoidedDraws:0};
            for(const mesh of objects){
                if(mesh.parent!==root||!mesh.isMesh||mesh.isInstancedMesh||
                   !mesh.userData.ktkStaticDecoration||mesh.children.length||
                   Array.isArray(mesh.material)||mesh.material.transparent||
                   !mesh.visible||!mesh.geometry||!mesh.material)continue;
                const key=[mesh.geometry.uuid,mesh.material.uuid,mesh.castShadow,
                    mesh.receiveShadow,mesh.renderOrder,mesh.layers.mask,
                    Math.floor(mesh.position.x/cellSize),Math.floor(mesh.position.z/cellSize)].join('|');
                if(!groups.has(key))groups.set(key,[]);
                groups.get(key).push(mesh);
            }
            for(const list of groups.values()){
                if(list.length<2)continue;
                const first=list[0],batch=new THREE.InstancedMesh(first.geometry,first.material,list.length);
                batch.name='OPT static decorative batch';
                batch.castShadow=first.castShadow;batch.receiveShadow=first.receiveShadow;
                batch.renderOrder=first.renderOrder;batch.layers.mask=first.layers.mask;
                // r128 culls using the source geometry, not the instance extent.
                // Regional groups keep bounds limited; do not incorrectly hide any instance.
                batch.frustumCulled=false;
                for(let i=0;i<list.length;i++){
                    list[i].updateMatrix();batch.setMatrixAt(i,list[i].matrix);
                }
                batch.instanceMatrix.needsUpdate=true;
                for(const mesh of list)root.remove(mesh);
                root.add(batch);
                stats.originals+=list.length;stats.batches++;stats.avoidedDraws+=list.length-1;
            }
            return stats;
        }
        // OPT-03: group opaque static solid boxes by unchanged material and
        // region. Keep originals in the scene and raycast list with an invisible
