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
