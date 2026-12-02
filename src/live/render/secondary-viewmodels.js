        function buildSecondaryViewmodels() {
            // Secondary Quick Melee Poignard / Bayonet Dagger (Shown on [F] / [V] slash)
            quickDaggerGroup = new THREE.Group();
            const dHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.020, 0.024, 0.22, 10), darkWoodMat);
            dHandle.rotation.x = Math.PI / 2;
            const dPommel = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 10), goldMat);
            dPommel.position.z = 0.11;
            const dGuard = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.20, 8), goldMat);
            dGuard.rotation.z = Math.PI / 2;
            dGuard.position.z = -0.11;
            const dBlade = new THREE.Mesh(new THREE.CylinderGeometry(0.002, 0.032, 0.54, 4), steelMat);
            dBlade.scale.set(1.0, 1.0, 0.35);
            dBlade.rotation.x = -Math.PI / 2;
            dBlade.position.z = -0.38;
            quickDaggerGroup.add(dHandle, dPommel, dGuard, dBlade);
            quickDaggerGroup.position.set(-0.2, -0.22, -0.4);
            quickDaggerGroup.visible = false;
            weaponHolder.add(quickDaggerGroup);

            // A full-length drawn sword replaces the short dagger in both army maps.
            fieldSwordGroup = new THREE.Group();
            const fsGrip=new THREE.Mesh(new THREE.CylinderGeometry(.024,.029,.27,8),darkWoodMat);
            fsGrip.rotation.x=Math.PI/2;fsGrip.position.z=.09;
            const fsGuard=new THREE.Mesh(new THREE.CylinderGeometry(.016,.018,.37,8),goldMat);
            fsGuard.rotation.z=Math.PI/2;fsGuard.position.z=-.09;
            const fsBlade=new THREE.Mesh(new THREE.CylinderGeometry(.003,.049,1.19,4),steelMat);
            fsBlade.rotation.x=-Math.PI/2;fsBlade.position.z=-.70;
            const fsPommel=new THREE.Mesh(new THREE.SphereGeometry(.041,8,6),goldMat);
            fsPommel.position.z=.25;
            fieldSwordGroup.add(fsGrip,fsGuard,fsBlade,fsPommel);
            fieldSwordGroup.position.set(-.2,-.22,-.4);
            fieldSwordGroup.visible=false;
            weaponHolder.add(fieldSwordGroup);

            // Glowing First-Person Sword / Spear Slash Arc Trail
            const arcGeo = new THREE.RingGeometry(0.55, 0.92, 16, 1, 0, Math.PI * 0.85);
            const arcMat = new THREE.MeshBasicMaterial({
                color: 0xfef08a,
                side: THREE.DoubleSide,
                transparent: true,
                opacity: 0.0
            });
            meleeSlashTrailMesh = new THREE.Mesh(arcGeo, arcMat);
            meleeSlashTrailMesh.position.set(0, -0.05, -1.05);
            meleeSlashTrailMesh.rotation.x = Math.PI / 2.2;
            weaponHolder.add(meleeSlashTrailMesh);
        }

