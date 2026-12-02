        let lastProjectedFov = camera.fov;
        // Render-only buffers reused across frames; no physics/AI state impact.
        const botDefaultScale = new THREE.Vector3(1, 1, 1);
        const botHeadProjection = new THREE.Vector3();

        // Procedural animation of existing joint groups only; no mesh replacement.
        function blendArticulatedRig(parts, pose, dt) {
            const rate = Math.min(1, dt * 15);
            parts.leftLeg.rotation.x = THREE.MathUtils.lerp(parts.leftLeg.rotation.x, pose.leftLeg, rate);
            parts.rightLeg.rotation.x = THREE.MathUtils.lerp(parts.rightLeg.rotation.x, pose.rightLeg, rate);
            if (parts.leftArm) parts.leftArm.rotation.x = THREE.MathUtils.lerp(parts.leftArm.rotation.x, pose.leftArm, rate);
            if (parts.rightArm) parts.rightArm.rotation.x = THREE.MathUtils.lerp(parts.rightArm.rotation.x, pose.rightArm, rate);
            if (parts.torso) {
                parts.torso.rotation.x = THREE.MathUtils.lerp(parts.torso.rotation.x, pose.torsoX, rate);
                parts.torso.rotation.z = THREE.MathUtils.lerp(parts.torso.rotation.z, pose.torsoZ, rate);
            }
            if (parts.head) parts.head.rotation.x = THREE.MathUtils.lerp(parts.head.rotation.x, pose.headX, rate);
            if (parts.capeMesh) parts.capeMesh.rotation.x = THREE.MathUtils.lerp(parts.capeMesh.rotation.x, pose.capeX, rate);
        }

        // TPS player shares the bot rig solver but never changes gameplay physics.
        function applyPlayerTpsMotion(model, dt, groundTravel) {
            if (!model || !model._parts) return;
            const roles = ['knight', 'pikeman', 'archer', 'musket'];
            const attackLevel = Math.max(0, Math.min(1,
                player.attackAnimTime / (CLASSES[player.classIdx].type === 'melee' ? .82 : 1)));
            const pose = ArenaCharacterMotion.update(player.tpsMotionState, dt, {
                travel: player.onGround && !player.isSliding ? groundTravel : 0,
                role: roles[player.classIdx],
                guard: player.classIdx === 0 && player.isShielding,
                strike: .25 * attackLevel,
                drawCharge: player.classIdx===2&&player.isDrawingBow?player.bowCharge:undefined,
                reloadPose: player.classIdx===3&&player.isReloading?ArenaCharacterMotion.musketReloadPose(player.reloadTimer,CLASSES[3].reloadTime):undefined,
                sliding: player.onGround && player.isSliding,
                airborne: !player.onGround,
                hit: 0, stagger: 0
            });
            blendArticulatedRig(model._parts, pose, dt);
        }

        function applyBotMotion(bot, dt, distance = 0, slope = 0) {
            const pose = ArenaCharacterMotion.update(bot.motionState, dt, {
                travel: distance, slope, role: bot.role,
                windup: bot.meleeWindup, rangedWindup: bot.rangedWindup,
                strike: bot.strikePoseTime, guard: bot.guardTime > 0,
                stagger: bot.staggerTime, hit: bot.hitReactionTime
            });
            blendArticulatedRig(bot.mesh._parts, pose, dt);
            bot.strikePoseTime = Math.max(0, bot.strikePoseTime - dt);
        }

