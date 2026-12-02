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

