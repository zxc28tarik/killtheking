        function arenaShotTracer(start, end, isArrow) {
            const path = end.clone().sub(start);
            const length = path.length();
            if (length < 0.1 || !admitParticle(true)) return;
            const geometry = new THREE.CylinderGeometry(isArrow ? 0.015 : 0.027, isArrow ? 0.015 : 0.027, length, 5);
            const material = new THREE.MeshBasicMaterial({ color: isArrow ? 0xfde68a : 0xffc879,
                transparent: true, opacity: isArrow ? 0.85 : 0.94, depthWrite: false });
            const beam = new THREE.Mesh(geometry, material);
            beam.position.copy(start).addScaledVector(path, 0.5);
            beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), path.normalize());
            scene.add(beam);
            const lifetime = isArrow ? 0.16 : 0.085;
            particles.push({ mesh: beam, vel: new THREE.Vector3(), life: lifetime,
                maxLife: lifetime });
        }

