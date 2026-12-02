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

