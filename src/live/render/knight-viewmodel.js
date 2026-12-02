        function buildKnightViewmodel() {
            // [0] KNIGHT: REALISTIC FORGED ARMING SWORD / RAPIER-HILT BROADSWORDS (Right) + CURVED HEATER SHIELD (Left)
            const swordGroup = new THREE.Group();
            const rightArm0 = createDetailedFirstPersonArm(0x991b1b, false);
            rightArm0.position.set(0.34, -0.26, -0.26);

            // Ribbed leather & gold wire-wrapped grip
            const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.030, 0.25, 12), darkWoodMat);
            hilt.position.set(0.34, -0.18, -0.64);
            for (let r = -0.08; r <= 0.08; r += 0.04) {
                const wireRing = new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.004, 6, 12), goldMat);
                wireRing.rotation.x = Math.PI / 2;
                wireRing.position.set(0.34, -0.18 + r, -0.64);
                swordGroup.add(wireRing);
            }
            // Faceted pear-shaped steel & gold pommel
            const pommel = new THREE.Mesh(new THREE.SphereGeometry(0.048, 12, 10), goldMat);
            pommel.scale.set(1.0, 1.25, 1.0);
            pommel.position.set(0.34, -0.33, -0.64);

            // Swept S-Quillon Crossguard + Side-Ring Guard + Ruby Center Block
            const guardCenter = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.06, 0.08), goldMat);
            guardCenter.position.set(0.34, -0.05, -0.64);
            const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.032, 0), rubyMat);
            gem.position.set(0.34, -0.05, -0.595);
            const quillonBar = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.022, 0.42, 10), goldMat);
            quillonBar.rotation.z = Math.PI / 2;
            quillonBar.position.set(0.34, -0.05, -0.64);
            const sideRingGuard = new THREE.Mesh(new THREE.TorusGeometry(0.065, 0.010, 8, 16), goldMat);
            sideRingGuard.position.set(0.34, -0.05, -0.60);

            // Diamond-cross-section Forged Steel Blade (4-sided cylinder gives realistic sharp edges & central ridge!)
            const blade = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.052, 1.18, 4), steelMat);
            blade.scale.set(1.0, 1.0, 0.28);
            blade.rotation.y = Math.PI / 4;
            blade.position.set(0.34, 0.56, -0.64);

            // Deep Metallic Fuller (Blood groove) & Ricasso collar
            const ricasso = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.042, 0.14, 8), darkSteelMat);
            ricasso.scale.set(1.0, 1.0, 0.35);
            ricasso.position.set(0.34, 0.04, -0.64);
            const fuller = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.014, 0.78, 8), goldMat);
            fuller.scale.set(1.0, 1.0, 0.45);
            fuller.position.set(0.34, 0.42, -0.64);

            // Left-hand Curved Knight Heater Shield + Left Armored Gauntlet
            leftShieldGroup = new THREE.Group();
            const leftArm0 = createDetailedFirstPersonArm(0x991b1b, true);
            leftArm0.position.set(0.06, -0.08, 0.24);
            const shieldBoard = new THREE.Mesh(
                new THREE.CylinderGeometry(0.38, 0.26, 0.68, 16, 1, false, -Math.PI * 0.32, Math.PI * 0.64),
                redShieldMat
            );
            shieldBoard.scale.set(1.0, 1.0, 0.35);
            const shieldRimTop = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.022, 8, 16, Math.PI * 0.72), goldMat);
            shieldRimTop.rotation.x = Math.PI / 2;
            shieldRimTop.rotation.z = Math.PI * 0.14;
            shieldRimTop.position.set(0, 0.34, 0.02);
            const shieldBoss = new THREE.Mesh(new THREE.SphereGeometry(0.085, 14, 12), goldMat);
            shieldBoss.scale.set(1.0, 1.0, 0.55);
            shieldBoss.position.set(0, 0.04, 0.13);
            leftShieldGroup.add(leftArm0, shieldBoard, shieldRimTop, shieldBoss);
            leftShieldGroup.position.set(-0.42, -0.24, -0.58);
            leftShieldGroup.rotation.y = 0.35;

            swordGroup.add(rightArm0, hilt, pommel, guardCenter, gem, quillonBar, sideRingGuard, ricasso, blade, fuller, leftShieldGroup);
            const swordVisualTip = new THREE.Object3D();
            swordVisualTip.position.set(0.34, 1.15, -0.64);
            swordGroup.add(swordVisualTip);
            visualWeaponTipMarkers[0] = swordVisualTip;
            const swordVisualGrip = new THREE.Object3D();
            swordVisualGrip.position.set(0.34, -0.05, -0.64);
            swordGroup.add(swordVisualGrip);
            visualWeaponGripMarkers[0] = swordVisualGrip;
            swordGroup.rotation.set(-0.22, -0.12, 0.08);
            weaponHolder.add(swordGroup);
            viewmodels.push(swordGroup);

        }

