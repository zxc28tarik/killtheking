        function stepEnvironmentFrame(deps,dt) {
            const {muzzleLight,skyClouds,torches,barrels,player,barrelProjection,camera,THREE,particles,admitParticle,acquireEffectCube,restoreBarrel,now,random,viewport}=deps;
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
            const nowSec = now() * 0.001;
            torches.forEach(t => {
                t.light.intensity = 1.25 + Math.sin(nowSec * 12 + t.phase) * 0.25;
                t.flame.scale.y = 0.9 + Math.cos(nowSec * 15 + t.phase) * 0.22;
                if (t.innerCore) t.innerCore.scale.y = 0.85 + Math.sin(nowSec * 18 + t.phase) * 0.2;
                if (random() < 0.06 && admitParticle()) {
                    const ember = acquireEffectCube('opaque', 0xfbbf24, 1, 0.08);
                    ember.position.copy(t.basePos);
                    particles.push({
                        mesh: ember,
                        vel: new THREE.Vector3((random() - 0.5) * 0.6, 1.5 + random(), (random() - 0.5) * 0.6),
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
                        const left=`${(proj.x * 0.5 + 0.5) * viewport.innerWidth}px`;
                        const top=`${(-proj.y * 0.5 + 0.5) * viewport.innerHeight}px`;
                        if(style.left!==left)style.left=left;
                        if(style.top!==top)style.top=top;
                    } else if(b.label.style.display!=='none') {
                        b.label.style.display='none';
                    }
                }
            });

        }

export { stepEnvironmentFrame }; // KTK_MODULE_ONLY
