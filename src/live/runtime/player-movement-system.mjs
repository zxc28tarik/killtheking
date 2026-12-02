        function stepPlayerMovement(deps,dt,cls) {
            const {player,keys,THREE,frameForward,frameRight,frameMove,frameUp,document,frameUiQueue,adjustPlayerHeight,resolvePlayerCollisions,setHudText,setHudClass,updatePlayerCameraFrame,updatePlayerViewmodelFrame,updateFieldPlayerLoadoutVisual}=deps;
            // 2. Player Movement & True Krunker Slide-Hopping Mechanic
            if (deps.isGameActive) {
                const wantsSlide = keys['ShiftLeft'] || keys['ShiftRight'] || keys['KeyC'];
                player.isSliding = wantsSlide;
                const targetHeight = wantsSlide ? player.crouchHeight : player.standHeight;
                adjustPlayerHeight(THREE.MathUtils.lerp(player.currentHeight, targetHeight, dt * 14));

                const forward = frameForward.set(0,0,-1).applyAxisAngle(frameUp,player.yaw);
                const right = frameRight.set(1,0,0).applyAxisAngle(frameUp,player.yaw);

                const moveDir = frameMove.set(0,0,0);
                if (keys['KeyW'] || keys['ArrowUp']) moveDir.add(forward);
                if (keys['KeyS'] || keys['ArrowDown']) moveDir.sub(forward);
                if (keys['KeyD'] || keys['ArrowRight']) moveDir.add(right);
                if (keys['KeyA'] || keys['ArrowLeft']) moveDir.sub(right);
                if (moveDir.lengthSq() > 0) moveDir.normalize();

                // Slide-Hop & Bunny-Hop Jump
                if (keys['Space'] && player.onGround) {
                    player.vel.y = 12.6;
                    player.onGround = false;
                    if (moveDir.lengthSq() > 0) {
                        // Jumping out of a slide (Shift/C) grants huge Krunker slide-hop boost!
                        const gain = wantsSlide ? 1.45 : 0.85;
                        player.bhopChain = Math.min(6.5, player.bhopChain + gain);
                        if (wantsSlide && player.bhopChain > 2.5) {
                            document.getElementById('hud-slide-indicator').textContent = `⚡ SLIDE-HOP x${player.bhopChain.toFixed(1)}!`;
                        }
                    }
                } else if (player.onGround && !keys['Space']) {
                    // Sliding on ground preserves momentum much longer than walking!
                    const decayRate = wantsSlide ? 1.8 : 6.5;
                    player.bhopChain = Math.max(0, player.bhopChain - dt * decayRate);
                    if (player.bhopChain < 0.5) {
                        document.getElementById('hud-slide-indicator').textContent = '';
                    }
                }

                const slowFactor = (player.isShielding || player.isDrawingBow) ? 0.76 : 1.0;
                const baseMoveSpeed = (cls.speed / 100) * 14.5 * slowFactor;
                const bhopMultiplier = 1.0 + player.bhopChain * 0.135;
                const targetSpeed = baseMoveSpeed * bhopMultiplier;

                const accel = player.onGround ? (wantsSlide ? 8.0 : 14.0) : 5.2;
                player.vel.x = THREE.MathUtils.lerp(player.vel.x, moveDir.x * targetSpeed, accel * dt);
                player.vel.z = THREE.MathUtils.lerp(player.vel.z, moveDir.z * targetSpeed, accel * dt);

                player.vel.y -= 30.0 * dt;
                // Drive TPS footfall by actual post-collision translation, not velocity
                // (bots and players may have high velocity while pressed against walls).
                const oldTPSX = player.pos.x, oldTPSZ = player.pos.z;
                resolvePlayerCollisions(dt);
                const actualGroundTravel = Math.hypot(player.pos.x-oldTPSX, player.pos.z-oldTPSZ);
                const safeGroundTravel = actualGroundTravel < 3.5 ? actualGroundTravel : 0;

                const horizSpeed = Math.hypot(player.vel.x, player.vel.z);
                const displaySpeed = Math.round((horizSpeed / 14.5) * cls.speed);
                const speedEl = document.getElementById('hud-speed');
                setHudText(speedEl,displaySpeed > 5 ? displaySpeed : 0);
                setHudClass(speedEl,displaySpeed > 135 ? 'text-sky-300' : displaySpeed > 110 ? 'text-amber-400' : 'text-white');

                frameUiQueue.speed(displaySpeed);

                const isZoomed=updatePlayerCameraFrame(dt,displaySpeed,wantsSlide,safeGroundTravel);
                updatePlayerViewmodelFrame(dt,horizSpeed,wantsSlide,isZoomed);
            }

            updateFieldPlayerLoadoutVisual();

        }

export { stepPlayerMovement }; // KTK_MODULE_ONLY
