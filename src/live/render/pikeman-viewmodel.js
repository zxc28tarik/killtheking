        function buildPikemanViewmodel() {
            // [1] PIKEMAN: REALISTIC 1600s TERCIO HALBERD / PARTISAN POLEARM
            const spearGroup = new THREE.Group();
            const rightArm1 = createDetailedFirstPersonArm(0x1d4ed8, false);
            rightArm1.position.set(0.32, -0.24, -0.26);
            const leftArm1 = createDetailedFirstPersonArm(0x1d4ed8, true);
            leftArm1.position.set(0.14, -0.22, -0.68);
            leftArm1.rotation.y = -0.38;

            // Octagonal Ash Wood Pole + Steel Langets + Silk Tassel
            const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.028, 2.35, 8), darkWoodMat);
            shaft.rotation.x = Math.PI / 2;
            shaft.position.set(0.32, -0.20, -0.98);
            const gripWrap1 = new THREE.Mesh(new THREE.CylinderGeometry(0.030, 0.030, 0.48, 12), goldMat);
            gripWrap1.rotation.x = Math.PI / 2;
            gripWrap1.position.set(0.32, -0.20, -1.08);
            const socketCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.030, 0.22, 12), ornateArmorMat);
            socketCollar.rotation.x = Math.PI / 2;
            socketCollar.position.set(0.32, -0.20, -1.86);
            const tassel = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.18, 12), rubyMat);
            tassel.rotation.x = Math.PI / 2;
            tassel.position.set(0.32, -0.20, -1.74);

            // Curved Crescent Halberd Axe Blade + Rear Armor-Piercing Beak (Fluke) + Long Diamond Spike
            const halberdAxe = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.018, 16, 1, false, 0, Math.PI * 0.65), steelMat);
            halberdAxe.rotation.z = Math.PI / 2;
            halberdAxe.position.set(0.36, -0.20, -1.96);
            const rearFluke = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.24, 4), steelMat);
            rearFluke.rotation.z = Math.PI / 2 + 0.35;
            rearFluke.position.set(0.20, -0.20, -1.96);
            const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.002, 0.052, 0.62, 4), steelMat);
            tip.scale.set(1.0, 1.0, 0.42);
            tip.rotation.x = -Math.PI / 2;
            tip.position.set(0.32, -0.20, -2.28);

            spearGroup.add(rightArm1, leftArm1, shaft, gripWrap1, socketCollar, tassel, halberdAxe, rearFluke, tip);
            const spearVisualTip = new THREE.Object3D();
            spearVisualTip.position.set(0.32, -0.20, -2.59);
            spearGroup.add(spearVisualTip);
            visualWeaponTipMarkers[1] = spearVisualTip;
            const spearVisualGrip = new THREE.Object3D();
            spearVisualGrip.position.set(0.32, -0.20, -0.64);
            spearGroup.add(spearVisualGrip);
            visualWeaponGripMarkers[1] = spearVisualGrip;
            spearGroup.userData.fieldPolearm={shaft,socketCollar,tassel,halberdAxe,rearFluke,tip,spearVisualTip};
            weaponHolder.add(spearGroup);
            viewmodels.push(spearGroup);

        }

