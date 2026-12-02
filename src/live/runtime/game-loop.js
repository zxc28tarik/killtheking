        // ============================================================================
        // 13. MAIN GAME LOOP v2.0
        // ============================================================================
        let lastTime = performance.now();
        const arenaMatch = ArenaMatch.create();
        const arenaTelemetry = ArenaTelemetry.create();
        let telemetrySampleAccumulator = 0;
        let matchTimeSeconds = arenaMatch.remaining;
/* YT-01: per-round, bounded local diagnostics. Never drives simulation. */
const KTKRoundPerformance = (() => {
    const STALL_MS=500;
    function create(){return {ring:ArenaPerformance.create(),match:null,frames:0,frameMs:0,maxFrameMs:0,
        stalls:0,stallMs:0,wallSeconds:0,matchSeconds:0,simSeconds:0,catchupLostSeconds:0,hitStopLostSeconds:0,firstFrameMs:null};}
    function begin(state,match){
        Object.assign(state,create(),{match:{...match}});
    }
    function record(state,dt){
        if(!Number.isFinite(dt)||dt<=0)return false;
        const ms=dt*1000;
        if(!Number.isFinite(ms))return false;
        const ring=state.ring;
        // Preserve the existing sampler for normal intervals; its legacy 500ms
        // ceiling is bypassed only for genuine long intervals.
        if(!ArenaPerformance.record(ring,dt)){
            ring.frames[ring.index]=ms;
            ring.index=(ring.index+1)%ring.frames.length;
            ring.count=Math.min(ring.count+1,ring.frames.length);
        }
        state.frames++;state.frameMs+=ms;state.maxFrameMs=Math.max(state.maxFrameMs,ms);
        if(ms>STALL_MS){state.stalls++;state.stallMs+=ms;}
        return true;
    }
    function step(state,wall,sim,actual){
        state.wallSeconds+=wall;state.matchSeconds+=sim;state.simSeconds+=actual;
        state.catchupLostSeconds+=Math.max(0,wall-sim);
        state.hitStopLostSeconds+=Math.max(0,sim-actual);
    }
    function snapshot(state,renderer){
        return {...ArenaPerformance.snapshot(state.ring,renderer),
            match:state.match?{...state.match}:null,
            firstActiveRenderCompleteMs:state.firstFrameMs,
            sampleWindow:'last 1800 active frame intervals; includes stalls',
            matchFrameCount:state.frames,matchFrameSeconds:state.frameMs/1000,
            matchAverageFPS:state.frames?Math.round(10000*state.frames/state.frameMs)/10:null,
            maxFrameMs:state.frames?state.maxFrameMs:null,
            stallThresholdMs:STALL_MS,stallCount:state.stalls,stallTotalMs:state.stallMs,
            matchClockSeconds:state.matchSeconds,activeWallSeconds:state.wallSeconds,simulationSeconds:state.simSeconds,
            catchupLostSeconds:state.catchupLostSeconds,hitStopLostSeconds:state.hitStopLostSeconds};
    }
    return {create,begin,record,step,snapshot};
})();
        const performanceSamples = KTKRoundPerformance.create();
        let fpsFrames = 0;
        let fpsTimer = 0;
        let radarRefreshElapsed = 1 / 30;
        // OPT15: multiple physics steps can occur before ONE rendered frame.
        // Keep the original simulated timers but only draw the final UI state.
        function createFrameUiQueue(){
            let speed=null,radar=false,score=false,team=false;
            const counts={speedRequests:0,radarRequests:0,scoreRequests:0,teamRequests:0,
                speedDraws:0,radarDraws:0,scoreDraws:0,teamDraws:0};
            return {
                speed(value){speed=value;counts.speedRequests++;},
                radar(){radar=true;counts.radarRequests++;},
                score(){score=true;counts.scoreRequests++;},
                team(){team=true;counts.teamRequests++;},
                clear(){speed=null;radar=false;score=false;team=false;},
                flush(drawSpeed,drawTeam,drawScore,drawRadar){
                    const s=speed,t=team,b=score,r=radar;
                    this.clear();
                    if(s!==null){drawSpeed(s);counts.speedDraws++;}
                    if(t){drawTeam();counts.teamDraws++;}
                    if(b){drawScore();counts.scoreDraws++;}
                    if(r){drawRadar();counts.radarDraws++;}
                },
                status:()=>({...counts})
            };
        }
        const frameUiQueue=createFrameUiQueue();
        window.ktkFrameUiStatus=()=>frameUiQueue.status();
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

        const frameForward=new THREE.Vector3(),frameRight=new THREE.Vector3(),
            frameMove=new THREE.Vector3(),frameUp=new THREE.Vector3(0,1,0),
            frameCamBack=new THREE.Vector3(),barrelProjection=new THREE.Vector3();
        function updateGame(dt,clockDt=dt) {
            arenaClock += dt;
            if (player.shieldParryTime > 0) {
                player.shieldParryTime = Math.max(0, player.shieldParryTime - dt);
                if (player.shieldParryTime === 0 && player.isShielding) {
                    document.getElementById('hud-status-badge').textContent = '🛡️ KALKAN AÇIK';
                }
            }
            player.shieldParryCooldown = Math.max(0, player.shieldParryCooldown - dt);
            const cls = CLASSES[player.classIdx];

            // Decay muzzle flash light
            if (muzzleLight.intensity > 0) {
                muzzleLight.intensity = Math.max(0, muzzleLight.intensity - dt * 28);
            }

            // Drift 3D Voxel Clouds across the sky
            skyClouds.forEach(c => {
                if(!c.mesh.visible)return;
                c.mesh.position.x += c.speed * dt;
                if (c.mesh.position.x > 130) c.mesh.position.x = -130;
            });

            // Flicker torches & spawn occasional embers
            const nowSec = performance.now() * 0.001;
            torches.forEach(t => {
                t.light.intensity = 1.25 + Math.sin(nowSec * 12 + t.phase) * 0.25;
                t.flame.scale.y = 0.9 + Math.cos(nowSec * 15 + t.phase) * 0.22;
                if (t.innerCore) t.innerCore.scale.y = 0.85 + Math.sin(nowSec * 18 + t.phase) * 0.2;
                if (Math.random() < 0.06 && admitParticle()) {
                    const ember = acquireEffectCube('opaque', 0xfbbf24, 1, 0.08);
                    ember.position.copy(t.basePos);
                    particles.push({
                        mesh: ember,
                        vel: new THREE.Vector3((Math.random() - 0.5) * 0.6, 1.5 + Math.random(), (Math.random() - 0.5) * 0.6),
                        life: 0.45,
                        maxLife: 0.45
                    });
                }
            });

            // Barrel Respawns & Floating Labels
            barrels.forEach(b => {
                if (!b.active) {
                    b.respawnTimer -= dt;
                    if (b.respawnTimer <= 0) {
                        restoreBarrel(b,true);
                    }
                } else {
                    const dToPlayer = b.pos.distanceTo(player.pos);
                    if(dToPlayer>=28){if(b.label.style.display!=='none')b.label.style.display='none';return;}
                    const proj=barrelProjection.copy(b.pos);
                    proj.y+=2.7;proj.project(camera);
                    if (proj.z < 1.0) {
                        const style=b.label.style;
                        if(style.display!=='block')style.display='block';
                        const left=`${(proj.x * 0.5 + 0.5) * window.innerWidth}px`;
                        const top=`${(-proj.y * 0.5 + 0.5) * window.innerHeight}px`;
                        if(style.left!==left)style.left=left;
                        if(style.top!==top)style.top=top;
                    } else if(b.label.style.display!=='none') {
                        b.label.style.display='none';
                    }
                }
            });

            // 1. Cooldowns, Bow Draw & Multi-Stage 1600s Musket Reload
            if (player.attackCooldown > 0) player.attackCooldown = Math.max(0, player.attackCooldown - dt);
            if (player.attackAnimTime > 0) player.attackAnimTime = Math.max(0, player.attackAnimTime - dt * (cls.type === 'melee' ? 3.7 : 4.2));
            player.weaponKick = THREE.MathUtils.lerp(player.weaponKick, 0, Math.min(1, dt * 17));
            player.weaponTilt = THREE.MathUtils.lerp(player.weaponTilt, 0, Math.min(1, dt * 15));
            player.cameraImpactPitch = THREE.MathUtils.lerp(player.cameraImpactPitch, 0, Math.min(1, dt * 19));
            player.cameraImpactYaw = THREE.MathUtils.lerp(player.cameraImpactYaw, 0, Math.min(1, dt * 19));
            if (player.quickMeleeTime > 0) player.quickMeleeTime = Math.max(0, player.quickMeleeTime - dt * 4.5);
            if (player.abilityCooldown > 0) {
                player.abilityCooldown = Math.max(0, player.abilityCooldown - dt);
                updateHUD();
            }

            if (player.isDrawingBow) {
                player.bowDrawSeconds = Math.min(ArenaWeaponBalance.BOW_DRAW_SECONDS,
                    player.bowDrawSeconds + dt);
                player.bowCharge = ArenaWeaponBalance.bowStrength(player.bowDrawSeconds);
                const pct = Math.round(player.bowCharge * 100);
                const wait = ArenaWeaponBalance.bowReleaseWait(
                    player.lastBowShotAt,arenaClock,player.bowDrawSeconds);
                setHudText(document.getElementById('bow-charge-label'),wait > .001
                    ? '🏹 GERİLİYOR: '+pct+'% • ATIŞA '+wait.toFixed(1)+'s'
                    : pct >= 100 ? '🔥 TAM GERİLDİ • BIRAK VE AT!'
                    : '🏹 ATIŞ HAZIR • GÜÇ: '+pct+'%');
                const chargeFill=document.getElementById('bow-charge-fill'),chargeWidth=`${pct}%`;
                if(chargeFill.style.width!==chargeWidth)chargeFill.style.width=chargeWidth;
            }

            if (player.isReloading) {
                player.reloadTimer -= dt;
                const total = CLASSES[3].reloadTime;
                const progress = (total - player.reloadTimer) / total;
                const pct = Math.min(100, Math.max(0, progress * 100));
                document.getElementById('reload-bar-fill').style.width = `${pct}%`;

                const stageEl = document.getElementById('reload-stage-text');
                if (progress < 0.38) {
                    stageEl.textContent = '1/3 BARUT DÖKÜLÜYOR...';
                } else if (progress < 0.78) {
                    stageEl.textContent = '2/3 HARBİ İLE SIKIŞTIRILIYOR...';
                    if (player.lastReloadStep === 1) { player.lastReloadStep = 2; sfx.playReloadStep(2); }
                } else {
                    stageEl.textContent = '3/3 ÇAKMAKTAŞI KURULUYOR...';
                    if (player.lastReloadStep === 2) { player.lastReloadStep = 3; sfx.playReloadStep(3); }
                }

                if (player.reloadTimer <= 0) {
                    player.isReloading = false;
                    player.ammo = 1;
                    document.getElementById('reload-indicator').classList.add('hidden');
                    updateHUD();
                }
            }

            // 2. Player Movement & True Krunker Slide-Hopping Mechanic
            if (isGameActive) {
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

                // Dynamic FOV & Screen Shake
                const isZoomed = (player.classIdx === 3 || player.classIdx === 2) && player.isRMBDown;
                const targetFov = isZoomed ? 48 : (80 + Math.max(0, displaySpeed - 100) * 0.18);
                camera.fov = THREE.MathUtils.lerp(camera.fov, targetFov, dt * 12);
                // Only refresh projection for visually meaningful accumulated FOV change.
                if (Math.abs(camera.fov - lastProjectedFov) >= 0.025) {
                    camera.updateProjectionMatrix();
                    lastProjectedFov = camera.fov;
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

                // Relax weapon sway back to center
                player.swayX = THREE.MathUtils.lerp(player.swayX, 0, dt * 10);
                player.swayY = THREE.MathUtils.lerp(player.swayY, 0, dt * 10);

                const vm = viewmodels[player.classIdx];
                if (vm) {
                    const bobTime = performance.now() * 0.011;
                    const isMoving = horizSpeed > 1.5 && player.onGround && !wantsSlide;
                    const bobX = isMoving ? Math.cos(bobTime) * 0.025 : 0;
                    const bobY = isMoving ? Math.abs(Math.sin(bobTime * 2)) * 0.028 : 0;

                    const adsOffsetX = isZoomed ? -0.17 : 0;
                    const adsOffsetY = isZoomed ? 0.055 : 0;

                    const anim = Math.sin(player.attackAnimTime * Math.PI);
                    let atkRotX = 0, atkRotZ = 0, atkZ = 0;

                    if (player.classIdx === 0) { // Knight Sword + Shield + Glowing Slash Arc
                        if (activeWeaponSwing && activeWeaponSwing.kind === 'sword') {
                            const phase = THREE.MathUtils.clamp(1 - player.attackAnimTime / 0.82, 0, 1);
                            const visual = ArenaWeaponSweep.visualPose('sword', activeWeaponSwing.side, phase);
                            atkRotX = visual.rotationX;
                            atkRotZ = visual.rotationZ;
                            atkZ = visual.offsetZ;
                        } else {
                            atkRotX = -anim * 1.15;
                            atkRotZ = (player.comboStep === 0 ? 1 : -0.7) * anim * 0.85;
                            atkZ = -anim * 0.25;
                        }
                        if (meleeSlashTrailMesh) {
                            meleeSlashTrailMesh.material.opacity = anim * 0.68;
                            meleeSlashTrailMesh.rotation.z = (player.comboStep === 0 ? -1 : 1) * player.attackAnimTime * 2.5;
                        }
                        if (leftShieldGroup) {
                            leftShieldGroup.position.x = THREE.MathUtils.lerp(leftShieldGroup.position.x, player.isShielding ? -0.16 : -0.42, dt * 14);
                            leftShieldGroup.position.y = THREE.MathUtils.lerp(leftShieldGroup.position.y, player.isShielding ? -0.10 : -0.24, dt * 14);
                            leftShieldGroup.rotation.y = THREE.MathUtils.lerp(leftShieldGroup.rotation.y, player.isShielding ? 0.05 : 0.35, dt * 14);
                        }
                    } else if (player.classIdx === 1) { // Pikeman Spear
                        if (activeWeaponSwing && activeWeaponSwing.kind === 'spear') {
                            const phase = THREE.MathUtils.clamp(1 - player.attackAnimTime / 0.82, 0, 1);
                            atkZ = ArenaWeaponSweep.visualPose('spear', activeWeaponSwing.side, phase).offsetZ;
                        } else {
                            atkZ = -anim * 0.72;
                        }
                        if (meleeSlashTrailMesh) meleeSlashTrailMesh.material.opacity = 0;
                    } else if (player.classIdx === 2) { // Archer Bow Draw
                        atkZ = anim * 0.14;
                        if (meleeSlashTrailMesh) meleeSlashTrailMesh.material.opacity = 0;
                        if (bowArrowMesh && bowStringMesh) {
                            const pullZ = player.isDrawingBow ? player.bowCharge * 0.26 : 0;
                            bowArrowMesh.position.z = -0.68 + pullZ;
                            bowStringMesh.position.z = -0.52 + pullZ;
                        }
                    } else if (player.classIdx === 3) { // 1600 Musket + Animated Ramrod & Hammer
                        atkZ = anim * 0.28;
                        if (meleeSlashTrailMesh) meleeSlashTrailMesh.material.opacity = 0;
                        const reloadPose = player.isReloading?ArenaCharacterMotion.musketReloadPose(player.reloadTimer,CLASSES[3].reloadTime):null;
                        atkRotX = anim * 0.38 + (reloadPose?.pitch||0);
                        if (musketHammerMesh) {
                            musketHammerMesh.rotation.x = reloadPose?reloadPose.hammer:player.ammo===1?-.45:.25;
                        }
                        if (musketRamrodMesh) {
                            if (player.isReloading) {
                                musketRamrodMesh.position.y = reloadPose.rodY;
                                musketRamrodMesh.position.z = reloadPose.rodZ;
                            } else {
                                musketRamrodMesh.position.y = -0.20;
                                musketRamrodMesh.position.z = -0.88;
                            }
                        }
                    }

                    vm.position.set(adsOffsetX + bobX + player.swayX, adsOffsetY - bobY + player.swayY - player.weaponKick * 0.13, atkZ + player.weaponKick);
                    vm.rotation.x = (player.classIdx === 0 ? -0.22 : 0) + atkRotX + player.weaponKick * 0.36;
                    vm.rotation.z = (player.classIdx === 0 ? 0.08 : player.classIdx === 2 ? 0.18 : 0) + atkRotZ + player.weaponTilt;
                }

                // Field sidearm uses the drawn sword; Arena retains its old dagger.
                if (quickDaggerGroup&&fieldSwordGroup) {
                    const sword=meadowBattleMode&&player.classIdx>0;
                    const active=sword?fieldSwordGroup:quickDaggerGroup;
                    quickDaggerGroup.visible=!sword&&player.quickMeleeTime>0;
                    fieldSwordGroup.visible=sword&&player.quickMeleeTime>0;
                    if (player.quickMeleeTime>0) {
                        const sAnim=Math.sin(player.quickMeleeTime*Math.PI);
                        active.position.set(-.15+sAnim*.2,-.18,-.35-sAnim*.55);
                        active.rotation.x=-sAnim*.4;
                    }
                }
            }

            // Third-person field loadout really draws the carried sword.
            const fieldModel=fieldPlayerClassModels[player.classIdx];
            if(fieldModel?.userData.fieldDrawnSword){
                const drawn=meadowBattleMode&&player.quickMeleeTime>0;
                fieldModel.userData.fieldDrawnSword.visible=drawn;
                fieldModel.userData.fieldPrimaryWeapon.visible=!drawn;
                if(fieldModel.userData.fieldScabbard)
                    fieldModel.userData.fieldScabbard.visible=!drawn;
            }

            // Trace the animated sword arc or spear thrust on each frame.
            if (activeWeaponSwing && isGameActive && player.classIdx === activeWeaponSwing.classIdx) {
                const swing = activeWeaponSwing;
                const origin = playerAttackOrigin();
                const orientation = camera.quaternion.clone();
                // Keep one candidate buffer per swing and ignore distant
                // dynamic combatants; static castle geometry always stays in.
                const targets = swing.contactTargets || (swing.contactTargets = []);
                targets.length = 0;
                for (const mesh of worldMeshes) targets.push(mesh);
                for (const bot of bots) {
                    if (bot.dead || !ArenaWeaponSweep.withinReach(origin, bot.mesh.position, swing.reach, 4)) continue;
                    bot.mesh.traverse(c => {
                        if (c.isMesh && c.userData.hitZone !== 'ignore') targets.push(c);
                    });
                }
                for (const barrel of barrels) {
                    if (!barrel.active || !ArenaWeaponSweep.withinReach(origin, barrel.pos, swing.reach, 4)) continue;
                    barrel.group.traverse(c => { if (c.isMesh) targets.push(c); });
                }
                const castSegment = (localFrom, localTo, worldSpace) => {
                    // World-space bridges cover player displacement between frames;
                    // the usual animation segments remain local to the camera.
                    const from = worldSpace
                        ? new THREE.Vector3(localFrom.x, localFrom.y, localFrom.z)
                        : origin.clone().add(new THREE.Vector3(
                            localFrom.x, localFrom.y, localFrom.z).applyQuaternion(orientation));
                    const to = worldSpace
                        ? new THREE.Vector3(localTo.x, localTo.y, localTo.z)
                        : origin.clone().add(new THREE.Vector3(
                            localTo.x, localTo.y, localTo.z).applyQuaternion(orientation));
                    const direction = to.sub(from);
                    const length = direction.length();
                    if (length < 0.001) return null;
                    swing.raycastCount = (swing.raycastCount || 0) + 1;
                    raycaster.set(from, direction.multiplyScalar(1 / length));
                    raycaster.near = 0.001;
                    raycaster.far = length;
                    const hit = raycaster.intersectObjects(targets, false)[0];
                    const battleHit=meadowBattleMode&&meadowBattleState?
                        ArenaArmyBattle.raycastSoldier(meadowBattleState,from,
                            direction,length,'blue',{firstBody:true}):null;
                    if(battleHit&&(!hit||battleHit.distance<hit.distance))
                        return {kind:'army',hit:battleHit,distance:battleHit.distance};
                    if (!hit) return null;
                    const index = hit.object.userData.botIndex;
                    if (index !== undefined && bots[index] && !bots[index].dead)
                        return {kind:'bot',bot:bots[index],point:hit.point,
                            hitZone:ArenaWeaponBalance.zoneFromMesh(
                                hit.object,hit.point.y,bots[index].mesh.position.y),
                            isHead:!!hit.object.userData.isHead,distance:hit.distance};
                    const barrelIndex = hit.object.userData.barrelIndex;
                    if (barrelIndex !== undefined && barrels[barrelIndex] && barrels[barrelIndex].active)
                        return {kind:'barrel',barrel:barrels[barrelIndex],distance:hit.distance};
                    return {kind:'world',distance:hit.distance};
                };
                let impact = null;
                if (!player.isThirdPerson && visualWeaponTipMarkers[swing.classIdx] &&
                    visualWeaponGripMarkers[swing.classIdx]) {
                    // Use current rendered model transforms, including recoil, sway and bob.
                    const marker = visualWeaponTipMarkers[swing.classIdx];
                    const gripMarker = visualWeaponGripMarkers[swing.classIdx];
                    camera.updateMatrixWorld(true);
                    const tip = camera.worldToLocal(marker.getWorldPosition(new THREE.Vector3()));
                    const grip = camera.worldToLocal(gripMarker.getWorldPosition(new THREE.Vector3()));
                    const proxy = ArenaModelWeaponContact.proxy({
                        kind: swing.kind, reach: swing.reach, origin,
                        forward: new THREE.Vector3(0, 0, -1).applyQuaternion(orientation),
                        right: new THREE.Vector3(1, 0, 0).applyQuaternion(orientation),
                        grip, tip
                    });
                    impact = ArenaModelWeaponContact.advance(swing, dt,
                        proxy ? {origin,point:proxy.point} : null,
                        (from, to) => castSegment(from, to, true));
                } else {
                    // TPS has a hidden camera-attached viewmodel: keep the
                    // original player-centered sweep until TPS is calibrated.
                    impact = ArenaWeaponSweep.advance(swing, dt, castSegment, localTip => {
                        const tip = new THREE.Vector3(localTip.x, localTip.y, localTip.z);
                        return tip.applyQuaternion(orientation).add(origin);
                    });
                }
                if (impact && impact.kind === 'barrel') triggerBarrelExplosion(impact.barrel);
                else if (impact && impact.kind === 'army') {
                    const kind=swing.classIdx===1?'spear':'sword';
                    playerHitArmySoldier(impact.hit,
                        ArenaWeaponBalance.damage(kind,impact.hit.zone)+swing.bonus,
                        swing.weaponName);
                } else if (impact && impact.kind === 'bot') {
                    const kind = swing.classIdx === 1 ? 'spear' : 'sword';
                    const zone = impact.hitZone || (impact.isHead ? 'head'
                        : ArenaWeaponBalance.zoneFromAim(impact.point && impact.point.y,
                            impact.bot.mesh.position.y));
                    const damage = ArenaWeaponBalance.damage(kind,zone) + swing.bonus;
                    damageBot(impact.bot, damage, zone === 'head', swing.weaponName, swing.tag, impact.point);
                }
                if (swing.finished || swing.resolved) {
                    lastWeaponSwingRaycasts = swing.raycastCount || 0;
                    activeWeaponSwing = null;
                }
            } else if (activeWeaponSwing && (!isGameActive || player.classIdx !== activeWeaponSwing.classIdx)) {
                activeWeaponSwing = null;
            }

            // 3. Update Physical Arrows, Wind Trails & Sticking Impact
            for (let i = arrows.length - 1; i >= 0; i--) {
                const arr = arrows[i];
                arr.life -= dt;
                arr.vel.y -= arr.gravityFactor * dt;

                const prevPos = arr.mesh.position.clone();
                arr.mesh.position.addScaledVector(arr.vel, dt);
                orientPlayerArrow(arr.mesh,arr.vel);

                // Spawn wind trail cube behind arrow
                arr.trailTimer -= dt;
                if (arr.trailTimer <= 0) {
                    arr.trailTimer = 0.025;
                    if(admitParticle()){
                        const trail = acquireEffectCube('basic', 0xe5e7eb, 0.55, 0.05, 0.05, 0.28);
                        trail.position.copy(prevPos);
                        trail.quaternion.copy(arr.mesh.quaternion);
                        particles.push({ mesh: trail, vel: effectStillVelocity, life: 0.22, maxLife: 0.22, grow: false });
                    }
                }

                // Swept collision: find the FIRST obstruction along the complete frame segment.
                // Earlier frame-end overlap checks could hit a bot behind a wall.
                let impact = ArenaArrowCollision.sweep(prevPos, arr.mesh.position, {
                    barrels:barrels,
                    bots:meadowBattleMode?[]:bots,
                    groundY: 0.15,
                    worldHit(from, to) {
                        const travel = to.clone().sub(from);
                        const distance = travel.length();
                        if (distance <= 0.000001) return null;
                        raycaster.set(from, travel.multiplyScalar(1 / distance));
                        raycaster.near = 0;
                        raycaster.far = distance;
                        return raycaster.intersectObjects(worldMeshes, false)[0] || null;
                    }
                });
                if(meadowBattleMode&&meadowBattleState){
                    const movement=arr.mesh.position.clone().sub(prevPos);
                    const travel=movement.length();
                    if(travel>.00001){
                        const armyImpact=ArenaArmyBattle.raycastSoldier(meadowBattleState,
                            prevPos,movement,travel,'blue',{firstBody:true,returnFriendly:true});
                        if(armyImpact&&(!impact||armyImpact.distance<
                            prevPos.distanceTo(new THREE.Vector3(impact.point.x,impact.point.y,impact.point.z))))
                            impact={type:armyImpact.soldier.team==='blue'?'army-friendly':'army',
                                point:armyImpact.point,target:armyImpact.soldier,
                                battleHit:armyImpact};
                    }
                }
                if (impact) {
                    arr.mesh.position.set(impact.point.x, impact.point.y, impact.point.z);
                    if (impact.type === 'barrel') {
                        triggerHitmarker(false);
                        triggerBarrelExplosion(impact.target);
                        releaseArrow(arr.mesh);
                    } else if(impact.type==='army-friendly'){
                        // Friendly body absorbs the arrow. No friendly damage and
                        // no phasing through the ally to hit an enemy behind.
                        showFriendlyLaneBlocked();
                        releaseArrow(arr.mesh);
                    } else if(impact.type==='army'){
                        playerHitArmySoldier(impact.battleHit,
                            ArenaWeaponBalance.damage('bow',impact.battleHit.zone,arr.charge),
                            arr.attackContext.name,arr.attackContext);
                        releaseArrow(arr.mesh);
                    } else if (impact.type === 'bot') {
                        const bot = impact.target;
                        const zone = ArenaWeaponBalance.zoneFromAim(
                            impact.point.y, bot.mesh.position.y);
                        const baseDmg = ArenaWeaponBalance.damage('bow',zone,arr.charge);
                        damageBot(bot, baseDmg, zone === 'head', arr.attackContext.name, '', arr.mesh.position);
                        releaseArrow(arr.mesh);
                    } else {
                        if (isGameActive && arr.mesh.position.distanceTo(player.pos) < 35) sfx.playArrowThud();
                        stuckArrows.push({ mesh: arr.mesh, life: 10.0 });
                    }
                    arrows.splice(i, 1);
                    continue;
                }

                if (arr.life <= 0) {
                    releaseArrow(arr.mesh);
                    arrows.splice(i, 1);
                }
            }

            // Cleanup stuck arrows after 10s
            for (let i = stuckArrows.length - 1; i >= 0; i--) {
                stuckArrows[i].life -= dt;
                if (stuckArrows[i].life <= 0) {
                    releaseArrow(stuckArrows[i].mesh);
                    stuckArrows.splice(i, 1);
                }
            }

            // Update Pop-off Flying Helmets
            for (let i = flyingHelmets.length - 1; i >= 0; i--) {
                const fh = flyingHelmets[i];
                fh.life -= dt;
                fh.vel.y -= 24 * dt;
                fh.mesh.position.addScaledVector(fh.vel, dt);
                fh.mesh.rotation.x += fh.rotVel.x * dt;
                fh.mesh.rotation.y += fh.rotVel.y * dt;
                fh.mesh.rotation.z += fh.rotVel.z * dt;
                if (fh.mesh.position.y < 0.25) {
                    fh.mesh.position.y = 0.25;
                    fh.vel.y *= -0.45;
                }
                if (fh.life <= 0) {
                    scene.remove(fh.mesh);
                    flyingHelmets.splice(i, 1);
                }
            }

            // 4. Update Particles
            for (let i = particles.length - 1; i >= 0; i--) {
                const p = particles[i];
                p.life -= dt;
                if (p.gravity) p.vel.y -= 18 * dt;
                if (p.drag) p.vel.multiplyScalar(p.drag);
                p.mesh.position.addScaledVector(p.vel, dt);
                if (p.grow) {
                    // Original geometry had size "baseSize" and a unit scale;
                    // pooled geometry is 1x1x1, so preserve identical expansion.
                    p.mesh.scale.addScalar(dt * 1.45 * (p.baseSize || 1));
                    if (p.mesh.material.transparent) {
                        p.mesh.material.opacity = Math.max(0, (p.life / p.maxLife) * 0.75);
                    }
                }
                if (p.life <= 0) {
                    releaseParticle(p.mesh);
                    particles.splice(i, 1);
                }
            }

            // 5. Existing six arena bots do not run during the 70-soldier battle.
            if(!meadowBattleMode)bots.forEach(bot => {
                if (bot.dead) {
                    // Brief readable collapse, then a clean respawn with restored pose.
                    bot.respawnTimer -= dt;
                    bot.label.style.display = 'none';
                    const fallen = THREE.MathUtils.clamp((1.15 - bot.respawnTimer) / 0.32, 0, 1);
                    bot.mesh.rotation.z = bot.fallDirection * fallen * 1.22;
                    bot.mesh.rotation.x = -fallen * 0.20;
                    bot.mesh.scale.set(1.07, 1 - fallen * 0.18, 1.03);
                    const deathPose = ArenaCharacterMotion.deathPose(fallen, bot.fallDirection);
                    const parts = bot.mesh._parts;
                    parts.leftLeg.rotation.x = deathPose.leftLeg;
                    parts.rightLeg.rotation.x = deathPose.rightLeg;
                    if (parts.leftArm) parts.leftArm.rotation.x = deathPose.leftArm;
                    if (parts.rightArm) parts.rightArm.rotation.x = deathPose.rightArm;
                    if (parts.torso) {
                        parts.torso.rotation.x = deathPose.torsoX;
                        parts.torso.rotation.z = deathPose.torsoZ;
                    }
                    if (parts.head) parts.head.rotation.x = deathPose.headX;
                    if (bot.respawnTimer <= 0) {
                        bot.dead = false;
                        bot.hp = bot.maxHp;
                        bot.hasHelmet = true;
                        bot.mesh._parts.helmetGroup.visible = true;
                        const spawns = arenaSpawnPool(bot.preferWall);
                        bot.mesh.position.copy(chooseArenaRespawn(spawns, bot, true));
                        bot.navPath.length = 0;
                        bot.navGoal = null;
                        bot.navRefresh = 0;
                        bot.navStuck = 0;
                        ArenaBotRecovery.reset(bot.navRecovery);
                        bot.navLastPosition.copy(bot.mesh.position);
                        bot.tacticGoal = null;
                        bot.tacticTargetKey = null;
                        bot.tacticLastTarget = null;
                        bot.tacticRefresh = 0;
                        bot.tacticMode = 'patrol';
                        bot.mesh.rotation.x = 0;
                        bot.mesh.rotation.z = 0;
                        bot.mesh.scale.set(1, 1, 1);
                        bot.hitReactionTime = 0;
                        bot.underFireUntil = 0;
                        bot.staggerTime = 0;
                        bot.meleeWindup = 0;
                        bot.rangedWindup = 0;
                        bot.windupTargetKey = null;
                        bot.strikePoseTime = 0;
                        bot.motionState = ArenaCharacterMotion.createState();
                        bot.guardTime = 0;
                        bot.guardParryTime = 0;
                        bot.guardCooldown = 0;
                        ArenaBotDuel.reset(bot.duel);
                        bot.attackTimer = 0.8 + Math.random() * 0.8;
                        bot.arenaTargetType = null;
                        bot.arenaTargetId = null;
                        bot.arenaLockTime = 0;
                        bot.arenaAggroType = null;
                        bot.arenaAggroId = null;
                        bot.arenaAggroUntil = 0;
                    }
                    return;
                }
                if (bot.staggerTime > 0) {
                    bot.staggerTime = Math.max(0, bot.staggerTime - dt);
                    bot.attackTimer = Math.max(bot.attackTimer, 0.2);
                    applyBotMotion(bot, dt);
                    return;
                }
                const distToPlayer = Math.hypot(
                    player.pos.x - bot.mesh.position.x,
                    player.pos.z - bot.mesh.position.z);
                // V5 duel anticipation: only READABLE windups aimed at this actor.
                // Delayed reactions leave ordinary attack opportunities intact.
                bot.guardCooldown = Math.max(0, bot.guardCooldown - dt);
                bot.guardTime = Math.max(0, bot.guardTime - dt);
                bot.guardParryTime = Math.max(0, bot.guardParryTime - dt);
                const threats=[];
                for(const foe of bots){
                    if(foe===bot||foe.dead||foe.meleeWindup<=0||
                       foe.arenaTargetType!=='bot'||foe.arenaTargetId!==bot.id||
                       !arenaCanTarget(bot,'bot',foe.id))continue;
                    const distance=Math.hypot(foe.mesh.position.x-bot.mesh.position.x,
                        foe.mesh.position.z-bot.mesh.position.z);
                    if(distance>=9)continue;
                    threats.push({key:'bot:'+foe.id,id:foe.id,role:foe.role,
                        distance,windup:foe.meleeWindup,hostile:true,aimingAtMe:true,
                        visible:arenaLineOfSight(foe,bot.mesh.position,false)});
                }
                if(arenaCanTarget(bot,'player',null)&&
                   ArenaBotOffense.playerMeleeThreat({
                     classIdx:player.classIdx,attackTime:player.attackAnimTime,
                     distance:distToPlayer,
                     visible:arenaLineOfSight(bot,player.pos,true)})){
                    threats.push({key:'player',id:-1,
                        role:player.classIdx===1?'pikeman':'knight',
                        distance:distToPlayer,windup:Math.min(.3,player.attackAnimTime),
                        hostile:true,visible:true,aimingAtMe:true});
                }
                const duelResponse=ArenaBotDuel.tick(bot.duel,{
                    now:arenaClock,id:bot.id,role:bot.role,
                    threats,guardCooldown:bot.guardCooldown});
                if(duelResponse.guard){
                    const source=duelResponse.threat.key==='player'
                        ?player.pos:bots[duelResponse.threat.id].mesh.position;
                    const dx=source.x-bot.mesh.position.x;
                    const dz=source.z-bot.mesh.position.z;
                    bot.guardFacingYaw=Math.atan2(-dx,-dz);
                    bot.guardTime=duelResponse.guardTime;
                    bot.guardParryTime=duelResponse.parryTime;
                    bot.guardCooldown=duelResponse.cooldown;
                    bot.guardAttempts++;
                }
                if(duelResponse.evade){
                    // Force immediate tactical replanning; A* and collision still
                    // decide whether an evasive step is actually possible.
                    bot.tacticRefresh=0;
                }
                let arenaTarget = chooseArenaTarget(bot);
                const targetPosition = arenaTarget ? arenaTarget.position : null;
                const arenaDist = arenaTarget
                    ? arenaTargetDistance(bot, arenaTarget.type, arenaTarget.id) : Infinity;

                let moveTarget = bot.targetPoint;
                if (targetPosition) {
                    moveTarget = targetPosition;
                } else if (bot.mesh.position.distanceTo(bot.targetPoint) < 3.5) {
                    const pool = arenaSpawnPool(bot.preferWall);
                    bot.targetPoint = pool[Math.floor(Math.random() * pool.length)].clone();
                    moveTarget = bot.targetPoint;
                }

                // Navigation 2.0: route around world colliders and refresh moving-target paths.
                const botGround = {
                    x: bot.mesh.position.x, z: bot.mesh.position.z,
                    y: navigator.heightAt(bot.mesh.position.x, bot.mesh.position.z)
                };
                const goal = {
                    x: moveTarget.x, z: moveTarget.z,
                    y: navigator.heightAt(moveTarget.x, moveTarget.z)
                };
                const hasClearShot = !!(targetPosition &&
                    arenaLineOfSight(bot, targetPosition, arenaTarget.type === 'player'));
                // Perceive nearby threats and allies without altering FFA fairness.
                let nearbyEnemies=0,nearbyAllies=0;
                let attackersFocusedOnMe=0,attackerWinding=0;
                for(const other of bots){
                    if(other===bot||other.dead)continue;
                    const gap=Math.hypot(other.mesh.position.x-botGround.x,
                        other.mesh.position.z-botGround.z);
                    const hostile=arenaCanTarget(bot,'bot',other.id);
                    if(hostile&&gap<32&&other.arenaTargetType==='bot'&&
                        other.arenaTargetId===bot.id){
                        attackersFocusedOnMe++;
                        if((other.meleeWindup>0||other.rangedWindup>0)&&
                            gap<(other.role==='musket'||other.role==='archer'?32:9))
                            attackerWinding=Math.max(attackerWinding,
                                other.meleeWindup,other.rangedWindup);
                    }
                    if(gap>13)continue;
                    if(hostile)nearbyEnemies++;
                    else nearbyAllies++;
                }
                const brainContext=ArenaBotBrain.tacticsContext({
                    role:bot.role,hp:bot.hp,maxHp:bot.maxHp,
                    underFire:arenaClock<bot.underFireUntil,
                    enemyDistance:arenaDist,nearbyEnemies,nearbyAllies,
                    attackReady:bot.attackTimer<=0&&bot.rangedWindup<=0&&
                        bot.meleeWindup<=0
                });
                const targetRole=arenaTarget ? arenaTarget.type==='player'
                    ? ['knight','pikeman','archer','musket'][player.classIdx]
                    : (bots[arenaTarget.id]&&bots[arenaTarget.id].role) : null;
                const judgement=ArenaBotBrain.engagement({
                    role:bot.role,opponentRole:targetRole,distance:arenaDist,
                    hp:bot.hp,maxHp:bot.maxHp,underFire:brainContext.underPressure,
                    attackReady:bot.attackTimer<=0&&bot.rangedWindup<=0,
                    enemyWindup:attackerWinding,nearbyEnemies,nearbyAllies,
                    focusedBy:attackersFocusedOnMe
                });
                let needsApproach = true;
                if (targetPosition) {
                    const key = arenaTarget.type + ':' + (arenaTarget.id == null ? 'player' : arenaTarget.id);
                    const moved = !bot.tacticLastTarget ||
                        Math.hypot(bot.tacticLastTarget.x - targetPosition.x,
                            bot.tacticLastTarget.z - targetPosition.z) > 5;
                    bot.tacticRefresh -= dt;
                    if (key !== bot.tacticTargetKey || moved || bot.tacticRefresh <= 0) {
                        const tactic = ArenaCombatTactics.plan({
                            role: bot.role, from: botGround, target: targetPosition,
                            range: bot.range, hasLineOfSight: hasClearShot,
                            underPressure: brainContext.underPressure,
                            lowHealth: brainContext.lowHealth,
                            outnumbered: brainContext.outnumbered,
                            seekCover: judgement.seekCover||brainContext.seekCover,
                            enemyRole:targetRole,avoidStrike:judgement.avoidStrike,
                            evade:arenaClock<bot.duel.dodgeUntil,
                            feint:arenaClock<bot.duel.feintUntil,
                            flank:judgement.flank,
                            attackReady: bot.attackTimer<=0,
                            navigator, seed: bot.id + Math.floor(arenaClock/6)%4,
                            canSeeFrom: (candidate, opponent) => arenaCanSeeFrom(
                                candidate, opponent, arenaTarget.type === 'player')
                        });
                        bot.tacticMode = tactic.mode;
                        bot.tacticGoal = tactic.goal;
                        bot.tacticTargetKey = key;
                        bot.tacticLastTarget = targetPosition.clone();
                        bot.tacticRefresh = 0.52 + bot.id * 0.055;
                        bot.navPath.length = 0;
                        bot.navRefresh = 0;
                    }
                    needsApproach = bot.tacticMode !== 'hold';
                    if (bot.tacticGoal) {
                        goal.x = bot.tacticGoal.x;
                        goal.z = bot.tacticGoal.z;
                        goal.y = bot.tacticGoal.y;
                    }
                } else {
                    bot.tacticMode = 'patrol';
                    bot.tacticGoal = null;
                    bot.tacticTargetKey = null;
                }
                const directRoute = navigator.clearSegment(botGround, goal);

                bot.navRefresh -= dt;
                if (!directRoute && needsApproach &&
                    (!bot.navGoal || bot.navRefresh <= 0 ||
                     Math.hypot(goal.x - bot.navGoal.x, goal.z - bot.navGoal.z) > 4)) {
                    bot.navPath = navigator.findPath(botGround, goal);
                    bot.navGoal = goal;
                    bot.navRefresh = 0.75 + bot.id * 0.13;
                }
                if (directRoute) {
                    bot.navPath.length = 0;
                    bot.navGoal = goal;
                }

                let steerTarget = null;
                if (directRoute) {
                    steerTarget = goal;
                } else if (bot.navPath.length) {
                    while (bot.navPath.length > 1 &&
                        Math.hypot(bot.navPath[0].x - botGround.x,
                            bot.navPath[0].z - botGround.z) < 1.3) bot.navPath.shift();
                    steerTarget = bot.navPath[0];
                }
                let animationTravel = 0;
                let recoveryAttempting = needsApproach && !steerTarget && !directRoute;
                if (needsApproach && steerTarget) {
                    const stepDir = new THREE.Vector3(
                        steerTarget.x - botGround.x, 0, steerTarget.z - botGround.z);
                    const remaining = stepDir.length();
                    if (remaining > 0.1) {
                        recoveryAttempting = true;
                        stepDir.normalize();
                        const separation=ArenaBotBrain.separate({
                            from:botGround,direction:{x:stepDir.x,z:stepDir.z},
                            selfId:bot.id,spacing:3.8,weight:0.65,
                            neighbors:ArenaBotBrain.separationNeighbors(bot,bots)
                        });
                        stepDir.set(separation.x,0,separation.z);
                        bot.mesh.rotation.y = ArenaCharacterMotion.turnToward(
                            bot.mesh.rotation.y, Math.atan2(stepDir.x, stepDir.z), dt);
                        const beforeX = bot.mesh.position.x, beforeZ = bot.mesh.position.z;
                        const newPos = navigator.safeAdvance(botGround, stepDir,
                            Math.min(bot.speed * dt, remaining));
                        bot.mesh.position.x = newPos.x;
                        bot.mesh.position.z = newPos.z;
                        const madeProgress = Math.hypot(newPos.x-beforeX,newPos.z-beforeZ);
                        if (madeProgress > 0.025) animationTravel = madeProgress;
                    }
                } else {
                    // Hold tactical facing but ease the walk animation to idle.
                    if (targetPosition) {
                        const dx = targetPosition.x - bot.mesh.position.x;
                        const dz = targetPosition.z - bot.mesh.position.z;
                        if (dx * dx + dz * dz > 0.04) {
                            bot.mesh.rotation.y = ArenaCharacterMotion.turnToward(
                                bot.mesh.rotation.y, Math.atan2(dx, dz), dt);
                        }
                    }
                }
                const recovery = ArenaBotRecovery.advance(bot.navRecovery, dt, {
                    attempting: recoveryAttempting, travel: animationTravel,
                    targetKey: arenaTarget ? arenaTarget.type + ':' +
                        (arenaTarget.type === 'player' ? 'player' : arenaTarget.id) : null
                });
                // This reports actual sustained obstruction rather than resetting after
                // every retry; movement still only uses navigator.safeAdvance.
                bot.navStuck = bot.navRecovery.blockedFor;
                if (recovery.replan) {
                    bot.navPath.length = 0;
                    bot.navGoal = null;
                    bot.navRefresh = 0;
                    bot.tacticRefresh = 0;
                }
                if (recovery.retarget) {
                    // Stop pursuing an opponent behind an inaccessible route, briefly
                    // omit that opponent from candidate selection, and repath normally.
                    bot.arenaTargetType = null;
                    bot.arenaTargetId = null;
                    bot.arenaLockTime = 0;
                    bot.brainTargetRefresh = 0;
                    bot.arenaAggroType = null;
                    bot.arenaAggroId = null;
                    bot.arenaAggroUntil = 0;
                    bot.tacticGoal = null;
                    bot.tacticTargetKey = null;
                    bot.meleeWindup = 0;
                    bot.rangedWindup = 0;
                    bot.windupTargetKey = null;
                    arenaTarget = null; // Prevent a stale same-frame combat strike.
                }

                // Hit reaction is visibly different from walk/breath cycle.
                if (bot.hitReactionTime > 0) {
                    bot.hitReactionTime = Math.max(0, bot.hitReactionTime - dt);
                    const impactEnvelope = Math.sin((bot.hitReactionTime / 0.24) * Math.PI);
                    bot.mesh.rotation.z = bot.hitLeanSign * Math.max(0, impactEnvelope) * 0.17;
                    bot.mesh.rotation.x = -Math.max(0, impactEnvelope) * 0.11;
                } else {
                    bot.mesh.rotation.z = THREE.MathUtils.lerp(bot.mesh.rotation.z, 0, dt * 12);
                    bot.mesh.rotation.x = THREE.MathUtils.lerp(bot.mesh.rotation.x, 0, dt * 12);
                }
                bot.mesh.scale.lerp(botDefaultScale, Math.min(1, dt * 14));
                // Ramp and upper-walkway elevation remain consistent with the route.
                const navHeight = navigator.heightAt(bot.mesh.position.x, bot.mesh.position.z);
                const travelSlope = animationTravel > 0.025
                    ? THREE.MathUtils.clamp((navHeight - botGround.y) / animationTravel, -1, 1)
                    : 0;
                bot.mesh.position.y = THREE.MathUtils.lerp(bot.mesh.position.y,
                    navHeight, Math.min(1, dt * 10));

                // Aim towards any visible opponent within weapon reach while preparing
                // an attack, without rotating the movement vector or changing A* routes.
                if (targetPosition && hasClearShot && arenaDist <= bot.range) {
                    const dx = targetPosition.x - bot.mesh.position.x;
                    const dz = targetPosition.z - bot.mesh.position.z;
                    if (Math.hypot(dx, dz) > 0.05) {
                        bot.mesh.rotation.y = ArenaCharacterMotion.turnToward(
                            bot.mesh.rotation.y, Math.atan2(dx, dz), dt, 12);
                    }
                }
                // A windup belongs to a specific opponent; it cannot silently
                // switch to a different fighter during its final frame.
                const attackTargetKey = arenaTarget ? arenaTarget.type + ':' +
                    (arenaTarget.type === 'player' ? 'player' : arenaTarget.id) : null;
                // Melee and ranged bots telegraph before striking, leaving a chance
                // to move behind a wall or parry; all attacks still require clear sight.
                if (bot.rangedWindup > 0) {
                    bot.rangedWindup = Math.max(0, bot.rangedWindup - dt);
                    if (!arenaTarget || attackTargetKey !== bot.windupTargetKey ||
                        arenaDist > bot.range ||
                        !arenaLineOfSight(bot, targetPosition, arenaTarget.type === 'player')) {
                        bot.rangedWindup = 0;
                        bot.windupTargetKey = null;
                        bot.attackTimer = 0.35;
                    } else if (bot.rangedWindup <= 0) {
                        arenaBotAttack(bot, arenaTarget);
                    }
                } else if (bot.meleeWindup > 0) {
                    // Shield bait: sometimes abort a real telegraph and sidestep.
                    // No fake hits, damage or bypassing attacker cooldown.
                    const foeBot=arenaTarget&&arenaTarget.type==='bot'
                        ?bots[arenaTarget.id]:null;
                    const guarded=foeBot
                        ? !!(foeBot.guardTime>0&&ArenaCombatDefense.assessShield({
                            shielding:true,defender:foeBot.mesh.position,
                            attacker:bot.mesh.position,yaw:foeBot.guardFacingYaw,
                            melee:true}).facing)
                        : !!(arenaTarget&&arenaTarget.type==='player'&&
                            player.classIdx===0&&player.isShielding&&
                            ArenaCombatDefense.assessShield({
                                shielding:true,defender:player.pos,
                                attacker:bot.mesh.position,yaw:player.yaw,
                                melee:true}).facing);
                    if(ArenaBotDuel.shouldFeint({role:bot.role,guarding:guarded,
                        withinReach:arenaDist<=bot.range,windup:bot.meleeWindup,
                        now:arenaClock,state:bot.duel,id:bot.id})){
                        ArenaBotDuel.recordFeint(bot.duel,arenaClock);
                        bot.meleeWindup=0;
                        bot.windupTargetKey=null;
                        bot.attackTimer=Math.max(bot.attackTimer,.65);
                        bot.tacticRefresh=0;
                    } else {
                    bot.meleeWindup = Math.max(0, bot.meleeWindup - dt);
                    // Motion layer renders the attack preparation pose.
                    if (!isGameActive || !arenaTarget ||
                        attackTargetKey !== bot.windupTargetKey ||
                        arenaDist > bot.range ||
                        !arenaLineOfSight(bot, targetPosition, arenaTarget.type === 'player')) {
                        bot.meleeWindup = 0;
                        bot.windupTargetKey = null;
                        bot.attackTimer = 0.35;
                    } else if (bot.meleeWindup <= 0) {
                        arenaBotAttack(bot, arenaTarget);
                    }
                    }
                } else if (isGameActive && arenaTarget && arenaDist <= bot.range) {
                    bot.attackTimer -= dt;
                    if (bot.attackTimer <= 0) {
                        bot.windupTargetKey = attackTargetKey;
                        if (bot.role === 'knight' || bot.role === 'pikeman') {
                            bot.meleeWindup = ArenaBotOffense.windup(bot.role);
                            bot.attackTimer = 0;
                        } else {
                            bot.rangedWindup = ArenaBotOffense.windup(bot.role);
                            bot.strikePoseTime = Math.max(bot.strikePoseTime, 0.16);
                            bot.attackTimer = 0;
                        }
                    }
                } else if (bot.attackTimer > 0) {
                    bot.attackTimer -= dt * 0.45;
                }

                applyBotMotion(bot, dt, animationTravel, travelSlope);

                // Project bot nameplate in place without temporary frame allocations.
                const projected = distToPlayer<75 ? botHeadProjection.set(
                    bot.mesh.position.x, bot.mesh.position.y + 3.4,
                    bot.mesh.position.z).project(camera):null;
                if (projected && projected.z < 1.0) {
                    const sx = (projected.x * 0.5 + 0.5) * window.innerWidth;
                    const sy = (-projected.y * 0.5 + 0.5) * window.innerHeight;
                    bot.label.style.display = 'flex';
                    bot.label.style.left = `${sx}px`;
                    bot.label.style.top = `${sy}px`;
                    bot.hpFill.style.width = `${Math.max(0, (bot.hp / bot.maxHp) * 100)}%`;
                } else {
                    bot.label.style.display = 'none';
                }
            });

            // Observations every game-time second; pausing stops updateGame entirely.
            // Sampling is measurement-only: never influences targeting or damage.
            telemetrySampleAccumulator += dt;
            if (telemetrySampleAccumulator >= 1) {
                ArenaTelemetry.sampleTargets(arenaTelemetry, bots);
                telemetrySampleAccumulator -= 1;
            }

            // 6. Bot commanders and their units own the field battle simulation.
            if(meadowBattleMode&&meadowBattleState){
                // The selected squad receives the actual player's position each frame.
                ArenaArmyBattle.setPlayerPosition(meadowBattleState,player.pos.x,player.pos.z,
                    player.pos.y-player.currentHeight,player.currentHeight);
                ArenaArmyBattle.setPlayerHealth(meadowBattleState,player.hp);
                const siegePreviousPositions=nativeSiegeMode?
                    captureSiegePoses(meadowBattleState.soldiers):null;
                if(nativeSiegeMode){
                    nativeSiegeTowerProtectNativeActors();
                    nativeSiegeDefenderCounterfire();
                }
                ArenaArmyBattle.step(meadowBattleState,dt);
                stepFieldSecondaryWeapons(meadowBattleState);
                if(siegePreviousPositions)nativeSiegeConstrainOriginalG54(siegePreviousPositions);
                // Make actual soldier-vs-soldier casualties visible, without
                // spawning hundreds of DOM labels or 3D particle meshes/frame.
                const recentHits=ArenaArmyBattle.drainCombatEvents(meadowBattleState);
                sfx.playBattleContacts(recentHits,meadowBattleState,player.pos,player.yaw);
                let visibleHits=0;
                for(const h of recentHits){
                    if(h.source==='player'||visibleHits>=3)continue;
                    if(h.kind==='shield')continue;
                    if(Math.hypot(h.x-player.pos.x,h.z-player.pos.z)>85)continue;
                    spawnFloatingDamage(new THREE.Vector3(h.x,2.1,h.z),h.damage,
                        h.zone==='head',h.killed?'☠ ':'');
                    visibleHits++;
                }
                for(const hit of ArenaArmyBattle.drainPlayerHits(meadowBattleState)){
                    const attacker=meadowBattleState.soldiers[hit.attackerId];
                    const defense=ArenaCombatDefense.assessShield({
                        shielding:player.classIdx===0&&player.isShielding,
                        defender:player.pos,attacker:{x:attacker.x,z:attacker.z},
                        yaw:player.yaw,parryTime:player.shieldParryTime,
                        melee:hit.type==='sword'||hit.type==='pike'
                    });
                    if(defense.kind==='parry'){
                        player.shieldParryTime=0;player.parries++;
                        sfx.playMetalClang();
                        continue;
                    }
                    const amount=defense.kind==='block'?
                        Math.max(1,Math.round(hit.damage*defense.multiplier)):hit.damage;
                    player.hp=Math.max(0,player.hp-amount);
                    if(defense.kind==='block')sfx.playMetalClang();
                    else{sfx.playPlayerHit();player.shakeIntensity=Math.max(player.shakeIntensity,.2);}
                    if(player.hp<=0){
                        player.deaths++;player.streak=0;
                        addKillFeed('Kırmızı '+ArenaArmyBattle.TYPES[hit.type].name,
                            'Meydan Savaşı','Sen_1600',false);
                        addScorePopup('YENİDEN DOĞDUN!', 'text-rose-400');
                        const own=meadowBattleState.squads[meadowBattleState.playerSquadId];
                        respawnPlayerAt({x:own.x-16,y:0,z:own.z});
                        ArenaArmyBattle.setPlayerPosition(meadowBattleState,player.pos.x,player.pos.z,
                    player.pos.y-player.currentHeight,player.currentHeight);
                        ArenaArmyBattle.setPlayerHealth(meadowBattleState,player.hp);
                        // The drained batch was generated for the previous life.
                        // Do not transfer its remaining contacts to the new spawn.
                        updateHUD();
                        break;
                    }
                    updateHUD();
                }
                meadowBattleVisual.update(meadowBattleState,dt);
                syncArmyArrowDrawCount();
                if(nativeSiegeMode){
                    nativeSiegeUpdate(dt);
                    nativeSiegeTowerRenderSoldiers();
                }
                meadowBattleHudTimer-=dt;
                if(meadowBattleHudTimer<=0){
                    refreshMeadowArmyHud();
                    meadowBattleHudTimer=.35;
                }
            }
            // Match Timer, Radar & FPS Counter
            const matchFinished = ArenaMatch.tick(arenaMatch,
                arenaMatch.remaining-clockDt<1e-8?arenaMatch.remaining:clockDt);
            matchTimeSeconds = arenaMatch.remaining;
            setHudText(document.getElementById('hud-timer'),ArenaMatch.clock(matchTimeSeconds));
            const nativeArmyWinner=meadowBattleMode&&meadowBattleState&&meadowBattleState.winner;
            KTKNativeArmyMatchFinish.acceptEarlyWin(arenaMatch,nativeArmyWinner);
            if (matchFinished || nativeArmyWinner) showMatchResults();
            frameUiQueue.team();
            if (tabScoreboardHeld && arenaMatch.phase === 'playing') {
                scoreboardRefreshSeconds -= dt;
                if (scoreboardRefreshSeconds <= 0) {
                    frameUiQueue.score();
                    scoreboardRefreshSeconds = 0.15;
                }
            }

            radarRefreshElapsed += dt;
            if (radarRefreshElapsed >= 1 / 30) {
                radarRefreshElapsed %= 1 / 30;
                frameUiQueue.radar();
            }

        }

        // OPT02: optimized grass placement in the unpinned GAME layer.
        // All original native gameplay modules and their pinned hashes remain intact.
        const OPT_GRASS_GRID=10, OPT_GRASS_SLOTS=100;
        const optGrassMod=(n,m)=>((n%m)+m)%m;
        function optGrassRandom(seed){
            let state=seed>>>0;
            return ()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;
                return state/4294967296;};
        }
        // r128 has no per-instance culling. Keep 25 small shared-geometry batches
        // and use conservative world-space boxes (including toroidal wrap seams).
