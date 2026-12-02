        function buildCharacterLegs(profile,secondaryClothMat,leatherMat,bootMat) {
            // ---------------- 1. ANATOMICAL ARTICULATED LEGS (Tapered Thighs, Winged Knee Poleyns, Greaves & Spurs) ----------------
            function buildArticulatedLeg(isLeft) {
                const legGroup = new THREE.Group();
                legGroup.position.set(isLeft ? -0.26 : 0.26, 1.0, 0);

                // Tapered Upper Thigh (1600s Breeches or Plate Cuisse)
                const isArmoredLeg = profile.role === 'knight' || profile.role === 'pikeman';
                const thigh = new THREE.Mesh(
                    new THREE.CylinderGeometry(0.21, 0.17, 0.48, 12),
                    isArmoredLeg ? ornateArmorMat : secondaryClothMat
                );
                thigh.position.y = -0.22;

                // Sculpted Steel Knee Cop (Poleyn) with Side Wing & Gold Trim
                const kneeCop = new THREE.Mesh(
                    new THREE.SphereGeometry(0.18, 12, 10),
                    isArmoredLeg ? steelMat : leatherMat
                );
                kneeCop.scale.set(0.95, 0.75, 1.15);
                kneeCop.position.set(0, -0.46, 0.04);

                const kneeRing = new THREE.Mesh(new THREE.TorusGeometry(0.165, 0.018, 8, 14), goldMat);
                kneeRing.rotation.x = Math.PI / 2;
                kneeRing.position.set(0, -0.46, 0.01);

                // Tapered Shin Greave or Cavalier Bucket-Top Boot
                const shin = new THREE.Mesh(
                    new THREE.CylinderGeometry(0.165, 0.135, 0.46, 12),
                    profile.role === 'knight' ? steelMat : bootMat
                );
                shin.position.y = -0.72;

                // Flared Cavalier Boot Cuff / Steel Greave Rim
                const bootCuff = new THREE.Mesh(
                    new THREE.CylinderGeometry(0.19, 0.165, 0.14, 12),
                    profile.role === 'knight' ? goldMat : leatherMat
                );
                bootCuff.position.y = -0.53;

                // Anatomical Rounded Foot / Articulated Steel Sabaton + Golden Heel Spur
                const foot = new THREE.Mesh(
                    new THREE.CylinderGeometry(0.12, 0.14, 0.48, 10),
                    profile.role === 'knight' ? darkSteelMat : bootMat
                );
                foot.rotation.x = Math.PI / 2;
                foot.scale.set(1.0, 1.0, 0.68);
                foot.position.set(0, -0.91, 0.09);

                const spur = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.12, 6), goldMat);
                spur.rotation.x = -Math.PI / 2;
                spur.position.set(0, -0.89, -0.17);

                legGroup.add(thigh, kneeCop, kneeRing, shin, bootCuff, foot, spur);
                return legGroup;
            }

            const leftLeg = buildArticulatedLeg(true);
            const rightLeg = buildArticulatedLeg(false);

            return {leftLeg,rightLeg};
        }

