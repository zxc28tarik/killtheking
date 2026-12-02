        // ============================================================================
        // 5. FIRST-PERSON 3D WEAPON VIEWMODELS v4.0 REALISTIC (Forged Steel, Walnut & Flintlock)
        // ============================================================================
        const weaponHolder = new THREE.Group();
        camera.add(weaponHolder);
        scene.add(camera);

        const viewmodels = [];
        // Invisible model-tip anchors for real-geometry calibration in desktop QA.
        const visualWeaponTipMarkers = [];
        const visualWeaponGripMarkers = [];
        let leftShieldGroup = null;
        let bowArrowMesh = null;
        let bowStringMesh = null;
        let musketHammerMesh = null;
        let musketRamrodMesh = null;
        let quickDaggerGroup = null;
        let fieldSwordGroup = null;
        let meleeSlashTrailMesh = null;

        const steelMat = new THREE.MeshStandardMaterial({
            map: armorPlateBundle.map,
            bumpMap: armorPlateBundle.bumpMap,
            bumpScale: 0.03,
            color: 0xffffff,
            metalness: 0.92,
            roughness: 0.23
        });
        const gunmetalMat = new THREE.MeshStandardMaterial({
            map: armorPlateBundle.map,
            bumpMap: armorPlateBundle.bumpMap,
            bumpScale: 0.04,
            color: 0x9ca3af,
            metalness: 0.90,
            roughness: 0.24
        });
        const darkSteelMat = new THREE.MeshStandardMaterial({
            bumpMap: armorPlateBundle.bumpMap,
            bumpScale: 0.04,
            color: 0x4b5563,
            metalness: 0.88,
            roughness: 0.28
        });
        const goldMat = new THREE.MeshStandardMaterial({
            bumpMap: armorPlateBundle.bumpMap,
            bumpScale: 0.02,
            color: 0xfbbf24,
            metalness: 0.88,
            roughness: 0.20
        });
        // WG02: packed, shared metal microfinish. Red = height, green = roughness.
        // Periodic grain avoids a visible UV seam; no random work during gameplay.
        const musketIronSurface=(()=>{
            const size=64,data=new Uint8Array(size*size*4),tau=Math.PI*2;
            const byte=v=>Math.max(0,Math.min(255,Math.round(v)));
            let seed=1600;
            for(let y=0;y<size;y++)for(let x=0;x<size;x++){
                seed=(Math.imul(seed,1664525)+1013904223)>>>0;
                const u=x/size*tau,v=y/size*tau;
                const grain=(seed>>>24)/255-.5;
                const flow=Math.sin(u*11+Math.sin(v)*.28);
                const tooling=Math.sin(u*23+Math.sin(v*2)*.19);
                const mottling=Math.sin(u*3+v)*Math.cos(v*2-u);
                const i=(y*size+x)*4;
                data[i]=byte(128+flow*9+tooling*4+grain*9);
                data[i+1]=byte(188+mottling*21+flow*10+grain*8);
                data[i+2]=255;data[i+3]=255;
            }
            const t=new THREE.DataTexture(data,size,size,THREE.RGBAFormat);
            t.wrapS=t.wrapT=THREE.RepeatWrapping;
            t.magFilter=THREE.LinearFilter;
            t.minFilter=THREE.LinearMipmapLinearFilter;
            t.generateMipmaps=true;t.needsUpdate=true;
            return t;
        })();
        const musketIronMat=new THREE.MeshStandardMaterial({
            name:'WG02 satin forged iron',color:0x85888b,
            metalness:.87,roughness:.68,roughnessMap:musketIronSurface,
            bumpMap:musketIronSurface,bumpScale:.00065,envMapIntensity:.85
        });
        const musketBrassMat=new THREE.MeshStandardMaterial({
            name:'WG02 aged satin brass',color:0xb29a68,
            metalness:.80,roughness:.74,roughnessMap:musketIronSurface,
            envMapIntensity:.78
        });
        // A single small, baked stock texture: grain follows the cylinder length.
        const musketWalnutMap=(()=>{
            const size=128,data=new Uint8Array(size*size*4),tau=Math.PI*2;
            let seed=1776;
            for(let y=0;y<size;y++)for(let x=0;x<size;x++){
                seed=(Math.imul(seed,1664525)+1013904223)>>>0;
                const u=x/size*tau,v=y/size*tau;
                const warp=u+.045*Math.sin(v)+.025*Math.sin(2*v+u);
                const rings=Math.sin(warp*9+.25*Math.sin(u*3));
                const fiber=Math.sin(warp*31+.5*Math.sin(u*5));
                const grain=(seed>>>24)/255-.5;
                const tone=rings*9+fiber*3+grain*3+Math.sin(u*3)*5;
                const i=(y*size+x)*4;
                data[i]=87+tone;data[i+1]=48+tone*.62;data[i+2]=27+tone*.38;data[i+3]=255;
            }
            const t=new THREE.DataTexture(data,size,size,THREE.RGBAFormat);
            t.encoding=THREE.sRGBEncoding;
            t.wrapS=t.wrapT=THREE.RepeatWrapping;
            t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;
            t.generateMipmaps=true;t.needsUpdate=true;
            return t;
        })();
        const musketWoodMat=new THREE.MeshStandardMaterial({
            name:'WG02 longitudinal oiled walnut',map:musketWalnutMap,
            metalness:0,roughness:.64,envMapIntensity:.38
        });
        const rubyMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, metalness: 0.25, roughness: 0.08, emissive: 0x450a0a });
        const darkWoodMat = new THREE.MeshStandardMaterial({
            map: walnutTexBundle.map,
            bumpMap: walnutTexBundle.bumpMap,
            bumpScale: 0.05,
            roughness: 0.52,
            metalness: 0.06
        });
        const redShieldMat = new THREE.MeshStandardMaterial({
            map: heraldicShieldTex,
            bumpMap: armorPlateBundle.bumpMap,
            bumpScale: 0.04,
            roughness: 0.38,
            metalness: 0.35
        });
        const ornateArmorMat = new THREE.MeshStandardMaterial({
            map: armorPlateBundle.map,
            bumpMap: armorPlateBundle.bumpMap,
            bumpScale: 0.06,
            metalness: 0.90,
            roughness: 0.28
        });
        const chainmailMat = new THREE.MeshStandardMaterial({
            map: chainmailTex,
            bumpMap: chainmailTex,
            bumpScale: 0.08,
            metalness: 0.78,
            roughness: 0.42
        });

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

        function buildViewmodels() {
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

            // [3] MUSKETEER: ULTRA-DETAILED 1600 FLINTLOCK MUSKET (Octagonal-to-round barrel, Flash Pan, Frizzen, S-Hammer & Flint, Trigger Guard)
            const musketGroup = new THREE.Group();
            const rightArm3 = createDetailedFirstPersonArm(0x78350f, false);
            rightArm3.position.set(0.26, -0.29, -0.22);
            const leftSupportArm3 = createDetailedFirstPersonArm(0x78350f, true);
            leftSupportArm3.position.set(0.15, -0.25, -0.62);
            leftSupportArm3.rotation.y = -0.32;

            // 1. Sculpted Walnut Fore-stock & Curved 1600s Fishtail Buttstock
            const foreStock = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.046, 0.92, 10), musketWoodMat);
            foreStock.rotation.x = Math.PI / 2;
            foreStock.scale.set(1.0, 1.0, 1.15);
            foreStock.position.set(0.26, -0.19, -0.82);

            const wristGrip = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.042, 0.28, 10), musketWoodMat);
            wristGrip.rotation.x = Math.PI / 2 - 0.24;
            wristGrip.position.set(0.26, -0.22, -0.30);

            const buttStock = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.068, 0.36, 10), musketWoodMat);
            buttStock.rotation.x = Math.PI / 2 - 0.18;
            buttStock.scale.set(0.72, 1.0, 1.35);
            buttStock.position.set(0.26, -0.27, -0.06);

            const brassButtplate = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.068, 0.04, 10), musketBrassMat);
            brassButtplate.rotation.x = Math.PI / 2 - 0.18;
            brassButtplate.scale.set(0.74, 1.0, 1.36);
            brassButtplate.position.set(0.26, -0.30, 0.11);

            const stockFiligree = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.032, 0.28), musketBrassMat);
            stockFiligree.position.set(0.26, -0.20, -0.45);

            // 2. Forged Octagonal Breech + Round Tapered Steel Barrel + Hollow Muzzle Bore
            const breechOctagon = new THREE.Mesh(new THREE.CylinderGeometry(0.040, 0.045, 0.48, 8), musketIronMat);
            breechOctagon.rotation.x = Math.PI / 2;
            breechOctagon.position.set(0.26, -0.14, -0.52);

            const roundBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.039, 0.88, 16), musketIronMat);
            roundBarrel.rotation.x = Math.PI / 2;
            roundBarrel.position.set(0.26, -0.14, -1.16);

            const muzzleFlare = new THREE.Mesh(new THREE.CylinderGeometry(0.039, 0.033, 0.07, 16), musketBrassMat);
            muzzleFlare.rotation.x = Math.PI / 2;
            muzzleFlare.position.set(0.26, -0.14, -1.58);

            const muzzleBore = new THREE.Mesh(
                new THREE.CylinderGeometry(0.026, 0.026, 0.04, 14),
                new THREE.MeshBasicMaterial({ color: 0x050505 })
            );
            muzzleBore.rotation.x = Math.PI / 2;
            muzzleBore.position.set(0.26, -0.14, -1.60);

            // 3. Brass Barrel Bands & Sights
            [-0.78, -1.12, -1.44].forEach(bz => {
                const band = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.046, 0.045, 12), musketBrassMat);
                band.rotation.x = Math.PI / 2;
                band.scale.set(1.0, 1.0, 1.25);
                band.position.set(0.26, -0.165, bz);
                musketGroup.add(band);
            });

            const rearSight = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.026, 0.04), musketBrassMat);
            rearSight.position.set(0.26, -0.095, -0.44);
            const frontSight = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.042, 0.03), musketBrassMat);
            frontSight.position.set(0.26, -0.098, -1.54);

            // 4. Authentic 1600s Flintlock Mechanism (Lockplate, Flash Pan, Frizzen & S-Hammer holding Flint)
            const lockPlate = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.065, 0.26), musketIronMat);
            lockPlate.position.set(0.21, -0.16, -0.46);

            const flashPan = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.020, 0.035, 10), musketBrassMat);
            flashPan.position.set(0.19, -0.14, -0.50);

            const frizzenSteel = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.095, 0.045), musketIronMat);
            frizzenSteel.position.set(0.19, -0.095, -0.52);
            frizzenSteel.rotation.x = 0.25;

            // Animated S-Curved Flintlock Hammer Group (Cock + Jaws + Real Flint Stone)
            musketHammerMesh = new THREE.Group();
            musketHammerMesh.position.set(0.195, -0.15, -0.43);
            const hammerNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.018, 0.11, 8), musketBrassMat);
            hammerNeck.position.set(0, 0.05, 0);
            const hammerJaws = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.032, 0.058), musketIronMat);
            hammerJaws.position.set(0, 0.095, -0.02);
            const flintStone = new THREE.Mesh(
                new THREE.ConeGeometry(0.018, 0.048, 4),
                new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.35 })
            );
            flintStone.rotation.x = -Math.PI / 2;
            flintStone.position.set(0, 0.095, -0.055);
            musketHammerMesh.add(hammerNeck, hammerJaws, flintStone);

            // 5. Brass Trigger Guard & Curved Trigger
            const triggerGuard = new THREE.Mesh(new THREE.TorusGeometry(0.048, 0.008, 8, 14, Math.PI), musketBrassMat);
            triggerGuard.rotation.y = Math.PI / 2;
            triggerGuard.rotation.x = Math.PI;
            triggerGuard.position.set(0.26, -0.23, -0.38);

            const triggerMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.008, 0.045, 6), musketIronMat);
            triggerMesh.rotation.x = 0.35;
            triggerMesh.position.set(0.26, -0.235, -0.38);

            // 6. Cylindrical Ramrod with Brass Tip (Animated during Reload!)
            musketRamrodMesh = new THREE.Group();
            const rodShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.010, 0.010, 1.18, 8), musketIronMat);
            rodShaft.rotation.x = Math.PI / 2;
            const rodBrassTip = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.011, 0.08, 10), musketBrassMat);
            rodBrassTip.rotation.x = Math.PI / 2;
            rodBrassTip.position.z = -0.58;
            musketRamrodMesh.add(rodShaft, rodBrassTip);
            musketRamrodMesh.position.set(0.26, -0.20, -0.92);

            musketGroup.add(
                rightArm3, leftSupportArm3,
                foreStock, wristGrip, buttStock, brassButtplate, stockFiligree,
                breechOctagon, roundBarrel, muzzleFlare, muzzleBore,
                rearSight, frontSight,
                lockPlate, flashPan, frizzenSteel, musketHammerMesh,
                triggerGuard, triggerMesh, musketRamrodMesh
            );
            weaponHolder.add(musketGroup);
            viewmodels.push(musketGroup);

            // Secondary Quick Melee Poignard / Bayonet Dagger (Shown on [F] / [V] slash)
            quickDaggerGroup = new THREE.Group();
            const dHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.020, 0.024, 0.22, 10), darkWoodMat);
            dHandle.rotation.x = Math.PI / 2;
            const dPommel = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 10), goldMat);
            dPommel.position.z = 0.11;
            const dGuard = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.20, 8), goldMat);
            dGuard.rotation.z = Math.PI / 2;
            dGuard.position.z = -0.11;
            const dBlade = new THREE.Mesh(new THREE.CylinderGeometry(0.002, 0.032, 0.54, 4), steelMat);
            dBlade.scale.set(1.0, 1.0, 0.35);
            dBlade.rotation.x = -Math.PI / 2;
            dBlade.position.z = -0.38;
            quickDaggerGroup.add(dHandle, dPommel, dGuard, dBlade);
            quickDaggerGroup.position.set(-0.2, -0.22, -0.4);
            quickDaggerGroup.visible = false;
            weaponHolder.add(quickDaggerGroup);

            // A full-length drawn sword replaces the short dagger in both army maps.
            fieldSwordGroup = new THREE.Group();
            const fsGrip=new THREE.Mesh(new THREE.CylinderGeometry(.024,.029,.27,8),darkWoodMat);
            fsGrip.rotation.x=Math.PI/2;fsGrip.position.z=.09;
            const fsGuard=new THREE.Mesh(new THREE.CylinderGeometry(.016,.018,.37,8),goldMat);
            fsGuard.rotation.z=Math.PI/2;fsGuard.position.z=-.09;
            const fsBlade=new THREE.Mesh(new THREE.CylinderGeometry(.003,.049,1.19,4),steelMat);
            fsBlade.rotation.x=-Math.PI/2;fsBlade.position.z=-.70;
            const fsPommel=new THREE.Mesh(new THREE.SphereGeometry(.041,8,6),goldMat);
            fsPommel.position.z=.25;
            fieldSwordGroup.add(fsGrip,fsGuard,fsBlade,fsPommel);
            fieldSwordGroup.position.set(-.2,-.22,-.4);
            fieldSwordGroup.visible=false;
            weaponHolder.add(fieldSwordGroup);

            // Glowing First-Person Sword / Spear Slash Arc Trail
            const arcGeo = new THREE.RingGeometry(0.55, 0.92, 16, 1, 0, Math.PI * 0.85);
            const arcMat = new THREE.MeshBasicMaterial({
                color: 0xfef08a,
                side: THREE.DoubleSide,
                transparent: true,
                opacity: 0.0
            });
            meleeSlashTrailMesh = new THREE.Mesh(arcGeo, arcMat);
            meleeSlashTrailMesh.position.set(0, -0.05, -1.05);
            meleeSlashTrailMesh.rotation.x = Math.PI / 2.2;
            weaponHolder.add(meleeSlashTrailMesh);
        }
        buildViewmodels();

