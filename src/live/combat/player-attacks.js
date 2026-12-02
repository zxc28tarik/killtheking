        function playerAttackOrigin() {
            return player.pos.clone();
        }
        function playerAttackDirection() {
            return new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion).normalize();
        }
        // BUG12: identical physical elevation/reach rule for both game engines.
        function shieldBashPoint(target, forward, threshold) {
            const feet = {x:player.pos.x,y:player.pos.y-player.currentHeight,z:player.pos.z};
            if(!ArenaArmyBattle.meleeElevationReach(feet,target,6.5))return null;
            const horizontal = new THREE.Vector3(target.x-feet.x,0,target.z-feet.z);
            if(horizontal.lengthSq()<1e-8||forward.dot(horizontal.normalize())<threshold)return null;
            const point = new THREE.Vector3(target.x,target.y+1.6,target.z);
            const origin = new THREE.Vector3(feet.x,feet.y+1.6,feet.z);
            return arenaWorldBlockBetween(origin,point)?null:point;
        }

        // BUG15: compare all physical contacts before applying any damage.
        function nearestMusketImpact(maxDist, origin=playerAttackOrigin(), dir=playerAttackDirection()) {
            const targets = [...worldMeshes];
            const worldSet = new Set(worldMeshes);
            barrels.forEach(b => {
                if (b.active) b.group.traverse(c => { if (c.isMesh) targets.push(c); });
            });
            if(!meadowBattleMode)bots.filter(b => !b.dead).forEach(b => b.mesh.traverse(c => {
                if(c.isMesh && c.userData.hitZone !== 'ignore')targets.push(c);
            }));
            raycaster.set(origin,dir);
            raycaster.near=0.01;
            raycaster.far=maxDist;
            const hit=raycaster.intersectObjects(targets,false)[0]||null;
            const armyHit=meadowBattleMode&&meadowBattleState?
                ArenaArmyBattle.raycastSoldier(meadowBattleState,origin,dir,maxDist,'blue',
                    {firstBody:true,returnFriendly:true}):null;
            // World/mesh contact wins ties; a friendly soldier also absorbs a shot.
            if(armyHit&&(!hit||armyHit.distance<hit.distance))
                return {kind:armyHit.soldier.team==='blue'?'friendly':'army',hit:armyHit};
            if(!hit)return null;
            if(worldSet.has(hit.object))return {kind:'world',hit};
            const barrel=barrels[hit.object.userData.barrelIndex];
            if(barrel&&barrel.active)return {kind:'barrel',barrel,hit};
            const bot=bots[hit.object.userData.botIndex];
            if(bot&&!bot.dead)return {kind:'bot',bot,hit};
            return {kind:'world',hit};
        }

        // Ordered sampled blade contact: world, active barrels and living bots
        // share a nearest-hit ray; walls cannot be bypassed by fallback detection.
        function arenaPlayerMeleeContact(kind, range) {
            const targets = [...worldMeshes];
            bots.filter(b => !b.dead).forEach(b => b.mesh.traverse(c => {
                if (c.isMesh) targets.push(c);
            }));
            barrels.filter(b => b.active).forEach(b => b.group.traverse(c => {
                if (c.isMesh) targets.push(c);
            }));
            const origin = playerAttackOrigin();
            const initialDir = playerAttackDirection();
            return ArenaMeleeContact.selectContact({kind, reach: range,
                castRay(angle, reach) {
                    const dir = initialDir.clone().applyAxisAngle(
                        new THREE.Vector3(0, 1, 0), angle);
                    raycaster.set(origin, dir);
                    raycaster.near = 0.01;
                    raycaster.far = reach;
                    const hits = raycaster.intersectObjects(targets, false);
                    if (!hits.length) return null;
                    const hit = hits[0];
                    const index = hit.object.userData.botIndex;
                    const barrelIndex = hit.object.userData.barrelIndex;
                    if (index !== undefined && bots[index] && !bots[index].dead)
                        return {kind:'bot', bot:bots[index], point:hit.point,
                            isHead:!!hit.object.userData.isHead, distance:hit.distance};
                    if (barrelIndex !== undefined && barrels[barrelIndex] && barrels[barrelIndex].active)
                        return {kind:'barrel', barrel:barrels[barrelIndex],
                            point:hit.point,distance:hit.distance};
                    return {kind:'world',distance:hit.distance};
                }
            });
        }

        // Physical weapon hits against instanced field soldiers are resolved by
        // battle collision volumes (the 140 models are drawn in InstancedMeshes).
        function playerHitArmySoldier(hit,damage,weaponName,attackContext=null){
            if(!meadowBattleMode||!meadowBattleState||!hit)return null;
            const playerWeapon=attackContext?.weapon??(weaponName==='Barut Fıçısı'?null:weaponName==='Kalkan Çarpması'?'bash':
                weaponName==='Süngü / Hançer'?'dagger':
                ArenaWeaponBalance.weaponForRole(['knight','pikeman','archer','musket'][player.classIdx]));
            const result=ArenaArmyBattle.damageSoldier(meadowBattleState,hit.targetId,damage,
                {source:'player',zone:hit.zone||'body',weapon:playerWeapon,
                 attackerPosition:attackContext?.origin??{x:player.pos.x,z:player.pos.z}});
            if(!result)return null;
            if(result.blocked){
                sfx.playMetalClang();
                addScorePopup('KALKAN BLOK!', 'text-sky-300');
                return result;
            }
            const pos=new THREE.Vector3(hit.point?.x??hit.soldier.x,
                hit.point?.y??1.7,hit.point?.z??hit.soldier.z);
            triggerHitmarker(hit.zone==='head',result.killed,false);
            registerConfirmedHit(weaponName,hit.zone==='head',result.killed,result.damage);
            spawnFloatingDamage(pos,result.damage,hit.zone==='head');
            if(result.killed){
                player.kills++;
                player.streak++;
                addKillFeed('Sen_1600',weaponName,ArenaArmyBattle.TYPES[hit.soldier.type].name,true);
                addScorePopup('+100 ASKER ETKİSİZ!', 'text-amber-300');
            }
            updateHUD();
            return result;
        }
        function armyPlayerConeContact(range,threshold=.63){
            if(!meadowBattleMode||!meadowBattleState)return null;
            const facing=new THREE.Vector3(0,0,-1).applyQuaternion(camera.quaternion);
            const feet={x:player.pos.x,y:player.pos.y-player.currentHeight,z:player.pos.z};
            const soldier=ArenaArmyBattle.soldierInCone(meadowBattleState,feet,facing,range,'blue',threshold);
            if(!soldier)return null;
            const point=new THREE.Vector3(soldier.x,(soldier.siegeY||0)+1.65,soldier.z);
            if(arenaWorldBlockBetween(playerAttackOrigin(),point))return null;
            return {soldier,targetId:soldier.id,zone:'body',point};
        }

        // Quick Melee [F] or [V] (Bayonet / Dagger / Shield Bash / Spear Surge)
        function performFieldSwordStrike(){
            if(!isGameActive||!meadowBattleMode||player.classIdx===0||
               player.quickMeleeTime>0||arenaClock-(player.lastFieldSwordAt??-Infinity)<.85)return false;
            player.lastFieldSwordAt=arenaClock;
            player.quickMeleeTime=.82;
            registerWeaponSwing('sword');
            sfx.playMeleeSwing(1.05);
            const contact=armyPlayerConeContact(6.25,.57);
            if(contact)playerHitArmySoldier(contact,20,'Yedek Kılıç',
                {weapon:'sword',origin:{x:player.pos.x,z:player.pos.z}});
            return true;
        }

        function performQuickAbilityOrMelee() {
            if (!isGameActive) return;

            // Class 0 (Knight): Shield Bash Dash!
            if (player.classIdx === 0 && player.abilityCooldown <= 0) {
                player.abilityCooldown = 2.6;
                sfx.playMetalClang();
                sfx.playMeleeSwing(0.8);
                player.shakeIntensity = 0.25;
                const forward = new THREE.Vector3(0, 0, -1).applyAxisAngle(new THREE.Vector3(0, 1, 0), player.yaw);
                player.vel.x = forward.x * 28;
                player.vel.z = forward.z * 28;
                player.attackAnimTime = 0.82;
                registerWeaponSwing('spear');

                // Field-battle shield charge reaches the real squad soldiers.
                if(meadowBattleMode&&meadowBattleState){
                    for(const unit of meadowBattleState.soldiers){
                        if(!unit.alive||unit.team!=='red')continue;
                        const point=shieldBashPoint({x:unit.x,y:Number.isFinite(unit.siegeY)?unit.siegeY:0,z:unit.z},forward,.52);
                        if(!point)continue;
                        playerHitArmySoldier({targetId:unit.id,soldier:unit,zone:'body',point},
                            85,'Kalkan Çarpması');
                    }
                }
                // Knockback & damage nearby bots in front
                bots.forEach(bot => {
                    if (bot.dead) return;
                    if (shieldBashPoint(bot.mesh.position,forward,.5)) {
                        if(!ArenaTeams.canDamage(arenaMode,ArenaTeams.PLAYER_TEAM,botTeam(bot)))showFriendlyLaneBlocked();
                        else {
                        damageBot(bot, 85, false, 'Kalkan Çarpması', '🛡️ ');
                        applyBotWorldKnockback(bot, forward, 4.5);
                        }
                    }
                });
                updateHUD();
                return;
            }

            // Class 1 (Pikeman): Momentum Spear Charge Surge!
            if (player.classIdx === 1 && player.abilityCooldown <= 0) {
                player.abilityCooldown = 3.0;
                sfx.playMeleeSwing(1.3);
                const forward = new THREE.Vector3(0, 0, -1).applyAxisAngle(new THREE.Vector3(0, 1, 0), player.yaw);
                player.vel.x = forward.x * 30;
                player.vel.z = forward.z * 30;
                player.bhopChain = Math.min(6, player.bhopChain + 2);
                addScorePopup('⚡ KARGI HÜCUMU!', 'text-sky-300');
                performPrimaryAttack();
                updateHUD();
                return;
            }

            // Both army maps use a carried sword instead of the short dagger.
            if(meadowBattleMode&&player.classIdx>=2){performFieldSwordStrike();return;}
            // Arena-only bayonet / dagger strike (legacy arena rules unchanged).
            if (player.quickMeleeTime > 0) return;
            player.quickMeleeTime = 0.82;
            registerWeaponSwing('melee');
            sfx.playMeleeSwing(1.35);

            if(meadowBattleMode&&meadowBattleState){
                const armyContact=armyPlayerConeContact(5.2);
                if(armyContact)playerHitArmySoldier(armyContact,
                    ArenaWeaponBalance.damage('dagger','body'),'Süngü / Hançer');
                return;
            }
            const contact = arenaPlayerMeleeContact('dagger', 5.2);
            if (contact && contact.kind === 'barrel') {
                triggerBarrelExplosion(contact.barrel);
            } else if (contact && contact.kind === 'bot') {
                damageBot(contact.bot, ArenaWeaponBalance.damage('dagger','body'), false,
                    'Süngü / Hançer', '🗡️ ', contact.point);
            }
        }

        function performPrimaryAttack() {
            if (!isGameActive) return;
            const cls = CLASSES[player.classIdx];

            // If Knight is holding Shield (Right-Click) + clicks Left-Click -> Shield Bash!
            if (cls.id === 0 && player.isShielding && player.abilityCooldown <= 0) {
                performQuickAbilityOrMelee();
                return;
            }

            if (player.attackCooldown > 0 || player.isReloading) return;
            if (cls.id === 3 && !ArenaWeaponBalance.ready(
                player.lastMusketShotAt, arenaClock, 'musket')) return;

            if (cls.id === 3 && player.ammo <= 0) {
                startReload();
                return;
            }

            player.attackCooldown = cls.id === 3 ? 0.30 : cls.cooldown;
            player.attackAnimTime = cls.type === 'melee' ? 0.82 : 1.0;
            registerWeaponSwing(cls.id === 3 ? 'musket' : cls.id === 1 ? 'spear' : 'melee');
            player.comboStep = (player.comboStep + 1) % 2;

            const origin = playerAttackOrigin();
            const dir = playerAttackDirection();

            // [0] SWORD or [1] MOMENTUM SPEAR
            if (cls.type === 'melee') {
                sfx.playMeleeSwing(cls.id === 1 ? 0.85 : (player.comboStep === 0 ? 1.0 : 1.18));

                // Damage is resolved throughout the visible animation, not on click.
                const horizSpeed = Math.hypot(player.vel.x, player.vel.z);
                const speedRatio = Math.max(1.0, horizSpeed / 13.5);
                // Skill reward remains, but cannot erase the intended 3-hit baseline.
                const momentumBonus = cls.id === 1
                    ? Math.min(12, Math.round((speedRatio - 1.0) * 7)) : 0;
                activeWeaponSwing = ArenaWeaponSweep.begin(cls.id === 1 ? 'spear' : 'sword',
                    meadowBattleMode&&cls.id===1?10.8:cls.range, player.comboStep);
                activeWeaponSwing.classIdx = player.classIdx;
                activeWeaponSwing.damage = cls.damage;
                activeWeaponSwing.headshotDamage = cls.headshotDamage;
                activeWeaponSwing.bonus = momentumBonus;
                activeWeaponSwing.weaponName = cls.weaponName;
                activeWeaponSwing.tag = momentumBonus >= 20 ? '⚡ HIZ ' : '';
            }
            // [3] 1600 FLINTLOCK MUSKET
            else if (cls.type === 'hitscan') {
                sfx.playMusketBoom();
                player.ammo = 0;
                player.lastMusketShotAt = arenaClock;
                player.shakeIntensity = 0.35;
                muzzleLight.position.copy(origin).addScaledVector(dir, 1.2);
                muzzleLight.intensity = 3.5;
                updateHUD();

                // Camera and viewmodel recoil are now handled as decaying impulses.

                // Volumetric lingering black-powder smoke cloud
                spawnSmokeCloud(meadowBattleMode?origin.clone().addScaledVector(dir,5):origin,dir,meadowBattleMode?8:22,meadowBattleMode?1.0:3.0);

                const impact=nearestMusketImpact(cls.range,origin,dir);
                if(impact?.kind==='barrel'){
                    triggerHitmarker(false);
                    triggerBarrelExplosion(impact.barrel);
                }else if(impact?.kind==='friendly'){
                    showFriendlyLaneBlocked();
                }else if(impact?.kind==='army'){
                    playerHitArmySoldier(impact.hit,
                        ArenaWeaponBalance.damage('musket',impact.hit.zone),cls.weaponName);
                }else if(impact?.kind==='bot'){
                    const {bot,hit}=impact;
                    const zone=ArenaWeaponBalance.zoneFromMesh(hit.object,hit.point.y,bot.mesh.position.y);
                    damageBot(bot,ArenaWeaponBalance.damage('musket',zone),
                        zone==='head',cls.weaponName,'',hit.point);
                }

                clearTimeout(pendingMusketReload);
                pendingMusketReload = setTimeout(() => {
                    pendingMusketReload=null;
                    if (player.classIdx === 3 && player.ammo === 0 && !player.isReloading) {
                        startReload();
                    }
                }, 260);
            }
        }

        function releaseChargedBow() {
            if (!player.isDrawingBow) return;
            if (!isGameActive || armyTacticalOpen || document.pointerLockElement !== canvas || arenaMatch.phase !== 'playing') {
                player.isDrawingBow = false;
                player.bowCharge = 0;
                player.bowDrawSeconds = 0;
                document.getElementById('bow-charge-ui').classList.add('hidden');
                return;
            }
            const drawSeconds = player.bowDrawSeconds;
            const charge = ArenaWeaponBalance.bowStrength(drawSeconds);
            const canFire = ArenaWeaponBalance.bowCanRelease(
                player.lastBowShotAt,arenaClock,drawSeconds);
            player.isDrawingBow = false;
            player.bowCharge = 0;
            player.bowDrawSeconds = 0;
            document.getElementById('bow-charge-ui').classList.add('hidden');
            if (!canFire) {
                // Releasing prematurely cancels the draw. No invisible shot or
                // four-second post-release lockout; the user must draw again.
                const remaining = ArenaWeaponBalance.bowReleaseWait(
                    player.lastBowShotAt,arenaClock,drawSeconds);
                document.getElementById('hud-status-badge').textContent =
                    '🏹 ATIŞ HAZIR DEĞİL ('+remaining.toFixed(1)+'s)';
                return;
            }
            player.lastBowShotAt = arenaClock;
            player.attackCooldown = ArenaWeaponBalance.BOW_RECOVERY_SECONDS;
            player.attackAnimTime = 1.0;
            registerWeaponSwing('bow');

            sfx.playBowRelease(charge);
            const origin = playerAttackOrigin();
            const dir = playerAttackDirection();

            // Create physical 3D arrow with feathered fletching
            const arrowGroup = createPlayerArrowMesh();
            // Sweep from the player itself, including the first 0.9 m of travel.
            arrowGroup.position.copy(origin);
            orientPlayerArrow(arrowGroup,dir);
            scene.add(arrowGroup);

            const speed = 38 + charge * 46; // Up to 84 speed at full draw!
            arrows.push({
                mesh: arrowGroup,
                attackContext:Object.freeze({weapon:'bow',name:CLASSES[2].weaponName,origin:Object.freeze({x:origin.x,z:origin.z})}),
                vel: dir.clone().multiplyScalar(speed),
                charge,
                gravityFactor: 18 * (1.25 - charge * 0.75), // Flatter trajectory at full draw
                life: 3.5,
                trailTimer: 0
            });
        }

        function startReload() {
            if (player.classIdx !== 3 || player.isReloading || player.ammo === 1) return;
            sfx.playReloadStep(1);
            player.isReloading = true;
            player.reloadTimer = Math.max(0.01,
                ArenaWeaponBalance.SHOT_INTERVAL.musket -
                (arenaClock - player.lastMusketShotAt));
            player.lastReloadStep = 1;
            document.getElementById('reload-indicator').classList.remove('hidden');
            updateHUD();
        }

