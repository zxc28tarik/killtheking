        function attachCharacterScabbard(profile,group,leatherMat,torsoGroup) {
            // A sheathed, visibly full-sized steel sword for field pike/bow/musket.
            // One shared rig part; the army renderer will batch its geometry.
            if(profile.fieldKit&&!profile.fieldSwordsman){
                const scabbard=new THREE.Group();
                const sheath=new THREE.Mesh(new THREE.CylinderGeometry(.029,.038,1.28,7),leatherMat);
                sheath.position.y=-.63;
                const mouth=new THREE.Mesh(new THREE.CylinderGeometry(.041,.041,.10,8),goldMat);
                const grip=new THREE.Mesh(new THREE.CylinderGeometry(.027,.031,.29,8),darkWoodMat);
                grip.position.y=.20;
                const guard=new THREE.Mesh(new THREE.CylinderGeometry(.015,.018,.34,8),steelMat);
                guard.position.y=.04;guard.rotation.z=Math.PI/2;
                scabbard.add(sheath,mouth,grip,guard);
                scabbard.position.set(-.50,-.28,.08);
                scabbard.rotation.z=-.25;
                torsoGroup.add(scabbard);
                group.userData.fieldScabbard=scabbard;
            }

        }

