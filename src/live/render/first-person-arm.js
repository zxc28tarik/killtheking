        function createDetailedFirstPersonArm(sleeveColor = 0x7f1d1d, isLeft = false) {
            const armGroup = new THREE.Group();
            const puffMat = new THREE.MeshStandardMaterial({ color: sleeveColor, roughness: 0.68 });

            // Anatomical tapered upper sleeve with 1600s gold slash puffs
            const upperSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.072, 0.34, 12), puffMat);
            upperSleeve.rotation.x = Math.PI / 2;
            upperSleeve.position.set(0, 0, 0.14);

            const elbowCouter = new THREE.Mesh(new THREE.SphereGeometry(0.078, 12, 10), ornateArmorMat);
            elbowCouter.scale.set(1.0, 0.85, 1.15);
            elbowCouter.position.set(0, 0, -0.01);

            // Sculpted Steel Vambrace (Tapered Forearm Tube) + Brass Hinged Cuff
            const bracer = new THREE.Mesh(new THREE.CylinderGeometry(0.060, 0.072, 0.26, 14), ornateArmorMat);
            bracer.rotation.x = Math.PI / 2;
            bracer.position.set(0, 0, -0.14);

            const cuffRing = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.012, 8, 16), goldMat);
            cuffRing.position.set(0, 0, -0.02);

            const wristRing = new THREE.Mesh(new THREE.TorusGeometry(0.058, 0.010, 8, 16), goldMat);
            wristRing.position.set(0, 0, -0.26);

            // Articulated Steel Gauntlet & Individual Curled Fingers
            const handPalm = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.058, 0.11, 10), darkSteelMat);
            handPalm.rotation.x = Math.PI / 2;
            handPalm.scale.set(1.15, 0.82, 1.0);
            handPalm.position.set(0, 0.005, -0.32);

            const knucklePlate = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.12, 8), goldMat);
            knucklePlate.rotation.z = Math.PI / 2;
            knucklePlate.position.set(0, 0.052, -0.36);

            for (let f = -1.5; f <= 1.5; f += 1.0) {
                const finger = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.014, 0.085, 8), steelMat);
                finger.position.set(f * 0.028, -0.012, -0.39);
                finger.rotation.x = 0.45;
                armGroup.add(finger);
            }
            const thumb = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.016, 0.08, 8), steelMat);
            thumb.position.set(isLeft ? 0.058 : -0.058, 0.022, -0.34);
            thumb.rotation.set(0.3, 0, isLeft ? -0.5 : 0.5);

            armGroup.add(upperSleeve, elbowCouter, bracer, cuffRing, wristRing, handPalm, knucklePlate, thumb);
            return armGroup;
        }

