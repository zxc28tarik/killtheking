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

