        function createTorch(x, y, z) {
            // Iron wall bracket + wooden torch + multi-layer glowing flame
            const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.18, 0.35), ironMat);
            bracket.position.set(x, y - 0.15, z);
            const stick = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.92, 0.20), woodMat);
            stick.position.set(x, y, z);
            const outerFlame = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.48, 0.38), new THREE.MeshBasicMaterial({ color: 0xff6600, transparent: true, opacity: 0.82 }));
            outerFlame.position.set(x, y + 0.58, z);
            const innerCore = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.30, 0.22), new THREE.MeshBasicMaterial({ color: 0xfffbeb }));
            innerCore.position.set(x, y + 0.56, z);

            const light = new THREE.PointLight(0xff7b00, 1.35, 18);
            light.position.set(x, y + 0.75, z);
            scene.add(bracket, stick, outerFlame, innerCore, light);
            torches.push({ flame: outerFlame, innerCore, light, basePos: outerFlame.position.clone(), phase: Math.random() * 10 });
        }

        function createSiegeCannon(x, y, z, rotY = 0) {
            const g = new THREE.Group();
            g.position.set(x, y, z);
            g.rotation.y = rotY;
            const carriage = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.7, 2.2), woodMat);
            carriage.position.y = 0.45;
            const wheelGeo = new THREE.CylinderGeometry(0.45, 0.45, 0.2, 10);
            wheelGeo.rotateZ(Math.PI / 2);
            [[-0.7, 0.45, -0.6], [0.7, 0.45, -0.6], [-0.7, 0.45, 0.6], [0.7, 0.45, 0.6]].forEach(([wx, wy, wz]) => {
                const w = new THREE.Mesh(wheelGeo, darkStoneMat);
                w.position.set(wx, wy, wz);
                g.add(w);
            });
            const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.38, 2.6, 12), ironMat);
            barrel.rotation.x = Math.PI / 2 - 0.12;
            barrel.position.set(0, 0.95, 0.25);
            barrel.castShadow = true;
            g.add(carriage, barrel);
            scene.add(g);
            // Solid cannon carriage/wheels/barrel: the original geometry was
            // rendered without a physical obstacle, letting players pass through.
            const cos = Math.abs(Math.cos(rotY)), sin = Math.abs(Math.sin(rotY));
            const halfX = cos * 0.95 + sin * 1.65;
            const halfZ = sin * 0.95 + cos * 1.65;
            colliders.push({
                minX: x - halfX, maxX: x + halfX,
                minY: y + 0.04, maxY: y + 1.50,
                minZ: z - halfZ, maxZ: z + halfZ
            });
            // Melee/musket visibility must respect the same real meshes.
            g.traverse(child => {
                if (child.isMesh) worldMeshes.push(child);
            });
        }

        function createJumpPad(x, z) {
            const base = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.45, 3.2), woodMat);
            base.position.set(x, 0.22, z);
            // YT-03D: amber-toned timber pressure plate; same unlit draw path.
            const padMat = new THREE.MeshBasicMaterial({ color: 0xe5bc66, map:woodMat.map||null });
            const top = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.2, 2.5), padMat);
            top.position.set(x, 0.50, z);
            const ring = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.12, 2.8), new THREE.MeshBasicMaterial({ color: 0xb58a46 }));
            ring.position.set(x, 0.38, z);
            scene.add(base, top, ring);
            jumpPads.push({ x, z, radius: 1.85, topMesh: top, cooldown: 0 });
        }

        function createExplosiveBarrel(x, y, z) {
            const group = new THREE.Group();
            group.position.set(x, y, z);

            const bodyMat = new THREE.MeshLambertMaterial({ color: 0x991b1b });
            const bandMat = new THREE.MeshLambertMaterial({ color: 0x1f2937 });
            const topMat = new THREE.MeshLambertMaterial({ color: 0x78350f });

            const body = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 2.2, 8), bodyMat);
            body.position.y = 1.1;
            body.castShadow = true;

            const band1 = new THREE.Mesh(new THREE.CylinderGeometry(0.88, 0.88, 0.22, 8), bandMat);
            band1.position.y = 0.55;
            const band2 = new THREE.Mesh(new THREE.CylinderGeometry(0.88, 0.88, 0.22, 8), bandMat);
            band2.position.y = 1.65;

            const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.1, 8), topMat);
            lid.position.y = 2.21;

            group.add(body, band1, band2, lid);
            scene.add(group);

            const label = document.createElement('div');
            label.className = 'absolute -translate-x-1/2 -translate-y-full pointer-events-none text-[10px] font-black text-amber-300 bg-red-950/85 border border-red-500/60 px-1.5 py-0.5 rounded krunker-text whitespace-nowrap';
            label.innerHTML = '💥 BARUT FIÇISI';
            document.getElementById('world-labels-container').appendChild(label);

            const barrelObj = {
                group,
                pos: new THREE.Vector3(x, y, z),
                hp: 40,
                active: true,
                respawnTimer: 0,
                label
            };
            const barrelIndex = barrels.length;
            group.traverse(c => { if (c.isMesh) c.userData.barrelIndex = barrelIndex; });
            barrels.push(barrelObj);
        }

        const castleBegin = scene.children.length;
