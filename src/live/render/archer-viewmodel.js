        function buildArcherViewmodel() {
            // [2] ARCHER: COMPOSITE RECURVE LONGBOW & BODKIN ARROW
            const bowGroup = new THREE.Group();
            const leftBowArm = createDetailedFirstPersonArm(0x15803d, true);
            leftBowArm.position.set(0.26, -0.22, -0.32);

            const bowRiser = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.028, 0.32, 12), goldMat);
            bowRiser.position.set(0.26, -0.12, -0.68);
            const bowUpperLimb = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.025, 0.46, 10), darkWoodMat);
            bowUpperLimb.position.set(0.26, 0.23, -0.61);
            bowUpperLimb.rotation.x = -0.36;
            const bowUpperTip = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.014, 0.16, 8), goldMat);
            bowUpperTip.position.set(0.26, 0.46, -0.56);
            bowUpperTip.rotation.x = 0.22; // Recurve horn tip!

            const bowLowerLimb = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.014, 0.46, 10), darkWoodMat);
            bowLowerLimb.position.set(0.26, -0.47, -0.61);
            bowLowerLimb.rotation.x = 0.36;
            const bowLowerTip = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.008, 0.16, 8), goldMat);
            bowLowerTip.position.set(0.26, -0.70, -0.56);
            bowLowerTip.rotation.x = -0.22;

            bowStringMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 1.08, 6), steelMat);
            bowStringMesh.position.set(0.26, -0.12, -0.52);

            bowArrowMesh = new THREE.Group();
            const aShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.010, 0.010, 0.88, 8), darkWoodMat);
            aShaft.rotation.x = Math.PI / 2;
            const aTip = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.16, 4), steelMat);
            aTip.rotation.x = -Math.PI / 2;
            aTip.position.z = -0.48;
            for (let v = 0; v < 3; v++) {
                const vane = new THREE.Mesh(new THREE.BoxGeometry(0.005, 0.048, 0.15), rubyMat);
                vane.rotation.z = (v * Math.PI * 2) / 3;
                vane.position.z = 0.34;
                bowArrowMesh.add(vane);
            }
            bowArrowMesh.add(aShaft, aTip);
            bowArrowMesh.position.set(0.24, -0.12, -0.68);

            bowGroup.add(leftBowArm, bowRiser, bowUpperLimb, bowUpperTip, bowLowerLimb, bowLowerTip, bowStringMesh, bowArrowMesh);
            bowGroup.rotation.z = 0.18;
            weaponHolder.add(bowGroup);
            viewmodels.push(bowGroup);

        }

