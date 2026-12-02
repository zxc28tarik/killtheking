        function stepPlayerCamera(deps,dt,displaySpeed,wantsSlide,safeGroundTravel) {
            const {player,camera,THREE,gameSettings,playerCharGroup,frameCamBack,frameUp,colliders,thirdPersonCameraFraction,playerClassModels,applyPlayerTpsMotion}=deps;
                // Dynamic FOV & Screen Shake
                const isZoomed = (player.classIdx === 3 || player.classIdx === 2) && player.isRMBDown;
                const targetFov = isZoomed ? 48 : (80 + Math.max(0, displaySpeed - 100) * 0.18);
                camera.fov = THREE.MathUtils.lerp(camera.fov, targetFov, dt * 12);
                // Only refresh projection for visually meaningful accumulated FOV change.
                if (Math.abs(camera.fov - deps.lastProjectedFov) >= 0.025) {
                    camera.updateProjectionMatrix();
                    deps.lastProjectedFov = camera.fov;
                }

                // Camera Shake decay
                let shakeX = 0, shakeY = 0;
                if (player.shakeIntensity > 0) {
                    shakeX = (Math.random() - 0.5) * player.shakeIntensity * 0.15;
                    shakeY = (Math.random() - 0.5) * player.shakeIntensity * 0.15;
                    player.shakeIntensity = Math.max(0, player.shakeIntensity - dt * 2.2);
                }

                // First-Person vs [P] Third-Person Over-the-Shoulder Camera
                const shakeScale = gameSettings.lowMotion ? 0 : 1;
                const impactScale = gameSettings.lowMotion ? .25 : 1;
                camera.rotation.y = player.yaw + shakeX*shakeScale +
                    player.cameraImpactYaw*impactScale;
                camera.rotation.x = player.pitch + shakeY*shakeScale +
                    player.cameraImpactPitch*impactScale;
                camera.rotation.z = THREE.MathUtils.lerp(camera.rotation.z, wantsSlide ? -0.035 : 0, dt * 10);

                if (player.isThirdPerson && playerCharGroup) {
                    const camBack = frameCamBack.set(.65,.65,4.2).applyAxisAngle(frameUp,player.yaw);
                    const cameraFraction=thirdPersonCameraFraction(player.pos,camBack,colliders);
                    camera.position.copy(player.pos).addScaledVector(camBack,cameraFraction);

                    // Update player's own 3D character mesh pose & animations
                    playerCharGroup.position.set(player.pos.x, player.pos.y - player.currentHeight, player.pos.z);
                    playerCharGroup.rotation.y = player.yaw + Math.PI;

                    const activeModel = playerClassModels[player.classIdx];
                    applyPlayerTpsMotion(activeModel, dt, safeGroundTravel);
                } else {
                    camera.position.copy(player.pos);
                }

            return isZoomed;
        }

export { stepPlayerCamera }; // KTK_MODULE_ONLY
