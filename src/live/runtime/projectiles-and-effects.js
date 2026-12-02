        // ============================================================================
        // 8. PROJECTILES, STICKING ARROWS, VOLUMETRIC SMOKE & FLOATING DAMAGE NUMBERS
        // ============================================================================
        const arrows = [];
        // BUG20: the existing arrow tip points along local -Z, not +Z.
        const playerArrowForward=new THREE.Vector3(0,0,-1);
        const playerArrowDirection=new THREE.Vector3();
        function orientPlayerArrow(mesh,velocity) {
            if(velocity.lengthSq()<1e-12)return;
            mesh.quaternion.setFromUnitVectors(playerArrowForward,
                playerArrowDirection.copy(velocity).normalize());
        }
        const stuckArrows = [];
        const particles = [];

        // OPT01: bounded particle mesh pool: geometry is shared, materials are
        // reset when reused. Generic beam meshes still keep owned geometry.
        // Flying helmets and arrows retain their previous ownership rules.
        const effectCubeGeometry = new THREE.BoxGeometry(1, 1, 1);
        const effectMeshPools = { basic: [], lambert: [], opaque: [] };
        const EFFECT_POOL_LIMIT = 192; // free meshes per category
        // BUG07: shared admission cap for every decorative particle producer.
        const EFFECT_ACTIVE_LIMIT=320,EFFECT_NORMAL_LIMIT=256;
        let skippedNormalEffects=0,skippedPriorityEffects=0;
        function admitParticle(priority=false){
            const limit=priority?EFFECT_ACTIVE_LIMIT:EFFECT_NORMAL_LIMIT;
            if(particles.length<limit)return true;
            if(priority)skippedPriorityEffects++;else skippedNormalEffects++;
            return false;
        }
        const effectStillVelocity = new THREE.Vector3();
        function acquireEffectCube(kind, color, opacity, width, height = width, depth = width) {
            const pool = effectMeshPools[kind];
            if (!pool) throw new Error('Unknown effect mesh pool');
            let mesh = pool.pop();
            if (!mesh) {
                const material = kind === 'lambert'
                    ? new THREE.MeshLambertMaterial({ color, transparent: true, opacity })
                    : new THREE.MeshBasicMaterial({
                        color, transparent: kind !== 'opaque', opacity
                    });
                mesh = new THREE.Mesh(effectCubeGeometry, material);
                mesh.userData.effectPoolKind = kind;
            }
            mesh.material.color.setHex(color);
            mesh.material.opacity = opacity;
            mesh.position.set(0, 0, 0);
            mesh.scale.set(width, height, depth);
            mesh.rotation.set(0, 0, 0);
            mesh.quaternion.identity();
            mesh.visible = true;
            scene.add(mesh);
            return mesh;
        }
        function releaseParticle(mesh) {
            scene.remove(mesh);
            const kind = mesh.userData.effectPoolKind;
            if (kind && effectMeshPools[kind]) {
                const pool = effectMeshPools[kind];
                if (pool.length < EFFECT_POOL_LIMIT) {
                    pool.push(mesh);
                } else {
                    mesh.material.dispose(); // shared cube geometry stays owned by the pool
                }
                return;
            }
            mesh.geometry.dispose();
            mesh.material.dispose();
        }
        window.ktkParticlePoolStatus = () => ({
            active: particles.length,
            freeBasic: effectMeshPools.basic.length,
            freeLambert: effectMeshPools.lambert.length,
            freeOpaque: effectMeshPools.opaque.length,
            limitPerKind: EFFECT_POOL_LIMIT,
            activeLimit:EFFECT_ACTIVE_LIMIT,normalLimit:EFFECT_NORMAL_LIMIT,
            skippedNormalEffects,skippedPriorityEffects
        });
        // OPT-O2: every launched/stuck player arrow shares the two immutable
        // geometry buffers; only transient Object3D state is per projectile.
        let sharedArrowShaft=null,sharedArrowHead=null;
        function createPlayerArrowMesh(){
            if(!sharedArrowShaft)sharedArrowShaft=new THREE.BoxGeometry(.05,.05,1.25);
            if(!sharedArrowHead)sharedArrowHead=new THREE.ConeGeometry(.06,.22,4);
            const arrowGroup=new THREE.Group();
            const shaft=new THREE.Mesh(sharedArrowShaft,goldMat);
            const head=new THREE.Mesh(sharedArrowHead,steelMat);
            head.rotation.x = -Math.PI / 2; head.position.z = -0.68;
            arrowGroup.add(shaft,head);
            return arrowGroup;
        }
        function releaseArrow(mesh) {
            scene.remove(mesh);
            mesh.traverse(child=>{
                if(child.isMesh&&child.geometry!==sharedArrowShaft&&child.geometry!==sharedArrowHead)
                    child.geometry.dispose();
            });
        }
        function clearRoundTransients() {
            for(const p of particles)releaseParticle(p.mesh);
            for(const a of arrows)releaseArrow(a.mesh);
            for(const a of stuckArrows)releaseArrow(a.mesh);
            for(const h of flyingHelmets)scene.remove(h.mesh);
            particles.length=arrows.length=stuckArrows.length=flyingHelmets.length=0;
            skippedNormalEffects=skippedPriorityEffects=0;
            clearDamageNumbers();
        }

        // BUG09: bounded DOM pool; no per-hit timeout or layout-forcing reset.
        const DAMAGE_NUMBER_LIMIT=48,DAMAGE_NUMBER_NORMAL_LIMIT=40,DAMAGE_NUMBER_LIFETIME=850;
        const damageNumberFree=[],damageNumberActive=[];
        const damageNumberProjection=new THREE.Vector3();
        let damageNumberCreated=0,damageNumberDropped=0,damageNumberClipped=0;
        function releaseDamageNumber(index){
            const item=damageNumberActive[index];
            item.el.remove();
            damageNumberFree.push(item.el);
            const last=damageNumberActive.pop();
            if(index<damageNumberActive.length)damageNumberActive[index]=last;
        }
        function expireDamageNumbers(now){
            for(let i=damageNumberActive.length-1;i>=0;i--)
                if(damageNumberActive[i].expires<=now)releaseDamageNumber(i);
        }
        function clearDamageNumbers(){
            while(damageNumberActive.length)releaseDamageNumber(damageNumberActive.length-1);
        }
        function damageProjectionVisible(p){
            return Number.isFinite(p.x)&&Number.isFinite(p.y)&&Number.isFinite(p.z)&&
                p.x>=-1&&p.x<=1&&p.y>=-1&&p.y<=1&&p.z>=-1&&p.z<1;
        }
        window.ktkDamageNumberStatus=()=>({active:damageNumberActive.length,free:damageNumberFree.length,
            created:damageNumberCreated,dropped:damageNumberDropped,clipped:damageNumberClipped,limit:DAMAGE_NUMBER_LIMIT});
        function spawnFloatingDamage(worldPos, dmg, isHeadshot = false, extraTag = '') {
            camera.updateMatrixWorld();
            const proj=damageNumberProjection.copy(worldPos).project(camera);
            if(!damageProjectionVisible(proj)){damageNumberClipped++;return;}
            const now=performance.now();
            expireDamageNumbers(now);
            const limit=isHeadshot?DAMAGE_NUMBER_LIMIT:DAMAGE_NUMBER_NORMAL_LIMIT;
            if(damageNumberActive.length>=limit){damageNumberDropped++;return;}
            const container=document.getElementById('damage-numbers-container');
            if(!container)return;
            const sx=Math.max(0,Math.min(window.innerWidth,
                (proj.x*.5+.5)*window.innerWidth+(Math.random()-.5)*24));
            const sy=(-proj.y*.5+.5)*window.innerHeight;
            let el=damageNumberFree.pop();
            if(!el){el=document.createElement('div');damageNumberCreated++;}
            el._ktkDamageAlternate=!el._ktkDamageAlternate;
            el.className=`dmg-number krunker-text ${isHeadshot ? 'text-2xl sm:text-3xl text-rose-500' : 'text-lg sm:text-xl text-amber-300'}`;
            el.style.animationName=el._ktkDamageAlternate?'floatDmg':'floatDmgReuse';
            el.style.left=`${sx}px`;
            el.style.top=`${sy}px`;
            el.textContent=isHeadshot?`🎯 KRİTİK ${Math.round(dmg)}!`:`${extraTag}+${Math.round(dmg)}`;
            container.appendChild(el);
            damageNumberActive.push({el,expires:now+DAMAGE_NUMBER_LIFETIME});
        }

        function spawnSmokeCloud(origin, dir, count = 20, lingering = 2.8) {
            for (let i = 0; i < count; i++) {
                const size = 0.25 + Math.random() * 0.45;
                const isSpark = i < 4;
                if(!admitParticle(isSpark))continue;
                const puff = acquireEffectCube('lambert',
                    isSpark ? 0xfbbf24 : 0xd1d5db, isSpark ? 0.95 : 0.78, size);
                puff.position.copy(origin).addScaledVector(dir, 1.0 + Math.random() * 1.1);
                puff.position.x += (Math.random() - 0.5) * 0.45;
                puff.position.y += (Math.random() - 0.5) * 0.45;
                puff.position.z += (Math.random() - 0.5) * 0.45;

                const lifeTime = isSpark ? 0.25 : (lingering * (0.65 + Math.random() * 0.45));
                particles.push({
                    mesh: puff,
                    vel: new THREE.Vector3(
                        dir.x * (1.5 + Math.random() * 3.5) + (Math.random() - 0.5) * 1.8,
                        0.45 + Math.random() * 1.1,
                        dir.z * (1.5 + Math.random() * 3.5) + (Math.random() - 0.5) * 1.8
                    ),
                    life: lifeTime,
                    maxLife: lifeTime,
                    grow: !isSpark, baseSize: size,
                    drag: 0.94
                });
            }
        }

        function spawnHitSparks(pos, isHeadshot = false, weaponName = '') {
            const metal = /Kılıç|Kargı|Kalkan|Süngü|Hançer/.test(weaponName);
            const palette = metal ? [0xffe5a0, 0xfbbf24, 0xe2e8f0, 0xef4444] : [0xfca5a5, 0xef4444, 0xf59e0b];
            const count = isHeadshot ? 21 : metal ? 15 : 11;
            for (let i = 0; i < count; i++) {
                const size = 0.06 + Math.random() * (metal ? 0.12 : 0.10);
                if(!admitParticle(i<4))continue;
                const p = acquireEffectCube('basic', palette[i % palette.length], 0.96, size);
                p.position.copy(pos);
                const life = 0.19 + Math.random() * 0.19;
                particles.push({
                    mesh: p,
                    vel: new THREE.Vector3(
                        (Math.random() - 0.5) * (metal ? 14 : 9),
                        2 + Math.random() * 8,
                        (Math.random() - 0.5) * (metal ? 14 : 9)
                    ),
                    life, maxLife: life, gravity: true
                });
            }
        }

        // BUG19: logical and visible state share a single restore path.
        function restoreBarrel(barrel,visible) {
            barrel.active=true;
            barrel.hp=40;
            barrel.respawnTimer=0;
            barrel.group.visible=visible;
            barrel.label.style.display='none';
        }
        function syncBarrelVisibility(castle,meadow,map) {
            for(const [name,data] of [['castle',castle],['meadow',meadow]])
                for(const barrel of data.barrels){
                    barrel.group.visible=name===map&&barrel.active;
                    barrel.label.style.display='none';
                }
        }
        function resetRoundBarrels(castle,meadow,map) {
            for(const [name,data] of [['castle',castle],['meadow',meadow]])
                for(const barrel of data.barrels)restoreBarrel(barrel,name===map);
        }
        // BUG27/28: the same blast falloff and physical cover apply in every mode.
        function barrelBlastDamage(center,target,blocked){
            const dist=Math.hypot(target.x-center.x,target.y-center.y,target.z-center.z);
            if(dist>=11.5||blocked(center,target))return 0;
            return Math.round(160*(1-dist/12.5));
        }
        function triggerBarrelExplosion(barrel) {
            if (!barrel.active) return;
            barrel.active = false;
            barrel.group.visible = false;
            barrel.label.style.display = 'none';
            barrel.respawnTimer = 15.0; // Respawns after 15s

            sfx.playExplosion();
            player.shakeIntensity = Math.max(player.shakeIntensity, 0.55);

            const center = barrel.pos.clone().add(new THREE.Vector3(0, 1.2, 0));

            // Fiery explosion cubes + dark smoke cloud
            for (let i = 0; i < 36; i++) {
                const cols = [0xff4500, 0xf59e0b, 0xef4444, 0x374151];
                const size = 0.35 + Math.random() * 0.65;
                if(!admitParticle(i<8))continue;
                const p = acquireEffectCube('basic', cols[i % cols.length], 0.9, size);
                p.position.copy(center);
                particles.push({
                    mesh: p,
                    vel: new THREE.Vector3(
                        (Math.random() - 0.5) * 18,
                        3 + Math.random() * 12,
                        (Math.random() - 0.5) * 18
                    ),
                    life: 0.7 + Math.random() * 0.8,
                    maxLife: 1.5,
                    grow: true, baseSize: size,
                    gravity: i > 18
                });
            }

            // Use the actual active mode's actors, never the hidden legacy bots.
            let killedByBarrel = 0;
            if(meadowBattleMode&&meadowBattleState){
                for(const soldier of meadowBattleState.soldiers){
                    if(!soldier.alive||soldier.team===meadowBattleState.playerTeam)continue;
                    const point=new THREE.Vector3(soldier.x,(soldier.siegeY||0)+1.2,soldier.z);
                    const dmg=barrelBlastDamage(center,point,arenaWorldBlockBetween);
                    if(!dmg)continue;
                    const result=playerHitArmySoldier({targetId:soldier.id,soldier,point,zone:'body'},dmg,'Barut Fıçısı');
                    if(result?.killed)killedByBarrel++;
                }
            }else{
                for(const bot of bots){
                    if(bot.dead||!ArenaTeams.canDamage(arenaMode,ArenaTeams.PLAYER_TEAM,botTeam(bot)))continue;
                    const point=bot.mesh.position.clone().add(new THREE.Vector3(0,1.2,0));
                    const dmg=barrelBlastDamage(center,point,arenaWorldBlockBetween);
                    if(!dmg)continue;
                    damageBot(bot,dmg,false,'Barut Fıçısı','💥 ',point);
                    if(bot.hp<=0)killedByBarrel++;
                }
            }

            if (killedByBarrel > 0) {
                showMedal('💥 BARUT İMHA!', meadowBattleMode?'+100 KUŞATMA PATLAMASI':'BARUT FIÇISIYLA İMHA', 'bg-orange-600 border-amber-300');
            }
        }

