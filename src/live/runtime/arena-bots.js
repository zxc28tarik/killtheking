        function botTeam(bot) { return ArenaTeams.teamForBot(bot.id); }
        function arenaCanTarget(bot,type,id) {
            if (arenaMode !== 'tdm') return true;
            const targetTeam = type === 'player' ? ArenaTeams.PLAYER_TEAM
                : bots[id] ? ArenaTeams.teamForBot(bots[id].id) : null;
            return !!targetTeam && ArenaTeams.mayTarget(arenaMode,botTeam(bot),targetTeam);
        }
        // Use the known level-design spawn pool, but prefer locations away from living fighters.
        function chooseArenaRespawn(pool, excludedBot = null, includePlayer = true) {
            const team = excludedBot ? botTeam(excludedBot) : ArenaTeams.PLAYER_TEAM;
            const candidates = ArenaTeams.spawnCandidates(pool,arenaMode,team);
            // All living actors count for clearance: even a same-team ally
            // should not spawn directly on top of a teammate.
            const threats = bots.filter(other => other !== excludedBot && !other.dead)
                .map(other => other.mesh.position);
            if (includePlayer && isGameActive) threats.push(player.pos);
            const preferred = ArenaSpawnSafety.chooseSpawn(candidates, threats);
            // Use the nearest valid point so a new fighter cannot spawn in battlements.
            const cell = navigator.nearest(preferred);
            return cell ? new THREE.Vector3(cell.x, cell.y, cell.z) : preferred;
        }
        const flyingHelmets = [];
        const worldLabelsContainer = document.getElementById('world-labels-container');

        function createBotMesh(profile) {
            const group = new THREE.Group();

            const tunicMat = new THREE.MeshStandardMaterial({ color: profile.color, roughness: 0.62 });
            const secondaryClothMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.72 });
            const leatherMat = new THREE.MeshStandardMaterial({
                map: walnutTexBundle.map,
                bumpMap: walnutTexBundle.bumpMap,
                bumpScale: 0.04,
                color: 0x7c4722,
                roughness: 0.58
            });
            const buffLeatherMat = new THREE.MeshStandardMaterial({
                bumpMap: walnutTexBundle.bumpMap,
                bumpScale: 0.03,
                color: 0xc2874e,
                roughness: 0.64
            });
            const bootMat = new THREE.MeshStandardMaterial({ color: 0x1c1917, roughness: 0.55, metalness: 0.12 });
            const plumeMat = new THREE.MeshStandardMaterial({ color: profile.color, roughness: 0.42 });
            const whiteFeatherMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 });
            const hairBeardMat = new THREE.MeshStandardMaterial({
                color: profile.role === 'musket' ? 0x1c1917 : 0x3b2313,
                roughness: 0.75
            });
            const skinMatChar = new THREE.MeshStandardMaterial({ color: 0xe0a96d, roughness: 0.55 });
            const faceFrontMat = new THREE.MeshStandardMaterial({
                map: charFaceTextures[profile.role] || charFaceTextures.knight,
                roughness: 0.52
            });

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

            // ---------------- 5. REALISTIC 3D WEAPONS & SHIELDS IN BOT HANDS ----------------
            const weaponMount = new THREE.Group();
            weaponMount.position.set(0, -0.88, 0.25);

            if (profile.fieldSwordsman) {
                // Field swordsmen replace the knight model: infantry cuirass,
                // drawn arming sword, no mounted-style shield or knight kit.
                const grip=new THREE.Mesh(new THREE.CylinderGeometry(.033,.039,.29,8),darkWoodMat);
                grip.position.y=-.14;
                const cross=new THREE.Mesh(new THREE.CylinderGeometry(.019,.022,.48,8),goldMat);
                cross.rotation.z=Math.PI/2;
                const edge=new THREE.Mesh(new THREE.CylinderGeometry(.004,.062,1.63,4),steelMat);
                edge.rotation.y=Math.PI/4;edge.position.y=.82;
                weaponMount.add(grip,cross,edge);
                weaponMount.rotation.x=Math.PI/3;
            } else if (profile.role === 'knight') {
                // Forged Diamond-Section Broadsword + Swept Crossguard + Pommel
                const bHilt = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.042, 0.34, 10), darkWoodMat);
                bHilt.position.y = -0.16;
                const bPommel = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 10), goldMat);
                bPommel.position.y = -0.34;
                const bGuard = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.028, 0.56, 10), goldMat);
                bGuard.rotation.z = Math.PI / 2;
                const bBlade = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.075, 1.68, 4), steelMat);
                bBlade.scale.set(1.0, 1.0, 0.32);
                bBlade.rotation.y = Math.PI / 4;
                bBlade.position.y = 0.84;
                const bFuller = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.020, 1.15, 8), goldMat);
                bFuller.scale.set(1.0, 1.0, 0.45);
                bFuller.position.y = 0.62;
                weaponMount.add(bHilt, bPommel, bGuard, bBlade, bFuller);
                weaponMount.rotation.x = Math.PI / 3;

                // Curved Heraldic Heater Shield with Steel Boss attached to Left Arm
                const shieldGroup = new THREE.Group();
                const sMat = profile.color === 0xb91c1c
                    ? redShieldMat
                    : new THREE.MeshStandardMaterial({ map: blueHeraldicTex, bumpMap: armorPlateBundle.bumpMap, bumpScale: 0.04, roughness: 0.38, metalness: 0.35 });
                const sBoard = new THREE.Mesh(
                    new THREE.CylinderGeometry(0.54, 0.36, 1.14, 16, 1, false, 0, Math.PI * 0.72),
                    sMat
                );
                sBoard.rotation.y = Math.PI * 0.14;
                sBoard.scale.set(0.42, 1.0, 1.0);
                const sBoss = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 10), goldMat);
                sBoss.position.set(-0.20, 0.05, 0);
                shieldGroup.add(sBoard, sBoss);
                shieldGroup.position.set(-0.20, -0.58, 0.28);
                leftArm.add(shieldGroup);
                leftArm.rotation.x = -0.45;
            } else if (profile.role === 'pikeman') {
                // Realistic 1600s Winged Halberd / Partisan with Crescent Axe, Rear Fluke & Silk Pennant
                const pShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.046, profile.fieldKit?4.90:3.45, 10), darkWoodMat);
                pShaft.rotation.x = Math.PI / 2;
                pShaft.position.z = profile.fieldKit?1.60:0.90;
                const pCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.048, 0.28, 10), goldMat);
                pCollar.rotation.x = Math.PI / 2;
                pCollar.position.z = profile.fieldKit?3.25:2.15;
                const pAxe = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.03, 14, 1, false, 0, Math.PI * 0.65), steelMat);
                pAxe.rotation.z = Math.PI / 2;
                pAxe.position.z = profile.fieldKit?3.40:2.25;
                const pSpike = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.08, 0.78, 4), steelMat);
                pSpike.scale.set(1.0, 1.0, 0.42);
                pSpike.rotation.x = Math.PI / 2;
                pSpike.position.z = profile.fieldKit?3.94:2.75;
                const pennant = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.62, 4), plumeMat);
                pennant.position.set(0, -0.28, profile.fieldKit?3.05:1.95);
                weaponMount.add(pShaft, pCollar, pAxe, pSpike, pennant);
                weaponMount.rotation.x = Math.PI / 2.8;
            } else if (profile.role === 'archer') {
                // Composite Recurve Longbow + Nocked Bodkin Arrow
                const bRiser = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.42, 10), goldMat);
                const bTop = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.038, 0.62, 10), darkWoodMat);
                bTop.position.set(0, 0.48, -0.08);
                bTop.rotation.x = 0.28;
                const bBot = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.02, 0.62, 10), darkWoodMat);
                bBot.position.set(0, -0.48, -0.08);
                bBot.rotation.x = -0.28;
                const bString = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 1.48, 6), whiteFeatherMat);
                bString.position.z = -0.22;
                const nockedArr = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.25, 8), goldMat);
                nockedArr.rotation.x = Math.PI / 2;
                nockedArr.position.z = 0.35;
                weaponMount.add(bRiser, bTop, bBot, bString, nockedArr);
                weaponMount.rotation.x = Math.PI / 2.2;
            } else {
                // Realistic 1600s Flintlock Musket in Bot Hands (Walnut Stock, Round Steel Barrel, Brass Bands, Flintlock Hammer & Ramrod)
                const mStock = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.082, 1.72, 10), musketWoodMat);
                mStock.rotation.x = Math.PI / 2;
                mStock.scale.set(0.75, 1.0, 1.25);
                mStock.position.z = 0.58;
                const mBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.058, 2.08, 14), musketIronMat);
                mBarrel.rotation.x = Math.PI / 2;
                mBarrel.position.set(0, 0.08, 0.84);
                const mMuzzle = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.048, 0.10, 14), musketBrassMat);
                mMuzzle.rotation.x = Math.PI / 2;
                mMuzzle.position.set(0, 0.08, 1.86);
                for (let b = 0; b < 3; b++) {
                    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.07, 12), musketBrassMat);
                    band.rotation.x = Math.PI / 2;
                    band.position.set(0, 0.05, 0.65 + b * 0.42);
                    weaponMount.add(band);
                }
                const mLock = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.14, 0.28), musketIronMat);
                mLock.position.set(0.06, 0.06, 0.32);
                weaponMount.add(mStock, mBarrel, mMuzzle, mLock);
                weaponMount.rotation.x = Math.PI / 2.8;
            }
            rightArm.add(weaponMount);
            group.userData.fieldPrimaryWeapon=weaponMount;
            if(profile.fieldKit&&profile.fieldPlayer){
                const drawn=new THREE.Group();
                const grip=new THREE.Mesh(new THREE.CylinderGeometry(.03,.034,.27,8),darkWoodMat);
                grip.position.y=-.13;
                const guard=new THREE.Mesh(new THREE.CylinderGeometry(.017,.021,.42,8),goldMat);
                guard.rotation.z=Math.PI/2;
                const blade=new THREE.Mesh(new THREE.CylinderGeometry(.004,.065,1.58,4),steelMat);
                blade.position.y=.81;
                drawn.add(grip,guard,blade);
                drawn.position.set(0,-.87,.25);
                drawn.rotation.x=Math.PI/3;
                drawn.visible=false;
                rightArm.add(drawn);
                group.userData.fieldDrawnSword=drawn;
            }
            // A sheathed, visibly full-sized steel sword for field pike/bow/musket.
            // One shared rig part; the army renderer will batch its geometry.
            if(profile.fieldKit&&!profile.fieldSwordsman){
                const scabbard=new THREE.Group();
                const sheath=new THREE.Mesh(new THREE.CylinderGeometry(.029,.038,1.28,7),leatherMat);
                sheath.position.y=-.63;
                const mouth=new THREE.Mesh(new THREE.CylinderGeometry(.041,.041,.10,8),goldMat);
                const grip=new THREE.Mesh(new THREE.CylinderGeometry(.027,.031,.29,8),darkWoodMat);
                grip.position.y=.20;
                const guard=new THREE.Mesh(new THREE.CylinderGeometry(.015,.018,.34,8),steelMat);
                guard.position.y=.04;guard.rotation.z=Math.PI/2;
                scabbard.add(sheath,mouth,grip,guard);
                scabbard.position.set(-.50,-.28,.08);
                scabbard.rotation.z=-.25;
                torsoGroup.add(scabbard);
                group.userData.fieldScabbard=scabbard;
            }

            group.add(leftLeg, rightLeg, torsoGroup, head, helmetGroup, leftArm, rightArm);
            group._parts = { leftLeg, rightLeg, leftArm, rightArm, head, torso: torsoGroup, helmetGroup, capeMesh };
            // The existing illustrated meshes double as anatomical hit regions.
            // Classify by parent rig rather than a global vertical guess where possible.
            for (const [part,zone] of [[leftLeg,'leg'],[rightLeg,'leg'],
                [leftArm,'arm'],[rightArm,'arm'],[torsoGroup,'body'],
                [head,'head'],[helmetGroup,'head']]) {
                part.traverse(child => { if (child.isMesh) child.userData.hitZone = zone; });
            }
            // Carried blades and gun barrels are not vulnerable body parts.
            weaponMount.traverse(child => {
                if (child.isMesh) child.userData.hitZone = 'ignore';
            });
            return group;
        }

        // Build Player's Own 3D Character Model for [P] Third-Person Camera View!
        function buildPlayerThirdPersonCharacters() {
            playerCharGroup = new THREE.Group();
            playerCharGroup.visible = false;
            const playerProfiles = [
                { role: 'knight', color: 0xd97706 },
                { role: 'pikeman', color: 0x0284c7 },
                { role: 'archer', color: 0x16a34a },
                { role: 'musket', color: 0xb91c1c }
            ];
            playerProfiles.forEach((prof, idx) => {
                const m = createBotMesh(prof);
                m.visible = (idx === player.classIdx);
                playerCharGroup.add(m);
                playerClassModels.push(m);
                if(idx>0){
                    const field=createBotMesh({...prof,fieldKit:true,fieldPlayer:true});
                    field.visible=false;
                    playerCharGroup.add(field);
                    fieldPlayerClassModels[idx]=field;
                }
            });
            scene.add(playerCharGroup);
        }
        buildPlayerThirdPersonCharacters();

        function spawnBots() {
            BOT_PROFILES.forEach((profile, i) => {
                const mesh = createBotMesh(profile);
                const spawnList = profile.preferWall ? RAMPART_SPAWNS : COURTYARD_SPAWNS;
                const sp = spawnList[i % spawnList.length];
                const initialNode = navigator.nearest(sp);
                if (initialNode) mesh.position.set(initialNode.x, initialNode.y, initialNode.z);
                else mesh.position.copy(sp);
                scene.add(mesh);

                const label = document.createElement('div');
                label.className = 'absolute -translate-x-1/2 -translate-y-full flex flex-col items-center pointer-events-none';
                label.innerHTML = `
                    <div class="text-[11px] font-extrabold text-white krunker-text whitespace-nowrap mb-0.5">
                        ${profile.name} <span class="text-amber-300">[${profile.weapon}]</span>
                    </div>
                    <div class="w-14 h-2 bg-black/85 border border-black rounded-sm overflow-hidden p-[1px]">
                        <div class="bot-hp-fill h-full bg-rose-500 transition-all duration-75" style="width: 100%;"></div>
                    </div>
                `;
                worldLabelsContainer.appendChild(label);

                const botObj = {
                    id: i,
                    teamId: ArenaTeams.teamForBot(i),
                    name: profile.name,
                    role: profile.role,
                    weapon: profile.weapon,
                    preferWall: profile.preferWall,
                    range: profile.range,
                    speed: profile.speed,
                    damage: profile.damage,
                    hp: 100,
                    maxHp: 100,
                    hasHelmet: true,
                    mesh,
                    label,
                    hpFill: label.querySelector('.bot-hp-fill'),
                    vel: new THREE.Vector3(),
                    targetPoint: (profile.preferWall ? RAMPART_SPAWNS : COURTYARD_SPAWNS)[(i + 2) % 5].clone(),
                    navPath: [],
                    navGoal: null,
                    navRefresh: 0,
                    navStuck: 0,
                    navRecovery: ArenaBotRecovery.create(),
                    navLastPosition: mesh.position.clone(),
                    tacticMode: 'patrol', tacticGoal: null, tacticTargetKey: null,
                    tacticLastTarget: null, tacticRefresh: 0,
                    attackTimer: 0.85 + Math.random() * 0.75,
                    lastRangedShotAt: -Infinity,
                    staggerTime: 0,
                    meleeWindup: 0,
                    rangedWindup: 0,
                    windupTargetKey: null,
                    guardTime: 0,
                    guardParryTime: 0,
                    guardCooldown: 0,
                    guardFacingYaw: 0,
                    guardAttempts: 0,
                    duel: ArenaBotDuel.create(),
                    walkCycle: Math.random() * 10,
                    motionState: ArenaCharacterMotion.createState(Math.random() * Math.PI * 2),
                    strikePoseTime: 0,
                    hitFlashTimer: 0,
                    hitReactionTime: 0,
                    underFireUntil: 0,
                    hitLeanSign: 1,
                    dead: false,
                    respawnTimer: 0,
                    fallDirection: 1,
                    // Free-for-all arena: independent opponents, not a player-only pursuit.
                    arenaTargetType: null,
                    arenaTargetId: null,
                    arenaLockTime: 0,
                    brainTargetRefresh: 0,
                    arenaAggroType: null,
                    arenaAggroId: null,
                    arenaAggroUntil: 0,
                    arenaKills: 0,
                    arenaDeaths: 0
                };

                mesh.traverse(child => {
                    if (child.isMesh) child.userData.botIndex = i;
                });

                bots.push(botObj);
            });
        }
        spawnBots();

        // Pop enemy helmet into the air on Headshot!
        function popBotHelmet(bot) {
            if (!bot.hasHelmet) return;
            bot.hasHelmet = false;
            const helm = bot.mesh._parts.helmetGroup;
            helm.visible = false;

            const flyingHelm = helm.clone();
            flyingHelm.visible = true;
            flyingHelm.position.copy(bot.mesh.position).add(new THREE.Vector3(0, 2.75, 0));
            scene.add(flyingHelm);

            flyingHelmets.push({
                mesh: flyingHelm,
                vel: new THREE.Vector3((Math.random() - 0.5) * 6, 9 + Math.random() * 4, (Math.random() - 0.5) * 6),
                rotVel: new THREE.Vector3(Math.random() * 10, Math.random() * 10, Math.random() * 10),
                life: 2.2
            });
        }

