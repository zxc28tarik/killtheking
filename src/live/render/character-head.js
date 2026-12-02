        function buildCharacterHead(profile,bootMat,plumeMat,whiteFeatherMat,hairBeardMat,skinMatChar,faceFrontMat) {
            // ---------------- 4. SCULPTED HEAD, 3D MUSTACHE/BEARD & AUTHENTIC 1600s HELMETS ----------------
            const head = new THREE.Group();
            head.position.set(0, 2.52, 0);
            head.userData.isHead = true;

            // Rounded Anatomical Cranium & Jaw
            const skullMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.32, 0.68, 16), [
                skinMatChar, skinMatChar, skinMatChar
            ]);
            skullMesh.rotation.y = Math.PI;
            skullMesh.userData.isHead = true;

            // Mapped Front Facial Mask
            const facePlate = new THREE.Mesh(
                new THREE.CylinderGeometry(0.365, 0.325, 0.64, 16, 1, true, -Math.PI * 0.35, Math.PI * 0.70),
                faceFrontMat
            );
            facePlate.userData.isHead = true;

            // 3D Sculpted Nose Bridge, Brow Ridge & 1600s Handlebar Mustache + Pointed Goatee
            const nose3D = new THREE.Mesh(new THREE.ConeGeometry(0.068, 0.22, 4), skinMatChar);
            nose3D.rotation.x = Math.PI / 2 - 0.25;
            nose3D.position.set(0, 0.02, 0.37);
            nose3D.userData.isHead = true;

            const mustacheL = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.055, 0.22, 8), hairBeardMat);
            mustacheL.rotation.z = Math.PI / 2 + 0.22;
            mustacheL.position.set(-0.09, -0.10, 0.34);
            const mustacheR = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.055, 0.22, 8), hairBeardMat);
            mustacheR.rotation.z = -Math.PI / 2 - 0.22;
            mustacheR.position.set(0.09, -0.10, 0.34);
            const goatee3D = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.26, 8), hairBeardMat);
            goatee3D.rotation.x = Math.PI;
            goatee3D.position.set(0, -0.28, 0.31);

            head.add(skullMesh, facePlate, nose3D, mustacheL, mustacheR, goatee3D);
            head.traverse(c => { if (c.isMesh) c.userData.isHead = true; });

            // Authentic 1600s Helmets & Hats
            const helmetGroup = new THREE.Group();
            helmetGroup.position.set(0, 2.74, 0);

            if (profile.role === 'knight') {
                // Authentic 1600s Close-Helm / Savoyard Armet with Pointed "Sparrow's Beak" Visor, Gold Cross, Breaths & Multi-Plume
                const helmSkull = new THREE.Mesh(new THREE.SphereGeometry(0.46, 16, 14), ornateArmorMat);
                helmSkull.scale.set(1.0, 1.08, 1.12);
                helmSkull.position.y = -0.06;

                const helmComb = new THREE.Mesh(
                    new THREE.TorusGeometry(0.44, 0.048, 8, 16, Math.PI),
                    goldMat
                );
                helmComb.rotation.y = Math.PI / 2;
                helmComb.position.y = 0.02;

                // Pointed Bevor & Articulate Visor
                const pointedVisor = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.42, 4), steelMat);
                pointedVisor.rotation.x = Math.PI / 2;
                pointedVisor.rotation.z = Math.PI / 4;
                pointedVisor.scale.set(1.0, 1.0, 0.72);
                pointedVisor.position.set(0, -0.18, 0.32);

                const eyeSlit = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.055, 0.16), new THREE.MeshBasicMaterial({ color: 0x05070b }));
                eyeSlit.position.set(0, -0.08, 0.42);

                const visorCross = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.36, 0.16), goldMat);
                visorCross.position.set(0, -0.18, 0.44);

                // Flowing Multi-segment Feather Plume on Crown
                for (let p = 0; p < 3; p++) {
                    const plumeArc = new THREE.Mesh(
                        new THREE.SphereGeometry(0.18, 10, 10),
                        p === 1 ? whiteFeatherMat : plumeMat
                    );
                    plumeArc.scale.set(0.65, 1.1, 2.2);
                    plumeArc.position.set(0, 0.48 - p * 0.12, -0.10 - p * 0.22);
                    plumeArc.rotation.x = -0.35 - p * 0.25;
                    helmetGroup.add(plumeArc);
                }

                helmetGroup.add(helmSkull, helmComb, pointedVisor, eyeSlit, visorCross);
            } else if (profile.role === 'pikeman') {
                // Authentic 1600s Spanish Tercio / Conquistador Curved Morion Helmet with High Roped Comb & Boat Brim
                const morionBowl = new THREE.Mesh(
                    new THREE.SphereGeometry(0.44, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58),
                    steelMat
                );
                morionBowl.scale.set(0.96, 1.15, 1.12);
                morionBowl.position.y = -0.08;

                // Swept Boat-Shaped Morion Brim
                const morionBrim = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.085, 8, 20), darkSteelMat);
                morionBrim.rotation.x = Math.PI / 2;
                morionBrim.scale.set(0.95, 1.32, 0.45);
                morionBrim.position.y = -0.12;

                // Tall Engraved Morion Comb (Crest)
                const highComb = new THREE.Mesh(
                    new THREE.TorusGeometry(0.42, 0.085, 8, 18, Math.PI),
                    goldMat
                );
                highComb.rotation.y = Math.PI / 2;
                highComb.scale.set(1.18, 1.35, 0.45);
                highComb.position.y = -0.04;

                const sidePlume = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), plumeMat);
                sidePlume.scale.set(0.55, 1.2, 2.2);
                sidePlume.position.set(0.42, 0.16, -0.18);
                sidePlume.rotation.x = 0.35;

                helmetGroup.add(morionBowl, morionBrim, highComb, sidePlume);
            } else if (profile.role === 'musket') {
                // Authentic 1600s Cavalier / Musketeer Wide-Brimmed Felt Hat (Cocked on one side with Jeweled Clasp & Sweeping Ostrich Plume)
                const hatCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.44, 0.46, 16), bootMat);
                hatCrown.position.y = 0.08;
                const crownTop = new THREE.Mesh(new THREE.SphereGeometry(0.38, 16, 10), bootMat);
                crownTop.scale.set(1.0, 0.35, 1.0);
                crownTop.position.y = 0.30;

                const wideBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.94, 0.94, 0.045, 24), bootMat);
                wideBrim.position.y = -0.12;
                wideBrim.rotation.z = 0.22; // Cocked brim!

                const silkHatband = new THREE.Mesh(new THREE.CylinderGeometry(0.448, 0.448, 0.10, 16), plumeMat);
                silkHatband.position.y = -0.05;

                const hatClasp = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), goldMat);
                hatClasp.position.set(-0.38, 0.02, 0.24);

                // Multi-segment sweeping white & crimson ostrich plumes
                const plume1 = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), whiteFeatherMat);
                plume1.scale.set(0.55, 1.1, 2.8);
                plume1.position.set(-0.44, 0.22, -0.14);
                plume1.rotation.set(0.28, 0.2, 0.35);

                const plume2 = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), plumeMat);
                plume2.scale.set(0.5, 0.9, 2.4);
                plume2.position.set(-0.36, 0.32, -0.26);
                plume2.rotation.set(0.42, 0.15, 0.25);

                helmetGroup.add(hatCrown, crownTop, wideBrim, silkHatband, hatClasp, plume1, plume2);
            } else {
                // Archer: 1600s Cabasset / Ribbed Steel Kettle Hat over Chainmail Coif
                const coif = new THREE.Mesh(new THREE.SphereGeometry(0.43, 14, 12), chainmailMat);
                coif.position.y = -0.12;

                const kettleDome = new THREE.Mesh(
                    new THREE.SphereGeometry(0.44, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58),
                    steelMat
                );
                kettleDome.scale.set(1.0, 1.22, 1.05);
                kettleDome.position.y = -0.02;

                const kettleBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.78, 0.08, 18), ornateArmorMat);
                kettleBrim.position.y = -0.06;

                const brassBand = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.025, 8, 18), goldMat);
                brassBand.rotation.x = Math.PI / 2;
                brassBand.position.y = -0.02;

                const feather = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.45, 8), goldMat);
                feather.position.set(0.38, 0.24, -0.14);
                feather.rotation.x = -0.35;

                helmetGroup.add(coif, kettleDome, kettleBrim, brassBand, feather);
            }

            helmetGroup.traverse(c => { if (c.isMesh) c.userData.isHead = true; });

            return {head,helmetGroup};
        }

