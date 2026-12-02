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

            const {leftLeg,rightLeg} = buildCharacterLegs(profile,secondaryClothMat,leatherMat,bootMat);
            const {torsoGroup,capeMesh} = buildCharacterTorso(profile,tunicMat,leatherMat,buffLeatherMat);
            const {leftArm,rightArm} = buildCharacterArms(profile,tunicMat,leatherMat);
            const {head,helmetGroup} = buildCharacterHead(profile,bootMat,plumeMat,whiteFeatherMat,hairBeardMat,skinMatChar,faceFrontMat);
            const weaponMount = buildCharacterHeldEquipment(profile,group,plumeMat,whiteFeatherMat,leftArm,rightArm);
            attachCharacterScabbard(profile,group,leatherMat,torsoGroup);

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

