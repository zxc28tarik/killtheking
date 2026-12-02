        function buildCharacterHeldEquipment(profile,group,plumeMat,whiteFeatherMat,leftArm,rightArm) {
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
            return weaponMount;
        }

