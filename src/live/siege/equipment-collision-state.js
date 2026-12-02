        const nativeSiegeRamCollision=nativeSiegeAabb(0,1.55,-63,4.0,3.1,6.0);
        const nativeSiegeCatapultCollision=nativeSiegeAabb(-22,1.65,-70,4.4,3.3,5.5);
        const nativeSiegeStoneMesh=new THREE.Mesh(new THREE.SphereGeometry(.44,10,8),nativeSiegeShotMat);
        nativeSiegeStoneMesh.visible=false;nativeSiegeParts.add(nativeSiegeStoneMesh);
        // AK-NATIVE-06: defender AI uses an authentic original-G5.4 exterior flank
        // and can still contest a surviving tower AFTER the central gate falls.
        // AK-NATIVE-04: a genuine mobile tower in THIS ORIGINAL FPS game.
        // The original G5.4 sword squad supplies its real existing crew and
        // a bounded number of real living men climb a continuously sampled path.
        // AK-NATIVE-05: independent timber material. A tower hit must not
        // repaint the original ram, catapult or any original map assets.
