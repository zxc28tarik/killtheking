        function buildCastleArena() {
            const floorMesh = new THREE.Mesh(
                new THREE.PlaneGeometry(110, 110),
                new THREE.MeshStandardMaterial({
                    map: groundTexBundle.map,
                    bumpMap: groundTexBundle.bumpMap,
                    bumpScale: 0.12,
                    roughness: 0.90,
                    metalness: 0.02
                })
            );
            floorMesh.rotation.x = -Math.PI / 2;
            floorMesh.receiveShadow = true;
            scene.add(floorMesh);
            worldMeshes.push(floorMesh);

            addBox(-34, 0.08, 0, 12, 0.16, 76, grassMat, false, false);
            addBox(34, 0.08, 0, 12, 0.16, 76, grassMat, false, false);
            addBox(0, 0.08, -34, 60, 0.16, 12, grassMat, false, false);

            // Stone Courtyard Walkway Slabs & 3D Grass Tufts
            for (let z = -20; z <= 32; z += 4.5) {
                addBox(0, 0.06, z, 4.2, 0.12, 3.4, darkStoneMat, false, false);
            }
            for (let i = 0; i < 36; i++) {
                const gx = (Math.random() < 0.5 ? -34 : 34) + (Math.random() - 0.5) * 9;
                const gz = (Math.random() - 0.5) * 68;
                const blade = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.65, 0.35), grassMat);
                blade.position.set(gx, 0.4, gz);
                blade.rotation.y = Math.random() * Math.PI;
                scene.add(blade);
            }

            const arenaHalf = 42;
            const wallH = 7;
            const wallThick = 5;

            // Walkable Castle Walls
            addBox(0, wallH / 2, -arenaHalf, 88, wallH, wallThick, stoneMat, true);
            addBox(0, wallH / 2, arenaHalf, 88, wallH, wallThick, stoneMat, true);
            addBox(-arenaHalf, wallH / 2, 0, wallThick, wallH, 80, stoneMat, true);
            addBox(arenaHalf, wallH / 2, 0, wallThick, wallH, 80, stoneMat, true);

            // Outer guard walls
            addBox(0, wallH + 2.5, -arenaHalf - 2, 92, 5, 1.5, darkStoneMat, true);
            addBox(0, wallH + 2.5, arenaHalf + 2, 92, 5, 1.5, darkStoneMat, true);
            addBox(-arenaHalf - 2, wallH + 2.5, 0, 1.5, 5, 88, darkStoneMat, true);
            addBox(arenaHalf + 2, wallH + 2.5, 0, 1.5, 5, 88, darkStoneMat, true);

            // Merlons
            for (let i = -32; i <= 32; i += 6) {
                addBox(i, wallH + 1.1, -arenaHalf + 2, 3.2, 2.2, 1.2, darkStoneMat, true);
                addBox(i, wallH + 1.1, arenaHalf - 2, 3.2, 2.2, 1.2, darkStoneMat, true);
                addBox(-arenaHalf + 2, wallH + 1.1, i, 1.2, 2.2, 3.2, darkStoneMat, true);
                addBox(arenaHalf - 2, wallH + 1.1, i, 1.2, 2.2, 3.2, darkStoneMat, true);
            }

            // Corner Watchtowers with Pointed Timber/Tile Roofs
            [[-arenaHalf, -arenaHalf], [arenaHalf, -arenaHalf], [-arenaHalf, arenaHalf], [arenaHalf, arenaHalf]].forEach(([cx, cz]) => {
                addBox(cx, 7, cz, 11, 14, 11, stoneMat, true);
                addBox(cx, 14.3, cz, 12.2, 0.8, 12.2, darkStoneMat, false);
                const roof = new THREE.Mesh(new THREE.ConeGeometry(9.8, 6.2, 4), roofMat);
                roof.position.set(cx, 17.6, cz);
                roof.rotation.y = Math.PI / 4;
                roof.castShadow = true;
                scene.add(roof);
            });

            // Central Keep & Iron Portcullis Gatehouse
            addBox(0, 6, -28, 22, 12, 10, stoneMat, true);
            addBox(0, 3.8, -22.8, 6.5, 7.6, 1.2, darkStoneMat, false);
            // Iron Portcullis Bars
            for (let px = -2.4; px <= 2.4; px += 0.8) {
                addBox(px, 3.6, -22.4, 0.16, 7.0, 0.16, ironMat, false, false);
            }
            for (let py = 1.2; py <= 6.2; py += 1.2) {
                addBox(0, py, -22.4, 5.4, 0.16, 0.16, ironMat, false, false);
            }

            addBox(-8, 13.5, -28, 6, 4, 6, stoneMat, true);
            addBox(8, 13.5, -28, 6, 4, 6, stoneMat, true);
            const roofL = new THREE.Mesh(new THREE.ConeGeometry(5.5, 4.5, 4), roofMat);
            roofL.position.set(-8, 17.7, -28); roofL.rotation.y = Math.PI / 4; scene.add(roofL);
            const roofR = new THREE.Mesh(new THREE.ConeGeometry(5.5, 4.5, 4), roofMat);
            roofR.position.set(8, 17.7, -28); roofR.rotation.y = Math.PI / 4; scene.add(roofR);

            // 1600s Siege Cannons on the Keep & Walls
            createSiegeCannon(-15, 7.0, -40, 0);
            createSiegeCannon(15, 7.0, -40, 0);
            createSiegeCannon(0, 12.0, -25, 0);

            // Wooden Siege Ramps
            createRamp(-36.5, 0, 7, 7.5, 16, 'N');
            createRamp(36.5, 0, 7, 7.5, 16, 'S');
            createRamp(15, 0, 7, 16, 7.5, 'W');
            // North-wall access ramp in the gap between crenellations.
            createRamp(-23, 0, 7, 3, 15, 'NN');

            // Central Platform & Crates
            addBox(0, 0.9, 2, 12, 1.8, 12, stoneMat, true);
            addBox(-3.5, 2.9, 2, 3, 2.2, 3, crateMat, true);
            addBox(3.5, 2.9, -1, 3, 2.2, 3, crateMat, true);
            addBox(3.5, 5.1, -1, 2.6, 2.2, 2.6, crateMat, true);

            const cratePositions = [
                [-16, 1.4, -10, 2.8], [-16, 1.4, -6.8, 2.8], [-16, 4.2, -10, 2.6],
                [17, 1.4, -11, 2.8], [14, 1.4, -11, 2.8],
                [-18, 1.4, 15, 2.8], [-15, 1.4, 18, 2.8], [-18, 4.2, 15, 2.5],
                [18, 1.4, 14, 2.8], [18, 1.4, 17.2, 2.8], [18, 4.2, 14, 2.5],
                [0, 1.4, 20, 3.0], [3.2, 1.4, 20, 2.8]
            ];
            cratePositions.forEach(([x, y, z, s]) => addBox(x, y, z, s, 2.8, s, crateMat, true));

            // Royal Heraldic Banners with Golden Trim
            const bannerColors = [0xb91c1c, 0x1d4ed8, 0xd97706];
            for (let i = -20; i <= 20; i += 10) {
                const col = bannerColors[Math.abs(i / 10) % bannerColors.length];
                const bannerMat = new THREE.MeshStandardMaterial({ color: col, roughness: 0.7 });
                const goldTrim = new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.6, roughness: 0.3 });
                addBox(i, 5.2, -39.2, 1.9, 4.0, 0.2, bannerMat, false, false);
                addBox(i, 5.2, -39.1, 0.4, 2.6, 0.22, goldTrim, false, false);
                addBox(i, 5.2, 39.2, 1.9, 4.0, 0.2, bannerMat, false, false);
                addBox(i, 5.2, 39.1, 0.4, 2.6, 0.22, goldTrim, false, false);
            }

            // Multi-layered Trees
            [[-28, -18], [28, -18], [-28, 22], [28, 22]].forEach(([tx, tz]) => {
                addBox(tx, 2.5, tz, 1.4, 5, 1.4, woodMat, true);
                addBox(tx, 6.0, tz, 5.8, 3.6, 5.8, grassMat, false);
                addBox(tx, 8.6, tz, 4.2, 2.8, 4.2, grassMat, false);
                addBox(tx, 10.6, tz, 2.4, 2.0, 2.4, grassMat, false);
            });

            // Flickering Wall Torches
            [[-10, 4.5, -22.5], [10, 4.5, -22.5], [-20, 4.5, -39], [20, 4.5, -39], [-20, 4.5, 39], [20, 4.5, 39], [-5.5, 2.6, 2], [5.5, 2.6, 2]].forEach(([tx, ty, tz]) => {
                createTorch(tx, ty, tz);
            });

            // Courtyard Siege Jump Pads (Launch onto walls/central keep)
            createJumpPad(-22, 2);
            createJumpPad(22, 2);
            createJumpPad(0, -14);

            // Explosive 1600s Gunpowder Barrels
            [
                [-9, 0, -6],
                [10, 0, -5],
                [-11, 0, 12],
                [11, 0, 12],
                [0, 1.8, 5],
                [-2, 0, -19]
            ].forEach(([bx, by, bz]) => createExplosiveBarrel(bx, by, bz));
        }

        function createRamp(cx, startY, endY, w, d, dir) {
            const steps = 10;
            for (let i = 0; i < steps; i++) {
                const t = (i + 1) / steps;
                const h = startY + (endY - startY) * t;
                if (dir === 'N') {
                    const sz = d / steps;
                    const z = (cx < 0 ? 3 : -4) + (d / 2) - (i + 0.5) * sz;
                    addBox(cx, h / 2, z, w, h, sz, woodMat, false);
                } else if (dir === 'S') {
                    const sz = d / steps;
                    const z = -7 - (d / 2) + (i + 0.5) * sz;
                    addBox(cx, h / 2, z, w, h, sz, woodMat, false);
                } else if (dir === 'NN') {
                    const sz = d / steps;
                    const z = -25 - (i + 0.5) * sz;
                    const northHeight = Math.min(endY, h * steps / 9);
                    addBox(cx, northHeight / 2, z, w, northHeight, sz, woodMat, false);
                } else if (dir === 'W') {
                    const sx = w / steps;
                    const x = cx + (w / 2) - (i + 0.5) * sx;
                    addBox(x, h / 2, endY > 0 ? 36.5 : 0, sx, h, d, woodMat, false);
                }
            }
            if (dir === 'N') {
                ramps.push({ minX: cx - w / 2, maxX: cx + w / 2, minZ: 3 - d / 2, maxZ: 3 + d / 2, startY, endY, dir: 'N' });
            } else if (dir === 'S') {
                ramps.push({ minX: cx - w / 2, maxX: cx + w / 2, minZ: -7 - d / 2, maxZ: -7 + d / 2, startY, endY, dir: 'S' });
            } else if (dir === 'NN') {
                ramps.push({ minX: cx - w / 2, maxX: cx + w / 2, minZ: -40, maxZ: -25, startY, endY, dir: 'NN' });
            } else if (dir === 'W') {
                ramps.push({ minX: cx - w / 2, maxX: cx + w / 2, minZ: 36.5 - d / 2, maxZ: 36.5 + d / 2, startY, endY, dir: 'W' });
            }
        }

        // Keep both arenas as independent, toggleable scene/object batches.
        // Swapping a map changes *real* collision, raycast and AI navigation arrays;
        // merely hiding castle meshes would leave invisible walls behind.
        // OPT-AR2/KU2: only original, non-colliding static decoration.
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
        // material of the SAME side; their visible flag remains the map authority.
        // The two variant walls stay independent for native siege gate swaps.
        function batchCastleSolidVisuals(THREE,root,objects,cellSize=48){
            const groups=new Map(),proxies=new Map();
            const stats={originals:0,batches:0,avoidedDraws:0,shadowDrawsAvoided:0};
            for(const m of objects){
                if(m.parent!==root||!m.isMesh||m.isInstancedMesh||!m.userData.ktkStaticSolid||
                   m.children.length||!m.visible||!m.material||Array.isArray(m.material)||
                   !m.material.visible||m.material.transparent||!m.material.depthWrite||
                   m.material.alphaTest>0||m.customDepthMaterial||m.customDistanceMaterial)continue;
                const p=m.geometry?.parameters;
                if(m.geometry?.type!=='BoxGeometry'||!p||
                   (p.width===88&&p.height===7&&Math.abs(m.position.x)<.01&&Math.abs(Math.abs(m.position.z)-42)<.01))continue;
                if(!m.geometry.attributes.position||!m.geometry.attributes.normal||!m.geometry.attributes.uv)continue;
                const key=[m.material.uuid,m.castShadow,m.receiveShadow,m.renderOrder,m.layers.mask,
                    Math.floor(m.position.x/cellSize),Math.floor(m.position.z/cellSize)].join('|');
                if(!groups.has(key))groups.set(key,[]);
                groups.get(key).push(m);
            }
            for(const list of groups.values()){
                if(list.length<2)continue;
                const first=list[0],pos=[],norm=[],uv=[];
                for(const m of list){
                    m.updateMatrix();m.updateMatrixWorld(true);
                    const g=m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone();
                    g.applyMatrix4(m.matrix);
                    const p=g.attributes.position,n=g.attributes.normal,t=g.attributes.uv;
                    for(let i=0;i<p.count;i++){
                        pos.push(p.getX(i),p.getY(i),p.getZ(i));
                        norm.push(n.getX(i),n.getY(i),n.getZ(i));
                        uv.push(t.getX(i),t.getY(i));
                    }
                    g.dispose();
                }
                const g=new THREE.BufferGeometry();
                g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
                g.setAttribute('normal',new THREE.Float32BufferAttribute(norm,3));
                g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
                g.computeBoundingSphere();g.computeBoundingBox();
                const batch=new THREE.Mesh(g,first.material);
                batch.name='OPT regional castle solid visual';
                batch.castShadow=first.castShadow;batch.receiveShadow=first.receiveShadow;
                batch.renderOrder=first.renderOrder;batch.layers.mask=first.layers.mask;
                batch.matrixAutoUpdate=false;batch.updateMatrix();
                root.add(batch);
                for(const m of list){
                    const side=m.material.side;
                    if(!proxies.has(side))proxies.set(side,new THREE.MeshBasicMaterial({side,visible:false}));
                    m.material=proxies.get(side);
                    m.castShadow=false;
                    m.matrixAutoUpdate=false;
                }
                stats.originals+=list.length;stats.batches++;stats.avoidedDraws+=list.length-1;
                if(batch.castShadow)stats.shadowDrawsAvoided+=list.length-1;
            }
            return stats;
        }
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
