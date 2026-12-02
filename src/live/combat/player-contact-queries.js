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
