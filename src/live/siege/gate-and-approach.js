        const nativeSiegeSouthWallMeshes=[
          nativeSiegeMesh(nativeSiegeParts,-26,3.5,-42,36,7,5,nativeSiegeStone),
          nativeSiegeMesh(nativeSiegeParts,26,3.5,-42,36,7,5,nativeSiegeStone)
        ];
        const nativeSiegeGateMesh=nativeSiegeMesh(nativeSiegeParts,
          0,3.5,-42,16,7,5,nativeSiegeGateMat);
        const v19SiegeDressing=KTKBattlefieldVisualV19.dressSiegeGate(THREE,nativeSiegeParts,nativeSiegeGateMesh);
        // OPT12: capture only the known V19 decorative children, before V20 or any gameplay changes.
        const siegeV19GateDecor=new Set(nativeSiegeGateMesh.children);
        window.ktkSiegeVisualV19Status=()=>({...v19SiegeDressing,gateVisible:nativeSiegeGateMesh.visible,groupVisible:nativeSiegeParts.visible});
        // A forest and earth outside the original walled courtyard now
        // provide an actual visible attack approach, rather than empty void.
        const nativeSiegeApproach=new THREE.Mesh(new THREE.PlaneGeometry(102,100),
          new THREE.MeshStandardMaterial({color:0x56723a,roughness:.96}));
        nativeSiegeApproach.rotation.x=-Math.PI/2;
        nativeSiegeApproach.position.set(0,-.035,-82);
        nativeSiegeApproach.receiveShadow=true;nativeSiegeParts.add(nativeSiegeApproach);
