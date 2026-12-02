        function buildCharacterArms(profile,tunicMat,leatherMat) {
            // ---------------- 3. MULTI-LAYERED ROUNDED PAULDRONS & ARTICULATED ARMS ----------------
            function buildArticulatedArm(isLeft) {
                const armGroup = new THREE.Group();
                armGroup.position.set(isLeft ? -0.70 : 0.70, 1.92, 0);

                const isPlateArm = profile.role === 'knight' || profile.role === 'pikeman';

                // Sculpted Multi-Lame Shoulder Pauldron (Spherical Dome + Overlapping Steel Lames + Gold Rim)
                const pauldronDome = new THREE.Mesh(
                    new THREE.SphereGeometry(0.25, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.65),
                    isPlateArm ? ornateArmorMat : tunicMat
                );
                pauldronDome.scale.set(1.05, 0.95, 1.05);
                pauldronDome.position.y = 0.08;

                const pauldronLame1 = new THREE.Mesh(
                    new THREE.CylinderGeometry(0.24, 0.22, 0.10, 12),
                    isPlateArm ? steelMat : tunicMat
                );
                pauldronLame1.position.y = -0.06;

                const pauldronRim = new THREE.Mesh(new THREE.TorusGeometry(0.23, 0.020, 8, 14), goldMat);
                pauldronRim.rotation.x = Math.PI / 2;
                pauldronRim.position.y = -0.10;

                // Upper Arm Rerebrace + Winged Elbow Couter + Tapered Forearm Vambrace + Steel Gauntlet
                const upperArm = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.14, 0.44, 12), tunicMat);
                upperArm.position.y = -0.28;

                const elbowCop = new THREE.Mesh(
                    new THREE.SphereGeometry(0.15, 10, 10),
                    isPlateArm ? steelMat : leatherMat
                );
                elbowCop.position.y = -0.48;

                const vambrace = new THREE.Mesh(
                    new THREE.CylinderGeometry(0.145, 0.12, 0.40, 12),
                    isPlateArm ? ornateArmorMat : leatherMat
                );
                vambrace.position.y = -0.66;

                const gauntlet = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), darkSteelMat);
                gauntlet.scale.set(0.95, 1.15, 0.95);
                gauntlet.position.y = -0.90;

                armGroup.add(pauldronDome, pauldronLame1, pauldronRim, upperArm, elbowCop, vambrace, gauntlet);
                return armGroup;
            }

            const leftArm = buildArticulatedArm(true);
            const rightArm = buildArticulatedArm(false);
            rightArm.rotation.x = -Math.PI / 3;

            return {leftArm,rightArm};
        }

