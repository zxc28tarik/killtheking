        const nativeSiegeCatapult=new THREE.Group();nativeSiegeCatapult.position.set(-22,0,-70);
        nativeSiegeParts.add(nativeSiegeCatapult);
        for(const x of [-1.7,1.7]){
          nativeSiegeMesh(nativeSiegeCatapult,x,1.5,0,.38,.4,5,nativeSiegeWood);
          for(const z of [-1.8,1.8]){
            const wheel=new THREE.Mesh(new THREE.CylinderGeometry(.68,.68,.28,12),nativeSiegeWood);
            wheel.position.set(x,.75,z);wheel.rotation.z=Math.PI/2;nativeSiegeCatapult.add(wheel);
          }
        }
        const nativeSiegeArm=nativeSiegeMesh(nativeSiegeCatapult,0,3,1,
          .4,.48,5.5,nativeSiegeWood);
        nativeSiegeMesh(nativeSiegeCatapult,0,1.9,0,3.8,.4,4.8,nativeSiegeMetal);
        // AK-NATIVE-03: two WORLD-space AABBs belong to the existing game
        // collision/nav environment; there is no new FPS or army engine.
