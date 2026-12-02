        function buildCharacterTorso(profile,tunicMat,leatherMat,buffLeatherMat) {
            // ---------------- 2. SCULPTED 1600s PEASCOD CUIRASS, TASSETS & ROLE GEAR ----------------
            const torsoGroup = new THREE.Group();
            torsoGroup.position.set(0, 1.54, 0);

            // Anatomical tapered torso core (broad chest tapering to waist)
            const baseTorso = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.41, 1.08, 14), tunicMat);
            baseTorso.scale.set(1.05, 1.0, 0.68);
            baseTorso.castShadow = true;
            torsoGroup.add(baseTorso);

            // Flared Chainmail Skirt & Pelvis Guard
            const mailSkirt = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.50, 0.36, 14), chainmailMat);
            mailSkirt.scale.set(1.06, 1.0, 0.72);
            mailSkirt.position.y = -0.48;
            torsoGroup.add(mailSkirt);

            // Embossed Leather Sword Belt + Ornate Brass Buckle + Curved Rapier/Broadsword Scabbard
            const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.13, 16), leatherMat);
            belt.scale.set(1.08, 1.0, 0.74);
            belt.position.y = -0.35;
            const buckle = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.022, 8, 12), goldMat);
            buckle.position.set(0, -0.35, 0.34);

            const scabbardGroup = new THREE.Group();
            scabbardGroup.position.set(-0.52, -0.56, -0.05);
            scabbardGroup.rotation.x = 0.48;
            scabbardGroup.rotation.z = 0.14;
            const scabbardBody = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.028, 0.88, 10), leatherMat);
            const scabbardChape = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.16, 10), goldMat);
            scabbardChape.rotation.x = Math.PI;
            scabbardChape.position.y = -0.48;
            const scabbardLocket = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.045, 0.12, 10), goldMat);
            scabbardLocket.position.y = 0.38;
            scabbardGroup.add(scabbardBody, scabbardChape, scabbardLocket);
            torsoGroup.add(belt, buckle, scabbardGroup);

            // Sculpted Steel Gorget (Segmented Neck Collar with Roped Gold Rim)
            const gorget = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.42, 0.18, 16), steelMat);
            gorget.scale.set(1.05, 1.0, 0.78);
            gorget.position.y = 0.54;
            const gorgetRim = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.022, 8, 16), goldMat);
            gorgetRim.rotation.x = Math.PI / 2;
            gorgetRim.scale.set(1.05, 0.78, 1.0);
            gorgetRim.position.y = 0.62;
            torsoGroup.add(gorget, gorgetRim);

            let capeMesh = null;

            if (profile.role === 'knight') {
                // Realistic Curved 1600s Peascod Breastplate + Central Keel Ridge + Articulated Tassets + Flowing Royal Cape
                const cuirassMain = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.45, 0.86, 16), ornateArmorMat);
                cuirassMain.scale.set(1.06, 1.0, 0.74);
                cuirassMain.position.y = 0.10;

                const chestDome = new THREE.Mesh(new THREE.SphereGeometry(0.48, 16, 12), ornateArmorMat);
                chestDome.scale.set(1.12, 0.78, 0.58);
                chestDome.position.set(0, 0.16, 0.12);

                const centerKeel = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.05, 0.82, 4), goldMat);
                centerKeel.position.set(0, 0.10, 0.37);

                const waistFlange = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.032, 8, 16), goldMat);
                waistFlange.rotation.x = Math.PI / 2;
                waistFlange.scale.set(1.06, 0.74, 1.0);
                waistFlange.position.y = -0.28;

                // Overlapping Riveted Thigh Tassets (3 curved plates per leg)
                [-0.25, 0.25].forEach(tx => {
                    for (let l = 0; l < 3; l++) {
                        const lame = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.22, 0.11, 10), ornateArmorMat);
                        lame.scale.set(1.0, 1.0, 0.55);
                        lame.position.set(tx, -0.40 - l * 0.09, 0.22 - l * 0.01);
                        lame.rotation.x = -0.15;
                        torsoGroup.add(lame);
                    }
                });

                // Draped Royal Cape with Gold Shoulder Brooches
                capeMesh = new THREE.Group();
                capeMesh.position.set(0, 0.48, -0.34);
                const capeCloth = new THREE.Mesh(
                    new THREE.CylinderGeometry(0.42, 0.64, 1.48, 14, 1, false, -Math.PI * 0.45, Math.PI * 0.90),
                    new THREE.MeshStandardMaterial({ color: profile.color, roughness: 0.52, side: THREE.DoubleSide })
                );
                capeCloth.scale.set(1.1, 1.0, 0.28);
                capeCloth.position.y = -0.68;
                capeMesh.add(capeCloth);
                capeMesh.rotation.x = 0.16;

                torsoGroup.add(cuirassMain, chestDome, centerKeel, waistFlange, capeMesh);
            } else if (profile.role === 'pikeman') {
                // 1600s Spanish Tercio Munition Cuirass + Crimson Commander Sash + Tassets
                const cuirassMain = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.44, 0.82, 16), steelMat);
                cuirassMain.scale.set(1.05, 1.0, 0.72);
                cuirassMain.position.y = 0.12;

                const chestDome = new THREE.Mesh(new THREE.SphereGeometry(0.46, 14, 12), ornateArmorMat);
                chestDome.scale.set(1.10, 0.75, 0.55);
                chestDome.position.set(0, 0.16, 0.11);

                const sash = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.065, 10, 18), new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.48 }));
                sash.scale.set(1.06, 0.74, 1.0);
                sash.rotation.x = Math.PI / 2;
                sash.rotation.y = 0.42;
                sash.position.y = 0.08;

                torsoGroup.add(cuirassMain, chestDome, sash);
            } else if (profile.role === 'musket') {
                // 1600s Suede Buff Coat + Steel Half-Gorgets + Diagonal Bandolier with 7 Realistic Wooden "12 Apostles" Powder Flasks & Bullet Pouch
                const buffCoat = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.46, 0.94, 14), buffLeatherMat);
                buffCoat.scale.set(1.06, 1.0, 0.72);
                buffCoat.position.y = 0.06;

                const bandolierRing = new THREE.Mesh(new THREE.TorusGeometry(0.49, 0.045, 8, 20), leatherMat);
                bandolierRing.scale.set(1.08, 0.75, 1.0);
                bandolierRing.rotation.x = Math.PI / 2;
                bandolierRing.rotation.y = -0.52;
                bandolierRing.position.y = 0.08;
                torsoGroup.add(buffCoat, bandolierRing);

                // Hanging Cylindrical Powder Charges ("12 Apostles") with Brass Caps & Cord
                for (let f = -3; f <= 3; f++) {
                    const flaskGroup = new THREE.Group();
                    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.046, 0.19, 10), darkWoodMat);
                    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.036, 0.06, 10), goldMat);
                    cap.position.y = 0.12;
                    flaskGroup.add(body, cap);
                    flaskGroup.position.set(f * 0.13, 0.05 + f * 0.065, 0.36 - Math.abs(f) * 0.025);
                    flaskGroup.rotation.z = (f % 2 === 0 ? 0.08 : -0.08);
                    torsoGroup.add(flaskGroup);
                }
            } else if (profile.role === 'archer') {
                // Studded Leather Brigandine + Brass Chest Buckles + Detailed Cylindrical Back Quiver with Feathered Arrows
                const brigandine = new THREE.Mesh(new THREE.CylinderGeometry(0.53, 0.43, 0.88, 14), leatherMat);
                brigandine.scale.set(1.05, 1.0, 0.70);
                brigandine.position.y = 0.08;

                // Rivet studs across the leather brigandine
                for (let r = -1; r <= 1; r++) {
                    for (let c = -2; c <= 2; c++) {
                        const stud = new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 6), goldMat);
                        stud.position.set(c * 0.14, 0.08 + r * 0.20, 0.35 - Math.abs(c) * 0.02);
                        torsoGroup.add(stud);
                    }
                }

                const quiver = new THREE.Group();
                quiver.position.set(0.22, 0.16, -0.42);
                quiver.rotation.z = -0.30;
                const qTube = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.12, 0.86, 12), leatherMat);
                const qRim = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.02, 8, 14), goldMat);
                qRim.rotation.x = Math.PI / 2;
                qRim.position.y = 0.42;
                quiver.add(qTube, qRim);

                for (let a = -2; a <= 2; a++) {
                    const qArrow = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.48, 6), darkWoodMat);
                    qArrow.position.set(a * 0.04, 0.46, (a % 2) * 0.03);
                    const qFletch = new THREE.Mesh(new THREE.ConeGeometry(0.038, 0.14, 4), rubyMat);
                    qFletch.position.set(a * 0.04, 0.66, (a % 2) * 0.03);
                    quiver.add(qArrow, qFletch);
                }
                torsoGroup.add(brigandine, quiver);
            }

            return {torsoGroup,capeMesh};
        }

