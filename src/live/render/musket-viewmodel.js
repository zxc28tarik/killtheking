        function buildMusketViewmodel() {
            // [3] MUSKETEER: ULTRA-DETAILED 1600 FLINTLOCK MUSKET (Octagonal-to-round barrel, Flash Pan, Frizzen, S-Hammer & Flint, Trigger Guard)
            const musketGroup = new THREE.Group();
            const rightArm3 = createDetailedFirstPersonArm(0x78350f, false);
            rightArm3.position.set(0.26, -0.29, -0.22);
            const leftSupportArm3 = createDetailedFirstPersonArm(0x78350f, true);
            leftSupportArm3.position.set(0.15, -0.25, -0.62);
            leftSupportArm3.rotation.y = -0.32;

            // 1. Sculpted Walnut Fore-stock & Curved 1600s Fishtail Buttstock
            const foreStock = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.046, 0.92, 10), musketWoodMat);
            foreStock.rotation.x = Math.PI / 2;
            foreStock.scale.set(1.0, 1.0, 1.15);
            foreStock.position.set(0.26, -0.19, -0.82);

            const wristGrip = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.042, 0.28, 10), musketWoodMat);
            wristGrip.rotation.x = Math.PI / 2 - 0.24;
            wristGrip.position.set(0.26, -0.22, -0.30);

            const buttStock = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.068, 0.36, 10), musketWoodMat);
            buttStock.rotation.x = Math.PI / 2 - 0.18;
            buttStock.scale.set(0.72, 1.0, 1.35);
            buttStock.position.set(0.26, -0.27, -0.06);

            const brassButtplate = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.068, 0.04, 10), musketBrassMat);
            brassButtplate.rotation.x = Math.PI / 2 - 0.18;
            brassButtplate.scale.set(0.74, 1.0, 1.36);
            brassButtplate.position.set(0.26, -0.30, 0.11);

            const stockFiligree = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.032, 0.28), musketBrassMat);
            stockFiligree.position.set(0.26, -0.20, -0.45);

            // 2. Forged Octagonal Breech + Round Tapered Steel Barrel + Hollow Muzzle Bore
            const breechOctagon = new THREE.Mesh(new THREE.CylinderGeometry(0.040, 0.045, 0.48, 8), musketIronMat);
            breechOctagon.rotation.x = Math.PI / 2;
            breechOctagon.position.set(0.26, -0.14, -0.52);

            const roundBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.039, 0.88, 16), musketIronMat);
            roundBarrel.rotation.x = Math.PI / 2;
            roundBarrel.position.set(0.26, -0.14, -1.16);

            const muzzleFlare = new THREE.Mesh(new THREE.CylinderGeometry(0.039, 0.033, 0.07, 16), musketBrassMat);
            muzzleFlare.rotation.x = Math.PI / 2;
            muzzleFlare.position.set(0.26, -0.14, -1.58);

            const muzzleBore = new THREE.Mesh(
                new THREE.CylinderGeometry(0.026, 0.026, 0.04, 14),
                new THREE.MeshBasicMaterial({ color: 0x050505 })
            );
            muzzleBore.rotation.x = Math.PI / 2;
            muzzleBore.position.set(0.26, -0.14, -1.60);

            // 3. Brass Barrel Bands & Sights
            [-0.78, -1.12, -1.44].forEach(bz => {
                const band = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.046, 0.045, 12), musketBrassMat);
                band.rotation.x = Math.PI / 2;
                band.scale.set(1.0, 1.0, 1.25);
                band.position.set(0.26, -0.165, bz);
                musketGroup.add(band);
            });

            const rearSight = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.026, 0.04), musketBrassMat);
            rearSight.position.set(0.26, -0.095, -0.44);
            const frontSight = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.042, 0.03), musketBrassMat);
            frontSight.position.set(0.26, -0.098, -1.54);

            // 4. Authentic 1600s Flintlock Mechanism (Lockplate, Flash Pan, Frizzen & S-Hammer holding Flint)
            const lockPlate = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.065, 0.26), musketIronMat);
            lockPlate.position.set(0.21, -0.16, -0.46);

            const flashPan = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.020, 0.035, 10), musketBrassMat);
            flashPan.position.set(0.19, -0.14, -0.50);

            const frizzenSteel = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.095, 0.045), musketIronMat);
            frizzenSteel.position.set(0.19, -0.095, -0.52);
            frizzenSteel.rotation.x = 0.25;

            // Animated S-Curved Flintlock Hammer Group (Cock + Jaws + Real Flint Stone)
            musketHammerMesh = new THREE.Group();
            musketHammerMesh.position.set(0.195, -0.15, -0.43);
            const hammerNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.018, 0.11, 8), musketBrassMat);
            hammerNeck.position.set(0, 0.05, 0);
            const hammerJaws = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.032, 0.058), musketIronMat);
            hammerJaws.position.set(0, 0.095, -0.02);
            const flintStone = new THREE.Mesh(
                new THREE.ConeGeometry(0.018, 0.048, 4),
                new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.35 })
            );
            flintStone.rotation.x = -Math.PI / 2;
            flintStone.position.set(0, 0.095, -0.055);
            musketHammerMesh.add(hammerNeck, hammerJaws, flintStone);

            // 5. Brass Trigger Guard & Curved Trigger
            const triggerGuard = new THREE.Mesh(new THREE.TorusGeometry(0.048, 0.008, 8, 14, Math.PI), musketBrassMat);
            triggerGuard.rotation.y = Math.PI / 2;
            triggerGuard.rotation.x = Math.PI;
            triggerGuard.position.set(0.26, -0.23, -0.38);

            const triggerMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.008, 0.045, 6), musketIronMat);
            triggerMesh.rotation.x = 0.35;
            triggerMesh.position.set(0.26, -0.235, -0.38);

            // 6. Cylindrical Ramrod with Brass Tip (Animated during Reload!)
            musketRamrodMesh = new THREE.Group();
            const rodShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.010, 0.010, 1.18, 8), musketIronMat);
            rodShaft.rotation.x = Math.PI / 2;
            const rodBrassTip = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.011, 0.08, 10), musketBrassMat);
            rodBrassTip.rotation.x = Math.PI / 2;
            rodBrassTip.position.z = -0.58;
            musketRamrodMesh.add(rodShaft, rodBrassTip);
            musketRamrodMesh.position.set(0.26, -0.20, -0.92);

            musketGroup.add(
                rightArm3, leftSupportArm3,
                foreStock, wristGrip, buttStock, brassButtplate, stockFiligree,
                breechOctagon, roundBarrel, muzzleFlare, muzzleBore,
                rearSight, frontSight,
                lockPlate, flashPan, frizzenSteel, musketHammerMesh,
                triggerGuard, triggerMesh, musketRamrodMesh
            );
            weaponHolder.add(musketGroup);
            viewmodels.push(musketGroup);

        }

